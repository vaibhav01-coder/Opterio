"""
test_quiz_api_endpoint.py
───────────────────────────
Tests POST /api/progress/quiz/submit against the running FastAPI application using TestClient.
"""

import json
from fastapi.testclient import TestClient
from app.main import app
from app.database import SessionLocal
from app.models import User
from app.models.training import Module, QuizAnswer, QuizQuestion
from app.routers import create_access_token

client = TestClient(app)

def run_test():
    db = SessionLocal()
    q = db.query(QuizQuestion).filter(QuizQuestion.id == 3).first()
    m = db.query(Module).filter(Module.id == q.module_id).first()
    
    # Pick user belonging to the module's organization or super_admin
    user = db.query(User).filter(User.org_id == m.org_id).first()
    if not user:
        user = db.query(User).filter(User.role == "super_admin").first()
        
    print(f"[test_quiz_api_endpoint] Testing as User ID: {user.id} ({user.email}), Role: {user.role}, Org ID: {user.org_id}")
    
    # Generate auth token
    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role, "org_id": user.org_id})
    headers = {"Authorization": f"Bearer {token}"}

    q = db.query(QuizQuestion).filter(QuizQuestion.id == 3).first()
    correct_ans = db.query(QuizAnswer).filter(QuizAnswer.question_id == q.id, QuizAnswer.is_correct == True).first()

    request_payload = {
        "answers": [
            {
                "question_id": q.id,
                "answer_id": correct_ans.id
            }
        ]
    }

    print("=== REQUEST PAYLOAD (POST /api/progress/quiz/submit) ===")
    print(json.dumps(request_payload, indent=2))

    res = client.post("/api/progress/quiz/submit", json=request_payload, headers=headers)
    print("\n=== RESPONSE PAYLOAD ===")
    print(json.dumps(res.json(), indent=2))
    db.close()

if __name__ == "__main__":
    run_test()
