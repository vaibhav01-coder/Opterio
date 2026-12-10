import time
import os
import json
import requests
from selenium import webdriver
from selenium.webdriver.firefox.options import Options
from selenium.webdriver.common.by import By

ARTIFACTS_DIR = "/home/homelander/.gemini/antigravity/brain/b5cadf60-982d-4696-bbe7-34e2c5503831"
os.makedirs(ARTIFACTS_DIR, exist_ok=True)
BASE_API = "http://127.0.0.1:8000"
BASE_FE = "http://127.0.0.1:5175"

def login_backend(email, password):
    res = requests.post(f"{BASE_API}/auth/login", json={"email": email, "password": password})
    if res.status_code != 200:
        raise RuntimeError(f"Login failed for {email}: {res.status_code} - {res.text}")
    data = res.json()
    token = data["access_token"]
    refresh = data["refresh_token"]

    me_res = requests.get(f"{BASE_API}/auth/me", headers={"Authorization": f"Bearer {token}"})
    if me_res.status_code != 200:
        raise RuntimeError(f"Fetch me failed for {email}: {me_res.status_code}")
    user = me_res.json()

    return {
        "state": {
            "token": token,
            "refresh_token": refresh,
            "user": user,
            "lastPortal": "admin" if user["role"] in ["super_admin", "org_admin"] else "app"
        },
        "version": 1
    }

def run_verification():
    options = Options()
    options.add_argument("--headless")
    
    driver = webdriver.Firefox(options=options)
    driver.set_window_size(1400, 900)

    results = {}

    try:
        # ----------------------------------------------------
        # STEP 1 & 5: Super-Admin Verification
        # ----------------------------------------------------
        print("\n--- STEP 1 & 5: Super-Admin Verification ---")
        super_auth = login_backend("super@opterio.com", "Super123!")
        print("Logged into backend as super_admin. Role:", super_auth["state"]["user"]["role"])

        # Load page first to set localStorage
        driver.get(f"{BASE_FE}/admin/login")
        time.sleep(1)
        driver.execute_script(f"localStorage.setItem('auth-storage', JSON.stringify({json.dumps(super_auth)}));")
        
        # Navigate to Org #1 Drill-Down
        print("Navigating to Org #1 (Acme Corp) drill-down...")
        driver.get(f"{BASE_FE}/super-admin/organizations/1")
        time.sleep(3)
        print("Loaded page. Current URL:", driver.current_url)

        # Tab 1: Employees & Progress
        shot1 = os.path.join(ARTIFACTS_DIR, "tab1_employees.png")
        driver.save_screenshot(shot1)
        results["tab1_employees"] = shot1
        print("Tab 1 (Employees) screenshot saved:", shot1)

        # Tab 2: Courses
        try:
            tabs = driver.find_elements(By.TAG_NAME, "button")
            for t in tabs:
                if "Courses" in t.text:
                    t.click()
                    time.sleep(4)
                    break
        except Exception as e:
            print("Tab 2 click error:", e)
        shot2 = os.path.join(ARTIFACTS_DIR, "tab2_courses.png")
        driver.save_screenshot(shot2)
        results["tab2_courses"] = shot2
        print("Tab 2 (Courses) screenshot saved:", shot2)

        # Tab 3: Simulations
        try:
            tabs = driver.find_elements(By.TAG_NAME, "button")
            for t in tabs:
                if "Simulations" in t.text:
                    t.click()
                    time.sleep(4)
                    break
        except Exception as e:
            print("Tab 3 click error:", e)
        shot3 = os.path.join(ARTIFACTS_DIR, "tab3_simulations.png")
        driver.save_screenshot(shot3)
        results["tab3_simulations"] = shot3
        print("Tab 3 (Simulations) screenshot saved:", shot3)

        # Tab 4: Reports
        try:
            tabs = driver.find_elements(By.TAG_NAME, "button")
            for t in tabs:
                if "Reports" in t.text:
                    t.click()
                    time.sleep(4)
                    break
        except Exception as e:
            print("Tab 4 click error:", e)
        shot4 = os.path.join(ARTIFACTS_DIR, "tab4_reports.png")
        driver.save_screenshot(shot4)
        results["tab4_reports"] = shot4
        print("Tab 4 (Reports) screenshot saved:", shot4)

        # Org #2 Drill-Down
        print("Navigating to Org #2 (Test Corp) drill-down...")
        driver.get(f"{BASE_FE}/super-admin/organizations/2")
        time.sleep(3)
        shot_org2 = os.path.join(ARTIFACTS_DIR, "org2_drilldown.png")
        driver.save_screenshot(shot_org2)
        results["org2_drilldown"] = shot_org2
        print("Org #2 Drill-down screenshot saved:", shot_org2)

        # ----------------------------------------------------
        # STEP 4: Role Redirect Verification
        # ----------------------------------------------------
        print("\n--- STEP 4: Role Redirect Verification ---")
        
        # 4a. org_admin
        org_auth = login_backend("admin@acme.com", "Admin@123")
        driver.get(f"{BASE_FE}/admin/login")
        time.sleep(1)
        driver.execute_script(f"localStorage.setItem('auth-storage', JSON.stringify({json.dumps(org_auth)}));")
        
        driver.get(f"{BASE_FE}/super-admin/organizations/1")
        time.sleep(2)
        org_admin_redirect_url = driver.current_url
        results["org_admin_redirect"] = org_admin_redirect_url
        print("org_admin direct access attempt redirected to:", org_admin_redirect_url)

        # 4b. employee / member
        emp_auth = login_backend("employee@acme.com", "Admin@123")
        driver.get(f"{BASE_FE}/app/login")
        time.sleep(1)
        driver.execute_script(f"localStorage.setItem('auth-storage', JSON.stringify({json.dumps(emp_auth)}));")
        
        driver.get(f"{BASE_FE}/super-admin/organizations/1")
        time.sleep(2)
        member_redirect_url = driver.current_url
        results["member_redirect"] = member_redirect_url
        print("employee/member direct access attempt redirected to:", member_redirect_url)

    finally:
        driver.quit()

    return results

if __name__ == "__main__":
    res = run_verification()
    print("\n=== VERIFICATION SUMMARY RESULTS ===")
    for k, v in res.items():
        print(f"  {k}: {v}")
