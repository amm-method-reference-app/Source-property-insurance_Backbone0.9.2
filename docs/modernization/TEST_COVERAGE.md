# Test Coverage

Three states: **Verified by execution**, **Statically checked**, **Not run**.

## Verified by execution (Windows 11, Python 3.14.11, Microsoft Edge 159.0.4402.55)
| Suite | Command | Result |
| --- | --- | --- |
| Python unit + integration | `cd tests/py; python -W ignore -I -m unittest discover -s . -p "test_*.py"` | 78 tests, OK (29 rules, 49 services) |
| Browser end to end (Backbone UI) | `cd tests/js; python -W ignore -I browser_test.py <msedge.exe>` | 54 of 54 checks, repeated 8 times in a row with the same result |
| Static checks | `python -W ignore -I tools/qa/static-check.py` | 0 problems |
| Mutation of the checks | `... static-check.py --mutate` | 9 of 9 injected defects caught |
| DB tools | `scripts/setup.ps1` | init, seed, provision succeeded |
| API contract generation | `python -I tools/qa/gen-api-contract.py` | 69 operations written to `API_CONTRACT.md` |

## What the browser run covers
Library versions in the page (Backbone 0.9.2, Underscore 1.3.3, jQuery 1.8.3); login failure and success; role-gated menu; router landing, hidden-page redirect, customers page, deep link `#policies/<id>`; customer create, duplicate refusal, client-side validation; property add; quote link carrying the property id; quote, bind, activate; claim FNOL, reserve, payment, over-reserve rejection; invoices and balanced ledger; job run and job history; audit list; CSV link and download; link refresh on report change; HTTP 403 when bypassing the UI and 401 without a token; token cleared on sign out; button disabling while a request is in flight; markup in data rendered as text.

## Coverage gaps (honest list)
* Browser: file upload, refund approval click, installment payment (no UI), password change screen, user create/toggle, config save, moratorium add, keyboard navigation, layout at 1024x768, back/forward navigation.
* Python: `customers/update`, claim `deny` and `flag_fraud`, the data effects of `RENEWAL_QUOTES`, `MARK_OVERDUE`, `RESERVE_SWEEP`, scheduler thread.
* Two defects were found only because the browser test was run repeatedly: late responses from a closed page view, and out-of-order replies to overlapping searches. Both are fixed; there is no dedicated unit test for them beyond the repeated browser run.

## Not run
Python 2.7; IE 6-9; Firefox 3.5-era browsers; Windows XP/7; load or concurrency stress; accessibility review.