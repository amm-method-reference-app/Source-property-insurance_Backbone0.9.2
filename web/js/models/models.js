/* Backbone models and collections. Each declares the RPC route it maps to; see Backbone.sync in core.js. */
(function (P, _, Backbone) {
    var idOnCreate = function (key) {
        // create calls return the new id as a bare number; reads return the full object
        return function (resp) { var o = {}; if (_.isNumber(resp)) { o[key] = resp; return o; } return resp || {}; };
    };

    P.Customer = Backbone.Model.extend({
        idAttribute: 'customer_id',
        rpc: {
            read: { route: 'customers/get', args: function () { return { customer_id: this.id }; } },
            create: { route: 'customers/create', args: function () { return { name: this.get('name'), email: this.get('email'), phone: this.get('phone'), dob: this.get('dob') }; } },
            update: { route: 'customers/update', args: function () { return { customer_id: this.id, email: this.get('email'), phone: this.get('phone') }; } }
        },
        parse: idOnCreate('customer_id'),
        validate: function (attrs) {                       // client-side convenience only; the server re-validates everything
            if (this.isNew() && !$.trim(attrs.name || '')) { return 'Name is required.'; }
        }
    });

    P.Policy = Backbone.Model.extend({
        idAttribute: 'policy_id',
        rpc: {
            read: { route: 'policies/get', args: function () { return { policy_id: this.id }; } },
            create: { route: 'policies/quote', args: function () { return { property_id: this.get('property_id'), sum_insured: this.get('sum_insured'), deductible: this.get('deductible'), effective: this.get('effective') }; } }
        },
        parse: idOnCreate('policy_id')
    });

    P.Claim = Backbone.Model.extend({
        idAttribute: 'claim_id',
        rpc: {
            read: { route: 'claims/get', args: function () { return { claim_id: this.id }; } },
            create: { route: 'claims/fnol', args: function () { return { policy_id: this.get('policy_id'), loss_date: this.get('loss_date'), description: this.get('description') }; } }
        },
        parse: idOnCreate('claim_id')
    });

    P.Dashboard = Backbone.Model.extend({ rpc: { read: { route: 'admin/dashboard' } } });
    P.CustomerList = P.collectionFor('customers/search', P.Customer);
    P.PolicyList = P.collectionFor('policies/search', Backbone.Model.extend({ idAttribute: 'policy_id' }));
    P.ClaimList = P.collectionFor('claims/search', P.Claim);
    P.InvoiceList = P.collectionFor('billing/search', Backbone.Model.extend({ idAttribute: 'invoice_id' }));
    P.RefundList = P.collectionFor('finance/refunds', Backbone.Model.extend({ idAttribute: 'refund_id' }));
    P.CommissionList = P.collectionFor('finance/commissions', Backbone.Model.extend({ idAttribute: 'commission_id' }));
    P.RecoveryList = P.collectionFor('finance/recoveries', Backbone.Model.extend({ idAttribute: 'recovery_id' }));
    P.TaskList = P.collectionFor('admin/open_tasks', Backbone.Model.extend({ idAttribute: 'task_id' }));
    P.NotificationList = P.collectionFor('admin/my_notifications', Backbone.Model.extend({ idAttribute: 'notif_id' }));
    P.UserList = P.collectionFor('admin/users', Backbone.Model.extend({ idAttribute: 'user_id' }));
    P.ConfigList = P.collectionFor('admin/config', Backbone.Model.extend({ idAttribute: 'cfg_key' }));
    P.MoratoriumList = P.collectionFor('admin/moratoria', Backbone.Model.extend({ idAttribute: 'moratorium_id' }));
    P.JobRunList = P.collectionFor('jobs/history', Backbone.Model.extend({ idAttribute: 'run_id' }));
    P.AuditList = P.collectionFor('audit/search', Backbone.Model.extend({ idAttribute: 'audit_id' }));
    P.TreatyList = P.collectionFor('finance/treaties', Backbone.Model.extend({ idAttribute: 'treaty_id' }));
    P.Ledger = Backbone.Model.extend({ rpc: { read: { route: 'ledger/trial_balance' } } });
}(Pins, _, Backbone));
