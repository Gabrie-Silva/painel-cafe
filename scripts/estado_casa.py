"""Abre o site montado num Chrome sem tela e lê o viés da casa e a recomendação de trava,
que são calculados no navegador (site/app_data.js). Grava build/estado.json para scripts/alertas.py.
Se não houver Chrome, não faz nada (os alertas de viés e trava ficam de fora nesta rodada)."""
import os, re, json, html, shutil, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
cands = [os.environ.get('CHROME'), shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('chromium-browser'),
         '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome']
exe = next((c for c in cands if c and os.path.exists(c)), None)
if not exe:
    print('estado_casa: sem Chrome, pulando'); sys.exit(0)
url = 'file://' + os.path.abspath('docs/index.html')
try:
    out = subprocess.run([exe, '--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=15000', '--dump-dom', url],
                         capture_output=True, text=True, timeout=180).stdout
    m = re.search(r'<pre id="estado-casa"[^>]*>(.*?)</pre>', out, re.S)
    if not m: raise RuntimeError('estado-casa não apareceu na página')
    est = json.loads(html.unescape(m.group(1)))
    os.makedirs('build', exist_ok=True)
    json.dump(est, open('build/estado.json', 'w'), ensure_ascii=False)
    print('estado_casa:', est)
except Exception as e:
    print('estado_casa falhou:', e)
    if os.path.exists('build/estado.json'): os.remove('build/estado.json')
