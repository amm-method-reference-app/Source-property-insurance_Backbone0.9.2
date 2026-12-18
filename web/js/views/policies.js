/* Policies and underwriting view. */
(function (P, $, _, Backbone) {
    P.PoliciesView = P.BaseView.extend({
        statuses: ['QUOTE', 'REFERRED', 'BOUND', 'ACTIVE', 'CANCELLED', 'EXPIRED'],
        events: {
            'submit #polSearchForm': 'search', 'click #polList .open': 'select', 'click #quoteBtn': 'quote',
            'click #bindBtn': 'bind', 'click #activateBtn': 'activate', 'click #approveBtn': 'approve', 'click #declineBtn': 'decline',
            'click #cancelBtn': 'cancel', 'click #reinstateBtn': 'reinstate', 'click #renewBtn': 'renew', 'click #endorseBtn': 'endorse',
            'click #uploadBtn': 'upload', 'click #letterBtn': 'letter', 'click #cedeBtn': 'cede'
        },
        start: function () {
            this.list = new P.PolicyList(); this.treaties = new P.TreatyList();
            this.$el.html(this.html('policies', { statuses: this.statuses }));
            this.$('#quoteEff').val(P.today(-20));
            if (P.pendingQuoteProperty) { this.$('#quotePropId').val(P.pendingQuoteProperty); P.pendingQuoteProperty = null; }
            if (P.can('UW_ADMIN')) { this.treaties.fetch(); }
            this.runSearch();
        },
        runSearch: function () {
            var v = this;
            v.list.filters = { status: v.$('#polStatus').val() || null, text: v.field('#polText') };
            v.load(v.list, function () { v.$('#polList').html(v.html('policy-rows', { rows: v.list.toJSON() })); });
        },
        search: function (e) { e.preventDefault(); this.runSearch(); },
        open: function (id) {
            var v = this, p = new P.Policy({ policy_id: id });
            v.load(p, function () { v.model = p; v.$('#polDetail').html(v.html('policy-detail', { p: p.toJSON(), treaties: v.treaties.toJSON() })); });
        },
        select: function (e) { e.preventDefault(); P.router.navigate('policies/' + this.rowId(e), { trigger: true }); },
        quote: function () {
            var v = this, p = new P.Policy({ property_id: parseInt(v.field('#quotePropId'), 10), sum_insured: v.field('#quoteSi'), deductible: v.field('#quoteDed'), effective: v.field('#quoteEff') });
            v.notice('');
            p.save({}, v.saved(function () { v.notice('Quote created.'); v.runSearch(); v.open(p.id); }));
        },
        step: function (route, extra, okText) {
            var v = this, id = v.model.id, args = _.extend({ policy_id: id }, extra);
            v.act(route, args, okText, function () { v.open(id); v.runSearch(); });
        },
        bind: function () { this.step('policies/bind', {}, 'Policy bound and invoice raised.'); },
        activate: function () { this.step('policies/activate', {}, 'Policy is now active.'); },
        approve: function () { this.step('policies/decide_referral', { approve: true, note: this.field('#polReason') || 'approved' }, 'Referral approved.'); },
        decline: function () { this.step('policies/decide_referral', { approve: false, note: this.field('#polReason') || 'declined' }, 'Referral declined.'); },
        cancel: function () { this.step('policies/cancel', { reason: this.field('#polReason') }, 'Policy cancelled.'); },
        reinstate: function () { this.step('policies/reinstate', { reason: this.field('#polReason') }, 'Policy reinstated.'); },
        endorse: function () { this.step('policies/endorse', { new_sum_insured: this.field('#newSi') }, 'Endorsement applied.'); },
        letter: function () { this.step('admin/generate_letter', { template_code: this.$('#letterTpl').val() }, 'Letter generated.'); },
        cede: function () { this.step('finance/cede_policy', { treaty_id: parseInt(this.$('#treatySel').val(), 10) }, 'Policy ceded.'); },
        renew: function () {
            var v = this;
            v.act('policies/renew', { policy_id: v.model.id }, 'Renewal quote created.', function (id) { v.runSearch(); v.open(id); });
        },
        upload: function () {
            var v = this, input = v.$('#docFile')[0], id = v.model.id;
            if (!input || !input.files || !input.files.length) { v.notice('Choose a file first.', true); return; }
            v.notice('');
            P.upload(id, input.files[0], function () { v.open(id); v.notice('Document uploaded.'); }, function (m) { v.notice(m, true); });
        }
    });
}(Pins, jQuery, _, Backbone));
