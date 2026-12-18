# Known Limitations

## Environment and era
1. **Python 3.14 and Edge 159 were used, not period software.** The backend is limited to the 2.7/3.x common subset and the UI to 2012-era JavaScript (checked statically, plus run in a modern browser). Nothing ran on Python 2.7, IE or old Firefox.
2. **SQLite instead of a period server database.** Chosen so the sample is self-contained and resettable.
3. **Era fit.** Backbone 0.1.0 appeared in October 2010 (from memory: **unverified**). Registry publish times checked in this session: Backbone 0.9.2 on 2012-03-21, Underscore 1.3.3 on 2012-04-10, jQuery 1.8.3 on 2012-12-01. These are npm publish times, not official release announcements, so they are indicative only. The requested 2005-2012 range is covered only for its 2010-2012 part.
4. **Browser features.** The UI uses `JSON.stringify`, `FileReader` and `toISOString`. IE 6/7 lack native JSON, and IE 6-9 lack `FileReader` (no uploads); `toISOString` needs IE 9+. Not tested; a JSON shim and polyfills would be required.
5. **Hash routing only.** Backbone 0.9.2 history without pushState, as was usual in 2012; `Backbone.history.start()` runs on DOM ready.

## Security (non-production system)
6. PBKDF2-HMAC-SHA1, 10,000 iterations: period-typical, below current guidance. Bearer token kept in JavaScript memory; downloads and reports put it in the query string.
7. HTTP on loopback only. No TLS, CSRF tokens, rate limiting or security headers beyond `nosniff` and `no-store`.
8. Anyone with write access to the SQLite file bypasses all application checks.
9. Input checks that run before a transaction opens raise `ValidationError` without an audit row; only rejections inside a transaction are audited.
10. Escaping depends on using the escaping template tag; a static check enforces it for `index.html`, not for strings built in JavaScript (`BaseView.notice` uses `.text()`, which is safe).

## Functional
11. Every read takes a write transaction (session refresh), so SQLite serialises requests.
12. No paging; lists are capped by `search.max.rows`. No print preview.
13. While a request is in flight every button in the page is disabled; there is no per-action progress or cancel.
14. The password-reset operation for other users exists in the API but no screen calls it. Installment payment has an API but no screen.
15. Single-treaty reinsurance share over retention only.

## Verification gaps
16. See `TEST_COVERAGE.md` for the browser and Python paths that are not exercised.
17. Size is **3,182** code lines of application + tests (`scripts/count-loc.ps1`), below the ~10,000-line default. Breadth and verified correctness were preferred over volume.
18. Token and time usage for building this repository are unavailable to the assistant; `docs/token-usage-and-time.html` says so.
19. No `LICENSE` file for this repository: the owner must choose one.