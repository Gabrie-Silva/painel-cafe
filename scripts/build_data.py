import os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')
import json,statistics as st,collections
D={}
# Cepea
raw=open('data/cepea_raw.txt').read().split('#')[1:]
P={}
for blk in raw:
    k,body=blk.split('\n',1);P[k.strip()]={t.split(':')[0]:(float(t.split(':')[1]),float(t.split(':')[2])) for t in body.split()}
yms=sorted(P['23']);D['cep']=[[ym,round(P['23'][ym][0]),round(P['24'][ym][0]) if ym in P['24'] and P['24'][ym][0]>0 else None,round(P['23'][ym][1]),round(P['24'][ym][1]) if ym in P['24'] and P['24'][ym][0]>0 else None] for ym in yms if ym>='200001']
def price(y): v=[P['23'][f"{yy}{m:02d}"][0] for yy,ms in ((y,range(7,13)),(y+1,range(1,7))) for m in ms if f"{yy}{m:02d}" in P['23']]; return sum(v)/len(v)
D['imf']=[[t.split(':')[0]]+[float(x) for x in t.split(':')[1:]] for t in open('data/imf.txt').read().split()]
D['usda']=json.load(open('data/usda.json'))
cx={}
for t in open('data/comex.txt').read().split():
    a=t.split(':');cx[a[0]]=[int(x) for x in a[1:]]
D['comex']=[[k]+cx[k] for k in sorted(cx)]
D['cot']=[[t.split(',')[0]]+[float(x) for x in t.split(',')[1:]] for t in open('data/cot.txt').read().split()]
# margin regions from hist.csv arabica
rows=[]
for l in open('data/hist.csv'):
    a=l.strip().split(';')
    if a[0]!='A':continue
    mun=a[1].rsplit('-',1)[0].rsplit('-',1)[0]; y=int(a[2]); cv=float(a[7]); ct=float(a[9]) if a[9] else None
    p=price(y); rows.append(dict(mun=mun,y=y,t=a[10],cv=cv,ct=ct,p=p,fha=float(a[5]),fsc=float(a[6])))
YR=list(range(2003,2027))
def series(sel,mn=1):
    out=[]
    for y in YR:
        rs=[r for r in rows if r['y']==y and sel(r)]
        if len(rs)<mn: out.append(None);continue
        p=rs[0]['p'];cv=st.median(r['cv'] for r in rs);cts=[r['ct'] for r in rs if r['ct']];ct=st.median(cts) if cts else None
        mb=st.median(100*(p-r['cv'])/p for r in rs); ml=st.median(100*(p-r['ct'])/p for r in rs if r['ct']) if cts else None
        out.append([round(mb,1),None if ml is None else round(ml,1),round(cv),None if ct is None else round(ct),round(p),len(rs)])
    return out
SUL=('Guaxupé','Três Pontas','S.S. Paraíso')
R={'Brasil (arábica, mediana das cidades Conab)':series(lambda r:True,3),
   'Sul de Minas (média das cidades)':series(lambda r:r['mun'] in SUL),
   'Cerrado Mineiro (Patrocínio)':series(lambda r:r['mun']=='Patrocínio'),
   'Matas de Minas (Manhuaçu)':series(lambda r:r['mun']=='Manhuaçu'),
   'Sul de Minas · Guaxupé':series(lambda r:r['mun']=='Guaxupé'),
   'Sul de Minas · Três Pontas':series(lambda r:r['mun']=='Três Pontas'),
   'Sul de Minas · S. S. do Paraíso':series(lambda r:r['mun']=='S.S. Paraíso')}
D['reg']={'yrs':YR,'r':R}
try: D['citens']=json.load(open('data/custos_itens.json'))
except Exception: D['citens']=None
D['typ']={'yrs':YR,'E':series(lambda r:r['t']=='E',2),'F':series(lambda r:r['t']=='F',2)}
D['troca']=json.load(open('data/hembed.json'));D['troca'].pop('C',None)
# vendas e colheita (Safras & Mercado): data/com.json guarda os levantamentos; a safra "atual" é a última já colhida (levantamento de julho em diante)
def _com():
    C=json.load(open('data/com.json'));M='jan fev mar abr mai jun jul ago set out nov dez'.split()
    V=sorted(C['vendas'],key=lambda r:r['data']);H=sorted(C['colheita'],key=lambda r:r['data'])
    lab=lambda d:f"{d[8:]}/{M[int(d[5:7])-1]}/{d[2:4]}"
    row=lambda r:[lab(r['data']),r['tot'],r['tot_aa'],r['tot_5a'],r['ara'],r['ara_aa'],r['ara_5a'],r['data'],r['url']]
    y=max(int(r['safra'][:4]) for r in V if r['data']>=r['safra'][:4]+'-07-01')
    sf=lambda a:f"{a}/{(a+1)%100:02d}"
    e=C['estimativa'].get(sf(y)) or {}
    return {'atual':sf(y),'velha':sf(y-1),'prox':sf(y+1),'y':y,'est':e.get('v'),
            'pts':[row(r) for r in V if r['safra']==sf(y)],'vpts':[row(r) for r in V if r['safra']==sf(y-1)],'ppts':[row(r) for r in V if r['safra']==sf(y+1)],
            'col':[row(r) for r in H if r['safra']==sf(y)],'pcol':[row(r) for r in H if r['safra']==sf(y+1)]}
D['com']=_com()
D['rel']=json.load(open('data/relatorios.json'))
D['txt']=json.load(open('data/textos.json'))
D['agenda']=json.load(open('data/agenda.json'))
D['xic']=json.load(open('data/xicara.json'))
D['orig']=json.load(open('data/origem.json'))  # o que é divulgado e o que é conta nossa
D['ice']=[['202411',900548,502300],['202612',335712,237996]]

D['kc']=[[t.split(':')[0],float(t.split(':')[1])] for t in open('data/kc.txt').read().split()]
sid={}
for l in open('data/sidra.txt'):
    n,v=l.strip().split('=');vals=[[float(x) for x in t.split(',')] for t in v.split()]
    sid[n]={'y0':2002,'prod':[r[0] for r in vals[7:]],'area':[r[2] for r in vals[7:]]}
D['ibge']=sid
_cb=json.load(open('data/conab.json'))
_k=lambda a:[None if v is None else round(v/1000,2) for v in a]
D['conabprod']={'y0':_cb['y0'],'prod':_k(_cb['tp']),'yld':_cb['ty'],'ara':_k(_cb['ap']),'reg':{'Minas Gerais (arábica)':_k(_cb['amg']),'Sul de Minas (arábica)':_k(_cb['asul']),'Cerrado Mineiro (arábica)':_k(_cb['acer']),'Matas de Minas (arábica)':_k(_cb['amat'])}}
_n=_cb['ay0']-_cb['y0']
D['area']={'yrs':list(range(_cb['y0'],_cb['y0']+len(_cb['tap']))),'prod':_cb['tap'],'form':_cb['taf'],'aprod':[None]*_n+_cb['aap'],'aform':[None]*_n+_cb['aaf']}
import os
if os.path.exists('data/ice.txt'):
    D['iceh']=[[t.split(':')[0]]+[None if x in('','null','None') else float(x) for x in t.split(':')[1:]] for t in open('data/ice.txt').read().split()]
_imf={t.split(':')[0]:float(t.split(':')[3]) for t in open('data/imf.txt').read().split()}
_cep={r[0]:r[1] for r in D['cep']}
from preco_ref import referencia
_ref,_k0,_d0=referencia(P['23'])  # Cocatrel; antes dela, a variação do Cepea
D['refm']={k:[round(v[0],1),round(v[1],2)] for k,v in sorted(_ref.items()) if k>='200001'};D['refk']=[_d0,_k0]
_f=[]
for t in open('data/fert.txt').read().split():
    k,u,p=t.split(':')
    if k in _imf and k in _ref:
        brl=1.7015*(0.435*float(u)+0.333*float(p))*_imf[k]
        _f.append([k,round(brl),round(brl/_ref[k][0],4),float(u),float(p)])
D['f20']=_f
D['fertm']=[[t.split(':')[0],float(t.split(':')[1]),float(t.split(':')[2])] for t in open('data/fert.txt').read().split()][-13:]
D['insumos']=json.load(open('data/insumos.json'))
import os
if os.path.exists('data/fert_long.json'):
    _L=json.load(open('data/fert_long.json'));_L.pop('fonte',None);D['fertl']=_L
D['cpi']={t.split(':')[0]:float(t.split(':')[1]) for t in open('data/cpi.txt').read().split()}
D['cpim']={k:v for k,v in json.load(open('data/cpi_m.json')).items() if k>='200001'}
ABIC={2000:13.2,2001:13.6,2002:14.0,2003:13.7,2004:14.9,2005:15.5,2006:16.3,2007:17.1,2008:17.7,2009:18.4,2010:19.1,2011:19.7,2012:20.3,2013:20.1,2014:20.3,2015:20.5,2016:21.2,2017:22.0,2018:21.0,2019:20.9,2020:21.2,2021:21.5,2022:21.3,2023:21.7,2024:21.9,2025:21.4}
_cx={r[0]:r for r in D['comex']}
_bal=[]
_cp=D['conabprod']
for y in range(2009,2026):
    ms=[f"{y}{m:02d}" for m in range(7,13)]+[f"{y+1}{m:02d}" for m in range(1,7)]
    if not all(k in _cx for k in ms): ex=None
    else: ex=round(sum(_cx[k][1]+_cx[k][3]*2.6+_cx[k][4]*1.19 for k in ms)/1000,2)
    pr=_cp['prod'][y-_cp['y0']] if 0<=y-_cp['y0']<len(_cp['prod']) else None
    co=ABIC.get(y+1)
    _bal.append([y,pr,ex,co])
D['abicbal']=_bal
D['oni']=[[t.split(':')[0],float(t.split(':')[1])] for t in open('data/oni.txt').read().split()]
D['spr']=json.load(open('data/spreads.json'))
D['ico']=json.load(open('data/ico.json'))
D['ensoprob']=json.load(open('data/ensoprob.json'))
D['clima']=json.load(open('data/clima.json'))
D['analog']=json.load(open('data/analog.json'))
D['news']=json.load(open('data/news.json'))
import os as _os
for _k,_f in (('regp','regional.json'),('cooxm','cooxupe.json'),('kcd','kc_d.json'),('rol','rolagem.json'),('cepd','cepea_d.json'),('cepr','cepea_rd.json'),('iceo','ice_orig.json'),('fala','fala.json'),('casas','casas.json'),('cdest','comex_dest.json'),('anp','anp.json'),('revs','revisoes.json'),('evts','eventos.json'),('solo','solo.json'),('frete','frete.json'),('ensostr','ensostr.json'),('coc','cocatrel.json'),('aov','aovivo.json'),('alertas','alertas.json'),('iceg','ice_grad.json'),('secs','secex_sem.json')):
    _p='data/'+_f
    if _os.path.exists(_p):
        D[_k]=json.load(open(_p))
        if _k=='alertas': D[_k]={k:v for k,v in D[_k].items() if k in('gerado','ativos','encerrados','regras')}
        if _k in('kcd','cepd','cepr'): D[_k]={d:v for d,v in D[_k].items() if d>='2010-01-01'}
        if _k=='coc': D[_k]={d:o2 for d,o in D[_k].items() if (o2:={c:v for c,v in o.items() if c in('COC 01','COC 02','COC 03','COC 04','COC 05','COC 06') and v>=100})}

# sazonalidade: variação média de cada mês contra o mês anterior (médias mensais diárias)
def _seas():
    C=json.load(open('data/cepea_d.json'));K=json.load(open('data/kc_d.json'))
    import datetime as _dt
    cur=max(C)[:7]
    def mavg(D,f):
        m={}
        for d,v in D.items():
            x=f(v)
            if x and d[:7]<cur: m.setdefault(d[:7],[]).append(x)
        return {k:sum(v)/len(v) for k,v in m.items()}
    R=mavg(C,lambda v:v[0]);U=mavg(C,lambda v:v[1]);N=mavg(K,lambda v:v)
    DF={k:(U[k]/(N[k]*1.32276)-1)*100 for k in U if k in N}
    prev=lambda k:(f"{int(k[:4])-1}-12" if k[5:]=='01' else f"{k[:4]}-{int(k[5:])-1:02d}")
    out=[]
    for mo in range(1,13):
        row=[mo]
        for M,pp in ((R,False),(N,False),(DF,True)):
            ch=[(M[k]-M[prev(k)]) if pp else (M[k]/M[prev(k)]-1)*100 for k in M if int(k[5:])==mo and prev(k) in M]
            ch.sort();n=len(ch)
            row+= [round(sum(ch)/n,2),round(ch[n//2] if n%2 else (ch[n//2-1]+ch[n//2])/2,2),sum(c>0 for c in ch),n,round(ch[int(n*.2)],1),round(ch[int(n*.8)],1)]
        out.append(row)
    return {'src':'Cepea desde set/1996, NY desde jan/2000; até '+prev(cur),'rows':out}
D['seas']=_seas()
if os.path.exists('data/status.json'): D['status']=json.load(open('data/status.json'))
if os.path.exists('data/conferencia.json'): D['conf']=json.load(open('data/conferencia.json'))
if os.path.exists('data/cot_w.json'): D['cotw']=json.load(open('data/cot_w.json'))
def _csem():
    if not os.path.exists('data/conab_sem.json'):return
    from datetime import date,timedelta
    C=json.load(open('data/conab_sem.json'));cd=json.load(open('data/cepea_d.json'));out=[]
    for r in C['rows']:
        e=date.fromisoformat(r[0]);ds=[(e-timedelta(i)).isoformat() for i in range(5)]
        v=[cd[x] for x in ds if x in cd]
        cr=round(sum(a[0] for a in v)/len(v),1) if v else None
        out.append(r+[cr])
    D['csem']={'src':C['src'],'rows':out}
_csem()
if os.path.exists('data/ndvi.json'):D['ndvi']=json.load(open('data/ndvi.json'))
if os.path.exists('data/ipca.json'):D['ipca']=json.load(open('data/ipca.json'))
os.makedirs('build',exist_ok=True);json.dump(D,open('build/data.json','w'),ensure_ascii=False,separators=(',',':'))
for k,v in R.items(): print(k,[x[0] if x else None for x in v])
print(len(json.dumps(D)))
