# Dependency Inventory

Downloaded files are untrusted data. Each was fetched over HTTPS and hashed; where two independent sources exist, their hashes were compared.

## Bundled
| Name | Version | Purpose | Source(s) | Licence | Size / SHA-256 |
| --- | --- | --- | --- | --- | --- |
| Backbone.js | 0.9.2 | Models, collections, views, router | GitHub tag 0.9.2, jsDelivr and unpkg (npm `backbone@0.9.2`): identical bytes. cdnjs returned 404 for the unminified file; its minified build reports 0.9.2 but is not bundled | MIT, from the file header "Backbone may be freely distributed under the MIT license", (c) 2010-2012 DocumentCloud | 53,103 B `C15A1434F7014905A310BD60A4D86BECCFB115F5D5BA878928943F26CAC243F4` |
| Underscore.js | 1.3.3 | Templates (`_.template`), collection helpers; required by Backbone | GitHub tag 1.3.3 and cdnjs: identical bytes | MIT, from the header | 37,390 B `49F14BAD610F40F0AE76A33C55EF89A1E694219BAB49B1B99CB53D754774C0FC` |
| jQuery | 1.8.3 | DOM, `$.ajax`, `$.parseJSON` | code.jquery.com and cdnjs: identical | MIT, from the header | 266,057 B `756D7DFAC4A35BB57543F677283D6C682E8D704E5350884B27325BADD2B3C4A7` |

Compatibility facts checked in the bundled files rather than assumed: Backbone 0.9.2 does not have `listenTo` (the code uses `on(..., context)`); Underscore 1.3.3 has `<%- %>` escaping and no `_.object`; Backbone 0.9.2 wraps error callbacks through `Backbone.wrapError`.

## Runtime (not bundled)
| Name | Version used | Notes |
| --- | --- | --- |
| Python | 3.14.11 on the test host; backend restricted to the 2.7/3.x common subset | Standard library only. Python 2.7 was **not run** |
| SQLite | the library bundled with Python 3.14.11 | public domain |
| Browser | Microsoft Edge 159.0.4402.55 (headless, test host) | Era browsers not run |

## Test-only
`tests/js/cdp.py`: a small stdlib websocket/DevTools client written for this repository.

## Third-party packages: none
No pip, npm, NuGet or Maven. Scripts use `python -I` and `PYTHONDONTWRITEBYTECODE=1`.

## Licence of this repository
**No `LICENSE` file is included**: the repository owner must choose one before publishing.

## Support status
Backbone 0.9.2, Underscore 1.3.3 and jQuery 1.8.3 are all long out of support and are bundled only to reproduce the era. **Unverified (from memory, not checked against advisories in this session):** later releases of these libraries fixed security issues that affect old versions; do not use them in production.
