import os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
import re
head=open('site/head.html').read()
head=re.sub(r'<title>.*?</title>','<title>Painel do café arábica</title>',head,flags=re.S)
js=open('site/app_map.js').read()+'\n'+open('site/app_data.js').read().replace('const S=__DATA__;','const S='+open('build/data.json').read()+';')
html=head+open('site/body.html').read()+'<script>\n'+js+'\n</script>\n</body>\n</html>\n'
open('docs/index.html','w').write(html)
import shutil
if os.path.exists('data/aovivo.json'): shutil.copy('data/aovivo.json','docs/aovivo.json')
print(len(html))
