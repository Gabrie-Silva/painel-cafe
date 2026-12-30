"""Grava o preço do dia da Minasul (Varginha), lido da página inicial dela pelo navegador do app.
O site barra leitura automática (403), então o fetch.py não passa por aqui.
Uso: python3 scripts/minasul.py texto.txt   (texto visível da página). Só grava o dia que a própria página informa."""
import datetime, json, re, sys
t = re.sub(r'\s+', ' ', open(sys.argv[1], encoding='utf-8').read())
m = re.search(r'Mercado Físico.{0,60}?(\d\d)/(\d\d)/(\d{4})', t)
if not m: sys.exit('ERRO: página sem a data do Mercado Físico; nada gravado')
d = f'{m[3]}-{m[2]}-{m[1]}'
hoje = (datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=3)).date().isoformat()
if d > hoje: sys.exit(f'ERRO: data no futuro ({d}); nada gravado')
v = {}
for q in ('Cereja Descascado', 'Bebida Mole', 'Bebida Dura Tipo 6', 'Bebida Dura Tipo 6/7'):
    x = re.search(re.escape(q) + r' R\$ ?([\d.]+,\d\d)', t)
    if x:
        p = float(x[1].replace('.', '').replace(',', '.'))
        if not 300 < p < 6000: sys.exit(f'ERRO: {q} fora do normal ({p}); nada gravado')
        v[q] = p
if 'Bebida Dura Tipo 6' not in v: sys.exit('ERRO: sem preço da bebida dura tipo 6; nada gravado')
J = json.load(open('data/minasul.json', encoding='utf-8')); novo = J['preco'].get(d) != v
J['preco'][d] = v
json.dump(J, open('data/minasul.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
print(('GRAVADO' if novo else 'SEM NOVIDADE'), d, v)
