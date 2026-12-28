"""Run the real frontend SDK against unlinked, purchase-gated gradeleve-local."""

import os
import subprocess
from uuid import uuid4

import httpx2

from backend.tests.local_purchases import local_stack, seed_purchase


def main():
    status, db = local_stack("test")
    auth = status["API_URL"] + "/auth/v1"
    mailbox = "http://127.0.0.1:55324/api/v1/messages"
    email, denied = (f"{uuid4().hex}@example.org" for _ in range(2))
    key = status["SERVICE_ROLE_KEY"]
    headers = {"apikey": key, "Authorization": "Bearer " + key}
    with db, httpx2.Client(trust_env=False) as client:
        settings = client.get(auth + "/settings", headers=headers).json()
        assert not settings["disable_signup"] and not settings["mailer_autoconfirm"]
        purchase = seed_purchase(db, email, "Essencial")
        try:
            subprocess.run(["pnpm", "--dir", "frontend", "test", "tests/entry-local.test.tsx"],
                           check=True, env={
                               **os.environ, "GRADELEVE_TEST_EMAIL": email,
                               "GRADELEVE_DENIED_EMAIL": denied,
                               "NEXT_PUBLIC_SITE_URL": "http://127.0.0.1:3000",
                               "NEXT_PUBLIC_SUPABASE_URL": status["API_URL"],
                               "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY": status["PUBLISHABLE_KEY"],
                           })
            assert db.execute("SELECT count(*) FROM auth.users WHERE email=%s", (denied,)).fetchone() == (0,)
            assert db.execute("""
                SELECT count(*) FROM auth.users u JOIN local_purchases.subscriptions s
                ON u.id=s.purchaser_id WHERE u.email=%s AND u.email_confirmed_at IS NOT NULL AND s.id=%s
            """, (email, purchase)).fetchone() == (1,)
        finally:
            for (subject,) in db.execute("SELECT id FROM auth.users WHERE email IN (%s,%s)", (email, denied)):
                client.delete(f"{auth}/admin/users/{subject}", headers=headers).raise_for_status()
            db.execute("DELETE FROM local_purchases.subscriptions WHERE id=%s", (purchase,))
            ids = [m["ID"] for m in client.get(mailbox).json()["messages"]
                   if m["To"][0]["Address"] in (email, denied)]
            if ids:
                client.request("DELETE", mailbox, json={"IDs": ids}).raise_for_status()


if __name__ == "__main__":
    main()
