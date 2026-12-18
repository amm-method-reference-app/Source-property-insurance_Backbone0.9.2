/* Administration, jobs, audit, reports, password change. */
(function (P, $, _, Backbone) {
    P.AdminView = P.BaseView.extend({
        roles: ['ADMIN', 'UNDERWRITER', 'ADJUSTER', 'BILLING', 'AGENT'],
        jobs: ['EXPIRE_POLICIES', 'MARK_OVERDUE', 'RENEWAL_QUOTES', 'FRAUD_SCAN', 'RESERVE_SWEEP', 'LEDGER_CHECK'],
        events: {
            'click #createUser': 'createUser', 'click .toggle': 'toggleUser', 'click .cfgsave': 'saveConfig', 'click #addMor': 'addMoratorium',
            'click .job': 'runJob', 'click #auditBtn': 'loadAudit', 'change #repName': 'reportLink', 'keyup #repStatus': 'reportLink',
            'click #changePw': 'changePassword'
        },
        start: function () {
            this.users = new P.UserList(); this.config = new P.ConfigList(); this.moratoria = new P.MoratoriumList();
            this.runs = new P.JobRunList(); this.audit = new P.AuditList();
            this.$el.html(this.html('admin', { roles: this.roles, jobs: this.jobs }));
            this.refresh(); this.reportLink();
        },
        refresh: function () {
            var v = this;
            if (P.can('ADMIN')) {
                v.load(v.users, function () { v.$('#userList').html(v.html('user-rows', { rows: v.users.toJSON() })); });
                v.load(v.config, function () { v.$('#cfgList').html(v.html('config-rows', { rows: v.config.toJSON() })); });
            }
            if (P.can('UW_ADMIN')) { v.load(v.moratoria, function () { v.$('#morList').html(v.html('moratorium-rows', { rows: v.moratoria.toJSON() })); }); }
            if (P.can('JOB_RUN')) { v.load(v.runs, function () { v.$('#jobList').html(v.html('job-rows', { rows: v.runs.toJSON() })); }); }
            if (P.can('AUDIT_VIEW')) { v.loadAudit(); }
        },
        loadAudit: function () {
            var v = this;
            v.audit.filters = { entity: v.field('#auditEntity') || null, outcome: v.$('#auditOutcome').val() || null };
            v.load(v.audit, function () { v.$('#auditList').html(v.html('audit-rows', { rows: v.audit.toJSON() })); });
        },
        reportLink: function () { this.$('#reportLink').attr('href', P.url('/report', { name: this.$('#repName').val(), status: this.field('#repStatus') })); },
        createUser: function () {
            var v = this;
            v.act('admin/create_user', { username: v.field('#newUser'), role_code: v.$('#newRole').val() }, 'User created (no password yet: an administrator must reset it).', function () { v.$('#newUser').val(''); v.refresh(); });
        },
        toggleUser: function (e) {
            e.preventDefault();
            var v = this, row = $(e.currentTarget).closest('tr');
            v.act('admin/set_user_active', { user_id: v.rowId(e), active: row.attr('data-active') !== 'Y' }, 'User updated.', function () { v.refresh(); });
        },
        saveConfig: function (e) {
            var row = $(e.currentTarget).closest('tr');
            this.act('admin/set_config', { key: row.attr('data-key'), value: $.trim(row.find('.cfgval').val()) }, 'Setting saved.');
        },
        addMoratorium: function () {
            var v = this;
            v.act('admin/add_moratorium', { region: v.field('#morRegion'), start: v.field('#morStart'), end: v.field('#morEnd'), reason: v.field('#morReason') }, 'Moratorium added.', function () { v.refresh(); });
        },
        runJob: function (e) {
            var v = this, name = $(e.currentTarget).attr('data-job');
            v.act('jobs/run', { job: name }, '', function (n) { v.refresh(); v.notice(name + ' finished, ' + n + ' row(s) affected.'); });
        },
        changePassword: function () {
            var v = this;
            v.act('auth/change_password', { old_pw: v.$('#oldPw').val(), new_pw: v.$('#newPw').val() }, 'Password changed.', function () { v.$('#oldPw, #newPw').val(''); });
        }
    });
}(Pins, jQuery, _, Backbone));
