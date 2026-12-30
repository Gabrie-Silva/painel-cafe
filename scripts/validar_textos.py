"""Confere o formato dos arquivos escritos a partir de relatórios e notícias (com, relatorios, textos, agenda, xicara, mapa, casas).
Uso: python scripts/validar_textos.py   (sai com 1 se houver erro). O conferir.py também chama valida()."""
import json, os, re, sys, datetime as dt
RAIZ = os.path.dirname(os.path.abspath(__file__)) + '/../data/'


def valida():
    E, hoje = [], (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date()
    J = lambda f: json.load(open(RAIZ + f, encoding='utf-8'))

    def data(x, onde, futuro=False):
        try:
            d = dt.date.fromisoformat(x)
            if not futuro and d > hoje: E.append(f'{onde}: data no futuro ({x})')
        except Exception:
            E.append(f'{onde}: data inválida ({x})')

    def url(u, onde, obrig=True):
        if u is None and not obrig: return
        if not re.match(r'https?://[^\s"<>]+$', u or ''): E.append(f'{onde}: link inválido ({u})')

    def texto(t, onde):
        if not isinstance(t, str) or not t.strip(): E.append(f'{onde}: texto vazio')
        elif re.search(r'<|undefined|NaN', t): E.append(f'{onde}: texto com marcação proibida (use só **negrito**)')
        elif t.count('**') % 2: E.append(f'{onde}: ** sem par')

    C, vis, ult = J('com.json'), set(), {}
    for tipo in ('vendas', 'colheita'):
        for r in sorted(C[tipo], key=lambda r: r['data']):
            o = f"com.json {tipo} {r['safra']} {r['data']}"
            data(r['data'], o); url(r['url'], o, False)
            if not re.match(r'20\d\d/\d\d$', r['safra']): E.append(o + ': safra inválida')
            k = (tipo, r['safra'], r['data'])
            if k in vis: E.append(o + ': repetido')
            vis.add(k)
            for c in ('tot', 'tot_aa', 'tot_5a', 'ara', 'ara_aa', 'ara_5a'):
                if r[c] is not None and not 0 <= r[c] <= 100: E.append(f'{o}: {c} fora de 0 a 100')
            if r['tot'] is None: E.append(o + ': sem total')
            elif r['tot'] < ult.get(k[:2], 0): E.append(f'{o}: caiu contra o levantamento anterior')
            ult[k[:2]] = r['tot'] or 0
    ids = set()
    for r in J('relatorios.json'):
        o = f"relatorios.json {r['id']}"
        if r['id'] in ids: E.append(o + ': repetido (um por fonte, sempre o último)')
        ids.add(r['id'])
        data(r['data'], o); url(r['url'], o); texto(r['fonte'], o); texto(r['rotulo'], o)
        if not isinstance(r['prazo'], int): E.append(o + ': prazo')
        if not 1 <= len(r['itens']) <= 6: E.append(o + ': de 1 a 6 itens')
        for t in r['itens']: texto(t, o)
    if 'oic' in ids and not all(re.match(r'20\d{4}$', r.get('periodo', '')) for r in J('relatorios.json') if r['id'] == 'oic'): E.append('relatorios.json oic: falta periodo (aaaamm)')
    T = J('textos.json')
    for k in ('politica', 'logistica', 'safra'): data(T[k]['atualizado'], f'textos.json {k}')
    for x in T['politica']['olho'] + [T['logistica'][k] for k in ('frete', 'porto', 'guerra')]: texto(x['t'], 'textos.json'); url(x.get('url'), 'textos.json', False)
    for m in T['politica']['movimentos']:
        o = f"textos.json movimento {m['data']}"
        data(m['data'], o); url(m['url'], o); [texto(m[c], o) for c in ('onde', 'fato', 'efeito')]
    for k in ('clima', 'lavouras', 'motivo_ny'): texto(T['safra'][k], f'textos.json safra {k}')
    for a in J('agenda.json'):
        o = f"agenda.json {a['data']}"
        data(a['data'], o, True); [texto(a[c], o) for c in ('o', 'espera', 'alta', 'baixa')]; url(a.get('fonte'), o, False)
        for t in re.findall(r'\{(\w+)\}', a['espera'] + a['alta'] + a['baixa']):
            if t not in ('secex', 'vendas', 'conab_ara', 'conab_prox', 'var_casas', 'casas', 'stonex', 'consenso', 'usda_ara'): E.append(f'{o}: marcador desconhecido {{{t}}}')
    K = J('casas.json')
    for r in K['safra']:
        o = f'casas.json {r[1]} {r[0]}'
        data(r[0], o); url(r[5], o)
        if not re.match(r'20\d\d/\d\d$', r[2]): E.append(o + ': safra inválida')
        if r[3] is not None and not 40 <= r[3] <= 110: E.append(o + ': total fora do razoável')
        if r[4] is not None and not 25 <= r[4] <= 75: E.append(o + ': arábica fora do razoável')
        if r[3] and r[4] and r[4] >= r[3]: E.append(o + ': arábica maior que o total')
    for r in K['polls'] + K['faixas']: data(r[0], f'casas.json preço {r[1]}'); url(r[5], f'casas.json preço {r[1]}')
    M = J('mapa.json'); data(M['atualizado'], 'mapa.json')
    if len(M['elos']) != 13: E.append('mapa.json: têm de ser 13 elos')
    X = J('xicara.json')
    if not 5 < X['br']['preco500'] < 80 or not 3 < X['sp']['xicara'] < 40: E.append('xicara.json: preço fora do razoável')
    O = J('origem.json')  # toda seção diz o que é divulgado e o que é conta nossa
    for s in re.findall(r'<section class="band" id="([^"]+)"', open('site/body.html').read()):
        if s not in O['sec'] and s not in O['sem']: E.append(f'origem.json: falta a seção {s} (divulgado x conta nossa)')
    return E


if __name__ == '__main__':
    e = valida()
    print('\n'.join(e) or 'textos: tudo certo')
    sys.exit(bool(e))
