from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Course, Lesson, Module, User
from app.models import (
    UserLessonProgress,
    UserProgress,
    UserQuizAttempt,
)
from app.models.training import QuizAnswer, QuizQuestion
from app.routers import get_current_user, get_db, require_org_admin
from app.schemas.progress import (
    CourseProgressResponse,
    EmployeeSummary,
    LessonCompleteRequest,
    ModuleProgressItem,
    OrgSummaryResponse,
    ProgressResponse,
    QuizQuestionResult,
    QuizResult,
    QuizSubmission,
)

router = APIRouter(prefix="/api/progress", tags=["progress"])


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _ok(data: Any, message: str = "") -> dict:
    result: dict = {"success": True, "data": data}
    if message:
        result["message"] = message
    return result


def _utcnow() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _assert_module_course_org_access(
    module_id: int | None, current_user: User, db: Session
) -> None:
    """Resolve module → course and verify course.org_id == current_user.org_id.

    super_admin bypasses all org checks.
    Raises HTTP 403 on org mismatch or missing ownership chain.
    """
    if current_user.role == "super_admin":
        return
    module = (
        db.query(Module).filter(Module.id == module_id).first()
        if module_id is not None
        else None
    )
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )
    if module.course_id is not None:
        course = db.query(Course).filter(Course.id == module.course_id).first()
        if course is None or (
            course.org_id is not None and course.org_id != current_user.org_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
    elif module.org_id != current_user.org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )


def _assert_lesson_org_access(
    lesson: Lesson, current_user: User, db: Session
) -> None:
    """Verify lesson → module → course.org_id == current_user.org_id."""
    _assert_module_course_org_access(lesson.module_id, current_user, db)


def _assert_question_org_access(
    question: "QuizQuestion", current_user: User, db: Session
) -> None:
    """Verify question → module → course.org_id == current_user.org_id."""
    _assert_module_course_org_access(question.module_id, current_user, db)


def _recalc_module_progress(
    user_id: int, module_id: int, db: Session
) -> UserProgress:
    """Recalculate and upsert the user_progress row for a module."""
    total_lessons = (
        db.query(Lesson).filter(Lesson.module_id == module_id).count()
    )
    completed_lessons = (
        db.query(UserLessonProgress.lesson_id)
        .join(Lesson, UserLessonProgress.lesson_id == Lesson.id)
        .filter(
            UserLessonProgress.user_id == user_id,
            Lesson.module_id == module_id,
            UserLessonProgress.completed_at.isnot(None),
        )
        .distinct()
        .count()
    )

    completion_percent = (
        min(100.0, completed_lessons / total_lessons * 100) if total_lessons > 0 else 0.0
    )
    is_complete = completed_lessons == total_lessons and total_lessons > 0

    total_time = (
        db.query(UserLessonProgress)
        .join(Lesson, UserLessonProgress.lesson_id == Lesson.id)
        .filter(
            UserLessonProgress.user_id == user_id,
            Lesson.module_id == module_id,
        )
        .all()
    )
    time_spent = sum(r.time_spent_seconds or 0 for r in total_time)

    progress = (
        db.query(UserProgress)
        .filter(
            UserProgress.user_id == user_id,
            UserProgress.module_id == module_id,
        )
        .first()
    )
    now = _utcnow()
    if progress is None:
        progress = UserProgress(
            user_id=user_id,
            module_id=module_id,
            completion_percent=completion_percent,
            completed=is_complete,
            time_spent_seconds=time_spent,
            last_accessed_at=now,
            completed_at=now if is_complete else None,
        )
        db.add(progress)
    else:
        progress.completion_percent = completion_percent
        progress.completed = is_complete
        progress.time_spent_seconds = time_spent
        progress.last_accessed_at = now
        if is_complete and progress.completed_at is None:
            progress.completed_at = now

    db.commit()
    db.refresh(progress)
    return progress


# ---------------------------------------------------------------------------
# POST /api/progress/lesson/{lesson_id}/complete
# ---------------------------------------------------------------------------


@router.post("/lesson/{lesson_id}/complete")
def complete_lesson(
    lesson_id: int,
    body: LessonCompleteRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a lesson as complete for the current user.

    Creates or updates user_lesson_progress, then recalculates the parent
    module's completion_percent in user_progress.
    """
    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lesson not found")

    # Multi-tenant org-isolation check (super_admin bypasses)
    _assert_lesson_org_access(lesson, current_user, db)

    # Upsert user_lesson_progress (idempotent & race-safe with unique constraint)
    ulp = (
        db.query(UserLessonProgress)
        .filter(
            UserLessonProgress.user_id == current_user.id,
            UserLessonProgress.lesson_id == lesson_id,
        )
        .first()
    )
    now = _utcnow()
    if ulp is None:
        ulp = UserLessonProgress(
            user_id=current_user.id,
            lesson_id=lesson_id,
            completed_at=now,
            time_spent_seconds=body.time_spent_seconds or 0,
        )
        db.add(ulp)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            ulp = (
                db.query(UserLessonProgress)
                .filter(
                    UserLessonProgress.user_id == current_user.id,
                    UserLessonProgress.lesson_id == lesson_id,
                )
                .first()
            )
            if ulp is not None:
                if ulp.completed_at is None:
                    ulp.completed_at = now
                if body.time_spent_seconds is not None:
                    ulp.time_spent_seconds = (ulp.time_spent_seconds or 0) + body.time_spent_seconds
                db.commit()
    else:
        if ulp.completed_at is None:
            ulp.completed_at = now
        if body.time_spent_seconds is not None:
            ulp.time_spent_seconds = (ulp.time_spent_seconds or 0) + body.time_spent_seconds
        db.commit()

    # Recalculate parent module progress
    module_progress = _recalc_module_progress(current_user.id, lesson.module_id, db)
    return _ok(ProgressResponse.model_validate(module_progress), "Lesson marked complete")


# ---------------------------------------------------------------------------
# POST /api/progress/quiz/submit
# ---------------------------------------------------------------------------


@router.post("/quiz/submit")
def submit_quiz(
    submission: QuizSubmission,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Submit quiz answers and receive a scored result.

    Records a UserQuizAttempt per question. Only reveals correctness for the
    questions actually submitted in this request.
    """
    if not submission.answers:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No answers submitted",
        )

    results: list[QuizQuestionResult] = []
    correct_count = 0
    now = _utcnow()

    for entry in submission.answers:
        question = db.query(QuizQuestion).filter(QuizQuestion.id == entry.question_id).first()
        if question is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Question {entry.question_id} not found",
            )

        # Multi-tenant org-isolation check (super_admin bypasses)
        _assert_question_org_access(question, current_user, db)

        # Find the correct answer for this question
        correct_answer = (
            db.query(QuizAnswer)
            .filter(QuizAnswer.question_id == entry.question_id, QuizAnswer.is_correct == True)  # noqa: E712
            .first()
        )
        if correct_answer is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Question {entry.question_id} has no correct answer configured",
            )

        is_correct = entry.answer_id == correct_answer.id
        if is_correct:
            correct_count += 1

        attempt = UserQuizAttempt(
            user_id=current_user.id,
            question_id=entry.question_id,
            selected_answer_id=entry.answer_id,
            is_correct=is_correct,
            attempted_at=now,
        )
        db.add(attempt)

        results.append(
            QuizQuestionResult(
                question_id=entry.question_id,
                selected_answer_id=entry.answer_id,
                correct_answer_id=correct_answer.id,
                was_correct=is_correct,
            )
        )

    db.commit()

    total = len(submission.answers)
    score_percent = round(correct_count / total * 100, 2)

    return _ok(
        QuizResult(
            total_questions=total,
            correct_count=correct_count,
            score_percent=score_percent,
            results=results,
        ),
        f"Quiz submitted: {correct_count}/{total} correct ({score_percent}%)",
    )


# ---------------------------------------------------------------------------
# GET /api/progress/quiz/attempts?lesson_id={lesson_id}
# ---------------------------------------------------------------------------


@router.get("/quiz/attempts")
def get_quiz_attempts(
    lesson_id: int = Query(..., description="Lesson ID to retrieve attempts for"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the current user's most recent quiz attempt per question for a lesson.

    Used by the frontend on page load to detect whether the quiz was already
    submitted and restore the locked/scored result view.

    Returns an empty results list (with score 0/0) when no attempts exist.
    """
    from app.models.training import QuizAnswer as QA

    lesson = db.query(Lesson).filter(Lesson.id == lesson_id).first()
    if lesson is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found",
        )
    _assert_lesson_org_access(lesson, current_user, db)

    # Fetch the lesson's questions
    questions = (
        db.query(QuizQuestion)
        .filter(QuizQuestion.lesson_id == lesson_id, QuizQuestion.is_published == True)  # noqa: E712
        .order_by(QuizQuestion.order_index)
        .all()
    )

    if not questions:
        return _ok({"already_submitted": False, "results": [], "total_questions": 0,
                    "correct_count": 0, "score_percent": 0.0})

    question_ids = [q.id for q in questions]

    # Find all attempts by this user for these questions
    attempts = (
        db.query(UserQuizAttempt)
        .filter(
            UserQuizAttempt.user_id == current_user.id,
            UserQuizAttempt.question_id.in_(question_ids),
        )
        .order_by(UserQuizAttempt.attempted_at.desc())
        .all()
    )

    if not attempts:
        return _ok({"already_submitted": False, "results": [], "total_questions": len(questions),
                    "correct_count": 0, "score_percent": 0.0})

    # Take only the most recent attempt per question
    seen: dict[int, UserQuizAttempt] = {}
    for attempt in attempts:
        if attempt.question_id not in seen:
            seen[attempt.question_id] = attempt

    results: list[QuizQuestionResult] = []
    correct_count = 0
    for question in questions:
        attempt = seen.get(question.id)
        if attempt is None:
            continue
        correct_answer = (
            db.query(QuizAnswer)
            .filter(QuizAnswer.question_id == question.id, QuizAnswer.is_correct == True)  # noqa: E712
            .first()
        )
        results.append(
            QuizQuestionResult(
                question_id=question.id,
                selected_answer_id=attempt.selected_answer_id,
                correct_answer_id=correct_answer.id if correct_answer else attempt.selected_answer_id,
                was_correct=attempt.is_correct,
            )
        )
        if attempt.is_correct:
            correct_count += 1

    total = len(questions)
    already_submitted = len(seen) >= total

    return _ok(
        {
            "already_submitted": already_submitted,
            "total_questions": total,
            "correct_count": correct_count,
            "score_percent": round(correct_count / total * 100, 2) if total else 0.0,
            "results": [r.model_dump() for r in results],
        }
    )




# ---------------------------------------------------------------------------
# GET /api/progress/course/{course_id}
# ---------------------------------------------------------------------------


@router.get("/course/{course_id}")
def get_course_progress(
    course_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return current user's progress across all modules in a course."""
    course = db.query(Course).filter(Course.id == course_id).first()
    if course is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found")

    # Multi-tenant check — super_admin bypasses
    if current_user.role != "super_admin":
        if course.org_id is not None and course.org_id != current_user.org_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied")

    modules = (
        db.query(Module)
        .filter(Module.course_id == course_id)
        .order_by(Module.order_index)
        .all()
    )

    module_items: list[ModuleProgressItem] = []
    total_percent = 0.0

    for mod in modules:
        prog = (
            db.query(UserProgress)
            .filter(
                UserProgress.user_id == current_user.id,
                UserProgress.module_id == mod.id,
            )
            .first()
        )
        pct = prog.completion_percent if prog else 0.0
        total_percent += pct
        module_items.append(
            ModuleProgressItem(
                module_id=mod.id,
                completion_percent=pct,
                completed=prog.completed if prog else False,
                time_spent_seconds=prog.time_spent_seconds if prog else 0,
                last_accessed_at=prog.last_accessed_at if prog else None,
            )
        )

    overall = round(total_percent / len(modules), 2) if modules else 0.0

    return _ok(
        CourseProgressResponse(
            course_id=course_id,
            overall_completion_percent=overall,
            modules=module_items,
        )
    )


# ---------------------------------------------------------------------------
# GET /api/progress/summary
# ---------------------------------------------------------------------------


@router.get("/summary")
def get_my_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Return the current user's progress across all courses/modules."""
    all_progress = (
        db.query(UserProgress)
        .filter(UserProgress.user_id == current_user.id)
        .all()
    )

    if not all_progress:
        return _ok({"message": "No progress recorded yet", "modules": []})

    total_pct = sum(p.completion_percent for p in all_progress)
    overall = round(total_pct / len(all_progress), 2)

    last_active = max(
        (p.last_accessed_at for p in all_progress if p.last_accessed_at is not None),
        default=None,
    )

    module_items = [
        ModuleProgressItem(
            module_id=p.module_id,
            completion_percent=p.completion_percent,
            completed=p.completed,
            time_spent_seconds=p.time_spent_seconds,
            last_accessed_at=p.last_accessed_at,
        )
        for p in all_progress
    ]

    return _ok(
        {
            "overall_completion_percent": overall,
            "last_activity_at": last_active,
            "modules": [m.model_dump() for m in module_items],
        }
    )


# ---------------------------------------------------------------------------
# GET /api/progress/admin/org-summary
# ---------------------------------------------------------------------------


@router.get("/admin/org-summary")
def get_org_summary(
    org_id: int | None = Query(default=None, description="Filter by org (super_admin only)"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_org_admin),
):
    """Return progress summary for every employee in the org.

    org_admin sees their own org only.
    super_admin may pass ?org_id= to view any org.
    """
    if current_user.role == "super_admin":
        target_org_id = org_id  # None means all orgs
    else:
        target_org_id = current_user.org_id

    # Fetch all relevant users
    from app.models import User as UserModel
    user_query = db.query(UserModel).filter(UserModel.role != "super_admin")
    if target_org_id is not None:
        user_query = user_query.filter(UserModel.org_id == target_org_id)
    employees = user_query.all()

    summaries: list[EmployeeSummary] = []
    for emp in employees:
        # Module completion
        emp_progress = (
            db.query(UserProgress)
            .filter(UserProgress.user_id == emp.id)
            .all()
        )
        overall_pct = (
            round(sum(p.completion_percent for p in emp_progress) / len(emp_progress), 2)
            if emp_progress
            else 0.0
        )
        last_activity = max(
            (p.last_accessed_at for p in emp_progress if p.last_accessed_at),
            default=None,
        )

        # Quiz average
        attempts = (
            db.query(UserQuizAttempt)
            .filter(UserQuizAttempt.user_id == emp.id)
            .all()
        )
        quiz_avg: float | None = None
        if attempts:
            quiz_avg = round(
                sum(1 for a in attempts if a.is_correct) / len(attempts) * 100, 2
            )

        summaries.append(
            EmployeeSummary(
                user_id=emp.id,
                email=emp.email,
                overall_completion_percent=overall_pct,
                quiz_avg_score=quiz_avg,
                last_activity_at=last_activity,
            )
        )

    return _ok(
        OrgSummaryResponse(
            org_id=target_org_id,
            employees=summaries,
        )
    )
