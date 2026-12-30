"""Gera os alertas do painel em data/alertas.json.

Roda na atualização diária, depois de baixar os dados:
    python scripts/estado_casa.py   # lê o viés da casa e a trava calculados pelo site (opcional)
    python scripts/alertas.py

Dois tipos de alerta:
- evento: um fato que aconteceu num dia (NY caiu 5%, saiu revisão de safra). Fica no painel
  por um prazo fixo contado a partir do fato, e some sozinho.
- condição: uma situação que dura (fundos no extremo, troca com adubo boa). Fica enquanto valer.
  Para não piscar, entra num limite e só sai num limite mais folgado (histerese).

Cada alerta traz `msg` (texto curto, pronto para WhatsApp) e `enviar` (se merece ir para o celular).
Nada é enviado aqui: um futuro enviador lê os alertas com enviar=true e enviado=false.
"""
import os, json, datetime as dt, bisect

os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
ARQ = 'data/alertas.json'
HOJE = (dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) - dt.timedelta(hours=3)).date()
H = HOJE.isoformat()

# ---------------- limites (mudar aqui muda o painel e a tabela de regras) ----------------
R = {
    'ny_dia':      {'atencao': 4.0, 'forte': 6.0, 'dias': 2},    # % num pregão
    'ny_semana':   {'atencao': 10.0, 'dias': 3},                 # % em 5 pregões
    'cepea_dia':   {'atencao': 4.0, 'dias': 2},                  # % num dia
    'dolar_dia':   {'atencao': 2.0, 'dias': 2},                  # % num dia
    'dolar_semana': {'atencao': 4.0, 'dias': 3},                 # % em 5 dias
    'dif_semana':  {'atencao': 5.0, 'dias': 3},                  # pontos percentuais em 5 dias
    'dif_mes':     {'entra': 10, 'sai': 20},                     # percentil do mesmo mês desde 2000
    'preco_real':  {'entra': 90, 'sai': 80},                     # percentil do Cepea sem inflação desde 2000
    'fundos':      {'entra': 90, 'sai': 80},                     # percentil da aposta líquida dos fundos desde 2006
    'ice_semana':  {'atencao': 5.0, 'dias': 3},                  # % do estoque certificado em ~5 pregões
    'troca':       {'entra': 35, 'sai': 45},                     # percentil do 20-00-20 em sacas/t desde 2011 (menor = melhor)
    'chuva14':     {'entra': 50, 'sai': 70, 'meses': [11, 12, 1, 2, 3]},  # % da chuva normal prevista em 14 dias
    'safra':       {'forte': 2.0, 'dias': 10},                   # % de revisão contra a estimativa anterior da mesma casa
    'relatorio':   {'dias': 7},
    'vies':        {'dias': 7},
    'trava':       {'dias': 7},
    'curva':       {'dias': 5},
    'fonte_parada': {'dias_uteis': 3},
}


def bd_add(d, n):
    """soma n dias úteis"""
    while n > 0:
        d += dt.timedelta(1)
        if d.weekday() < 5: n -= 1
    return d


def br(d): return f'{d[8:10]}/{d[5:7]}'
def nf(v, c=1): return f'{v:,.{c}f}'.replace(',', 'X').replace('.', ',').replace('X', '.')
def sg(v, c=1): return ('+' if v >= 0 else '−') + nf(abs(v), c)
def pct(arr, v): return 100 * bisect.bisect_left(sorted(arr), v) / len(arr)
def js(p, d=None):
    try: return json.load(open('data/' + p, encoding='utf-8'))
    except Exception: return d


OLD = js('alertas.json', {}) or {}
VISTOS = OLD.get('vistos', {})
EST0 = OLD.get('estado', {})
EST = dict(EST0)
CAND = []  # alertas que valem nesta rodada


def add(id, regra, tipo, nivel, titulo, texto, link, data=H, dias=None, enviar=None, uteis=True):
    """dias: prazo do evento (dias úteis se uteis=True) a partir do fato"""
    # na primeira rodada, o que já existe conta como visto no dia do fato (não reaparece como novidade)
    first = VISTOS.setdefault(id, H if OLD else data)
    exp = None
    if tipo == 'evento':
        d0 = dt.date.fromisoformat(data)
        exp = (bd_add(d0, dias) if uteis else d0 + dt.timedelta(dias))
        # dado que entrou atrasado (até 14 dias depois do fato) ainda fica 2 dias úteis depois de visto;
        # na primeira rodada não há 'visto' anterior, então vale só o prazo normal
        if OLD and (dt.date.fromisoformat(first) - d0).days <= 14:
            exp = max(exp, bd_add(dt.date.fromisoformat(first), 2))
        exp = exp.isoformat()
        if exp < H: return
    CAND.append(dict(id=id, regra=regra, tipo=tipo, nivel=nivel, titulo=titulo, texto=texto, link=link,
                     data=data, expira=exp, enviar=(nivel == 'forte') if enviar is None else enviar,
                     msg=f'☕ {titulo}. {texto}'[:400]))


# ---------------- dados ----------------
K = js('kc_d.json', {})
C = js('cepea_d.json', {})
kd = sorted(K)
cd = sorted(d for d in C if C[d][1] > 0)


ROL = js('rolagem.json', {})  # troca de contrato em NY: a variação é medida no mesmo contrato


def move(series, ks, lag):
    if len(ks) <= lag: return None
    a, b = series[ks[-1 - lag]], series[ks[-1]]
    if series is K: a += sum(r['salto'] for x, r in ROL.items() if ks[-1 - lag] < x <= ks[-1])
    return ks[-1], (b / a - 1) * 100


# 1. NY: dia e semana
if K:
    d, v = move(K, kd, 1)
    if abs(v) >= R['ny_dia']['atencao']:
        add(f'ny-dia-{d}', 'ny_dia', 'evento', 'forte' if abs(v) >= R['ny_dia']['forte'] else 'atencao',
            f'Bolsa de NY {"subiu" if v > 0 else "caiu"} {nf(abs(v))}% no pregão de {br(d)}',
            f'Fechou a {nf(K[d])} centavos de dólar por libra-peso. Movimento desse tamanho acontece em poucos dias do ano.',
            '#hoje', d, R['ny_dia']['dias'], enviar=True)
    d, v = move(K, kd, 5)
    if abs(v) >= R['ny_semana']['atencao']:
        add(f'ny-sem-{d}', 'ny_semana', 'evento', 'atencao',
            f'Bolsa de NY {"subiu" if v > 0 else "caiu"} {nf(abs(v))}% em 5 pregões',
            f'De {nf(K[kd[-6]] + sum(r["salto"] for x, r in ROL.items() if kd[-6] < x <= d))} para {nf(K[d])} centavos de dólar por libra-peso até {br(d)}.', '#hoje', d, R['ny_semana']['dias'])

# 2. Cepea em reais e dólar (dólar = R$ ÷ US$ do próprio Cepea)
if C:
    cr = {k: C[k][0] for k in cd}
    d, v = move(cr, cd, 1)
    if abs(v) >= R['cepea_dia']['atencao']:
        add(f'cep-dia-{d}', 'cepea_dia', 'evento', 'forte',
            f'Preço do café em reais {"subiu" if v > 0 else "caiu"} {nf(abs(v))}% em {br(d)}',
            f'Indicador Cepea a {nf(cr[d], 0)} R$/saca.', '#precos', d, R['cepea_dia']['dias'])
    fx = {k: C[k][0] / C[k][1] for k in cd}
    d, v = move(fx, cd, 1)
    if abs(v) >= R['dolar_dia']['atencao']:
        add(f'fx-dia-{d}', 'dolar_dia', 'evento', 'atencao',
            f'Dólar {"subiu" if v > 0 else "caiu"} {nf(abs(v))}% em {br(d)}',
            f'A {nf(fx[d], 2)} R$/US$. Dólar {"mais alto deixa o café mais caro em reais" if v > 0 else "mais baixo deixa o café mais barato em reais"}, mesmo com a bolsa parada.',
            '#decomp', d, R['dolar_dia']['dias'])
    d, v = move(fx, cd, 5)
    if abs(v) >= R['dolar_semana']['atencao']:
        add(f'fx-sem-{d}', 'dolar_semana', 'evento', 'atencao',
            f'Dólar {"subiu" if v > 0 else "caiu"} {nf(abs(v))}% em 5 dias',
            f'De {nf(fx[cd[-6]], 2)} para {nf(fx[d], 2)} R$/US$ até {br(d)}.', '#decomp', d, R['dolar_semana']['dias'])

# 3. diferencial (Cepea em US$ contra NY convertido para saca)
DF = {d: (C[d][1] / (K[d] * 1.32276) - 1) * 100 for d in cd if d in K and d >= '2000-01-01'}
dk = sorted(DF)
if len(dk) > 30:
    d = dk[-1]; ch = DF[d] - DF[dk[-6]]
    if abs(ch) >= R['dif_semana']['atencao']:
        add(f'dif-sem-{d}', 'dif_semana', 'evento', 'atencao',
            f'Diferencial do Brasil {"melhorou" if ch > 0 else "piorou"} {nf(abs(ch))} pontos em 5 dias',
            f'O café brasileiro passou de {sg(DF[dk[-6]])}% para {sg(DF[d])}% sobre a bolsa de NY. '
            + ('O café daqui ficou mais valorizado frente à bolsa.' if ch > 0 else 'O café daqui ficou mais barato frente à bolsa: mais oferta do Brasil ou menos procura.'),
            '#diferencial', d, R['dif_semana']['dias'])
    m = d[5:7]; same = [DF[k] for k in dk if k[5:7] == m]; p = pct(same, DF[d])
    on = EST0.get('dif_mes')
    lo = p <= R['dif_mes']['entra'] or (on == 'baixo' and p <= R['dif_mes']['sai'])
    hi = p >= 100 - R['dif_mes']['entra'] or (on == 'alto' and p >= 100 - R['dif_mes']['sai'])
    EST['dif_mes'] = 'baixo' if lo else 'alto' if hi else None
    if lo or hi:
        add(f'dif-mes-{"baixo" if lo else "alto"}', 'dif_mes', 'condicao', 'atencao',
            f'Diferencial do Brasil {"muito abaixo" if lo else "muito acima"} do normal para o mês',
            f'Hoje o café brasileiro está a {sg(DF[d])}% sobre NY; em {"só " + nf(p, 0) if lo else nf(100 - p, 0)}% dos dias deste mês desde 2000 esteve {"tão baixo" if lo else "tão alto"}. '
            + ('Desconto grande costuma diminuir com o tempo.' if lo else 'Prêmio alto costuma diminuir com o tempo.'), '#diferencial')

# 4. preço em reais sem inflação contra o histórico
IP = js('ipca.json', {})
if IP and C:
    ipL = IP[max(IP)]
    real = {}
    for d in cd:
        ym = d[:4] + d[5:7]
        if d >= '2000-01-01': real[d] = C[d][0] * ipL / IP.get(ym, ipL)  # mês sem IPCA ainda: usa o último
    rk = sorted(real)
    if rk:
        p = pct(list(real.values()), real[rk[-1]]); on = EST0.get('preco_real')
        hi = p >= R['preco_real']['entra'] or (on == 'alto' and p >= R['preco_real']['sai'])
        lo = p <= 100 - R['preco_real']['entra'] or (on == 'baixo' and p <= 100 - R['preco_real']['sai'])
        EST['preco_real'] = 'alto' if hi else 'baixo' if lo else None
        if hi or lo:
            add(f'preco-real-{"alto" if hi else "baixo"}', 'preco_real', 'condicao', 'atencao',
                f'Café em reais {"entre os preços mais altos" if hi else "entre os preços mais baixos"} desde 2000',
                f'Descontada a inflação, o Cepea de hoje ({nf(C[rk[-1]][0], 0)} R$/saca) é {"maior" if hi else "menor"} que em {nf(p if hi else 100 - p, 0)}% dos dias desde 2000. '
                + ('Bom momento para pensar em vender ou travar uma parte.' if hi else 'Vender agora é vender barato: só se precisar de caixa.'), '#carobarato')

# 5. fundos no extremo (aposta líquida: comprados − vendidos, mensal desde 2006 + semanal recente)
cot = [t.split(',') for t in open('data/cot.txt').read().split()] if os.path.exists('data/cot.txt') else []
if cot:
    hist = [float(r[2]) - float(r[3]) for r in cot]
    W = js('cot_w.json', [])
    nL, dL = (W[-1][1] - W[-1][2], W[-1][0]) if W else (hist[-1], cot[-1][0])
    p = pct(hist, nL); on = EST0.get('fundos')
    hi = p >= R['fundos']['entra'] or (on == 'alto' and p >= R['fundos']['sai'])
    lo = p <= 100 - R['fundos']['entra'] or (on == 'baixo' and p <= 100 - R['fundos']['sai'])
    EST['fundos'] = 'alto' if hi else 'baixo' if lo else None
    if hi or lo:
        add(f'fundos-{"alto" if hi else "baixo"}', 'fundos', 'condicao', 'atencao',
            f'Fundos {"muito apostados na alta" if hi else "quase sem aposta na alta"}',
            f'Aposta líquida de {sg(nL)} mil contratos em {br(dL)}, {"maior" if hi else "menor"} que em {nf(p if hi else 100 - p, 0)}% dos meses desde 2006. '
            + ('Quando os fundos já compraram tudo, qualquer notícia ruim pode derrubar o preço rápido.' if hi else 'Os fundos têm espaço para voltar a comprar se aparecer notícia de alta.'), '#fundos')

# 6. estoque certificado da ICE
IO = js('ice_orig.json', {})
ik = sorted(IO)
if len(ik) > 6:
    t = {k: sum(IO[k].values()) for k in ik}
    d = ik[-1]; a = ik[-6]; v = (t[d] / t[a] - 1) * 100
    if abs(v) >= R['ice_semana']['atencao'] and (dt.date.fromisoformat(d) - dt.date.fromisoformat(a)).days <= 12:
        add(f'ice-sem-{d}', 'ice_semana', 'evento', 'atencao',
            f'Estoque de café nos armazéns da bolsa {"subiu" if v > 0 else "caiu"} {nf(abs(v), 0)}% em 5 pregões',
            f'{nf(t[d] / 1000, 0)} mil sacas em {br(d)} (eram {nf(t[a] / 1000, 0)} mil em {br(a)}). '
            + ('Mais café chegando à bolsa alivia a falta e pesa no preço.' if v > 0 else 'Estoque caindo aperta a oferta e sustenta o preço.'),
            '#estoques', d, R['ice_semana']['dias'])

# 7. troca com adubo (20-00-20 em sacas por tonelada)
try:
    imf = {t.split(':')[0]: float(t.split(':')[3]) for t in open('data/imf.txt').read().split()}
    cepm = {}
    for l in open('data/cepea_raw.txt').read().split('#')[1:]:
        k, body = l.split('\n', 1)
        if k.strip() == '23': cepm = {x.split(':')[0]: [float(z) for z in x.split(':')[1:3]] for x in body.split()}
    from preco_ref import referencia
    cepm = {k: v[0] for k, v in referencia(cepm)[0].items()}  # Cocatrel; antes dela, a variação do Cepea
    f20 = []
    for x in open('data/fert.txt').read().split():
        k, u, pp = x.split(':')
        if k >= '201101' and k in imf and cepm.get(k):
            f20.append((k, 1.7015 * (0.435 * float(u) + 0.333 * float(pp)) * imf[k] / cepm[k]))
    if f20:
        k, v = f20[-1]; p = pct([x[1] for x in f20], v); on = EST0.get('troca')
        good = p <= R['troca']['entra'] or (on == 'boa' and p <= R['troca']['sai'])
        EST['troca'] = 'boa' if good else None
        if good:
            add('troca-boa', 'troca', 'condicao', 'info', 'Adubo barato em café: troca boa',
                f'{nf(v)} sacas por tonelada de 20-00-20 ({k[4:]}/{k[:4]}), mais barato que em {nf(100 - p, 0)}% dos meses desde 2011. Veja a recomendação de trava.', '#trava')
except Exception as e:
    print('troca: ', e)

# 8. chuva prevista nos próximos 14 dias (Sul de Minas), só no período das águas
CL = js('clima.json', {})
if HOJE.month in R['chuva14']['meses'] and CL:
    secos = []
    for cid in ('Três Pontas', 'Varginha', 'Guaxupé'):
        c = CL.get(cid)
        if not c or not c.get('fc') or not c.get('fn'): continue
        fc = sum(x[1] for x in c['fc'][:14]); fn = sum(c['fn'][:14])
        if fn > 0: secos.append((cid, 100 * fc / fn, fc, fn))
    if secos:
        m = sum(x[1] for x in secos) / len(secos); on = EST0.get('chuva14')
        seco = m < R['chuva14']['entra'] or (on == 'seco' and m < R['chuva14']['sai'])
        EST['chuva14'] = 'seco' if seco else None
        if seco:
            add('chuva14-seco', 'chuva14', 'condicao', 'forte', 'Previsão de pouca chuva no Sul de Minas nos próximos 14 dias',
                'Chuva prevista: ' + '; '.join(f'{x[0]} {nf(x[2], 0)} mm ({nf(x[1], 0)}% do normal)' for x in secos)
                + '. Veranico nas águas prejudica o enchimento do grão.', '#clima')
else:
    EST['chuva14'] = None

# 9. revisão de safra das casas e relatórios oficiais
CS = js('casas.json', {})
rows = sorted(CS.get('safra', []), key=lambda r: r[0])
OFIC = ('Conab', 'USDA')
for i, r in enumerate(rows):
    d, quem, safra, tot, ara = r[0], r[1], r[2], r[3], r[4]
    if (HOJE - dt.date.fromisoformat(d)).days > 30: continue
    prev = [x for x in rows[:i] if x[1] == quem and x[2] == safra]
    of = any(quem.startswith(o) for o in OFIC)
    base = f'{quem}: safra {safra} do Brasil em {nf(tot)} milhões de sacas' + (f' ({nf(ara)} mi de arábica)' if ara else '')
    if prev:
        p0 = prev[-1]; a0, a1 = (p0[4], ara) if (ara and p0[4]) else (p0[3], tot)
        ch = (a1 / a0 - 1) * 100
        txt = base + f', {sg(ch)}% sobre a estimativa anterior de {br(p0[0])}{" no arábica" if ara and p0[4] else ""}.'
        nivel = 'forte' if abs(ch) >= R['safra']['forte'] else 'info'
        tit = f'{quem} {"aumentou" if ch > 0 else "reduziu" if ch < 0 else "manteve"} a estimativa da safra {safra}'
    else:
        txt = base + '. Primeira estimativa dessa casa para essa safra.'; nivel = 'atencao'; tit = f'{quem} divulgou estimativa da safra {safra}'
    txt += ' Safra maior pesa no preço; safra menor sustenta.'
    add(f'safra-{d}-{quem}-{safra}', 'relatorio' if of else 'safra', 'evento', nivel, tit, txt,
        '#casas', d, R['relatorio' if of else 'safra']['dias'], uteis=False)

# 10. viés da casa e trava com insumo (lidos do próprio site por estado_casa.py)
VC = js('../build/estado.json', None)
if VC:
    for k, nome in (('curto', 'curto prazo (até março)'), ('medio', 'médio prazo (até a colheita)')):
        novo = VC.get(k); velho = EST0.get('vies_' + k)
        EST['vies_' + k] = novo
        if novo and velho and novo != velho:
            OLD.setdefault('mudancas', {})['vies_' + k] = [H, velho, novo]
        mu = OLD.get('mudancas', {}).get('vies_' + k)
        if mu:
            add(f'vies-{k}-{mu[0]}', 'vies', 'evento', 'forte', f'Viés da casa no {nome} mudou: de {mu[1].lower()} para {mu[2].lower()}',
                'A soma dos sinais da bolsa de NY e do diferencial virou. Veja o que mudou ponto a ponto.', '#vies', mu[0], R['vies']['dias'], uteis=False)
    novo = VC.get('trava'); velho = EST0.get('trava_rec')
    EST['trava_rec'] = novo
    if novo and velho and novo != velho:
        OLD.setdefault('mudancas', {})['trava'] = [H, velho, novo]
    mu = OLD.get('mudancas', {}).get('trava')
    if mu:
        add(f'trava-{mu[0]}', 'trava', 'evento', 'forte', 'Recomendação de trava com adubo mudou',
            f'Era "{mu[1]}" e agora é "{mu[2]}".', '#trava', mu[0], R['trava']['dias'], uteis=False)

# 11. curva da bolsa virou (entrega mais cedo mais cara x mais barata)
SP = js('spreads.json', {})
cv = SP.get('curve') or []
if len(cv) >= 2:
    s = 'invertida' if cv[0][2] > cv[1][2] else 'normal'; s0 = EST0.get('curva')
    EST['curva'] = s
    if s0 and s0 != s: OLD.setdefault('mudancas', {})['curva'] = [H, s0, s]
    mu = OLD.get('mudancas', {}).get('curva')
    if mu:
        add(f'curva-{mu[0]}', 'curva', 'evento', 'atencao',
            'Bolsa passou a pagar mais pelo café para entrega agora' if mu[2] == 'invertida' else 'Bolsa deixou de pagar mais pelo café para entrega agora',
            'Quando o contrato mais perto vale mais que o seguinte, falta café disponível; quando vale menos, sobra.' , '#curva', mu[0], R['curva']['dias'], uteis=False)

# 12. fonte de dado parada (aviso da casa, não vai para o celular)
STT = js('status.json', {})
NOMES = {'kc': 'Bolsa de NY', 'cepea': 'Cepea', 'ice': 'Estoques da ICE', 'cftc': 'Fundos (CFTC)', 'clima': 'Clima', 'regional': 'Preços das cooperativas', 'cooxupe': 'Cooxupé', 'cocatrel': 'Cocatrel', 'aovivo': 'Bolsa ao vivo'}
par = []
for k, s in STT.items():
    if k in NOMES and s.get('ultimo_ok') and bd_add(dt.date.fromisoformat(s['ultimo_ok']), R['fonte_parada']['dias_uteis']) < HOJE:
        par.append(f'{NOMES[k]} (último dado bom em {br(s["ultimo_ok"])})')
if par:
    add('fonte-parada', 'fonte_parada', 'condicao', 'info', 'Dado atrasado no painel', 'Não conseguimos atualizar: ' + '; '.join(par) + '. Os números dessas partes podem estar velhos.', '#metodo', enviar=False)

# ---------------- junta com a rodada anterior ----------------
ant = {a['id']: a for a in OLD.get('ativos', [])}
ativos = []
for a in CAND:
    a['inicio'] = ant[a['id']]['inicio'] if a['id'] in ant else H
    a['enviado'] = ant.get(a['id'], {}).get('enviado', False)
    ativos.append(a)
ids = {a['id'] for a in ativos}
enc = OLD.get('encerrados', [])
for a in OLD.get('ativos', []):
    if a['id'] not in ids: enc.append({**a, 'fim': H})
lim = (HOJE - dt.timedelta(60)).isoformat()
enc = [a for a in enc if a.get('fim', H) >= lim][-80:]
ORD = {'forte': 0, 'atencao': 1, 'info': 2}
ativos.sort(key=lambda a: (ORD[a['nivel']], a['tipo'] != 'evento', ''.join(chr(255 - ord(c)) for c in a['data'])))
# limpa memória de vistos e mudanças antigas
VISTOS = {k: v for k, v in VISTOS.items() if v >= (HOJE - dt.timedelta(120)).isoformat()}
mud = {k: v for k, v in OLD.get('mudancas', {}).items() if v[0] >= (HOJE - dt.timedelta(30)).isoformat()}

REG = [
    ['Bolsa de NY mexeu forte no dia', 'evento', f'variação de {nf(R["ny_dia"]["atencao"], 0)}% ou mais num pregão ({nf(R["ny_dia"]["forte"], 0)}% ou mais = forte)', f'{R["ny_dia"]["dias"]} dias úteis'],
    ['Bolsa de NY mexeu forte na semana', 'evento', f'{nf(R["ny_semana"]["atencao"], 0)}% ou mais em 5 pregões', f'{R["ny_semana"]["dias"]} dias úteis'],
    ['Café em reais (Cepea) mexeu forte', 'evento', f'{nf(R["cepea_dia"]["atencao"], 0)}% ou mais num dia', f'{R["cepea_dia"]["dias"]} dias úteis'],
    ['Dólar mexeu forte', 'evento', f'{nf(R["dolar_dia"]["atencao"], 0)}% ou mais num dia, ou {nf(R["dolar_semana"]["atencao"], 0)}% em 5 dias', f'{R["dolar_dia"]["dias"]} a {R["dolar_semana"]["dias"]} dias úteis'],
    ['Diferencial do Brasil mexeu forte', 'evento', f'{nf(R["dif_semana"]["atencao"], 0)} pontos percentuais ou mais em 5 dias', f'{R["dif_semana"]["dias"]} dias úteis'],
    ['Diferencial fora do normal do mês', 'condição', f'entre os {R["dif_mes"]["entra"]}% dias mais baixos ou mais altos do mesmo mês desde 2000', f'enquanto valer (sai só quando volta para dentro dos {R["dif_mes"]["sai"]}%)'],
    ['Café em reais muito caro ou muito barato', 'condição', f'Cepea sem inflação acima de {R["preco_real"]["entra"]}% ou abaixo de {100 - R["preco_real"]["entra"]}% dos dias desde 2000', f'enquanto valer (sai em {R["preco_real"]["sai"]}% / {100 - R["preco_real"]["sai"]}%)'],
    ['Fundos no extremo', 'condição', f'aposta líquida acima de {R["fundos"]["entra"]}% ou abaixo de {100 - R["fundos"]["entra"]}% dos meses desde 2006', f'enquanto valer (sai em {R["fundos"]["sai"]}% / {100 - R["fundos"]["sai"]}%)'],
    ['Estoque da bolsa mexeu forte', 'evento', f'{nf(R["ice_semana"]["atencao"], 0)}% ou mais em 5 pregões', f'{R["ice_semana"]["dias"]} dias úteis'],
    ['Troca com adubo boa', 'condição', f'20-00-20 mais barato em sacas que em {100 - R["troca"]["entra"]}% dos meses desde 2011', f'enquanto valer (sai quando passa de {R["troca"]["sai"]}%)'],
    ['Pouca chuva prevista no Sul de Minas', 'condição', f'previsão de 14 dias abaixo de {R["chuva14"]["entra"]}% do normal, de novembro a março', f'enquanto valer (sai acima de {R["chuva14"]["sai"]}%)'],
    ['Revisão de safra de uma casa', 'evento', f'nova estimativa (forte se mudar {nf(R["safra"]["forte"], 0)}% ou mais)', f'{R["safra"]["dias"]} dias corridos'],
    ['Relatório oficial saiu (Conab, USDA)', 'evento', 'nova estimativa de safra publicada', f'{R["relatorio"]["dias"]} dias corridos'],
    ['Viés da casa mudou', 'evento', 'curto ou médio prazo virou (alta, lateral, baixa)', f'{R["vies"]["dias"]} dias corridos'],
    ['Recomendação de trava mudou', 'evento', 'a recomendação de trava com adubo trocou de faixa', f'{R["trava"]["dias"]} dias corridos'],
    ['Curva da bolsa virou', 'evento', 'contrato mais perto passou a valer mais (ou menos) que o seguinte', f'{R["curva"]["dias"]} dias corridos'],
    ['Dado atrasado', 'condição', f'fonte importante sem atualizar há mais de {R["fonte_parada"]["dias_uteis"]} dias úteis', 'enquanto valer (não vai para o celular)'],
]

out = {'gerado': H, 'ativos': ativos, 'encerrados': enc, 'estado': EST, 'vistos': VISTOS, 'mudancas': mud, 'regras': REG, 'limites': R}
json.dump(out, open(ARQ, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(f'{len(ativos)} alertas ativos:')
for a in ativos: print(' ', a['nivel'], '|', a['titulo'], '| até', a['expira'] or 'enquanto valer')
