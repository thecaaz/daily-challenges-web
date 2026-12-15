"""API side of a practice run: the same requests against the old (SQLite) and the new (Postgres) backend.

  api.py targets  <work-dir> <app.db>      ids of users, games, leagues, submissions and scoring days to ask about
  api.py practice-user <work-dir> <url>    registers the practice user and logs it in
  api.py capture  <work-dir> <url> <side>  sends every request, stores the answers in <work-dir>/<side>.json
  api.py compare  <work-dir>               compares old.json with new.json, writes differences.txt
  api.py checks   <work-dir> <url> <screenshot> <thumbnail>
                                           login in another case, registration, a submission and its screenshot

Requests are made as every user, with access tokens signed by the run's own JWT key (PRACTICE_JWT_KEY), so each
user's own views (dashboard, notifications, leagues, friends) are compared too. Output never contains response
values, which may be personal data: only request names, JSON paths and counts.
"""

import base64
import concurrent.futures
import copy
import datetime
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import sys
import time
import urllib.error
import urllib.request

PAGE_SIZE = 100
MAX_PAGES = 50
PARALLEL_REQUESTS = 8
TOKEN_LIFETIME_SECONDS = 3600
MAX_LISTED_DIFFERENCES = 30
PRACTICE_PASSWORD = "practice-run-password"
ADMIN_ROLE = "Admin"
ROLE_CLAIM = "role"

TIMESTAMP = re.compile(r"^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,7}))?(Z|[+-]\d{2}:\d{2})?$")
SIGNED_URL_PARAMS = re.compile(r"([?&])(exp|sig)=[^&]*")
COMPARED_HEADERS = ("content-type", "last-modified", "etag")


# ---------------------------------------------------------------- files

def read_json(path):
    with open(path, encoding="utf-8") as file:
        return json.load(file)


def write_json(path, value):
    with open(path, "w", encoding="utf-8") as file:
        json.dump(value, file, ensure_ascii=False, indent=1, sort_keys=True)


# ---------------------------------------------------------------- http

def request(base_url, method, path, token=None, body=None, content_type=None):
    """(status, headers, body bytes) of one request; error statuses are answers too, not exceptions."""
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    if content_type:
        headers["Content-Type"] = content_type
    req = urllib.request.Request(base_url + path, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as response:
            return response.status, {k.lower(): v for k, v in response.headers.items()}, response.read()
    except urllib.error.HTTPError as error:
        return error.code, {k.lower(): v for k, v in error.headers.items()}, error.read()


def post_json(base_url, path, value, token=None):
    status, _, body = request(base_url, "POST", path, token, json.dumps(value).encode(), "application/json")
    return status, parse_json(body)


def parse_json(body):
    try:
        return json.loads(body) if body else None
    except ValueError:
        return None


def multipart(fields, files):
    boundary = secrets.token_hex(16)
    parts = []
    for name, value in fields.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    for name, (filename, content_type, data) in files.items():
        parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"; filename="{filename}"\r\n'
                     f'Content-Type: {content_type}\r\n\r\n'.encode() + data + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


# ---------------------------------------------------------------- tokens

def b64url(data):
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def b64url_decode(text):
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


class TokenMinter:
    """Access tokens for any user, shaped like the practice user's real token (same claim names, issuer, audience)."""

    def __init__(self, practice, key):
        header, payload, _ = practice["token"].split(".")
        self._header = header
        self._template = json.loads(b64url_decode(payload))
        self._id_claim = next(k for k, v in self._template.items() if v == str(practice["id"]))
        self._name_claim = next(k for k, v in self._template.items() if v == practice["username"])
        self._key = key.encode()

    def token_for(self, user):
        payload = copy.deepcopy(self._template)
        payload[self._id_claim] = str(user["id"])
        payload[self._name_claim] = user["username"]
        if "tv" in payload:
            payload["tv"] = user["tokenVersion"]
        payload.pop(ROLE_CLAIM, None)
        if user["isAdmin"]:
            payload[ROLE_CLAIM] = ADMIN_ROLE
        now = int(time.time())
        payload["exp"] = now + TOKEN_LIFETIME_SECONDS
        if "nbf" in payload:
            payload["nbf"] = now - 60
        if "iat" in payload:
            payload["iat"] = now - 60
        signed = f"{self._header}.{b64url(json.dumps(payload, separators=(',', ':')).encode())}"
        signature = hmac.new(self._key, signed.encode(), hashlib.sha256).digest()
        return f"{signed}.{b64url(signature)}"


# ---------------------------------------------------------------- targets

def targets(work_dir, db_path):
    """What to ask about, read once from the SQLite file, so both sides get exactly the same requests."""
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    users = [{"id": r[0], "username": r[1], "isAdmin": bool(r[2]), "tokenVersion": r[3]}
             for r in db.execute('SELECT "Id", "Username", "IsAdmin", "TokenVersion" FROM "Users" ORDER BY "Id"')]
    games = [r[0] for r in db.execute('SELECT "Id" FROM "Games" ORDER BY "Id"')]
    leagues = [r[0] for r in db.execute('SELECT "Id" FROM "Leagues" ORDER BY "Id"')]
    submissions = [r[0] for r in db.execute('SELECT "Id" FROM "Submissions" ORDER BY "Id"')]
    days = [[r[0], r[1][:10]] for r in db.execute(
        'SELECT DISTINCT "GameId", "ScoringDay" FROM "Submissions" ORDER BY "GameId", "ScoringDay"')]
    db.close()
    write_json(os.path.join(work_dir, "targets.json"), {
        "users": users, "games": games, "leagues": leagues, "submissions": submissions, "days": days})
    print(f"  {len(users)} users, {len(games)} games, {len(leagues)} leagues, "
          f"{len(submissions)} submissions on {len(days)} game days")


def plan(t):
    """(viewer user id or None, path, kind) for every request; kind is json, paged or binary."""
    requests = []
    games, leagues, users = t["games"], t["leagues"], [u["id"] for u in t["users"]]
    admin = next((u["id"] for u in t["users"] if u["isAdmin"]), None)

    def add(viewer, path, kind="json"):
        requests.append((viewer, path, kind))

    add(None, "/api/games")
    add(None, "/api/achievements")
    for g in games:
        add(None, f"/api/games/{g}")
        add(None, f"/api/games/{g}/image", "binary")
        add(None, f"/api/games/{g}/highscore")
        add(None, f"/api/submissions/game/{g}/available-dates")
        add(None, f"/api/submissions/game/{g}/today-submitters")
    for u in users:
        add(None, f"/api/users/{u}/profile?topGames=50")
        add(None, f"/api/users/{u}/achievements")
    for s in t["submissions"]:
        add(None, f"/api/submissions/{s}/screenshot", "binary")
        add(None, f"/api/submissions/{s}/screenshot?size=thumb", "binary")

    if admin is not None:
        add(admin, "/api/admin/users", "paged")
        for u in users:
            add(admin, f"/api/admin/users/{u}/xp-events", "paged")
        for g in games:
            add(admin, f"/api/submissions/game/{g}/unfiltered")
        for g, day in t["days"]:
            add(admin, f"/api/submissions/game/{g}?scoringDay={day}", "paged")
            add(admin, f"/api/submissions/game/{g}/winner?scoringDay={day}")
        for s in t["submissions"]:
            add(admin, f"/api/submissions/{s}")

    for u in users:
        for path in ("/api/auth/me", "/api/dashboard", "/api/games", "/api/notifications/unread-count",
                     "/api/users/me/profile?topGames=50", "/api/users/me/achievements", "/api/friends",
                     "/api/friends/requests/incoming", "/api/friends/requests/sent", "/api/leagues",
                     "/api/leagues/invitations/pending"):
            add(u, path)
        add(u, "/api/notifications", "paged")
        for g in games:
            add(u, f"/api/games/{g}/overview?include=availableDates,hasSubmitted")
            add(u, f"/api/games/{g}/highscore")
            add(u, f"/api/games/{g}/personal-highscore")
            add(u, f"/api/submissions/game/{g}/has-submitted")
        for league in leagues:
            add(u, f"/api/leagues/{league}")
            add(u, f"/api/leagues/{league}/game-summaries?days=30", "paged")
            for g in games:
                add(u, f"/api/leagues/{league}/leaderboard?gameId={g}")
        for other in users:
            if other != u:
                add(u, f"/api/friends/status/{other}")
                add(u, f"/api/users/{u}/head-to-head/{other}")
                add(u, f"/api/users/{other}/profile?topGames=50")
    return requests


# ---------------------------------------------------------------- capture

def answer(base_url, path, token, kind):
    if kind == "paged":
        pages = []
        separator = "&" if "?" in path else "?"
        for page in range(1, MAX_PAGES + 1):
            status, headers, body = request(base_url, "GET", f"{path}{separator}page={page}&pageSize={PAGE_SIZE}", token)
            data = parse_json(body)
            pages.append({"status": status, "body": data})
            items = data if isinstance(data, list) else (data or {}).get("items") if isinstance(data, dict) else None
            if status != 200 or not isinstance(items, list) or len(items) < PAGE_SIZE:
                break
        return {"pages": pages}

    status, headers, body = request(base_url, "GET", path, token)
    record = {"status": status, "headers": {h: headers[h] for h in COMPARED_HEADERS if h in headers}}
    if kind == "binary" and status == 200:
        record["sha256"] = hashlib.sha256(body).hexdigest()
        record["length"] = len(body)
    else:
        record["body"] = parse_json(body) if body else None
    return record


def capture(work_dir, base_url, side):
    t = read_json(os.path.join(work_dir, "targets.json"))
    minter = TokenMinter(read_json(os.path.join(work_dir, "practice-user.json")), os.environ["PRACTICE_JWT_KEY"])
    users = {u["id"]: u for u in t["users"]}
    tokens = {u: minter.token_for(users[u]) for u in users}
    requests = plan(t)

    def run(item):
        viewer, path, kind = item
        name = f"{'anonymous' if viewer is None else f'user {viewer}'}: GET {path}"
        return name, answer(base_url, path, tokens.get(viewer), kind)

    started = time.monotonic()
    with concurrent.futures.ThreadPoolExecutor(PARALLEL_REQUESTS) as pool:
        answers = dict(pool.map(run, requests))
    write_json(os.path.join(work_dir, f"{side}.json"), answers)

    statuses = {}
    for record in answers.values():
        for status in [p["status"] for p in record["pages"]] if "pages" in record else [record["status"]]:
            statuses[status] = statuses.get(status, 0) + 1
    summary = ", ".join(f"{count}x {status}" for status, count in sorted(statuses.items()))
    print(f"  {len(answers)} requests in {time.monotonic() - started:.1f} s ({summary})")
    if statuses.get(401):
        print("  401 answers: the minted access tokens were not accepted", file=sys.stderr)
        sys.exit(1)


# ---------------------------------------------------------------- compare

def as_instant(text):
    """A timestamp at microseconds in UTC, or None. No offset means UTC, as the 1.x backend meant it."""
    match = TIMESTAMP.match(text)
    if not match:
        return None
    seconds, fraction, offset = match.groups()
    instant = datetime.datetime.fromisoformat(seconds).replace(
        microsecond=int((fraction or "0").ljust(7, "0")[:6]),
        tzinfo=datetime.timezone.utc if offset in (None, "Z") else datetime.datetime.strptime(offset, "%z").tzinfo)
    return instant.astimezone(datetime.timezone.utc)


def without_signature(text):
    return SIGNED_URL_PARAMS.sub(r"\1", text).replace("?&", "?").rstrip("?&")


def normalized(value):
    """The value with format-only differences removed: timestamps as UTC instants, signed URLs without signature."""
    if isinstance(value, dict):
        return {k: normalized(v) for k, v in value.items()}
    if isinstance(value, list):
        return [normalized(v) for v in value]
    if isinstance(value, str):
        instant = as_instant(value)
        if instant:
            return instant.isoformat()
        return without_signature(value) if "sig=" in value else value
    return value


def canonical(value):
    return json.dumps(normalized(value), sort_keys=True, ensure_ascii=False)


def merged_pages(record):
    """A paged answer as one list, so an item that moved to the next page counts as reordered, not as changed."""
    if "pages" not in record:
        return record
    items, rest = [], []
    for page in record["pages"]:
        body = page["body"]
        if isinstance(body, list):
            items.extend(body)
        elif isinstance(body, dict) and isinstance(body.get("items"), list):
            items.extend(body["items"])
            rest.append({k: v for k, v in body.items() if k != "items"})
        else:
            rest.append(body)
    return {"statuses": [page["status"] for page in record["pages"]], "items": items, "rest": rest}


class Comparison:
    """Differences between two answers, by JSON path. Format-only differences are counted apart from real ones."""

    def __init__(self):
        self.real = []
        self.timestamp_format = set()
        self.signed_urls = 0

    def walk(self, path, old, new):
        if isinstance(old, dict) and isinstance(new, dict):
            for key in sorted(set(old) | set(new)):
                if key not in new:
                    self.real.append((f"{path}.{key}", "missing in new"))
                elif key not in old:
                    self.real.append((f"{path}.{key}", "only in new"))
                else:
                    self.walk(f"{path}.{key}", old[key], new[key])
        elif isinstance(old, list) and isinstance(new, list):
            if len(old) != len(new):
                self.real.append((path, f"{len(old)} items in old, {len(new)} in new"))
            elif canonical(old) != canonical(new) and sorted(map(canonical, old)) == sorted(map(canonical, new)):
                self.real.append((path, "same items, different order"))
            else:
                for i, (o, n) in enumerate(zip(old, new)):
                    self.walk(f"{path}[{i}]", o, n)
        elif isinstance(old, str) and isinstance(new, str) and old != new:
            self.compare_strings(path, old, new)
        elif old != new or type(old) is not type(new):
            self.real.append((path, "value differs"))

    def compare_strings(self, path, old, new):
        old_instant, new_instant = as_instant(old), as_instant(new)
        if old_instant and new_instant and old_instant == new_instant:
            self.timestamp_format.add(re.sub(r"\[\d+\]", "[]", path))
        elif ("sig=" in old or "sig=" in new) and without_signature(old) == without_signature(new):
            self.signed_urls += 1
        else:
            self.real.append((path, "value differs"))


def compare(work_dir):
    old, new = read_json(os.path.join(work_dir, "old.json")), read_json(os.path.join(work_dir, "new.json"))
    comparison = Comparison()
    differing = []
    for name in sorted(set(old) | set(new)):
        before = len(comparison.real)
        if name not in old or name not in new:
            comparison.real.append(("", "asked on one side only"))
        else:
            comparison.walk("$", merged_pages(old[name]), merged_pages(new[name]))
        if len(comparison.real) > before:
            differing.append((name, comparison.real[before:]))

    with open(os.path.join(work_dir, "differences.txt"), "w", encoding="utf-8") as file:
        for name, differences in differing:
            for path, kind in differences:
                file.write(f"{name}  {path}  {kind}\n")

    print(f"  {len(old)} answers compared, {len(old) - len(differing)} identical, {len(differing)} differ")
    if comparison.timestamp_format:
        print(f"  same instant, other format (not counted as a difference) at: {', '.join(sorted(comparison.timestamp_format))}")
    if comparison.signed_urls:
        print(f"  {comparison.signed_urls} signed screenshot URLs differ only in expiry and signature (not counted)")
    for name, differences in differing[:MAX_LISTED_DIFFERENCES]:
        path, kind = differences[0]
        more = f" (+{len(differences) - 1} more)" if len(differences) > 1 else ""
        print(f"  DIFF {name}  {path}  {kind}{more}")
    if len(differing) > MAX_LISTED_DIFFERENCES:
        print(f"  ... {len(differing) - MAX_LISTED_DIFFERENCES} more in differences.txt")
    sys.exit(1 if differing else 0)


# ---------------------------------------------------------------- practice user and checks

def practice_user(work_dir, base_url):
    username = f"PracticeRun{secrets.token_hex(3)}"
    status, _ = post_json(base_url, "/api/auth/register", {"username": username, "password": PRACTICE_PASSWORD})
    if status != 200:
        sys.exit(f"  registering the practice user answered {status}")
    status, body = post_json(base_url, "/api/auth/login", {"username": username, "password": PRACTICE_PASSWORD})
    if status != 200:
        sys.exit(f"  logging in as the practice user answered {status}")
    write_json(os.path.join(work_dir, "practice-user.json"),
               {"id": body["user"]["id"], "username": username, "token": body["accessToken"]})
    print(f"  registered and logged in as {username}")


class Checks:
    def __init__(self):
        self.failures = 0

    def expect(self, description, passed):
        print(f"  {'ok  ' if passed else 'FAIL'} - {description}")
        self.failures += 0 if passed else 1


def checks(work_dir, base_url, screenshot_path, thumbnail_path):
    practice = read_json(os.path.join(work_dir, "practice-user.json"))
    games = read_json(os.path.join(work_dir, "targets.json"))["games"]
    username, check = practice["username"], Checks()

    def login(name, password=PRACTICE_PASSWORD):
        return post_json(base_url, "/api/auth/login", {"username": name, "password": password})

    status, session = login(username)
    check.expect("login of a user registered on SQLite (password hash copied)", status == 200)
    check.expect("login with the username in other case", login(username.swapcase())[0] == 200)
    check.expect("login with a wrong password is refused", login(username, "wrong-password")[0] == 401)
    check.expect("registering the same name in other case is refused",
                 post_json(base_url, "/api/auth/register",
                           {"username": username.swapcase(), "password": PRACTICE_PASSWORD})[0] == 409)
    status, new_user = post_json(base_url, "/api/auth/register",
                                 {"username": f"{username}New", "password": PRACTICE_PASSWORD})
    check.expect("registering a new user (Users id counter)",
                 status == 200 and new_user["id"] > practice["id"])
    if status != 200 or session is None:
        sys.exit(1)

    token = session["accessToken"]
    with open(screenshot_path, "rb") as file:
        screenshot = file.read()
    with open(thumbnail_path, "rb") as file:
        thumbnail = file.read()
    body, content_type = multipart({"gameId": games[0], "score": "1234"}, {
        "screenshot": ("screenshot.webp", "image/webp", screenshot),
        "thumbnail": ("thumbnail.webp", "image/webp", thumbnail)})
    status, _, response = request(base_url, "POST", "/api/submissions", token, body, content_type)
    created = parse_json(response) or {}
    check.expect("a submission with screenshot (Submissions and XpEvents id counters)", status == 201)
    check.expect("the submission earned XP", (created.get("xpGain") or 0) > 0)

    submission = created.get("submission") or {}
    url = submission.get("screenshotUrl")
    stored = request(base_url, "GET", url, token)[2] if url else b""
    check.expect("its screenshot comes back byte for byte", stored == screenshot)
    status, _, _ = request(base_url, "POST", "/api/submissions", token, body, content_type)
    check.expect("a second submission for the same game and day is refused", status == 409)
    sys.exit(1 if check.failures else 0)


COMMANDS = {
    "targets": lambda a: targets(a[0], a[1]),
    "practice-user": lambda a: practice_user(a[0], a[1]),
    "capture": lambda a: capture(a[0], a[1], a[2]),
    "compare": lambda a: compare(a[0]),
    "checks": lambda a: checks(a[0], a[1], a[2], a[3]),
}

if __name__ == "__main__":
    if len(sys.argv) < 2 or sys.argv[1] not in COMMANDS:
        sys.exit(__doc__)
    COMMANDS[sys.argv[1]](sys.argv[2:])
