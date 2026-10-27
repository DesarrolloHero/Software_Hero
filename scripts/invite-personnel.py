#!/usr/bin/env python3
"""Invite active personnel using work email. Dry-run unless --execute is supplied."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


def load_environment(path: Path = Path(".env.local")) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if line and not line.startswith("#") and "=" in line:
            name, value = line.split("=", 1)
            os.environ.setdefault(name.strip(), value.strip().strip("'\""))


def request(url: str, secret: str, *, method: str = "GET", payload: object | None = None):
    body = None if payload is None else json.dumps(payload).encode("utf-8")
    call = urllib.request.Request(
        url,
        data=body,
        method=method,
        headers={
            "apikey": secret,
            "Authorization": f"Bearer {secret}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(call, timeout=30) as response:
        return json.loads(response.read() or b"null")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--execute", action="store_true")
    parser.add_argument(
        "--email",
        help="Limit the dry run or invitation to one active personnel email.",
    )
    arguments = parser.parse_args()
    load_environment()
    base = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "").rstrip("/")
    secret = os.environ.get("SUPABASE_SECRET_KEY", "")
    redirect = os.environ.get("EMPLOYEE_INVITE_REDIRECT_URL", "")
    if not base or not secret or (arguments.execute and not redirect):
        print("Missing Supabase configuration or EMPLOYEE_INVITE_REDIRECT_URL", file=sys.stderr)
        return 2
    personnel = request(
        base + "/rest/v1/personnel_employees?select=work_email&employment_status=eq.active",
        secret,
    )
    emails = sorted({str(row["work_email"]).strip().casefold() for row in personnel if row.get("work_email")})
    if arguments.email:
        requested_email = arguments.email.strip().casefold()
        if requested_email not in emails:
            print(
                f"The requested email is not an active personnel record: {requested_email}",
                file=sys.stderr,
            )
            return 3
        emails = [requested_email]
    users_payload = request(base + "/auth/v1/admin/users?per_page=1000", secret)
    users = users_payload.get("users", users_payload if isinstance(users_payload, list) else [])
    existing = {str(user.get("email", "")).strip().casefold() for user in users}
    pending = [email for email in emails if email not in existing]
    print(f"Active personnel emails: {len(emails)}")
    print(f"Existing Auth users: {len(emails) - len(pending)}")
    print(f"Pending invitations: {len(pending)}")
    if not arguments.execute:
        print("Dry run completed; no invitations were sent")
        return 0
    sent = failed = 0
    endpoint = base + "/auth/v1/invite?redirect_to=" + urllib.parse.quote(redirect, safe="")
    for email in pending:
        try:
            request(endpoint, secret, method="POST", payload={"email": email})
            sent += 1
        except urllib.error.HTTPError:
            failed += 1
    print(f"Invitations sent: {sent}; failed: {failed}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
