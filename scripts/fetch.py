"""Baixa as séries do painel e atualiza os arquivos em data/.
Cada fonte roda separada: se uma falhar, as outras seguem e o arquivo antigo fica.
Uso: python scripts/fetch.py [fonte ...]   (sem argumento = todas)"""
import os, re, sys, io, json, csv, zipfile, datetime as dt, statistics as st, time, traceback
import urllib.request, urllib.parse, urllib.error
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
UA = {'User-Agent': 'Mozilla/5.0 (painel-cafe; atualizacao automatica)'}
TODAY = dt.date.today()
LOG = []

def get(url, data=None, headers=None, timeout=90, tries=3, ctx=None):
    h = dict(UA); h.update(headers or {})
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=h)
            with urllib.request.urlopen(req, timeout=timeout, context=ctx) as r:
                return r.read()
        except Exception:
            if k == tries - 1: raise
            time.sleep(5 * (k + 1))

def rd(p): return open('data/' + p, encoding='utf-8').read()
def wr(p, s): open('data/' + p, 'w', encoding='utf-8').write(s)
def ym(d): return d.strftime('%Y%m')

def tokens(p, sep=':'):
    out = {}
    for t in rd(p).split():
        out[t.split(sep)[0]] = t
    return out

# ---------- BLS (EUA): inflação (CPI) e frete marítimo (PPI) ----------
def bls_serie(code, have):
    """Atualiza {aaaamm: valor} direto da BLS. A API v1 só respeita os anos no POST (no GET devolve ~3 anos)
    e aceita 10 anos por pedido, 25 pedidos por dia por IP: o histórico só é pedido quando falta."""
    out = dict(have)
    for y0 in (range(1999, TODAY.year + 1, 10) if len(have) < 240 else [TODAY.year - 5]):
        body = json.dumps({'seriesid': [code], 'startyear': str(y0), 'endyear': str(min(y0 + 9, TODAY.year))}).encode()
        js = json.loads(get('https://api.bls.gov/publicAPI/v1/timeseries/data/', data=body, headers={'Content-Type': 'application/json'}, timeout=60))
        if js.get('status') != 'REQUEST_SUCCEEDED': raise RuntimeError(f"BLS: {js.get('message')}")
        for r in js['Results']['series'][0]['data']:
            if r['period'][0] == 'M' and r['period'] != 'M13' and r['value'] not in ('-', ''):
                out[r['year'] + r['period'][1:]] = float(r['value'])
    return {k: out[k] for k in sorted(out)}

def fetch_cpi():
    have = json.loads(rd('cpi_m.json')) if os.path.exists('data/cpi_m.json') else {}
    try: cpi = bls_serie('CUSR0000SA0', have)
    except Exception as ex:
        # a cota da BLS é por IP e o IP do GitHub é compartilhado: um dia sem resposta não é problema se o dado está em dia
        if not have or (TODAY - dt.date(int(max(have)[:4]), int(max(have)[4:]), 1)).days > 80: raise
        LOG.append(f'CPI: mantido até {max(have)} ({ex})'); return
    wr('cpi_m.json', json.dumps(cpi, separators=(',', ':')))
    out = []
    for y in range(1999, TODAY.year + 1):  # média do ano-safra, outubro a setembro
        v = [cpi.get(f'{y if m >= 10 else y+1}{m:02d}') for m in (10, 11, 12, 1, 2, 3, 4, 5, 6, 7, 8, 9)]
        v = [x for x in v if x]
        if v: out.append(f'{y}:{sum(v)/len(v):.2f}')
    wr('cpi.txt', ' '.join(out))

# ---------- Preço mundial (OIC) e dólar médio do mês (Banco Central) -> imf.txt ----------
def fetch_mensal():
    """imf.txt = aaaamm:outros suaves:robusta:R$ por US$. Preços: OIC (ico.json) desde ago/2016; antes, FMI (histórico fixo).
    Dólar: média mensal da PTAX venda (SGS 3698). Roda depois de fetch_ico."""
    js = json.loads(get('https://api.bcb.gov.br/dados/serie/bcdata.sgs.3698/dados?formato=json&dataInicial=01/01/2000', timeout=60))
    fx = {r['data'][6:10] + r['data'][3:5]: float(r['valor']) for r in js}
    if len(fx) < 300: raise ValueError(f'dólar do Banco Central veio curto: {len(fx)} meses')
    P = {k: t.split(':')[1:3] for k, t in tokens('imf.txt').items()}
    for r in json.loads(rd('ico.json')):
        if r[3] and r[5]: P[r[0]] = [f'{r[3]:g}', f'{r[5]:g}']
    wr('imf.txt', ' '.join(f'{k}:{P[k][0]}:{P[k][1]}:{round(fx[k], 4):g}' for k in sorted(P) if k in fx))

# ---------- Yahoo: NY contrato C (KC=F), média mensal ----------
def em_pregao():
    """data do pregão de NY que ainda não fechou (a bolsa do café fecha às 13h30 de NY); vazio se o de hoje já fechou.
    A rodada das 4h30 pega o pregão no começo: esse preço não é fechamento e não pode ser gravado como tal."""
    from zoneinfo import ZoneInfo
    ny = dt.datetime.now(ZoneInfo('America/New_York'))
    return ny.strftime('%Y-%m-%d') if ny.hour < 14 else ''

def fetch_kc():
    ts, cl = [], []
    try: have = json.loads(rd('kc_d.json'))
    except Exception: have = {}
    y0 = 2000 if len(have) < 3000 else dt.date.today().year - 2
    for y in range(y0, dt.date.today().year + 1, 3):
        p1 = int(dt.datetime(y, 1, 1).timestamp()); p2 = int(dt.datetime(min(y + 3, dt.date.today().year + 1), 1, 1).timestamp())
        j = json.loads(get(f'https://query1.finance.yahoo.com/v8/finance/chart/KC=F?period1={p1}&period2={p2}&interval=1d'))
        r = j['chart']['result'][0]; ts += r.get('timestamp') or []; cl += (r['indicators']['quote'][0].get('close') or [])
    m = {}; ab = em_pregao()
    cl = [None if dt.datetime.utcfromtimestamp(t).strftime('%Y-%m-%d') == ab else c for t, c in zip(ts, cl)]
    for t, c in zip(ts, cl):
        if c is None: continue
        m.setdefault(dt.datetime.utcfromtimestamp(t).strftime('%Y%m'), []).append(c)
    old = tokens('kc.txt')
    cut = (dt.date.today() - dt.timedelta(days=730)).strftime('%Y%m')
    for k, v in m.items():
        if k >= cut: old[k] = f'{k}:{round(sum(v)/len(v),1)}'
    wr('kc.txt', ' '.join(old[k] for k in sorted(old)))
    dd = {dt.datetime.utcfromtimestamp(t).strftime('%Y-%m-%d'): round(c, 2) for t, c in zip(ts, cl) if c is not None}
    old = have if y0 != 2000 else {}
    old.update(dd); old.pop(ab, None)
    wr('kc_d.json', json.dumps({k: old[k] for k in sorted(old)}, separators=(',', ':')))

# ---------- relatório novo de safra: entra sozinho nas revisões (gráfico) e nas estimativas (textos e alertas) ----------
def dia_util_ant():
    """dia em que o relatório saiu: a rodada das 4h30 encontra o que foi publicado no dia útil anterior"""
    a = dt.datetime.utcnow() - dt.timedelta(hours=3); d = a.date()
    if a.hour >= 12 and d.weekday() < 5: return d
    d -= dt.timedelta(days=1)
    while d.weekday() > 4: d -= dt.timedelta(days=1)
    return d
def registra_safra(h, nome, c, dia, prod, ara, url):
    R = json.loads(rd('revisoes.json')); K = json.loads(rd('casas.json')); sf = f'{c}/{(c + 1) % 100:02d}'
    if not any(r['h'] == h and r['c'] == c and r['d'] == dia for r in R):
        R.append({'h': h, 'c': c, 'd': dia, 'v': round(ara, 2)}); wr('revisoes.json', json.dumps(R, ensure_ascii=False))
    if not any(r[0] == dia and r[1] == nome and r[2] == sf for r in K['safra']):
        K['safra'].append([dia, nome, sf, round(prod, 1), round(ara, 1), url]); K['safra'].sort(key=lambda r: r[0])
        wr('casas.json', json.dumps(K, ensure_ascii=False))
    LOG.append(f'{nome}: relatório novo registrado, safra {sf}: {prod:.1f} mi sc, arábica {ara:.1f} ({dia})')
def ultima_rev(h, c):
    return max((r for r in json.loads(rd('revisoes.json')) if r['h'] == h and r['c'] == c), key=lambda r: r['d'], default=None)

# ---------- USDA PSD café ----------
def fetch_usda():
    z = zipfile.ZipFile(io.BytesIO(get('https://apps.fas.usda.gov/psdonline/downloads/psd_coffee_csv.zip', timeout=180)))
    rows = list(csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), encoding='utf-8-sig')))
    A = {'Production': 'prod', 'Arabica Production': 'ara', 'Robusta Production': 'rob', 'Beginning Stocks': 'bs',
         'Imports': 'imp', 'Domestic Consumption': 'cons', 'Exports': 'exp', 'Ending Stocks': 'es'}
    yrs = sorted({int(r['Market_Year']) for r in rows}); y0 = 2000; y1 = max(yrs)
    by = {}
    for r in rows:
        a = A.get(r['Attribute_Description'].strip())
        if not a: continue
        y = int(r['Market_Year'])
        if y < y0: continue
        by.setdefault(r['Country_Name'].strip(), {}).setdefault(a, {})[y] = float(r['Value']) / 1000
    def arr(c, a): return [round(by.get(c, {}).get(a, {}).get(y), 2) if by.get(c, {}).get(a, {}).get(y) is not None else None for y in range(y0, y1 + 1)]
    def world(a): return [round(sum(v.get(a, {}).get(y, 0) for v in by.values()), 2) for y in range(y0, y1 + 1)]
    U = json.loads(rd('usda.json'))
    U['y0'] = y0
    U['World'] = {k: world(k) for k in ('prod', 'ara', 'rob', 'cons', 'es', 'exp')}
    U['Brazil'] = {k: arr('Brazil', k) for k in ('prod', 'ara', 'rob', 'bs', 'imp', 'cons', 'exp', 'es')}
    for c in ('Vietnam', 'Colombia', 'Indonesia', 'Ethiopia', 'Honduras', 'India', 'Uganda', 'Peru', 'Mexico', 'Guatemala'):
        U[c] = {'prod': arr(c, 'prod')}
    for c in ('European Union', 'United States'):
        U[c] = {'cons': arr(c, 'cons')}
    wr('usda.json', json.dumps(U))
    # o arquivo diz o mês do relatório de cada safra: mês mais novo que o último registrado = relatório novo
    rel = {int(r['Market_Year']): f"{r['Calendar_Year']}-{int(r['Month']):02d}" for r in rows if r['Country_Name'].strip() == 'Brazil' and r['Attribute_Description'].strip() == 'Arabica Production'}
    for c in sorted(rel)[-3:]:
        u = ultima_rev('U', c); p, a = by['Brazil']['prod'].get(c), by['Brazil']['ara'].get(c)
        novo = u is None or rel[c] > u['d'][:7]
        if p and a and novo and (c == max(rel) or u is None or abs(a - u['v']) > 0.05):
            d = dia_util_ant()
            if d.strftime('%Y-%m') != rel[c]: d = (dt.date(int(rel[c][:4]), int(rel[c][5:]), 28) + dt.timedelta(days=4)).replace(day=1) - dt.timedelta(days=1)
            registra_safra('U', 'USDA', c, d.isoformat(), p, a, f'https://apps.fas.usda.gov/psdonline/circulars/{rel[c][:4]}/{rel[c][5:]}/coffee.pdf')

# ---------- CFTC: posição dos fundos no café C ----------
def fetch_cftc():
    old = tokens('cot.txt', ',')
    wk = {}; B = 'https://www.cftc.gov/files/dea/history/fut_disagg_txt_'
    # o mês é o último relatório do mês (não a média); na 1ª vez refaz tudo desde 2006
    fim = json.loads(rd('cot_fim.json')) if os.path.exists('data/cot_fim.json') else {}
    fontes = [f'{y}.zip' for y in range((TODAY.year - 1) if fim else 2017, TODAY.year + 1)]
    if not fim: fontes = ['hist_2006_2016.zip'] + fontes
    for a in fontes:
        try: z = zipfile.ZipFile(io.BytesIO(get(B + a, timeout=180)))
        except Exception as ex:
            if a == f'{TODAY.year}.zip' and TODAY.month == 1: LOG.append(f'cftc: arquivo de {TODAY.year} ainda não saiu'); continue
            raise
        rows = [r for r in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), encoding='latin-1'))
                if r.get('CFTC_Contract_Market_Code', '').strip() == '083731']
        m = {}
        for r in rows:
            d = r['Report_Date_as_YYYY-MM-DD'][:10]
            if len(d) != 10 or d[4] != '-': raise RuntimeError(f'data da CFTC em formato novo: {d}')
            m.setdefault(d[:4] + d[5:7], []).append(r)
        for k, rs in m.items():
            u = max(rs, key=lambda r: r['Report_Date_as_YYYY-MM-DD'][:10]); fim[k] = u['Report_Date_as_YYYY-MM-DD'][:10]
            f = lambda c: float(u[c]) / 1000
            oi, ml, ms = f('Open_Interest_All'), f('M_Money_Positions_Long_All'), f('M_Money_Positions_Short_All')
            pn = f('Prod_Merc_Positions_Long_All') - f('Prod_Merc_Positions_Short_All')
            old[k] = f'{k},{round(oi,1)},{round(ml,1)},{round(ms,1)},{round(pn,1)}'
        # semanal (posição de terça, publicada na sexta): [data, comprados MM, vendidos MM, contratos em aberto], em mil lotes
        for r in rows:
            d = r['Report_Date_as_YYYY-MM-DD'][:10]
            wk[d] = [d, round(float(r['M_Money_Positions_Long_All']) / 1000, 2), round(float(r['M_Money_Positions_Short_All']) / 1000, 2), round(float(r['Open_Interest_All']) / 1000, 1)]
    wr('cot.txt', ' '.join(old[k] for k in sorted(old)))
    wr('cot_fim.json', json.dumps({k: fim[k] for k in sorted(fim)}))
    wr('cot_w.json', json.dumps([wk[d] for d in sorted(wk)][-110:]))

# ---------- Comex Stat: exportações de café ----------
def fetch_comex():
    def q(ncms, y):
        body = {'flow': 'export', 'monthDetail': True, 'period': {'from': f'{y}-01', 'to': f'{y}-12'},
                'filters': [{'filter': 'ncm', 'values': ncms}], 'details': ['ncm'], 'metrics': ['metricFOB', 'metricKG']}
        j = json.loads(get('https://api-comexstat.mdic.gov.br/general', json.dumps(body).encode(), {'Content-Type': 'application/json'}))
        lst = j.get('data', {}).get('list', j.get('data', []))
        out = {}
        for r in lst:
            k = f"{r['year']}{int(r['monthNumber']):02d}"
            a = out.setdefault(k, [0, 0]); a[0] += float(r['metricKG']); a[1] += float(r['metricFOB'])
        return out
    old = tokens('comex.txt')
    for y in (TODAY.year - 1, TODAY.year):
        v, s, t = q(['09011110', '09011190'], y), q(['21011110', '21011190'], y), q(['09012100', '09012200'], y)
        for k in v:
            kg, fob = v[k]; sc = kg / 60
            old[k] = f'{k}:{round(sc/1000)}:{round(fob/sc) if sc else 0}:{round(s.get(k,[0])[0]/60/1000)}:{round(t.get(k,[0])[0]/60/1000)}'
    wr('comex.txt', ' '.join(old[k] for k in sorted(old)))

# ---------- Banco Mundial: ureia e cloreto de potássio ----------
def fetch_fert():
    import openpyxl
    page = get('https://www.worldbank.org/en/research/commodity-markets').decode('utf-8', 'ignore')
    import re
    m = re.search(r'https://thedocs\.worldbank\.org/[^"\']+CMO-Historical-Data-Monthly\.xlsx', page)
    url = m.group(0) if m else 'https://thedocs.worldbank.org/en/doc/74e8be41ceb20fa0da750cda2f6b9e4e-0050012026/related/CMO-Historical-Data-Monthly.xlsx'
    wb = openpyxl.load_workbook(io.BytesIO(get(url, timeout=180)), read_only=True, data_only=True)
    ws = wb['Monthly Prices']; rows = list(ws.iter_rows(values_only=True))
    hi = next(i for i, r in enumerate(rows) if any(isinstance(c, str) and c.strip().startswith('Urea') for c in r))
    H = rows[hi]; cu = next(i for i, c in enumerate(H) if isinstance(c, str) and c.strip().startswith('Urea'))
    ck = next(i for i, c in enumerate(H) if isinstance(c, str) and 'Potassium' in c)
    old = tokens('fert.txt')
    for r in rows[hi + 1:]:
        k = str(r[0] or '')
        if len(k) == 7 and k[4] == 'M' and k >= '2000M01' and isinstance(r[cu], (int, float)):
            kk = k.replace('M', ''); old[kk] = f'{kk}:{r[cu]:.1f}:{r[ck]:.1f}'
    wr('fert.txt', ' '.join(old[k] for k in sorted(old)))
    # histórico longo mensal (desde 1960): adubos, gás e petróleo, em US$ da época
    def col(*names):
        for i, c in enumerate(H):
            t = str(c or '').strip().lower()
            if any(t.startswith(n.lower()) for n in names): return i
        return None
    cols = {'ureia': col('Urea'), 'dap': col('DAP'), 'tsp': col('TSP'), 'kcl': col('Potassium chloride'),
            'rocha': col('Phosphate rock'), 'gas_eu': col('Natural gas, Europe'), 'brent': col('Crude oil, Brent')}
    cols = {k: v for k, v in cols.items() if v is not None}
    L = {'fonte': url, 'm': [], **{k: [] for k in cols}}
    for r in rows[hi + 1:]:
        k = str(r[0] or '')
        if len(k) == 7 and k[4] == 'M':
            L['m'].append(k.replace('M', ''))
            for c, i in cols.items():
                v = r[i]; L[c].append(round(v, 2) if isinstance(v, (int, float)) else None)
    if len(L['m']) < 500: raise RuntimeError('histórico longo curto demais')
    wr('fert_long.json', json.dumps(L, separators=(',', ':')))
    LOG.append(f'Banco Mundial longo: {L["m"][0]}–{L["m"][-1]}, colunas {list(cols)}')

# ---------- ICE: estoque certificado de arábica (último pregão disponível) ----------
ICE_ORIG = {'BRAZIL': 'Brasil', 'COLOMBIA': 'Colômbia', 'HONDURAS': 'Honduras', 'PERU': 'Peru', 'MEXICO': 'México', 'GUATEMALA': 'Guatemala', 'NICARAGUA': 'Nicarágua', 'EL SALVADOR': 'El Salvador', 'COSTA RICA': 'Costa Rica', 'UGANDA': 'Uganda', 'TANZANIA': 'Tanzânia', 'RWANDA': 'Ruanda', 'KENYA': 'Quênia', 'BURUNDI': 'Burundi', 'ETHIOPIA': 'Etiópia', 'VENEZUELA': 'Venezuela', 'ECUADOR': 'Equador', 'PANAMA': 'Panamá', 'INDIA': 'Índia', 'PAPUA NEW GUINEA': 'Papua-Nova Guiné', 'DOMINICAN REPUBLIC': 'Rep. Dominicana'}
def ice_get(d):
    b = get(f'https://www.ice.com/publicdocs/futures_us_reports/coffee/coffee_cert_stock_{d:%Y%m%d}.xls', tries=1)
    return b if b[:4] == b'\xd0\xcf\x11\xe0' else None
def ice_sections(b):
    """Lê as seções do relatório diário da ICE: c = certificado, a = aprovado na classificação do dia,
    r = reprovado, p = aguardando classificação. Cada uma: {origem em inglês: sacas, '_t': total}.
    Até ~2023 a ICE só dava aprovado/reprovado por porto (sem origem): aí fica só o total."""
    import xlrd
    sh = xlrd.open_workbook(file_contents=b, ignore_workbook_corruption=True).sheet_by_index(0)
    out = {}; cur = 'c'
    def add(sec, k, v): d = out.setdefault(sec, {}); d[k] = d.get(k, 0) + v
    for r in range(sh.nrows):
        row = [sh.cell_value(r, c) for c in range(sh.ncols)]
        txt = [x.strip() for x in row if isinstance(x, str) and x.strip()]
        nums = [x for x in row if isinstance(x, (int, float))]
        u = ' '.join(txt).upper()
        if txt and not nums and len(u) < 60:  # título de seção (ignora avisos longos no topo)
            if 'TOTAL BAGS CERTIFIED' in u: cur = 'c'
            elif any(w in u for w in ('TRANSITION', 'FLAGGED', 'REBAG', 'EXCHANGE NOTICE')): cur = None
            elif 'PASSED GRADING' in u: cur = 'a'
            elif 'FAILED GRADING' in u: cur = 'r'
            elif 'GRADING SUMMARY' in u: cur = 'g'
            elif 'PENDING GRADING' in u: cur = 'p'
            continue
        if not nums: continue
        if not (cur and txt): continue
        nm, v = txt[0], int(nums[-1])
        if cur == 'g':
            if nm.upper() == 'PASSED': add('a', '_t', v)
            elif nm.upper() == 'FAILED': add('r', '_t', v)
            continue
        if nm.upper().startswith(('TOTAL', 'GRAND TOTAL')) or nm.upper().endswith(' TOTAL'):
            out.setdefault(cur, {})['_t'] = v; continue
        if cur == 'p' and len(nm) <= 6 and nm.isupper(): continue  # layout antigo: pendente por porto
        out.setdefault(cur, {})[nm] = v
    return out
def ice_grad_row(sec):
    """[aprovado, reprovado, aguardando, aprovado Brasil, reprovado Brasil, aguardando Brasil]; None = relatório sem origem."""
    a, r, p = sec.get('a', {}), sec.get('r', {}), sec.get('p', {})
    det = lambda *ds: any(k != '_t' for d in ds for k in d)  # só o layout novo (desde out/2023) separa por origem
    ar = det(a, r); pp = det(p)
    return [a.get('_t', 0), r.get('_t', 0), p.get('_t', 0), a.get('Brazil', 0) if ar else None, r.get('Brazil', 0) if ar else None, p.get('Brazil', 0) if pp else None]
def ice_parse(b):
    sec = ice_sections(b); c = sec.get('c', {})
    tot = [c['_t']] if c.get('_t') else None
    br = [c['Brazil']] if c.get('Brazil') else None
    pend = [sec.get('p', {}).get('_t', 0)]
    og = {ICE_ORIG[k.upper()]: v for k, v in c.items() if k.upper() in ICE_ORIG and v > 0}
    return tot, br, pend, og, sec
def fetch_ice():
    old = tokens('ice.txt')
    d = TODAY
    for _ in range(10):
        b = None
        if d.weekday() < 5:
            try: b = ice_get(d)
            except Exception: pass
        if b: break
        d -= dt.timedelta(days=1)
    else:
        raise RuntimeError('nenhum arquivo da ICE nos últimos 10 dias')
    tot, br, pend, og, sec = ice_parse(b)
    if not tot:
        LOG.append('ICE seções lidas: ' + json.dumps(sec)[:1500])
        raise RuntimeError('layout da ICE mudou: total não encontrado (seções no log)')
    # classificação do dia (aprovado / reprovado / aguardando): um registro por pregão; completa até 15 dias que faltem
    G = json.loads(rd('ice_grad.json')) if os.path.exists('data/ice_grad.json') else {}
    G[d.isoformat()] = ice_grad_row(sec)
    e, n = d - dt.timedelta(days=1), 0
    while e > d - dt.timedelta(days=22) and n < 15:
        if e.weekday() < 5 and e.isoformat() not in G:
            try:
                bb = ice_get(e); n += 1; time.sleep(2)
                if bb: G[e.isoformat()] = ice_grad_row(ice_sections(bb))
            except Exception as ex: LOG.append(f'ICE classificação {e}: {ex}')
        e -= dt.timedelta(days=1)
    wr('ice_grad.json', json.dumps({k: G[k] for k in sorted(G)}, separators=(',', ':')))
    O = json.loads(rd('ice_orig.json')) if os.path.exists('data/ice_orig.json') else {}
    if og: O[d.strftime('%Y-%m-%d')] = og
    # histórico: último pregão de cada mês desde 2019, até 30 arquivos novos por rodada (a ICE bloqueia downloads em série)
    have = {k[:7] for k in O}; novos = 0
    m = dt.date(2019, 1, 1)
    while m < TODAY.replace(day=1) and novos < 30:
        nxt = (m.replace(day=28) + dt.timedelta(days=4)).replace(day=1)
        if m.strftime('%Y-%m') not in have:
            e = nxt - dt.timedelta(days=1)
            for _ in range(6):
                if e.weekday() < 5:
                    try:
                        bb = ice_get(e); novos += 1; time.sleep(2)
                        if bb:
                            t2, b2, p2, o2, _c = ice_parse(bb)
                            if o2: O[e.strftime('%Y-%m-%d')] = o2
                            break
                    except Exception as ex:
                        LOG.append(f'ICE hist {e}: {ex}'); time.sleep(5)
                e -= dt.timedelta(days=1)
        m = nxt
    wr('ice_orig.json', json.dumps(O, ensure_ascii=False, sort_keys=True))
    k = f'{d:%Y%m}'
    old[k] = f'{k}:{int(tot[-1])}:{int(br[-1]) if br else ""}:{int(pend[-1]) if pend else ""}'
    # campo "aguardando classificação" de cada mês = último pregão do mês no registro diário
    for kk, t in list(old.items()):
        a = t.split(':'); dd = [x for x in G if x[:4] + x[5:7] == kk]
        if dd and len(a) > 3: a[3] = str(G[max(dd)][2]); old[kk] = ':'.join(a)
    wr('ice.txt', ' '.join(old[x] for x in sorted(old)))
    LOG.append(f'ICE {d}: total {tot[-1]}; histórico por origem: {len(O)} datas')

# ---------- Cepea: indicadores diários do arábica (23) e robusta (24) ----------
def fetch_cepea():
    import xlrd
    blocks = rd('cepea_raw.txt').split('#')[1:]
    P = {}
    for blk in blocks:
        k, body = blk.split('\n', 1); P[k.strip()] = {t.split(':')[0]: t for t in body.split()}
    for sid in ('23', '24'):
        b = get(f'https://www.cepea.org.br/br/indicador/series/cafe.aspx?id={sid}', headers={'Referer': 'https://www.cepea.org.br/br/indicador/cafe.aspx'})
        sh = xlrd.open_workbook(file_contents=b, ignore_workbook_corruption=True).sheet_by_index(0)
        m = {}
        for r in range(sh.nrows):
            d, brl, usd = (sh.cell_value(r, c) if c < sh.ncols else None for c in (0, 1, 2))
            if not isinstance(d, str) or len(d) != 10 or d[2] != '/': continue
            # xlrd devolve número (1626.18) ou texto ("1.626,18"): só o texto passa pela troca de separador
            num = lambda v: float(v) if isinstance(v, (int, float)) else float(str(v).replace('.', '').replace(',', '.'))
            try: brl, usd = num(brl), num(usd)
            except Exception: continue
            if not (10 < brl < 6000 and 1 < usd < 1500): continue  # trava contra erro de escala
            m.setdefault(d[6:] + d[3:5], []).append((brl, usd))
        if True:
            dd = {}
            for r in range(sh.nrows):
                d, brl, usd = (sh.cell_value(r, c) if c < sh.ncols else None for c in (0, 1, 2))
                if not isinstance(d, str) or len(d) != 10 or d[2] != '/': continue
                try: brl, usd = num(brl), num(usd)
                except Exception: continue
                if 10 < brl < 6000 and 1 < usd < 1500: dd[f'{d[6:]}-{d[3:5]}-{d[:2]}'] = [round(brl, 2), round(usd, 2)]
            fn = 'cepea_d.json' if sid == '23' else 'cepea_rd.json'
            try: old = json.loads(rd(fn))
            except Exception: old = {}
            old.update(dd)
            wr(fn, json.dumps({k: old[k] for k in sorted(old)}, separators=(',', ':')))
        for k, v in m.items():
            P[sid][k] = f'{k}:{round(st.mean(x[0] for x in v),1)}:{round(st.mean(x[1] for x in v),1)}'
    wr('cepea_raw.txt', ''.join(f'#{sid}\n' + ' '.join(P[sid][k] for k in sorted(P[sid])) + '\n' for sid in ('23', '24')))

# ---------- Open-Meteo: chuva nas cidades ----------
CITIES = {'Três Pontas': (-21.367, -45.512), 'Guaxupé': (-21.305, -46.712), 'Varginha': (-21.551, -45.430),
          'Patrocínio': (-18.944, -46.993), 'Manhuaçu': (-20.258, -42.034)}
def fetch_clima():
    C = json.loads(rd('clima.json'))
    q = lambda a, p: sorted(a)[int(p * (len(a) - 1))]
    def mem(D): return [k for k in D if k.startswith('precipitation_sum')]
    def weekly(D, start, nw):
        t = D['time']; i0 = t.index(start) if start in t else None; out = []
        if i0 is None: return out
        for w in range(nw):
            a = i0 + w * 7
            if a + 7 > len(t): break
            s = [sum(D[m][i] or 0 for i in range(a, a + 7)) for m in mem(D) if all(D[m][i] is not None for i in range(a, a + 7))]
            if len(s) < 3: break
            out.append([t[a], round(q(s, .5)), round(q(s, .25)), round(q(s, .75))])
        return out
    nxt = TODAY + dt.timedelta(days=(7 - TODAY.weekday()) % 7 or 7)  # próxima segunda
    for name, (la, lo) in CITIES.items():
        c = C[name]; norm = c['norm']
        def nd(day): return norm[day.month - 1] / ((dt.date(day.year + (day.month == 12), day.month % 12 + 1, 1) - dt.timedelta(days=1)).day)
        # observado: reanálise até ontem desde 1º/jan do ano anterior
        y0 = TODAY.year - 2
        j = json.loads(get(f'https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date={y0}-01-01&end_date={TODAY - dt.timedelta(days=2)}&daily=precipitation_sum&timezone=America%2FSao_Paulo'))
        f = json.loads(get(f'https://api.open-meteo.com/v1/forecast?latitude={la}&longitude={lo}&daily=precipitation_sum&past_days=30&forecast_days=16&timezone=America%2FSao_Paulo'))['daily']
        daily = dict(zip(j['daily']['time'], j['daily']['precipitation_sum']))
        for t, v in zip(f['time'], f['precipitation_sum']):
            if t < TODAY.isoformat() and v is not None: daily.setdefault(t, v)
        mon = {}
        for t, v in daily.items():
            if v is not None: mon[t[:7]] = mon.get(t[:7], 0) + v
        c['y0'] = y0  # ano em que 'recent' começa (o site usa para achar o mês)
        c['recent'] = [round(mon.get(f'{y}-{m:02d}', 0)) for y in range(y0, y0 + 3) for m in range(1, 13)]
        sy = TODAY.year if TODAY.month >= 9 else TODAY.year - 1
        d = dt.date(sy, 9, 1); cum = 0; ncum = 0; pts = []; i = 0
        while d < TODAY:
            cum += daily.get(d.isoformat()) or 0; ncum += nd(d)
            if i % 3 == 0: pts.append([d.strftime('%m-%d'), round(cum), round(ncum)])
            d += dt.timedelta(days=1); i += 1
        c['cum'] = pts
        last = TODAY - dt.timedelta(days=1)
        s7 = sum(daily.get((last - dt.timedelta(days=k)).isoformat()) or 0 for k in range(7))
        s30 = sum(daily.get((last - dt.timedelta(days=k)).isoformat()) or 0 for k in range(30))
        c['obs'] = [(last - dt.timedelta(days=29)).isoformat(), last.isoformat(), round(s7), round(s30)]
        fi = [k for k, t in enumerate(f['time']) if t >= TODAY.isoformat()]
        c['fc'] = [[f['time'][k][5:], round(f['precipitation_sum'][k] or 0, 1)] for k in fi]
        c['fn'] = [round(nd(dt.date.fromisoformat(f['time'][k])), 1) for k in fi]
        m2 = json.loads(get(f'https://api.open-meteo.com/v1/forecast?latitude={la}&longitude={lo}&daily=precipitation_sum&models=gfs_seamless,ecmwf_ifs025&forecast_days=15&timezone=America%2FSao_Paulo'))['daily']
        c['det'] = {'t0': m2['time'][0], 'gfs': [round(x or 0) for x in m2['precipitation_sum_gfs_seamless'][:14]], 'ec': [round(x or 0) for x in m2['precipitation_sum_ecmwf_ifs025'][:14]]}
        g = json.loads(get(f'https://ensemble-api.open-meteo.com/v1/ensemble?latitude={la}&longitude={lo}&daily=precipitation_sum&forecast_days=35&models=gfs05&timezone=America%2FSao_Paulo'))['daily']
        e = json.loads(get(f'https://seasonal-api.open-meteo.com/v1/seasonal?latitude={la}&longitude={lo}&daily=precipitation_sum&forecast_days=46&models=ecmwf_ec46'))['daily']
        s = json.loads(get(f'https://seasonal-api.open-meteo.com/v1/seasonal?latitude={la}&longitude={lo}&daily=precipitation_sum&forecast_days=150&models=ecmwf_seas5'))['daily']
        c['gefs'] = weekly(g, nxt.isoformat(), 5); c['ec46'] = weekly(e, nxt.isoformat(), 6); c['wk'] = c['ec46']
        months = sorted({t[:7] for t in s['time']}); out = []
        for mo in months:
            idx = [k for k, t in enumerate(s['time']) if t.startswith(mo)]
            if len(idx) < 28: continue
            sums = [sum(s[m][k] or 0 for k in idx) for m in mem(s)]
            out.append([mo, round(q(sums, .5)), round(q(sums, .25)), round(q(sums, .75))])
        c['seas5'] = out[:4]
        time.sleep(1)
    wr('clima.json', json.dumps(C, ensure_ascii=False))

# ---------- ENSO (ONI, NOAA/CPC) ----------
def fetch_oni():
    txt = get('https://www.cpc.ncep.noaa.gov/data/indices/oni.ascii.txt').decode()
    out = []
    for ln in txt.splitlines()[1:]:
        p = ln.split()
        if len(p) >= 4: out.append(f'{p[0]}{p[1]}:{float(p[3])}')
    wr('oni.txt', ' '.join(out))

# ---------- curva de NY e spreads (Yahoo, contratos em aberto) ----------
def fetch_curve():
    MC = {3: 'H', 5: 'K', 7: 'N', 9: 'U', 12: 'Z'}
    codes, y, m = [], TODAY.year, TODAY.month
    while len(codes) < 8:
        if m in MC: codes.append((MC[m], y))
        m += 1
        if m > 12: m, y = 1, y + 1
    curve = []; ab = em_pregao()
    for c, yy in codes:
        try:
            j = json.loads(get(f'https://query1.finance.yahoo.com/v8/finance/chart/KC{c}{str(yy)[2:]}.NYB?range=1mo&interval=1d'))
            r = j['chart']['result'][0]; pts = [(t, v) for t, v in zip(r['timestamp'], r['indicators']['quote'][0]['close']) if v is not None]
            day = lambda t: dt.datetime.utcfromtimestamp(t).strftime('%Y-%m-%d')
            pts = [x for x in pts if day(x[0]) != ab]  # só pregão fechado
            if pts:
                t0 = pts[-1][0]; ago = lambda n: next(((day(t), round(v, 2)) for t, v in reversed(pts) if t <= t0 - n * 86400), (None, None))
                w, m1 = ago(7), ago(28)
                curve.append([f'{c}{str(yy)[2:]}', day(t0), round(pts[-1][1], 2), w[1], m1[1], w[0], m1[0]])
        except Exception: pass
    if len(curve) < 3: raise RuntimeError('curva incompleta')
    S = json.loads(rd('spreads.json')); S['curve'] = curve
    for k, a, b in (('s1', 0, 1), ('s2', 1, 2)):
        if curve[a][1] != curve[b][1]: continue  # os dois vencimentos têm de ser do mesmo pregão
        d = curve[a][1].replace('-', '')
        S[k] = [r for r in S[k] if r[0] != d] + [[d, round(curve[a][2] - curve[b][2], 2)]]
    wr('spreads.json', json.dumps(S))

# ---------- insumos: futuros diários de adubo, gás, petróleo, diesel e dólar (Yahoo) ----------
INS = ['UFB=F', 'UFV=F', 'DFN=F', 'MFC=F', 'TTF=F', 'NG=F', 'BZ=F', 'HO=F', 'BRL=X']
def fetch_insumos():
    ser = {}
    for t in INS:
        j = json.loads(get(f'https://query1.finance.yahoo.com/v8/finance/chart/{t}?range=10y&interval=1d'))
        r = j['chart']['result'][0]; cl = r['indicators']['quote'][0]['close']
        ser[t] = {dt.datetime.utcfromtimestamp(ts).strftime('%y%m%d'): (None if v is None else (round(v, 3) if abs(v) < 20 else round(v, 1)))
                  for ts, v in zip(r['timestamp'], cl)}
        time.sleep(0.5)
    # junta com o que já estava guardado (o histórico só cresce)
    try:
        O = json.loads(rd('insumos.json'))
        for t in INS:
            for d, v in zip(O['d'], O.get(t, [])):
                if v is not None and ser[t].get(d) is None: ser[t][d] = v
    except Exception: pass
    days = sorted({d for s in ser.values() for d, v in s.items() if v is not None})
    out = {'d': days}
    for t in INS: out[t] = [ser[t].get(d) for d in days]
    if sum(v is not None for v in out['UFB=F']) < 20: raise RuntimeError('ureia sem dados')
    wr('insumos.json', json.dumps(out, separators=(',', ':')))

# ---------- chuva: ano análogo (curva acumulada desde 1º/set mais parecida com a atual) ----------
def fetch_analog():
    oni = {}
    for t in rd('oni.txt').split():
        k, v = t.split(':'); oni[k] = float(v)
    C = json.loads(rd('clima.json'))
    sy = TODAY.year if TODAY.month >= 9 else TODAY.year - 1
    end = TODAY - dt.timedelta(days=2)
    out = {'d0': end.isoformat(), 'oni_now': None, 'c': {}}
    for s in ('JAS', 'ASO', 'SON', 'OND', 'NDJ'):
        if f'{s}{sy}' in oni: out['oni_now'] = oni[f'{s}{sy}']
    STRONG = [y for y in range(1990, sy) if oni.get(f'OND{y}', 0) >= 1.5]
    for name, (la, lo) in CITIES.items():
        j = json.loads(get(f'https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date=1990-09-01&end_date={end}&daily=precipitation_sum&timezone=America%2FSao_Paulo'))['daily']
        P = dict(zip(j['time'], j['precipitation_sum']))
        def curve(y):
            d = dt.date(y, 9, 1); c = 0; a = []
            for i in range(365):
                c += P.get(d.isoformat()) or 0; a.append(c); d += dt.timedelta(days=1)
            return a
        T = (end - dt.date(sy, 9, 1)).days
        cur = curve(sy); seas = {y: curve(y) for y in range(1990, sy) if (dt.date(y + 1, 8, 31)).isoformat() in P}
        rows = []
        for y, a in seas.items():
            dd = [(a[i] - cur[i]) ** 2 for i in range(0, T + 1, 3)]
            rows.append([y, round((sum(dd) / len(dd)) ** .5), round(a[T]), round(a[min(211, 364)] - a[T]), round(a[364])])
        rows.sort(key=lambda r: r[1])
        for r in rows: r.append(oni.get(f'OND{r[0]}'))
        nr = [r for r in rows if 1991 <= r[0] <= 2020]
        norm = [round(sum(r[k] for r in nr) / len(nr)) for k in (2, 3, 4)]
        pos = {r[0]: i + 1 for i, r in enumerate(rows)}
        ens = [[r[0], r[1], r[2], r[3], r[4], pos[r[0]], r[5]] for r in rows if r[0] in STRONG]
        eny = min(ens, key=lambda r: r[5])[0] if ens else rows[0][0]
        cv = lambda a: [round(v) for i, v in enumerate(a) if i % 3 == 0]
        out['c'][name] = {'y24': cv(seas[sy - 2]), 'y25': cv(seas[sy - 1]), 'an': cv(seas[rows[0][0]]), 'en': cv(seas[eny]),
                          'any': rows[0][0], 'eny': eny, 'rank': rows[:5], 'ens': ens, 'norm': norm, 'cur': round(cur[T])}
        time.sleep(1)
    out['t'] = T; out['n'] = len(rows); out['strong'] = STRONG
    wr('analog.json', json.dumps(out, ensure_ascii=False, separators=(',', ':')))

# ---------- preço por cidade, direto do site da cooperativa de referência (Três Pontas = Cocatrel, em fetch_cocatrel) ----------
REGP = 'Café Arábica Tipo 6 Duro Sc 60Kg'
def _txt(h):
    import html as _h
    return re.sub(r'\s+', ' ', _h.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'(?s)<!--.*?-->|<(script|style).*?</\1>', ' ', h))))
def _br(v): return float(v.replace('.', '').replace(',', '.'))
def _iso(d): return d[6:10] + '-' + d[3:5] + '-' + d[:2]
def p_minasul(h):  # bebida dura tipo 6
    r = json.loads(json.loads(h)['AxAPIData']['response'].strip().strip("'"))
    return {r['date'].replace('/', '-'): _br(re.search(r'[\d.]+,\d\d', r['beveragehard6']).group(0))}
def p_coopercam(h):  # "Duro Limpo"; a página traz os últimos ~10 dias
    out = {}
    for b in re.split(r'COTAÇÃO:\s*(?=\d\d/\d\d/\d{4})', _txt(h))[1:]:
        m = re.search(r'Duro Limpo:\s*R\$\s*([\d.]+(?:,\d\d)?)', b)
        if m: out[_iso(b)] = _br(m.group(1))
    return out
def p_coopama(h):  # "Duro tipo 6" vem em faixa: fica o meio
    t = _txt(h); i = t.index('Preço Físico Faturado')
    d = re.findall(r'\d\d/\d\d/\d{4}', t[:i])[-1]
    m = re.search(r'Duro tipo 6 R\$ ?([\d.]+) a R\$ ?([\d.]+)', t[i:])
    return {_iso(d): (_br(m.group(1)) + _br(m.group(2))) / 2}
def p_cocapec(h):  # "Café 6 Duro"
    m = re.search(r'Café 6 Duro R\$ ?([\d.]+,\d\d).{0,60}?Atualizado em (\d\d/\d\d/\d{4})', _txt(h))
    return {_iso(m.group(2)): _br(m.group(1))}
REG_COOP = {'Varginha': ('https://apiportaldocooperado.minasul.com.br/utility/portal-find-physical-market/last', p_minasul),
            'Campos Gerais': ('https://coopercam.com.br/cotacoes/', p_coopercam),
            'Machado': ('https://www.coopama.com.br/', p_coopama),
            'Franca': ('https://www.cocapec.com.br/', p_cocapec)}
def fetch_regional():
    R = json.loads(rd('regional.json')) if os.path.exists('data/regional.json') else {}
    if R.get('fonte') != 'cooperativas': R = {'fonte': 'cooperativas'}  # descarta o que veio do Agrolink
    ruim = []
    for city, (url, f) in REG_COOP.items():
        try:
            ser = {d: v for d, v in f(get(url, tries=2).decode('utf-8', 'replace')).items() if 300 < v < 6000 and d <= TODAY.isoformat()}
            if not ser: raise ValueError('página sem preço')
            R.setdefault(city, {}).setdefault(REGP, {}).update(ser)
            LOG.append(f'regional {city}: {max(ser)} R$ {ser[max(ser)]} ({len(ser)} dia(s) na página)')
        except Exception as ex: ruim.append(city); LOG.append(f'regional {city}: {type(ex).__name__}: {ex}')
    wr('regional.json', json.dumps(R, ensure_ascii=False, sort_keys=True))
    if ruim: raise RuntimeError('sem preço de ' + ', '.join(ruim))

# ---------- Cooxupé (Guaxupé): preço médio mensal pago ao cooperado desde 1981, lido na página pública ----------
def fetch_cooxupe():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel=os.environ.get('CANAL_CHROME', 'chrome')); pg = b.new_page()
        with pg.expect_response(lambda r: 'coffee-history' in r.url and r.status == 200, timeout=60000) as ri:
            pg.goto('https://psc.cooxupe.com.br/historical-price', timeout=60000)
        J = ri.value.json(); b.close()
    M = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']; O = {}
    for r in J['preco_historico_cafe']:
        for i, m in enumerate(M):
            v, u = r.get('vl_saca_' + m) or 0, r.get('vl_saca_dolar_' + m) or 0
            if v > 0 and u > 0: O[f"{r['cd_ano']}{i + 1:02d}"] = [v, u]
    if len(O) < 400: raise ValueError(f'histórico da Cooxupé veio curto: {len(O)} meses')
    k = max(O); LOG.append(f'Cooxupé: {len(O)} meses, {min(O)} a {k}, último R$ {O[k][0]}')
    wr('cooxupe.json', json.dumps({k: O[k] for k in sorted(O)}, separators=(',', ':')))

# ---------- Comex Stat: café verde por destino (mil sacas por mês) ----------
def fetch_comex_dest():
    try: O = json.loads(rd('comex_dest.json'))
    except Exception: O = {}
    y0 = 2019 if len(O) < 24 else TODAY.year - 1
    for y in range(y0, TODAY.year + 1):
        body = {'flow': 'export', 'monthDetail': True, 'period': {'from': f'{y}-01', 'to': f'{y}-12'},
                'filters': [{'filter': 'ncm', 'values': ['09011110', '09011190']}], 'details': ['country'], 'metrics': ['metricKG']}
        j = json.loads(get('https://api-comexstat.mdic.gov.br/general', json.dumps(body).encode(), {'Content-Type': 'application/json'}))
        lst = j.get('data', {}).get('list', j.get('data', []))
        for r in lst:
            k = f"{r['year']}{int(r['monthNumber']):02d}"; c = r.get('country') or r.get('noPaispt') or '?'
            O.setdefault(k, {})[c] = round(float(r['metricKG']) / 60 / 1000, 1)
        time.sleep(2)
    if not O: raise RuntimeError('Comex sem dados por país')
    wr('comex_dest.json', json.dumps({k: O[k] for k in sorted(O)}, ensure_ascii=False))

# ---------- ANP: preço médio de revenda do diesel S10 e da gasolina no Brasil (semanal) ----------
def fetch_anp():
    import openpyxl
    urls = ['https://www.gov.br/anp/pt-br/assuntos/precos-e-defesa-da-concorrencia/precos/precos-revenda-e-de-distribuicao-combustiveis/shlp/semanal/semanal-brasil-desde-2013.xlsx']
    b = None
    for u in urls:
        try:
            b = get(u, timeout=120)
            if b[:2] == b'PK': break
        except Exception as ex: LOG.append(f'ANP {u}: {ex}')
        b = None
    if not b: raise RuntimeError('planilha da ANP não baixou')
    ws = openpyxl.load_workbook(io.BytesIO(b), read_only=True, data_only=True).worksheets[0]
    rows = list(ws.iter_rows(values_only=True)); hi = None
    for i, r in enumerate(rows[:30]):
        if r and any(isinstance(x, str) and x.strip().upper() == 'PRODUTO' for x in r): hi = i; break
    if hi is None: raise RuntimeError('layout da ANP mudou')
    H = [str(x or '').upper() for x in rows[hi]]
    LOG.append('ANP cabeçalho: ' + ' | '.join(H)); LOG.append('ANP linha 1: ' + ' | '.join(str(x) for x in rows[hi + 1]))
    if not any('DATA FINAL' in h for h in H) or not any('REVENDA' in h for h in H): raise RuntimeError('ANP cabeçalho inesperado: ' + ' | '.join(H)[:400])
    cD = next(i for i, h in enumerate(H) if 'DATA FINAL' in h); cP = H.index('PRODUTO')
    cV = next(i for i, h in enumerate(H) if 'REVENDA' in h and ('MÉDIO' in h or 'MEDIO' in h))
    O = {}
    for r in rows[hi + 1:]:
        p = str(r[cP] or '').upper(); d = r[cD]; v = r[cV]
        if not d or v in (None, '', '-'): continue
        k = 'diesel_s10' if 'S10' in p else 'gasolina' if p.strip() == 'GASOLINA COMUM' else None
        if not k: continue
        ds = d.strftime('%Y-%m-%d') if hasattr(d, 'strftime') else str(d)[:10]
        try: O.setdefault(ds, {})[k] = round(float(v), 3)
        except Exception: pass
    if not O: raise RuntimeError('ANP sem diesel S10')
    wr('anp.json', json.dumps({k: O[k] for k in sorted(O)}))

# ---------- Open-Meteo (ERA5-Land): água no solo até 1 m nas cidades ----------
def fetch_solo():
    """Umidade volumétrica do solo (m³/m³) de 0 a 100 cm, média ponderada das camadas 0-7, 7-28 e 28-100 cm,
    às 12h de cada dia. Guarda os últimos 400 dias e, para cada dia do ano, os percentis 10/50/90 de 1991-2020."""
    O = {}
    for name, (la, lo) in CITIES.items():
        D = {}
        prev = json.load(open('data/solo.json')).get(name) if os.path.exists('data/solo.json') else None
        chunks = ((1991, 2005), (2006, 2020), (2021, TODAY.year))
        if prev and prev.get('clim'):
            chunks = ((TODAY.year - 1, TODAY.year),)  # normal 1991-2020 já guardado: só o recente
        for y0, y1 in chunks:
            end = min(dt.date(y1, 12, 31), TODAY - dt.timedelta(days=6))
            j = json.loads(get(f'https://archive-api.open-meteo.com/v1/archive?latitude={la}&longitude={lo}&start_date={y0}-01-01&end_date={end}'
                               f'&hourly=soil_moisture_0_to_7cm,soil_moisture_7_to_28cm,soil_moisture_28_to_100cm&models=era5_land&timezone=America%2FSao_Paulo', timeout=180))['hourly']
            for t, a, b, c in zip(j['time'], j['soil_moisture_0_to_7cm'], j['soil_moisture_7_to_28cm'], j['soil_moisture_28_to_100cm']):
                if t.endswith('T12:00') and None not in (a, b, c):
                    D[t[:10]] = round((7 * a + 21 * b + 72 * c) / 100, 4)
            time.sleep(15)
        if not D: raise RuntimeError('sem umidade do solo para ' + name)
        clim = {int(k): v for k, v in prev['clim'].items()} if prev and prev.get('clim') else {}
        byd = {}
        for d, v in D.items():
            if '1991' <= d[:4] <= '2020': byd.setdefault(dt.date.fromisoformat(d).timetuple().tm_yday, []).append(v)
        for doy in range(1, 367):
            if not byd: break
            vals = [v for k in range(doy - 7, doy + 8) for v in byd.get((k - 1) % 366 + 1, [])]
            if vals:
                vals.sort(); n = len(vals)
                clim[doy] = [vals[int(n * .1)], vals[n // 2], vals[min(n - 1, int(n * .9))]]
        if prev: D = {**prev.get('d', {}), **D}
        rec = sorted(D)[-400:]
        O[name] = {'d': {d: D[d] for d in rec}, 'clim': clim}
        LOG.append(f'solo {name}: {len(D)} dias, último {rec[-1]}')
    wr('solo.json', json.dumps(O, ensure_ascii=False))

# ---------- Frete marítimo: PPI de frete marítimo de longo curso (BLS) e índice de contêiner da Drewry (WCI) ----------
def fetch_frete():
    O = json.load(open('data/frete.json')) if os.path.exists('data/frete.json') else {'ppi': {}, 'wci': {}}
    try: O['ppi'] = {k: round(v, 1) for k, v in bls_serie('PCU483111483111', O['ppi']).items() if k >= '200001'}
    except Exception as ex: LOG.append(f'frete PPI: {ex}')
    try:
        h = get('https://www.drewry.co.uk/supply-chain-advisors/supply-chain-expertise/world-container-index-assessed-by-drewry', timeout=60).decode('utf-8', 'ignore')
        t = re.sub(r'<[^>]+>', ' ', h); t = re.sub(r'\s+', ' ', t)
        m = re.search(r'composite[^$]{0,200}?\$\s?([\d,]+(?:\.\d+)?)\s*per 40', t, re.I) or re.search(r'\$\s?([\d,]+)\s*per 40ft container', t, re.I)
        dm = re.search(r'World Container Index\s*-\s*(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)', t)
        LOG.append('Drewry trecho: ' + (t[t.lower().find('composite') - 150: t.lower().find('composite') + 350] if 'composite' in t.lower() else t[:300]))
        if m:
            d = TODAY.isoformat()
            if dm:
                mn = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].index(dm.group(2)) + 1
                yy = TODAY.year - (1 if mn > TODAY.month else 0)
                d = f'{yy}-{mn:02d}-{int(dm.group(1)):02d}'
            O['wci'][d] = float(m.group(1).replace(',', ''))
    except Exception as ex: LOG.append(f'frete Drewry: {ex}')
    if not O['ppi'] and not O['wci']: raise RuntimeError('sem dado de frete')
    wr('frete.json', json.dumps(O))

NDVI_PTS = {'tp': ['Três Pontas (Sul de Minas)', -21.367, -45.512], 'pat': ['Patrocínio (Cerrado)', -18.944, -46.993],
            'man': ['Manhuaçu (Matas)', -20.258, -42.034]}

def ndvi_med(js):
    o = json.loads(js); out = []
    for x in o['subset']:
        v = sorted(a for a in x['data'] if a > 0)
        if v: out.append([x['calendar_date'], round(v[len(v) // 2] * float(o['scale']), 4)])
    return out

def fetch_ndvi():
    """NDVI MODIS (MOD13Q1, 250 m, 16 dias) via ORNL DAAC: mediana de 4x4 km em volta de cada cidade."""
    path = 'data/ndvi.json'
    O = json.load(open(path)) if os.path.exists(path) else {'pts': NDVI_PTS}
    base = 'https://modis.ornl.gov/rst/api/v1/MOD13Q1/'
    for k, (_, la, lo) in NDVI_PTS.items():
        have = {r[0] for r in O.get(k, [])}
        ds = [d for d in json.loads(get(f'{base}dates?latitude={la}&longitude={lo}'))['dates'] if d['calendar_date'] not in have]
        ds = [d['modis_date'] for d in ds]
        for i in range(0, len(ds), 10):
            ch = ds[i:i + 10]
            js = get(f'{base}subset?latitude={la}&longitude={lo}&band=250m_16_days_NDVI&startDate={ch[0]}&endDate={ch[-1]}&kmAboveBelow=2&kmLeftRight=2', headers={'Accept': 'application/json'}, timeout=180)
            O.setdefault(k, []).extend(ndvi_med(js))
        O[k] = sorted({r[0]: r for r in O.get(k, [])}.values())
    O['pts'] = NDVI_PTS
    wr('ndvi.json', json.dumps(O, ensure_ascii=False, separators=(',', ':')))

# ---------- IPCA (IBGE, pela série 433 do Banco Central), índice mensal ----------
def fetch_ipca():
    ini = '01/01/1999'
    js = json.loads(get(f'https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados?formato=json&dataInicial={ini}', timeout=60))
    idx, out = 100.0, {}
    for r in js:
        d = r['data']; k = d[6:10] + d[3:5]
        idx *= 1 + float(r['valor']) / 100; out[k] = round(idx, 4)
    if len(out) > 300: wr('ipca.json', json.dumps(out, separators=(',', ':')))

# ---------- Cocatrel (Três Pontas): preço por classificação COC, API pública da página Mercado de Café ----------
def fetch_cocatrel():
    # Cocatrel (Três Pontas): preço por classe COC, sem ICMS, catação 10%. API pública do portal.
    from concurrent.futures import ThreadPoolExecutor
    C = json.loads(rd('cocatrel.json')) if os.path.exists('data/cocatrel.json') else {}
    base = 'https://portal.cocatrel.com.br/api/v1/'
    iso = lambda d: d[6:10] + '-' + d[3:5] + '-' + d[0:2]
    H = {'Accept': 'application/json'}
    L = json.loads(get(base + 'loadpagina/cafe/mercado', headers=H))
    def put(dd, lst):
        C[dd] = {c['Classificacao']: c['ValorCotacao'] for c in lst or [] if (c.get('ValorCotacao') or 0) >= 100}
    novo = L['DataCotacao'][:10]
    if '/' in novo: novo = iso(novo)
    # anota a hora (Brasília) em que cada preço novo apareceu pela primeira vez (o dia pode vir na página ou só na lista de datas)
    agora = dt.datetime.utcnow() - dt.timedelta(hours=3)
    novas = {novo} | {iso(x['DataCotacao'][:10]) if '/' in x['DataCotacao'] else x['DataCotacao'][:10] for x in L.get('DatasCotacao', [])}
    novas = [d for d in novas if d not in C and d >= (agora - dt.timedelta(days=4)).strftime('%Y-%m-%d')]
    if novas and C:
        P = json.loads(rd('cocatrel_pub.json')) if os.path.exists('data/cocatrel_pub.json') else {}
        for d in novas: P.setdefault(d, agora.strftime('%Y-%m-%d %H:%M'))
        wr('cocatrel_pub.json', json.dumps(P, sort_keys=True, indent=0))
    put(novo, L.get('CotacaoCafe'))
    miss = [x['DataCotacao'] for x in L.get('DatasCotacao', []) if iso(x['DataCotacao']) not in C]
    def one(d):
        try:
            a = json.loads(get(base + 'cafe/mercado/dia?DataCotacao=' + urllib.parse.quote(d, safe=''), headers=H, tries=2))
            return d, a.get('CotacaoCafe')
        except Exception as ex:
            LOG.append(f'cocatrel {d}: {ex}'); return d, None
    with ThreadPoolExecutor(6) as ex:
        for d, lst in ex.map(one, miss[:1600]):
            if lst is not None: put(iso(d), lst)
    if not C: raise RuntimeError('nenhuma cotação da Cocatrel')
    wr('cocatrel.json', json.dumps(C, ensure_ascii=False, sort_keys=True, separators=(',', ':')))

def fetch_aovivo():
    # NY do contrato que a Cocatrel mostra (o próximo que não vence neste mês) e dólar, com o horário do último negócio
    MC = {3: 'H', 5: 'K', 7: 'N', 9: 'U', 12: 'Z'}
    now = dt.datetime.utcnow() - dt.timedelta(hours=3)
    codes, y, m = [], now.year, now.month
    while len(codes) < 2:
        if m in MC and not (y == now.year and m == now.month) and not (m == now.month % 12 + 1 and now.day >= 20):
            codes.append(f'{MC[m]}{str(y)[2:]}')
        m += 1
        if m > 12: m, y = 1, y + 1
    A = json.loads(rd('aovivo.json')) if os.path.exists('data/aovivo.json') else {}
    H = A.get('hist', {})
    def snap(sym):
        r = json.loads(get(f'https://query1.finance.yahoo.com/v8/finance/chart/{sym}?range=1mo&interval=1d'))['chart']['result'][0]
        d = {dt.datetime.utcfromtimestamp(t).strftime('%Y-%m-%d'): round(v, 4) for t, v in zip(r['timestamp'], r['indicators']['quote'][0]['close']) if v is not None}
        return d, r['meta'].get('regularMarketPrice'), r['meta'].get('regularMarketTime')
    kc = {}
    for c in codes:
        d, p, t = snap(f'KC{c}.NYB')
        h = H.get(c, {}); h.update({k: round(v, 2) for k, v in d.items()}); H[c] = {k: h[k] for k in sorted(h)[-90:]}
        kc[c] = {'p': p, 't': t}
    d, p, t = snap('BRL=X')
    # dólar das 16h30 de Brasília (o horário que o Cepea usa): último negócio até 16h30 de hoje
    fx1630 = A.get('fx1630')
    try:
        r = json.loads(get('https://query1.finance.yahoo.com/v8/finance/chart/BRL=X?range=1d&interval=5m'))['chart']['result'][0]
        hoje = now.strftime('%Y-%m-%d'); lim = int((dt.datetime.strptime(hoje + ' 16:30', '%Y-%m-%d %H:%M') + dt.timedelta(hours=3)).replace(tzinfo=dt.timezone.utc).timestamp())
        pts = [(ts, v) for ts, v in zip(r['timestamp'], r['indicators']['quote'][0]['close']) if v is not None and ts <= lim and ts >= lim - 6 * 3600]
        if pts and now.hour * 60 + now.minute >= 16 * 60 + 30: fx1630 = {'d': hoje, 'p': round(pts[-1][1], 4), 't': pts[-1][0]}
    except Exception as ex: LOG.append(f'fx1630: {ex}')
    # série contínua do contrato de referência (o que a Cocatrel usa): cada dia guarda o contrato que era a referência naquele dia
    RS = A.get('refser', {})
    ab = em_pregao()
    for d0, v in H[codes[0]].items():
        if d0 not in RS: RS[d0] = [codes[0], v]
    for d0, (c, _) in list(RS.items()):  # troca o preço provisório pelo fechamento do mesmo contrato; pregão aberto não entra
        if d0 == ab: del RS[d0]
        elif H.get(c, {}).get(d0) is not None: RS[d0] = [c, H[c][d0]]
    # troca de contrato na série contínua (KC=F): guarda o salto, para a variação ser medida sempre no mesmo contrato
    try:
        K = json.loads(rd('kc_d.json')); RL = json.loads(rd('rolagem.json')) if os.path.exists('data/rolagem.json') else {}
        for c in codes:
            ds = [x for x in sorted(K) if x in H[c]]
            for a, b in zip(ds, ds[1:]):
                if abs(K[b] - H[c][b]) < 0.05 and abs(K[a] - H[c][a]) >= 0.5: RL[b] = {'para': c, 'salto': round(H[c][a] - K[a], 2)}
        wr('rolagem.json', json.dumps({k: RL[k] for k in sorted(RL)}))
    except Exception as ex: LOG.append(f'rolagem: {ex}')
    A = {'ref': codes[0], 'kc': kc, 'fx': {'p': p, 't': t}, 'fx1630': fx1630, 'hist': {c: H[c] for c in codes}, 'refser': {k: RS[k] for k in sorted(RS)}}
    wr('aovivo.json', json.dumps(A, separators=(',', ':')))

# ---------- NOAA/CPC: probabilidades oficiais do El Niño (2ª quinta-feira do mês) ----------
def cpc_table(url):
    h = get(url).decode('utf-8', 'replace')
    iss = re.search(r'Issued\s+([A-Za-z]+)\s+(\d{4})', h)
    t = re.search(r'<table id="probabilities-table">(.*?)</table>', h, re.S).group(1)
    rows = []
    for tr in re.findall(r'<tr>(.*?)</tr>', t, re.S):
        se = re.search(r'<abbr>\s*([A-Z]{3})', tr)
        nums = [int(x) for x in re.findall(r'<td>\s*(\d+)\s*</td>', tr)]
        if se and nums: rows.append([se.group(1)] + nums)
    if not rows: raise ValueError('tabela vazia em ' + url)
    return (iss.group(1), int(iss.group(2))) if iss else None, rows

MES_EN = {m: i + 1 for i, m in enumerate(['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'])}
MES_PT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

def fetch_enso():
    base = 'https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/'
    iss, rows = cpc_table(base + 'probabilities/')
    if any(len(r) != 4 for r in rows): raise ValueError('layout mudou (probabilidades)')
    mlab = f'{MES_PT[MES_EN[iss[0]] - 1]}/{iss[1]}' if iss else TODAY.strftime('%m/%Y')
    wr('ensoprob.json', json.dumps({'issued': mlab, 'src': f'NOAA/CPC, Official ENSO Probabilities (RONI), emitido em {mlab} (baixado automaticamente em {TODAY.isoformat()})', 'rows': rows}, ensure_ascii=False))
    iss2, rows2 = cpc_table(base + 'strengths/')
    if any(len(r) != 10 for r in rows2): raise ValueError('layout mudou (força)')
    E = json.loads(rd('ensostr.json'))
    E['s'] = rows2; E['emitido'] = f'{iss2[1]}-{MES_EN[iss2[0]]:02d}' if iss2 else TODAY.isoformat(); E['baixado'] = TODAY.isoformat()
    wr('ensostr.json', json.dumps(E, ensure_ascii=False, separators=(',', ':')))
    LOG.append(f'ENSO {mlab}: {rows[0]} ... força {rows2[0]}')

# ---------- Conab: séries históricas de café (planilhas oficiais, mudam a cada levantamento) ----------
def conab_parse(btot, barab):
    import xlrd
    def sheet(b, name):
        wb = xlrd.open_workbook(file_contents=b)
        sh = next(s for s in wb.sheets() if s.name.strip().lower().startswith(name))
        hdr = next(r for r in range(sh.nrows) if str(sh.cell_value(r, 1)).startswith('2001'))
        yrs = [int(str(v)[:4]) for v in sh.row_values(hdr)[1:] if str(v).strip()]
        rows = {}
        for r in range(hdr + 1, sh.nrows):
            k = str(sh.cell_value(r, 0)).strip()
            if k and k not in rows: rows[k] = sh.row_values(r)[1:1 + len(yrs)]
        return yrs, rows
    def line(rows, start):
        k = next(k for k in rows if k.upper().startswith(start.upper()))
        return rows[k]
    num = lambda v: float(v) if isinstance(v, (int, float)) else None
    def ser(b, sh, start, div=1, nd=1, y0=2001):
        yrs, rows = sheet(b, sh); vals = line(rows, start)
        out = [num(v) for y, v in zip(yrs, vals) if y >= y0]
        return yrs, [round(v / div, nd) if v is not None else None for v in out]
    yrs, tp = ser(btot, 'produção', 'BRASIL')
    D = {'y0': yrs[0], 'tp': tp, 'ap': ser(barab, 'produção', 'BRASIL')[1], 'amg': ser(barab, 'produção', 'MG')[1],
         'asul': ser(barab, 'produção', 'Sul e Cen')[1], 'acer': ser(barab, 'produção', 'Triângulo')[1], 'amat': ser(barab, 'produção', 'Zona da M')[1],
         'tap': ser(btot, 'área em produção', 'BRASIL', 1000)[1], 'taf': ser(btot, 'área em formação', 'BRASIL', 1000)[1], 'ay0': 2008,
         'aap': ser(barab, 'área em produção', 'BRASIL', 1000, 1, 2008)[1], 'aaf': ser(barab, 'área em formação', 'BRASIL', 1000, 1, 2008)[1],
         'ty': ser(btot, 'produtividade', 'BRASIL')[1], 'ay': ser(barab, 'produtividade', 'BRASIL', 1, 1, 2008)[1], 'ult': yrs[-1]}
    for k in ('asul', 'acer', 'amat'): D[k] = [v or None for v in D[k]]
    return D

def fetch_conab():
    cb = 'https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/safras/series-historicas/cafe/'
    bt = get(cb + 'total-arabica-e-conilon/cafetotalseriehist.xls'); ba = get(cb + 'arabica/cafearabicaseriehist.xls')
    D = conab_parse(bt, ba)
    if len(D['tp']) < 20 or not D['tp'][-1] or not D['ap'][-1]: raise ValueError('planilha da Conab veio incompleta')
    O = json.loads(rd('conab.json')) if os.path.exists('data/conab.json') else {}
    novo = any(O.get(k) != D[k] for k in D if k != 'ult')
    D['src'] = (f'Conab, séries históricas de café (CafeTotalSerieHist.xls e CafeArábicaSerieHist.xls), baixadas em {TODAY.strftime("%d/%m/%Y")}' if novo or 'src' not in O else O['src'])
    D.pop('ult')
    wr('conab.json', json.dumps({'src': D.pop('src'), **D}, ensure_ascii=False, separators=(',', ':')))
    c = D['y0'] + len(D['tp']) - 1; tp, ap = D['tp'][-1] / 1000, D['ap'][-1] / 1000; u = ultima_rev('C', c)
    if u is None or abs(ap - u['v']) > 0.06:
        registra_safra('C', 'Conab', c, dia_util_ant().isoformat(), tp, ap, cb)
    LOG.append(f'Conab: safra {D["y0"] + len(D["tp"]) - 1}, total {D["tp"][-1]} mil sc, arábica {D["ap"][-1]}' + (' (NOVO levantamento)' if novo else ' (sem mudança)'))

# ---------- OIC (ICO): preços indicativos por grupo, relatório mensal em PDF ----------
MES3 = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}

def ico_parse(b):
    from pypdf import PdfReader
    rows = {}
    for p in PdfReader(io.BytesIO(b)).pages:
        t = p.extract_text() or ''
        if 'Table 1' not in t or 'Monthly averages' not in t: continue
        t = t[t.index('Monthly averages'):]
        t = t[:t.index('% change')] if '% change' in t else t[:2500]
        for m, y, nums in re.findall(r'\b([A-Z][a-z]{2})-(\d{2})((?:\s+\d+\.\d+){5,})', t):
            v = [float(x) for x in nums.split()]
            if m in MES3: rows[f'20{y}{MES3[m]:02d}'] = v[:5]
        if rows: break
    return rows

def fetch_ico():
    O = json.loads(rd('ico.json')); have = {r[0] for r in O}
    tried = []
    for back in range(0, 4):  # relatório do mês M sai no meio do mês M+1
        y, m = TODAY.year, TODAY.month - 1 - back
        while m < 1: m += 12; y -= 1
        k = f'{y}{m:02d}'
        if k in have: break
        cy = y if m >= 10 else y - 1
        for host in ('www.ico.org', 'www.icocoffee.org'):
            u = f'https://{host}/documents/cy{cy}-{(cy + 1) % 100:02d}/cmr-{m:02d}{y % 100:02d}-e.pdf'
            try: b = get(u, tries=1, timeout=60)
            except Exception: continue
            if not b.startswith(b'%PDF'): continue
            R = ico_parse(b)
            if not R: raise ValueError('não achei a Tabela 1 no PDF ' + u)
            M = {r[0]: r for r in O}
            for kk, v in R.items(): M[kk] = [kk] + v
            O = [M[x] for x in sorted(M)]
            wr('ico.json', json.dumps(O)); LOG.append(f'OIC {k}: {R.get(k)} ({u})'); return
        tried.append(k)
    LOG.append(f'OIC: sem relatório novo (último {max(have)}; tentado {tried})')

# ---------- Notícias da região (Google Notícias, últimos 14 dias) ----------
NEWS_Q = ['café "Sul de Minas"', 'café "Três Pontas"', 'Cocatrel', 'café (Cooxupé OR Minasul OR Varginha)']
NEWS_SIM = re.compile(r'preç|safra|chuva|seca|geada|florada|colheita|export|cooperativ|cocatrel|cooxup|minasul|mercado|saca|bolsa|produtor|clima|cotaç|calor|estiagem|lavoura|cafeicult|venda|estoque|custo|adubo|fertiliz', re.I)
NEWS_NAO = re.compile(r'concurso|prêmio|premia|turismo|festival|receita de|gastronom|barista|campeonato|finalistas|leilão|cup of excellence|homenag|melhores cafés|eleit[ao]|destaque', re.I)

def fetch_news():
    from email.utils import parsedate_to_datetime
    import xml.etree.ElementTree as ET
    N = json.loads(rd('news.json')); man = [i for i in N['items'] if len(i) < 6]
    seen = {re.sub(r'\W+', '', i[2].lower()) for i in N['items']}
    auto = [i for i in N['items'] if len(i) >= 6]
    for q in NEWS_Q:
        u = 'https://news.google.com/rss/search?' + urllib.parse.urlencode({'q': q + ' when:14d', 'hl': 'pt-BR', 'gl': 'BR', 'ceid': 'BR:pt-419'})
        for it in ET.fromstring(get(u)).iter('item'):
            src = it.findtext('source') or ''
            tit = (it.findtext('title') or '').strip()
            if src and tit.endswith(' - ' + src): tit = tit[:-len(src) - 3].strip()
            if not NEWS_SIM.search(tit) or NEWS_NAO.search(tit): continue
            key = re.sub(r'\W+', '', tit.lower())
            if key in seen: continue
            seen.add(key)
            d = parsedate_to_datetime(it.findtext('pubDate')).date().isoformat()
            auto.append([d, src, tit, it.findtext('link'), '', 'auto'])
    lim = (TODAY - dt.timedelta(days=45)).isoformat()
    auto = sorted([i for i in auto if i[0] >= lim], key=lambda i: i[0], reverse=True)[:20]
    man = [i for i in man if i[0] >= (TODAY - dt.timedelta(days=120)).isoformat()]
    N = {'upd': TODAY.isoformat(), 'items': sorted(man + auto, key=lambda i: i[0], reverse=True)}
    wr('news.json', json.dumps(N, ensure_ascii=False, indent=0))
    LOG.append(f'Notícias: {len(auto)} automáticas + {len(man)} com resumo')

# ---------- Secex: exportação semanal (acumulado do mês, divulgado toda segunda) ----------
SECEX = 'https://balanca.economia.gov.br/balanca/'
SECTIGO_R36 = 'http://crt.sectigo.com/SectigoPublicServerAuthenticationCAOVR36.crt'
def secex_ctx():
    """O site da balança não manda o certificado intermediário (Sectigo OV R36). Baixa o intermediário pelo
    endereço oficial (o mesmo que o navegador usa) e valida a cadeia normalmente até a raiz confiável."""
    import ssl
    ctx = ssl.create_default_context()
    try:
        get(SECEX + 'pg_principal_bc/principais_resultados.html', tries=1, timeout=30, ctx=ctx); return ctx
    except Exception: pass
    ctx = ssl.create_default_context()
    ctx.load_verify_locations(cadata=get(SECTIGO_R36, timeout=30))
    return ctx
def num_br(x):
    return float(x.replace('.', '').replace(',', '.'))
# Exceção aprovada pelo Gabriel em 29/dez/2026: o certificado do site venceu em 03/10/2026 e o governo ainda não trocou.
# Aceita SÓ este certificado (impressão digital SHA-256; assinatura conferida até a raiz da Sectigo), só neste endereço,
# e só quando a verificação normal falha por validade. Certificado renovado passa pela verificação normal.
SECEX_HOST = 'balanca.economia.gov.br'
SECEX_VENCIDO = '706983475ef2d94fc3f5fd1f956a1a1ae71990e133f43359342316576a149804'

def secex_get_vencido(url, timeout=60):
    import ssl, http.client, hashlib
    u = urllib.parse.urlsplit(url)
    if u.scheme != 'https' or u.netloc != SECEX_HOST: raise ValueError('exceção de certificado só vale para ' + SECEX_HOST)
    ctx = ssl.create_default_context(); ctx.check_hostname = False; ctx.verify_mode = ssl.CERT_NONE
    c = http.client.HTTPSConnection(SECEX_HOST, 443, timeout=timeout, context=ctx)
    try:
        c.connect()  # confere o certificado antes de mandar qualquer pedido
        fp = hashlib.sha256(c.sock.getpeercert(binary_form=True) or b'').hexdigest()
        if fp != SECEX_VENCIDO: raise ssl.SSLError(f'certificado da Secex não é o conhecido ({fp}): recusado')
        c.request('GET', u.path, headers=UA); r = c.getresponse()
        if r.status != 200: raise RuntimeError(f'Secex respondeu HTTP {r.status}')  # não segue redirecionamento
        return r.read()
    finally: c.close()

def secex_get(url, ctx, timeout=60):
    import ssl
    try: return get(url, ctx=ctx, timeout=timeout, tries=1)
    except urllib.error.URLError as ex:
        r = getattr(ex, 'reason', None)
        if not (isinstance(r, ssl.SSLCertVerificationError) and r.verify_code == 10): raise  # 10 = vencido
    LOG.append('Secex: certificado vencido em 03/10/2026, aceito pela impressão digital')
    return secex_get_vencido(url, timeout)

def fetch_secex_sem():
    import html as H
    ctx = secex_ctx()
    pg = secex_get(SECEX + 'pg_principal_bc/principais_resultados.html', ctx).decode('utf-8', 'ignore')
    t = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', pg, flags=re.S)
    t = H.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', t)))
    m = re.search(r'(\d)º Semana de (\w+)/(\d{4}).*?Atualizado em (\d\d)/(\d\d)/(\d{4})', t)
    if not m: raise RuntimeError('não achei "Nº Semana de Mês/Ano" na página da balança')
    sem, mes_nome, ano = int(m.group(1)), m.group(2).lower(), int(m.group(3))
    MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
    mes = MESES.index(mes_nome) + 1
    pub = f'{m.group(6)}-{m.group(5)}-{m.group(4)}'
    # linha "Café não torrado" da tabela da agropecuária: valor do mês, média diária (MD), mesmo mês do ano anterior, MD, var% MD
    c = re.search(r'Café não torrado ([\d.,-]+) ([\d.,-]+) ([\d.,-]+) ([\d.,-]+) ([\d.,-]+)', t)
    if not c: raise RuntimeError('linha do café não torrado não encontrada na página da balança')
    v, md, v1, md1, var = (num_br(x) for x in c.groups())
    R = {'pub': pub, 'mes': f'{ano}-{mes:02d}', 'sem': sem, 'du': round(v / md) if md else None,
         'usd': v, 'md': md, 'usd_aa': v1, 'md_aa': md1, 'var_md': var}
    # planilha por produto: tenta pegar volume (kg) e preço; guarda a planilha bruta para conferir o layout
    try:
        import openpyxl
        b = secex_get(SECEX + 'semanal/Setores_Produtos.xlsx', ctx, timeout=120)
        open('data/secex_setores_ultimo.xlsx', 'wb').write(b)
        wb = openpyxl.load_workbook(io.BytesIO(b), read_only=True, data_only=True)
        for ws in wb.worksheets:
            rows = list(ws.iter_rows(values_only=True)); head = []
            for i, row in enumerate(rows):
                cells = [x for x in row if x is not None]
                if any(isinstance(x, str) and 'Café não torrado' in x for x in cells):
                    nums = [x for x in cells if isinstance(x, (int, float))]
                    hd = next((rows[j] for j in range(i - 1, max(-1, i - 12), -1) if sum(isinstance(x, str) for x in rows[j]) >= 3), ())
                    R.setdefault('xlsx', []).append({'aba': ws.title, 'cab': [str(x) for x in hd if x is not None], 'nums': nums})
                    LOG.append(f'Secex planilha [{ws.title}] café: {nums} | cabeçalho: {[x for x in hd if x is not None]}')
    except Exception as ex:
        LOG.append(f'Secex planilha por produto: {type(ex).__name__}: {ex}')
    S = json.loads(rd('secex_sem.json')) if os.path.exists('data/secex_sem.json') else {}
    S[f"{R['mes']}-s{sem}"] = R
    wr('secex_sem.json', json.dumps({k: S[k] for k in sorted(S)}, ensure_ascii=False, indent=0))
    LOG.append('Secex trecho: ' + t[c.start() - 60:c.end() + 40])
    LOG.append(f"Secex semanal: {mes_nome}/{ano} até a {sem}ª semana, café não torrado US$ {v} mi, MD {md} ({var:+}% x ano anterior)")

SOURCES = {'cpi': fetch_cpi, 'kc': fetch_kc, 'usda': fetch_usda, 'cftc': fetch_cftc, 'comex': fetch_comex,
           'fert': fetch_fert, 'ice': fetch_ice, 'cepea': fetch_cepea, 'clima': fetch_clima,
           'oni': fetch_oni, 'curva': fetch_curve, 'insumos': fetch_insumos, 'analogo': fetch_analog, 'regional': fetch_regional, 'cooxupe': fetch_cooxupe,
           'comex_dest': fetch_comex_dest, 'anp': fetch_anp, 'solo': fetch_solo, 'frete': fetch_frete, 'ndvi': fetch_ndvi, 'ipca': fetch_ipca, 'cocatrel': fetch_cocatrel, 'aovivo': fetch_aovivo, 'enso': fetch_enso,
           'conab': fetch_conab, 'secex_sem': fetch_secex_sem, 'ico': fetch_ico, 'mensal': fetch_mensal, 'news': fetch_news}
def diag():
    try: get(REG_COOP['Varginha'][0], tries=1)
    except urllib.error.HTTPError as e: LOG.append('DIAG minasul ' + str(dict(e.headers))[:500] + ' | ' + re.sub(r'\s+', ' ', e.read().decode('utf-8', 'replace'))[:500])
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome'); pg = b.new_page()
        pg.on('response', lambda r: LOG.append(f'DIAG {r.status} {r.url[:110]}') if 'cooxupe' in r.url or 'execute-api' in r.url else None)
        pg.on('requestfailed', lambda r: LOG.append(f'DIAG falhou {r.url[:110]} {r.failure}') if 'cooxupe' in r.url or 'execute-api' in r.url else None)
        try: pg.goto('https://psc.cooxupe.com.br/historical-price', timeout=40000); pg.wait_for_timeout(8000); LOG.append('DIAG texto ' + pg.inner_text('body')[:300].replace('\n', ' '))
        except Exception as ex: LOG.append('DIAG ' + str(ex)[:300])
        b.close()
EXTRA = {'diag': diag}

if __name__ == '__main__':
    pick = sys.argv[1:] or list(SOURCES)
    status = {}
    for n in pick:
        try:
            {**SOURCES, **EXTRA}[n](); status[n] = 'ok'
        except Exception as ex:
            status[n] = f'falhou: {type(ex).__name__}: {ex}'; traceback.print_exc()
    st_path = 'data/status.json'
    prev = json.load(open(st_path)) if os.path.exists(st_path) else {}
    for n, v in status.items():
        prev[n] = {'quando': TODAY.isoformat(), 'resultado': v, **({'ultimo_ok': TODAY.isoformat()} if v == 'ok' else {'ultimo_ok': prev.get(n, {}).get('ultimo_ok')})}
    json.dump(prev, open(st_path, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(status, ensure_ascii=False, indent=1)); print('\n'.join(LOG))
