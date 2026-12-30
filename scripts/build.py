import os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
import re,sys
sys.path.insert(0,'scripts')
from layout import reorganiza
head=open('site/head.html').read()
head=re.sub(r'<title>.*?</title>','<title>Painel do café arábica</title>',head,flags=re.S)
tema=open('site/tema.css').read() if os.path.exists('site/tema.css') else ''
fonts='<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Serif:wght@600&display=swap" rel="stylesheet">'
head=head.replace('</head>',fonts+'<style>\n'+tema+'</style>\n</head>',1)
js=open('site/app_map.js').read().replace('__MAPA__',open('data/mapa.json').read())+'\n'+open('site/app_data.js').read().replace('const S=__DATA__;','const S='+open('build/data.json').read()+';')
if os.path.exists('site/app_tema.js'):  # faixa de cotações: entra antes da última chave, onde S e as funções do site existem
    k=js.rstrip().rfind('}');js=js[:k]+open('site/app_tema.js').read()+'\n'+js[k:]
if os.path.exists('site/app_origem.js'):  # etiquetas "divulgado" e "conta nossa"
    k=js.rstrip().rfind('}');js=js[:k]+open('site/app_origem.js').read()+'\n'+js[k:]
if os.path.exists('site/app_conf.js'):  # conferente (faixa verde/amarela no topo): também dentro da última chave
    k=js.rstrip().rfind('}');js=js[:k]+open('site/app_conf.js').read()+'\n'+js[k:]
# guarda os erros de cada parte do site para o conferente (scripts/conferir.py)
js="window.__jserr=[];{const ce=console.error;console.error=(...a)=>{window.__jserr.push(a.map(x=>x&&x.message||String(x)).join(' ').slice(0,200));ce(...a)}};window.addEventListener('error',e=>window.__jserr.push(String(e.message).slice(0,200)));\n"+js
html=head+reorganiza(open('site/body.html').read())+'<script>\n'+js+'\n</script>\n</body>\n</html>\n'
open('docs/index.html','w').write(html)
import shutil
if os.path.exists('data/aovivo.json'): shutil.copy('data/aovivo.json','docs/aovivo.json')
print(len(html))
