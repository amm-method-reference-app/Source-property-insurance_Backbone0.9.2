/* Dashboard and customers views. */
(function (P, $, _, Backbone) {
    P.DashboardView = P.BaseView.extend({
        events: { 'click .markread': 'markRead', 'click .done': 'complete' },
        start: function () {
            this.dash = new P.Dashboard(); this.tasks = new P.TaskList(); this.notes = new P.NotificationList();
            this.$el.html(this.html('dashboard', { k: { customers: 0, activePolicies: 0, referrals: 0, openClaims: 0, overdueInvoices: 0, openTasks: 0 }, notifications: [], tasks: [] }));
            this.refresh();
        },
        refresh: function () {
            var v = this;
            v.load(v.dash, function () {
                v.load(v.notes, function () {
                    v.load(v.tasks, function () {
                        v.$el.html(v.html('dashboard', { k: v.dash.toJSON(), notifications: v.notes.toJSON(), tasks: v.tasks.toJSON() }));
                    });
                });
            });
        },
        markRead: function (e) { e.preventDefault(); var v = this; v.act('admin/mark_read', { notif_id: parseInt($(e.currentTarget).attr('data-id'), 10) }, '', function () { v.refresh(); }); },
        complete: function (e) { var v = this; v.act('admin/complete_task', { task_id: v.rowId(e) }, '', function () { v.refresh(); }); }
    });

    P.CustomersView = P.BaseView.extend({
        events: {
            'submit #custSearchForm': 'search', 'click #createCustomer': 'create', 'click #custList .open': 'select',
            'click #saveContact': 'saveContact', 'click #addProp': 'addProperty', 'click .quote': 'quote', 'click .polopen': 'openPolicy'
        },
        start: function () {
            this.list = new P.CustomerList();
            this.$el.html(this.html('customers'));
            this.runSearch();
        },
        runSearch: function () {
            var v = this;
            v.list.filters = { text: v.field('#custSearch') };
            v.load(v.list, function () { v.$('#custList').html(v.html('customer-rows', { rows: v.list.toJSON() })); });
        },
        search: function (e) { e.preventDefault(); this.runSearch(); },
        open: function (id) {
            var v = this, c = new P.Customer({ customer_id: id });
            v.load(c, function () { v.model = c; v.$('#custDetail').html(v.html('customer-detail', { c: c.toJSON() })); });
        },
        select: function (e) { e.preventDefault(); P.router.navigate('customers/' + this.rowId(e), { trigger: true }); },
        create: function () {
            var v = this, c = new P.Customer({ name: v.field('#newCustName'), email: v.field('#newCustEmail'), phone: v.field('#newCustPhone'), dob: v.field('#newCustDob') });
            v.notice('');
            c.on('invalid', function (m, err) { v.notice(err, true); });
            c.save({}, v.saved(function () { v.notice('Customer created.'); v.$('#newCustName, #newCustEmail, #newCustPhone, #newCustDob').val(''); v.runSearch(); v.open(c.id); }));
        },
        saveContact: function () {
            var v = this, c = v.model;
            c.set({ email: v.field('#editEmail'), phone: v.field('#editPhone') });
            c.save({}, v.saved(function () { v.notice('Contact details saved.'); v.open(c.id); }));
        },
        addProperty: function () {
            var v = this;
            v.act('customers/add_property', { customer_id: v.model.id, address: v.field('#propAddress'), city: v.field('#propCity'), region: v.field('#propRegion'),
                year_built: v.field('#propYear'), construction: v.$('#propConstruction').val(), replacement_value: v.field('#propValue'), flood_zone: v.$('#propFlood').is(':checked') },
                'Property added.', function () { v.open(v.model.id); });
        },
        quote: function (e) { e.preventDefault(); P.pendingQuoteProperty = this.rowId(e); P.router.navigate('policies', { trigger: true }); },
        openPolicy: function (e) { e.preventDefault(); P.router.navigate('policies/' + this.rowId(e), { trigger: true }); }
    });
}(Pins, jQuery, _, Backbone));
