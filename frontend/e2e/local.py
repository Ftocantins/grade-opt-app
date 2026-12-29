"""Playwright's loopback servers and per-test fixtures. Run from the repository root."""

import json
import os
import signal
import sys
from uuid import UUID, uuid5

import httpx2
import uvicorn

from backend.tests.local_purchases import clear_test_mail, local_api_environment, local_stack, seed_purchase

SITE = "http://127.0.0.1:3000"


def fixture(action, status, db, auth, client):
    # Only operate on the addresses and clinic IDs derived from this run.
    run = UUID(sys.argv[2])
    email = f"pw-{run.hex}@example.org"
    denied = f"denied-{run.hex}@example.org"
    clinics = {role: uuid5(run, role) for role in ("gestor", "gerente")}
    key = status["SERVICE_ROLE_KEY"]
    admin = {"apikey": key, "Authorization": "Bearer " + key}

    def created_ids():
        return [row[0] for row in db.execute("""
            SELECT r.clinic_id FROM app.clinic_creation_receipts r
            JOIN auth.users u ON r.actor_id=u.id WHERE u.email=%s
        """, (email,))]

    if action in ("purchase", "escala"):
        seed_purchase(db, email, "Escala" if action == "escala" else "Essencial")
    elif action == "denied":
        assert not db.execute("SELECT 1 FROM auth.users WHERE email=%s", (denied,)).fetchone()
    elif action == "account":
        response = client.post(auth + "/admin/users", headers=admin, json={
            "email": email, "password": sys.stdin.read(), "email_confirm": True,
        })
        response.raise_for_status()
        print(response.json()["id"])
    elif action in clinics:
        name = "Alfa" if action == "gestor" else "Beta"
        with db.transaction():
            db.execute("""
                INSERT INTO app.clinics(id,name,contact_email,timezone)
                VALUES (%s,%s,'clinic@example.org','America/Sao_Paulo')
            """, (clinics[action], name))
            db.execute("""
                INSERT INTO app.clinic_memberships(clinic_id,user_id,role,status)
                VALUES (%s,(SELECT id FROM auth.users WHERE email=%s),%s,'active')
            """, (clinics[action], email, action))
        print(clinics[action])
    elif action == "revoke":
        result = db.execute("UPDATE app.clinic_memberships SET status='revoked' WHERE clinic_id=%s",
                            (clinics["gestor"],))
        assert result.rowcount == 1
    elif action == "created-hours":
        clinic, = created_ids()
        rows = db.execute("""
            SELECT weekday, to_char(start_local, 'HH24:MI'), to_char(end_local, 'HH24:MI')
            FROM app.clinic_hours WHERE clinic_id=%s ORDER BY weekday, start_local
        """, (clinic,))
        print(json.dumps([{"weekday": day, "start": start, "end": end} for day, start, end in rows]))
    elif action in ("demote-created", "revoke-created"):
        role, status = ("gerente", "active") if action == "demote-created" else ("gestor", "revoked")
        result = db.execute("""
            UPDATE app.clinic_memberships SET role=%s, status=%s
            WHERE clinic_id=ANY(%s) AND user_id=(SELECT id FROM auth.users WHERE email=%s)
        """, (role, status, created_ids(), email))
        assert result.rowcount == 1
    elif action == "cleanup":
        with db.transaction():
            created = created_ids()
            ids = list(clinics.values()) + created
            db.execute("DELETE FROM local_purchases.allocations WHERE clinic_id=ANY(%s)", (created,))
            db.execute("DELETE FROM app.clinic_creation_receipts WHERE clinic_id=ANY(%s)", (created,))
            db.execute("DELETE FROM app.audit_events WHERE clinic_id=ANY(%s)", (created,))
            db.execute("DELETE FROM app.clinic_hours WHERE clinic_id=ANY(%s)", (created,))
            db.execute("DELETE FROM app.clinic_memberships WHERE clinic_id=ANY(%s)", (ids,))
            db.execute("DELETE FROM app.clinics WHERE id=ANY(%s)", (ids,))
        for (subject,) in db.execute("SELECT id FROM auth.users WHERE email IN (%s,%s)", (email, denied)):
            client.delete(f"{auth}/admin/users/{subject}", headers=admin).raise_for_status()
        db.execute("DELETE FROM local_purchases.subscriptions WHERE email=%s", (email,))
        clear_test_mail(email, denied)
    else:
        raise ValueError("Unknown fixture action")


def main():
    action = sys.argv[1]
    status, db = local_stack("test")
    auth = status["API_URL"] + "/auth/v1"
    with db, httpx2.Client(trust_env=False) as client:
        if action == "web":
            settings = client.get(auth + "/settings").json()
            if settings["disable_signup"] or settings["mailer_autoconfirm"]:
                raise RuntimeError("Start gradeleve-local with purchase-gated signup and confirmation")
            os.environ.update(
                NEXT_PUBLIC_SITE_URL=SITE, NEXT_PUBLIC_API_URL="http://127.0.0.1:8000",
                NEXT_PUBLIC_SUPABASE_URL=status["API_URL"],
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=status["PUBLISHABLE_KEY"],
                NEXT_TELEMETRY_DISABLED="1",
            )
            db.close()
            os.chdir("frontend")
            os.execlp("node", "node", "node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", "3000")
        elif action == "api":
            # Uvicorn re-raises SIGTERM after shutdown. Let the role cleanup run.
            signal.signal(signal.SIGTERM, lambda *_: sys.exit(0))
            with local_api_environment(status, db) as environment:
                os.environ.update(environment)
                uvicorn.run("backend.app.main:create_app", factory=True, host="127.0.0.1",
                            port=8000, access_log=False)
        else:
            fixture(action, status, db, auth, client)


if __name__ == "__main__":
    main()
