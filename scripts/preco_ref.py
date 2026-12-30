"""Preço de referência do arábica para as contas de troca (sacas por tonelada), pedido do Gabriel em 30/12/2026:
Cocatrel COC 01 sempre que existe; antes do primeiro dia dela, o Cepea leva a série para trás pela variação
(Cepea do dia ou do mês x Cocatrel/Cepea do primeiro dia da Cocatrel)."""
import json

def referencia(P23):
    """P23 = {aaaamm: [R$, US$]} do Cepea mensal. Devolve (mensal {aaaamm: [R$, US$]}, fator, primeiro dia da Cocatrel)."""
    C = json.load(open('data/cocatrel.json')); E = json.load(open('data/cepea_d.json'))
    coc = {d: v['COC 01'] for d, v in sorted(C.items()) if (v.get('COC 01') or 0) >= 100}
    d0 = next(d for d in coc if d in E)
    k = coc[d0] / E[d0][0]
    m = {}
    for d, v in coc.items(): m.setdefault(d.replace('-', '')[:6], []).append(v)
    m0 = d0.replace('-', '')[:6]  # o mês em que a Cocatrel começa está incompleto: fica na série levada para trás
    out = {}
    for ym, (brl, usd) in P23.items():
        if ym <= m0: out[ym] = [brl * k, usd * k]
        elif ym in m:
            v = sum(m[ym]) / len(m[ym]); out[ym] = [v, v * usd / brl]
    return out, k, d0
