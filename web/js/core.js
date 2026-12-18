/* PINS client core (Backbone 0.9.2 / Underscore 1.3.3 / jQuery 1.8.3). ES3/ES5 only: no listenTo (added later), no arrow functions, no promises.
 * The server API is RPC-style (POST /api/<group>/<method>), so Backbone.sync is replaced by a small adapter that maps
 * read/create/update to the route named in each model's or collection's rpc table. */
var Pins = (function ($, _, Backbone) {
    var P = _.extend({}, Backbone.Events);
    var token = null, pending = 0;

    P.session = new Backbone.Model({ loggedIn: false, username: '', role: '', permissions: [] });

    P.errText = function (resp) {
        if (!resp) { return 'Unexpected error.'; }
        if (_.isString(resp)) { return resp; }
        return resp.message || 'Unexpected error.';
    };

    P.rpc = function (route, args, ok, fail) {
        pending += 1; P.trigger('busy', true);
        return $.ajax({
            url: route.charAt(0) === '/' ? route : '/api/' + route, type: 'POST', contentType: 'application/json; charset=utf-8', dataType: 'json',
            data: JSON.stringify(args || {}),
            beforeSend: function (xhr) { if (token) { xhr.setRequestHeader('X-Pins-Token', token); } },
            success: function (r) { if (ok) { ok(r.data); } },
            error: function (xhr) {
                var msg = 'The server could not be reached.', code = 'network';
                try { var r = $.parseJSON(xhr.responseText); msg = r.message; code = r.code; } catch (e) { }
                if (code === 'auth_required' && token) { P.signedOut(msg); }
                if (fail) { fail(msg, code); }
            },
            complete: function () { pending -= 1; if (pending === 0) { P.trigger('busy', false); } }
        });
    };

    /* Replaces Backbone.sync: each model/collection declares rpc: { read: {route, args()}, create: ..., update: ... } */
    Backbone.sync = function (method, model, options) {
        var spec = model.rpc && model.rpc[method];
        if (!spec) { options.error({ message: 'Operation "' + method + '" is not supported for this resource.' }); return; }
        // Only the newest read of a given model/collection may update it: two overlapping searches can answer out of order.
        var seq = 0;
        if (method === 'read') { model._readSeq = (model._readSeq || 0) + 1; seq = model._readSeq; }
        var current = function () { return method !== 'read' || seq === model._readSeq; };
        return P.rpc(spec.route, spec.args ? spec.args.call(model) : {}, function (d) { if (current()) { options.success(d); } },
            function (m, code) { if (current()) { options.error({ message: m, code: code }); } });
    };

    /* a collection constructor whose fetch() calls one search route; filters travel in this.filters */
    P.collectionFor = function (route, modelClass, idAttr) {
        return Backbone.Collection.extend({
            model: modelClass || Backbone.Model.extend({ idAttribute: idAttr || 'id' }),
            rpc: { read: { route: route, args: function () { return this.filters || {}; } } },
            initialize: function (models, opts) { this.filters = (opts && opts.filters) || {}; }
        });
    };

    P.login = function (user, pw, fail) {
        P.rpc('/api/login', { username: user, password: pw }, function (s) {
            token = s.token; P.trigger('token', token);
            P.rpc('auth/whoami', {}, function (w) {
                P.session.set({ loggedIn: true, username: w.username, role: w.role, permissions: w.permissions });
            }, fail);
        }, fail);
    };
    P.logout = function () {
        P.rpc('/api/logout', {}, function () { P.signedOut(''); }, function () { P.signedOut(''); });
    };
    P.signedOut = function (msg) {
        token = null; P.trigger('token', null);
        P.session.set({ loggedIn: false, permissions: [], role: '', username: '' });
        P.trigger('signedout', msg || '');
    };

    P.can = function (perm) { return _.indexOf(P.session.get('permissions'), perm) >= 0; };
    P.token = function () { return token; };
    P.url = function (path, params) {
        var q = ['token=' + encodeURIComponent(token || '')];
        _.each(params, function (v, k) { if (v !== null && v !== undefined && v !== '') { q.push(k + '=' + encodeURIComponent(v)); } });
        return path + '?' + q.join('&');
    };
    P.money = function (cents) {
        if (cents === null || cents === undefined || cents === '') { return ''; }
        var neg = cents < 0, v = Math.abs(cents), whole = Math.floor(v / 100), frac = v % 100;
        return (neg ? '-' : '') + String(whole).replace(/(\d)(?=(\d{3})+$)/g, '$1,') + '.' + (frac < 10 ? '0' : '') + frac;
    };
    P.isBusy = function () { return pending > 0; };
    P.upload = function (policyId, file, ok, fail) {
        var reader = new FileReader();
        reader.onload = function () {
            P.rpc('/api/documents/upload', { policy_id: policyId, file_name: file.name, content_type: file.type || 'text/plain', data_b64: reader.result.split(',')[1] || '' }, ok, fail);
        };
        reader.readAsDataURL(file);
    };

    var cache = {};
    P.tpl = function (name) {
        if (!cache[name]) { cache[name] = _.template($('#tpl-' + name).html()); }
        return cache[name];
    };
    P.today = function (offsetDays) { return new Date(new Date().getTime() + (offsetDays || 0) * 86400000).toISOString().substr(0, 10); };

    /* Base for every page view: template helper, banner, guarded RPC call. */
    P.BaseView = Backbone.View.extend({
        html: function (name, data) {
            return P.tpl(name)(_.extend({ can: P.can, money: P.money, url: P.url }, data || {}));
        },
        notice: function (text, isErr) { this.$('.msg').first().text(text || '').toggleClass('error', !!isErr); },
        failure: function (model, resp) { this.notice(P.errText(resp), true); },
        act: function (route, args, okText, done) {
            var v = this;
            v.notice('');
            P.rpc(route, args, function (d) { if (v.dead) { return; } if (done) { done(d); } if (okText) { v.notice(okText); } }, function (m) { if (!v.dead) { v.notice(m, true); } });
        },
        /* fetch a collection or model; on failure show the server message in this view's banner */
        load: function (obj, done) {
            var v = this;
            obj.fetch({ success: function () { if (!v.dead && done) { done(obj); } }, error: function (o, resp) { if (!v.dead) { v.failure(o, resp); } } });
        },
        field: function (sel) { return $.trim(this.$(sel).val()); },
        rowId: function (e) { return parseInt($(e.currentTarget).closest('tr').attr('data-id'), 10); },
        /* page views share the #content element, so a closed view must ignore responses that arrive late */
        close: function () { this.dead = true; this.undelegateEvents(); this.$el.empty(); },
        /* Model.save callbacks: same guard */
        saved: function (okFn) {
            var v = this;
            return { success: function () { if (!v.dead) { okFn.apply(v, arguments); } }, error: function (m, r) { if (!v.dead) { v.failure(m, r); } } };
        }
    });

    return P;
}(jQuery, _, Backbone));
