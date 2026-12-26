#!/usr/bin/env python3
# يجمع كل تطبيق في ملف index.html واحد داخل assets/www (يعمل دون نت من أول فتح)
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
css = open(os.path.join(ROOT, 'shared/ui.css')).read()
engine = open(os.path.join(ROOT, 'shared/engine.js')).read()
for app in ['salla-sim', 'support']:
    shell = open(os.path.join(ROOT, 'apps', app, 'shell.html')).read()
    ui = open(os.path.join(ROOT, 'apps', app, 'ui.js')).read()
    html = shell.replace('/*__CSS__*/', css).replace('/*__ENGINE__*/', engine).replace('/*__UI__*/', ui)
    out = os.path.join(ROOT, 'apps', app, 'assets/www/index.html')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, 'w').write(html)
    print(app, len(html), 'bytes ->', out)
