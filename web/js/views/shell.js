/* Login view, application shell (role-gated menu) and the hash router. */
(function (P, $, _, Backbone) {
    P.LoginView = P.BaseView.extend({
        el: '#loginView',
        events: { 'submit form': 'submit' },
        initialize: function () { P.on('signedout', function (m) { this.$('#loginMsg').text(m || ''); this.$('#loginPass').val(''); }, this); },
        submit: function (e) {
            e.preventDefault();
            var v = this;
            v.$('#loginMsg').text('');
            P.login(v.field('#loginUser'), v.$('#loginPass').val(), function (m) { v.$('#loginMsg').text(m); });
        }
    });

    var PAGES = [
        { id: 'dashboard', title: 'Dashboard', perm: 'CUSTOMER_READ', view: 'DashboardView' },
        { id: 'customers', title: 'Customers', perm: 'CUSTOMER_READ', view: 'CustomersView' },
        { id: 'policies', title: 'Policies', perm: 'CUSTOMER_READ', view: 'PoliciesView' },
        { id: 'claims', title: 'Claims', perm: 'CLAIM_WRITE', view: 'ClaimsView' },
        { id: 'billing', title: 'Billing', perm: 'BILLING_WRITE', view: 'BillingView' },
        { id: 'admin', title: 'Administration', perm: 'CUSTOMER_READ', view: 'AdminView' }
    ];

    P.ShellView = Backbone.View.extend({
        el: '#appView',
        events: { 'click #logoutLink': 'logout' },
        initialize: function () {
            this.current = null; this.currentId = null;
            P.session.on('change:loggedIn', this.toggle, this);
            // duplicate-submit guard: every action button is disabled while any request is in flight
            P.on('busy', function (b) { this.$('#busy').toggle(b); $('body').toggleClass('busy', b); this.$('#content button').prop('disabled', b); }, this);
        },
        logout: function (e) { e.preventDefault(); P.logout(); },
        toggle: function () {
            var on = P.session.get('loggedIn');
            $('#loginView').toggle(!on); this.$el.toggle(on);
            if (on) { this.renderChrome(); P.router.navigate('dashboard', { trigger: true }); }
            else { this.dispose(); P.router.navigate(''); }
        },
        renderChrome: function () {
            this.$('#who').text(P.session.get('username') + ' (' + P.session.get('role') + ')');
            var html = _.map(this.pages(), function (p) { return '<li><a href="#' + p.id + '" id="nav-' + p.id + '">' + p.title + '</a></li>'; });
            this.$('#nav').html(html.join(''));
        },
        pages: function () { return _.filter(PAGES, function (p) { return P.can(p.perm); }); },
        dispose: function () { if (this.current) { this.current.close(); this.current = null; } this.currentId = null; },
        show: function (id) {
            var page = _.find(this.pages(), function (p) { return p.id === id; });
            if (!page) { P.router.navigate('dashboard', { trigger: true, replace: true }); return; }
            this.dispose();
            this.currentId = id;
            this.$('#nav a').removeClass('current'); this.$('#nav-' + id).addClass('current');
            this.current = new P[page.view]({ el: this.$('#content') });
            this.current.start();
        }
    });

    P.Router = Backbone.Router.extend({
        routes: { '': 'home', ':page': 'page', ':page/:id': 'page' },
        home: function () { if (P.session.get('loggedIn')) { this.navigate('dashboard', { trigger: true, replace: true }); } },
        page: function (id, arg) {
            if (!P.session.get('loggedIn')) { return; }
            P.shell.show(id);
            if (arg && P.shell.current && P.shell.current.open) { P.shell.current.open(parseInt(arg, 10)); }
        }
    });

    $(function () {
        P.login_view = new P.LoginView();
        P.shell = new P.ShellView();
        P.router = new P.Router();
        Backbone.history.start();
        window.Pins = P;                     // handle for the browser test
    });
}(Pins, jQuery, _, Backbone));
