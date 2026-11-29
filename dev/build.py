#!/usr/bin/env python3
"""Build orbit-academy.html from src/. The output stays one self-contained file, so it
plays from file:// and publishes as a single page; edit src/, never the built file.

  python3 dev/build.py           write orbit-academy.html
  python3 dev/build.py --check   exit 1 if orbit-academy.html is stale (run before committing)

Order is the filename order inside src/css and src/js: the script is one scope, so a
module may use anything an earlier one defines.
"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'src'
cat = lambda d, pat: ''.join(p.read_text() for p in sorted((src / d).glob(pat)))
out = ((src / 'head.html').read_text() + '<style>\n' + cat('css', '*.css') + '</style>\n'
       + (src / 'body.html').read_text() + '<script>\n' + cat('js', '*.js') + '</script>\n')
dest = root / 'orbit-academy.html'
if '--check' in sys.argv:
    sys.exit(0 if dest.read_text() == out else 'orbit-academy.html is stale: run python3 dev/build.py')
dest.write_text(out)
print(f'orbit-academy.html: {len(out.encode())//1024} KB')
