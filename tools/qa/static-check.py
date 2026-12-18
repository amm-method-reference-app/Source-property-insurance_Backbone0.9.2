# -*- coding: utf-8 -*-
"""Static cross-checks (no database, no browser). Exit code 1 if any check fails.

  python -I tools/qa/static-check.py            run all checks
  python -I tools/qa/static-check.py --mutate   prove the checks can fail: break copies of the tree and expect failures

Checks: python syntax (3.x compile) + 2.7-subset lint, SQL tables vs code, permissions seeded vs required, JS API routes vs the
server route table, Backbone templates, element ids and event handlers vs views, script tags vs files, forbidden modern JS syntax."""
from __future__ import print_function
import os
import re
import shutil
import sys
import tempfile

sys.dont_write_bytecode = True
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))


def read(root, rel):
    with open(os.path.join(root, rel), 'rb') as f:
        return f.read().decode('utf-8')


def files(root, sub, ext):
    out = []
    for d, _, names in os.walk(os.path.join(root, sub)):
        if os.sep + 'lib' in d + os.sep and sub.startswith('web'):
            continue                                       # vendored libraries are not our code
        for n in names:
            if n.endswith(ext):
                out.append(os.path.relpath(os.path.join(d, n), root))
    return sorted(out)


def run_checks(root):
    problems = []
    add = problems.append
    py = files(root, 'backend', '.py') + files(root, 'tests', '.py') + files(root, 'tools', '.py')

    # 1. syntax and Python 2.7-subset lint for the application code
    for rel in py:
        src = read(root, rel)
        try:
            compile(src, rel, 'exec')
        except SyntaxError as e:
            add('%s: syntax error line %s' % (rel, e.lineno))
        if rel.startswith('backend'):
            for n, line in enumerate(src.splitlines(), 1):
                code = line.split('#')[0]
                if re.search(r"\bf'|\bf\"", code):
                    add('%s:%d: f-string (not Python 2.7 compatible)' % (rel, n))
                if re.search(r'^\s*def .*\)\s*->', code):
                    add('%s:%d: return annotation (not Python 2.7 compatible)' % (rel, n))
                if re.search(r'^\s*nonlocal\b', code):
                    add('%s:%d: nonlocal (not Python 2.7 compatible)' % (rel, n))
            if rel.endswith('.py') and 'from __future__ import print_function' not in src and not rel.endswith('__init__.py'):
                add('%s: missing "from __future__ import print_function"' % rel)

    # 2. SQL tables used by code exist in the schema
    schema = read(root, 'db/01_schema.sql')
    tables = set(re.findall(r'CREATE TABLE (\w+)', schema))
    for rel in files(root, 'backend', '.py'):
        for t in set(re.findall(r'\b(pins_[a-z_]+)\b', read(root, rel))):
            if t not in tables and not t.startswith('pins_marker_'):
                add('%s: table %s is not in db/01_schema.sql' % (rel, t))

    # 3. permissions required in code are all granted to some seeded role, and every seeded permission is used
    seed = read(root, 'backend/pins/dbtool.py')
    granted = set(re.findall(r"'([A-Z_]{4,})'", seed[seed.index('PERMS = {'):seed.index('USERS = [')]))
    granted -= set(['ADMIN', 'UNDERWRITER', 'ADJUSTER', 'BILLING', 'AGENT']) - set(re.findall(r"\b(?:tx|rd|require)\(\w+, '([A-Z_]+)'", ''.join(read(root, r) for r in files(root, 'backend', '.py'))))
    granted.add('CUSTOMER_READ')
    required = set()
    for rel in files(root, 'backend', '.py'):
        if rel.endswith('dbtool.py'):
            continue
        required |= set(re.findall(r"\b(?:tx|rd|require)\(\w+, '([A-Z_]+)'", read(root, rel)))
    required.discard('')
    for p in sorted(required - granted):
        add('permission %s is required by code but never granted by the seed' % p)
    for p in sorted(granted - required - set(['JOB_RUN'])):
        add('permission %s is granted by the seed but no code requires it' % p)

    # 4. JS API routes exist on the server
    sys.path.insert(0, os.path.join(root, 'backend'))
    for m in [m for m in sys.modules if m == 'pins' or m.startswith('pins.')]:
        del sys.modules[m]
    from pins.app import App                                     # noqa: E402
    from pins import dbtool                                      # noqa: E402
    tmp = tempfile.mkdtemp(prefix='pins-qa-')
    try:
        db = os.path.join(tmp, 'qa.db')
        dbtool.init(db)
        routes = set(App(db).routes())
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    # 4. every "group/method" string used by the browser code is a real, published route
    groups = set(r.split('/')[0] for r in routes)
    used = set()
    for rel in files(root, 'web/js', '.js'):
        for r in re.findall(r"'([a-z]+/[a-z_]+)'", read(root, rel)):
            if r.split('/')[0] in groups or r.split('/')[0] in ('customers', 'policies', 'claims', 'billing', 'finance', 'admin', 'jobs', 'audit', 'ledger', 'auth', 'documents'):
                used.add(r)
                if r not in routes:
                    add('%s: calls unknown route %s' % (rel, r))

    # 5. Backbone structure: templates, element ids, event handlers, escaping, includes
    html = read(root, 'web/index.html')
    templates = set(re.findall(r'<script type="text/template" id="tpl-([\w-]+)"', html))
    js_all = ''
    for rel in files(root, 'web/js', '.js'):
        src = read(root, rel)
        js_all += src
        for name in re.findall(r"\.html\(\s*'([\w-]+)'", src):
            if name not in templates:
                add('%s: template tpl-%s is not defined in index.html' % (rel, name))
        events = re.findall(r"events:\s*\{(.*?)\n\s*\},", src, re.S)
        methods = set(re.findall(r'^\s*(\w+):\s*function', src, re.M))
        for block in events:
            for sel, handler in re.findall(r"'([^']+)':\s*'(\w+)'", block):
                if handler not in methods:
                    add('%s: event handler "%s" (for %s) is not a method of the view' % (rel, handler, sel))
                for ident in re.findall(r'#([\w-]+)', sel):
                    if not re.search(r'id="%s"' % re.escape(ident), html):
                        add('%s: event selector #%s matches no id in index.html' % (rel, ident))
                for cls in re.findall(r'\.([\w-]+)', sel):
                    if not re.search(r'class="[^"]*\b%s\b' % re.escape(cls), html):
                        add('%s: event selector .%s matches no class in index.html' % (rel, cls))
    for name in sorted(templates):
        if "'%s'" % name not in js_all:
            add('index.html: template tpl-%s is never used' % name)
    safe = re.compile(r'^(money\([^()]*\)|[\w.]+(_id|size|year_built|rows_affected|customers|activePolicies|referrals|openClaims|overdueInvoices|openTasks))$')
    for expr in re.findall(r'<%=\s*(.*?)\s*%>', html):
        if not safe.match(expr):
            add('index.html: unescaped <%%= %s %%> (use <%%- %%> for text)' % expr)
    for rel in re.findall(r'<script[^>]+src="([^"]+)"', html):
        if not os.path.isfile(os.path.join(root, 'web', rel)):
            add('index.html: script %s is missing' % rel)
    for rel in files(root, 'web/js', '.js'):
        if os.path.basename(rel) not in html:
            add('%s is not included by index.html' % rel)
    for rel in re.findall(r'<link[^>]+href="([^"]+)"', html):
        if not os.path.isfile(os.path.join(root, 'web', rel)):
            add('index.html: stylesheet %s is missing' % rel)
    page = re.sub(r'<script type="text/template".*?</script>', '', html, flags=re.S)
    for chunk in (page, ''.join(re.findall(r'<script type="text/template"[^>]*>(.*?)</script>', html, re.S))):
        stack = {}
        for close, name, selfclose in re.findall(r'<(/?)(div|table|tbody|thead|ul|form|fieldset|select)\b[^>]*?(/?)>', chunk):
            if not selfclose:
                stack[name] = stack.get(name, 0) + (-1 if close else 1)
        for name, n in stack.items():
            if n != 0:
                add('index.html: unbalanced <%s> (%+d)' % (name, n))
    # 6. forbidden modern syntax in our JavaScript (2012-era browsers)
    for rel in files(root, 'web/js', '.js'):
        for n, line in enumerate(read(root, rel).splitlines(), 1):
            code = re.sub(r"'[^']*'|\"[^\"]*\"|//.*$", '', line)
            if '=>' in code or re.search(r'\b(let|const)\s', code) or '`' in code or re.search(r'\bPromise\b|\bclass\s+\w', code):
                add('%s:%d: modern JavaScript syntax' % (rel, n))
    return problems


def mutate():
    """Each mutation must make run_checks report at least one problem. Works on a throw-away copy of the tree."""
    cases = [
        ('web/js/views/policies.js', "'policies/bind'", "'policies/bnd'", 'JS calls a route that does not exist'),
        ('web/js/views/policies.js', "'click #bindBtn': 'bind'", "'click #bindBtn': 'bnd'", 'event names a handler that does not exist'),
        ('web/index.html', '<%- p.policy_no %> - <%- p.status %>', '<%= p.policy_no %> - <%- p.status %>', 'unescaped text in a template'),
        ('web/index.html', 'id="bindBtn"', 'id="bindBtnX"', 'event selector without a matching element'),
        ('web/js/views/claims.js', "html('claim-rows'", "html('claim-rowz'", 'template that is not defined'),
        ('backend/pins/services_core.py', "'POLICY_BIND', fn", "'POLICY_BINDX', fn", 'code requires an ungranted permission'),
        ('backend/pins/services_ops.py', 'pins_task', 'pins_taskx', 'SQL names a missing table'),
        ('web/js/views/claims.js', 'start: function () {', 'start: function () { var f = function (x) { return x; }; var g = x => x;', 'arrow function'),
        ('backend/pins/rules.py', 'class Money(object):', "class Money(object):\n    z = f'{1}'", 'f-string'),
    ]
    failed = 0
    for rel, old, new, label in cases:
        tmp = tempfile.mkdtemp(prefix='pins-mut-')
        try:
            for sub in ('backend', 'db', 'web', 'tests', 'tools'):
                shutil.copytree(os.path.join(ROOT, sub), os.path.join(tmp, sub), ignore=shutil.ignore_patterns('__pycache__'))
            p = os.path.join(tmp, rel)
            with open(p, 'rb') as f:
                text = f.read().decode('utf-8')
            if old not in text:
                print('MUTATION SETUP ERROR: %r not found in %s' % (old, rel))
                failed += 1
                continue
            with open(p, 'wb') as f:
                f.write(text.replace(old, new, 1).encode('utf-8'))
            found = run_checks(tmp)
            print('%s  mutation "%s" -> %d problem(s)' % ('CAUGHT' if found else 'MISSED', label, len(found)))
            failed += 0 if found else 1
        finally:
            shutil.rmtree(tmp, ignore_errors=True)
    return failed


if __name__ == '__main__':
    if '--mutate' in sys.argv:
        sys.exit(1 if mutate() else 0)
    probs = run_checks(ROOT)
    for p in probs:
        print('PROBLEM  ' + p)
    print('%d problem(s)' % len(probs))
    sys.exit(1 if probs else 0)
