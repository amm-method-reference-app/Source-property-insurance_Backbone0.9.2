/* Claims and recoveries view. */
(function (P, $, _, Backbone) {
    P.ClaimsView = P.BaseView.extend({
        statuses: ['OPEN', 'INVESTIGATE', 'SETTLED', 'DENIED', 'CLOSED'],
        events: {
            'submit #claimSearchForm': 'search', 'click #claimList .open': 'select', 'click #fnolBtn': 'fnol',
            'click #reserveBtn': 'reserve', 'click #payBtn': 'pay', 'click #assignBtn': 'assign', 'click #settleBtn': 'settle',
            'click #denyBtn': 'deny', 'click #closeBtn': 'close', 'click #fraudBtn': 'fraud', 'click #recBtn': 'openRecovery', 'click .receive': 'receive'
        },
        start: function () {
            this.list = new P.ClaimList(); this.recoveries = new P.RecoveryList();
            this.$el.html(this.html('claims', { statuses: this.statuses }));
            this.$('#fnolDate').val(P.today(0));
            this.runSearch(); this.loadRecoveries();
        },
        runSearch: function () {
            var v = this;
            v.list.filters = { status: v.$('#claimStatus').val() || null, fraud_only: v.$('#claimFraud').is(':checked') };
            v.load(v.list, function () { v.$('#claimList').html(v.html('claim-rows', { rows: v.list.toJSON() })); });
        },
        loadRecoveries: function () {
            var v = this;
            v.load(v.recoveries, function () { v.$('#recList').html(v.html('recovery-rows', { rows: v.recoveries.toJSON() })); });
        },
        search: function (e) { e.preventDefault(); this.runSearch(); },
        open: function (id) {
            var v = this, c = new P.Claim({ claim_id: id });
            v.load(c, function () { v.model = c; v.$('#claimDetail').html(v.html('claim-detail', { c: c.toJSON() })); });
        },
        select: function (e) { e.preventDefault(); P.router.navigate('claims/' + this.rowId(e), { trigger: true }); },
        fnol: function () {
            var v = this, c = new P.Claim({ policy_id: parseInt(v.field('#fnolPolicy'), 10), loss_date: v.field('#fnolDate'), description: v.field('#fnolDesc') });
            v.notice('');
            c.save({}, v.saved(function () { v.notice('Claim registered.'); v.$('#fnolDesc').val(''); v.runSearch(); v.open(c.id); }));
        },
        step: function (route, extra, okText) {
            var v = this, id = v.model.id;
            v.act(route, _.extend({ claim_id: id }, extra), okText, function () { v.open(id); v.runSearch(); });
        },
        reserve: function () { this.step('claims/set_reserve', { reserve: this.field('#claimAmount') }, 'Reserve set.'); },
        pay: function () { this.step('claims/pay', { amount: this.field('#claimAmount') }, 'Payment recorded.'); },
        assign: function () { this.step('claims/assign', { adjuster_id: parseInt(this.field('#adjId'), 10) }, 'Claim assigned.'); },
        settle: function () { this.step('claims/settle', {}, 'Claim settled.'); },
        deny: function () { this.step('claims/deny', {}, 'Claim denied.'); },
        close: function () { this.step('claims/close', {}, 'Claim closed.'); },
        fraud: function () { this.step('claims/flag_fraud', { flag: this.model.get('fraud_flag') !== 'Y' }, 'Fraud flag updated.'); },
        openRecovery: function () {
            var v = this;
            v.act('finance/open_recovery', { claim_id: v.model.id, kind: v.$('#recKind').val(), expected: v.field('#recExpected') }, 'Recovery opened.', function () { v.loadRecoveries(); });
        },
        receive: function (e) {
            var v = this, row = $(e.currentTarget).closest('tr');
            v.act('finance/receive_recovery', { recovery_id: v.rowId(e), incoming: $.trim(row.find('.incoming').val()) }, 'Receipt recorded.', function () { v.loadRecoveries(); });
        }
    });
}(Pins, jQuery, _, Backbone));
