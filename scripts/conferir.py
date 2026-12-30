"""Conferente da rodada diária: olha os dados e o site montado e grava data/conferencia.json.

O site mostra o resultado numa faixa no topo (verde = tudo conferido, amarela = há avisos)
e marca as seções afetadas. Cinco grupos de checagem:
  1. dado velho      : cada fonte tem prazo (dias úteis para as diárias, semanas/meses para as outras)
  2. data fixa       : datas escritas à mão no código do site (janelas como "últimos 7 dias" têm de contar a partir de hoje)
  3. salto estranho  : variação de um dia grande demais, zero ou valor vazio (erro de download ou troca de contrato)
  4. conta que não fecha: números que o site mostra conferidos contra os dados (abre o site num Chrome sem tela)
  5. rodada          : fonte que falhou no download (status.json); a rodada pulada o próprio site detecta pela data deste arquivo
Nunca derruba a rodada: grava os avisos e sai com 0. Quem decide mandar e-mail é o passo seguinte do workflow.
Uso: python scripts/conferir.py            (tudo)
     python scripts/conferir.py --sem-site (só os dados, sem abrir o Chrome)"""
import os, re, sys, json, html, shutil, subprocess, datetime as dt
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')

AGORA = dt.datetime.now(dt.timezone.utc)
BRT = AGORA - dt.timedelta(hours=3)
HOJE = BRT.date()
itens = []
checks = 0


def item(nivel, tipo, msg, fonte=None, secao=None, desde=None):
    itens.append({k: v for k, v in dict(nivel=nivel, tipo=tipo, fonte=fonte, secao=secao, msg=msg, desde=desde).items() if v is not None})


def J(f, padrao=None):
    try:
        return json.load(open('data/' + f))
    except Exception:
        return padrao


def pt(v, casas=1):
    return f'{v:+.{casas}f}'.replace('.', ',').replace('-', '−')


def br(d):
    return d.strftime('%d/%m') if isinstance(d, dt.date) else (d[8:10] + '/' + d[5:7] if d and len(d) >= 10 else str(d))


# ---------- feriados (bolsa de NY e Brasil juntos: na dúvida o prazo fica mais folgado) ----------
def pascoa(y):
    a, b, c = y % 19, y // 100, y % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    l = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * l) // 451
    mes = (h + l - 7 * m + 114) // 31
    return dt.date(y, mes, (h + l - 7 * m + 114) % 31 + 1)


def nth_wd(y, m, wd, n):  # n-ésimo dia da semana wd (0=seg) do mês; n=-1 = último
    if n > 0:
        d = dt.date(y, m, 1)
        d += dt.timedelta((wd - d.weekday()) % 7)
        return d + dt.timedelta(7 * (n - 1))
    d = dt.date(y, m + 1, 1) - dt.timedelta(1) if m < 12 else dt.date(y, 12, 31)
    return d - dt.timedelta((d.weekday() - wd) % 7)


def feriados(y):
    p = pascoa(y)
    fx = [(1, 1), (4, 21), (5, 1), (6, 19), (7, 4), (9, 7), (10, 12), (11, 2), (11, 15), (11, 20), (12, 24), (12, 25), (12, 31)]
    s = {dt.date(y, m, d) for m, d in fx}
    s |= {p - dt.timedelta(2), p - dt.timedelta(47), p - dt.timedelta(48), p + dt.timedelta(60)}  # 6ª santa, carnaval, Corpus Christi
    s |= {nth_wd(y, 1, 0, 3), nth_wd(y, 2, 0, 3), nth_wd(y, 5, 0, -1), nth_wd(y, 9, 0, 1), nth_wd(y, 11, 3, 4)}  # feriados dos EUA
    return s


FER = feriados(HOJE.year) | feriados(HOJE.year - 1)


def util(d):
    return d.weekday() < 5 and d not in FER


def uteis_entre(a, b):
    """dias úteis depois de a até b (inclusive)"""
    n, d = 0, a
    while d < b:
        d += dt.timedelta(1)
        n += util(d)
    return n


ESPERADO = HOJE - dt.timedelta(1)  # às 5h de Brasília, o último dado diário esperado é o do último dia útil
while not util(ESPERADO):
    ESPERADO -= dt.timedelta(1)


def D(s):
    return dt.date.fromisoformat(s[:10])


# ---------- 1. dado velho ----------
def diaria(nome, ultima, secao, folga=0):
    """folga = dias úteis de atraso tolerados além do esperado"""
    global checks
    checks += 1
    if not ultima:
        item('erro', 'velho', f'{nome}: sem dado nenhum.', nome, secao)
        return
    u = D(ultima)
    atraso = uteis_entre(u, ESPERADO)
    if atraso > folga:
        item('aviso', 'velho', f'{nome}: último dado é de {br(u)} ({"falta 1 dia útil" if atraso == 1 else f"faltam {atraso} dias úteis"}).', nome, secao, ultima[:10])


def corrida(nome, ultima, dias, secao):
    """fontes não diárias: prazo em dias corridos"""
    global checks
    checks += 1
    if not ultima:
        item('erro', 'velho', f'{nome}: sem dado nenhum.', nome, secao)
        return
    u = D(ultima)
    if (HOJE - u).days > dias:
        item('aviso', 'velho', f'{nome}: último dado é de {br(u)}, mais de {dias} dias atrás.', nome, secao, ultima[:10])


def ym_fim(ym):  # '202611' -> último dia do mês
    y, m = int(ym[:4]), int(ym[4:6])
    return (dt.date(y + (m == 12), m % 12 + 1, 1) - dt.timedelta(1)).isoformat()


def ultimo(o):
    return max(o) if o else None


kcd, cepd, cepr, coc = J('kc_d.json', {}), J('cepea_d.json', {}), J('cepea_rd.json', {}), J('cocatrel.json', {})
coc1 = {d: v['COC 01'] for d, v in coc.items() if isinstance(v, dict) and (v.get('COC 01') or 0) >= 100}
diaria('Bolsa de NY (ICE)', ultimo(kcd), 'precos')
diaria('Cepea arábica', ultimo(cepd), 'precos')
diaria('Cepea conilon', ultimo(cepr), 'diferencial')
diaria('Cocatrel', ultimo(coc1), 'cocatrel')
diaria('Estoque certificado ICE', ultimo(J('ice_orig.json', {})), 'estoques', folga=1)
reg = J('regional.json', {})
for _c, _n in (('Guaxupé', 'Cooxupé'), ('Campos Gerais', 'Coopercam'), ('Machado', 'Coopama'), ('Franca', 'Cocapec')):
    diaria(f'Preço de {_c} ({_n})', ultimo((reg.get(_c) or {}).get('Café Arábica Tipo 6 Duro Sc 60Kg') or {}), 'regiao', folga=1)
diaria('Preço de Varginha (Minasul, lido pelo navegador)', ultimo(J('minasul.json', {}).get('preco') or {}), 'regiao', folga=2)
ins = J('insumos.json', {})
if ins.get('d'):
    diaria('Insumos diários (ureia, gás, petróleo)', '20' + re.sub(r'(..)(..)(..)', r'\1-\2-\3', ins['d'][-1]), 'insumos', folga=1)
spr = J('spreads.json', {})
if spr.get('curve'):
    diaria('Curva de NY', spr['curve'][0][1], 'curva')
cl = J('clima.json', {})
if cl.get('Três Pontas'):
    corrida('Chuva observada (Open-Meteo)', cl['Três Pontas']['obs'][1], 3, 'clima')
so = J('solo.json', {})
if so.get('Três Pontas'):
    corrida('Água no solo', ultimo(so['Três Pontas'].get('d', {})), 9, 'solo')
cw = J('cot_w.json', [])
corrida('Posição dos fundos (CFTC)', cw[-1][0] if cw else None, 11, 'fundos')
nw = J('news.json', {})
corrida('Notícias', nw.get('upd'), 3, 'noticias')
nd = J('ndvi.json', {})
corrida('NDVI (satélite)', nd['tp'][-1][0] if nd.get('tp') else None, 55, 'ndvi')
txt = lambda f: open('data/' + f).read().split() if os.path.exists('data/' + f) else []
imf = txt('imf.txt')
corrida('Preço mundial (OIC) e dólar mensal (Banco Central)', ym_fim(imf[-1].split(':')[0]) if imf else None, 60, 'oic')
cpm = J('cpi_m.json', {})
corrida('Inflação dos EUA (BLS)', ym_fim(max(cpm)) if cpm else None, 60, 'carobarato')
cx = txt('comex.txt')
corrida('Exportação (Comex Stat)', ym_fim(cx[-1].split(':')[0]) if cx else None, 50, 'export')
fe = txt('fert.txt')
corrida('Adubo mensal (Banco Mundial)', ym_fim(fe[-1].split(':')[0]) if fe else None, 65, 'troca')
av = J('aovivo.json', {})
if av.get('kc') and av.get('ref') in av['kc']:
    diaria('Bolsa ao vivo', dt.datetime.fromtimestamp(av['kc'][av['ref']]['t'], dt.timezone.utc).astimezone(dt.timezone(dt.timedelta(hours=-3))).date().isoformat(), 'hoje')

# textos e relatórios lidos da imprensa (busca diária por relatório novo, ver ROTINA.md): prazo próprio de cada um
cm = J('com.json', {}).get('vendas', [])
corrida('Vendas da safra (Safras & Mercado)', max((r['data'] for r in cm), default=None), 50, 'comerc')
for r in J('relatorios.json', []):
    if r['id'] in ('usda', 'conab', 'stonex', 'sucafina'): continue  # esses saem poucas vezes por ano e o site troca sozinho pelo número novo
    corrida(f"Relatório: {r['fonte']}", r['data'], r['prazo'], 'relatorios')
for k, sec in (('politica', 'politica'), ('logistica', 'logistica'), ('safra', 'safra')):
    t = J('textos.json', {}).get(k, {})
    corrida(f'Texto da seção {sec}', t.get('atualizado'), t.get('prazo', 60), sec)
mp = J('mapa.json', {})
corrida('Mapa da cadeia', mp.get('atualizado'), mp.get('prazo', 120), 'mapa')
xi = J('xicara.json', {})
for k, n in (('br', 'Preço do pacote de 500 g'), ('sp', 'Preço do expresso em SP')):
    corrida(n, ym_fim(xi[k]['mes']) if k in xi else None, xi.get(k, {}).get('prazo', 200), 'xicara')
try:
    from validar_textos import valida
    for m in valida(): item('erro', 'texto', m, 'Textos do painel')
except Exception as e:
    item('erro', 'texto', f'Não deu para validar os textos: {e}', 'Textos do painel')

# ---------- 5. fonte que falhou no download ----------
st = J('status.json', {})
# seções do site que usam cada fonte (para o selo na seção)
SECF = {'xicara': ['xicara'], 'secex_sem': ['export'], 'mensal': ['precos', 'oic', 'diferencial', 'troca'], 'cpi': ['carobarato', 'stu'], 'kc': ['precos', 'curva'], 'cepea': ['precos'], 'cocatrel': ['cocatrel'],
        'cftc': ['fundos'], 'usda': ['stu', 'mundo'], 'comex': ['export'], 'ice': ['estoques'], 'clima': ['clima'], 'aovivo': ['hoje'], 'regional': ['regiao'],
        'solo': ['solo'], 'ndvi': ['ndvi'], 'insumos': ['insumos'], 'news': ['noticias'], 'oni': ['enso'], 'curva': ['curva'], 'conab': ['safra'], 'ico': ['oic']}
NOME = {'secex_sem': 'Exportação semanal (Secex)', 'mensal': 'Preço mundial (OIC) e dólar mensal (Banco Central)', 'cpi': 'Inflação dos EUA (BLS)', 'kc': 'Bolsa de NY', 'cepea': 'Cepea', 'cocatrel': 'Cocatrel', 'cftc': 'CFTC (fundos)',
        'usda': 'USDA', 'comex': 'Comex Stat', 'ice': 'Estoque ICE', 'clima': 'Clima', 'aovivo': 'Bolsa ao vivo', 'regional': 'Preço das cooperativas'}
for k, v in st.items():
    checks += 1
    r = str(v.get('resultado', ''))
    if r != 'ok' and v.get('quando', '') >= (HOJE - dt.timedelta(7)).isoformat():
        uo = v.get('ultimo_ok')
        sec = SECF.get(k, [None])
        item('aviso', 'falha', f'Download de {NOME.get(k, k)} falhou na última rodada' + (f' (último sucesso em {br(uo)})' if uo else '') + '.', NOME.get(k, k), sec[0], uo)
        if len(sec) > 1:
            itens[-1]['secoes'] = sec

# ---------- 3. salto estranho ----------
def saltos(nome, serie, lim, secao, n=5):
    """olha só os últimos n dias: o histórico antigo já foi conferido"""
    global checks
    ds = sorted(serie)[-(n + 1):]
    for a, b in zip(ds, ds[1:]):
        checks += 1
        va, vb = serie[a], serie[b]
        if vb is None or vb <= 0:
            item('erro', 'salto', f'{nome}: valor vazio ou zero em {br(b)}.', nome, secao, b)
        elif va and abs(vb / va - 1) * 100 > lim:
            item('aviso', 'salto', f'{nome}: variou {pt((vb / va - 1) * 100)}% de {br(a)} para {br(b)}. Pode ser erro de download ou troca de contrato.', nome, secao, b)


saltos('Bolsa de NY', kcd, 10, 'precos')
saltos('Cepea arábica (R$)', {d: v[0] for d, v in cepd.items()}, 8, 'precos')
saltos('Cepea arábica (US$)', {d: v[1] for d, v in cepd.items()}, 8, 'precos')
saltos('Cocatrel COC 01', coc1, 8, 'cocatrel')
if cepd:
    checks += 1
    d = max(cepd)
    r, u = cepd[d]
    fx = r / u if u else 0
    if not 3.0 < fx < 9.0:
        item('erro', 'conta', f'Cepea de {br(d)}: dólar implícito (R$ ÷ US$) de {fx:.2f}, fora do razoável.', 'Cepea arábica', 'precos', d)
if av.get('kc') and av.get('ref') in av['kc'] and kcd:
    checks += 1
    vivo, fech = av['kc'][av['ref']]['p'], kcd[max(kcd)]
    if fech and abs(vivo / fech - 1) * 100 > 10:
        item('aviso', 'salto', f'Bolsa ao vivo ({vivo:.2f} US¢/lb) longe do último fechamento ({fech:.2f}): conferir o contrato.', 'Bolsa ao vivo', 'hoje')

# chuva: 7 dias não pode passar de 30 dias
for c, v in cl.items():
    if isinstance(v, dict) and v.get('obs'):
        checks += 1
        o = v['obs']
        if o[2] is not None and o[3] is not None and o[2] > o[3] + 0.5:
            item('erro', 'conta', f'Chuva em {c}: 7 dias ({o[2]} mm) maior que 30 dias ({o[3]} mm).', 'Clima', 'clima')

# ---------- 2. data fixa no código ----------
ARQ = ['site/app_data.js', 'site/app_map.js', 'site/app_tema.js', 'site/body.html']
RX = re.compile(r"""['"`](20\d\d)-(\d\d)-(\d\d)['"`]|new Date\((20\d\d)\s*,""")
for f in ARQ:
    if not os.path.exists(f):
        continue
    na_agenda = False
    for i, l in enumerate(open(f, encoding='utf-8'), 1):
        if 'const AG=[' in l:
            na_agenda = True
        if na_agenda:
            if ']];' in l:
                na_agenda = False
            continue
        if 'data fixa ok' in l:
            continue
        for m in RX.finditer(l):
            checks += 1
            if m.group(4):
                if int(m.group(4)) >= HOJE.year - 2:
                    item('aviso', 'data_fixa', f'{f}, linha {i}: data escrita à mão ({m.group(0)}…). Janela que devia andar com o calendário.', 'Código do site')
            else:
                d = dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
                if 0 <= (HOJE - d).days <= 400:
                    item('aviso', 'data_fixa', f'{f}, linha {i}: data recente escrita à mão ({m.group(0)}). Janela que devia andar com o calendário.', 'Código do site')

# texto que anuncia algo para uma data que já passou ("será revista em 18/dez/2026", tabela "Próxima atualização")
MM = {m: i + 1 for i, m in enumerate('jan fev mar abr mai jun jul ago set out nov dez'.split())}
RXT = re.compile(r'(?:será|serão|sai em|sairá|próxim[ao]s?|<td>(?:por volta de )?)[^<.]{0,40}?\b(\d{1,2})/(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)/(20\d\d)', re.I)
for f in ARQ:
    if not os.path.exists(f):
        continue
    for i, l in enumerate(open(f, encoding='utf-8'), 1):
        if 'data fixa ok' in l:
            continue
        for m in RXT.finditer(l):
            if m.group(0).lower().startswith('<td>') and not re.match(r'\*?</td>', l[m.end():]):
                continue  # célula com fonte datada, não é agenda
            checks += 1
            d = dt.date(int(m.group(3)), MM[m.group(2).lower()], int(m.group(1)))
            if (HOJE - d).days > 1:
                item('aviso', 'data_fixa', f'{f}, linha {i}: texto marca algo para {d.strftime("%d/%m/%Y")}, que já passou ("{m.group(0)[-60:]}").', 'Texto do site')


# ---------- 4. o site montado ----------
def site():
    global checks
    cands = [os.environ.get('CHROME'), shutil.which('google-chrome'), shutil.which('chromium'), shutil.which('chromium-browser'),
             '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome']
    exe = next((c for c in cands if c and os.path.exists(c)), None)
    if not exe:
        print('conferir: sem Chrome, pulando o site')
        return
    url = 'file://' + os.path.abspath('docs/index.html')
    try:
        out = subprocess.run([exe, '--headless=new', '--no-sandbox', '--disable-gpu', '--virtual-time-budget=20000', '--dump-dom', url],
                             capture_output=True, text=True, timeout=240).stdout
    except Exception as e:
        item('aviso', 'site', f'Não deu para abrir o site para conferir: {e}', 'Site')
        return
    checks += 1
    m = re.search(r'<pre id="conferencia-site" hidden[^>]*>(.*?)</pre>', out, re.S)
    if not m:
        item('erro', 'site', 'O site não terminou de montar (erro no código da página): partes podem estar vazias.', 'Site')
        return
    C = json.loads(html.unescape(m.group(1)))
    for s, t in C.get('ruins', []):
        checks += 1
        item('erro', 'conta', f'Seção #{s} mostra texto quebrado ("{t}"): conta sem dado.', 'Site', s)
    for s, t in C.get('frases', []):
        checks += 1
        item('aviso', 'conta', f'Seção #{s} escreve "{t}": parece "acima da média". Escrever como variação (ex.: +23%).', 'Site', s)
    checks += 1
    if C.get('origem'):
        item('aviso', 'site', 'Etiquetas "divulgado" e "conta nossa" fora do lugar (data/origem.json): ' + '; '.join(C['origem'][:6]), 'Site')
    for e in C.get('erros', []):
        item('erro', 'site', f'Parte do site deu erro: {e}', 'Site')
    H = C.get('hoje')
    if H:
        checks += 1
        base = coc1 if H.get('src') == 'coc' else {d: v[0] for d, v in cepd.items()}
        ult = ultimo(base)
        if ult and H['data'] != ult:
            item('erro', 'conta', f'Café hoje mostra o preço de {br(H["data"])}, mas o último dado é de {br(ult)}.', 'Site', 'hoje', H['data'])
        elif ult and abs((H.get('preco') or 0) - base[ult]) > 0.5:
            item('erro', 'conta', f'Café hoje mostra {H.get("preco")} R$/sc, mas o dado de {br(ult)} é {base[ult]}.', 'Site', 'hoje')
    P = C.get('porque')
    if P:
        checks += 2
        if abs(P['soma'] - P['tot']) > 1:
            item('erro', 'conta', f'"Por que mudou": as três partes somam {P["soma"]:.0f} R$, mas a variação total é {P["tot"]:.0f} R$.', 'Site', 'hoje')
        for lado in ('ini', 'fim'):
            d, ny = P[lado], P['nyIni' if lado == 'ini' else 'nyFim']
            if d in kcd and ny is not None and abs(kcd[d] - ny) > 0.01:
                item('erro', 'conta', f'"Por que mudou" usa NY {ny} em {br(d)}, mas a bolsa fechou {kcd[d]} nesse dia.', 'Site', 'hoje', d)
            elif d not in kcd:
                item('erro', 'conta', f'"Por que mudou" usa {br(d)}, dia sem fechamento de NY: preço e bolsa de dias diferentes.', 'Site', 'hoje', d)
    K = C.get('clima')
    if K and K.get('reg'):
        checks += 1
        pond = sum(w * t for _, w, t in K['reg'])
        if abs(pond - K['tot']) > 0.06:
            item('erro', 'conta', f'Clima → safra: soma ponderada das regiões dá {pond:+.2f}, mas o total mostrado é {K["tot"]:+.2f}.', 'Site', 'climavies')
    for ag in C.get('agenda', []):
        checks += 1
        try:
            d = dt.date.fromisoformat(ag[1])
        except Exception:
            continue
        if (HOJE - d).days > 5:
            item('aviso', 'data_fixa', f'Agenda "O que acompanhar": "{ag[0]}" marcado para {br(d)}, que já passou. Atualizar a data ou tirar.', 'Agenda', 'agenda')


if '--sem-site' not in sys.argv:
    site()

erros = sum(i['nivel'] == 'erro' for i in itens)
out = {'gerado': AGORA.strftime('%Y-%m-%dT%H:%M:%SZ'), 'checagens': checks, 'erros': erros, 'avisos': len(itens) - erros, 'itens': itens}
json.dump(out, open('data/conferencia.json', 'w'), ensure_ascii=False, indent=1)
print(f'conferir: {checks} checagens, {erros} erros, {len(itens) - erros} avisos')
for i in itens:
    print(' ', i['nivel'].upper(), '·', i['msg'])
