# Technology and Era Decisions

**Request:** "AJAX-era JavaScript, Backbone.js, 2005-2012; modernization target React / Angular / Vue with TypeScript." Backbone.js was first released in 2010, so the profile is the **2010-2012** part of the range.

| Choice | Rationale | Evidence |
| --- | --- | --- |
| Backbone 0.9.2 | Latest stable release in March 2012 within the window; uses Underscore and jQuery; has `Backbone.sync` as the documented extension point | Header says 0.9.2 and `Backbone.VERSION = '0.9.2'`; identical bytes from GitHub tag, jsDelivr and unpkg; npm publish time 2012-03-21 |
| Underscore 1.3.3 | Backbone 0.9.2's matching dependency; has `_.template` with `<%- %>` escaping | Identical bytes from GitHub tag and cdnjs; npm publish time 2012-04-10 |
| jQuery 1.8.3 | jQuery 1.x of late 2012 | Identical bytes from code.jquery.com and cdnjs; npm publish time 2012-12-01 |
| Replace `Backbone.sync` with an RPC adapter | The shared backend is RPC (`POST /api/group/method`), not REST; keeping Backbone's `fetch`/`save` while changing transport is the documented pattern | `core.js`; browser run |
| Hash router, one page view per route | Era norm; no pushState | `shell.js` |
| Python 2.7/3.x subset backend, SQLite | Shared unchanged with the Knockout edition so that only the UI technology differs | Same 78 tests pass |

## Mapping from the Knockout edition (verified status carried over)
Same 69 backend operations and 78 backend tests. UI rewritten idiomatically: view models and bindings became Backbone views, templates, models, collections and a router; the browser test was rewritten (54 checks); the static check now verifies Backbone structure instead of bindings. Business scope is identical; nothing was dropped.

## Not confirmed
* Official release announcements for the three libraries (only npm publish times and file headers were checked). Web search was not used; no project data was sent anywhere.
* Historic host sizing was not researched and no claim is made about it.