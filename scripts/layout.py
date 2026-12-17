"""Ordem dos blocos (abas) do site e de cada seção dentro deles.

O site/body.html continua com as seções onde foram escritas; aqui só se define
em que aba e em que ordem cada uma aparece. Seção que não estiver listada fica
na aba onde está no body.html, no fim dela (assim nada some quando alguém cria
uma seção nova). A primeira aba da lista é a que abre por padrão.
"""
import re

# (id da aba, nome na barra, [ids das seções na ordem])
LAYOUT = [
    ('sobre', 'Sobre nós', ['quem', 'objetivo', 'contato']),
    ('hoje', 'Café hoje', ['hoje', 'hojemerc']),
    ('visao', 'Visão geral', ['painel', 'alertas', 'agenda', 'fala']),
    ('notrel', 'Notícias e relatórios', ['noticias', 'relatorios']),
    ('clima', 'Clima', ['climavies', 'clima', 'ndvi', 'solo', 'enso']),
    ('mg', 'Mg% e insumos', ['margem', 'tipo', 'insumos', 'troca']),
    ('cadeia', 'Cadeia', ['mapa', 'xicara']),
    # depois vêm os demais blocos, na ordem do body.html
]
ABRE = 'hoje'
NOMES = {'notrel': 'Notícias e relatórios', 'mg': 'Mg% e insumos', 'cadeia': 'Cadeia'}
PANEL = ' style="background:var(--panel);border-block:1px solid var(--line)"'


def reorganiza(body):
    gi = [m.start() for m in re.finditer(r'<div class="grp" ', body)]
    fim = body.index('<div class="tip"', gi[-1])
    top, tail = body[:gi[0]], body[fim:]
    nav = re.search(r'<div class="topnav">.*?</div>\n', top, re.S)
    navtxt = {m.group(1): m.group(2) for m in re.finditer(r'<button class="tab"[^>]*data-g="([^"]+)"[^>]*>([^<]*)</button>', nav.group(0))}
    grupos, sec, rotulo, estilos = [], {}, {}, []
    for a, b in zip(gi, gi[1:] + [fim]):
        g = body[a:b].rstrip()
        assert g.endswith('</div>'), g[-200:]
        g = g[:-6]
        gid = re.match(r'<div class="grp" id="g-([^"]+)"', g).group(1)
        sn = re.search(r'<div class="subnav">.*?</div>', g, re.S)
        for m in re.finditer(r'<a href="#([^"]+)">([^<]*)</a>', sn.group(0)):
            rotulo[m.group(1)] = m.group(2)
        resto = g[sn.end():]
        partes = re.split(r'(?=<section class="band" id=")', resto)
        estilos.append(partes[0].strip())
        ids = []
        for p in partes[1:]:
            sid = re.match(r'<section class="band" id="([^"]+)"', p).group(1)
            sec[sid] = p.rstrip() + '\n'
            ids.append(sid)
        grupos.append((gid, ids))
    usados = {s for _, _, ss in LAYOUT for s in ss}
    ordem = [(g, n, [s for s in ss if s in sec]) for g, n, ss in LAYOUT]
    feitos = {g for g, _, _ in LAYOUT}
    for gid, ids in grupos:
        livres = [s for s in ids if s not in usados]
        if gid in feitos:
            for o in ordem:
                if o[0] == gid:
                    o[2].extend(livres)
        elif livres:
            ordem.append((gid, navtxt.get(gid, gid), livres))
    botoes = ''.join(f'<button class="tab" role="tab" data-g="{g}" aria-selected="{"true" if g == ABRE else "false"}">{n}</button>' for g, n, _ in ordem)
    top = top[:nav.start()] + f'<div class="topnav"><nav class="tabs" role="tablist">{botoes}</nav></div>\n' + top[nav.end():]
    out = [top, '\n'.join(e for e in estilos if e) + '\n']
    for g, n, ss in ordem:
        links = ''.join(f'<a href="#{s}">{rotulo.get(s, s)}</a>' for s in ss)
        out.append(f'<div class="grp" id="g-{g}" data-grp="{g}"{"" if g == ABRE else " hidden"}><div class="subnav"><b>{n}:</b>{links}</div>\n')
        for i, s in enumerate(ss):
            t = sec[s].replace(PANEL + '>', '>', 1)
            if i % 2:
                t = t.replace(f'<section class="band" id="{s}">', f'<section class="band" id="{s}"{PANEL}>', 1)
            out.append(t)
        out.append('</div>\n')
    out.append(tail)
    return ''.join(out)
