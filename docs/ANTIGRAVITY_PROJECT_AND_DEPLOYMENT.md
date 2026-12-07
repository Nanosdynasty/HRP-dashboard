# HRP dashboard: Antigravity, data and deployment handoff

**Checked:** 2 December 2026. This describes the current local working copy and the Vercel staging project. Recheck the commands and service settings before a later release.

## Open the right project

In Antigravity, open this **existing local folder** as a project:

```text
C:\Users\deepak\Documents\Codex\2026-07-27\build\work\dashboard-repo
```

The repository root contains `app.py`, `requirements.txt`, `vercel.json`, `static/`, `data/`, `tests/`, `scripts/`, `supabase/` and this `docs/` folder. Do not start from a fresh GitHub clone for the next feature: this working copy currently has more than 100 modified or untracked paths that are not necessarily on GitHub or Vercel. Begin by reviewing `git status --short` and the relevant diffs. Avoid `git reset`, `git clean`, a blind `git pull`, or a blanket `git add .`.

The FastAPI application is `app:app` in `app.py`. The current local run command is:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app:app --reload --port 8000
```

Then open `http://127.0.0.1:8000/`. Local authentication and data behavior can differ from Vercel; a local page loading does not prove the hosted version works.

## What is stored where

| Place | Current role | Important limitation |
| --- | --- | --- |
| This folder / Git working tree | Python API, browser UI, tests, scripts, migration SQL, and selected files under `data/` | Uncommitted changes exist only on this computer. |
| Git repository (`.git/`) | Local commit history and branches; current branch is `main` | A commit is not a Vercel deployment, and a push does not upload private Supabase data. |
| GitHub `hrp-origin` | `https://github.com/Nanosdynasty/HRP-dashboard.git` | Choose the intended remote explicitly when pushing. |
| GitHub `origin` | `https://github.com/Nanosdynasty/dashboard-repo.git` | This is a second remote, not an alias for `hrp-origin`. |
| `data/` | Bundled source and canonical datasets used by parts of the app, including India Coal | Some large archives, notably the raw NPP DuckDB master, are excluded from Vercel; not all data has moved to Supabase. |
| `static/` | HTML, CSS, JavaScript, images and the NanoBerth interface | Data-bearing static paths must stay behind section permission checks. |
| `uploads/` | Local caches, generated files and historical storage | Ignored by Git and excluded from Vercel. On Vercel, temporary file storage is disposable. Do not use it as the only copy of new persistent data. |
| `.env` | Local credentials and configuration | Ignored by Git and excluded from Vercel. Never paste its contents into Antigravity prompts, commits, logs or browser assets. `.env.example` contains names/placeholders only. |
| `.vercel/project.json` | Local link to Vercel project `hrp-dashboard-staging` | `.vercel/` is local and ignored. Confirm the linked project before every deployment. |
| Vercel | Runs the FastAPI site and serves the staging URL `https://hrp-dashboard-staging.vercel.app/` | Deploying code does not migrate or refresh Supabase data. Background collectors are disabled in the Vercel runtime. |
| Supabase project `wgvbbrgdcthyujiphudd` | Google sign-in, private access/session tables, berthing archive, and versioned private snapshots in the `hrp-private` bucket | Only selected snapshots have been migrated; the project is not a replacement for every local dataset or collector. |

As checked on 2 December, nine baseline private snapshots were activated and read back: IMD, Southeast Asia marine and major-port weather, cyclones, river levels, news, authority notices, India source status, and berthing feeds. The older BMKG and NPP caches were deliberately not activated. These are dated copies, not proof that every source automatically refreshes. The berth feed refresh path needs separate verification.

## How code and data reach the site

```text
Antigravity edits this folder
        |
        +--> review + tests --> Git commit --> chosen GitHub remote
        |
        +--> Vercel preview deployment --> check login, APIs and UI
        |                                  --> deliberate production promotion
        |
        +--> validated data refresh --> private Supabase snapshot/table
                                        --> Vercel reads it through the server
```

`vercel.json` selects the FastAPI framework. `.vercelignore` excludes `.env`, `uploads/`, tests, docs, scripts, local databases, keys, the raw NPP DuckDB archive and other files from the deployment upload. The Vercel function uses its configured environment variables; the ignored local `.env` is **not** copied to Vercel. `cloud_snapshot_runtime.py` reads active private snapshots into disposable runtime storage. Supabase schema changes live in `supabase/migrations/` locally and must be applied to the intended Supabase project separately; a Vercel deploy does not run them.

## Safe workflow after an Antigravity feature

1. In Antigravity, tell the agent to inspect `git status --short`, read the relevant code and preserve all existing changes. State the feature and acceptance checks. Ask it to keep secrets out of prompts and outputs.
2. Review the diff. Confirm that new data files have clear provenance and that private material is not under `static/` or in a tracked file. Run the relevant tests, for example `.\.venv\Scripts\python.exe -m pytest -q tests/test_berthing_status.py` for berth changes, plus any new focused tests.
3. If the feature changes stored data, decide whether it belongs in bundled `data/`, a private Supabase table, or a versioned private snapshot. Validate and publish data separately. `scripts/seed_supabase_snapshots.py` is a controlled baseline migration utility; **do not run `--apply` blindly**, because it can replace an active snapshot and some local caches are stale.
4. Review `git diff --check` and `git status --short`. Stage and commit only the intended files. Push to the intended GitHub remote explicitly, for example `git push hrp-origin main`, after checking that `main` is the intended target. Do not assume a push deploys Vercel.
5. From this repository root, confirm `.vercel/project.json` still names `hrp-dashboard-staging`. Run `vercel deploy --dry` to inspect the upload, then `vercel deploy --project hrp-dashboard-staging` for a **preview** deployment. Inspect build logs and test the preview with an approved account and a signed-out request. Use `vercel deploy --prod --project hrp-dashboard-staging` only when intentionally updating that project's production URL.
6. Verify representative API responses, section permissions, browser views and the data timestamp on the deployed URL. A READY build does not mean a source feed refreshed. Keep the previous deployment available for rollback until the new one passes.

For a berthing feature specifically, check the official/feed timestamp, `berthing/feeds` active snapshot, `/api/berthing-status` response, NanoBerth display, and whether the refresh job has actually run. Editing or redeploying the interface alone will not update vessel line-ups.

## Security and cost boundaries

- The current target is **Vercel Hobby** and **Supabase Free**. Do not enable paid plans, paid branches, add-ons or external AI/API usage without reviewing cost first.
- Keep the Supabase secret key, OAuth credentials and other keys in local `.env` or server-side Vercel secrets only. Never place a privileged key in `static/`, `data/`, a Git commit, or a client-side environment variable.
- Preserve the server-side invitation, approval and section-permission checks when adding an API or static data path. Unknown data operations should fail closed.
- Do not claim that Render or Azure has been retired. Their live parity and exposure were not established in the latest checks.

For migration history and known gaps, read [`vercel_supabase_feasibility.md`](vercel_supabase_feasibility.md). Some older README authentication instructions describe previous deployments and should not be used as the Vercel sign-in checklist.
