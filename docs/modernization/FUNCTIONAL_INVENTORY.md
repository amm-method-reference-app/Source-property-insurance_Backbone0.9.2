# Functional Inventory

Rows map each user-visible function to the Backbone view that drives it, the API operation, and the evidence. Evidence: **PY** = Python test, **BR** = exercised in the browser run, **-** = implemented, not executed by a test. The 69 operations are listed with arguments and permissions in `API_CONTRACT.md`.

| Area | Backbone view (file) | Operations | Perm | Evidence |
| --- | --- | --- | --- | --- |
| Sign in / out, role-gated menu, session expiry redirect | `LoginView`, `ShellView` (`shell.js`) | `POST /api/login`, `auth/whoami`, `POST /api/logout` | none / session | PY BR |
| Dashboard, notifications, tasks | `DashboardView` (`customers.js`) | `admin/dashboard`, `my_notifications`, `mark_read`, `open_tasks`, `complete_task` | CUSTOMER_READ | PY BR (mark_read, complete: -) |
| Customers, properties | `CustomersView` | `customers/search`, `get`, `create`, `update`, `add_property` | CUSTOMER_READ / WRITE | PY BR (update: -) |
| Policy search and detail | `PoliciesView` | `policies/search`, `get` | CUSTOMER_READ | PY BR |
| Quote, renew | `PoliciesView` | `policies/quote`, `renew` | POLICY_QUOTE | PY BR (renew: PY) |
| Bind, activate | `PoliciesView` | `policies/bind`, `activate` | POLICY_BIND | PY BR |
| Underwriting referral | `PoliciesView` | `policies/decide_referral` | UW_DECIDE | PY |
| Endorse, cancel, reinstate | `PoliciesView` | `policies/endorse`, `cancel`, `reinstate` | POLICY_ADMIN | PY |
| Documents, letters | `PoliciesView` | `POST /api/documents/upload`, `GET /download`, `admin/generate_letter` | POLICY_QUOTE / CUSTOMER_READ | PY (browser upload: -) |
| Reinsurance | `PoliciesView` | `finance/treaties`, `cede_policy`, `cessions` | UW_ADMIN | PY |
| Claims | `ClaimsView` | `claims/search`, `get`, `fnol`, `assign`, `set_reserve`, `settle`, `deny`, `close`, `flag_fraud` | CLAIM_WRITE | PY BR (assign, deny, close, fraud: PY or -) |
| Claim payment | `ClaimsView` | `claims/pay` | CLAIM_PAY + approval limit | PY BR |
| Recoveries | `ClaimsView` | `finance/open_recovery`, `receive_recovery`, `recoveries` | CLAIM_WRITE | PY |
| Invoices and payments | `BillingView` | `billing/search`, `get`, `for_policy`, `pay`, `pay_installment` | BILLING_WRITE | PY BR |
| Payment plans | `BillingView` | `finance/create_plan`, `installments` | BILLING_WRITE | PY |
| Refunds (four-eyes) | `BillingView` | `finance/request_refund`, `decide_refund`, `refunds`, `find_refund` | BILLING_WRITE / REFUND_APPROVE | PY (approval click: -) |
| Commissions | `BillingView` | `finance/accrue_commissions`, `mark_commission_paid`, `commissions` | BILLING_WRITE | PY |
| Ledger | `BillingView` | `ledger/trial_balance`, `entries_for` | LEDGER_VIEW | PY BR (entries_for: -) |
| Users, configuration | `AdminView` | `admin/users`, `create_user`, `set_user_active`, `config`, `set_config`, `role_permissions` | ADMIN | PY (role_permissions: -) |
| Moratoria | `AdminView` | `admin/moratoria`, `add_moratorium` | UW_ADMIN | PY |
| Batch jobs | `AdminView` | `jobs/run` (6 jobs), `jobs/history` | JOB_RUN | PY BR (LEDGER_CHECK) |
| Audit | `AdminView` | `audit/search` | AUDIT_VIEW | PY BR |
| Reports (CSV) | `AdminView` link | `GET /report` | REPORT | PY BR |
| Password change / reset | `AdminView` | `auth/change_password`, `auth/reset_password` | session / ADMIN | PY (UI: -) |

## Batch jobs
`EXPIRE_POLICIES`, `MARK_OVERDUE`, `RENEWAL_QUOTES`, `FRAUD_SCAN`, `RESERVE_SWEEP`, `LEDGER_CHECK` (fails and logs FAILED if any journal is unbalanced). Optional scheduler thread in `server.py`, not tested.

## Not implemented (declared)
Print preview, paging, e-mail delivery, real payment gateways, external reinsurer feeds, self-service password reset, multi-language UI, a password-reset screen for other users (the operation exists, the page does not call it).
