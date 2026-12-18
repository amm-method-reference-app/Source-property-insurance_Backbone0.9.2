# -*- coding: utf-8 -*-
"""Prints row counts per table for a demo database: python -I tools/qa/seed-profile.py <db path>"""
from __future__ import print_function
import sqlite3
import sys

c = sqlite3.connect(sys.argv[1])
total = 0
for (name,) in c.execute("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").fetchall():
    n = c.execute('SELECT COUNT(*) FROM ' + name).fetchone()[0]
    total += n
    if n:
        print('%-22s %d' % (name, n))
print('%-22s %d' % ('TOTAL', total))
