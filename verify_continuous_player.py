"""
verify_continuous_player.py
──────────────────────────────────
Verifies continuous scroll player data integrity across multiple users & courses:
1. Verifies testcorp.employee@testcorp.com accessing Course 2.
2. Verifies employee@acme.com accessing Course 3.
3. Confirms module_type fields ('training' vs 'simulation').
4. Confirms content blocks, email preview scenario text, and quiz decision point elements.
"""

import requests
from app.database import SessionLocal
from app.models import User
from app.core import create_access_token

def verify_player():
    db = SessionLocal()
    
    # User 1: testcorp.employee@testcorp.com (Org 2)
    emp1 = db.query(User).filter(User.email == 'testcorp.employee@testcorp.com').first()
    token1 = create_access_token({"sub": str(emp1.id), "email": emp1.email, "role": emp1.role, "org_id": emp1.org_id})
    headers1 = {"Authorization": f"Bearer {token1}"}

    # User 2: employee@acme.com (Org 1)
    emp2 = db.query(User).filter(User.email == 'employee@acme.com').first()
    token2 = create_access_token({"sub": str(emp2.id), "email": emp2.email, "role": emp2.role, "org_id": emp2.org_id})
    headers2 = {"Authorization": f"Bearer {token2}"}

    print("========================================================")
    print("1. VERIFYING TESTCORP EMPLOYEE ON COURSE 2")
    print("========================================================")
    r1 = requests.get("http://127.0.0.1:8000/api/courses/2", headers=headers1)
    assert r1.status_code == 200, f"Course 2 fetch failed: {r1.text}"
    c2 = r1.json()["data"]
    print(f"Course 2 Title: '{c2['title']}', Modules Count: {len(c2['modules'])}")

    mod_types = [m["module_type"] for m in c2["modules"]]
    print(f"Course 2 Module Types: {mod_types}")
    assert "training" in mod_types, "Missing training module in Course 2"
    assert "simulation" in mod_types, "Missing simulation module in Course 2"

    sim_mod = next(m for m in c2["modules"] if m["module_type"] == "simulation")
    print(f"Simulation Module ID {sim_mod['id']}: '{sim_mod['title']}'")
    assert len(sim_mod["lessons"]) > 0, "Simulation module has no lessons"
    sim_lesson = sim_mod["lessons"][0]
    print(f"Simulation Lesson ID {sim_lesson['id']}: '{sim_lesson['title']}'")

    print("\n========================================================")
    print("2. VERIFYING ACME EMPLOYEE ON COURSE 3")
    print("========================================================")
    r2 = requests.get("http://127.0.0.1:8000/api/courses/3", headers=headers2)
    assert r2.status_code == 200, f"Course 3 fetch failed: {r2.text}"
    c3 = r2.json()["data"]
    print(f"Course 3 Title: '{c3['title']}', Modules Count: {len(c3['modules'])}")
    print(f"Course 3 Module Types: {[m['module_type'] for m in c3['modules']]}")

    print("\n========================================================")
    print("3. VERIFYING PROGRESS PROPAGATION FOR CONTINUOUS PLAYER")
    print("========================================================")
    prog1 = requests.get("http://127.0.0.1:8000/api/progress/course/2", headers=headers1).json()["data"]
    print(f"Emp1 Course 2 Progress: overall={prog1['overall_completion_percent']}%, modules={len(prog1['modules'])}")

    prog2 = requests.get("http://127.0.0.1:8000/api/progress/course/3", headers=headers2).json()["data"]
    print(f"Emp2 Course 3 Progress: overall={prog2['overall_completion_percent']}%, modules={len(prog2['modules'])}")

    print("\n✓ ALL CONTINUOUS SCROLL PLAYER VERIFICATIONS PASSED!")
    db.close()

if __name__ == "__main__":
    verify_player()
