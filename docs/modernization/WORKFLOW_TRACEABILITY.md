# Workflow Traceability

UI event -> view handler -> model/collection or `act()` -> API route -> service -> tables -> test. File names are under `web/js/` unless stated.

| # | Workflow | Event and handler | Route | Service | Writes | Tests |
| --- | --- | --- | --- | --- | --- | --- |
| W1 | Sign in / out | `submit form` -> `LoginView.submit` -> `Pins.login`; `click #logoutLink` -> `ShellView.logout` | `/api/login`, `auth/whoami`, `/api/logout` | `AuthService` | `pins_session`, audit | `AuthTests`; browser: bad login, agent/admin login, sign out, token cleared |
| W2 | Create customer | `click #createCustomer` -> `CustomersView.create` -> `Customer.save` (create) | `customers/create` | `CustomerService.create` | `pins_customer` | `test_duplicate_customer_refused`; browser: create, duplicate, empty-name validation |
| W3 | Edit contact | `click #saveContact` -> `Customer.save` (update) | `customers/update` | `CustomerService.update` | `pins_customer` | not covered by a test |
| W4 | Add property | `click #addProp` -> `act()` | `customers/add_property` | `CustomerService` | `pins_property` | `test_validation`; browser |
| W5 | Quote | `click #quoteBtn` -> `Policy.save` (create) | `policies/quote` | `PolicyService.quote` + `Rating` | `pins_policy`, event, task/notification | `test_quote_rules`, `test_referral_flow...`; browser |
| W6 | Referral decision | `click #approveBtn / #declineBtn` -> `step()` | `policies/decide_referral` | `PolicyService` | policy status, event | `test_referral_flow...` |
| W7 | Bind / activate | `click #bindBtn / #activateBtn` | `policies/bind`, `activate` | `PolicyService` | status, `pins_invoice`, ledger | `test_full_policy_life_cycle`; browser |
| W8 | Endorse / cancel / reinstate / renew | `click #endorseBtn ...` | `policies/endorse`, `cancel`, `reinstate`, `renew` | `PolicyService` | policy, events | `test_full_policy_life_cycle` |
| W9 | First notice of loss | `click #fnolBtn` -> `Claim.save` (create) | `claims/fnol` | `ClaimService.fnol` | `pins_claim` | `test_fnol_rules`; browser |
| W10 | Reserve and pay | `click #reserveBtn / #payBtn` | `claims/set_reserve`, `pay` | `ClaimService` | claim, payment, ledger | `test_claim_workflow_and_ledger`, `test_payment_above_limit_needs_admin`; browser incl. over-reserve rejection |
| W11 | Settle / deny / close / fraud | `click #settleBtn ...` | `claims/settle`, `deny`, `close`, `flag_fraud` | `ClaimService` | claim | `test_claim_workflow_and_ledger` (settle, close) |
| W12 | Recovery | `click #recBtn`, `.receive` | `finance/open_recovery`, `receive_recovery` | `FinanceService` | `pins_recovery`, ledger | `test_recovery_cannot_exceed_expected` |
| W13 | Invoice payment | `click .pay` | `billing/pay` | `BillingService.apply_payment` | invoice, payment, ledger | `test_payments_and_overpayment`, `TransactionTests` |
| W14 | Payment plan | `click .plan` | `finance/create_plan` | `FinanceService` | plan, installments | `test_payment_plan_installments_in_order` |
| W15 | Refund | `click .refund`, `.approve`, `.reject` | `finance/request_refund`, `decide_refund` | `FinanceService` | refund, invoice, ledger | `test_refund_four_eyes`, `test_admin_cannot_approve_own_refund` |
| W16 | Commissions | `click #accrueBtn`, `.commpay` | `finance/accrue_commissions`, `mark_commission_paid` | `FinanceService` | commission, ledger | `test_commissions_accrue_once` |
| W17 | Cession | `click #cedeBtn` | `finance/cede_policy` | `FinanceService` | cession, ledger | `test_cession` |
| W18 | Documents | `click #uploadBtn` -> `Pins.upload`; download link | `/api/documents/upload`, `/download` | `DocumentService` | `pins_document`, audit | `test_documents` (browser path not run) |
| W19 | Letters | `click #letterBtn` | `admin/generate_letter` | `AdminService` | `pins_correspondence` | `test_letters` |
| W20 | Tasks, notifications | `click .done`, `.markread` | `admin/complete_task`, `mark_read` | `AdminService` | task, notification | `test_dashboard_and_tasks` |
| W21 | Users, config | `click #createUser`, `.toggle`, `.cfgsave` | `admin/create_user`, `set_user_active`, `set_config` | `AdminService` | user, config, audit | `test_user_management`, `test_config_change...` |
| W22 | Moratorium | `click #addMor` | `admin/add_moratorium` | `AdminService` | `pins_moratorium` | `test_moratorium_blocks_new_business` |
| W23 | Batch jobs | `click .job` | `jobs/run`, `jobs/history` | `JobService` | per job, `pins_job_run` | `test_jobs_run_and_log`, `test_expire_job...`, `test_failed_job_is_logged`; browser: LEDGER_CHECK |
| W24 | Reports | `change #repName` updates `#reportLink` | `GET /report` | `ReportService` | audit | `test_csv_report`; browser: link + download |
| W25 | Audit, ledger | `click #auditBtn`; billing page load | `audit/search`, `ledger/trial_balance` | `AuditService`, `LedgerService` | none | `test_audit_search`; browser |
| W26 | Routing and guards | `Backbone.Router` routes `:page`, `:page/:id` | - | - | - | browser: landing hash, hidden page redirect, deep link `#policies/<id>`, busy-time button disabling, markup escaping |

`tools/qa/static-check.py` verifies mechanically that every route string in the JavaScript is a published operation, every `events` entry names a real method and a real element id or class, every template used exists and is used, and unescaped output is limited to numbers and money. Its mutation mode shows these checks can fail.
