# Status and Evidence

Three states: **Verified by execution**, **Statically checked**, **Not run**. Host: Windows 11, Python 3.14.11, Microsoft Edge 159.0.4402.55; no Node, Java, git or Python 2.7.

## Verified by execution
| Item | Evidence |
| --- | --- |
| 78 Python tests pass | `unittest discover` in `tests/py`: "Ran 78 tests ... OK" |
| 54 browser checks pass | `tests/js/browser_test.py` against headless Edge via DevTools: "54 of 54"; run 8 times consecutively with identical results after the fixes below |
| Static checks | `tools/qa/static-check.py`: 0 problems; `--mutate`: 9 of 9 caught |
| DB tools and server | setup (init, seed, provision) ran; server answered on loopback (shared backend; same commands as the Knockout edition) |
| API contract | `tools/qa/gen-api-contract.py` wrote 69 operations |

Defects found by running and then fixed: a closed page view still applied late responses (it overwrote the next page); overlapping searches could be answered out of order (stale list shown; found as an intermittent browser-test failure); my own use of `_.object`, which Underscore 1.3.3 does not have (caught by checking the bundled file before the first run); the browser test originally pointed at the wrong banner element.

## Statically checked only
Python 2.7-subset lint; routes, templates, event handlers and element ids cross-referenced; escaping rule for templates; ES3/ES5 syntax rule; HTML tag balance.

## Not run
Python 2.7; IE 6-9; old Firefox; load testing; browser file upload; refund-approval click; keyboard and 1024x768 layout review.

## Size (`scripts/count-loc.ps1`)
Application + tests code lines **3,182** (application 2,255 = Python 1,738 + JavaScript 517; tests 927). QA tooling 307; HTML 207; CSS 26; SQL 104; PowerShell 77. Vendored libraries excluded.