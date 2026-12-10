"""Email delivery service using SendGrid.

Usage
-----
    from app.services.email_service import send_email

    sent = send_email(
        to_email="admin@acme.com",
        subject="Your Monthly Report",
        html_content="<h1>Hello</h1>",
    )

Configuration (via .env)
------------------------
    SENDGRID_API_KEY=SG.xxxxxxxx   # leave empty → logs a warning, returns False
    SENDER_EMAIL=reports@opterio.io

If either env variable is missing the function short-circuits cleanly —
no exception is raised, so callers (scheduler, manual trigger) can keep
running without email credentials being present.
"""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parent.parent.parent / ".env")

logger = logging.getLogger(__name__)


def send_email(to_email: str, subject: str, html_content: str) -> bool:
    """Send an HTML email via SendGrid.

    Returns True on successful delivery, False on any failure or
    when SendGrid credentials are not configured.
    """
    api_key = os.getenv("SENDGRID_API_KEY", "").strip()
    sender = os.getenv("SENDER_EMAIL", "").strip()

    if not api_key:
        logger.warning(
            "Email not sent: SENDGRID_API_KEY not configured. "
            "Set SENDGRID_API_KEY in .env to enable email delivery. "
            "(to=%s, subject=%r)",
            to_email,
            subject,
        )
        return False

    if not sender:
        logger.warning(
            "Email not sent: SENDER_EMAIL not configured. "
            "Set SENDER_EMAIL in .env to enable email delivery. "
            "(to=%s, subject=%r)",
            to_email,
            subject,
        )
        return False

    try:
        # Import here so the module is still importable even if sendgrid
        # is somehow not installed (belt-and-suspenders safety).
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail

        message = Mail(
            from_email=sender,
            to_emails=to_email,
            subject=subject,
            html_content=html_content,
        )
        client = SendGridAPIClient(api_key)
        response = client.send(message)

        # SendGrid returns 2xx on success
        if response.status_code in (200, 202):
            logger.info(
                "Email sent successfully (to=%s, subject=%r, status=%d)",
                to_email,
                subject,
                response.status_code,
            )
            return True

        logger.error(
            "SendGrid returned unexpected status %d (to=%s, subject=%r)",
            response.status_code,
            to_email,
            subject,
        )
        return False

    except ImportError:
        logger.error(
            "sendgrid package is not installed. Run: pip install sendgrid"
        )
        return False
    except Exception as exc:  # noqa: BLE001
        logger.error(
            "Failed to send email (to=%s, subject=%r): %s",
            to_email,
            subject,
            exc,
        )
        return False
