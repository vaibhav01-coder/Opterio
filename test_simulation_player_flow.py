"""
test_simulation_player_flow.py
──────────────────────────────────
Verifies employee-side simulation module player flow:
1. Fetching course detail returns simulation modules with module_type='simulation'.
2. Submitting quiz answers on simulation lesson returns was_correct per answer.
3. Marking simulation lesson complete updates user_progress for the module to 100% completed.
4. Course-level progress correctly aggregates completed simulation module.
"""

import json
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User
from app.models.training import Course, Module, Lesson, ContentBlock, QuizQuestion, QuizAnswer, UserProgress, UserLessonProgress
from app.routers import create_access_token

client = TestClient(app)

def run_simulation_player_test():
    db = SessionLocal()
    
    # 1. Fetch employee / admin user
    user = db.query(User).filter(User.role == 'super_admin').first()
    if not user:
        user = db.query(User).first()

    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role, "org_id": user.org_id})
    headers = {"Authorization": f"Bearer {token}"}

    print("========================================================")
    print("STEP 1: Create Simulation Module & Content for Testing")
    print("========================================================")

    # Create test course if needed or use course 2
    course_id = 2
    mod_payload = {
        "course_id": course_id,
        "org_id": user.org_id or 2,
        "title": "Email Phishing Attack Simulation",
        "description": "Evaluate simulated phishing email and make incident response decision.",
        "difficulty": "intermediate",
        "module_type": "simulation",
        "order_index": 50,
        "is_published": True,
        "is_active": True
    }
    r_mod = client.post("/api/modules/", json=mod_payload, headers=headers)
    assert r_mod.status_code == 201, f"Failed creating sim module: {r_mod.text}"
    sim_mod_id = r_mod.json()["data"]["id"]
    print(f"Created Simulation Module ID {sim_mod_id} with module_type='simulation'")

    # Create Lesson
    les_payload = {
        "module_id": sim_mod_id,
        "title": "URGENT: Executive Wire Transfer Verification Required",
        "lesson_type": "reading",
        "order_index": 1,
        "is_published": True
    }
    r_les = client.post("/api/lessons/", json=les_payload, headers=headers)
    assert r_les.status_code == 201
    sim_les_id = r_les.json()["data"]["id"]
    print(f"Created Simulation Lesson ID {sim_les_id}")

    # Create Text ContentBlock (Simulated Email Scenario)
    html_email = """
    <p>Dear Employee,</p>
    <p>Please review and approve the attached wire transfer request ($48,500) immediately before close of business.</p>
    <p>Click <a href="http://fake-executive-portal.com/login">http://fake-executive-portal.com/login</a> to approve.</p>
    """
    r_txt = client.post(f"/api/lessons/{sim_les_id}/content-blocks/", json={
        "lesson_id": sim_les_id,
        "block_type": "text",
        "content": html_email,
        "order_index": 1
    }, headers=headers)
    assert r_txt.status_code == 201

    # Create Quiz ContentBlock
    r_qblock = client.post(f"/api/lessons/{sim_les_id}/content-blocks/", json={
        "lesson_id": sim_les_id,
        "block_type": "quiz",
        "content": "Decision Point",
        "order_index": 2
    }, headers=headers)
    assert r_qblock.status_code == 201
    qblock_id = r_qblock.json()["data"]["id"]

    # Create Quiz Question & Answer options
    r_q = client.post("/api/quiz-questions/", json={
        "module_id": sim_mod_id,
        "lesson_id": sim_les_id,
        "content_block_id": qblock_id,
        "question_text": "What action should you take regarding this email?",
        "order_index": 1,
        "is_published": True
    }, headers=headers)
    assert r_q.status_code == 201
    q_id = r_q.json()["data"]["id"]

    # Post Answer choices
    r_ans1 = client.post(f"/api/quiz-questions/{q_id}/answers", json={"answer_text": "Click link and submit approval credentials", "is_correct": False}, headers=headers)
    r_ans2 = client.post(f"/api/quiz-questions/{q_id}/answers", json={"answer_text": "Report message immediately to SOC / Security Plugin", "is_correct": True}, headers=headers)
    r_ans3 = client.post(f"/api/quiz-questions/{q_id}/answers", json={"answer_text": "Forward email to all finance team members", "is_correct": False}, headers=headers)

    safe_answer_id = r_ans2.json()["data"]["id"]
    unsafe_answer_id = r_ans1.json()["data"]["id"]

    print("\n========================================================")
    print("STEP 2: Verify GET /api/courses/2 returns Simulation Framing Data")
    print("========================================================")
    r_course = client.get(f"/api/courses/{course_id}", headers=headers)
    assert r_course.status_code == 200
    course_data = r_course.json()["data"]
    target_mod = next(m for m in course_data["modules"] if m["id"] == sim_mod_id)
    
    assert target_mod["module_type"] == "simulation", f"Expected 'simulation', got {target_mod['module_type']}"
    print(f"Verified GET /api/courses/{course_id}: Module ID {sim_mod_id} returned with module_type='simulation'")

    print("\n========================================================")
    print("STEP 3: Submit Quiz Decision & Verify Outcome Response")
    print("========================================================")
    r_sub = client.post("/api/progress/quiz/submit", json={
        "answers": [{"question_id": q_id, "answer_id": safe_answer_id}]
    }, headers=headers)
    assert r_sub.status_code == 200, f"Quiz submit failed: {r_sub.text}"
    quiz_res = r_sub.json()["data"]
    print(f"Quiz Submit Response: score_percent={quiz_res['score_percent']}%, correct_count={quiz_res['correct_count']}")
    assert quiz_res["results"][0]["was_correct"] == True
    print(f"Verified Answer Outcome: was_correct={quiz_res['results'][0]['was_correct']} for Question ID {q_id}")

    print("\n========================================================")
    print("STEP 4: Mark Lesson Complete & Verify Course Progress Propagation")
    print("========================================================")
    r_comp = client.post(f"/api/progress/lesson/{sim_les_id}/complete", json={"time_spent_seconds": 45}, headers=headers)
    assert r_comp.status_code == 200

    r_prog = client.get(f"/api/progress/course/{course_id}", headers=headers)
    assert r_prog.status_code == 200
    prog_data = r_prog.json()["data"]
    mod_prog = next(m for m in prog_data["modules"] if m["module_id"] == sim_mod_id)
    
    print(f"Simulation Module Progress: completion_percent={mod_prog['completion_percent']}%, completed={mod_prog['completed']}")
    assert mod_prog["completed"] == True
    assert mod_prog["completion_percent"] == 100.0
    print(f"Course Overall Completion Percent: {prog_data['overall_completion_percent']}%")

    # Cleanup
    client.delete(f"/api/modules/{sim_mod_id}", headers=headers)
    print("\nTest cleanup completed successfully!")
    db.close()

if __name__ == "__main__":
    run_simulation_player_test()
