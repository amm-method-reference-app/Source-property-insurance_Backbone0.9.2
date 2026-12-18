# PINS - Property Insurance (Backbone.js 0.9.2 edition, 2010-2012 profile)

A **synthetic, non-production training system**: a legacy-style property-insurance application, built as a source repository for Method-as-Code (MaC) modernization (target: React / Angular / Vue with TypeScript). A Backbone.js 0.9.2 / Underscore 1.3.3 / jQuery 1.8.3 single-page client talks to a Python JSON service over a loopback-only HTTP API; data is a local SQLite file. No real customer data and no credentials in source. The backend is shared unchanged with the Knockout 2.2.1 edition; only `web/` differs.

| Layer | Implementation |
| --- | --- |
| Browser UI | Backbone views, models, collections and a hash router; Underscore templates; jQuery `$.ajax` (`web/`) |
| API | `backend/pins/server.py`: JSON over POST, token header, 127.0.0.1 only; 69 operations (`docs/modernization/API_CONTRACT.md`) |
| Services / rules | `services_*.py`, `rules.py`: permission check + validation + one transaction + audit per operation |
| Data | SQLite 3, `db/01_schema.sql`, integer cents, double-entry ledger |

## Honest status (evidence in `docs/STATUS.md`)
* **Verified by execution on this machine:** 78 Python tests; 54 browser checks in Microsoft Edge 159 via the DevTools protocol (8 consecutive identical runs); static checks 0 problems with 9 of 9 mutations caught; database init/seed/provision; server start.
* **Not run:** Python 2.7, IE 6-9, old Firefox, Windows XP/7. Only statically linted for 2.7/ES5 compatibility.
* **Size:** 3,182 code lines of application + tests (`scripts/count-loc.ps1`), below the ~10,000-line default; no padding.
* **No LICENSE file** is included: choose one before publishing.

## Quick start
```powershell
$env:PINS_DEMO_PASSWORD = '<your 10+ char password with letters and digits>'   # never stored
./scripts/setup.ps1
./scripts/run.ps1            # http://127.0.0.1:8085/  users demo01..demo12 (demo05 = ADMIN)
./scripts/test.ps1 -Browser "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```

## Safety rules
Seed, provision and reset refuse any database without the marker `PINS_DEMO_DATABASE_SYNTHETIC`; seed also refuses a non-empty database; reset needs the phrase `DELETE PINS DEMO DATA`. The server always binds 127.0.0.1. Passwords come from the environment and are stored only as salted PBKDF2 hashes.

Docs: `docs/modernization/` (8 files + `API_CONTRACT.md`), `docs/STATUS.md`, `docs/BRING-UP.md`, `docs/DECISIONS.md`, `docs/SOURCE_INVENTORY.md`, `docs/project-summary.html`, `docs/token-usage-and-time.html`.