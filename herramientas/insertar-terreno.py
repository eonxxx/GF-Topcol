# Mete la ilustración del terreno (terreno.py) entre los marcadores de index.html.
import re, subprocess, sys, pathlib
raiz = pathlib.Path(__file__).resolve().parent.parent
tmp = raiz / 'herramientas' / '.terreno.svg'
subprocess.run([sys.executable, '-I', str(raiz / 'herramientas' / 'terreno.py'), str(tmp)], check=True)
svg = tmp.read_text(encoding='utf-8'); tmp.unlink()
idx = raiz / 'index.html'; s = idx.read_text(encoding='utf-8')
s2, n = re.subn(r'(<!-- terreno:inicio -->\n).*?(<!-- terreno:fin -->)', lambda m: m.group(1) + svg + '\n' + m.group(2), s, flags=re.S)
assert n == 1, 'faltan los marcadores del terreno'
idx.write_text(s2, encoding='utf-8'); print('terreno insertado,', len(svg), 'bytes')
