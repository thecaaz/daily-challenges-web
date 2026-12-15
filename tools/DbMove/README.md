# dbmove: SQLite to Postgres

Copies the database of the last 1.x release (SQLite) into Postgres for the 2.x releases, and checks the copy.

```bash
ConnectionStrings__Default="Host=...;Database=...;Username=...;Password=..." dotnet run --project tools/DbMove -- copy app.db
ConnectionStrings__Default="..." dotnet run --project tools/DbMove -- verify app.db
```

Or as an image (build context: repository root), with the SQLite file mounted read-only:

```bash
docker build -f tools/DbMove/Dockerfile -t dbmove .
docker run --rm -e ConnectionStrings__Default="..." -v "$PWD/app.db:/seed/app.db:ro" dbmove copy /seed/app.db
```

The connection string comes from the environment, as for the backend, so the password never shows in the process list.
Exit code: 0 when the copy matches, 1 when it does not, 2 on a usage error.

## What `copy` does

1. Refuses a SQLite file that is not at the last 1.x migration (`20261203221709_AddAdminAuditEntries`): start the
   last 1.x release on it once first. Refuses a Postgres database that already has rows.
2. Creates the schema with the backend's migrations, exactly as the app expects it.
3. Copies every table with its original ids, parents before children, through Postgres's `COPY`, in one
   transaction: either every row arrives or none. A value Postgres rejects (for example a text longer than its
   column allows, which SQLite never checked) stops the copy.
4. Moves every id counter past the highest copied id, so the app's next insert gets a free id.
5. Runs `verify`.

## What `verify` checks

- Every row of every table, keyed by primary key, value by value: a missing row, an extra row and a changed value
  are all reported, by table, key and column. Values are never printed: they may be personal data.
- Values are compared in one text form per type. Timestamps compare at microseconds, the precision Postgres keeps
  (SQLite stored 100 ns). Binary data compares by SHA-256. The SQLite side is read directly, not through the
  conversion the copy uses, so a conversion mistake shows up as a difference.
- Every id counter is past the highest id.

The SQLite file is opened read-only and as immutable (no `-wal`/`-shm` files are created). Nothing may write to it
during the copy: stop the backend first. Immutable reading skips the write-ahead log, so a non-empty `app.db-wal`
next to the file is refused: its changes would be missing. A cleanly stopped backend leaves none.

## Practice run

`practice/run.sh` rehearses the whole move on a copy of a production backup, in throwaway containers on their own
network (nothing of the running stacks is touched). Needs Docker, curl and python3.

```bash
tools/DbMove/practice/run.sh                      # newest ~/Backups/dailychallenges/dailychallenges-*.tar.gz
tools/DbMove/practice/run.sh path/to/backup.tar.gz
```

1. **Before the downtime:** Postgres starts; the old release (`OLD_IMAGE`, default the one production runs) starts
   on the copy; a practice user registers; every API answer is recorded, as every user (with access tokens signed
   by the run's own JWT key), plus every screenshot and game image by SHA-256.
2. **Downtime, timed:** stop the old backend, `dbmove copy`, start the new backend until `/api/health/ready`.
3. **After:** the same requests against the new backend, compared with the old answers. Then: login of the
   practice user (password hash moved), login in other case, a wrong password, a duplicate name in other case, a
   new registration and a submission (the id counters), its screenshot byte for byte, a second submission (409).

The new backend and dbmove images are built from the checkout unless `NEW_IMAGE` / `DBMOVE_IMAGE` name one.
It ends with `PASSED` (exit code 0) when the copy is verified, every answer is identical, all checks are ok and the
new backend logged no errors. Differences only in format are reported but not counted: timestamps with another
number of digits for the same instant, signed screenshot URLs with another expiry. A list that has the same items in
another order is a difference.

Each run gets a folder in `~/dbmove-practice/` (`WORK_ROOT`) with `old.json`, `new.json` and `differences.txt`
(JSON paths, no values). They hold production data: delete the folder when done. The database copy is deleted at
the end of the run.
