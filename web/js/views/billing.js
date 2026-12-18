/* Billing, refunds, commissions and ledger view. */
(function (P, $, _, Backbone) {
    P.BillingView = P.BaseView.extend({
        events: {
            'submit #invSearchForm': 'search', 'click .pay': 'pay', 'click .refund': 'refund', 'click .plan': 'plan',
            'click .approve': 'approve', 'click .reject': 'reject', 'click #accrueBtn': 'accrue', 'click .commpay': 'commPay'
        },
        start: function () {
            this.invoices = new P.InvoiceList(); this.refunds = new P.RefundList(); this.commissions = new P.CommissionList(); this.ledger = new P.Ledger();
            this.$el.html(this.html('billing'));
            this.refresh();
        },
        refresh: function () {
            var v = this;
            v.invoices.filters = { status: v.$('#invStatus').val() || null };
            v.load(v.invoices, function () { v.$('#invList').html(v.html('invoice-rows', { rows: v.invoices.toJSON() })); });
            v.load(v.refunds, function () { v.$('#refundList').html(v.html('refund-rows', { rows: v.refunds.toJSON() })); });
            v.load(v.commissions, function () { v.$('#commList').html(v.html('commission-rows', { rows: v.commissions.toJSON() })); });
            if (P.can('LEDGER_VIEW')) {
                v.load(v.ledger, function () {
                    v.$('#ledgerState').text(v.ledger.get('balanced') ? 'Ledger balanced' : 'LEDGER OUT OF BALANCE');
                    v.$('#ledgerList').html(v.html('ledger-rows', { accounts: v.ledger.get('accounts') }));
                });
            }
        },
        search: function (e) { e.preventDefault(); this.refresh(); },
        entry: function (e) { return $.trim($(e.currentTarget).closest('tr').find('.entry').val()); },
        run: function (route, args, okText) { var v = this; v.act(route, args, okText, function () { v.refresh(); }); },
        pay: function (e) { this.run('billing/pay', { invoice_id: this.rowId(e), amount: this.entry(e) }, 'Payment applied.'); },
        refund: function (e) { this.run('finance/request_refund', { invoice_id: this.rowId(e), amount: this.entry(e), reason: 'Requested from billing screen' }, 'Refund requested; another user must approve it.'); },
        plan: function (e) { this.run('finance/create_plan', { invoice_id: this.rowId(e), installments: 3 }, 'Payment plan created.'); },
        approve: function (e) { this.run('finance/decide_refund', { refund_id: this.rowId(e), approve: true }, 'Refund approved.'); },
        reject: function (e) { this.run('finance/decide_refund', { refund_id: this.rowId(e), approve: false }, 'Refund rejected.'); },
        accrue: function () {
            var v = this;
            v.act('finance/accrue_commissions', {}, '', function (n) { v.refresh(); v.notice(n + ' commission(s) accrued.'); });
        },
        commPay: function (e) { this.run('finance/mark_commission_paid', { commission_id: this.rowId(e) }, 'Commission marked paid.'); }
    });
}(Pins, jQuery, _, Backbone));
