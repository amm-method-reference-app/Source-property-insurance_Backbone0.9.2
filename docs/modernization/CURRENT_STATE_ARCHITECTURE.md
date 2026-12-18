# Current-State Architecture

Evidence: read from this repository's source. "Verified" means executed on the build host (see `../STATUS.md`).

## 1. Topology
```
Browser: Backbone 0.9.2 + Underscore 1.3.3 + jQuery 1.8.3     web/index.html (one page, 22 Underscore templates)
   |  HashRouter (#dashboard, #policies/123 ...)  ->  page views  ->  models / collections  ->  Backbone.sync (replaced, see 3.2)
   |  HTTP POST /api/<group>/<method>, JSON bodies, header X-Pins-Token         127.0.0.1 only
   v
backend/pins/server.py  (ThreadingMixIn + http.server; static files from web/)
   v
App.call(group, method, token, kwargs)   whitelist of 69 operations (docs/modernization/API_CONTRACT.md)
   v
Service classes -> permission check -> one SQLite transaction -> rules.py (pure) -> audit
```
The Python backend is **shared unchanged** with the Knockout 2.2.1 edition of PINS; only `web/` differs. Backend details: `BUSINESS_RULES.md`, `DATA_MODEL.md`, `API_CONTRACT.md`.

## 2. Client structure (`web/js`, 517 code lines)
| File | Backbone constructs | Responsibility |
| --- | --- | --- |
| `core.js` | `Pins` namespace (`Backbone.Events`), `Pins.session` model, `Backbone.sync` replacement, `Pins.BaseView` | RPC transport, token handling, 401 handling, escaping template helper, view base class |
| `models/models.js` | 3 models with `rpc` tables and `parse`/`validate`; 15 collections | Maps read/create/update to RPC routes |
| `views/shell.js` | `LoginView`, `ShellView`, `Router` | Sign-in, role-gated menu, hash routing, view life cycle |
| `views/customers.js` | `DashboardView`, `CustomersView` | Dashboard, customers, properties |
| `views/policies.js` | `PoliciesView` | Quote, underwriting, bind, endorse, documents, letters, cession |
| `views/claims.js` | `ClaimsView` | FNOL, reserve, pay, settle, recoveries |
| `views/billing.js` | `BillingView` | Invoices, refunds, plans, commissions, ledger |
| `views/admin.js` | `AdminView` | Users, config, moratoria, jobs, audit, reports, password |

## 3. How the Backbone pieces actually work here
1. **Views** are page-sized. `ShellView.show(id)` creates one view per route over the shared `#content` element and calls `start()`; `close()` removes its events, empties the element and sets `dead` so late responses are ignored (found by a flaky browser test, then fixed).
2. **Models and collections do not use REST.** The API is RPC, so `Backbone.sync` is replaced in `core.js`: each model/collection declares `rpc: { read|create|update: { route, args() } }`. `fetch()`, `save()` and `parse()` still work normally. Only the newest read of a given object may update it (out-of-order replies are dropped).
3. **Templates** are Underscore templates in `<script type="text/template">` blocks; all text is output with the escaping tag, raw output only for numbers and formatted money (a static check enforces this).
4. **Routing** uses hash fragments (`Backbone.history.start()` without pushState, the 2012 norm). `#policies/123` opens that policy; a route the role may not see redirects to `#dashboard`.
5. **Events** are declared per view in `events: { 'click #id': 'method' }` and delegated from the view element.
6. **Permissions** shown in the UI come from `auth/whoami`; they only hide controls. The server re-checks every call (**verified**: 403 when bypassing the UI, 401 without a token).
7. **Busy state** is a global `busy` event (`Pins.on('busy')`) driving the "working..." indicator; there is no per-button disabling, so double clicks can submit twice (known limitation).

## 4. Cross-cutting backend behaviour
Unchanged from the shared backend: one transaction per operation with ledger and audit inside it, per-call authorization, PBKDF2-HMAC-SHA1 (10,000 iterations, per-user salt), 30-minute idle timeout, lockout after 5 failures, counter-table ids, SQLite write lock.

## 5. Architectural smells (intentional, useful for modernization)
* Global namespace `Pins` and global `Backbone.sync` override.
* Views build HTML from templates and read values with jQuery selectors (`field('#id')`); there is no two-way binding.
* The same select-and-filter code is repeated per page view; models are thin (`rpc` tables), logic is in views.
* Responses are not cached; every action refetches lists.
* Report and download URLs carry the session token in the query string.
* Hash URLs and an application-level `dead` flag stand in for a component life cycle.
