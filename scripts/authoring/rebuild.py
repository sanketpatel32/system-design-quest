#!/usr/bin/env python3
"""Historical seed pipeline. This overwrites hand-written cases and explanations.

    CONTENT_SEED=1 python3 scripts/authoring/rebuild.py   (only in a disposable checkout)

The authored JSON now contains later editorial work. Use npm run content:build to
assemble and audit the current lessons without regenerating the old templates.
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

STEPS = [
    ('fe-more', 'build.py'),            # fund-frontend-more.json (+ Frontend review fixes)
    ('more2', 'build.py'),              # fund-backend-extra.json, fund-frontend-extra.json
    *[('more3', f'{s}.py') for s in ['sd', 'fe', 'be', 'net', 'os', 'os2', 'sec', 'db', 'cloud']],
    *[('more3', f'{s}_fixes.py') for s in ['sd', 'fe', 'be', 'net', 'os', 'sec', 'db', 'cloud']],
    ('more3', 'integrate_fixes.py'),
    ('quality', 'apply.py'),            # quality edits win over every generator and fix
    ('quality', 'style.py'),            # house style (spelling, terms, quotes), always last; see docs/style-guide.md
]


def main() -> None:
    if os.environ.get('CONTENT_SEED') != '1':
        raise SystemExit('The old generators overwrite hand-written lessons. Use npm run content:build.')
    for folder, script in STEPS:
        cwd = os.path.join(HERE, folder)
        r = subprocess.run([sys.executable, script], cwd=cwd, capture_output=True, text=True)
        if r.returncode:
            sys.stderr.write(r.stdout[-2000:] + r.stderr[-4000:])
            raise SystemExit(f'rebuild: {folder}/{script} failed')
        if folder == 'quality':
            print(r.stdout.strip())
    print(f'rebuild: {len(STEPS)} steps OK')


if __name__ == '__main__':
    main()
