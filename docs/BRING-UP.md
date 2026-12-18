# Bring-up

Prerequisite: Python 3 (3.14.11 used; Python 2.7 **not run**). No packages.

```powershell
$env:PINS_DEMO_PASSWORD = '<10+ chars, letters and digits>'
./scripts/setup.ps1
./scripts/run.ps1
./scripts/test.ps1 -Browser "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
```
Open http://127.0.0.1:8085/ and sign in as `demo01`..`demo12`: AGENT (01, 02, 10), UNDERWRITER (03, 04, 11), ADMIN (05), ADJUSTER (06, 07, 12), BILLING (08, 09).

Optional scheduler: set `PINS_BATCH_USER` and `PINS_BATCH_PASSWORD` (environment only) before `run.ps1`.

Reset: `python -I -c "import sys; sys.path.insert(0,'backend'); from pins import dbtool; sys.exit(dbtool.main(['reset','--db','data/pins-demo.db']))"` asks for the phrase `DELETE PINS DEMO DATA`, then you must seed and provision again.

Regenerate generated documents: `python -I tools/qa/gen-api-contract.py`.

Untested on a period host: Python 2.7, IE 8/9 or Firefox 4-16, IE 6-8 would need a JSON shim and cannot upload files.