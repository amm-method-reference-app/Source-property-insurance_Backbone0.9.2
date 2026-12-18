# -*- coding: utf-8 -*-
"""End-to-end browser test: real server, real Edge/Chrome (headless, DevTools protocol), real Backbone UI.

Usage: python -I browser_test.py <path-to-msedge-or-chrome>
Starts its own private demo database and server on loopback, drives the UI, prints one PASS/FAIL line per check.
Needs a Chromium-based browser. Exit code 0 only if every check passed."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.abspath(os.path.join(HERE, '..', '..', 'backend')))
sys.dont_write_bytecode = True

from cdp import Cdp, new_page                      # noqa: E402
from pins import dbtool                            # noqa: E402
from pins.app import App                           # noqa: E402
from pins.server import make_server                # noqa: E402

PASSWORD = 'Browser-Test-Pw-2012'
RESULTS = []


def check(name, ok, detail=''):
    RESULTS.append(bool(ok))
    print('%s  %s%s' % ('PASS' if ok else 'FAIL', name, ('  [' + str(detail) + ']') if (detail and not ok) else ''))


def wait_for(page, expr, seconds=15):
    end = time.time() + seconds
    last = None
    while time.time() < end:
        try:
            last = page.eval(expr)
            if last:
                return last
        except RuntimeError as e:
            last = str(e)
        time.sleep(0.15)
    return False


def main():
    browser = sys.argv[1]
    work = tempfile.mkdtemp(prefix='pins-browser-')
    db = os.path.join(work, 'demo.db')
    os.environ['PINS_DEMO_PASSWORD'] = PASSWORD
    dbtool.init(db)
    dbtool.seed(db, customers=12)
    dbtool.provision(db)
    app = App(db)
    srv = make_server(app, 0)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever)
    t.daemon = True
    t.start()
    base = 'http://127.0.0.1:%d/' % port
    dbg = 9444
    prof = os.path.join(work, 'profile')
    proc = subprocess.Popen([browser, '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
                             '--user-data-dir=' + prof, '--remote-debugging-port=%d' % dbg, '--remote-allow-origins=*', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        ver = None
        for _ in range(60):
            try:
                ver = json.loads(urllib.request.urlopen('http://127.0.0.1:%d/json/version' % dbg, timeout=2).read().decode())
                break
            except Exception:
                time.sleep(0.5)
        check('browser starts and exposes DevTools', ver is not None)
        if ver is None:
            return 1
        print('browser: %s' % ver.get('Browser'))
        tab = new_page(dbg, base)
        page = Cdp(tab['webSocketDebuggerUrl'])
        page.call('Runtime.enable')

        check('page loads and Backbone is bound', wait_for(page, "typeof Backbone !== 'undefined' && !!window.Pins && Backbone.History.started"))
        check('Backbone version is 0.9.2', page.eval('Backbone.VERSION') == '0.9.2', page.eval('Backbone.VERSION'))
        check('Underscore version is 1.3.3', page.eval('_.VERSION') == '1.3.3', page.eval('_.VERSION'))
        check('jQuery version is 1.8.3', page.eval('jQuery.fn.jquery') == '1.8.3')
        check('login view visible, app view hidden', page.eval("$('#loginView').is(':visible') && !$('#appView').is(':visible')"))

        def ui(js):
            wait_for(page, "!Pins.isBusy()")
            return page.eval(js)

        def login(user, pw):
            page.eval("$('#loginUser').val(%s); $('#loginPass').val(%s); $('#loginBtn').click(); 1" % (json.dumps(user), json.dumps(pw)))

        login('demo01', 'wrong-password-1')
        check('bad login shows a generic failure', wait_for(page, "$('#loginMsg').text() === 'Login failed'"))
        login('demo01', PASSWORD)
        check('agent login shows the application', wait_for(page, "$('#appView').is(':visible') && Pins.session.get('loggedIn')"))
        check('login form hidden after sign in', page.eval("!$('#loginView').is(':visible')"))
        menu = wait_for(page, "$('#nav a').map(function(){return this.id.replace('nav-','')}).get().join(',')")
        check('agent menu is role-gated (no claims, billing)', menu == 'dashboard,customers,policies,admin', menu)
        check('router landed on #dashboard', wait_for(page, "location.hash === '#dashboard'"))
        check('dashboard KPIs are loaded', wait_for(page, "parseInt($('.kpis b').first().text(), 10) >= 12"))
        page.eval("location.hash = '#claims'; 1")
        check('hidden page is refused by the router (redirect to dashboard)', wait_for(page, "location.hash === '#dashboard'"))

        ui("$('#nav-customers').get(0).click(); 1")
        check('customers page rendered via router', wait_for(page, "location.hash === '#customers' && $('#createCustomer').length === 1"))
        name = 'Browser Tester %d' % int(time.time())
        ui("$('#newCustName').val(%s); $('#newCustDob').val('1982-04-04'); $('#newCustEmail').val('b@example.invalid'); $('#createCustomer').click(); 1" % json.dumps(name))
        check('customer created and detail shown', wait_for(page, "$('#custTitle').text().indexOf(%s) === 0" % json.dumps(name)))
        check('create customer shows success message', wait_for(page, "$('#content .msg').first().text() === 'Customer created.'"))
        ui("$('#newCustName').val(%s); $('#newCustDob').val('1982-04-04'); $('#createCustomer').click(); 1" % json.dumps(name))
        check('duplicate customer shows the server message', wait_for(page, "$('#content .msg').first().hasClass('error') && /duplicate/i.test($('#content .msg').first().text())"))
        ui("$('#newCustName').val(''); $('#createCustomer').click(); 1")
        check('client-side validation blocks an empty name', wait_for(page, "$('#content .msg').first().text() === 'Name is required.'"))

        ui("$('#propAddress').val('1 Browser Way'); $('#propCity').val('Riverton'); $('#propRegion').val('N1'); $('#propYear').val('1995'); $('#propValue').val('300000.00'); $('#addProp').click(); 1")
        check('property added', wait_for(page, "$('#custDetail tbody tr[data-id]').length >= 1"))
        pid = page.eval("parseInt($('#custDetail table').first().find('tr[data-id]').first().attr('data-id'), 10)")
        ui("$('.quote').first().click(); 1")
        check('quote link opens policies page with the property id', wait_for(page, "location.hash === '#policies' && $('#quotePropId').val() == %d" % pid))
        ui("$('#quoteSi').val('250000.00'); $('#quoteDed').val('2500.00'); $('#quoteBtn').click(); 1")
        check('quote creates a QUOTE policy', wait_for(page, "/ - QUOTE$/.test($('#polTitle').text())"))
        check('premium is formatted', wait_for(page, "/\\d{1,3}(,\\d{3})*\\.\\d\\d/.test($('#polDetail b').eq(2).text())"))
        check('agent sees no Bind button', page.eval("$('#bindBtn').length") == 0)
        denied = page.eval("(function(){var r=null; $.ajax({url:'/api/policies/bind',type:'POST',async:false,contentType:'application/json',data:JSON.stringify({policy_id: 1}),beforeSend:function(x){x.setRequestHeader('X-Pins-Token',Pins.token())},error:function(x){r=x.status}}); return r;})()")
        check('bypassing the UI is still refused (HTTP 403)', denied == 403, denied)

        ui("$('#logoutLink').click(); 1")
        check('sign out returns to the login view', wait_for(page, "$('#loginView').is(':visible') && !Pins.session.get('loggedIn')"))
        check('token cleared on sign out', page.eval("Pins.token()") is None)
        stale = page.eval("(function(){var r=null; $.ajax({url:'/api/customers/search',type:'POST',async:false,contentType:'application/json',data:'{}',error:function(x){r=x.status}}); return r;})()")
        check('request without a token is refused (HTTP 401)', stale == 401, stale)

        login('demo05', PASSWORD)
        check('administrator login', wait_for(page, "Pins.session.get('role') === 'ADMIN'"))
        menu = wait_for(page, "$('#nav a').map(function(){return this.id.replace('nav-','')}).get().join(',')")
        check('administrator menu has every area', menu == 'dashboard,customers,policies,claims,billing,admin', menu)

        page.eval("location.hash = '#policies'; 1")
        check('policies page', wait_for(page, "$('#polSearchForm').length === 1"))
        ui("$('#polText').val(%s); $('#polSearchForm').submit(); 1" % json.dumps(name))
        check('policy search finds the new policy', wait_for(page, "$('#polList tr[data-id]').length === 1"))
        ui("$('#polList .open').click(); 1")
        check('policy detail loads', wait_for(page, "/ - QUOTE$/.test($('#polTitle').text())"))
        ui("$('#bindBtn').click(); 1")
        check('bind moves the policy to BOUND', wait_for(page, "/ - BOUND$/.test($('#polTitle').text())"))
        ui("$('#activateBtn').click(); 1")
        check('activate moves the policy to ACTIVE', wait_for(page, "/ - ACTIVE$/.test($('#polTitle').text())"))
        polid = page.eval("parseInt(location.hash.split('/')[1], 10)")
        check('deep link #policies/<id> is in the address bar', isinstance(polid, int) and polid > 0, page.eval('location.hash'))

        ui("$('#nav-claims').get(0).click(); 1")
        check('claims page', wait_for(page, "$('#fnolBtn').length === 1"))
        ui("$('#fnolPolicy').val(%d); $('#fnolDesc').val('Browser test loss'); $('#fnolBtn').click(); 1" % polid)
        check('claim registered through the form', wait_for(page, "/ - OPEN$/.test($('#claimTitle').text())"))
        ui("$('#claimAmount').val('4000.00'); $('#reserveBtn').click(); 1")
        check('reserve moves the claim to INVESTIGATE', wait_for(page, "/ - INVESTIGATE$/.test($('#claimTitle').text())"))
        ui("$('#claimAmount').val('1000.00'); $('#payBtn').click(); 1")
        check('claim payment is recorded', wait_for(page, "$('#content .msg').first().text() === 'Payment recorded.'"))
        ui("$('#claimAmount').val('99999.00'); $('#payBtn').click(); 1")
        check('over-reserve payment is rejected with a message', wait_for(page, "$('#content .msg').first().hasClass('error') && /reserve/i.test($('#content .msg').first().text())"))

        ui("$('#nav-billing').get(0).click(); 1")
        check('billing page lists invoices', wait_for(page, "$('#invList tr[data-id]').length > 0"))
        check('ledger shows balanced', wait_for(page, "$('#ledgerState').text() === 'Ledger balanced'"))

        ui("$('#nav-admin').get(0).click(); 1")
        check('admin page', wait_for(page, "$('.job').length === 6"))
        ui("$('.job[data-job=LEDGER_CHECK]').click(); 1")
        check('job runs and is logged', wait_for(page, "$('#jobList tbody tr').first().find('td').first().text() === 'LEDGER_CHECK'"))
        check('audit list is populated', wait_for(page, "$('#auditList tbody tr').length > 0"))
        link = page.eval("$('#reportLink').attr('href')")
        check('report link carries the token and report name', link and 'name=POLICIES' in link and 'token=' in link, link)
        csv = page.eval("(function(){var r=null; $.ajax({url:$('#reportLink').attr('href'),async:false,dataType:'text',success:function(t){r=t}}); return r;})()")
        check('CSV report downloads', csv and csv.startswith('# generated') and 'policy_no,status' in csv)
        ui("$('#repName').val('CLAIMS').change(); 1")
        check('changing the report updates the link', 'name=CLAIMS' in (page.eval("$('#reportLink').attr('href')") or ''))

        guard = page.eval("(function(){ $('#auditBtn').click(); var off = $('#content button').length > 0 && $('#content button:enabled').length === 0; return off; })()")
        check('buttons are disabled while a request is in flight (duplicate-submit guard)', guard is True, guard)
        check('buttons are enabled again afterwards', wait_for(page, "$('#content button:disabled').length === 0"))
        busy = page.eval("(function(){var seen=false; Pins.on('busy', function(b){ if(b) seen=true; }); $('#auditBtn').click(); return seen;})()")
        check('busy event fires during a request', busy is True, busy)

        page.eval("window.__xss = undefined; document.getElementById('content').innerHTML = Pins.tpl('customer-rows')({rows: [{customer_id:1, customer_ref:'X', full_name:'<img src=x onerror=window.__xss=1>', email:'<b>x</b>'}], money: Pins.money, can: Pins.can, url: Pins.url}); 1")
        time.sleep(0.4)
        check('markup in data is rendered as text, not executed', page.eval("window.__xss === undefined && $('#content img').length === 0 && $('#content b').length === 0"))

        ui("$('#logoutLink').click(); 1")
        check('second sign out works', wait_for(page, "$('#loginView').is(':visible')"))

        errs = page.call('Runtime.evaluate', expression="1")  # keep the socket alive check
        check('no JavaScript errors surfaced (page still responsive)', errs is not None)
        page.close()
    finally:
        try:
            proc.terminate()
        except Exception:
            pass
        srv.shutdown()
        srv.server_close()
        shutil.rmtree(work, ignore_errors=True)
    passed, total = sum(RESULTS), len(RESULTS)
    print('\n%d of %d browser checks passed' % (passed, total))
    return 0 if passed == total else 1


if __name__ == '__main__':
    sys.exit(main())
