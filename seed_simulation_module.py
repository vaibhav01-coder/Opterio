"""
seed_simulation_module.py
─────────────────────────
Seeds a realistic training module and simulation module into Course ID 2.
"""

from app.database import SessionLocal
from app.models.training import (
    ContentBlock,
    ContentBlockType,
    Course,
    Difficulty,
    Lesson,
    Module,
    ModuleType,
    QuizAnswer,
    QuizQuestion,
)


def seed():
    db = SessionLocal()
    course = db.query(Course).filter(Course.id == 2).first()
    if not course:
        print("Course 2 not found!")
        return

    org_id = course.org_id or 1

    # 1. Create/Ensure a Simulation Module
    sim_mod = (
        db.query(Module)
        .filter(Module.course_id == course.id, Module.module_type == ModuleType.simulation)
        .first()
    )

    if not sim_mod:
        sim_mod = Module(
            course_id=course.id,
            org_id=org_id,
            title="Interactive Phishing Simulation: Password Reset Attack",
            description="Experience a realistic phishing scenario and test your incident response decisions.",
            difficulty=Difficulty.intermediate,
            module_type=ModuleType.simulation,
            order_index=10,
            is_published=True,
            is_active=True,
        )
        db.add(sim_mod)
        db.commit()
        db.refresh(sim_mod)

        # Create single lesson
        sim_lesson = Lesson(
            module_id=sim_mod.id,
            title="Scenario: Urgent IT Password Expiration Request",
            lesson_type="reading",
            order_index=1,
            is_published=True,
        )
        db.add(sim_lesson)
        db.commit()
        db.refresh(sim_lesson)

        # Add text content block (the phishing email scenario)
        email_html = """
<div style="font-family: sans-serif; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; background: #ffffff;">
  <div style="border-b: 1px solid #edf2f7; padding-bottom: 8px; margin-bottom: 12px; font-size: 13px;">
    <strong>From:</strong> IT Support &lt;admin-update@helpdesk-sec-verify.com&gt;<br/>
    <strong>To:</strong> employee@company.com<br/>
    <strong>Subject:</strong> <span style="color: #c53030; font-weight: bold;">[URGENT] Your Corporate Password Expires in 2 Hours</span>
  </div>
  <p style="font-size: 14px; color: #2d3748;">Dear Employee,</p>
  <p style="font-size: 14px; color: #2d3748;">Our automated identity management system detected an expired security token on your account. Failure to verify your password within <strong>2 hours</strong> will result in temporary lock out from Microsoft 365, Slack, and VPN services.</p>
  <div style="margin: 20px 0; text-align: center;">
    <a href="https://helpdesk-sec-verify.com/login" style="background: #e53e3e; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; font-weight: bold; font-size: 14px; display: inline-block;">Re-Verify Password Now</a>
  </div>
  <p style="font-size: 12px; color: #718096;">IT Helpdesk & Identity Operations Team</p>
</div>
"""
        text_block = ContentBlock(
            lesson_id=sim_lesson.id,
            block_type=ContentBlockType.text,
            content=email_html,
            order_index=1,
        )
        db.add(text_block)

        # Add quiz content block placeholder
        quiz_block = ContentBlock(
            lesson_id=sim_lesson.id,
            block_type=ContentBlockType.quiz,
            content="Phishing Decision Point Quiz",
            order_index=2,
        )
        db.add(quiz_block)
        db.commit()
        db.refresh(quiz_block)

        # Add QuizQuestion attached to module_id and lesson_id / content_block_id
        q = QuizQuestion(
            module_id=sim_mod.id,
            lesson_id=sim_lesson.id,
            content_block_id=quiz_block.id,
            question_text="You just received the urgent email displayed above. What is the safest and most appropriate action to take?",
            order_index=1,
            is_published=True,
        )
        db.add(q)
        db.commit()
        db.refresh(q)

        answers = [
            QuizAnswer(
                question_id=q.id,
                answer_text="Click the link immediately and enter your credentials to avoid account lockout.",
                is_correct=False,
            ),
            QuizAnswer(
                question_id=q.id,
                answer_text="Reply to the sender asking if this email is legitimate.",
                is_correct=False,
            ),
            QuizAnswer(
                question_id=q.id,
                answer_text="Report the email using the Opterio Phish Report button and notify internal IT via known phone/chat channels.",
                is_correct=True,
            ),
            QuizAnswer(
                question_id=q.id,
                answer_text="Ignore the email and delete it without reporting.",
                is_correct=False,
            ),
        ]
        db.add_all(answers)
        db.commit()
        print(
            f"Successfully created simulation module ID {sim_mod.id} with lesson ID {sim_lesson.id} and quiz question ID {q.id}"
        )
    else:
        print(f"Simulation module already exists (ID {sim_mod.id})")

    db.close()


if __name__ == "__main__":
    seed()
