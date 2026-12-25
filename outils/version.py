"""Prépare une nouvelle version : à lancer après chaque modification, avant de publier.

Remplit dans sw.js la liste des fichiers et un numéro calculé sur leur contenu.
Les téléphones voient que sw.js a changé et se mettent à jour tout seuls.
"""
import hashlib
import json
import re
from pathlib import Path

racine = Path(__file__).resolve().parent.parent
fichiers = [racine / 'index.html', racine / 'manifest.webmanifest']
for dossier, types in {
    'styles': ('.css',),
    'js': ('.js',),
    'images': ('.svg', '.png'),
    'Polices': ('.woff2', '.ttf', '.json'),
}.items():
    fichiers += sorted(f for f in (racine / dossier).iterdir() if f.suffix in types)

# Ces fichiers ne servent pas à l'écran : inutile de les garder dans le téléphone.
inutiles = {'icone.svg', 'icone-maskable-512.png', 'lato-latin-400-italic.woff2', 'lato-latin-900-normal.woff2'}
fichiers = [f for f in fichiers if f.name not in inutiles]

empreinte = hashlib.sha256()
for f in fichiers:
    # Mêmes fins de ligne partout, pour un numéro identique sur Windows et ailleurs.
    contenu = f.read_bytes()
    empreinte.update(contenu.replace(b'\r\n', b'\n') if f.suffix in {'.html', '.css', '.js', '.svg', '.json', '.webmanifest'} else contenu)

sw = racine / 'sw.js'
texte = sw.read_text(encoding='utf-8')
noms = ['./'] + [f.relative_to(racine).as_posix() for f in fichiers if f.name != 'index.html']
texte = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{empreinte.hexdigest()[:12]}';", texte)
texte = re.sub(r'const FICHIERS = \[[^\]]*\];', lambda _: 'const FICHIERS = ' + json.dumps(noms, indent=2, ensure_ascii=False).replace('"', "'") + ';', texte)
sw.write_text(texte, encoding='utf-8', newline='\n')
print(f'Version {empreinte.hexdigest()[:12]}, {len(noms)} fichiers, {sum(f.stat().st_size for f in fichiers) // 1024} Ko')
