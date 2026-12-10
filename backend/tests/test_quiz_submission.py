"""
test_quiz_submission.py
─────────────────────────
Tests POST /api/progress/quiz/submit against the seeded simulation quiz question (Question ID 3).
"""

import json
from app.database import SessionLocal
from app.models import User
from app.models.training import QuizAnswer as DBQuizAnswer, QuizQuestion
from app.schemas.progress import QuizAnswer as SchemaQuizAnswer, QuizSubmission
from app.routers.progress import submit_quiz


def run_test():
    db = SessionLocal()

    # Get a test user (admin or member)
    user = db.query(User).first()
    print(f"[test_quiz_submission] Testing as User ID: {user.id} ({user.email})")

    # Get Question ID 3 (Simulation quiz question)
    q = db.query(QuizQuestion).filter(QuizQuestion.id == 3).first()
    if not q:
        print("Question 3 not found!")
        return

    # Find the correct answer ID for question 3
    correct_ans = (
        db.query(DBQuizAnswer)
        .filter(DBQuizAnswer.question_id == q.id, DBQuizAnswer.is_correct == True)
        .first()
    )

    request_payload = {
        "answers": [{"question_id": q.id, "answer_id": correct_ans.id}]
    }

    print("\n=== REQUEST PAYLOAD (POST /api/progress/quiz/submit) ===")
    print(json.dumps(request_payload, indent=2))

    # Invoke submission handler
    submission_in = QuizSubmission(
        answers=[
            SchemaQuizAnswer(question_id=q.id, answer_id=correct_ans.id)
        ]
    )

    response = submit_quiz(
        submission=submission_in, db=db, current_user=user
    )

    print("\n=== RESPONSE PAYLOAD ===")
    print(json.dumps(response, indent=2))

    db.close()


if __name__ == "__main__":
    run_test()
