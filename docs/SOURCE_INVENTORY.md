# Source Inventory

Regenerate with `./scripts/count-loc.ps1 -Inventory` (code lines exclude blanks and comment-only lines).

| Path | Role | Code lines |
| --- | --- | --- |
| `backend/pins/*.py` (10) | Application: rules, db, auth, services, facade, HTTP, dbtool (shared with the Knockout edition, unchanged) | 1,738 |
| `web/js/core.js`, `models/models.js`, `views/*.js` (8) | Application: Backbone UI | 517 |
| `tests/py/*.py`, `tests/js/*.py` (5) | Tests and browser driver | 927 |
| `tools/qa/*.py` (3) | Static check, seed profile, API contract generator | 307 |
| `web/index.html`, `web/css/pins.css` | Markup (page + 22 templates) / CSS | 207 / 26 |
| `db/01_schema.sql` | SQL schema | 104 |
| `scripts/*.ps1` | Setup, run, test, LOC | 77 |
| `web/js/lib/` | Vendored Backbone 0.9.2, Underscore 1.3.3, jQuery 1.8.3: not counted | - |

Scale figure (application + tests): **3,182** code lines.