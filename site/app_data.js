/* ---------- dados ---------- */
const S=__DATA__;
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const ymLab=ym=>MES[+ym.slice(4)-1]+'/'+ym.slice(2,4);
const nf=(v,d=0)=>v==null||isNaN(v)?'—':v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
const C1='var(--s1)',C2='var(--s2)',C3='var(--s3)',CM='var(--mute)';
const leg=(id,items)=>{$(id).innerHTML=items.map(([c,t,dash])=>`<i style="background:${c};${dash?'opacity:.55':''}"></i>${t}`).join(' &nbsp; ')};
function niceStep(range){const raw=range/6,p=Math.pow(10,Math.floor(Math.log10(raw)));const f=raw/p;return (f<1.5?1:f<3?2:f<7?5:10)*p}
function boldTip(h){const L=h.split('<br>');if(L.length<4)return h;const re=/:\s*(?:R\$|US\$)?\s*([−-]?[\d.]+(?:,\d+)?)/;const vals=L.map((l,k)=>{if(!k)return null;const m=l.replace(/<[^>]+>/g,'').match(re);return m?parseFloat(m[1].replace(/\./g,'').replace(',','.').replace('−','-')):null});const nv=vals.filter(v=>v!=null);if(nv.length<3)return h;const mx=Math.max(...nv);return L.map((l,k)=>k&&(vals[k]===mx||/Três Pontas/.test(l))&&!/^<b>/.test(l)?`<b>${l}</b>`:l).join('<br>')}
function chart(svg,o){let {xs,series,yfmt,ymin,ymax,xlab,tipf,xevery,zero=true,bars,keep0,nomean}=o;
 {const f0=yfmt||(v=>nf(v));yfmt=v=>{const r=f0(v);return r==null?r:String(r).replace(/(\d+)\.(\d{4,})/g,(m,a,b)=>nf(+(a+'.'+b),2))}}// rótulos com no máximo 2 casas (número cru do JS vira 14,16)
 const W=svg.clientWidth,H=svg.clientHeight,UN=unitOf(svg,o),m={l:54,r:26,t:UN?26:12,b:30};if(!W)return;
 const n=xs.length;const stackTop=bars?[...xs.map((_,i)=>bars.reduce((s,b)=>s+Math.max(0,b.v[i]||0),0)),...xs.map((_,i)=>bars.reduce((s,b)=>s+Math.min(0,b.v[i]||0),0))]:[];
 const vals=series.flatMap(s=>s.v).concat(stackTop).filter(v=>v!=null);
 const mean=series.length===1&&!nomean?(()=>{const v=series[0].v.filter(x=>x!=null);return v.reduce((a,b)=>a+b,0)/v.length})():null;
 const lo=Math.min(...vals),hi=Math.max(...vals);
 if(ymin===0&&!bars&&!keep0&&lo>0&&lo>0.2*hi)ymin=null;
 if(ymin==null){ymin=lo>0&&!bars?lo-(hi-lo)*0.08:Math.min(0,lo);if(lo>=0&&ymin<0)ymin=0}if(ymax==null)ymax=hi+(hi-ymin)*0.06;
 const st=niceStep(ymax-ymin);ymin=Math.floor(ymin/st)*st;ymax=Math.ceil(ymax/st)*st;if(lo>=0&&ymin<0)ymin=0;
 /* tema: valor final escrito na ponta de cada linha cheia (até 4 linhas) */
 const ENDS=bars||o.noend?[]:series.filter(se=>!se.dash).slice(0,4).map(se=>{let i=se.v.length-1;while(i>=0&&se.v[i]==null)i--;return i>=0?{se,i,v:se.v[i]}:null}).filter(Boolean);
 if(ENDS.length)m.r=Math.max(m.r,12+7*Math.max(...ENDS.map(e=>String(yfmt(e.v)).length)));
 const bw0=(W-m.l-m.r)/n,X=bars?(i=>m.l+bw0*(i+.5)):(i=>m.l+(W-m.l-m.r)*(n===1?.5:i/(n-1))),Y=v=>m.t+(H-m.t-m.b)*(1-(v-ymin)/(ymax-ymin));
 let s=UN?`<text class="ax" x="4" y="12" style="font-weight:700">${esc(UN)}</text>`:'';for(let v=ymin;v<=ymax+1e-9;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-9&&zero?'stroke-width="1.2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${yfmt(v)}</text>`;
 const every=xevery||Math.ceil(n/(W<520?5:10));
 {const TA=o.timeAxis===false?null:timeAxis(xs,X,W,H,m);if(TA!=null)s+=TA;else xs.forEach((x,i)=>{const l=xlab(x,i);if(l&&(xevery?true:(i%every===0||i===n-1)))s+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle">${l}</text>`});}
 if(bars){const w=Math.max(2,Math.min(26,bw0-3));xs.forEach((_,i)=>{let acc=0,neg=0;bars.forEach(b=>{const v=b.v[i];if(v==null||v===0)return;if(v>0){const y1=Y(acc+v),y0=Y(acc);s+=`<rect x="${X(i)-w/2}" y="${y1}" width="${w}" height="${Math.max(1,y0-y1-1)}" fill="${b.c}" rx="1.5"/>`;acc+=v}else{const y0=Y(neg),y1=Y(neg+v);s+=`<rect x="${X(i)-w/2}" y="${y0+1}" width="${w}" height="${Math.max(1,y1-y0-1)}" fill="${b.c}" rx="1.5"/>`;neg+=v}})})}
 if(o.bands)o.bands.forEach(b=>{let seg=[];const fl=()=>{if(seg.length){const up=seg.map(i=>X(i).toFixed(1)+','+Y(b.hi[i]).toFixed(1)),dn=seg.slice().reverse().map(i=>X(i).toFixed(1)+','+Y(b.lo[i]).toFixed(1));s+=`<polygon points="${up.concat(dn).join(' ')}" fill="${b.c}" fill-opacity="${b.op||0.16}" stroke="none"/>`}seg=[]};xs.forEach((_,i)=>{if(b.lo[i]!=null&&b.hi[i]!=null)seg.push(i);else fl()});fl()});
 if(mean!=null)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(mean)}" y2="${Y(mean)}" stroke="var(--mute)" stroke-width="1.4" stroke-dasharray="5 4"/><text class="ax" x="${W-m.r}" y="${Y(mean)-5}" text-anchor="end">média ${nf(mean,1)}</text>`;
 series.forEach(se=>{const pts=se.v.map((v,i)=>v==null?null:[X(i),Y(v)]);let d='',on=false;pts.forEach(p=>{if(!p){if(!se.connect)on=false;return}d+=(on?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1);on=true});
  s+=`<path d="${d}" fill="none" stroke="${se.c}" stroke-width="${se.w||2.2}" ${se.dash?(se.dash===2?'stroke-dasharray="2 4" stroke-linecap="round"':'stroke-dasharray="5 4"'):''}/>`;
  if(se.dots)pts.forEach(p=>{if(p)s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${se.dots}" fill="${se.c}" stroke="var(--bg)" stroke-width="2"/>`});});
 if(ENDS.length){const L=ENDS.map(e=>({e,y:Y(e.v)})).sort((p,q)=>p.y-q.y);for(let k=1;k<L.length;k++)if(L[k].y-L[k-1].y<14)L[k].y=L[k-1].y+14;L.forEach(({e,y})=>{const x=X(e.i);s+=`<circle cx="${x}" cy="${Y(e.v)}" r="3" fill="${e.se.c}"/><text class="lbl" x="${x+6}" y="${y+4}" style="fill:${e.se.c}">${yfmt(e.v)}</text>`})}
 s+=`<line class="xh" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" stroke-width="1" style="display:none"/><rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${H}" fill="transparent" class="hit"/>`;
 svg.innerHTML=s;const hit=svg.querySelector('.hit'),xh=svg.querySelector('.xh');
 hit.addEventListener('pointermove',ev=>{const r=svg.getBoundingClientRect();const fx=(ev.clientX-r.left-m.l)/(W-m.l-m.r);const i=Math.max(0,Math.min(n-1,bars?Math.floor(fx*n):Math.round(fx*(n-1))));xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';showTip(ev,boldTip(tipf(i))+(mean!=null?`<br><span style="opacity:.8">Média do período: ${nf(mean,1)}${UN?' '+UN:''}</span>`:''))});
 hit.addEventListener('pointerleave',()=>{xh.style.display='none';hideTip()});
}
/* unidade de cada gráfico (aparece no alto do eixo) */
const UNIT={p1:()=>['R$ por saca de 60 kg','US$ por saca de 60 kg','US¢ por libra-peso','R$ por US$','US¢ por libra-peso','% sobre o preço de NY'][pp],
 p2:()=>['R$ por saca de 60 kg','US¢ por libra-peso','vezes (arábica ÷ robusta)'][df],oc1:()=>'US¢ por libra-peso',cv1:()=>'US¢ por libra-peso',cv2:()=>'US¢ por libra-peso',
 i1:()=>'mil sacas de 60 kg',f1:()=>cf===2?'% dos contratos em aberto':'mil contratos',w1:()=>'milhões de sacas de 60 kg',w2:()=>'% (estoque ÷ consumo)',
 b1:()=>'milhões de sacas de 60 kg',e1:()=>['milhões de sacas (acumulado)','mil sacas por mês','US$ por saca de 60 kg'][ex],v1:()=>'% da safra',
 bn1:()=>'% sobre o ano anterior',bn2:()=>'mil sacas de 60 kg',a1:()=>ar<2?'mil hectares':'sacas por hectare',cl1:()=>'mm de chuva acumulada',cl2:()=>'mm de chuva por dia',
 cl5:()=>'mm de chuva por semana',cl3:()=>'mm de chuva por mês',cl4:()=>'mm de chuva (set a ago)',en1:()=>'°C acima ou abaixo do normal',
 m1:()=>mm<2?'% (margem)':'R$ por saca de 60 kg',t1:()=>'% (margem)',in2:()=>'R$ por tonelada',in3:()=>'sacas de café por tonelada',
 c4:()=>['sacas por hectare','% da receita','sacas por tonelada'][hm]};
function unitOf(svg,o){if(o.unit!=null)return o.unit;const f=svg.closest('.fig');try{return f&&UNIT[f.id]?UNIT[f.id]():''}catch(e){return ''}}
/* período editável em todos os gráficos de série no tempo */
const RANGE={},LASTC={};
const MESC=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
function timeAxis(xs,X,W,H,m){if(!xs.length||xs.every(x=>typeof x==='number'||/^\d{4}$/.test(String(x))))return null;
 const ds=xs.map(xDate);if(ds.some(d=>!d))return null;const n=ds.length,pw=W-m.l-m.r,maxL=Math.max(3,Math.floor(pw/66));
 const span=(ds[n-1]-ds[0])/864e5;let ticks=null,fmt;
 const daily=n>1&&span/(n-1)<20;
 if(daily&&span<=120){for(const k of [1,2,7,14,28]){const t=[];let last=null;ds.forEach((d,i)=>{const dn=Math.floor(d/864e5);if(last==null||dn-last>=k){t.push(i);last=dn}});if(t.length<=maxL){ticks=t;break}}fmt=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')}
 if(!ticks){for(const k of [1,2,3,6,12,24,60,120]){const t=[];let prev=null;ds.forEach((d,i)=>{const mi=d.getFullYear()*12+d.getMonth();const b=Math.floor(mi/k);if(prev!==b){if(mi%k===0||(i===0&&false))t.push(i);prev=b}});if(t.length<=maxL&&t.length){ticks=t;fmt=k>=12?(d=>String(d.getFullYear())):(d=>MESC[d.getMonth()]+'-'+String(d.getFullYear()).slice(2));break}}}
 if(!ticks)return null;
 let s='';const yr=ticks.length&&fmt(ds[ticks[0]]).length===4;
 ticks.forEach(i=>{const d=ds[i],x=X(i),jan=d.getMonth()===0&&!yr;s+=`<line x1="${x}" x2="${x}" y1="${m.t}" y2="${H-m.b}" stroke="var(--line)" ${jan?'stroke-width="1.4"':'stroke-dasharray="2 3"'} pointer-events="none"/><text class="ax" x="${x}" y="${H-8}" text-anchor="middle"${jan?' style="font-weight:700"':''}>${fmt(d)}</text>`});
 return s}
const xDate=x=>{const s=String(x);let m;
 if(typeof x==='number'||/^\d{4}$/.test(s))return new Date(+s,6,1);
 if((m=s.match(/^(19|20)(\d{2})(0[1-9]|1[0-2])$/)))return new Date(+(m[1]+m[2]),+m[3]-1,15);
 if((m=s.match(/^(\d{4})(\d{2})(\d{2})$/)))return new Date(+m[1],+m[2]-1,+m[3]);
 if((m=s.match(/^(\d{2})(\d{2})(\d{2})$/)))return new Date(2000+ +m[1],+m[2]-1,+m[3]);
 if((m=s.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/)))return new Date(+m[1],+m[2]-1,+(m[3]||15));
 return null};
function rangeWrap(fn,kind){return function(svg,o){const fig=svg.closest('.fig');const id=fig&&fig.id;if(!id)return fn(svg,o);
  LASTC[id]=()=>rangeWrap(fn,kind)(svg,o);
  const ds=o.xs.map(xDate);if(ds.some(d=>!d)||ds.length<3)return fn(svg,o);
  const span=(ds[ds.length-1]-ds[0])/3.156e10;
  if(span*12>=2.5&&!fig.previousElementSibling?.classList?.contains('rng')){const stepMo=ds.length>1?(ds[ds.length-1]-ds[0])/2.63e9/(ds.length-1):1;const opts=(stepMo>=10?[36,60,120,240]:[1,3,6,12,24,36,60,120,240]).filter(mo=>mo<span*12*0.95&&mo>=stepMo*3);
   const lb=mo=>mo<12?`Últimos ${mo} ${mo>1?'meses':'mês'}`:`Últimos ${mo/12} ano${mo>12?'s':''}`;
   const w=document.createElement('div');w.className='rng';w.innerHTML=`<label>Período: <select>${opts.map(mo=>`<option value="${mo}">${lb(mo)}</option>`).join('')}<option value="0" selected>Tudo (desde ${ds[0].toLocaleDateString('pt-BR',{month:'short',year:'numeric'})})</option></select></label>`;
   fig.parentNode.insertBefore(w,fig);w.querySelector('select').onchange=e=>{RANGE[id]=+e.target.value;LASTC[id]&&LASTC[id]()}}
  const N=RANGE[id];if(!N)return fn(svg,o);
  const cut=new Date(ds[ds.length-1]);cut.setMonth(cut.getMonth()-N);
  const idx=ds.map((d,i)=>d>=cut?i:-1).filter(i=>i>=0);if(idx.length<2)return fn(svg,o);
  const sl=a=>Array.isArray(a)?idx.map(i=>a[i]):a,q={...o,xs:sl(o.xs)};
  if(o.series)q.series=o.series.map(s=>({...s,v:sl(s.v)}));
  if(o.bands)q.bands=o.bands.map(b=>({...b,lo:sl(b.lo),hi:sl(b.hi)}));
  if(o.bars&&Array.isArray(o.bars))q.bars=o.bars.map(b=>({...b,v:sl(b.v)}));
  if(kind==='bars'){q.v=sl(o.v);if(o.line)q.line=sl(o.line);if(typeof o.col==='function')q.col=(x,k)=>o.col(x,idx[k])}
  if(o.tipf)q.tipf=i=>o.tipf(idx[i]);if(o.xlab)q.xlab=(x,i)=>o.xlab(x,idx[i]);
  if(o.xevery&&o.xevery>1)q.xevery=Math.max(1,Math.round(o.xevery*idx.length/ds.length));
  return fn(svg,q)}}
chart=rangeWrap(chart,'chart');bars=rangeWrap(bars,'bars');
const watch=(sel,fn)=>{new ResizeObserver(fn).observe($(sel+' svg'))};
const yrLab=(ym,i,arr)=>ym.slice(4)==='01'&&+ym.slice(0,4)%2===0?ym.slice(0,4):'';
/* datas */
const last=a=>a[a.length-1];
/* preço das cooperativas por cidade e bolsa em R$/saca no mesmo dia */
const REGP='Café Arábica Tipo 6 Duro Sc 60Kg';
/* preço de referência das trocas: Cocatrel COC 01; antes do 1º dia dela, Cepea x fator (S.refk) */
let REFD=null;const refOn=d=>{if(!REFD){const [d0,k]=S.refk,o={};Object.keys(S.cepd||{}).forEach(x=>{if(x<d0)o[x]=S.cepd[x][0]*k});Object.keys(S.coc||{}).forEach(x=>{const v=S.coc[x]['COC 01'];if(v&&x>=d0)o[x]=v});REFD={o,k:Object.keys(o).sort()}}const K=REFD.k;let lo=0,hi=K.length;while(lo<hi){const m=(lo+hi)>>1;if(K[m]<=d)lo=m+1;else hi=m}return lo?REFD.o[K[lo-1]]:null};
const REFS=(S.aov&&(S.aov.refser||(S.aov.hist&&S.aov.ref&&Object.fromEntries(Object.entries(S.aov.hist[S.aov.ref]).map(([d,v])=>[d,[S.aov.ref,v]])))))||{};
// bolsa em R$/sc no contrato que a Cocatrel usa (próximo vencimento que não vence no mês); antes de out/2026, 1º vencimento
const nyC=d=>{const r=REFS[d],f=fxOn(d);return r&&f?r[1]*1.32276*f:nyRS(d)};
const COC=S.coc||{},COCK=Object.keys(COC).sort(),COCS=['COC 01','COC 02','COC 03','COC 04','COC 05','COC 06'];const cocL=(c='COC 01')=>{for(let i=COCK.length-1;i>=0;i--)if(COC[COCK[i]][c])return [COCK[i],COC[COCK[i]][c]];return null};
const regSer=(city,prod=REGP)=>{const o=S.regp&&S.regp[city]&&S.regp[city][prod];return o?Object.keys(o).sort().map(d=>[d,o[d]]):[]};
const regStale=a=>a.length>=8&&a.slice(-8).every(r=>r[1]===a[a.length-1][1]);
const KCD=S.kcd||{},CEPD=S.cepd||{},KCDK=Object.keys(KCD).sort();
const fxOn=d=>{if(CEPD[d])return CEPD[d][0]/CEPD[d][1];const I=S.insumos;if(I){const v=I['BRL=X'],k=d.slice(2).replace(/-/g,'');let x=null;I.d.forEach((dd,i)=>{if(dd<=k&&v[i]!=null)x=v[i]});if(x)return x}return null};
const fxSrc=d=>CEPD[d]?'dólar comercial usado pelo Cepea no dia':'dólar comercial do dia, Yahoo Finance';const nyOn=d=>{let v=null;for(const k of KCDK){if(k>d)break;v=KCD[k]}if(v!=null)return v;const c=S.spr.curve[0];return c[1]<=d?c[2]:c[2]};
const nyRS=d=>{const f=fxOn(d);return f?nyOn(d)*1.32276*f:null};
/* troca de contrato em NY: soma dos saltos entre a e b. Preço de a + rolS(a,b) = preço de a no contrato que vale em b, para a variação ser sempre no mesmo contrato */
const ROL=S.rol||{},rolS=(a,b)=>Object.keys(ROL).reduce((t,d)=>d>a&&d<=b?t+ROL[d].salto:t,0);
/* preço de NY corrigido pela inflação dos EUA de cada mês (mês sem inflação publicada usa a última) */
const CPM=S.cpim||{},CPMK=Object.keys(CPM).sort(),CPML=CPMK[CPMK.length-1],kcReal=()=>S.kc.filter(r=>CPM[r[0]]||r[0]>CPML).map(r=>[r[0],r[1]*CPM[CPML]/(CPM[r[0]]||CPM[CPML])]);
/* praça: desde quando o preço está parado (só dias com pregão) e se já passou de 5 dias iguais */
const regPar=o=>{const ds=Object.keys(o||{}).sort().filter(d=>KCD[d]!=null);if(!ds.length)return null;const v=o[ds[ds.length-1]];let i=ds.length-1;while(i>0&&o[ds[i-1]]===v)i--;return {n:ds.length-i,d:ds[i]}};
const dLab=d=>d.slice(8)+'/'+d.slice(5,7);
const cepL=last(S.cep),imfL=last(S.imf),cotL=last(S.cot),cxL=last(S.comex),U=S.usda,uy=i=>U.y0+i;
/* USDA: consumo mundial de 2000/01 e 2001/02 está incompleto na base (só ~27 mi sc, contra ~110 mi depois): fica fora das contas */
{const W=U.World,mx=Math.max(...W.cons);W.cons.forEach((v,i)=>{if(v!=null&&v<0.5*mx){W.cons[i]=null;W.es[i]=null}})}
$('#upd').textContent=`Último dado: Cepea ${ymLab(cepL[0])} · OIC ${ymLab(imfL[0])} · Comex Stat ${ymLab(cxL[0])} · CFTC ${ymLab(cotL[0])} · USDA safra ${uy(U.World.prod.length-1)}/${String(uy(U.World.prod.length)).slice(2)} · Conab custos 2025 · ICE ${(()=>{const k=S.iceo?Object.keys(S.iceo).sort().pop():null;return k?k.slice(8,10)+'/'+MES[+k.slice(5,7)-1]+'/'+k.slice(0,4):'—'})()} · Clima ${(()=>{const k=S.clima['Três Pontas'].obs[1];return k.slice(8,10)+'/'+MES[+k.slice(5,7)-1]+'/'+k.slice(0,4)})()} · Notícias até ${S.news&&S.news.upd?S.news.upd.split('-').reverse().join('/'):'—'}.`;
/* KPIs */
const stu=i=>U.World.es[i]/U.World.cons[i]*100,ni=U.World.prod.length-1;
/* consenso*: arábica do Brasil na próxima safra e o efeito no estoque/consumo mundial */
/* variação anual do arábica do Brasil, fonte a fonte (última estimativa de cada fonte para cada safra) */
const VARF=(()=>{const L={},put=(src,c,d,v)=>{if(v==null)return;const k=src+'|'+c;if(!L[k]||L[k].d<=d)L[k]={d,v}};
 (S.revs||[]).forEach(r=>put({C:'Conab',U:'USDA',S:'StoneX'}[r.h],r.c,r.d,r.v));
 ((S.casas&&S.casas.safra)||[]).forEach(r=>{if(r[4]!=null&&!/Consenso/.test(r[1]))put(r[1].startsWith('USDA')?'USDA':r[1],+r[2].slice(0,4),r[0],r[4])});
 const C=S.conabprod;C.ara.forEach((v,i)=>{const k='Conab|'+(C.y0+i);if(!L[k])L[k]={d:'0000',v}});
 U.Brazil.ara.forEach((v,i)=>{const k='USDA|'+(U.y0+i);if(!L[k])L[k]={d:'0000',v}});
 const est=(src,c)=>L[src+'|'+c]?L[src+'|'+c].v:null,srcs=[...new Set(Object.keys(L).map(k=>k.split('|')[0]))];
 const vr=(src,c)=>{const a=est(src,c),b=est(src,c-1);return a!=null&&b!=null?(a/b-1)*100:null};return {est,vr,srcs}})();
const CASA=(()=>{const C=S.conabprod,ua=y=>U.Brazil.ara[y-U.y0],ca=y=>C.ara[y-C.y0],yl=U.y0+U.Brazil.ara.length-1,u0=ua(yl),VS=VARF.srcs.filter(x=>x!=='USDA').map(x=>[x,VARF.vr(x,yl+1)]).filter(x=>x[1]!=null),vr=VS.length?VS.reduce((t,x)=>t+x[1],0)/VS.length:-13.7,ara=u0*(1+vr/100);
 const Wd=U.World,n=Wd.prod.length-1,X=[],Y=[];for(let i=1;i<=n;i++)if(Wd.cons[i]&&Wd.cons[i-1]){X.push(Wd.prod[i]-Wd.cons[i]);Y.push(Wd.es[i]-Wd.es[i-1])}
 const k=X.length,mx=X.reduce((a,b)=>a+b)/k,my=Y.reduce((a,b)=>a+b)/k;let sxy=0,sxx=0,syy=0;X.forEach((x,i)=>{sxy+=(x-mx)*(Y[i]-my);sxx+=(x-mx)**2;syy+=(Y[i]-my)**2});const b=sxy/sxx,a=my-b*mx,r=sxy/Math.sqrt(sxx*syy);
 const prod=Wd.prod[n]+ara-u0,gc=(Math.pow(Wd.cons[n]/Wd.cons[n-10],0.1)-1)*100,cons=Wd.cons[n]*1.016,es=Wd.es[n]+a+b*(prod-cons);
 return {y:yl+1,ara,u0,vr,gc,src:VS.length?VS.map(x=>x[0]).join(', '):'StoneX',VS,prod,cons,es,stu:es/cons*100,b,a,r,n0:Wd.prod[n],c0:Wd.cons[n],e0:Wd.es[n]}})();
/* ===== Clima → safra → preço: modelo por fase da lavoura, regiões pesadas pela produção de arábica (Conab) ===== */
const CLIMA=(()=>{const CL=S.clima;if(!CL)return null;const R=S.conabprod.reg,w3=k=>{const v=(R[k]||[]).filter(x=>x!=null).slice(-3);return v.length?v.reduce((a,b)=>a+b)/v.length:0};
 const REG=[{n:'Sul de Minas',c:['Três Pontas','Varginha','Guaxupé'],w:w3('Sul de Minas (arábica)')},{n:'Cerrado Mineiro',c:['Patrocínio'],w:w3('Cerrado Mineiro (arábica)')},{n:'Matas de Minas',c:['Manhuaçu'],w:w3('Matas de Minas (arábica)')}].map(r=>({...r,c:r.c.filter(x=>CL[x])})).filter(r=>r.c.length);
 const tw=REG.reduce((t,r)=>t+r.w,0);REG.forEach(r=>r.w/=tw);
 const avgc=(r,f)=>{const v=r.c.map(x=>f(CL[x],x)).filter(x=>x!=null&&isFinite(x));return v.length?v.reduce((a,b)=>a+b)/v.length:null};
 const c0=CL[REG[0].c[0]],od=c0.obs[1],oD=new Date(od+'T12:00:00'),mo=oD.getMonth(),dm=oD.getDate(),dim=new Date(oD.getFullYear(),mo+1,0).getDate(),N=(oD.getFullYear()-(c0.y0||oD.getFullYear()-2))*12+mo;/* posição do mês do último dado: em janeiro o resto do ano ainda é zero */
 const mon=(c,k)=>c.recent[N-k];/* k meses atrás (0 = mês atual parcial) */
 const pctM=(c,ms)=>{let o=0,n=0;ms.forEach(m=>{const k=(mo-m+12)%12;o+=mon(c,k);n+=c.norm[m]*(k===0?dm/dim:1)});return n?o/n*100:null};
 const doy=d=>{const t=new Date(d+'T12:00:00'),j=new Date(t.getFullYear(),0,1,12);return Math.round((t-j)/864e5)+1};
 const soil=x=>{const o=S.solo&&S.solo[x];if(!o)return null;const ds=Object.keys(o.d).sort(),d=ds[ds.length-1],q=o.clim[doy(d)];return q?{v:o.d[d],q,d}:null};
 const f14=c=>{const g=c.det.gfs.reduce((a,b)=>a+b,0),e=c.det.ec.reduce((a,b)=>a+b,0),n=c.fn.slice(0,c.det.gfs.length).reduce((a,b)=>a+b,0);return n?((g+e)/2)/n*100:null};
 const wkN=(c,d)=>{const t=new Date(d+'T12:00:00');let s=0;for(let k=0;k<7;k++){const m=t.getMonth();s+=c.norm[m]/new Date(t.getFullYear(),m+1,0).getDate();t.setDate(t.getDate()+1)}return s};
 const w36=c=>{const W=[...(c.ec46||[]).slice(1,5)];if(!W.length)return null;let o=0,n=0;W.forEach((w,i)=>{const g=c.gefs&&c.gefs[i+1];o+=g?(w[1]+g[1])/2:w[1];n+=wkN(c,w[0])});return n?o/n*100:null};
 const s5=c=>{const M=(c.seas5||[]).filter(r=>/-0[123]$/.test(r[0]));if(!M.length)return null;let o=0,n=0;M.forEach(r=>{o+=r[1];n+=c.norm[+r[0].slice(5,7)-1]});return o/n*100};
 const fase=mo>=8&&mo<=9?'florada':mo>=10||mo===11?'pegamento':mo<=2?'enchimento':mo<=4?'maturação':'colheita';
 const flor=r=>avgc(r,c=>pctM(c,[8,9])),peg=r=>avgc(r,c=>pctM(c,mo===10?[10]:mo===11?[10,11]:[10,11]));
 const so=r=>{const v=r.c.map(soil).filter(Boolean);if(!v.length)return null;const a=v.reduce((t,x)=>t+x.v,0)/v.length,p10=v.reduce((t,x)=>t+x.q[0],0)/v.length,p50=v.reduce((t,x)=>t+x.q[1],0)/v.length,p90=v.reduce((t,x)=>t+x.q[2],0)/v.length;return {a,p10,p50,p90,d:v[0].d}};
 const sF=p=>p==null?0:p<70?-2:p<85?-1:p<=140?1:p<=180?0:-1,sP=p=>p==null?0:p<60?-2:p<80?-1:p<=140?1:0,sS=o=>!o?0:o.a<o.p10?(mo<=2||mo>=10?-2:-1):0,s14=p=>p==null?0:p<50?-1:0,sW=p=>p==null?0:p<60?-1:0,sSe=p=>p==null?0:p<80?-0.5:0;
 const ROWS=REG.map(r=>{const v={flor:flor(r),peg:peg(r),so:so(r),f14:avgc(r,f14),w36:avgc(r,w36),s5:avgc(r,s5)};const g={flor:sF(v.flor),peg:sP(v.peg),so:sS(v.so),f14:s14(v.f14),w36:sW(v.w36),s5:sSe(v.s5)};return {...r,v,g,tot:Object.values(g).reduce((a,b)=>a+b,0)}});
 const wsum=k=>ROWS.reduce((t,r)=>t+r.w*r.g[k],0),wv=k=>ROWS.reduce((t,r)=>t+r.w*(k==='so'?(r.v.so?(r.v.so.a-r.v.so.p50)/(r.v.so.p90-r.v.so.p10)*100:0):(r.v[k]??100)),0);
 const oni=S.analog?S.analog.oni_now:null,en=oni!=null&&oni>=1.5?-1:0;
 const tot=ROWS.reduce((t,r)=>t+r.w*r.tot,0)+en,lab=tot<=-2?'abaixo do normal':tot<=-1?'levemente abaixo do normal':tot<1?'normal':tot<2?'levemente acima do normal':'acima do normal',sig=tot<=-1?-1:tot>=1?1:0;
 return {REG,ROWS,wsum,wv,en,oni,tot,lab,sig,fase,od,mo}})();window.CLIMA=CLIMA;
/* prazos do viés: curto = 3 meses à frente; médio = próxima colheita */
const PRAZO=(()=>{const D=Object.keys(S.kcd).sort().pop(),y=+D.slice(0,4),m=+D.slice(5,7)-1,q=m+3;return {c:['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][q%12]+' de '+(y+Math.floor(q/12)),m:m>=6?y+1:y}})();
document.querySelectorAll('[data-prazo]').forEach(e=>{e.textContent=PRAZO[e.dataset.prazo]});
/* motivos do viés de clima, tirados dos próprios sinais (nada fixo) */
const LISTA=a=>a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a.join('');
const CLMOT=(()=>{if(!CLIMA)return null;const K=CLIMA,q=k=>LISTA(K.ROWS.filter(r=>r.g[k]<0).map(r=>r.n)),con=[],pro=[];
 const fc=LISTA(K.ROWS.filter(r=>r.g.flor<0&&r.v.flor>140).map(r=>r.n)),fs=LISTA(K.ROWS.filter(r=>r.g.flor<0&&r.v.flor<=140).map(r=>r.n));
 if(fc)con.push(`florada em várias ondas pelo excesso de chuva em set–out (${fc})`);if(fs)con.push(`falta de chuva na florada (${fs})`);
 if(q('peg'))con.push(`pouca chuva no pegamento (${q('peg')})`);if(q('so'))con.push(`solo seco para a época (${q('so')})`);
 if(q('f14'))con.push(`previsão seca nos próximos 14 dias (${q('f14')})`);if(q('w36'))con.push(`previsão seca nas semanas 3 a 6 (${q('w36')})`);if(q('s5'))con.push(`previsão seca para jan–mar (${q('s5')})`);
 if(K.en<0)con.push('risco de calor e veranico do El Niño forte');
 if(K.wsum('flor')>0)pro.push('chuva boa na florada');if(K.wsum('peg')>0)pro.push('chuva boa no pegamento');if(!q('so')&&K.ROWS.some(r=>r.v.so))pro.push('solo com água dentro ou acima do normal');
 return {con,pro}})();
/* chuva dos últimos 7 dias, média das cidades: [mm, % do normal, cidade mais seca, cidade mais chuvosa] */
const CH7=(ks=>{const v=ks.map(k=>S.clima[k].obs[2]),m=+S.clima[ks[0]].obs[1].slice(5,7)-1,n=ks.map(k=>S.clima[k].norm[m]/30.4*7),a=x=>x.reduce((p,q)=>p+q,0)/x.length;return {mm:a(v),n:a(n),p:a(v)/a(n)*100,lo:Math.min(...v),hi:Math.max(...v)}});
const CORR=(a,b)=>{const n=a.length,x=a.reduce((p,q)=>p+q,0)/n,y=b.reduce((p,q)=>p+q,0)/n;let u=0,v=0,w=0;for(let i=0;i<n;i++){u+=(a[i]-x)*(b[i]-y);v+=(a[i]-x)**2;w+=(b[i]-y)**2}return u/Math.sqrt(v*w)};
const sgn2=v=>(v<0?'−':'+')+nf(Math.abs(v),2);
const casaTxt=`Consenso* para ${CASA.y}/${String(CASA.y+1).slice(2)}: produção mundial de ${nf(CASA.prod,1)} mi sc (a de ${CASA.y-1}/${String(CASA.y).slice(2)} com o arábica do Brasil trocado pelo consenso*, ${nf(CASA.ara,1)} mi sc no lugar de ${nf(CASA.u0,1)}; demais origens iguais), consumo de ${nf(CASA.cons,1)} mi sc (+1,6% ao ano, hipótese da casa; a média dos últimos 10 anos foi de ${nf(CASA.gc,1)}%) e estoque final de ${nf(CASA.es,1)} mi sc. O estoque sai da regra histórica do USDA: cada 1 saca de sobra (produção − consumo) vira ${nf(CASA.b,2)} saca a mais de estoque, com um desconto fixo de ${nf(-CASA.a,1)} mi sc por ano (correlação de ${nf(CASA.r,2)}). Resultado: ${nf(CASA.stu,1)}% de estoque ÷ consumo.`;
const crop12=(()=>{let s=0;for(const r of S.comex.slice(-12))s+=r[1];return s})();
$('#kpis').innerHTML=[
 ['precos',brl(cepL[1])+'/sc',`arábica no Brasil (indicador Cepea, saca de 60 kg), média de ${ymLab(cepL[0])}${cepL===last(S.cep)?' até agora':''}`],
 ['curva',nf(last(S.kc)[1],0)+' ¢/lb',`arábica na bolsa de NY (1º vencimento, US¢ por libra-peso), média de ${ymLab(last(S.kc)[0])}`],
 ['decomp',(()=>{const a=S.aov&&S.aov.fx;if(a&&a.p)return 'R$ '+nf(a.p,2);const I=S.insumos,v=I&&I['BRL=X'].filter(x=>x!=null);return v&&v.length?'R$ '+nf(last(v),2):'—'})(),(()=>{const a=S.aov&&S.aov.fx;const t=a&&a.t?new Date(a.t*1000-3*36e5).toISOString():null;return `dólar comercial (R$ por US$)${t?`, ${t.slice(8,10)}/${t.slice(5,7)} às ${t.slice(11,16)} (Brasília)`:''}; Yahoo Finance, atualiza a cada 15 min no pregão`})()],
 ['diferencial',brl(cepL[1]-cepL[2])+'/sc',`diferencial arábica − conilon no Brasil (Cepea, R$ por saca), ${ymLab(cepL[0])}`],
 ['stu',nf(stu(ni),1)+'%',`estoque final ÷ consumo mundial, safra ${uy(ni)}/${String(uy(ni+1)).slice(2)} (USDA); ${nf(stu(ni-1),1)}% na safra anterior; ${nf(CASA.stu,1)}% em ${CASA.y}/${String(CASA.y+1).slice(2)} pelo consenso*`],
 ['estoques',nf(last(S.iceh)[1]/1000,0)+' mil sc',`sacas em estoque certificado na ICE no fim de ${ymLab(last(S.iceh)[0])}; eram ${nf(S.iceh[S.iceh.length-13][1]/1000,0)} mil um ano antes`],
 ['export',nf(crop12/1000,1)+' mi sc',`sacas de café verde exportadas pelo Brasil nos últimos 12 meses (Comex Stat)`],
 ['comerc',nf(last(S.com.pts)[1])+'%',`da safra ${S.com.atual} vendida pelos produtores até ${last(S.com.pts)[0]} (Safras); média de 5 anos: ${last(S.com.pts)[3]}%`]
].map(k=>`<a class="kpi" href="#${k[0]}"><b>${k[1]}</b><span>${k[2]}</span><span class="go">Ver no gráfico →</span></a>`).join('');
/* relatórios */
const REP=[
 ['nov/2026 (dados de out/2026)','OIC (ICO), Coffee Market Report','https://www.ico.org/documents/cy2026-27/cmr-1026-e.pdf',['Indicador composto da OIC em 261,26 ¢/lb na média de outubro (−0,3%); Naturais Brasileiros a 294,49 ¢ (+1,5%), Robustas a 164,19 ¢ (−2,0%).','Diferenciais: Suaves Colombianos − Naturais Brasileiros em 63,4 ¢ (−3,9%); Naturais Brasileiros − Robustas em 130,3 ¢ (+6,2%); arbitragem NY − Londres em 132,5 ¢ (+4,9%).','Estoque certificado em NY de 0,23 milhão de sacas no fim de outubro, o menor desde jan/2002; em Londres (robusta), 1,13 milhão, o maior desde jul/2025.','Ano-cafeeiro 2025/26 (out–set): exportação de café verde de 123,9 milhões de sacas (+1,3%); robustas já são 40,4% do total (50,1 milhões, +12,3%), Naturais Brasileiros caíram 11%.','Balanço 2025/26: produção de 183,6 milhões de sacas (arábica 104,4; robusta 79,2) contra consumo de 180,6 milhões, superávit de 3,0 milhões.']],
 ['04/dez/2026','Safras & Mercado, boletim semanal','https://www.noticiasagricolas.com.br/noticias/cafe/',['NY (março/27) fechou a semana em 271,80 ¢/lb, alta de 1,3%. Dólar a R$ 5,68.','Estoque certificado da ICE em 309,6 mil sacas em 2/dez, 66% acima da mínima de 27 anos (186,4 mil em 16/nov); 207,5 mil são de café brasileiro e 269,5 mil sacas aguardam classificação.','Adido do USDA cortou a exportação da Colômbia em 2026/27 de 12,2 para 11,5 milhões de sacas; Índia revisada para 6,33 milhões.','Robusta: Londres (jan/27) a US$ 2.920/t; Vietnã com cerca de 1/3 colhido e exportação de jan–nov de 27,8 milhões (+18%). Fundos com a maior posição vendida em Londres em quase 4 anos.','Físico: Sul de Minas bebida boa a R$ 1.710 por saca.']],
 ['04/dez/2026','Bloomberg Línea (StoneX, Bloomberg Intelligence, OIC)','https://www.bloomberglinea.com.br/',['Chuva em excesso e falta de sol prejudicaram a florada no Sul de Minas e na Zona da Mata; a florada veio em várias ondas, o que deixa a maturação desigual na colheita de 2027.','StoneX projeta arábica 2027 do Brasil em 44,7 milhões de sacas (−14%), ano de baixa da bienalidade somado ao clima.','Consultores estimam que até 60% das áreas afetadas podem perder metade do potencial.','A OIC alerta para uma safra 2027 complicada com estoques mundiais perto da mínima desde 1999.']],
 ['04/dez/2026','Cepea, indicador diário','https://www.cepea.org.br/br/indicador/cafe.aspx',['Arábica tipo 6 a R$ 1.616,84 por saca (−0,5% no dia, 3ª queda seguida, −2,3% em dezembro).','Robusta a R$ 871,58; o diferencial arábica − robusta segue perto de R$ 750 por saca.']],
 ['19/nov/2026','Hedgepoint Global Markets (via Revista Cultivar)','https://revistacultivar.com.br/noticias/mercado-de-cafe-desacelera-com-aumento-da-pressao-da-oferta',['Mercado em desaceleração com mais oferta: exportação recorde do Brasil em outubro e colheita do robusta no Vietnã (30,5 mi sacas) acelerando até o início de dezembro.','Estoques certificados de arábica na ICE seguem historicamente baixos, mas sobem com a chegada do café brasileiro; mais de 100 mil sacas aguardavam classificação.','Fundos aumentaram as posições vendidas líquidas no arábica e no robusta.','O tamanho da safra brasileira 2027/28 é o principal fator para o preço: arábica deve ser menor pela bienalidade, com floração irregular. Viés de baixa no curto e médio prazo.']],
 ['11/nov/2026','Cecafé, relatório mensal de exportações','https://revistacultivar.com.br/noticias/brasil-exporta-recorde-de-5-3-milhoes-de-sacas-de-cafe-em-outubro',['Outubro de 2026: recorde mensal de 5,33 milhões de sacas (+28,4% sobre out/2025) e receita de US$ 1,79 bilhão.','Ano-safra 2026/27 (jul a out): 16,6 milhões de sacas, +19,7%.','Conilon e robusta já são 17,6% do volume exportado no ano (eram menos de 11%); preço médio de US$ 345,64 por saca, 9,5% abaixo de 2025.','Embarques aos EUA subiram 119% em outubro depois do fim da sobretaxa ao café brasileiro.']],
 ['24/set/2026','Conab, 3º levantamento da safra 2026','https://agenciagov.ebc.com.br/noticias/202609/producao-de-cafe-e-estimada-em-67-6-milhoes-de-sacas-influenciada-por-bienalidade-positiva-em-2026',['Safra 2026 de 67,6 milhões de sacas, a maior da série (+19,6%); produtividade de 34,6 sacas por hectare (+13,8%).','Arábica: 48,2 milhões de sacas (+34,8%), puxado pela bienalidade positiva. Minas Gerais: 35,0 milhões; Sul e Centro-Oeste de Minas: 15,9 milhões.','Conilon: 19,4 milhões (−6,6%), com quebra no Espírito Santo por floração irregular.']],
 ['10/set/2026','Safras & Mercado, comercialização','https://www.canalrural.com.br/agricultura/vendas-da-safra-26-27-de-cafe-alcancam-41-mas-seguem-muito-abaixo-da-media',['41% da safra 2026/27 vendida, contra 46% um ano antes e 53% na média de 5 anos. Arábica: 38% (média 49%).','Produtor segura o café; mercado invertido (safra futura mais barata que o físico) desestimula a venda antecipada.']],
 ['jun/2026','USDA, Coffee: World Markets and Trade','https://apps.fas.usda.gov/psdonline/circulars/coffee.pdf',['Produção mundial 2026/27 estimada em 189,7 milhões de sacas, recorde; Brasil 71,9 milhões (arábica 47,5).','Estoque final mundial de 26,3 milhões de sacas, só 14,6% do consumo, ainda perto da mínima histórica de 2024/25.','Próxima revisão em meados de dezembro de 2026.']]
];
/* resumo é uma foto da data do relatório: quando o painel já tem dado mais novo, avisa no próprio cartão */
{const add=(re,t)=>{const r=REP.find(x=>re.test(x[1]));if(r&&t)r[3].push('Dado mais novo no painel: '+t)};
 const o=last(S.ico);if(o[0]>'202610')add(/^OIC/,`${ymLab(o[0])}: composto ${nf(o[1],2)} ¢/lb, Naturais Brasileiros ${nf(o[4],2)} ¢, Robustas ${nf(o[5],2)} ¢.`);
 const p=last(S.com.pts);if(p[0]!=='10/set')add(/comercialização/,`${p[1]}% vendida até ${p[0]}, contra ${p[2]}% um ano antes e ${p[3]}% na média de 5 anos.`);
 const cd=Object.keys(CEPD).sort().pop(),cr=S.cepr&&S.cepr[cd];if(cd>'2026-12-04')add(/^Cepea/,`arábica a R$ ${nf(CEPD[cd][0],2)} em ${cd.split('-').reverse().join('/')}${cr?`; diferencial arábica − robusta de R$ ${nf(CEPD[cd][0]-cr[0],0)}`:''}.`); /* data fixa ok */
 const nd=KCDK[KCDK.length-1],ih=last(S.iceh);if(nd>'2026-12-04')add(/boletim semanal/,`NY a ${nf(KCD[nd],2)} ¢/lb em ${nd.split('-').reverse().join('/')}; estoque certificado da ICE em ${nf(ih[1]/1000,1)} mil sacas.`); /* data fixa ok */
 const W=U.World,i=2026-U.y0;if(W.prod[i]!=null&&Math.abs(W.prod[i]-189.7)>0.05)add(/^USDA/,`o USDA já revisou 2026/27: produção mundial de ${nf(W.prod[i],1)} milhões, Brasil ${nf(U.Brazil.prod[i],1)} milhões (arábica ${nf(U.Brazil.ara[i],1)}) e estoque final de ${nf(W.es[i],1)} milhões (${nf(W.es[i]/W.cons[i]*100,1)}% do consumo).`)}
$('#rep').innerHTML=REP.map(r=>`<div class="card" style="margin:0 0 12px"><b>${esc(r[1])}</b> <span class="note">· ${esc(r[0])} · <a href="${r[2]}">${r[2].endsWith('/')?'site da fonte':'original'}</a></span><ul style="margin:6px 0 0;padding-left:18px">${r[3].map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')+'<p class="note">Resumos feitos a partir dos textos públicos; não substituem a leitura dos originais.</p>';
/* preços */
let pp=0;const LB=132.276;const KC=Object.fromEntries(S.kc);
let ppf=0;
function drawP1D(){const CR=S.cepr||{},VR=Object.fromEntries(regSer('Varginha')),dl=d=>d.split('-').reverse().join('/'),xl=d=>MES[+d.slice(5,7)-1]+'/'+d.slice(2,4);
 let xs,series,tf,yf=v=>nf(v),unit;
 const cd=Object.keys(CEPD).sort();
 if(pp===0){xs=cd;series=[{v:xs.map(d=>CEPD[d][0]),c:C1},{v:xs.map(d=>CR[d]?CR[d][0]:null),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea)'],[C2,'Robusta/conilon (Cepea)']]);unit='R$ por saca de 60 kg';
  tf=i=>{const d=xs[i];return `<b>${dl(d)}</b><br>Arábica Cepea: ${brl(CEPD[d][0])}/sc${CR[d]?`<br>Conilon Cepea: ${brl(CR[d][0])}/sc`:''}`}}
 else if(pp===1){xs=cd;series=[{v:xs.map(d=>CEPD[d][1]),c:C1},{v:xs.map(d=>CR[d]?CR[d][1]:null),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea, US$)'],[C2,'Robusta/conilon (Cepea, US$)']]);unit='US$ por saca de 60 kg';
  tf=i=>{const d=xs[i];return `<b>${dl(d)}</b><br>Arábica: US$ ${nf(CEPD[d][1])}/sc${CR[d]?`<br>Conilon: US$ ${nf(CR[d][1])}/sc`:''}`}}
 else if(pp===2){xs=KCDK;series=[{v:xs.map(d=>KCD[d]),c:C1}];leg('#lgp',[[C1,'NY contrato C (ICE, 1º vencimento, fechamento do dia)']]);unit='US¢ por libra-peso';
  tf=i=>`<b>${dl(xs[i])}</b><br>NY: ${nf(KCD[xs[i]],2)} US¢/lb (US$ ${nf(KCD[xs[i]]*LB/100)}/saca)`}
 else if(pp===3){xs=cd;series=[{v:xs.map(d=>CEPD[d][0]/CEPD[d][1]),c:CM}];yf=v=>nf(v,2);leg('#lgp',[[CM,'R$ por US$ (dólar usado pelo Cepea no dia)']]);unit='R$ por US$';
  tf=i=>`<b>${dl(xs[i])}</b><br>R$ ${nf(CEPD[xs[i]][0]/CEPD[xs[i]][1],3)} por dólar`}
 else{xs=cd.filter(d=>nyOn(d));const ct=d=>CEPD[d][1]/LB*100,bs=xs.map(d=>ct(d)-nyOn(d)),bp=xs.map(d=>(ct(d)/nyOn(d)-1)*100);
  if(pp===4){series=[{v:bs,c:C1}];leg('#lgp',[[C1,'Diferencial = Cepea arábica (US¢/lb) − NY contrato C, no dia']]);unit='US¢ por libra-peso';tf=i=>`<b>${dl(xs[i])}</b><br>Diferencial: ${nf(bs[i],1)} US¢/lb (US$ ${nf(bs[i]*LB/100)}/saca)<br>Cepea: ${nf(ct(xs[i]),1)} US¢/lb · NY: ${nf(nyOn(xs[i]),1)} US¢/lb`}
  else{const av=bp.reduce((s,v)=>s+v,0)/bp.length;series=[{v:bp.map(()=>av),c:CM,dash:1,w:1.5},{v:bp,c:C1}];yf=v=>nf(v)+'%';leg('#lgp',[[C1,'Diferencial em % de NY, no dia'],[CM,`Média do período diário (${nf(av,1)}%)`,1]]);unit='% sobre o preço de NY';tf=i=>`<b>${dl(xs[i])}</b><br>Diferencial: ${nf(bp[i],1)}% de NY<br>Cepea: ${nf(ct(xs[i]),1)} US¢/lb · NY: ${nf(nyOn(xs[i]),1)} US¢/lb`}}
 chart($('#p1 svg'),{xs,series,unit,nomean:1,yfmt:yf,xlab:xl,tipf:tf});}
function drawP1(){if(ppf)return drawP1D();let A,xs,series,yf=v=>nf(v),tf;
 if(pp===0){A=S.cep;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]),c:C1},{v:A.map(r=>r[2]),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea)'],[C2,'Robusta/conilon (Cepea)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Arábica: ${brl(A[i][1])}<br>Conilon: ${A[i][2]?brl(A[i][2]):'—'}`}
 else if(pp===1){A=S.cep;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[3]),c:C1},{v:A.map(r=>r[4]),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea, US$)'],[C2,'Robusta/conilon (Cepea, US$)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Arábica: US$ ${nf(A[i][3])}<br>Conilon: US$ ${nf(A[i][4])}`}
 else if(pp===2){A=S.imf;xs=S.kc.map(r=>r[0]);const im=Object.fromEntries(A.map(r=>[r[0],r]));series=[{v:xs.map(x=>KC[x]),c:C1},{v:xs.map(x=>im[x]?.[1]??null),c:C3,dash:1},{v:xs.map(x=>im[x]?.[2]??null),c:C2}];leg('#lgp',[[C1,'NY contrato C (ICE, 1º vencimento)'],[C3,'Arábica outros suaves (OIC)',1],[C2,'Robusta (OIC, ≈ Londres)']]);tf=i=>{const x=xs[i],r=im[x];return `<b>${ymLab(x)}</b><br>NY: ${nf(KC[x],1)}¢/lb (US$ ${nf(KC[x]*LB/100)}/saca)<br>Outros suaves: ${r?nf(r[1],1)+'¢':'—'}<br>Robusta: ${r?nf(r[2],1)+'¢/lb (US$ '+nf(r[2]*22.046)+'/t)':'—'}`}}
 else if(pp===3){A=S.imf;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[3]),c:CM}];yf=v=>nf(v,1);leg('#lgp',[[CM,'R$ por US$ (média mensal)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>R$ ${nf(A[i][3],2)} por dólar`}
 else if(pp===5){A=S.cep.filter(r=>KC[r[0]]);xs=A.map(r=>r[0]);const bp=A.map(r=>(r[3]/LB*100/KC[r[0]]-1)*100),av=bp.reduce((s,v)=>s+v,0)/bp.length;series=[{v:bp.map(()=>av),c:CM,dash:1,w:1.5},{v:bp,c:C1}];yf=v=>nf(v)+'%';leg('#lgp',[[C1,'Diferencial em % de NY'],[CM,`Média desde 2000 (${nf(av,1)}%)`,1]]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${nf(bp[i],1)}% de NY<br>Cepea: ${nf(A[i][3]/LB*100,1)}¢/lb · NY: ${nf(KC[xs[i]],1)}¢/lb<br>Média desde 2000: ${nf(av,1)}%`}
 else{A=S.cep.filter(r=>KC[r[0]]);xs=A.map(r=>r[0]);const bs=A.map(r=>r[3]/LB*100-KC[r[0]]);series=[{v:bs,c:C1}];leg('#lgp',[[C1,'Diferencial = Cepea arábica (US¢/lb) − NY contrato C']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${nf(bs[i],1)}¢/lb (US$ ${nf(bs[i]*LB/100)}/saca)<br>Cepea: ${nf(A[i][3]/LB*100,1)}¢/lb · NY: ${nf(KC[xs[i]],1)}¢/lb`}
 chart($('#p1 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:tf});}
watch('#p1',drawP1);group('pp',v=>{pp=+v;drawP1()});group('ppf',v=>{ppf=+v;drawP1()});
/* diferencial */
let df=0,dff=0;function drawP2(){let A,xs,series,tf,yf=v=>nf(v);
 if(dff&&df!==1){const CR=S.cepr||{},ds=Object.keys(CEPD).filter(d=>CR[d]).sort(),dl=d=>d.split('-').reverse().join('/');
  if(df===0){series=[{v:ds.map(d=>CEPD[d][0]-CR[d][0]),c:C1}];leg('#lgd',[[C1,'Arábica − conilon, R$/saca (Cepea, no dia)']]);tf=i=>{const d=ds[i];return `<b>${dl(d)}</b><br>Diferencial: ${brl(CEPD[d][0]-CR[d][0])}/saca<br>Arábica ${brl(CEPD[d][0])} · conilon ${brl(CR[d][0])}`}}
  else{series=[{v:ds.map(d=>CEPD[d][0]/CR[d][0]),c:C1}];yf=v=>nf(v,2);leg('#lgd',[[C1,'Brasil (Cepea, no dia)']]);tf=i=>`<b>${dl(ds[i])}</b><br>Arábica vale ${nf(CEPD[ds[i]][0]/CR[ds[i]][0],2)} vezes o conilon`}
  return chart($('#p2 svg'),{xs:ds,series,nomean:1,yfmt:yf,xlab:d=>MES[+d.slice(5,7)-1]+'/'+d.slice(2,4),tipf:tf});}
 if(df===0){A=S.cep.filter(r=>r[2]);xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]-r[2]),c:C1}];leg('#lgd',[[C1,'Arábica − conilon, R$/saca (Cepea)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${brl(A[i][1]-A[i][2])}/saca<br>Arábica ${brl(A[i][1])} · conilon ${brl(A[i][2])}`}
 else if(df===1){A=S.imf;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]-r[2]),c:C2}];leg('#lgd',[[C2,'Outros suaves − robusta, US¢/lb (OIC)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${nf(A[i][1]-A[i][2],1)}¢/lb (US$ ${nf((A[i][1]-A[i][2])*LB/100)}/saca)`}
 else {const B=S.cep.filter(r=>r[2]),I=S.imf;xs=I.map(r=>r[0]);const bm=Object.fromEntries(B.map(r=>[r[0],r[1]/r[2]]));series=[{v:xs.map(x=>bm[x]??null),c:C1},{v:I.map(r=>r[1]/r[2]),c:C2}];yf=v=>nf(v,1);leg('#lgd',[[C1,'Brasil (Cepea)'],[C2,'Internacional (OIC)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Brasil: ${bm[xs[i]]?nf(bm[xs[i]],2):'—'}×<br>Internacional: ${nf(I[i][1]/I[i][2],2)}×`}
 chart($('#p2 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:tf});}
watch('#p2',drawP2);group('df',v=>{df=+v;drawP2()});group('dff',v=>{dff=+v;drawP2()});
/* mundo */
const YS=U.World.prod.map((_,i)=>uy(i)),sy=y=>`${y}/${String(y+1).slice(2)}`+(y===uy(ni)?' (projeção)':y===uy(ni-1)?' (estimativa)':'');
let wm=0;function drawW1(){const W=wm<2?U.World:U.Brazil;let series,tf,lab=wm<2?'Mundo':'Brasil';const n=YS.length-1,dA=CASA.ara-CASA.u0,XS=[...YS,CASA.y],ext=v=>[...v,null],prj=(v,p)=>[...YS.map((_,i)=>i===n?v[n]:null),p],cy=sy(CASA.y).replace(/ \(.*\)/,'')+' (consenso*)',isP=i=>i>n;
 if(wm===2){const pp=W.prod[n]+dA;leg('#lgw',[[C3,'Consumo interno (barra)'],[C2,'Exportação (barra)'],[C1,'Produção (linha)'],['var(--cherry)','Produção pelo consenso*',1]]);chart($('#w1 svg'),{xs:XS,bars:[{v:ext(W.cons),c:C3},{v:ext(W.exp),c:C2}],series:[{v:ext(W.prod),c:C1,dots:3,w:2.6},{v:prj(W.prod,pp),c:'var(--cherry)',dots:5,dash:1,w:2.4}],nomean:1,yfmt:v=>nf(v),xlab:y=>String(y),tipf:i=>isP(i)?`<b>Brasil ${cy}</b><br>Produção: ${nf(pp,1)} mi sc (arábica ${nf(CASA.ara,1)} pelo consenso*; conilon igual ao USDA de ${sy(YS[n]).replace(/ \(.*\)/,'')})`:`<b>Brasil ${sy(YS[i])}</b> (mi sacas)<br>Produção: ${nf(W.prod[i],1)}<br>Demanda: ${nf(W.cons[i]+W.exp[i],1)}<br>· consumo interno ${nf(W.cons[i],1)}<br>· exportação ${nf(W.exp[i],1)}<br>Produção − demanda: ${nf(W.prod[i]-W.cons[i]-W.exp[i],1)}`});return}
 if(wm===0){series=[{v:ext(W.prod),c:C1,dots:3},{v:ext(W.cons),c:C2,dots:3},{v:prj(W.prod,CASA.prod),c:C1,dots:5,dash:1},{v:prj(W.cons,CASA.cons),c:C2,dots:5,dash:1}];leg('#lgw',[[C1,'Produção'],[C2,'Consumo'],['var(--mute)','Tracejado: consenso* para a próxima safra',1]]);tf=i=>isP(i)?`<b>Mundo ${cy}</b><br>Produção: ${nf(CASA.prod,1)} mi sc<br>Consumo: ${nf(CASA.cons,1)} mi sc (+1,6%)<br>Saldo: ${nf(CASA.prod-CASA.cons,1)} mi sc`:`<b>${lab} ${sy(YS[i])}</b><br>Produção: ${nf(W.prod[i],1)} mi sc<br>Consumo: ${W.cons[i]?nf(W.cons[i],1):'—'} mi sc<br>Saldo: ${W.cons[i]?nf(W.prod[i]-W.cons[i],1):'—'} mi sc`}
 else{const pa=wm===1?W.ara[n]+dA:CASA.ara;series=[{v:ext(W.ara),c:C1,dots:3},{v:ext(W.rob),c:C2,dots:3},{v:prj(W.ara,pa),c:C1,dots:5,dash:1},{v:prj(W.rob,W.rob[n]),c:C2,dots:5,dash:1}];leg('#lgw',[[C1,'Arábica'],[C2,'Robusta/conilon'],['var(--mute)','Tracejado: consenso* para a próxima safra (robusta mantida)',1]]);tf=i=>isP(i)?`<b>${lab} ${cy}</b><br>Arábica: ${nf(pa,1)} mi sc<br>Robusta: ${nf(W.rob[n],1)} mi sc (mantida)`:`<b>${lab} ${sy(YS[i])}</b><br>Arábica: ${nf(W.ara[i],1)} mi sc<br>Robusta: ${nf(W.rob[i],1)} mi sc`}
 chart($('#w1 svg'),{xs:XS,series,yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:tf});}
watch('#w1',drawW1);group('wm',v=>{wm=+v;drawW1()});
/* crescimento anual do consumo (USDA): mundo e Brasil */
if($('#cg1')){const gW=U.World.cons.map((v,i)=>i&&U.World.cons[i-1]>50?+((v/U.World.cons[i-1]-1)*100).toFixed(2):null),gB=U.Brazil.cons.map((v,i)=>i&&U.Brazil.cons[i-1]>0?+((v/U.Brazil.cons[i-1]-1)*100).toFixed(2):null);
 const i0=gW.findIndex(v=>v!=null),XS=YS.slice(i0),W=gW.slice(i0),B=gB.slice(i0),av=(a,k)=>{const x=a.slice(-k).filter(v=>v!=null);return x.reduce((s,v)=>s+v,0)/x.length};
 leg('#lgcg',[[C1,'Mundo'],[C2,'Brasil']]);
 const draw=()=>chart($('#cg1 svg'),{xs:XS,series:[{v:W,c:C1,dots:3,w:2.4},{v:B,c:C2,dots:3,w:2}],yfmt:v=>nf(v,1)+'%',xlab:y=>String(y),nomean:1,tipf:i=>`<b>Safra ${sy(XS[i])}</b><br>Mundo: ${W[i]==null?'—':(W[i]>=0?'+':'')+nf(W[i],1)+'%'} (${nf(U.World.cons[i+i0],1)} mi sc)<br>Brasil: ${B[i]==null?'—':(B[i]>=0?'+':'')+nf(B[i],1)+'%'} (${nf(U.Brazil.cons[i+i0],1)} mi sc)`});
 watch('#cg1',draw);
 const cw=(a,b)=>(Math.pow(a[a.length-1]/a[a.length-1-b],1/b)-1)*100;
 $('#cgn').innerHTML=`Média por ano nos últimos 10 anos-safra: mundo ${nf(cw(U.World.cons,10),1)}%, Brasil ${nf(cw(U.Brazil.cons,10),1)}%. Nos últimos 5: mundo ${nf(cw(U.World.cons,5),1)}%, Brasil ${nf(cw(U.Brazil.cons,5),1)}%. Ano a ano o número oscila bastante (revisões do USDA e estoque guardado entram na conta); para tendência, olhe a média de vários anos. O último ano é estimativa ou projeção do USDA. Fonte: USDA FAS, PSD Online (consumo doméstico; ano-safra de cada país). Os anos 2000/01 e 2001/02 do consumo mundial vêm incompletos no PSD e ficam fora.`}

const STU=YS.map((y,i)=>U.World.cons[i]?U.World.es[i]/U.World.cons[i]*100:null),BSTU=YS.map((y,i)=>U.Brazil.es[i]/(U.Brazil.cons[i]+U.Brazil.exp[i])*100);
watch('#w2',()=>chart($('#w2 svg'),{xs:[...YS,CASA.y],series:[{v:[...STU,null],c:C1,dots:3},{v:[...BSTU,null],c:C2,dots:3},{v:[...YS.map((y,i)=>i===YS.length-1?STU[i]:null),CASA.stu],c:'var(--cherry)',dots:5,dash:1,w:2.4}],yfmt:v=>v+'%',ymin:0,xlab:y=>String(y),tipf:i=>i>=YS.length?`<b>${CASA.y}/${String(CASA.y+1).slice(2)}: consenso*</b><br>Mundo: ${nf(CASA.stu,1)}% (estoque ${nf(CASA.es,1)} mi sc)<br>Arábica do Brasil: ${nf(CASA.ara,1)} mi sc`:`<b>${sy(YS[i])}</b><br>Mundo: ${STU[i]?nf(STU[i],1)+'%':'—'} (estoque ${nf(U.World.es[i],1)} mi sc)<br>Brasil: ${nf(BSTU[i],1)}% (estoque ${nf(U.Brazil.es[i],1)} mi sc)`}));
/* estoque/consumo x preço */
const cyAvg=(map,y,m0)=>{const v=[];for(let k=0;k<12;k++){const m=(m0-1+k)%12+1,yy=m>=m0?y:y+1;const x=map[`${yy}${String(m).padStart(2,'0')}`];if(x!=null)v.push(x)}return v.length>=3?v.reduce((a,b)=>a+b)/v.length:null};
const CEPU=Object.fromEntries(S.cep.map(r=>[r[0],r[3]]));
const corr=(p)=>{const n=p.length,mx=p.reduce((a,q)=>a+q[0],0)/n,my=p.reduce((a,q)=>a+q[1],0)/n;let sxy=0,sx=0,sy2=0;p.forEach(q=>{sxy+=(q[0]-mx)*(q[1]-my);sx+=(q[0]-mx)**2;sy2+=(q[1]-my)**2});return sxy/Math.sqrt(sx*sy2)};
let su=0;function drawS1(){const svg=$('#s1 svg'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const m={l:54,r:20,t:14,b:42};
 const CPI=S.cpi,cref=CPI['2026'],real=(y)=>{const p=cyAvg(KC,y,10);return p!=null&&CPI[y]?p*cref/CPI[y]:null};
 const pts=su===3?YS.map((y,i)=>{if(!i||STU[i]==null||STU[i-1]==null)return null;const p=real(y),q=real(y-1);return p&&q?[STU[i]-STU[i-1],Math.log(p/q)*100,y]:null}).filter(Boolean)
  :YS.map((y,i)=>{const x=su===1?BSTU[i]:STU[i],p=su===1?cyAvg(CEPU,y,7):su===2?real(y):cyAvg(KC,y,10);return x!=null&&p!=null?[x,p,y]:null}).filter(Boolean);
 const xs=pts.map(p=>p[0]),ps=pts.map(p=>p[1]);const xst=su===3?2:5,x0=su===3?Math.floor(Math.min(...xs)/xst)*xst:0,x1=Math.ceil(Math.max(...xs)/xst)*xst,st=niceStep(Math.max(...ps)-Math.min(0,...ps)),y0=su===3?Math.floor(Math.min(...ps)/st)*st:0,y1=Math.ceil(Math.max(...ps)*1.05/st)*st;
 const X=v=>m.l+(W-m.l-m.r)*(v-x0)/(x1-x0),Y=v=>m.t+(H-m.t-m.b)*(1-(v-y0)/(y1-y0));let s='';
 for(let v=y0;v<=y1+1e-9;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-9&&su===3?'style="stroke:var(--mute)" stroke-width="2"':''}/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${nf(v)}${su===3?'%':''}</text>`;
 for(let v=x0;v<=x1;v+=xst)s+=`<text class="ax" x="${X(v)}" y="${H-24}" text-anchor="middle">${v>0&&su===3?'+':''}${v}${su===3?' p.p.':'%'}</text>`;
 if(su===3)s+=`<line x1="${X(0)}" x2="${X(0)}" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" stroke-width="1.5"/>`;
 const XL=['Estoque final ÷ consumo, mundo','Estoque final ÷ (consumo + exportação), Brasil','Estoque final ÷ consumo, mundo','Variação do estoque/consumo mundial sobre o ano anterior'][su],YL=['NY contrato C, US¢/lb (nominal)','Cepea arábica, US$/saca','NY em ¢/lb de 2026 (corrigido pelo CPI dos EUA)','Variação do preço real de NY, %'][su];
 s+=`<text class="ax" x="${(m.l+W-m.r)/2}" y="${H-6}" text-anchor="middle">${XL}</text><text class="ax" transform="translate(12,${(m.t+H-m.b)/2}) rotate(-90)" text-anchor="middle">${YL}</text>`;
 const n=pts.length,mx=xs.reduce((a,b)=>a+b)/n,my=ps.reduce((a,b)=>a+b)/n;let b1=0,b0;{let sxy=0,sxx=0;pts.forEach(p=>{sxy+=(p[0]-mx)*(p[1]-my);sxx+=(p[0]-mx)**2});b1=sxy/sxx;b0=my-b1*mx}
 s+=`<line x1="${X(Math.min(...xs))}" x2="${X(Math.max(...xs))}" y1="${Y(b0+b1*Math.min(...xs))}" y2="${Y(b0+b1*Math.max(...xs))}" stroke="var(--mute)" stroke-dasharray="5 4"/>`;
 pts.forEach(p=>{const rec=p[2]>=2018;s+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${rec?6:5}" fill="${rec?'var(--s2)':'var(--s1)'}" stroke="var(--bg)" stroke-width="2" class="pt" data-y="${p[2]}"><title>${p[2]}</title></circle><text class="ax" x="${X(p[0])+7}" y="${Y(p[1])-6}">${String(p[2]).slice(2)}</text>`});
 svg.innerHTML=s;svg.querySelectorAll('.pt').forEach(c=>{c.addEventListener('pointermove',ev=>{const p=pts.find(q=>q[2]==c.dataset.y);showTip(ev,su===3?`<b>Safra ${sy(p[2])} contra ${sy(p[2]-1)}</b><br>Estoque/consumo: ${p[0]>0?'+':''}${nf(p[0],1)} p.p.<br>Preço real de NY: ${p[1]>0?'+':''}${nf(p[1],1)}%`:`<b>Safra ${sy(p[2])}</b><br>Estoque/uso: ${nf(p[0],1)}%<br>Preço: ${su===1?'US$ '+nf(p[1])+'/saca':nf(p[1],1)+'¢/lb'+(su===2?' em valores de 2026':'')}`)});c.addEventListener('pointerleave',hideTip)});
 const r=corr(pts.map(p=>[p[0],p[1]])),rl=corr(pts.map(p=>[p[0],Math.log(p[1])])),rec=pts.filter(p=>p[2]>=2010),rr=corr(rec.map(p=>[p[0],p[1]]));
 if(su>=2){$('#stutxt').innerHTML=su===2?`<p><b>Mundo, preço real: r = ${nf(r,2)}</b> (${n} safras); em logaritmo, r = ${nf(rl,2)}; desde 2010, r = ${nf(rr,2)}.</p><p>Aqui o preço de NY de cada safra está em centavos de 2026, corrigido pela inflação ao consumidor dos EUA (CPI). Isso tira o efeito de "tudo fica mais caro com o tempo" e deixa só o preço real. A relação continua inversa e forte: a inflação não explica a correlação.</p><p>Em valores de hoje, o café de 2001/02 (cerca de 49¢ na época) valeria uns 92¢, e o de 2010/11 (cerca de 247¢) valeria uns 374¢, acima até de 2024/25 (342¢ na época, 361¢ em valores de hoje). Ou seja: em termos reais, o pico recente empata com o de 2011, não é inédito.</p>`:`<p><b>Variações: r = ${nf(r,2)}</b> (${n} pares de safras); desde 2010, r = ${nf(rr,2)}.</p><p>Cada ponto compara uma safra com a anterior: no eixo horizontal, quanto o estoque/consumo mundial subiu ou caiu (em pontos percentuais); no vertical, quanto o preço real de NY subiu ou caiu. É a forma mais limpa de testar a relação, porque tira tendência e inflação dos dois lados.</p><p>${Math.abs(r)<0.3?'<b>Resultado: ano contra ano a relação quase some.</b> O sinal continua negativo, mas a variação do estoque/consumo explica pouco da variação do preço no mesmo ano-safra. ':''}Pontos no quadrante de cima à esquerda (estoque caiu, preço subiu) e de baixo à direita (estoque subiu, preço caiu) confirmam a relação inversa. A correlação em variação é mais fraca que em nível porque o preço antecipa: ele reage à expectativa de safra meses antes de o USDA fechar o estoque. Para previsão, o que importa é a variação esperada do estoque/consumo da próxima safra.</p>`;return}
 $('#stutxt').innerHTML=su?`<p><b>Brasil: r = ${nf(r,2)}</b> (${n} safras); desde 2010, r = ${nf(rr,2)}.</p><p>A relação existe, mas é mais fraca. O estoque brasileiro medido pelo USDA é pequeno (1% a 8% do uso desde 2015) e mal medido, porque boa parte fica na fazenda e nas cooperativas sem registro; a MB Agro chega a estoques bem maiores usando ABIC e Cecafé. Além disso, o preço no Brasil é formado em Nova York e convertido pelo câmbio: o que define o Cepea é o balanço mundial, o dólar e o diferencial, não o estoque local.</p><p><b>Conclusão:</b> para nível de preço, use o estoque/consumo mundial contra NY. O balanço brasileiro serve mais para o diferencial (físico forte quando o Brasil está sem café) e para o diferencial com o robusta.</p>`
 :`<p><b>Mundo: r = ${nf(r,2)}</b> (${n} safras); em logaritmo do preço, r = ${nf(rl,2)}; desde 2010, r = ${nf(rr,2)}.</p><p>A relação histórica se mantém e é inversa: quando o estoque mundial cai abaixo de cerca de 20% do consumo, o preço sobe de patamar, e a curva fica mais inclinada quanto mais apertado o estoque (2024/25: 12,8% e NY acima de 340¢). Com estoque perto de 30% (2013/14), o preço ficou entre 110 e 160¢.</p><p>Nem todo ano cai na linha: 2010/11 e 2021/22 tiveram preço acima do que o estoque indicaria (choque de oferta na Colômbia e geada no Brasil, com fundos comprados). Por isso o estoque/consumo explica bem o patamar, mas o timing vem de clima, fundos e câmbio.</p>`;}
watch('#s1',drawS1);group('su',v=>{su=+v;drawS1()});
(()=>{const C=['Brazil','Vietnam','Colombia','Indonesia','Ethiopia','Uganda','Honduras','India','Peru','Mexico','Guatemala'],PT={Brazil:'Brasil',Vietnam:'Vietnã',Colombia:'Colômbia',Indonesia:'Indonésia',Ethiopia:'Etiópia',Uganda:'Uganda',Honduras:'Honduras',India:'Índia',Peru:'Peru',Mexico:'México',Guatemala:'Guatemala'};const idx=[ni-5,ni-4,ni-3,ni-2,ni-1,ni];
 let h=`<thead><tr><th>País</th>${idx.map(i=>`<th class="n">${sy(uy(i))}</th>`).join('')}<th class="n">Var. ano</th><th class="n">% do mundo</th></tr></thead><tbody>`;
 const row=(n,a,b)=>`<tr${b?' style="font-weight:700"':''}><td>${n}</td>${idx.map(i=>`<td class="n">${nf(a[i],1)}</td>`).join('')}<td class="n">${nf((a[ni]/a[ni-1]-1)*100,0)}%</td><td class="n">${nf(a[ni]/U.World.prod[ni]*100,0)}%</td></tr>`;
 h+=row('Mundo',U.World.prod,1)+row('Mundo · arábica',U.World.ara)+row('Mundo · robusta',U.World.rob)+row('Brasil · arábica',U.Brazil.ara)+row('Brasil · robusta',U.Brazil.rob);
 C.forEach(c=>h+=row(PT[c],U[c].prod,c==='Brazil'));$('#wt').innerHTML=h+'</tbody>';})();
/* balanço Brasil */
const B=U.Brazil;
(()=>{const idx=[];for(let i=ni-8;i<=ni;i++)idx.push(i);let h=`<thead><tr><th>Safra</th><th class="n">Est. inicial</th><th class="n">Produção</th><th class="n">Oferta</th><th class="n">Consumo</th><th class="n">Exportação</th><th class="n">Est. final</th><th class="n">Est./demanda</th></tr></thead><tbody>`;
 idx.forEach(i=>{const of=B.bs[i]+B.prod[i]+B.imp[i],dm=B.cons[i]+B.exp[i];h+=`<tr${i===ni?' style="font-weight:700"':''}><td>${sy(uy(i))}</td><td class="n">${nf(B.bs[i],1)}</td><td class="n">${nf(B.prod[i],1)}</td><td class="n">${nf(of,1)}</td><td class="n">${nf(B.cons[i],1)}</td><td class="n">${nf(B.exp[i],1)}</td><td class="n">${nf(B.es[i],1)}</td><td class="n">${nf(B.es[i]/dm*100,1)}%</td></tr>`});$('#bt').innerHTML=h+'</tbody>';})();
/* exportações */
let ex=0;const CX=S.comex;
function drawE1(){if(ex===0){const cy={};CX.forEach(r=>{const y=+r[0].slice(0,4),m=+r[0].slice(4),c=m>=7?y:y-1;(cy[c]??=[])[(m+5)%12]=r[1]+r[3]+r[4]});const ys=Object.keys(cy).map(Number).filter(y=>y>=2019).sort();const pal=['#c9b8a8','#b3a08e','#9c8875','var(--s3)','var(--s2)','var(--mute)',C2,C1];const cols=ys.map((y,j)=>j===ys.length-1?C1:j===ys.length-2?C2:'var(--line)');
  const series=ys.map((y,j)=>{let s=0;return {v:[...Array(12)].map((_,k)=>cy[y][k]==null?null:(s+=cy[y][k])/1000),c:j===ys.length-1?C1:j===ys.length-2?C2:'#bba996',w:j>=ys.length-2?3:1.5,dots:j===ys.length-1?3:0}});
  leg('#lge',[[C1,`${ys[ys.length-1]}/${String(ys[ys.length-1]+1).slice(2)}`],[C2,`${ys[ys.length-2]}/${String(ys[ys.length-2]+1).slice(2)}`],['#bba996','safras anteriores desde 2019/20']]);
  const ML=['jul','ago','set','out','nov','dez','jan','fev','mar','abr','mai','jun'];
  chart($('#e1 svg'),{xs:ML,series,yfmt:v=>nf(v),ymin:0,xlab:x=>x,xevery:1,tipf:i=>`<b>Acumulado até ${ML[i]}</b> (milhões de sacas, todas as formas convertidas em grão verde)<br>`+ys.slice().reverse().map((y,j)=>{const v=series[ys.length-1-j].v[i];return v==null?'':`${y}/${String(y+1).slice(2)}: ${nf(v,1)}`}).filter(Boolean).join('<br>')});}
 else if(ex===1){const A=CX.filter(r=>r[0]>='201001'),xs=A.map(r=>r[0]);leg('#lge',[[C1,'Café verde, mil sacas/mês']]);chart($('#e1 svg'),{xs,series:[{v:A.map(r=>r[1]),c:C1}],yfmt:v=>nf(v),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>Verde: ${nf(A[i][1])} mil sc<br>Torrado: ${nf(A[i][4])} mil sc`});}
 else{const A=CX,xs=A.map(r=>r[0]);leg('#lge',[[C1,'Preço médio FOB do café verde, US$/saca']]);chart($('#e1 svg'),{xs,series:[{v:A.map(r=>r[2]),c:C1}],yfmt:v=>nf(v),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>US$ ${nf(A[i][2])} por saca`});}}
watch('#e1',drawE1);group('ex',v=>{ex=+v;drawE1()});
/* classificação da ICE: aprovado, reprovado e fila */
try{(()=>{const G=S.iceg;if(!G||!$('#ig1'))return;const ds=Object.keys(G).sort();if(!ds.length)return;
 const dl=d=>d.split('-').reverse().join('/'),MIN=5000;
 // por mês: [aprov, reprov, aprov BR, reprov BR, tem origem?, fila no último pregão, fila BR, último pregão]
 const M={};ds.forEach(d=>{const v=G[d],k=d.slice(0,4)+d.slice(5,7),m=M[k]??=[0,0,0,0,false,0,null,d];m[0]+=v[0];m[1]+=v[1];if(v[3]!=null){m[2]+=v[3];m[3]+=v[4];m[4]=true}m[5]=v[2];m[6]=v[5];m[7]=d});
 const ms=Object.keys(M).sort(),pc=(r,a)=>a+r>=MIN?r/(a+r)*100:null;
 const br=ms.map(k=>M[k][4]?pc(M[k][3],M[k][2]):null),ot=ms.map(k=>M[k][4]?pc(M[k][1]-M[k][3],M[k][0]-M[k][2]):null),tt=ms.map(k=>pc(M[k][1],M[k][0]));
 // janelas
 const L=ds[ds.length-1],lim=(n)=>{const t=new Date(L);t.setDate(t.getDate()-n);return t.toISOString().slice(0,10)};
 const soma=(f,t)=>{let a=0,r=0,ab=0,rb=0,det=0;ds.forEach(d=>{if(d>f&&d<=t){const v=G[d];a+=v[0];r+=v[1];if(v[3]!=null){ab+=v[3];rb+=v[4];det=1}}});return {a,r,ab,rb,det}};
 const w30=soma(lim(30),L),fo=ds.find(d=>G[d][3]!=null&&(G[d][3]||G[d][4]))||L,hist=soma(ds[ds.indexOf(fo)-1]||'0000',lim(30));
 const pBR=w30.ab+w30.rb?w30.rb/(w30.ab+w30.rb)*100:null,hBR=hist.ab+hist.rb?hist.rb/(hist.ab+hist.rb)*100:null,hOT=(hist.a-hist.ab)+(hist.r-hist.rb)?(hist.r-hist.rb)/((hist.a-hist.ab)+(hist.r-hist.rb))*100:null;
 const fila=G[L][2],filaBR=G[L][5],fs=ds.map(d=>G[d][2]),mx=Math.max(...fs),dmx=ds[fs.indexOf(mx)];
 const pfila=fs.filter(v=>v<fila).length/fs.length*100;
 const brm=br.map((v,i)=>[ms[i],v]).filter(r=>r[1]!=null),brv=brm.map(r=>r[1]).sort((a,b)=>a-b),pr=pBR==null?null:brv.filter(v=>v<pBR).length/brv.length*100;
 $('#igk').innerHTML=[[nf(fila/1000,1)+' mil sc',`aguardando classificação em ${dl(L)}${filaBR!=null&&fila?` (${nf(filaBR/fila*100,0)}% do Brasil)`:''}; recorde da série: ${nf(mx/1000,0)} mil em ${dl(dmx)}`],
  [pBR==null?'—':nf(pBR,0)+'%',`do café do Brasil reprovado nos últimos 30 dias (${nf((w30.ab+w30.rb)/1000,0)} mil sacas classificadas)`],
  [hBR==null?'—':nf(hBR,0)+'%',`reprovação média do Brasil desde ${dl(fo)} (antes disso a ICE não separava por origem)`],
  [hOT==null?'—':nf(hOT,0)+'%',`reprovação média das outras origens no mesmo período`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 let ig=0;const draw=()=>{const svg=$('#ig1 svg');
  if(ig===0){const i0=ms.findIndex((k,i)=>br[i]!=null||ot[i]!=null),xs=ms.slice(i0);
   leg('#lgig',[[C1,'Brasil'],[C2,'Outras origens'],[CM,'Todas (antes da separação por origem)',1]]);
   chart(svg,{xs,unit:'% das sacas classificadas no mês que foram reprovadas',series:[{v:tt.slice(i0).map((v,i)=>br[i0+i]==null&&ot[i0+i]==null?v:null),c:CM,dots:3,dash:1},{v:ot.slice(i0),c:C2,dots:3},{v:br.slice(i0),c:C1,dots:3,w:3}],yfmt:v=>nf(v)+'%',ymin:0,ymax:100,xlab:yrLab,xevery:1,
    tipf:i=>{const k=xs[i],m=M[k];let h=`<b>${ymLab(k)}</b> (classificação da ICE no mês)<br>Classificadas: ${nf((m[0]+m[1])/1000,1)} mil sc, reprovadas ${nf(m[1]/(m[0]+m[1]||1)*100,0)}%`;if(m[4])h+=`<br>Brasil: ${nf((m[2]+m[3])/1000,1)} mil sc, ${br[i0+i]==null?'pouco café para calcular':nf(br[i0+i],0)+'% reprovado'}<br>Outras: ${nf((m[0]-m[2]+m[1]-m[3])/1000,1)} mil sc, ${ot[i0+i]==null?'pouco café para calcular':nf(ot[i0+i],0)+'% reprovado'}`;return h}})}
  else if(ig===1){const xs=ms;leg('#lgig',[['var(--up)','Aprovadas, Brasil'],['var(--dn)','Reprovadas, Brasil'],['#9fc9ae','Aprovadas, outras origens'],['#e9a39b','Reprovadas, outras origens']]);
   const A=k=>M[k][4]?M[k][2]:null,R=k=>M[k][4]?M[k][3]:null;
   chart(svg,{xs,unit:'mil sacas classificadas no mês',bars:[{v:xs.map(k=>(A(k)??0)/1000),c:'var(--up)'},{v:xs.map(k=>(R(k)??0)/1000),c:'var(--dn)'},{v:xs.map(k=>(M[k][0]-(A(k)??0))/1000),c:'#9fc9ae'},{v:xs.map(k=>(M[k][1]-(R(k)??0))/1000),c:'#e9a39b'}],series:[],nomean:1,ymin:0,yfmt:v=>nf(v),xlab:yrLab,xevery:1,
    tipf:i=>{const k=xs[i],m=M[k];return `<b>${ymLab(k)}</b> (mil sacas)<br>Aprovadas: ${nf(m[0]/1000,1)}<br>Reprovadas: ${nf(m[1]/1000,1)}`+(m[4]?`<br>Brasil aprovado: ${nf(m[2]/1000,1)}<br>Brasil reprovado: ${nf(m[3]/1000,1)}`:'<br>(sem separação por origem)')}})}
  else{const xs=ds.map(d=>d.slice(0,4)+d.slice(5,7)),v=fs.map(x=>x/1000),vb=ds.map(d=>G[d][5]==null?null:G[d][5]/1000);
   leg('#lgig',[[C1,'Total aguardando classificação'],[C2,'Só café do Brasil']]);
   chart(svg,{xs,unit:'mil sacas na fila, cada pregão',series:[{v,c:C1},{v:vb,c:C2}],ymin:0,yfmt:v=>nf(v),xlab:yrLab,xevery:1,nomean:1,tipf:i=>`<b>${dl(ds[i])}</b><br>Aguardando: ${nf(v[i],1)} mil sc${vb[i]!=null?`<br>Brasil: ${nf(vb[i],1)} mil sc`:''}<br>Classificadas no dia: ${nf((G[ds[i]][0]+G[ds[i]][1])/1000,1)} mil (${nf(G[ds[i]][1]/((G[ds[i]][0]+G[ds[i]][1])||1)*100,0)}% reprovadas)`})}};
 watch('#ig1',draw);group('ig',v=>{ig=+v;draw()});
 const dif=pBR!=null&&hBR!=null?pBR-hBR:null;
 $('#igt').innerHTML=pBR==null?'':`<b>O café do Brasil está sendo mais reprovado?</b> Nos últimos 30 dias a ICE reprovou <b>${nf(pBR,0)}%</b> das ${nf((w30.ab+w30.rb)/1000,0)} mil sacas brasileiras que classificou. A média do Brasil desde ${dl(fo)} é ${nf(hBR,0)}%${hOT!=null?` e a das outras origens, ${nf(hOT,0)}%`:''}. ${Math.abs(dif)<5?'Ou seja, a reprovação está <b>perto do normal</b> para o café brasileiro: muita reprovação é a regra do Brasil na bolsa, não uma novidade desta safra.':dif>0?`Ou seja, <b>acima do normal</b> (${nf(dif,0)} pontos a mais), o que confirma que a qualidade do que está indo para a bolsa piorou.`:`Ou seja, <b>abaixo do normal</b> (${nf(-dif,0)} pontos a menos): o café brasileiro está passando mais do que de costume.`} Em ${nf(pr,0)}% dos meses desde ${dl(fo).slice(3)} a reprovação do Brasil foi menor que a de agora. A fila tem ${nf(fila/1000,1)} mil sacas, maior que em ${nf(pfila,0)}% dos pregões desde ${dl(ds[0]).slice(3)}.${(()=>{const r=ds.filter(d=>d>lim(60)),pk=r.reduce((a,d)=>G[d][2]>G[a][2]?d:a,r[0]),ant=ds.filter(d=>d<r[0]&&G[d][2]>=G[pk][2]).pop();return pk&&G[pk][2]>fila*1.5?` Nos últimos 60 dias ela chegou a <b>${nf(G[pk][2]/1000,0)} mil sacas</b> em ${dl(pk)}${ant?`, a maior desde ${dl(ant).slice(3)}`:', a maior da série'}; desde então a ICE classificou o café e a fila caiu.`:''})()}`;
 $('#ign').innerHTML=`Fonte: ICE Futures U.S., relatório diário de estoques certificados do café C (seções "Today's grading summary" e "Pending grading report"), todos os pregões desde ${dl(ds[0])}. Até ${dl(fo)} a ICE só informava aprovado/reprovado por porto, sem a origem. % reprovado = sacas reprovadas ÷ sacas classificadas; meses com menos de ${nf(MIN)} sacas classificadas ficam sem %. A mesma saca pode ser classificada de novo depois de rebeneficiada e aparece de novo na conta.`;
})()}catch(e){console.error('classificação ICE',e)}
/* exportação semanal (Secex) */
try{(()=>{const W=S.secs;if(!W||!$('#xs1'))return;const ks=Object.keys(W).sort();if(!ks.length)return;const R=W[ks[ks.length-1]];
 const y=+R.mes.slice(0,4),mo=+R.mes.slice(5,7),MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'][mo-1];
 // dias úteis do mês: dias de semana menos feriados nacionais (aprox. do calendário da Secex)
 const pascoa=a=>{const b=a%19,c=Math.floor(a/100),d=a%100,e=Math.floor(c/4),f=c%4,g=Math.floor((c+8)/25),h=Math.floor((c-g+1)/3),i=(19*b+c-e-h+15)%30,k=Math.floor(d/4),l=d%4,m=(32+2*f+2*k-i-l)%7,n=Math.floor((b+11*i+22*m)/451),mm=Math.floor((i+m-7*n+114)/31),dd=(i+m-7*n+114)%31+1;return new Date(Date.UTC(a,mm-1,dd))};
 const du=(a,m)=>{const p=pascoa(a),off=n=>{const t=new Date(p);t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(5,10)};
  const F=new Set(['01-01','04-21','05-01','09-07','10-12','11-02','11-15','11-20','12-25',off(-48),off(-47),off(-2),off(60)]);let n=0;
  for(let d=1;d<=31;d++){const t=new Date(Date.UTC(a,m-1,d));if(t.getUTCMonth()!==m-1)break;const w=t.getUTCDay();if(w&&w<6&&!F.has(t.toISOString().slice(5,10)))n++}return n};
 const duM=du(y,mo),duA=R.md_aa?Math.round(R.usd_aa/R.md_aa):du(y-1,mo);
 const CX=Object.fromEntries(S.comex.map(r=>[r[0],r])),prev=S.comex.filter(r=>r[0]<`${y}${String(mo).padStart(2,'0')}`&&r[2]).pop();
 const pr=prev?prev[2]:null,scD=pr?R.md*1e6/pr:null,proj=scD?scD*duM/1000:null,acum=scD?scD*R.du/1000:null;
 const same=S.comex.filter(r=>+r[0].slice(4)===mo&&r[0]>='2010'&&r[0]<`${y}`),aa=CX[`${y-1}${String(mo).padStart(2,'0')}`];
 const usdP=R.md*duM;
 $('#xsk').innerHTML=[[`US$ ${nf(R.usd,0)} mi`,`café não torrado embarcado em ${MESL} até a ${R.sem}ª semana (${R.du} dias úteis)`],
  [`${R.var_md>=0?'+':''}${nf(R.var_md,1)}%`,`média por dia útil contra ${MESL}/${y-1} (US$ ${nf(R.md,1)} mi x US$ ${nf(R.md_aa,1)} mi por dia)`],
  [proj==null?'—':`≈ ${nf(proj/1000,2)} mi sc`,`se o ritmo seguir até o fim do mês (${duM} dias úteis), em sacas pelo preço médio de ${prev?ymLab(prev[0]):'—'} (US$ ${nf(pr,0)}/sc)`],
  [aa?`${nf(aa[1]/1000,2)} mi sc`:'—',`exportado em ${MESL}/${y-1} (Comex Stat, café verde)`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 const xs=[...same.map(r=>r[0].slice(0,4)),`${y}*`],v=[...same.map(r=>r[1]/1000),null],vp=[...same.map(()=>null),proj==null?null:proj/1000];
 leg('#lgxs',[[C2,`${MESL} de cada ano (Comex Stat, café verde)`],[C1,`${MESL}/${y}: projeção pelo ritmo até a ${R.sem}ª semana`]]);
 watch('#xs1',()=>chart($('#xs1 svg'),{xs,unit:'milhões de sacas exportadas no mês',bars:[{v,c:C2},{v:vp,c:C1}],series:[],nomean:1,ymin:0,yfmt:v=>nf(v,1),xlab:x=>x,xevery:1,timeAxis:false,
  tipf:i=>i<same.length?`<b>${MESL}/${xs[i]}</b><br>${nf(v[i],2)} milhões de sacas (US$ ${nf(same[i][1]*same[i][2]/1000,0)} mi)`:`<b>${MESL}/${y}, projeção</b><br>${nf(vp[i],2)} milhões de sacas<br>US$ ${nf(usdP,0)} mi se a média diária seguir<br>Até agora: US$ ${nf(R.usd,0)} mi em ${R.du} dias úteis`}));
 const sv=same.map(r=>r[1]/1000).sort((a,b)=>a-b),pos=proj==null?null:sv.filter(x=>x<proj/1000).length;
 $('#xst').innerHTML=`<b>Leitura:</b> até a ${R.sem}ª semana de ${MESL} o Brasil embarcou US$ ${nf(R.usd,0)} milhões de café não torrado, média de US$ ${nf(R.md,1)} milhões por dia útil, <b>${nf(Math.abs(R.var_md),1)}% ${R.var_md>=0?'acima':'abaixo'}</b> do mesmo mês de ${y-1}. ${proj==null?'':`Se o ritmo seguir, o mês fecha perto de <b>${nf(proj/1000,2)} milhões de sacas</b>, ${pos>=sv.length?`o maior ${MESL} desde 2010`:pos===0?`o menor ${MESL} desde 2010`:`acima de ${pos} dos ${sv.length} meses de ${MESL} desde 2010`}. `}Valor em dólar mistura volume e preço: ${(()=>{const c=S.comex,u=c[c.length-1],q=c.find(r=>r[0]===String(+u[0]-100));if(!q)return 'se o preço muda, o mesmo valor quer dizer outra quantidade de sacas';const m=u[2]>q[2];return `em ${ymLab(u[0])} a saca exportada valia US$ ${nf(u[2])}, contra US$ ${nf(q[2])} um ano antes; com o café mais ${m?'caro':'barato'}, o mesmo valor quer dizer ${m?'menos':'mais'} sacas`})()}. A conversão em sacas usa o preço médio do último mês fechado, então é estimativa. O número fechado sai no Comex Stat no começo do mês seguinte.`;
 $('#xstb').innerHTML=`<thead><tr><th>Divulgação</th><th>Mês</th><th class="n">Até a semana</th><th class="n">Dias úteis</th><th class="n">US$ mi no mês</th><th class="n">US$ mi por dia</th><th class="n">Ano anterior, US$ mi por dia</th><th class="n">Var. por dia</th></tr></thead><tbody>`+ks.slice().reverse().map(k=>{const r=W[k];return `<tr><td>${r.pub.split('-').reverse().join('/')}</td><td>${ymLab(r.mes.replace('-',''))}</td><td class="n">${r.sem}ª</td><td class="n">${r.du}</td><td class="n">${nf(r.usd,1)}</td><td class="n">${nf(r.md,2)}</td><td class="n">${nf(r.md_aa,2)}</td><td class="n">${r.var_md>=0?'+':''}${nf(r.var_md,1)}%</td></tr>`}).join('')+'</tbody>';
 $('#xsn').innerHTML=`Fonte: Secex/MDIC, balança comercial semanal (balanca.economia.gov.br, "Principais resultados", linha Café não torrado), divulgada às segundas; histórico mensal do Comex Stat desde 2010. A Secex só publica o acumulado do mês corrente, então o histórico semanal começa em dez/2026 e cresce a cada divulgação. Dias úteis do mês = dias de semana menos feriados nacionais (aproximação).`;
})()}catch(e){console.error('exportação semanal',e)}
/* comercialização */
const CO=S.com;
(()=>{const XS=['dez/25','jan','mar','mai','jun','set','dez/26'],mp=d=>{const q=d.split('/'),m=q[1];return m==='dez'?(q[2]==='25'?0:6):XS.indexOf(m)};
 const put=(a,k)=>{const r=Array(XS.length).fill(null);a.forEach(p=>{const i=mp(p[0]);if(i>=0&&p[k]!=null)r[i]=p[k]});return r};
 const n=put(CO.pts,1),o=put(CO.vpts,1),py=put(CO.pts,2),av=put(CO.pts,3);
 watch('#v1',()=>chart($('#v1 svg'),{xs:XS,series:[{v:o,c:C3,dots:4},{v:av,c:CM,dots:3,dash:1},{v:py,c:C2,dots:3},{v:n,c:C1,dots:4,w:3}],yfmt:v=>v+'%',ymin:0,ymax:100,xlab:x=>x,xevery:1,tipf:i=>`<b>${XS[i]}${i&&i<6?'/26':''}</b><br>Safra 2026/27 vendida: ${n[i]??'—'}${n[i]!=null?'%':''}<br>Mesma data, ano anterior: ${py[i]??'—'}${py[i]!=null?'%':''}<br>Média 5 anos: ${av[i]??'—'}${av[i]!=null?'%':''}<br>Safra 2025/26 vendida: ${o[i]??'—'}${o[i]!=null?'%':''}`}));})();
(()=>{const r=(t,a)=>a.map(p=>`<tr><td>${t}</td><td>${p[0]}</td><td class="n">${p[1]}%</td><td class="n">${p[2]??'—'}${p[2]!=null?'%':''}</td><td class="n">${p[3]??'—'}${p[3]!=null?'%':''}</td><td class="n">${p[4]!=null?p[4]+'%':'—'}</td></tr>`).join('');
 $('#vt').innerHTML=`<thead><tr><th>Item</th><th>Data</th><th class="n">Atual</th><th class="n">Ano ant.</th><th class="n">Média 5a</th><th class="n">Arábica</th></tr></thead><tbody>${r('Vendas 2026/27',CO.pts)}${r('Vendas 2025/26',CO.vpts)}${r('Colheita 2026/27',CO.col)}</tbody>`;})();
/* comercialização em sacas */
try{(()=>{const U=S.usda.Brazil.prod,Y0=S.usda.y0,crop=y=>U[y-Y0],c26=crop(2026)??CO.est,c25=crop(2025),c5=[2021,2022,2023,2024,2025].map(crop).reduce((a,b)=>a+b,0)/5;
 const MO={jan:1,fev:2,mar:3,abr:4,mai:5,jun:6,jul:7,ago:8,set:9,out:10,nov:11,dez:12};
 const P=CO.pts.map(p=>{const [d,m]=p[0].split('/');return {lab:p[0],ym:2026*12+MO[m]-1,day:+d,mo:MO[m],p:p[1],py:p[2],av:p[3]}});
 const sold=(x,c)=>x==null?null:x/100*c,rem=(x,c)=>x==null?null:(100-x)/100*c;
 const xs=P.map(p=>p.lab+'/26');
 const CXm={};(S.comex||[]).forEach(r=>CXm[r[0]]=r[1]/1000);const CONS=(S.usda.Brazil.cons.slice(-1)[0]||22.4)/12;
 let cv=0;const draw=()=>{const svg=$('#cms1 svg');
  if(cv===0){const a=P.map(p=>rem(p.p,c26)),b=P.map(p=>rem(p.py,c25)),c=P.map(p=>rem(p.av,c5));
   leg('#lgcms',[[C1,'Safra 2026/27: sacas que faltam vender'],[C2,'Mesma data, safra 2025/26'],[CM,'Média de 5 anos']]);
   chart(svg,{xs,series:[{v:c,c:CM,dots:3,dash:1},{v:b,c:C2,dots:3},{v:a,c:C1,dots:4,w:3}],unit:'milhões de sacas',yfmt:v=>nf(v),ymin:0,xlab:x=>x,xevery:1,timeAxis:false,nomean:1,
    tipf:i=>`<b>${xs[i]}</b> (milhões de sacas ainda com o produtor)<br>2026/27: ${nf(a[i],1)} (${100-P[i].p}% de ${nf(c26,1)})<br>Mesma data, 2025/26: ${b[i]==null?'—':nf(b[i],1)}<br>Média 5 anos: ${c[i]==null?'—':nf(c[i],1)}`});
   const L=P.length-1,d1=a[L]-b[L],d2=a[L]-c[L];
   $('#cmst').innerHTML=`Em ${P[L].lab}, o produtor ainda tinha <b>${nf(a[L],1)} milhões de sacas</b> da safra 2026/27 para vender. É <b>${nf(Math.abs(d1),1)} milhões ${d1>0?'a mais':'a menos'}</b> que um ano antes e ${nf(Math.abs(d2),1)} milhões ${d2>0?'a mais':'a menos'} que a média de 5 anos. ${d2>0?'Tem mais café na mão do produtor do que o normal: ele está segurando. Isso sustenta o físico enquanto ele não precisa de dinheiro, mas vira oferta quando ele decidir vender (ou perto da próxima colheita).':'Tem menos café na mão do produtor do que o normal: sobra pouco para vender, o que tende a firmar o diferencial.'}`;}
  else if(cv===1){const pace=(k,c)=>P.map((p,i)=>{if(!i||p[k]==null||P[i-1][k]==null)return null;const m=(p.ym+p.day/30)-(P[i-1].ym+P[i-1].day/30);return (p[k]-P[i-1][k])/100*c/m});
   const a=pace('p',c26),b=pace('py',c25),c=pace('av',c5);
   leg('#lgcms',[[C1,'Safra 2026/27: sacas vendidas por mês entre um levantamento e outro'],[C2,'Mesma época, safra 2025/26'],[CM,'Média de 5 anos']]);
   chart(svg,{xs,series:[{v:c,c:CM,dots:3,dash:1},{v:b,c:C2,dots:3},{v:a,c:C1,dots:4,w:3}],unit:'milhões de sacas por mês',yfmt:v=>nf(v,1),ymin:0,xlab:x=>x,xevery:1,timeAxis:false,nomean:1,
    tipf:i=>`<b>${i?xs[i-1]+' → '+xs[i]:xs[i]}</b> (milhões de sacas vendidas por mês)<br>2026/27: ${a[i]==null?'—':nf(a[i],2)}<br>2025/26: ${b[i]==null?'—':nf(b[i],2)}<br>Média 5 anos: ${c[i]==null?'—':nf(c[i],2)}`});
   const L=P.length-1;$('#cmst').innerHTML=`Entre ${P[L-1].lab} e ${P[L].lab}, o produtor vendeu cerca de <b>${nf(a[L],1)} milhões de sacas por mês</b>, contra ${b[L]==null?'—':nf(b[L],1)} milhões na mesma época do ano anterior e ${c[L]==null?'—':nf(c[L],1)} na média. ${a[L]>(c[L]||0)?'As vendas destravaram: o produtor aproveitou o preço e o ritmo ficou acima do normal. Venda rápida tira o suporte do físico no curto prazo.':'O ritmo segue abaixo do normal: o produtor segura, o que costuma firmar o diferencial.'}`;}
  else{const lab=[],s1=[],s2=[];P.filter(p=>p.mo>=7).forEach(p=>{let e=0,mm=0;for(let m=7;m<p.mo;m++){const k='2026'+String(m).padStart(2,'0');if(CXm[k]!=null){e+=CXm[k];mm++}}const fr=p.day/30,k2='2026'+String(p.mo).padStart(2,'0');lab.push(p.lab+'/26');
    const s0=P.find(q=>q.mo===6),soldNew=sold(p.p,c26)-(s0?sold(s0.p,c26):0);s1.push(soldNew);s2.push(e+CONS*(mm+fr))});
   leg('#lgcms',[[C1,'Vendido pelo produtor desde a colheita (safra 2026/27)'],[C2,'Exportado + consumido no Brasil desde julho']]);
   bars(svg,{xs:lab,v:s2,col:C2,line:s1,lineC:C1,unit:'milhões de sacas',yfmt:v=>nf(v),xlab:x=>x,xevery:1,timeAxis:false,tipf:i=>`<b>${lab[i]}</b> (milhões de sacas, desde julho)<br>Vendido pelo produtor: ${nf(s1[i],1)}<br>Exportado + consumo: ${nf(s2[i],1)}<br>Diferença: ${nf(s1[i]-s2[i],1)}`});
   const L=lab.length-1,g=s1[L]-s2[L];
   $('#cmst').innerHTML=`Desde julho até ${lab[L]}, o produtor vendeu cerca de <b>${nf(s1[L],1)} milhões de sacas</b> da safra nova, e saíram do mercado (exportação + consumo) cerca de <b>${nf(s2[L],1)} milhões</b>. ${g<0?`Saiu ${nf(-g,1)} milhões a mais do que o produtor vendeu: exportadores e torrefadoras estão usando estoque próprio ou da safra velha. Quando esse estoque acabar, eles precisam comprar do produtor, o que favorece o diferencial.`:`O produtor vendeu ${nf(g,1)} milhões a mais do que saiu: o café está parado com exportadores e cooperativas, que não precisam correr atrás do produtor agora.`}`;}
  $('#cmsn').innerHTML=`Conta: % vendido (Safras &amp; Mercado) × tamanho da safra. Tamanho da safra: USDA em todos os anos (2026/27 = ${nf(c26,1)} milhões de sacas; 2025/26 = ${nf(c25,1)}; média 2021–25 = ${nf(c5,1)}), para comparar anos na mesma base. A Safras estima 2026/27 em ${nf(CO.est,1)}. A safra é do Brasil todo (arábica e conilon). Exportação: café verde do Comex Stat, mês cheio; consumo interno: USDA ÷ 12. "Vendido desde a colheita" desconta o que já estava vendido em junho. São aproximações: servem para comparar, não para contar saca por saca.`;};
 watch('#cms1',draw);group('cms',v=>{cv=+v;draw()});})()}catch(e){console.error('comerc sacas',e)}
/* diferencial semanal por região (Conab) */
try{if(S.csem)(()=>{const br=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4),pf=(x,d=1)=>x==null?'—':(x>0?'+':x<0?'−':'')+nf(Math.abs(x),d),R=S.csem.rows.map(r=>{const t=new Date(r[0]+'T12:00:00');t.setDate(t.getDate()-6);const a=t.toISOString().slice(0,10),v=COCK.filter(d=>d>=a&&d<=r[0]&&COC[d]['COC 01']).map(d=>COC[d]['COC 01']);const x=r.slice();x[12]=v.length?v.reduce((p,q)=>p+q,0)/v.length:null;return x}),xs=R.map(r=>r[0]),K=1.32276,PR=[['Guaxupé (Sul de Minas)',3,C1],['Patrocínio (Cerrado)',4,C3],['Manhuaçu (Matas)',5,C2],...(R.some(r=>r[12]!=null)?[['Cocatrel COC 01 (Três Pontas)',12,'var(--cherry)']]:[])];
 const dny=(r,i)=>r[i]==null||!r[1]?null:(r[i]/r[2])/(r[1]*K)*100-100,dcp=(r,i)=>r[i]==null||r[11]==null?null:r[i]-r[11];
 const st=a=>{const v=a.filter(x=>x!=null).sort((p,q)=>p-q);return {m:v.reduce((x,y)=>x+y,0)/v.length,p20:v[Math.floor(v.length*.2)],p80:v[Math.floor(v.length*.8)]}};
 const L=R[R.length-1],gN=R.map(r=>dny(r,3)),gC=R.map(r=>dcp(r,3)),sN=st(gN),sC=st(gC);
 $('#rsk').innerHTML=[[`${pf(gN[gN.length-1],1)}%`,`Guaxupé sobre NY na semana de ${br(L[0])} (média do período: ${nf(sN.m,1)}%)`],[`${pf(gC[gC.length-1],0)} R$/sc`,`Guaxupé menos Cepea na mesma semana (média: ${pf(sC.m,0)} R$/sc)`],[`${pf(dcp(L,4),0)} R$/sc`,`Patrocínio menos Cepea (média: ${pf(st(R.map(r=>dcp(r,4))).m,0)} R$/sc)`],[`${R.length} semanas`,`de ${br(R[0][0])} a ${br(L[0])}`]].map(([v,t])=>`<div class="kpi"><b>${v}</b><span>${t}</span></div>`).join('');
 let v=0;const draw=()=>{const svg=$('#rs1 svg');
  if(v<2){const f=v?dcp:dny,ser=PR.map(([n,i,c])=>({v:R.map(r=>f(r,i)),c,n}));if(!v)ser.push({v:R.map(r=>r[11]==null?null:(r[11]/r[2])/(r[1]*K)*100-100),c:CM,n:'Cepea',dash:1});
   leg('#lgrs',ser.map(s=>[s.c,s.n,s.dash]));
   chart(svg,{xs,series:ser.map(s=>({v:s.v,c:s.c,dash:s.dash,w:s.c===C1?3:2})),unit:v?'R$ por saca, praça menos Cepea':'% acima (+) ou abaixo (−) de NY, em dólar',yfmt:x=>nf(x,0)+(v?'':'%'),zero:true,nomean:1,tipf:i=>`<b>Semana até ${br(xs[i])}</b><br>`+ser.map(s=>`${s.n}: ${s.v[i]==null?'—':(v?pf(s.v[i],0)+' R$/sc':nf(s.v[i],1)+'%')}`).join('<br>')+`<br>NY: ${nf(R[i][1],1)} ¢/lb · dólar ${nf(R[i][2],2)}`});
   $('#rst').innerHTML=v?`Guaxupé costuma pagar <b>${pf(sC.m,0)} R$/sc</b> em relação ao Cepea (faixa comum, 20º a 80º percentil das semanas: ${pf(sC.p20,0)} a ${pf(sC.p80,0)} R$/sc). Nessas semanas, Patrocínio (Cerrado) ficou em média empatado com o Cepea (${pf(st(R.map(r=>dcp(r,4))).m,0)} R$/sc), Guaxupé abaixo e Manhuaçu (Matas) mais abaixo ainda (${pf(st(R.map(r=>dcp(r,5))).m,0)} R$/sc). O Cepea é um café de bebida dura, tipo 6, posto em São Paulo; cada praça paga conforme a bebida típica e o frete da região. Quando uma praça sai da faixa comum, é sinal de aperto ou folga de café naquela região.`:`O café de Guaxupé valeu em média <b>${pf(sN.m,1)}%</b> em relação a NY nessas semanas (faixa comum, 20º a 80º percentil das semanas, em % sobre NY: ${pf(sN.p20,1)}% a ${pf(sN.p80,1)}%). O diferencial sempre se julga contra essa faixa, não pelo sinal: o café do Brasil é natural e quase sempre fica abaixo de NY, que paga café lavado.`;}
  else if(v>=3){const pc=v===4,g=R.map(r=>r[10]==null||r[8]==null?null:(pc?(r[10]/r[8]-1)*100:r[10]-r[8])),sg2=st(g),mL=g.map(()=>sg2.m),gl=g.filter(x=>x!=null).slice(-1)[0];
   leg('#lgrs',[[C3,'Folga positiva: a exportação pagaria mais do que o produtor recebe'],[C2,'Folga negativa: o mercado interno paga acima da exportação'],[CM,'Média do período',1]]);
   bars(svg,{xs,v:g,col:x=>x>=0?C3:C2,line:mL,lineC:CM,unit:pc?'% sobre o preço pago ao produtor':'R$ por saca',yfmt:x=>nf(x,0)+(pc?'%':''),xlab:x=>x,tipf:i=>`<b>Semana até ${br(xs[i])}</b><br>Paridade na fazenda: ${R[i][10]==null?'—':nf(R[i][10])} R$/sc<br>Pago em Patrocínio: ${R[i][8]==null?'—':nf(R[i][8])} R$/sc<br>Folga: ${g[i]==null?'—':pf(g[i],pc?1:0)}${pc?'%':' R$/sc'}`});
   const pr=g.filter(x=>x!=null&&x<gl).length/g.filter(x=>x!=null).length*100;
   $('#rst').innerHTML=`<b>Folga = paridade na fazenda − preço pago ao produtor.</b> Na última semana: <b>${pf(gl,pc?1:0)}${pc?'%':' R$/sc'}</b>, menor que em ${nf(100-pr,0)}% das semanas. Média do período: ${pf(sg2.m,pc?1:0)}${pc?'%':' R$/sc'}; faixa comum (20º a 80º percentil das semanas) ${pf(sg2.p20,pc?1:0)} a ${pf(sg2.p80,pc?1:0)}${pc?'% do preço pago':' R$/sc'}. Folga acima da faixa = espaço para o produtor pedir mais; abaixo = o físico está caro para exportar e tende a perder força, a menos que falte café no mercado interno. Em % a comparação entre anos é mais justa, porque o preço do café mudou muito no período.`;}
  else{const a=R.map(r=>r[8]),b=R.map(r=>r[10]),c=R.map(r=>r[9]);
   leg('#lgrs',[[C1,'Preço ao produtor (Patrocínio)'],[C2,'Paridade: FOB produtor na fazenda'],[CM,'FOB Santos',1]]);
   chart(svg,{xs,series:[{v:c,c:CM,dash:1},{v:b,c:C2,w:2},{v:a,c:C1,w:3}],unit:'R$ por saca',yfmt:x=>nf(x),nomean:1,tipf:i=>`<b>Semana até ${br(xs[i])}</b><br>FOB Santos: ${a[i]==null?'—':nf(c[i])}<br>Paridade na fazenda: ${b[i]==null?'—':nf(b[i])}<br>Pago ao produtor: ${a[i]==null?'—':nf(a[i])}<br>Folga: ${a[i]==null||b[i]==null?'—':pf(b[i]-a[i],0)} R$/sc`});
   const g=R.map(r=>r[10]==null||r[8]==null?null:r[10]-r[8]),sg=st(g),gl=g.filter(x=>x!=null).slice(-1)[0];
   const Lp=R.filter(r=>r[9]!=null).slice(-1)[0],dF=Lp[9]/Lp[2]/K-Lp[1];
   $('#rst').innerHTML=`<b>Conta da Conab:</b> FOB Santos = (NY 1º vencimento + diferencial FOB) × 1,32276 × dólar; paridade na fazenda = FOB Santos − despesas até a fazenda. A Conab não publica os parâmetros, mas eles saem da tabela: em ${br(Lp[0])}, NY ${nf(Lp[1],2)} ¢/lb e dólar ${nf(Lp[2],4)} dão FOB Santos de ${nf(Lp[9],2)} R$/sc só com um diferencial FOB de <b>${pf(dF,1)} ¢/lb</b>; as despesas até a fazenda foram <b>${nf(Lp[9]-Lp[10],1)} R$/sc</b> (${nf((Lp[9]-Lp[10])/Lp[9]*100,1)}%). A <b>paridade de exportação</b> é o máximo que o exportador consegue pagar na fazenda. Na última semana com dado, a paridade ficou <b>${nf(Math.abs(gl),0)} R$/sc ${gl>=0?'acima':'abaixo'}</b> do preço pago ao produtor (média do período: ${pf(sg.m,0)}; faixa comum, 20º a 80º percentil das semanas: ${pf(sg.p20,0)} a ${pf(sg.p80,0)} R$/sc). Folga grande = o produtor está recebendo pouco perto do que o café vale para exportar, e tende a ter espaço para pedir mais. Folga negativa = o mercado interno paga acima da exportação (falta café aqui).`;}
  $('#rsn').innerHTML=`Fonte: ${S.csem.src}, de ${br(R[0][0])} a ${br(L[0])}. Algumas semanas faltam no arquivo público. A partir de abril de 2025 a Conab trocou o boletim por um painel com média por estado, sem as praças; por isso a série para aí. Daqui para frente, a praça da região vem do preço diário de Varginha (seção acima). Conta do diferencial: preço da praça em dólar (pelo dólar médio da semana) ÷ NY 1º vencimento em US$/saca (¢/lb × 1,32276) − 1. Cepea: média dos dias da mesma semana.`;};
 watch('#rs1',draw);group('rsv',x=>{v=+x;draw()});})()}catch(e){console.error('regsem',e)}
/* vender ou segurar: custo de segurar + simulador */
try{(()=>{if(!$('#segurar'))return;const MS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],K=1.32276;
 const CD=S.cepd,cdk=Object.keys(CD).sort(),cL=cdk[cdk.length-1],FX=CD[cL][0]/CD[cL][1];
 const VG=(S.regp&&S.regp.Varginha&&S.regp.Varginha['Café Arábica Tipo 6 Duro Sc 60Kg'])||{},vk=Object.keys(VG).sort(),vL=vk[vk.length-1];
 const dmy=d=>d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4),sg=x=>(x>0?'+':x<0?'−':'')+nf(Math.abs(x),0);
 const y0=+cL.slice(0,4),m0=+cL.slice(5,7)-1,N=9,lab=i=>{const t=m0+i;return MS[t%12]+'/'+String(y0+Math.floor(t/12)).slice(2)};
 // curva de NY por mês (interpolada entre vencimentos)
 const VM={H:2,K:4,N:6,U:8,Z:11},CV=(S.spr&&S.spr.curve||[]).map(c=>{const y=2000+ +c[0].slice(1),m=VM[c[0][0]];return {i:(y-y0)*12+m-m0,p:c[2],c:c[0]}}).filter(c=>c.i>=0).sort((a,b)=>a.i-b.i);
 const fAt=i=>{if(!CV.length)return null;if(i<=CV[0].i)return CV[0].p;for(let k=1;k<CV.length;k++)if(i<=CV[k].i){const a=CV[k-1],b=CV[k];return a.p+(b.p-a.p)*(i-a.i)/(b.i-a.i)}return CV[CV.length-1].p};
 // histórico de retorno do Cepea (mensal, desde 2000) saindo deste mês
 const CP={};S.cep.forEach(r=>{if(r[1])CP[r[0]]=r[1]});
 const IP=S.ipca||null,ipk=IP?Object.keys(IP).sort():[],piM=ipk.length>13?Math.pow(IP[ipk[ipk.length-1]]/IP[ipk[ipk.length-13]],1/12)-1:0;
 // variação do Cepea sem a inflação da época, recolocando a inflação de hoje (IPCA dos últimos 12 meses)
 const hist=m=>{const out=[];for(let y=2000;y<y0;y++){const ka=y+String(m0+1).padStart(2,'0'),t=m0+m,kb=(y+Math.floor(t/12))+String(t%12+1).padStart(2,'0'),a=CP[ka],b=CP[kb];if(!(a&&b)||kb>=y0+String(m0+1).padStart(2,'0'))continue;/* só mês fechado */
  if(IP&&IP[ka]&&IP[kb])out.push({y,r:(b/a)/(IP[kb]/IP[ka])*Math.pow(1+piM,m)-1});else out.push({y,r:b/a-1})}return out};
 const q=(a,p)=>{const v=a.slice().sort((x,y)=>x-y);if(!v.length)return null;const k=(v.length-1)*p,f=Math.floor(k);return v[f]+(v[Math.min(f+1,v.length-1)]-v[f])*(k-f)};
 const SMr=S.reg.r['Sul de Minas (média das cidades)'];let ci=SMr.length-1;while(ci>0&&!(SMr[ci]&&SMr[ci][3]))ci--;const CT=SMr[ci][3],CTY=S.reg.yrs[ci];
 $('#smc').value=Math.round(CT);
 const sel=$('#smm');for(let i=1;i<=N;i++)sel.insertAdjacentHTML('beforeend',`<option value="${i}" ${i===3?'selected':''}>${lab(i)} (${i} ${i>1?'meses':'mês'})</option>`);
 const cc1=cocL();if(!cc1){const o=$('#sgp option[value=coc]');if(o)o.remove()}
 const P=()=>{const src=$('#sgp').value;return src==='coc'&&cc1?{p:cc1[1],d:cc1[0],n:'Cocatrel COC 01'}:src==='var'&&vL?{p:VG[vL],d:vL,n:'Varginha'}:{p:CD[cL][0],d:cL,n:'Cepea'}};
 const par=()=>({j:(+$('#sgj').value||0)/100,a:+$('#sga').value||0,qb:(+$('#sgq').value||0)/100});
 const calc=m=>{const {p}=P(),{j,a,qb}=par(),f0=fAt(0),fm=fAt(m),H=hist(m).map(h=>h.r);
  const be=(p*Math.pow(1+j,m)+a*m)/(1-qb);
  const tr=fm==null?null:p+(fm-f0)*K*FX;
  return {be,tr,trNet:tr==null?null:tr*(1-qb)-a*m,med:q(H,.5)==null?null:p*(1+q(H,.5)),p20:q(H,.2)==null?null:p*(1+q(H,.2)),p80:q(H,.8)==null?null:p*(1+q(H,.8)),n:H.length,up:H.filter(r=>r>0).length,hold:p*Math.pow(1+j,m)}};
 const draw=()=>{const {p,d,n}=P(),xs=[],BE=[],TR=[],MD=[],P2=[],P8=[];for(let i=0;i<=N;i++){const c=calc(i);xs.push(lab(i));BE.push(c.be);TR.push(c.tr);MD.push(i?c.med:p);P2.push(i?c.p20:p);P8.push(i?c.p80:p)}
  leg('#lgsg',[[C2,'Preço para empatar com vender hoje'],[C1,'Preço que dá para travar hoje (bolsa)'],[C3,'O que costuma acontecer (mediana desde 2000)'],[CM,'Ano ruim / ano bom: preço de hoje × variação % do Cepea no 20º e no 80º percentil',1]]);
  chart($('#sg1 svg'),{xs,series:[{v:P2,c:CM,dash:1},{v:P8,c:CM,dash:1},{v:MD,c:C3,dots:3},{v:TR,c:C1,dots:3,w:3},{v:BE,c:C2,dots:3,w:3}],unit:'R$ por saca na data',yfmt:x=>nf(x),xlab:x=>x,xevery:1,timeAxis:false,nomean:1,zero:false,
   tipf:i=>`<b>Vender em ${xs[i]}</b> (R$/saca)<br>Para empatar: ${nf(BE[i])}<br>Dá para travar: ${TR[i]==null?'—':nf(TR[i])}<br>Costuma acontecer: ${nf(MD[i])} (ruim ${nf(P2[i])}, bom ${nf(P8[i])})`});
  {const H=window._sgh||3,c=calc(H),V=window.VIES||{curto:['LATERAL','fl']},vc=V.curto[0],{j,a,qb}=par();
   const vHoje=c.hold,vTr=c.trNet,net=x=>x==null?null:x*(1-qb)-a*H,vMed=net(c.med),vR=net(c.p20),vB=net(c.p80);
   const opts=[['Vender hoje',vHoje,`Recebe ${nf(p)} hoje e aplica a ${nf(j*100,1)}% ao mês até ${lab(H)}.`,'Sem risco de preço.'],
    ['Guardar e travar na bolsa',vTr,vTr==null?'Sem vencimento na bolsa para essa data.':`Trava hoje para ${lab(H)} (${nf(c.tr)} bruto), menos armazém e quebra.`,'Sem risco de preço; risco de diferencial e de margem na bolsa.'],
    ['Guardar sem travar',vMed,`Se o Cepea fizer o que costuma (mediana), menos armazém e quebra.`,`Ano ruim ${nf(vR)} · ano bom ${nf(vB)}. É aposta.`]];
   const best=opts.filter(o=>o[1]!=null).reduce((x,y)=>y[1]>x[1]?y:x);
   const card=o=>{const d=o[1]==null?null:o[1]-vHoje,isB=o===best;return `<div style="flex:1 1 220px;border:${isB?'2px solid var(--ink)':'1px solid var(--line)'};border-radius:12px;padding:12px 14px;background:var(--panel)"><div style="font-size:13px;color:var(--mute);font-weight:700">${o[0]}${isB?' · maior valor':''}</div><div style="font-size:26px;font-weight:800;margin:4px 0">${o[1]==null?'—':nf(o[1])} <small style="font-size:13px;font-weight:600">R$/saca em ${lab(H)}</small></div>${o===opts[0]?'<div style="font-size:13px;font-weight:700">referência</div>':`<div style="font-size:13px;font-weight:700">${d==null?'':(d>=0?'+':'−')+nf(Math.abs(d))+' R$/saca contra vender hoje'}</div>`}<div style="font-size:13px;margin-top:6px">${o[2]}</div><div style="font-size:12px;color:var(--mute);margin-top:4px">${o[3]}</div></div>`};
   const need=(c.be/p-1)*100;
   const read=vTr!=null&&vTr>=vHoje?`Travar para ${lab(H)} paga o custo de guardar: dá para guardar com ganho garantido.`:`Para ${lab(H)}, travar rende menos que vender hoje. Guardar sem travar só compensa se o Cepea passar de <b>${nf(c.be)} R$/saca</b> (${sg(need)}% sobre hoje); desde 2000, isso aconteceu em ${hist(H).filter(h=>p*(1+h.r)>c.be).length} de ${c.n} anos. Viés de curto prazo da casa: <b>${vc.toLowerCase()}</b>.`;
   $('#sgv').innerHTML=`<div style="width:100%"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b>Comparar até:</b><select id="sgh2"></select><span style="font-size:13px;color:var(--mute)">Todos os valores são o que você tem em ${lab(H)}, por saca, já descontados juros, armazém e quebra.</span></div><div style="display:flex;gap:10px;flex-wrap:wrap">${opts.map(card).join('')}</div><p style="margin:10px 0 0;font-size:15px">${read}</p></div>`;
   const s2=$('#sgh2');for(let i=1;i<=N;i++)s2.insertAdjacentHTML('beforeend',`<option value="${i}" ${i===H?'selected':''}>${lab(i)} (${i} ${i>1?'meses':'mês'})</option>`);s2.onchange=()=>{window._sgh=+s2.value;draw()};}

  const m3=calc(3),mh=(()=>{let k=1;for(let i=1;i<=N;i++){if(lab(i).startsWith('jun'))k=i}return k})(),cH=calc(mh);
  $('#sgk').innerHTML=[[`${nf(p)} R$/sc`,`${n} em ${dmy(d)}: preço de hoje`],[`${nf(m3.be)} R$/sc`,`Para empatar vendendo em ${lab(3)} (${sg((m3.be/p-1)*100)}% sobre hoje)`],[`${m3.tr==null?'—':nf(m3.tr)} R$/sc`,`Dá para travar hoje para ${lab(3)} (${m3.tr==null?'—':sg(m3.tr-m3.be)} R$/sc contra o empate)`],[`${m3.up} de ${m3.n} anos`,`em que o Cepea subiu de ${MS[m0]} até ${lab(3).split('/')[0]}`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
  const rows=[1,2,3,mh,N].filter((v,i,a)=>a.indexOf(v)===i).map(i=>{const c=calc(i);return `<tr><td>${lab(i)}</td><td class="n">${nf(c.be)}</td><td class="n">${c.tr==null?'—':nf(c.tr)}</td><td class="n"><b>${c.tr==null?'—':sg(c.tr-c.be)}</b></td><td class="n">${nf(c.med)}</td><td class="n">${nf(c.p20)} a ${nf(c.p80)}</td><td class="n">${c.up} de ${c.n}</td></tr>`}).join('');
  $('#sgt').innerHTML=`<thead><tr><th>Vender em</th><th class="n">Para empatar</th><th class="n">Dá para travar</th><th class="n">Trava − empate</th><th class="n">Costuma acontecer</th><th class="n">Ano ruim a ano bom</th><th class="n">Anos de alta</th></tr></thead><tbody>${rows}</tbody>`;
  const inv=CV.length>1&&CV[1].p<CV[0].p;
  $('#sgx').innerHTML=`<b>Como ler:</b> se a linha escura (travar) fica acima da marrom-clara (empatar), o mercado paga para você guardar: dá para travar hoje um preço que já cobre juros, armazém e quebra. Se fica abaixo, o mercado está pedindo o café já, e guardar só compensa se o preço subir.${m3.tr==null?'':` <b>Hoje, para ${lab(3)}, a trava fica ${m3.tr<m3.be?'abaixo':'acima'} do empate</b> (${nf(m3.tr)} contra ${nf(m3.be)} R$/sc)${inv?`; a bolsa está invertida: ${codMes(CV[0].c)} a ${nf(CV[0].p,1)} e ${codMes(CV[1].c)} a ${nf(CV[1].p,1)} ¢/lb`:''}.`} A linha verde mostra o que costuma acontecer, mas a faixa entre ano ruim e ano bom é larga: guardar sem travar é uma aposta. Para saber para que lado a casa acha que o preço vai, veja o <a href="#vies">Viés de Preço da Casa</a>; para o padrão de cada mês, <a href="#sazon">o que costuma acontecer em cada mês</a>.`;
  $('#sgn').innerHTML=`Contas: empate = (preço hoje × (1 + juros)<sup>meses</sup> + armazém × meses) ÷ (1 − quebra). Trava = preço hoje + (vencimento de NY da data − vencimento atual) × 1,32276 × dólar de hoje (${nf(FX,2)}); entre dois vencimentos, a curva é interpolada. Supõe dólar e diferencial iguais aos de hoje: travar só NY deixa esses dois em aberto (dá para travar o dólar à parte, ou fazer venda a termo em reais com a cooperativa). Histórico: Cepea mensal (média do mês) de ${MS[m0]} até o mês da venda, anos 2000 a ${y0-1}, só meses fechados. A inflação de cada época foi trocada pela dos últimos 12 meses (IPCA). A variação é a do Cepea; aplicada ao preço da Cocatrel ou de Varginha, supõe que os dois andam juntos. Juros, armazém e quebra são editáveis: use os seus.`;
  sim()};
 const sim=()=>{const m=+$('#smm').value,c=calc(m),{p}=P(),{j,a,qb}=par(),Q=+$('#smn').value||0,h=Math.min(100,Math.max(0,+$('#smh').value||0))/100,t=Math.min(1-h,Math.max(0,(+$('#smt').value||0)/100)),g=Math.max(0,1-h-t),cost=+$('#smc').value||CT;
  const vHoje=p*Math.pow(1+j,m),vTr=c.trNet,vG=x=>x==null?null:x*(1-qb)-a*m;
  const mix=x=>Q*(h*vHoje+t*(vTr??vHoje)+g*(vG(x)??vHoje));
  const sc=[['Ano ruim',c.p20],['Ano comum',c.med],['Ano bom',c.p80]];
  const strat=[['Vender tudo hoje',1,0,0],['Travar tudo hoje',0,1,0],['Guardar tudo sem travar',0,0,1],[`Sua mistura (${Math.round(h*100)}% hoje, ${Math.round(t*100)}% trava, ${Math.round(g*100)}% guarda)`,h,t,g]];
  const val=(s,x)=>Q*(s[1]*vHoje+s[2]*(vTr??vHoje)+s[3]*(vG(x)??vHoje));
  const fmt=v=>'R$ '+nf(v/1000,0)+' mil';
  $('#smt1').innerHTML=`<thead><tr><th>Estratégia, valor em ${lab(m)}</th>${sc.map(x=>`<th class="n">${x[0]}<br><small>Cepea ${nf(x[1])}</small></th>`).join('')}<th class="n">Diferença entre ano bom e ruim</th><th class="n">Margem sobre o custo (ano comum)</th></tr></thead><tbody>${strat.map((s,k)=>{const v=sc.map(x=>val(s,x[1]));return `<tr${k===3?' style="font-weight:700"':''}><td>${s[0]}</td>${v.map(x=>`<td class="n">${fmt(x)}</td>`).join('')}<td class="n">${fmt(v[2]-v[0])}</td><td class="n">${nf((v[1]/Q-cost*Math.pow(1+j,m))/(v[1]/Q)*100,0)}%</td></tr>`}).join('')}</tbody>`;
  const v0=val(strat[0],c.med),vm=val(strat[3],c.med),r=val(strat[3],c.p20),b=val(strat[3],c.p80);
  $('#smx').innerHTML=`Com ${nf(Q)} sacas e venda em ${lab(m)}, a sua mistura rende <b>${fmt(vm)}</b> num ano comum, contra ${fmt(v0)} vendendo tudo hoje e aplicando. Num ano ruim fica em ${fmt(r)}, num ano bom em ${fmt(b)}. Quanto mais café guardado sem travar, maior essa distância: é o risco que você está correndo.`};
 ['#sgp','#sgj','#sga','#sgq'].forEach(id=>$(id).addEventListener('input',draw));{const smL=e=>{const cl=v=>Math.min(100,Math.max(0,Math.round(+v||0)));let h=cl($('#smh').value),t=cl($('#smt').value);
  if(h+t>100){if(e&&e.target&&e.target.id==='smt')h=100-t;else t=100-h}// vender + travar nunca passa de 100%
  if(e&&e.target&&(+e.target.value!==(e.target.id==='smh'?h:t)||h+t<=100)){if(+$('#smh').value!==h)$('#smh').value=h;if(+$('#smt').value!==t)$('#smt').value=t}
  const sm=$('#smt').parentElement.querySelector('small');if(sm)sm.textContent=`O resto (${100-h-t}%) fica guardado sem travar`};
 ['#smh','#smt'].forEach(id=>{$(id).min=0;$(id).max=100;$(id).addEventListener('input',smL)});smL()}
 ['#smn','#smm','#smh','#smt','#smc'].forEach(id=>$(id).addEventListener('input',sim));
 watch('#sg1',draw);sim();})()}catch(e){console.error('segurar',e)}
/* NDVI */
try{if(S.ndvi)(()=>{const N=S.ndvi,PT=N.pts,doy=d=>{const t=new Date(d+'T00:00:00Z');return Math.round((t-Date.UTC(t.getUTCFullYear(),0,1))/864e5)+1};
 const SL=[];for(let x=1;x<=353;x+=16)SL.push(x);const ST=SL.indexOf(241),ORD=SL.slice(ST).concat(SL.slice(0,ST));
 const MS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'],slab=x=>{const t=new Date(Date.UTC(2001,0,x));return t.getUTCDate()+'/'+MS[t.getUTCMonth()]};
 const cy=d=>{const y=+d.slice(0,4);return doy(d)>=241?y:y-1};
 const q=(a,p)=>{const v=a.slice().sort((x,y)=>x-y);if(!v.length)return null;const k=(v.length-1)*p,f=Math.floor(k);return v[f]+(v[Math.min(f+1,v.length-1)]-v[f])*(k-f)};
 const prep=k=>{const R=N[k]||[],by={};R.forEach(([d,v])=>{const c=cy(d),s=ORD.indexOf(doy(d));if(s<0)return;(by[c]=by[c]||{})[s]=v});const ys=Object.keys(by).map(Number).sort();const cur=ys[ys.length-1];
  const hist=ORD.map((_,s)=>ys.filter(y=>y<cur&&by[y][s]!=null).map(y=>by[y][s]));return {R,by,ys,cur,hist}};
 const rel=k=>{const P=prep(k),L=P.R[P.R.length-1];if(!L)return null;const s=ORD.indexOf(doy(L[0])),h=P.hist[s],m=q(h,.5),rk=h.filter(x=>x<L[1]).length/h.length*100;
  const last4=P.R.slice(-4).map(([d,v])=>{const hh=P.hist[ORD.indexOf(doy(d))];return v-q(hh,.5)});return {d:L[0],v:L[1],m,rk,an:last4.reduce((a,b)=>a+b,0)/last4.length,n:h.length}};
 const nm=k=>PT[k][0];
 $('#ndk').innerHTML=Object.keys(PT).map(k=>{const r=rel(k);if(!r)return '';return `<div class="kpi"><b>${nf(r.v,2)}</b><span>${nm(k)} em ${r.d.slice(8,10)}/${r.d.slice(5,7)}/${r.d.slice(0,4)}: normal da época ${nf(r.m,2)}; maior que ${nf(r.rk,0)}% dos anos</span></div>`}).join('');
 let K='tp';const draw=()=>{const P=prep(K),xs=ORD.map(slab),c=P.cur,cv=ORD.map((_,s)=>P.by[c]&&P.by[c][s]!=null?P.by[c][s]:null),pv=ORD.map((_,s)=>P.by[c-1]&&P.by[c-1][s]!=null?P.by[c-1][s]:null);
  const md=P.hist.map(h=>q(h,.5)),lo=P.hist.map(h=>q(h,.1)),hi=P.hist.map(h=>q(h,.9));
  leg('#lgnd',[[C1,`Safra ${c}/${String(c+1).slice(2)} (set a ago)`],[C2,`${c-1}/${String(c).slice(2)}`],[C3,`Normal (mediana das safras ${P.ys[0]}/${String(P.ys[0]+1).slice(2)} a ${c-1}/${String(c).slice(2)})`],[CM,'Faixa normal: 10º a 90º percentil do valor do NDVI nessa data',1]]);
  chart($('#nd1 svg'),{xs,series:[{v:lo,c:CM,dash:1},{v:hi,c:CM,dash:1},{v:md,c:C3,w:2},{v:pv,c:C2,w:2},{v:cv,c:C1,w:3,dots:3}],unit:'NDVI (0 a 1)',yfmt:x=>nf(x,2),xlab:x=>x,timeAxis:false,nomean:1,zero:false,
   tipf:i=>`<b>${xs[i]}</b> · ${nm(K)}<br>${c}/${String(c+1).slice(2)}: ${cv[i]==null?'—':nf(cv[i],2)}<br>${c-1}/${String(c).slice(2)}: ${pv[i]==null?'—':nf(pv[i],2)}<br>Normal: ${nf(md[i],2)} (faixa normal, 10º a 90º percentil do índice: ${nf(lo[i],2)} a ${nf(hi[i],2)})`});
  const r=rel(K);$('#ndt').innerHTML=r?`Em ${nm(K)}, a média das últimas 4 imagens está <b>${nf(Math.abs(r.an),2)} ${r.an>=0?'acima':'abaixo'}</b> do normal da época. ${Math.abs(r.an)<0.03?'Dentro do normal: sem sinal de estresse visível do satélite.':r.an<0?'Abaixo do normal: vale cruzar com a chuva e o solo da região (seções ao lado) para ver se é seca de verdade ou nuvem.':'Acima do normal: lavoura bem enfolhada, sinal favorável para a próxima safra.'}${r.rk<20&&r.an>-0.03?` A última imagem sozinha está baixa (maior que só ${nf(r.rk,0)}% dos anos) mas as anteriores não: provavelmente é nuvem, não estresse. Espere a próxima imagem.`:''}`:'';
  $('#ndn').innerHTML=`Fonte: NASA MODIS/Terra MOD13Q1 (250 m, composição de 16 dias), pelo serviço ORNL DAAC. Mediana dos pixels válidos numa área de 4 × 4 km centrada na cidade. Normal = mediana da mesma data nas safras ${P.ys[0]}/${String(P.ys[0]+1).slice(2)} a ${c-1}/${String(c).slice(2)} (a safra vai de setembro a agosto). Última imagem: ${(P.R[P.R.length-1]||[''])[0]}; a NASA publica cada composição com 1 a 3 semanas de atraso.`;};
 watch('#nd1',draw);group('ndr',x=>{K=x;draw()});})()}catch(e){console.error('ndvi',e)}
/* curva: inversão em barras */
try{(()=>{const CV=(S.spr&&S.spr.curve)||[];if(CV.length<2)return;const MM={H:'mar',K:'mai',N:'jul',U:'set',Z:'dez'},lb=c=>MM[c[0]]+'/'+c.slice(1),f=CV[0];
 const xs=CV.slice(1).map(c=>lb(c[0])),d=CV.slice(1).map(c=>(c[2]/f[2]-1)*100),dm=CV.slice(1).map(c=>c[4]!=null&&f[4]!=null?(c[4]/f[4]-1)*100:null);
 const inv=d.filter(x=>x<0).length>d.length/2,last=d[d.length-1];
 $('#cvb').innerHTML=`<div class="mt ${inv?'dn':'up'}" style="display:block;font-size:17px;font-weight:600;line-height:1.45">${inv?`<b>Curva invertida:</b> o café para entregar mais à frente vale menos que o de agora. ${lb(CV[CV.length-1][0])} está ${nf(Math.abs(last),1)}% abaixo de ${lb(f[0])}. O mercado paga para ter café já e não paga para estocar; espera mais oferta à frente.`:`<b>Curva normal (carrego):</b> o café para entregar mais à frente vale mais que o de agora. A diferença paga juros e armazém de quem estoca; há café sobrando no curto prazo.`}</div>`;
 leg('#lgcvb',[[C2,'Abaixo do 1º vencimento (invertida)'],[C3,'Acima do 1º vencimento (normal)'],[CM,`1 mês antes (${f[6]?f[6].slice(8,10)+'/'+f[6].slice(5,7):''})`,1]]);
 watch('#cvb1',()=>bars($('#cvb1 svg'),{xs,v:d,col:x=>x<0?C2:C3,line:dm,lineC:CM,unit:`% em relação ao 1º vencimento (${lb(f[0])})`,yfmt:x=>nf(x,0)+'%',xlab:x=>x,xevery:1,timeAxis:false,tipf:i=>`<b>${xs[i]}</b><br>Hoje: ${nf(CV[i+1][2],2)} ¢/lb, ${d[i]>=0?'+':'−'}${nf(Math.abs(d[i]),1)}% sobre ${lb(f[0])}<br>1 mês antes: ${dm[i]==null?'—':(dm[i]>=0?'+':'−')+nf(Math.abs(dm[i]),1)+'%'}`}));})()}catch(e){console.error('curva barras',e)}
/* PARIDADE HOJE */
try{(()=>{const LB=1.32276,KD=S.kcd,CD=S.cepd,VG=(S.regp&&S.regp.Varginha&&S.regp.Varginha['Café Arábica Tipo 6 Duro Sc 60Kg'])||{};
 const kcm=Object.fromEntries(S.kc),cx=Object.fromEntries(S.comex.filter(r=>r[2]).map(r=>[r[0],r[2]]));
 const ymAdd=(ym,k)=>{let y=+ym.slice(0,4),m=+ym.slice(4)+k;while(m>12){m-=12;y++}while(m<1){m+=12;y--}return y+String(m).padStart(2,'0')};
 // Conab semanal: diferencial implícito e despesas
 const rows=S.csem.rows.filter(r=>r[9]!=null),cm={};rows.forEach(r=>{const ym=r[0].slice(0,4)+r[0].slice(5,7);(cm[ym]=cm[ym]||[]).push(r[9]/(LB*r[2])-r[1])});
 const cmM=Object.fromEntries(Object.entries(cm).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length]));
 // diferencial Comex: preço de exportação do mês M contra NY de M-2 = diferencial negociado em M-2
 const cx1={};Object.keys(cx).forEach(ym=>{const n=ymAdd(ym,-2);if(kcm[n])cx1[n]=cx[ym]/LB-kcm[n]});const cxd={};Object.keys(cx1).forEach(k=>{const v=[0,-1,-2].map(j=>cx1[ymAdd(k,j)]).filter(x=>x!=null);if(v.length===3)cxd[k]=v.reduce((p,q)=>p+q,0)/3});
 const both=Object.keys(cmM).filter(k=>cxd[k]!=null),err=both.map(k=>cmM[k]-cxd[k]).sort((a,b)=>a-b),adj=err.length?err[Math.floor(err.length/2)]:0;
 const sd=Math.sqrt(err.reduce((a,b)=>a+(b-adj)**2,0)/Math.max(1,err.length));
 const cxk=Object.keys(cxd).sort(),lastCx=cxk[cxk.length-1],difAuto=cxd[lastCx]+adj;
 const lr=rows[rows.length-1],desAuto=lr[9]-lr[10];
 const dI=$('#pdd'),eI=$('#pde');dI.value=Math.round(difAuto);eI.value=Math.round(desAuto);
 $('#pdds').innerHTML=`Estimado: ${nf(difAuto,0)} ¢/lb (exportação de ${ymLab(ymAdd(lastCx,2))}; erro típico ±${nf(sd,0)} ¢). O último implícito na Conab foi ${nf(cmM[Object.keys(cmM).sort().pop()],0)} ¢ (abr/2025). O preço médio do Comex mistura arábica e conilon, e atrasa quando NY anda rápido: use a faixa, não o número exato.`;
 $('#pdes').innerHTML=`Última da Conab: ${nf(desAuto,0)} R$/saca (${lr[0].split('-').reverse().join('/')})`;
 let V=0;const dd=Object.keys(CD).sort().filter(d=>d>='2024-01-01'&&KD[d]!=null);
 const difOn=d=>{const ym=d.slice(0,4)+d.slice(5,7);const k=cxk.filter(x=>x<=ym);return k.length?cxd[k[k.length-1]]+adj:difAuto};
 const draw=()=>{const svg=$('#pd1 svg');const dUser=+dI.value,eUser=+eI.value,useUser=(Math.round(difAuto)!==dUser);
  const fx=d=>CD[d][0]/CD[d][1];
  const par=d=>((KD[d]+(useUser?dUser:difOn(d)))*LB*fx(d))-eUser;
  const L=dd[dd.length-1],pL=par(L),cL=CD[L][0],vD=Object.keys(VG).sort(),vL=vD[vD.length-1],vv=VG[vL];
  const eF=useUser?0:sd*LB*fx(L),vP=regPar(VG),fol=pL-cL,folV=vv&&!(vP&&vP.n>=5)?pL-vv:null;
  // histórico da folga Conab (FOB fazenda − Cepea semanal) para comparar
  const fh=rows.filter(r=>r[11]).map(r=>r[10]-r[11]).sort((a,b)=>a-b),pct=x=>fh.filter(v=>v<=x).length/fh.length*100;
  $('#pdk').innerHTML=[[nf(pL,0),`paridade FOB na fazenda hoje, R$/saca (${L.split('-').reverse().join('/')}). Estimativa: de ${nf(pL-eF,0)} a ${nf(pL+eF,0)}`],[nf(cL,0),'Cepea no mesmo dia, R$/saca'],[(fol>=0?'+':'')+nf(fol,0),`folga contra o Cepea, R$/saca (${nf(fol/cL*100,1)}%). Com o erro da estimativa: de ${nf(fol-eF,0)} a ${nf(fol+eF,0)}`],[folV==null?'—':(folV>=0?'+':'')+nf(folV,0),vP&&vP.n>=5?`folga contra Varginha: preço parado desde ${vP.d.split('-').reverse().join('/')} na fonte`:`folga contra Varginha, R$/saca (${vL?vL.split('-').reverse().join('/'):''})`]].map(([a,b])=>`<div class="kpi"><b>${a}</b><span>${b}</span></div>`).join('');
  const ys=dd;let ser,unit,yf=x=>nf(x,0),tip;
  const conW={};rows.forEach(r=>conW[r[0]]=r);
  if(V===0){const cw=ys.map(d=>conW[d]?conW[d][10]:null);ser=[{v:ys.map(par),c:C1},{v:ys.map(d=>CD[d][0]),c:C2},{v:cw,c:'var(--ink)',dash:1,connect:1}];unit='R$ por saca';
   leg('#lgpd',[[C1,'Paridade FOB na fazenda (estimada, diária)'],[C2,'Cepea'],['var(--ink)','Paridade da Conab (semanal, até abr/2025)',1]]);
   tip=i=>{const d=ys[i];return `<b>${d.split('-').reverse().join('/')}</b><br>Paridade estimada: ${nf(par(d),0)}<br>Cepea: ${nf(CD[d][0],0)}${conW[d]?'<br>Conab: '+nf(conW[d][10],0):''}<br><span style="opacity:.8">NY ${nf(KD[d],1)}¢ · dif. ${nf(useUser?dUser:difOn(d),0)}¢ · dólar ${nf(fx(d),2)}</span>`}}
  else if(V<3){const pc=V===2,f=d=>pc?(par(d)/CD[d][0]-1)*100:par(d)-CD[d][0],cw=ys.map(d=>conW[d]&&conW[d][11]?(pc?(conW[d][10]/conW[d][11]-1)*100:conW[d][10]-conW[d][11]):null);
   ser=[{v:ys.map(f),c:C1},{v:cw,c:'var(--ink)',dash:1,connect:1}];unit=pc?'Folga, % do Cepea':'Folga, R$ por saca';yf=x=>nf(x,pc?1:0)+(pc?'%':'');
   leg('#lgpd',[[C1,'Paridade estimada menos Cepea'],['var(--ink)','Conab: FOB fazenda menos Cepea da semana',1]]);
   tip=i=>{const d=ys[i];return `<b>${d.split('-').reverse().join('/')}</b><br>Folga estimada: ${nf(f(d),pc?1:0)}${pc?'%':' R$'}${cw[i]!=null?'<br>Conab: '+nf(cw[i],pc?1:0)+(pc?'%':' R$'):''}`}}
  else{const xs=[...new Set([...Object.keys(cmM),...cxk])].sort().filter(x=>x>='202101');
   ser=[{v:xs.map(x=>cmM[x]??null),c:'var(--ink)',dots:3},{v:xs.map(x=>cxd[x]!=null?cxd[x]+adj:null),c:C1}];unit='Diferencial FOB Santos, ¢/lb';yf=x=>nf(x,0);
   leg('#lgpd',[['var(--ink)','Implícito na paridade da Conab'],[C1,'Estimado pelo Comex (ajustado)']]);
   chart(svg,{xs,series:ser,unit,yfmt:yf,xlab:x=>x.slice(4)==='01'?x.slice(0,4):'',xevery:1,timeAxis:false,nomean:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>Conab: ${cmM[xs[i]]!=null?nf(cmM[xs[i]],1):'—'}<br>Comex: ${cxd[xs[i]]!=null?nf(cxd[xs[i]]+adj,1):'—'}`});
   $('#pdt').innerHTML=`Os dois andam juntos (correlação ${nf(corr(both.map(k=>cmM[k]),both.map(k=>cxd[k])),2)} em ${both.length} meses), mas o Comex erra ±${nf(sd,0)} ¢/lb num mês típico: é o preço médio de todo café verde embarcado, de vários tipos e contratos fechados antes. Por isso o diferencial é uma estimativa; troque pelo número da sua cooperativa ou corretora quando tiver.`;return}
  chart(svg,{xs:ys,series:ser,unit,yfmt:yf,xlab:d=>ymLab(d.slice(0,4)+d.slice(5,7)),nomean:1,zero:V>0,tipf:tip});
  $('#pdt').innerHTML=V===0?`Quando a linha escura fica acima do preço pago, o exportador tem espaço para pagar mais: o físico está barato contra a bolsa. Quando fica abaixo, o mercado interno paga mais do que a exportação comporta (comum na entressafra).`:`A <b>folga</b> é a paridade estimada menos o Cepea do dia${V===2?', em % do Cepea':', em R$ por saca'}. A linha tracejada é a mesma conta com os números da própria Conab até abr/2025, para comparar com o histórico.`;
 };
 const corr=(a,b)=>{const n=a.length,ma=a.reduce((x,y)=>x+y,0)/n,mb=b.reduce((x,y)=>x+y,0)/n;let c=0,va=0,vb=0;for(let i=0;i<n;i++){c+=(a[i]-ma)*(b[i]-mb);va+=(a[i]-ma)**2;vb+=(b[i]-mb)**2}return c/Math.sqrt(va*vb)};
 $('#pdn').innerHTML=`Fontes: ICE (NY, 1º vencimento), Cepea/Esalq (indicador do arábica e dólar implícito), Comex Stat/MDIC (preço médio de exportação do café verde, NCM 0901.11), Conab (paridade semanal até ${lr[0].split('-').reverse().join('/')}). Ajuste do Comex: +${nf(adj,1)} ¢/lb, a mediana da diferença para a Conab em ${both.length} meses.`;
 watch('#pd1',draw);group('pdv',x=>{V=+x;draw()});[dI,eI].forEach(e=>e.addEventListener('input',draw));
})()}catch(e){console.error('parid',e)}
/* PREÇO POR CIDADE: direto da cooperativa de referência */
try{(()=>{const R=S.regp||{},cd=Object.keys(CEPD).sort(),dm=d=>d.split('-').reverse().join('/');
 const L=[['Três Pontas','Sul de Minas','Cocatrel','COC 01','https://portal.cocatrel.com.br/DPmercadoCafe.aspx'],['Varginha','Sul de Minas','Minasul','bebida dura tipo 6','https://www.minasul.com.br/'],['Campos Gerais','Sul de Minas','Coopercam','duro limpo','https://coopercam.com.br/cotacoes/'],['Machado','Sul de Minas','Coopama','duro tipo 6, meio da faixa','https://www.coopama.com.br/'],['Franca','Alta Mogiana (SP)','Cocapec','6 duro','https://www.cocapec.com.br/']];
 const sg=v=>(v>=0?'+':'−')+nf(Math.abs(v),0),coc=Object.fromEntries(COCK.filter(d=>COC[d]['COC 01']).map(d=>[d,COC[d]['COC 01']])),ck=Object.keys(coc).sort(),at=(o,K,d)=>{const k=K.filter(x=>x<=d).pop();return k?o(k):null};
 const row=(c,g,co,q,u,v,dt,x,y,n)=>`<tr><td>${c}<br><small>${g}</small></td><td><a href="${u}" target="_blank" rel="noopener">${co}</a><br><small>${q}</small></td><td class="n">${nf(v,0)}</td><td class="n"><b>${x==null?'—':sg(x)}</b></td><td class="n">${y==null?'—':sg(y)}</td><td class="n">${dt}</td><td class="n">${n}</td></tr>`;
 const rows=L.map(([c,g,co,q,u])=>{const o=c==='Três Pontas'?coc:(R[c]&&R[c][REGP])||{},ds=Object.keys(o).sort();if(!ds.length)return '';const d=last(ds),v=o[d],pr=regPar(o),par=c!=='Três Pontas'&&pr&&pr.n>=5,k=at(x=>coc[x],ck,d),e=at(x=>CEPD[x][0],cd,d);
  return row(c,g,co,q+(par?` · ⚠ sem mudança desde ${dm(pr.d)}`:''),u,v,dm(d),c==='Três Pontas'||par||k==null?null:v-k,par||e==null?null:v-e,nf(ds.length,0)+' dias')});
 const X=S.cooxm||{},xk=Object.keys(X).sort();if(xk.length){const m=last(xk),v=X[m][0],rf=S.refm[m],ce=S.cep.find(r=>r[0]===m);rows.push(row('Guaxupé','Sul de Minas','Cooxupé','média do mês, todos os cafés vendidos','https://psc.cooxupe.com.br/historical-price',v,ymLab(m),rf?v-rf[0]:null,ce?v-ce[1]:null,nf(xk.length,0)+' meses, desde '+xk[0].slice(0,4)))}
 $('#rsp').innerHTML=`<div class="scroll"><table class="res"><thead><tr><th>Cidade</th><th>Cooperativa</th><th class="n">Preço, R$/saca</th><th class="n">Menos Cocatrel COC 01, R$/saca</th><th class="n">Menos Cepea, R$/saca</th><th class="n">Data</th><th class="n">Histórico guardado</th></tr></thead><tbody>${rows.join('')}</tbody></table></div><p class="note">Preço lido no site de cada cooperativa. A comparação usa a Cocatrel e o Cepea do mesmo dia (ou do último dia antes); na Cooxupé, a média do mesmo mês. Positivo = pagou mais. Cada cooperativa tem a sua classificação de bebida e a sua forma de descontar imposto, então diferença pequena pode ser só de regra. Preço igual por 5 pregões ou mais ganha aviso e sai da comparação. Patrocínio (Expocacer) e Manhuaçu (Coocafé) ficaram de fora: não achamos cotação aberta no site delas.</p>`;
})()}catch(e){console.error('rsp',e)}
/* ICE */
(()=>{const IH=S.iceh,L=last(IH),O=S.iceo||{},od=Object.keys(O).sort(),oL=od.length?od[od.length-1]:null,dl=d=>d.split('-').reverse().join('/');
 const first=IH.find(r=>r[1]);
 $('#icek').innerHTML=[[nf(L[1]/1000,0)+' mil',`sacas certificadas no último pregão de ${ymLab(L[0])}`],[L[2]?nf(L[2]/1000,0)+' mil':'—',`delas são café brasileiro (${L[2]?nf(L[2]/L[1]*100,0):'—'}%)`],[L[3]?nf(L[3]/1000,0)+' mil':'—','sacas aguardando classificação'],[nf(IH[IH.length-13]?IH[IH.length-13][1]/1000:0,0)+' mil',`sacas certificadas 12 meses antes (${ymLab(IH[IH.length-13]?.[0]||L[0])})`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 // por mês: último pregão de cada mês com detalhe por origem; antes disso, só Brasil x outras (relatório mensal)
 const OM={};od.forEach(d=>{OM[d.slice(0,4)+d.slice(5,7)]=O[d]});
 const MS=IH.filter(r=>r[1]).map(r=>r[0]),TOP=['Brasil','Honduras','Uganda','Peru'],CL={Brasil:C1,Honduras:C2,Uganda:C3,Peru:'#8e5bd0','Demais origens':CM};
 const grp=ym=>{const o=OM[ym],r=IH.find(x=>x[0]===ym);if(o){const g={};let t=0;Object.entries(o).forEach(([k,v])=>{t+=v;const kk=TOP.includes(k)?k:'Demais origens';g[kk]=(g[kk]||0)+v});return {g,t,full:o}}
  if(r&&r[2]!=null&&r[2]!==''){return {g:{Brasil:r[2],'Demais origens':r[1]-r[2]},t:r[1]}}return null};
 const xs=[],D={},TT=[],FULL=[];['Brasil',...TOP.slice(1),'Demais origens'].forEach(k=>D[k]=[]);
 for(let k=1;k<MS.length;k++){const a=grp(MS[k-1]),b=grp(MS[k]);if(!a||!b)continue;const det=!!(OM[MS[k]]&&OM[MS[k-1]]);xs.push(MS[k]);
  Object.keys(D).forEach(c=>{if(!det&&TOP.slice(1).includes(c)){D[c].push(null);return}let va=a.g[c]||0,vb=b.g[c]||0;if(!det&&c==='Demais origens'){va=a.t-(a.g.Brasil||0);vb=b.t-(b.g.Brasil||0)}D[c].push((vb-va)/1000)});
  TT.push((b.t-a.t)/1000);FULL.push(det?[OM[MS[k-1]],OM[MS[k]]]:null)}
 const ks=Object.keys(D);
 $('#icev').innerHTML=`<p class="lede" style="margin-top:4px">Cada barra é quanto o estoque certificado mudou de um mês para o outro (último pregão de cada mês), separado pela origem do café. Barra acima de zero = entrou café; abaixo = saiu. A linha é a variação do total.${od.length<6?' O detalhe por país (Honduras, Uganda, Peru) está sendo baixado dos relatórios diários da ICE e vai aparecendo mês a mês; nos meses sem detalhe, a barra cinza junta todas as origens que não são o Brasil.':''}</p><div class="legend" id="lgiv"></div><div class="fig chart" id="iv1" style="height:330px"><svg></svg></div>
 <p class="lede"><b>Por que importa para o diferencial:</b> o exportador só manda café brasileiro para os armazéns da bolsa quando entregar na bolsa paga mais do que vender no físico, ou seja, quando o diferencial do Brasil está fraco. Esse café sai da oferta disponível no Brasil. Se o envio continuar forte junto com a exportação, sobra menos café no país e o diferencial tende a firmar mais à frente.</p>`;
 leg('#lgiv',[...ks.map(k=>[CL[k],k]),['var(--ink)','Variação do total (linha)']]);
 watch('#iv1',()=>chart($('#iv1 svg'),{xs,unit:'mil sacas (variação no mês)',bars:ks.map(k=>({v:D[k],c:CL[k]})),series:[{v:TT,c:'var(--ink)',dots:2,w:2}],nomean:1,yfmt:v=>nf(v),xlab:yrLab,xevery:1,
  tipf:i=>{let h=`<b>${ymLab(xs[i])} x mês anterior</b> (mil sacas)<br>Total: ${TT[i]>=0?'+':''}${nf(TT[i],1)}`;if(FULL[i]){const [a,b]=FULL[i];const all=[...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,((b[k]||0)-(a[k]||0))/1000]).filter(r=>Math.abs(r[1])>=0.05).sort((p,q)=>Math.abs(q[1])-Math.abs(p[1]));h+=all.map(r=>`<br>${r[0]}: ${r[1]>=0?'+':''}${nf(r[1],1)}`).join('')}else h+=ks.filter(k=>D[k][i]!=null).map(k=>`<br>${k==='Demais origens'?'Outras origens':k}: ${D[k][i]>=0?'+':''}${nf(D[k][i],1)}`).join('');return h}}));
 if(oL){const o=O[oL],t=Object.values(o).reduce((a,b)=>a+b,0),rows=Object.entries(o).sort((a,b)=>b[1]-a[1]);
  $('#icet').innerHTML=`<thead><tr><th>Origem (${dl(oL)})</th><th class="n">Sacas</th><th class="n">% do total</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td class="n">${nf(r[1])}</td><td class="n">${nf(r[1]/t*100,1)}%</td></tr>`).join('')}<tr style="font-weight:700"><td>Total</td><td class="n">${nf(t)}</td><td class="n">100%</td></tr></tbody>`;}})();
/* barras */
function bars(svg,o){const {xs,v,col,line,lineC,yfmt,xlab,tipf,xevery}=o;let {ymin,ymax}=o;
 const W=svg.clientWidth,H=svg.clientHeight,UN=unitOf(svg,o),m={l:54,r:26,t:UN?26:12,b:30};if(!W)return;
 const vals=v.concat(line||[]).filter(x=>x!=null);
 if(ymin==null)ymin=Math.min(0,...vals);if(ymax==null)ymax=Math.max(0,...vals)*1.06;
 const st=niceStep(ymax-ymin);ymin=Math.floor(ymin/st)*st;ymax=Math.ceil(ymax/st)*st;
 const n=xs.length,bw=(W-m.l-m.r)/n,X=i=>m.l+bw*(i+.5),Y=x=>m.t+(H-m.t-m.b)*(1-(x-ymin)/(ymax-ymin));
 let s=UN?`<text class="ax" x="4" y="12" style="font-weight:700">${esc(UN)}</text>`:'';for(let y=ymin;y<=ymax+1e-9;y+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)" ${Math.abs(y)<1e-9?'stroke-width="1.2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(y)+4}" text-anchor="end">${yfmt(y)}</text>`;
 const every=xevery||Math.ceil(n/(W<520?6:12));
 {const TA=o.timeAxis===false?null:timeAxis(xs,X,W,H,m);if(TA!=null)s+=TA;else xs.forEach((x,i)=>{const l=xlab(x,i);if(l&&(i%every===0||i===n-1))s+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle">${l}</text>`});}
 const w=Math.max(2,Math.min(28,bw-2));
 v.forEach((x,i)=>{if(x==null)return;const y0=Y(Math.max(0,ymin)),y1=Y(x);s+=`<rect x="${X(i)-w/2}" y="${Math.min(y0,y1)}" width="${w}" height="${Math.max(1,Math.abs(y1-y0))}" rx="2" fill="${typeof col==='function'?col(x,i):col}"/>`});
 if(line){let d='',on=false;line.forEach((x,i)=>{if(x==null){on=false;return}d+=(on?'L':'M')+X(i).toFixed(1)+','+Y(x).toFixed(1);on=true});s+=`<path d="${d}" fill="none" stroke="${lineC||CM}" stroke-width="2" stroke-dasharray="5 4"/>`}
 s+=`<line class="xh" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" stroke-width="1" style="display:none"/><rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${H}" fill="transparent" class="hit"/>`;
 svg.innerHTML=s;const hit=svg.querySelector('.hit'),xh=svg.querySelector('.xh');
 hit.addEventListener('pointermove',ev=>{const r=svg.getBoundingClientRect();const i=Math.max(0,Math.min(n-1,Math.floor((ev.clientX-r.left-m.l)/bw)));xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';showTip(ev,boldTip(tipf(i)))});
 hit.addEventListener('pointerleave',()=>{xh.style.display='none';hideTip()});
}
const segBtns=(id,attr,names)=>{$(id).innerHTML=names.map((t,i)=>`<button class="seg" data-${attr}="${i}" aria-pressed="${i===0}">${esc(t)}</button>`).join('')};
const GOOD='var(--s3)',BAD='var(--cherry)';
/* bienalidade */
const IB=S.ibge,BNS=[['Brasil · arábica (USDA)',U.y0,U.Brazil.ara.map(v=>v*1000)],['Brasil · arábica (Conab)',S.conabprod.y0,S.conabprod.ara.map(v=>v*1000)],...Object.entries(S.conabprod.reg).map(([k,v])=>[k.replace(' (arábica)',' · arábica (Conab)'),S.conabprod.y0,v.map(x=>x==null?null:x*1000)]),...['Minas Gerais','Sul/Sudoeste de Minas','Triângulo Mineiro/Alto Paranaíba','Zona da Mata','Três Pontas','Guaxupé','São Sebastião do Paraíso','Patrocínio','Manhuaçu'].map(k=>[k==='Triângulo Mineiro/Alto Paranaíba'?'Cerrado (Triângulo/Alto Paranaíba)':k==='Zona da Mata'?'Matas de Minas (Zona da Mata)':k,IB[k].y0,IB[k].prod])];
segBtns('#bnbtn','bn',BNS.map(b=>b[0]));let bn=0;
function drawBN(){const [nm,y0,p]=BNS[bn];const xs=p.map((_,i)=>y0+i);const yo=p.map((v,i)=>i&&p[i-1]&&v!=null?(v/p[i-1]-1)*100:null);
 const tip=i=>`<b>${nm} · ${xs[i]}${bn===0?'/'+String(xs[i]+1).slice(2):''}</b><br>Produção: ${nf(p[i])} mil sacas<br>Variação: ${yo[i]==null?'—':(yo[i]>0?'+':'')+nf(yo[i],1)+'%'}`;
 bars($('#bn1 svg'),{xs,v:yo,col:x=>x>=0?GOOD:BAD,yfmt:v=>v+'%',xlab:y=>String(y),tipf:tip});
 bars($('#bn2 svg'),{xs,v:p,col:(x,i)=>yo[i]==null?CM:yo[i]>=0?GOOD:BAD,yfmt:v=>nf(v),xlab:y=>String(y),tipf:tip,ymin:0});}
watch('#bn1',drawBN);watch('#bn2',drawBN);group('bn',v=>{bn=+v;drawBN()});
/* área e produtividade */
const AR=S.area,CP=S.conabprod;let ar=0;
const CIT=['Três Pontas','Guaxupé','São Sebastião do Paraíso','Patrocínio','Manhuaçu'],REGS=['Brasil','Sul/Sudoeste de Minas','Triângulo Mineiro/Alto Paranaíba','Zona da Mata'];
const RLab=k=>k==='Triângulo Mineiro/Alto Paranaíba'?'Cerrado (Triângulo)':k==='Zona da Mata'?'Matas (Zona da Mata)':k==='Sul/Sudoeste de Minas'?'Sul de Minas':k;
function drawA1(){const svg=$('#a1 svg');
 if(ar===0){leg('#lga',[[C1,'Em produção, total'],[C2,'Em formação, total'],[C3,'Em produção, arábica'],['#8e5bd0','Em formação, arábica']]);
  chart(svg,{xs:AR.yrs,series:[{v:AR.prod,c:C1,dots:3},{v:AR.form,c:C2,dots:3},{v:AR.aprod,c:C3,dots:3},{v:AR.aform,c:'#8e5bd0',dots:3}],yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:i=>`<b>${AR.yrs[i]}</b> (mil hectares)<br>Em produção: ${nf(AR.prod[i],1)}<br>Em formação: ${nf(AR.form[i],1)} (${nf(AR.form[i]/(AR.prod[i]+AR.form[i])*100,1)}% da área)<br>Arábica em produção: ${nf(AR.aprod[i],1)}<br>Arábica em formação: ${nf(AR.aform[i],1)}`});}
 else if(ar===1){const y0=IB['Brasil'].y0,xs=IB['Brasil'].area.map((_,i)=>y0+i);leg('#lga',CIT.map((k,j)=>[RC[j],k]));
  chart(svg,{xs,series:CIT.map((k,j)=>({v:IB[k].area,c:RC[j],dots:2})),yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:i=>`<b>${xs[i]}</b> · área colhida, mil hectares<br>`+CIT.map(k=>`${k}: ${nf(IB[k].area[i],1)}`).join('<br>')+'<br><span style="opacity:.8">'+REGS.map(k=>`${RLab(k)}: ${nf(IB[k].area[i],0)}`).join(' · ')+'</span>'});}
 else if(ar===2){const xs=CP.prod.map((_,i)=>CP.y0+i);const ap=i=>{const k=AR.yrs.indexOf(xs[i]);return k<0?null:AR.prod[k]};const aa=i=>{const k=AR.yrs.indexOf(xs[i]);return k<0?null:AR.aprod[k]};
  const Y=xs.map((_,i)=>CP.yld[i]??(CP.prod[i]&&ap(i)?CP.prod[i]*1000/ap(i):null)),YA=xs.map((_,i)=>CP.ara[i]&&aa(i)?CP.ara[i]*1000/aa(i):null);
  leg('#lga',[[C1,'Brasil total, sacas/ha'],[C3,'Arábica, sacas/ha']]);
  chart(svg,{xs,series:[{v:Y,c:C1,dots:3},{v:YA,c:C3,dots:3}],yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:i=>`<b>${xs[i]}</b><br>Brasil: ${nf(Y[i],1)} sc/ha${i>=2&&Y[i-2]?` (${Y[i]>=Y[i-2]?'+':''}${nf((Y[i]/Y[i-2]-1)*100,0)}% sobre 2 anos antes)`:''}${CP.prod[i]?`<br>Produção: ${nf(CP.prod[i],1)} mi sacas`:''}${YA[i]?`<br>Arábica: ${nf(YA[i],1)} sc/ha (${nf(CP.ara[i],1)} mi sacas)`:''}`});}
 else{const y0=IB['Brasil'].y0,xs=IB['Brasil'].area.map((_,i)=>y0+i),ks=[...REGS,'Três Pontas','Patrocínio','Manhuaçu'];const yl=k=>IB[k].prod.map((p,i)=>p&&IB[k].area[i]?p/IB[k].area[i]:null);
  leg('#lga',ks.map((k,j)=>[RC[j],RLab(k)]));
  chart(svg,{xs,series:ks.map((k,j)=>({v:yl(k),c:RC[j],dots:2,w:k==='Brasil'||k==='Três Pontas'?3:1.6})),yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:i=>`<b>${xs[i]}</b> · sacas por hectare (IBGE)<br>`+ks.map(k=>`${RLab(k)}: ${nf(yl(k)[i],1)}`).join('<br>')});}}
watch('#a1',drawA1);group('ar',v=>{ar=+v;drawA1()});
/* clima */
const CL=S.clima,CLN=Object.keys(CL);let cl=0;
segBtns('#clbtn','cl',CLN.map(k=>k+(k==='Patrocínio'?' (Cerrado)':k==='Manhuaçu'?' (Matas)':' (Sul de Minas)')));
function drawCL(){const c=CL[CLN[cl]],L=last(c.cum),fs=c.fc.reduce((a,b)=>a+b[1],0),fns=c.fn.reduce((a,b)=>a+b,0);
 const oY=+c.obs[1].slice(0,4),oM=+c.obs[1].slice(5,7)-1,rY=c.y0||oY-2,mN=(oY-rY)*12+oM,pm=(oM+11)%12;const novN=c.recent[mN-1],novNorm=c.norm[pm];
 $('#clk').innerHTML=[[nf(L[1])+' mm',`chuva desde 1º/set até ${L[0].split('-').reverse().join('/')}; média ${nf(L[2])} mm (${L[1]>=L[2]?'+':''}${nf((L[1]/L[2]-1)*100,0)}%)`],[nf(novN)+' mm',`em ${MES[pm]}/${String(pm===11?oY-1:oY).slice(2)}, último mês completo; média ${nf(novNorm)} mm`],[nf(fs)+' mm',`previstos nos próximos 16 dias; média ${nf(fns)} mm (${fs>=fns?'+':''}${nf((fs/fns-1)*100,0)}%)`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 const dl=d=>d.split('-').reverse().join('/');
 drawAN();
 bars($('#cl2 svg'),{xs:c.fc.map(r=>r[0]),v:c.fc.map(r=>r[1]),col:C1,line:c.fn,yfmt:v=>nf(v),xlab:x=>dl(x),xevery:3,ymin:0,tipf:i=>`<b>${dl(c.fc[i][0])}</b><br>Previsão: ${nf(c.fc[i][1],1)} mm<br>Média do dia: ${nf(c.fn[i],1)} mm`});
 const i24=Math.max(0,mN-23),r24=c.recent.slice(i24,mN+1),xs24=r24.map((_,k)=>{const m=i24+k;return String(rY+Math.floor(m/12))+String(m%12+1).padStart(2,'0')});
 bars($('#cl3 svg'),{xs:xs24,v:r24,col:(x,k)=>k===r24.length-1?'color-mix(in srgb,var(--s1) 45%,transparent)':C1,line:xs24.map(ym=>c.norm[+ym.slice(4)-1]),yfmt:v=>nf(v),xlab:ym=>ym.slice(4)==='01'||ym.slice(4)==='07'?ymLab(ym):'',xevery:1,ymin:0,tipf:k=>`<b>${ymLab(xs24[k])}</b>${k===r24.length-1?' (parcial)':''}<br>Chuva: ${nf(r24[k])} mm<br>Média: ${nf(c.norm[+xs24[k].slice(4)-1])} mm`});
 {const ec=c.ec46,gf=c.gefs,wn=ec.map(r=>Math.round(c.norm[+r[0].slice(5,7)-1]/30.4*7)),xs=ec.map(r=>r[0]),gv=xs.map(d=>{const r=gf.find(x=>x[0]===d);return r?r[1]:null});
  chart($('#cl5 svg'),{xs,series:[{v:ec.map(r=>r[1]),c:C1,dots:4,w:2.6},{v:gv,c:C2,dots:4,w:2.6},{v:wn,c:CM,dash:1,w:1.5}],yfmt:v=>nf(v),ymin:0,keep0:1,xlab:x=>x.slice(8)+'/'+x.slice(5,7),xevery:1,tipf:i=>{const g=gf.find(x=>x[0]===xs[i]);return `<b>Semana de ${xs[i].slice(8)}/${xs[i].slice(5,7)}</b><br>Europeu: ${nf(ec[i][1])} mm (metade dos cenários entre ${nf(ec[i][2])} e ${nf(ec[i][3])})<br>Americano: ${g?nf(g[1])+' mm (entre '+nf(g[2])+' e '+nf(g[3])+')':'—'}<br>Média da semana: ${nf(wn[i])} mm`}});
  const t4e=ec.slice(0,4).reduce((s,r)=>s+r[1],0),t4g=gf.slice(0,4).reduce((s,r)=>s+r[1],0),t4n=wn.slice(0,4).reduce((s,v)=>s+v,0);const pc=v=>(v>=t4n?'+':'')+nf((v/t4n-1)*100,0)+'%';
  $('#cl5t').innerHTML=`<p>Próximas 4 semanas em ${esc(CLN[cl])}: <b>europeu ${nf(t4e)} mm (${pc(t4e)})</b>, <b>americano ${nf(t4g)} mm (${pc(t4g)})</b>, contra ${nf(t4n)} mm da média 1991–2020 para essas mesmas semanas. O % é quanto cada modelo prevê acima (+) ou abaixo (−) dessa média.</p><p>${Math.abs(t4e-t4g)>t4n*0.2?`Os modelos divergem: ${t4g>t4e?'o americano está bem mais chuvoso que o europeu':'o europeu está bem mais chuvoso que o americano'}. Nessa situação o mercado costuma esperar a convergência das rodadas; em média o europeu tem acertado mais a partir da segunda semana, mas não sempre.`:'Os dois modelos concordam no volume, o que dá mais confiança à previsão.'} Semana 3 em diante, use como tendência: a faixa entre cenários é larga.</p>`;}
 const sv=[...c.seas,L[1]],sx=sv.map((_,i)=>1991+i),avg=c.seas.slice(0,30).reduce((a,b)=>a+b,0)/30;
 bars($('#cl4 svg'),{xs:sx,v:sv,col:(x,i)=>i===sv.length-1?'color-mix(in srgb,var(--s1) 45%,transparent)':x<avg*.85?BAD:C1,line:sx.map(()=>avg),yfmt:v=>nf(v),xlab:y=>String(y),ymin:0,tipf:i=>`<b>Set/${sx[i]} a ago/${sx[i]+1}</b>${i===sv.length-1?' (até agora)':''}<br>${nf(sv[i])} mm · média 1991–2020: ${nf(avg)} mm${i<sv.length-1&&sv[i]<avg*.85?'<br><b>Ano seco:</b> chuva 15% ou mais abaixo da média':''}`});
 if($('#cl4n'))$('#cl4n').innerHTML=`<b>Como ler:</b> cada barra é a chuva de setembro a agosto (um ano-safra). <span style="color:${BAD}">Barras vermelhas</span> são os anos secos, com chuva 15% ou mais abaixo da média 1991–2020 (${nf(avg)} mm). A última barra, mais clara, é o ano atual, ainda incompleto. A linha é a média.`;}
['#cl1','#cl2','#cl3','#cl4','#cl5'].forEach(s=>watch(s,drawCL));
let anSel=null;
function drawAN(){const dd=(()=>{const [y,m,d]=S.analog.d0.split('-');return +d+'/'+MES[+m-1]})();const n=CLN[cl],c=CL[n],A=S.analog.c[n];if(!A)return;
 const E=A.ens.find(r=>r[0]===A.eny),eRank=E[5],recE=eRank<=10;if(anSel==null||anSel.city!==n)anSel={city:n,k:recE?1:0};
 const sy=y=>y+'/'+String(y+1).slice(2);
 $('#anbtn').innerHTML=[`Ano mais parecido pela curva: ${sy(A.any)}`,`Ano com El Niño forte mais parecido: ${sy(A.eny)}`].map((t,i)=>`<button class="seg" data-anx="${i}" aria-pressed="${i===anSel.k}">${esc(t)}${(i===1)===recE?' · recomendado':''}</button>`).join('');
 $('#anbtn').querySelectorAll('button').forEach(b=>b.onclick=()=>{anSel.k=+b.dataset.anx;drawAN()});
 const ay=anSel.k?A.eny:A.any,av=anSel.k?A.en:A.an,N=av.length;
 const _t=new Date(),_ys=_t.getMonth()>=8?_t.getFullYear():_t.getFullYear()-1,d0=new Date(_ys,8,1),xs=[...Array(N)].map((_,k)=>{const d=new Date(d0);d.setDate(d.getDate()+3*k);return String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
 const mean=[];{let s=0;const d=new Date(d0);for(let i=0;i<N*3;i++){if(i%3===0)mean.push(Math.round(s));const m=d.getMonth();s+=c.norm[m]/new Date(d.getFullYear(),m+1,0).getDate();d.setDate(d.getDate()+1)}}
 const cur=c.cum.filter(r=>xs.includes(r[0])).map(r=>r[1]),kL=cur.length-1;const cu=xs.map((_,k)=>k<=kL?cur[k]:null);
 const proj=xs.map((_,k)=>k<kL?null:Math.round(cur[kL]+av[k]-av[kL]));
 const a1=av.map((v,k)=>k<=kL?v:null),a2=av.map((v,k)=>k>=kL?v:null);
 const col24='var(--r2)',col25=C3,colA=C2;
 $('#lgan').innerHTML=`<i style="background:${C1}"></i>2026/27 até ${xs[kL].split('-').reverse().join('/')} <i style="background:${C1};opacity:.55;margin-left:10px"></i>2026/27 se repetir ${sy(ay)} (tracejado) <i style="background:${colA};margin-left:10px"></i>Análogo ${sy(ay)} <i style="background:${col25};margin-left:10px"></i>2025/26 <i style="background:${col24};margin-left:10px"></i>2024/25 <i style="background:var(--mute);margin-left:10px"></i>Média 1991–2020`;
 const narrow=$('#cl1').clientWidth<560;
 chart($('#cl1 svg'),{xs,series:[{v:A.y24,c:col24,w:1.4},{v:A.y25,c:col25,w:1.4},{v:mean,c:CM,dash:1,w:1.5},{v:a1,c:colA,w:2},{v:a2,c:colA,w:2,dash:1},{v:proj,c:C1,w:2.2,dash:1},{v:cu,c:C1,w:3.2}],yfmt:v=>nf(v),ymin:0,keep0:1,xevery:1,
  xlab:(x,k)=>{const m=+x.slice(0,2);if(k>0&&+xs[k-1].slice(0,2)===m)return '';const mi=(m+3)%12;return narrow&&mi%2?'':MES[m-1]},
  tipf:k=>`<b>${xs[k].split('-').reverse().join('/')}</b><br>`+(cu[k]!=null?`2026/27: <b>${nf(cu[k])} mm</b><br>`:`2026/27 se repetir ${sy(ay)}: ${nf(proj[k])} mm<br>`)+`Análogo ${sy(ay)}: ${nf(av[k])} mm<br>2025/26: ${nf(A.y25[k])} mm<br>2024/25: ${nf(A.y24[k])} mm<br>Média: ${nf(mean[k])} mm`});
 const nm=A.norm,vr=x=>(x>=0?'+':'−')+nf(Math.abs(x-100),0)+'%',pc=(v,b)=>vr(v/b*100)+' contra a média',on=v=>v==null?'—':(v>0?'+':'')+nf(v,1);
 const rows=[...A.rank.map((r,i)=>[...r,i+1]),...A.ens.filter(r=>!A.rank.some(q=>q[0]===r[0])).map(r=>[r[0],r[1],r[2],r[3],r[4],r[6],r[5]])];
 $('#ant').innerHTML=`<tr><th>Safra</th><th>Posição</th><th>Distância</th><th>Até ${dd}</th><th>ONI out–dez</th><th>${dd}–31/mar</th><th>Safra inteira</th></tr>`+
  `<tr><td><b>2026/27</b></td><td></td><td></td><td><b>${nf(A.cur)} mm</b></td><td>${on(S.analog.oni_now)} (set–nov)</td><td>?</td><td>?</td></tr>`+
  rows.map(r=>`<tr${r[0]===ay?' style="background:var(--panel)"':''}><td>${r[0]===ay?'<b>':''}${sy(r[0])}${r[0]===ay?'</b>':''}${(S.analog.strong||[]).includes(r[0])?' · El Niño forte':''}</td><td>${r[6]}º</td><td>${nf(r[1])} mm</td><td>${nf(r[2])} mm</td><td>${on(r[5])}</td><td>${nf(r[3])} mm (${pc(r[3],nm[1])})</td><td>${nf(r[4])} mm (${pc(r[4],nm[2])})</td></tr>`).join('')+
  `<tr><td>Média 1991–2020</td><td></td><td></td><td>${nf(nm[0])} mm</td><td></td><td>${nf(nm[1])} mm</td><td>${nf(nm[2])} mm</td></tr>`;
 const top=A.rank.map(r=>r[3]/nm[1]*100),lo=Math.min(...top),hi=Math.max(...top),en=A.ens.map(r=>r[3]/nm[1]*100),R=A.rank[0];
 const pj=Math.round(A.cur+(anSel.k?E[3]:R[3]));
 $('#antx').innerHTML=`<p><b>Por que ${sy(A.any)} é a curva mais parecida:</b> entre os ${S.analog.n} anos-safra desde 1990, é o que tem a menor distância média para a curva de 2026/27 em ${esc(n)} (${nf(R[1])} mm), medida a cada 3 dias desde 1º de setembro. A distância pega volume e ritmo: um ano com o mesmo total mas que choveu tudo em outubro fica longe. Até ${dd} ele somava ${nf(R[2])} mm, contra ${nf(A.cur)} mm agora e ${nf(nm[0])} mm na média.</p>`+
 `<p><b>O que ela apontava para frente:</b> de ${dd} a 31/mar, ${sy(A.any)} teve ${nf(R[3])} mm (${pc(R[3],nm[1])}). Mas parecer até aqui não garante o resto: nos 5 anos mais parecidos a chuva de dez–mar variou de ${vr(lo)} a ${vr(hi)} contra a média. A chuva de setembro a novembro diz pouco sobre a de dezembro a março.</p>`+
 `<p><b>Por que olhar também ${sy(A.eny)}:</b> o que mais muda o verão é o oceano, e hoje o Pacífico está ${S.analog.oni_now>=1.5?'em El Niño forte':S.analog.oni_now>=0.5?'em El Niño':S.analog.oni_now<=-0.5?'em La Niña':'neutro'} (ONI ${on(S.analog.oni_now)}). ${sy(A.eny)} é o ano de El Niño forte com curva mais próxima (${E[5]}º lugar, distância ${nf(E[1])} mm); depois de ${dd} teve ${nf(E[3])} mm (${pc(E[3],nm[1])}). Nos ${S.analog.strong.length} El Niños fortes do histórico (${S.analog.strong.map(y=>String(y).slice(2)+'/'+String(y+1).slice(2)).join(', ')}) a chuva de dez–mar ficou entre ${vr(Math.min(...en))} e ${vr(Math.max(...en))} contra a média: em Minas o sinal do El Niño é fraco e irregular (mais calor e veranicos possíveis), bem mais claro no Sul do Brasil e no Norte/Nordeste.</p>`+
 `<p><b>Qual tomar como referência:</b> ${recE?`${sy(A.eny)}, porque junta as duas coisas: está entre os 10 anos mais parecidos na curva e tem o mesmo tipo de oceano. Por ele, ${esc(n)} chegaria a cerca de ${nf(Math.round(A.cur+E[3]))} mm em 31/mar.`:`${sy(A.any)}, a mais parecida na curva; aqui o ano de El Niño forte mais próximo fica longe (${E[5]}º lugar), então trate o El Niño como risco, não como base. Por ele, ${esc(n)} chegaria a cerca de ${nf(Math.round(A.cur+R[3]))} mm em 31/mar.`} Atualize a leitura a cada semana: o ano análogo muda conforme a chuva cai.</p>`;
}
(()=>{const nd=(c,d0,n)=>{let s=0;const d=new Date(d0+'T12:00:00');for(let k=0;k<n;k++){const m=d.getMonth();s+=c.norm[m]/new Date(d.getFullYear(),m+1,0).getDate();d.setDate(d.getDate()+1)}return s};
 const pc=(v,n)=>{const p=(v/n-1)*100;return `<span style="color:${p>=15?'var(--s1)':p<=-15?'var(--cherry)':'inherit'}">${p>=0?'+':''}${nf(p,0)}%</span>`};
 const reg=k=>k==='Patrocínio'?'Cerrado':k==='Manhuaçu'?'Matas':'Sul de Minas';
 let t1=`<thead><tr><th>Cidade</th><th class="n">7 dias</th><th class="n">vs média</th><th class="n">30 dias</th><th class="n">vs média</th><th class="n">Desde 1º/set</th><th class="n">vs média</th></tr></thead><tbody>`,t2=`<thead><tr><th>Cidade</th><th class="n">GFS 1–7</th><th class="n">ECMWF 1–7</th><th class="n">Média</th><th class="n">GFS 8–14</th><th class="n">ECMWF 8–14</th><th class="n">Média</th></tr></thead><tbody>`;
 const M=CL[CLN[0]].seas5.map(r=>r[0]);let t3=`<thead><tr><th>Cidade</th>${M.map(m=>`<th class="n">${MES[+m.slice(5)-1]}/${m.slice(2,4)}</th>`).join('')}</tr></thead><tbody>`;
 const S={};
 CLN.forEach(k=>{const c=CL[k],o=c.obs,L=last(c.cum);const sh=(d,k)=>{const t=new Date(d+'T12:00:00');t.setDate(t.getDate()+k);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')},n7=nd(c,sh(o[1],-6),7),n30=nd(c,o[0],30);
  t1+=`<tr><td>${esc(k)} <span class="note">(${reg(k)})</span></td><td class="n">${nf(o[2])}</td><td class="n">${pc(o[2],n7)}</td><td class="n">${nf(o[3])}</td><td class="n">${pc(o[3],n30)}</td><td class="n">${nf(L[1])}</td><td class="n">${pc(L[1],L[2])}</td></tr>`;
  const d=c.det,s=(a,i,j)=>a.slice(i,j).reduce((x,y)=>x+y,0),w1=nd(c,d.t0,7),w2=nd(c,sh(d.t0,7),7),g1=s(d.gfs,0,7),e1=s(d.ec,0,7),g2=s(d.gfs,7,14),e2=s(d.ec,7,14);
  t2+=`<tr><td>${esc(k)}</td><td class="n">${nf(g1)} ${pc(g1,w1)}</td><td class="n">${nf(e1)} ${pc(e1,w1)}</td><td class="n">${nf(w1)}</td><td class="n">${nf(g2)} ${pc(g2,w2)}</td><td class="n">${nf(e2)} ${pc(e2,w2)}</td><td class="n">${nf(w2)}</td></tr>`;
  t3+=`<tr><td>${esc(k)}</td>${c.seas5.map(r=>{const n=c.norm[+r[0].slice(5)-1];return `<td class="n">${nf(r[1])} mm ${pc(r[1],n)}</td>`}).join('')}</tr>`;
  S[k]={g:g1+g2,e:e1+e2,a30:(o[3]/n30-1)*100,aS:(L[1]/L[2]-1)*100,f14:((g1+e1)/2+(g2+e2)/2)/(w1+w2)*100-100,s:c.seas5.map(r=>(r[1]/c.norm[+r[0].slice(5)-1]-1)*100)};});
 $('#clt1').innerHTML=t1+'</tbody>';$('#clt2').innerHTML=t2+'</tbody>';$('#clt3').innerHTML=t3+'</tbody>';
 const sul=['Três Pontas','Guaxupé','Varginha'].map(k=>S[k]),av=f=>sul.reduce((s,x)=>s+f(x),0)/sul.length,dv=v=>`${nf(Math.abs(v),0)}% ${v>=0?'acima':'abaixo'} da média`,word=v=>v>=15?'acima da média':v<=-15?'abaixo da média':'perto da média';
 $('#clread').innerHTML=`<p><b>Sul de Minas:</b> desde 1º de setembro choveu ${dv(av(x=>x.aS))} nas três cidades, e nos últimos 30 dias ficou ${word(av(x=>x.a30))} (${av(x=>x.a30)>=0?'+':''}${nf(av(x=>x.a30),0)}%). Para os próximos 14 dias, a média dos dois modelos fica ${word(av(x=>x.f14))}. Nos meses seguintes, o europeu indica janeiro ${word(av(x=>x.s[0]))}, fevereiro ${word(av(x=>x.s[1]))} e março ${word(av(x=>x.s[2]))}.</p>
 <p><b>Cerrado (Patrocínio):</b> ${dv(S['Patrocínio'].aS)} desde setembro; próximos 14 dias ${word(S['Patrocínio'].f14)}; janeiro ${word(S['Patrocínio'].s[0])} e fevereiro ${word(S['Patrocínio'].s[1])} no europeu. <b>Matas de Minas (Manhuaçu):</b> ${dv(S['Manhuaçu'].aS)} desde setembro; próximos 14 dias ${word(S['Manhuaçu'].f14)} (americano ${nf(S['Manhuaçu'].g)} mm, europeu ${nf(S['Manhuaçu'].e)} mm).</p>
 <p><b>O que isso significa para o café:</b> a florada da safra 2027 já passou; pelos relatos de nov e dez/2026, foi prejudicada pelo excesso de chuva e pouca luz (florada em ondas no Sul de Minas e na Zona da Mata). De dezembro a março o que importa é o enchimento dos grãos: chuva perto ou acima da média é boa para o tamanho do grão, e o risco é o veranico (duas a três semanas secas e quentes). ${(()=>{const c=CH7(['Três Pontas','Guaxupé','Varginha']),f=av(x=>x.f14);return `Nos últimos 7 dias choveu em média ${nf(c.mm)} mm no Sul de Minas, contra ${nf(c.n)} mm no normal${c.p<50?': semana seca':''}. A previsão de 14 dias está em ${dv(f)}${f<=-50?', o que já é sinal de veranico':c.p<50&&f>-15?', ou seja, a chuva deve voltar':''}.`})()}${CLIMA?` Para o preço: a soma dos sinais de clima aponta safra 2027/28 <b>${CLIMA.lab}</b>${CLMOT.con.length?', por '+CLMOT.con.join('; '):''}.`:''}</p>`;})();group('cl',v=>{cl=+v;drawCL()});
/* ICE histórico */
const IH=S.iceh||[];let ic=0;
function drawI1(){const svg=$('#i1 svg');
 if(ic===0){const xs=IH.map(r=>r[0]);leg('#lgi',[[C1,'Total certificado'],[C2,'Dos quais café brasileiro'],[CM,'Aguardando classificação',1]]);
  chart(svg,{xs,series:[{v:IH.map(r=>r[1]/1000),c:C1,w:2.6},{v:IH.map(r=>r[2]==null?null:r[2]/1000),c:C2},{v:IH.map(r=>r[3]==null?null:r[3]/1000),c:CM,dash:1}],yfmt:v=>nf(v),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b> (mil sacas)<br>Certificado: ${nf(IH[i][1]/1000)}<br>Brasileiro: ${IH[i][2]==null?'—':nf(IH[i][2]/1000)}<br>Aguardando classificação: ${IH[i][3]==null?'—':nf(IH[i][3]/1000)}`});}
 else{const by={};IH.forEach(r=>{(by[r[0].slice(0,4)]??=Array(12).fill(null))[+r[0].slice(4)-1]=r[1]/1000});const ys=Object.keys(by).sort();const cur=last(ys),prv=ys[ys.length-2];
  leg('#lgi',[[C1,cur],[C2,prv],['#bba996',`${ys[0]} a ${ys[ys.length-3]}`]]);
  chart(svg,{xs:MES,series:ys.map(y=>({v:by[y],c:y===cur?C1:y===prv?C2:'#bba996',w:y===cur||y===prv?3:1.3,dots:y===cur?3:0})),yfmt:v=>nf(v),ymin:0,xlab:x=>x,xevery:1,tipf:i=>`<b>Fim de ${MES[i]}</b> (mil sacas)<br>`+ys.slice().reverse().map(y=>by[y][i]==null?'':`${y}: ${nf(by[y][i])}`).filter(Boolean).join('<br>')});}}
if(IH.length){watch('#i1',drawI1);group('ic',v=>{ic=+v;drawI1()});}

/* fundos */
let cf=0;function drawF1(){let series,tf,yf=v=>nf(v);
 if(cf===3){const W=S.cotw,X=W.map(r=>r[0]),dl=d=>d.split('-').reverse().join('/');leg('#lgf',[[C1,'Fundos: líquido em cada relatório semanal'],[C3,'Comprados'],[C2,'Vendidos']]);
  chart($('#f1 svg'),{xs:X,series:[{v:W.map(r=>r[1]-r[2]),c:C1,w:2.6},{v:W.map(r=>r[1]),c:C3},{v:W.map(r=>r[2]),c:C2}],unit:'mil contratos',yfmt:yf,xlab:(d,i)=>i===0||d.slice(5,7)!==X[i-1].slice(5,7)?MES[+d.slice(5,7)-1]+'/'+d.slice(2,4):'',xevery:1,tipf:i=>{const r=W[i],p=W[i-1],n=r[1]-r[2],q=p?n-(p[1]-p[2]):null;return `<b>Posição de ${dl(r[0])}</b><br>Comprados: ${nf(r[1],1)} mil · vendidos: ${nf(r[2],1)} mil<br>Líquido: ${nf(n,1)} mil${q==null?'':` (${q>=0?'+':'−'}${nf(Math.abs(q),1)} mil no relatório)`}<br>Contratos em aberto: ${nf(r[3],1)} mil`}});return}
 const A=S.cot,xs=A.map(r=>r[0]);
 if(cf===0){series=[{v:A.map(r=>r[2]-r[3]),c:C1},{v:A.map(r=>r[4]),c:CM,dash:1}];leg('#lgf',[[C1,'Fundos: líquido (comprados − vendidos)'],[CM,'Produtores e comerciantes: líquido',1]])}
 else if(cf===1){series=[{v:A.map(r=>r[2]),c:C3},{v:A.map(r=>r[3]),c:C2}];leg('#lgf',[[C3,'Fundos comprados'],[C2,'Fundos vendidos']])}
 else{series=[{v:A.map(r=>(r[2]-r[3])/r[1]*100),c:C1}];yf=v=>v+'%';leg('#lgf',[[C1,'Líquido dos fundos em % dos contratos em aberto']])}
 chart($('#f1 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:i=>{const r=A[i];return `<b>${ymLab(r[0])}</b><br>Fundos comprados: ${nf(r[2],1)} mil · vendidos: ${nf(r[3],1)} mil<br>Líquido: ${nf(r[2]-r[3],1)} mil (${nf((r[2]-r[3])/r[1]*100,0)}% do aberto)<br>Comerciais líquido: ${nf(r[4],1)} mil<br>Contratos em aberto: ${nf(r[1],1)} mil`}});}
watch('#f1',drawF1);group('cf',v=>{cf=+v;drawF1()});
/* margem regional */
const RG=S.reg,RN=Object.keys(RG.r),RC=[C1,C2,C3,'#8e5bd0','#c9a227','#d0508a','#6f5b4d'];let mm=0,on=new Set([0,1,2,3]);
/* margem do produtor no mapa da cadeia: a mesma do gráfico de margem */
{const d=RG.r[RN[0]],k=d.reduce((a,x,i)=>x?i:a,0),P=E.find(e=>e.n==='Produção'),at=y=>{const x=d[RG.yrs.indexOf(y)];return x?`${y}: ${nf(x[0],0)}%`:null},u=d.map((x,i)=>x&&RG.yrs[i]>=2018?x[0]:null).filter(v=>v!=null),y=RG.yrs[k],T=S.typ;
 P.mg=d[k][0];P.mgV=nf(d[k][0],0)+'%';
 P.mgT=`Arábica, safra ${y}: ${nf(d[k][0],0)}% (est.); ${[at(y-1),at(2018)].filter(Boolean).join('; ')}. Média de 2018 a ${y}: ${nf(u.reduce((a,b)=>a+b,0)/u.length,0)}%. Conta própria: preço Cepea menos custo variável da Conab, mediana das cidades. Ver a seção de margem abaixo.`;
 const st=(re,v)=>{const q=P.sub.find(z=>re.test(z[0]));if(q&&v)q[3]=`${nf(v[0],0)}% (${y}, est.)`};
 st(/^Arábica$/,d[k]);st(/empresarial/,T.E[T.yrs.indexOf(y)]);st(/familiar/,T.F[T.yrs.indexOf(y)]);ficha();drawMap();}
$('#regbtn').innerHTML='<span>Mostrar</span>'+RN.map((n,i)=>`<button class="seg rb" data-i="${i}" aria-pressed="${on.has(i)}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${RC[i]};margin-right:6px"></i>${esc(n.replace('Sul de Minas · ',''))}</button>`).join('');
document.querySelectorAll('.rb').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on.has(i)?on.delete(i):on.add(i);b.setAttribute('aria-pressed',on.has(i));drawM1()}));
const MI=[0,1,2,3],ML=['Margem bruta','Margem sobre custo total','Custo variável','Custo total'];
function drawM1(){const ids=[...on];const fm=v=>mm<2?pct(v):brl(v);
 const MY=window.MYMG,myv=MY?(mm<2?(MY.t===mm?MY.mg:null):(MY.t===mm-2?MY.c:null)):null;
 chart($('#m1 svg'),{xs:RG.yrs,series:ids.map(i=>({v:RG.r[RN[i]].map(d=>d?d[MI[mm]]:null),c:RC[i],dots:3})).concat(myv!=null?[{v:RG.yrs.map(()=>myv),c:'var(--ink)',dash:1}]:[]),yfmt:v=>mm<2?v+'%':nf(v),ymin:mm<2?-40:0,xlab:y=>y===2026?'2026*':String(y),
  tipf:k=>`<b>Safra ${RG.yrs[k]}${RG.yrs[k]===2026?' (est.)':''}</b> · preço Cepea ${brl(RG.r[RN[0]][k]?.[4]||0)}<br>`+ids.map(i=>{const d=RG.r[RN[i]][k];return `${esc(RN[i])}: ${d&&d[MI[mm]]!=null?fm(d[MI[mm]]):'—'}`}).join('<br>')+(myv!=null?`<br><b>Você (Minha margem): ${fm(myv)}</b>`:'')});if($('#heat'))heat();}
window.drawM1=drawM1;
function heat(){const yrs=RG.yrs;const fm=v=>mm<2?pct(v):nf(v);
 const cell=v=>{if(v==null)return['var(--na)','var(--ink)'];if(mm<2){if(v<0)return['var(--cherry)','#fff'];const f=Math.min(4,Math.floor(v/15));return[`var(--r${f})`,f>=3?'var(--rt4)':'var(--rt0)']}const f=Math.min(4,Math.floor(v/250));return[`var(--r${f})`,f>=3?'var(--rt4)':'var(--rt0)']};
 let h=`<thead><tr><th>${ML[mm]}</th>${yrs.map(y=>`<th class="n" style="text-align:center">${y===2026?'26*':String(y).slice(2)}</th>`).join('')}</tr></thead><tbody>`;
 RN.forEach(n=>{h+=`<tr><td class="rn">${esc(n)}</td>${RG.r[n].map((d,k)=>{const v=d?d[MI[mm]]:null;const[bg,fg]=cell(v);return `<td style="background:${bg};color:${fg}">${v==null?'—':fm(v)}</td>`}).join('')}</tr>`});$('#heat').innerHTML=h+'</tbody>';}
watch('#m1',drawM1);group('mm',v=>{mm=+v;drawM1()});
/* tipo */
let tm=0;watch('#t1',drawT1);function drawT1(){const T=S.typ;chart($('#t1 svg'),{xs:T.yrs,series:[{v:T.E.map(d=>d?d[tm]:null),c:C1,dots:3},{v:T.F.map(d=>d?d[tm]:null),c:C2,dots:3}],yfmt:v=>v+'%',ymin:-40,xlab:y=>y===2026?'2026*':String(y),tipf:k=>`<b>Safra ${T.yrs[k]}</b><br>Empresarial: ${T.E[k]&&T.E[k][tm]!=null?pct(T.E[k][tm]):'—'} (${T.E[k]?T.E[k][5]:0} cidades)<br>Familiar: ${T.F[k]&&T.F[k][tm]!=null?pct(T.F[k][tm]):'—'} (${T.F[k]?T.F[k][5]:0} cidades)`})}
group('t',v=>{tm=+v;drawT1()});
/* troca */
const H=S.troca;let hm=2;const fmt1=v=>nf(v,1);
function drawC4(){if(hm===2){const F=S.f20,xs=F.map(r=>r[0]),av=F.filter(r=>r[0]>='201101').reduce((s,r,_,A)=>s+r[2]/A.length,0);chart($('#c4 svg'),{xs,series:[{v:F.map(()=>av),c:CM,dash:1,w:1.5},{v:F.map(r=>r[2]),c:C1}],yfmt:v=>nf(v,1),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>${nf(F[i][2],2)} sacas por tonelada de 20-00-20<br>Adubo estimado: R$ ${nf(F[i][1])}/t<br>Ureia US$ ${nf(F[i][3])}/t · KCl US$ ${nf(F[i][4])}/t<br>Média desde 2011: ${nf(av,1)}`});return}
chart($('#c4 svg'),{xs:H.xs,series:[{v:H.A.map(d=>d?d[hm]:null),c:C1,dots:4}],yfmt:v=>hm?v+'%':nf(v),ymin:0,xlab:y=>String(y),tipf:i=>{const a=H.A[i];return `<b>Safra ${H.xs[i]}</b><br>`+(a?`${fmt1(a[0])} sacas/ha · ${fmt1(a[1])}% da receita<br><span style="opacity:.8">${a[3].map(m=>esc(m[0])+' '+fmt1(m[1])).join(' · ')}</span>`:'sem dados suficientes')}})}
watch('#c4',drawC4);group('h',v=>{hm=+v;drawC4()});

/* do pé à xícara */
(()=>{const $=s=>document.querySelector(s),group=(attr,fn)=>document.querySelectorAll(`[data-${attr}]`).forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll(`[data-${attr}]`).forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset[attr])}));const EC={ins:['Insumos','#8e5bd0'],pro:['Produtor','var(--s3)'],tra:['Trading, cooperativa, exportação e logística','var(--s1)'],tor:['Torrefação','#8a5a3c'],imp:['Impostos','var(--mute)'],var:['Varejo','var(--s2)'],caf:['Padaria ou cafeteria','var(--s2)']};
const MGP=(()=>{const d=RG.r[RN[0]],k=d.reduce((a,x,i)=>x?i:a,0);return [`${nf(d[k][0],0)}% (arábica, Conab ${RG.yrs[k]})`,`${nf(d[k][1],0)}% sobre custo total (Conab ${RG.yrs[k]})`]})();
const X=[
 {cur:'R$',p:45.86,un:'por kg (pacote de 500 g a R$ 22,93, jul/2026)',kp:[['R$ 45,86','preço do kg no supermercado (jul/2026)'],['1,19 kg','de café verde por kg torrado'],['R$ 25,40','de café verde por kg torrado (blend 50% arábica rio, 50% conilon)']],
  r:[['ins',4.8,'Adubo, defensivos, energia e combustível comprados pelo produtor','28% (Yara, 2025)','8,8% (Yara, 2025)',0.42],
     ['pro',19.3,'Recebe R$ 24,10 por kg torrado e paga os insumos; o resto cobre mão de obra, máquinas, terra e lucro',MGP[0],MGP[1],8.7],
     ['tra',1.3,'Corretor, cooperativa, rebenefício e frete até a indústria (mercado interno)','—','Cooxupé 2025: 2,8% de resultado operacional e 1,1% de sobras sobre o faturamento',0.28],
     ['tor',8.13,'Torra, embalagem (cerca de R$ 2), frete, marketing e lucro','31% (JDE Peet’s, dona de Pilão e Café do Ponto, 2025)','7,8% de lucro operacional e 8,0% de lucro líquido (JDE Peet’s, 2025)',2.6],
     ['imp',3.2,'ICMS reduzido de cesta básica (cerca de 7%, varia por estado; não conferido estado a estado); PIS/Cofins zerados pela Lei 12.839/2013','—','—',null],
     ['var',9.17,'Supermercado: loja, pessoal, perdas e lucro','17,4% (Assaí, 4º tri/2025); 22,9% (Kroger, EUA, 2025)','0,6% (Assaí, 2025); 0,7% (Kroger, 2025)',0.28]],
  n:'Café tradicional/extraforte, o mais vendido no Brasil (cerca de 3/4 do volume), feito com blend de arábica de bebida inferior e conilon. Fontes: VR (preço médio do pacote de 500 g, jul/2026); Cepea (arábica e conilon, jul/2026); Conab (custos de produção 2026); balanços de Yara, Cooxupé, JDE Peet’s, Assaí e Kroger (links abaixo).'},
 {cur:'R$',p:1254,un:'por kg de pó (xícara a R$ 8,78 com 7 g de café, set/2026)',kp:[['R$ 8,78','expresso pequeno, média de 50 padarias de SP (set/2026)'],['R$ 1.254','preço implícito do kg de café na xícara'],['R$ 0,22','é o café verde dentro de cada xícara']],
  r:[['ins',6.0,'Insumos do produtor','28% (Yara, 2025)','8,8% (Yara, 2025)',0.53],
     ['pro',24.0,'Recebe R$ 30,00 por kg torrado (arábica tipo 6)',MGP[0],MGP[1],10.8],
     ['tra',1.6,'Corretor, cooperativa e frete','—','Cooxupé 2025: 2,8% de resultado operacional e 1,1% de sobras sobre o faturamento',0.35],
     ['tor',58.4,'Torrefação vende a cerca de R$ 90/kg para food service (estimativa, sem pesquisa pública), muitas vezes com a máquina em comodato','31% (JDE Peet’s, 2025; não há balanço público de torrefação de food service)','7,8% (JDE Peet’s, 2025)',7.0],
     ['imp',100,'Simples Nacional ou lucro presumido, cerca de 8% da receita (estimativa; depende do faturamento)','—','—',null],
     ['caf',1064,'Aluguel, pessoal, máquina, energia, copo, açúcar, perdas e lucro','68,6% (Starbucks, ano fiscal 2025: custo de produto e distribuição = 31,4% da receita)','7,9% de lucro operacional (Starbucks, ano fiscal 2025)',99]],
  n:'Fontes: Procon-SP, pesquisa em 50 padarias da capital (22–23/set/2026); Cepea (arábica, set/2026); balanço anual da Starbucks (2025) como referência de cafeteria, porque padarias e cafeterias brasileiras não publicam balanço. O preço de venda da torrefação ao food service (R$ 90/kg) é estimativa nossa. Na cafeteria de especial, o café verde custa mais, mas a xícara também.'},
 {cur:'US$',p:20.39,un:'por kg (US$ 9,25 por libra, out/2026)',kp:[['US$ 20,39','preço do kg de café moído no supermercado dos EUA (BLS, out/2026)'],['R$ 104,60','o mesmo kg em reais (R$ 5,13 por dólar)'],['US$ 6,46','arábica brasileiro FOB Santos por kg torrado']],
  r:[['ins',1.17,'Insumos do produtor no Brasil','28% (Yara, 2025)','8,8% (Yara, 2025)',0.10],
     ['pro',4.67,'Recebe US$ 5,84 por kg torrado',MGP[0],MGP[1],2.1],
     ['tra',0.92,'Cooperativa e corretor (US$ 0,31), exportador até FOB Santos (US$ 0,31), frete marítimo, seguro e importação (US$ 0,30)','—','Cooxupé 2025: 2,8% de resultado operacional e 1,1% de sobras sobre o faturamento',0.07],
     ['tor',8.96,'Torrefação nos EUA: torra, embalagem, marca, distribuição e lucro','33,5% (Smucker, empresa toda, ano fiscal até abr/2026)','21,2% de lucro do segmento de café nos EUA (Smucker, antes de juros, impostos e despesas da sede)',3.3],
     ['imp',0,'Só 8 estados cobram imposto sobre vendas de alimentos de mercado (AARP, 2026); a sobretaxa extra sobre o café verde brasileiro caiu em 20/11/2025','—','—',null],
     ['var',4.67,'Supermercado americano','22,9% (Kroger, 2025)','0,7% (Kroger, 2025; 1,3% de lucro operacional, com baixa contábil de US$ 2,5 bi)',0.14]],
  n:'Fontes: BLS (preço médio do café 100% torrado e moído, out/2026, série APU0000717311); Cepea (arábica em US$, out/2026); Comex Stat (preço FOB); balanços de Smucker (dona de Folgers e Dunkin’ no varejo) e Kroger. A torrefação americana compra blends de várias origens; aqui o cálculo usa só arábica brasileiro como matéria-prima.'}];
const fm=(c,v,d)=>v==null?'—':c+' '+v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
function drawX(k){const x=X[k],d=x.p>200?0:2;
 $('#xk').innerHTML=x.kp.map(a=>`<div class="kpi"><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
 $('#xbar').innerHTML=x.r.filter(r=>r[1]>0).map(r=>{const w=r[1]/x.p*100;return `<div title="${EC[r[0]][0]}: ${w.toFixed(1)}%" style="flex:${r[1]} 0 0;background:${EC[r[0]][1]};min-width:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:700 13px 'Libre Franklin',sans-serif;overflow:hidden;white-space:nowrap">${w>=7?Math.round(w)+'%':''}</div>`}).join('');
 $('#xlg').innerHTML=x.r.map(r=>`<i style="background:${EC[r[0]][1]}"></i>${EC[r[0]][0]} ${(r[1]/x.p*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`).join(' &nbsp; ');
 $('#xt').innerHTML=`<thead><tr><th>Elo</th><th class="n">Fica com (${x.cur}/kg)</th><th class="n">% do preço final</th><th class="n">Lucro estimado (${x.cur}/kg)</th><th>Margem bruta (empresa de referência)</th><th>Margem líquida (empresa de referência)</th><th>O que esse dinheiro paga</th></tr></thead><tbody>`+x.r.map(r=>`<tr><td><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${EC[r[0]][1]};margin-right:6px"></i>${EC[r[0]][0]}</td><td class="n">${fm(x.cur,r[1],d)}</td><td class="n">${(r[1]/x.p*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</td><td class="n">${fm(x.cur,r[5],d)}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[2]}</td></tr>`).join('')+`<tr style="font-weight:700"><td>Consumidor paga</td><td class="n">${fm(x.cur,x.p,d)}</td><td class="n">100%</td><td></td><td></td><td></td><td>${x.un}</td></tr></tbody>`;
 $('#xn').textContent=x.n;}
drawX(0);group('xc',v=>drawX(+v));})();
/* ===== estoque/uso (barras) x preço (linha), dois eixos ===== */
let sbm=0;function drawSB(){const svg=$('#sb1 svg'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const m={l:50,r:56,t:14,b:30};
 const CPI=S.cpi,cref=CPI['2026'];
 const rows=YS.map((y,i)=>{const st=sbm===2?BSTU[i]:STU[i];let p=sbm===2?cyAvg(CEPU,y,7):cyAvg(KC,y,10);if(sbm===1&&p!=null)p=CPI[y]?p*cref/CPI[y]:null;return [y,st,p,i]}).filter(r=>r[1]!=null&&r[0]>=(sbm===2?1996:1990));
 const n=rows.length,bw=(W-m.l-m.r)/n,X=i=>m.l+bw*(i+.5);
 const smax=Math.max(...rows.map(r=>r[1])),sst=niceStep(smax),s1=Math.ceil(smax*1.05/sst)*sst,YL=v=>m.t+(H-m.t-m.b)*(1-v/s1);
 const pv=rows.map(r=>r[2]).filter(v=>v!=null),plo=Math.min(...pv),phi=Math.max(...pv),pst=niceStep(phi-plo);let p0=Math.floor((plo-(phi-plo)*.08)/pst)*pst;if(p0<0)p0=0;const p1=Math.ceil(phi*1.04/pst)*pst,YR=v=>m.t+(H-m.t-m.b)*(1-(v-p0)/(p1-p0));
 let s='';for(let v=0;v<=s1+1e-9;v+=sst)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${YL(v)}" y2="${YL(v)}" stroke="var(--line)"/><text class="ax" x="${m.l-6}" y="${YL(v)+4}" text-anchor="end">${nf(v)}%</text>`;
 for(let v=p0;v<=p1+1e-9;v+=pst)s+=`<text class="ax" x="${W-m.r+6}" y="${YR(v)+4}">${nf(v)}</text>`;
 const every=Math.ceil(n/(W<520?6:12));rows.forEach((r,i)=>{if(i%every===0||i===n-1)s+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle">${r[0]}</text>`});
 const w=Math.max(2,Math.min(22,bw-3));rows.forEach((r,i)=>{const fut=r[3]>=ni-1;s+=`<rect x="${X(i)-w/2}" y="${YL(r[1])}" width="${w}" height="${Math.max(1,YL(0)-YL(r[1]))}" rx="2" fill="var(--s3)" opacity="${r[3]===ni?.35:r[3]===ni-1?.6:1}"/>`});
 let d='',on=false;rows.forEach((r,i)=>{if(r[2]==null){on=false;return}d+=(on?'L':'M')+X(i).toFixed(1)+','+YR(r[2]).toFixed(1);on=true});s+=`<path d="${d}" fill="none" stroke="var(--s1)" stroke-width="2.4"/>`;
 rows.forEach((r,i)=>{if(r[2]!=null)s+=`<circle cx="${X(i)}" cy="${YR(r[2])}" r="3" fill="var(--s1)" stroke="var(--bg)" stroke-width="1.5"/>`});
 const PL=['NY, US¢/lb nominal','NY, US¢/lb de 2026','Cepea, US$/saca'][sbm];
 s+=`<text class="ax" transform="translate(11,${(m.t+H-m.b)/2}) rotate(-90)" text-anchor="middle">Estoque/uso</text><text class="ax" transform="translate(${W-6},${(m.t+H-m.b)/2}) rotate(90)" text-anchor="middle">${PL}</text>`;
 s+=`<line class="xh" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" style="display:none"/><rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${H}" fill="transparent" class="hit"/>`;
 svg.innerHTML=s;const hit=svg.querySelector('.hit'),xh=svg.querySelector('.xh');
 hit.addEventListener('pointermove',ev=>{const rc=svg.getBoundingClientRect();const i=Math.max(0,Math.min(n-1,Math.floor((ev.clientX-rc.left-m.l)/bw)));const r=rows[i];xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';
  showTip(ev,`<b>${sbm===2?'Brasil':'Mundo'} ${sy(r[0])}</b><br>Estoque/uso: ${nf(r[1],1)}%<br>Preço médio (${PL}): ${r[2]==null?'— (safra ainda sem preço)':nf(r[2],sbm===2?0:1)}${r[3]===ni?'<br><i>Ano-safra em andamento: preço é a média dos meses já passados</i>':''}`)});
 hit.addEventListener('pointerleave',()=>{xh.style.display='none';hideTip()});
 leg('#lgsb',[['var(--s3)',(sbm===2?'Estoque final ÷ (consumo + exportação), Brasil':'Estoque final ÷ consumo, mundo')+' (barra, eixo esquerdo)'],['var(--s1)','Preço médio do ano-safra (linha, eixo direito)']]);}
watch('#sb1',drawSB);group('sb',v=>{sbm=+v;drawSB()});
/* ===== balanço: USDA x Conab+ABIC+exportações ===== */
const BTH0=$('#bt').innerHTML,LGB0=$('#lgb').innerHTML,BN0=$('#bnote').innerHTML;let bbm=0;
const AB=S.abicbal.map(r=>{const co=r[3]==null?21.4:r[3];return {y:r[0],pr:r[1],ex:r[2],co,coE:r[3]==null,sob:r[1]!=null&&r[2]!=null?r[1]-r[2]-co:null}});
function drawB1(){if(bbm===0){chart($('#b1 svg'),{xs:YS,bars:[{v:B.cons,c:C3},{v:B.exp,c:C2}],series:[{v:B.prod,c:C1,dots:3,w:2.6},{v:B.es,c:CM,dots:3},{v:B.bs.map((v,i)=>v+B.prod[i]+B.imp[i]),c:'#8e5bd0',dash:1}],yfmt:v=>nf(v),xlab:y=>String(y),tipf:i=>`<b>Safra ${sy(YS[i])}</b> (mi sacas)<br>Oferta (est. inicial + produção + importação): ${nf(B.bs[i]+B.prod[i]+B.imp[i],1)}<br>Produção: ${nf(B.prod[i],1)}<br>Demanda: ${nf(B.cons[i]+B.exp[i],1)}<br>· consumo interno ${nf(B.cons[i],1)}<br>· exportação ${nf(B.exp[i],1)}<br>Estoque final: ${nf(B.es[i],1)}`});return}
 const xs=AB.map(a=>a.y);
 chart($('#b1 svg'),{xs,bars:[{v:AB.map(a=>a.co),c:C3},{v:AB.map(a=>a.ex),c:C2}],series:[{v:AB.map(a=>a.pr),c:C1,dots:3,w:2.6},{v:AB.map(a=>a.sob),c:'var(--cherry)',dots:3,dash:1}],yfmt:v=>nf(v),xlab:y=>String(y),
  tipf:i=>{const a=AB[i];return `<b>Safra ${a.y}/${String(a.y+1).slice(2)}</b> (mi sacas)<br>Produção Conab: ${nf(a.pr,1)}<br>Exportação (Comex, jul–jun, todas as formas em grão verde): ${nf(a.ex,1)}<br>Consumo interno ABIC: ${nf(a.co,1)}${a.coE?' (estimado, ABIC ainda não publicou)':''}<br>Sobra (produção − exportação − consumo): ${nf(a.sob,1)}`}});}
function setBB(){if(bbm===0){$('#bt').innerHTML=BTH0;$('#lgb').innerHTML=LGB0;$('#bnote').innerHTML=BN0;}else{
 leg('#lgb',[[C3,'Consumo interno ABIC (barra)'],[C2,'Exportação (barra)'],[C1,'Produção Conab'],['var(--cherry)','Sobra = produção − exportação − consumo']]);
 let h=`<thead><tr><th>Safra</th><th class="n">Produção Conab</th><th class="n">Exportação</th><th class="n">Consumo ABIC</th><th class="n">Sobra</th></tr></thead><tbody>`;
 AB.slice(-10).forEach(a=>h+=`<tr${a.sob<0?' style="color:var(--cherry)"':''}><td>${a.y}/${String(a.y+1).slice(2)}</td><td class="n">${nf(a.pr,1)}</td><td class="n">${nf(a.ex,1)}</td><td class="n">${nf(a.co,1)}${a.coE?'*':''}</td><td class="n">${nf(a.sob,1)}</td></tr>`);
 $('#bt').innerHTML=h+'</tbody>';
 $('#bnote').innerHTML=`Montado aqui do jeito que o Cecafé, a ABIC e as consultorias fazem, mas sem estoque inicial (ninguém publica um número oficial de estoque privado no Brasil). Produção: Conab, arábica + conilon. Exportação: Comex Stat, ano-safra julho a junho, café verde + solúvel convertido (×2,6) + torrado (×1,19), que é a conta do Cecafé. Consumo: ABIC, ano de novembro a outubro, valores das divulgações anuais compilados aqui (2025 = 21,4 mi sc conferido; *2026 estimado igual a 2025). <b>Sobra negativa</b> é impossível na vida real: significa que a Conab subestimou a produção daquele ano (ou havia estoque antigo saindo). Por isso o mercado costuma usar números de produção maiores que os da Conab, como os do USDA e das consultorias.`;}
 drawB1();}
watch('#b1',drawB1);group('bb',v=>{bbm=+v;setBB()});
/* ===== bienalidade: exceções ===== */
const BXM={2005:'Matas de Minas tem ciclo próprio, com florada mais tardia e muita lavoura de montanha; o ciclo fica deslocado em relação ao Sul de Minas.',2011:'Matas de Minas com ciclo invertido em relação ao resto de Minas; chuva boa na florada de 2010.'};
const BXR={2007:'Seca no fim de 2006 e começo de 2007; variação pequena.',2009:'Lavouras renovadas entrando em produção e revisão da estimativa municipal do IBGE.',2013:'Ano que deveria ser de baixa ficou estável: florada boa em 2012 e lavouras novas compensaram.',
 2014:'Seca e calor recorde em janeiro e fevereiro de 2014, na fase de enchimento dos grãos: o ano de alta virou ano de queda.',2015:'Efeito da seca de 2014: plantas esgotadas e pouco ramo novo; a recuperação ficou para 2016.',2016:'Volta forte depois de dois anos ruins (2014 e 2015), com plantas descansadas e chuva boa na florada. O salto de Três Pontas parte de uma base muito baixa.',2017:'Lavouras renovadas após a seca de 2014 entrando em produção.',2018:'Safra recorde no Brasil todo; o ano anterior já tinha subido por renovação.',2019:'Calor e veranico entre dezembro de 2018 e janeiro de 2019.',
 2022:'Geadas de julho de 2021 e seca de 2021 no Sul de Minas e no Cerrado: o ano de alta veio com queda.',2023:'Recuperação depois da geada: o ciclo foi reiniciado pelas geadas e pelas podas de 2021, então 2023 subiu mesmo sendo ano de baixa no ciclo antigo.',2024:'Ciclo reiniciado pela geada de 2021: a alta de 2024 segue a de 2023. Calor e chuva irregular na florada de 2023 limitaram o ganho.'};
const bxr=(y,v)=>y===2025?(v<0?'Seca e calor de 2024, com florada fraca em setembro e outubro de 2024: a safra de alta veio menor.':'Recuperação local depois de um 2024 fraco; o resultado varia muito de município para município.'):Math.abs(v)<3?'Variação pequena (menos de 3%): na prática a safra ficou estável, e o ciclo achatou mais do que quebrou. '+((/Mata|Manhuaçu/.test(BNS[bn][0])&&BXM[y])||BXR[y]||''):((/Mata|Manhuaçu/.test(BNS[bn][0])&&BXM[y])||BXR[y]||'Sem um evento climático marcante conhecido: provavelmente poda, renovação de lavouras ou revisão da estimativa do IBGE (não conferido).');
const BXS={2014:['https://www.canalrural.com.br/agricultura/cafe/safra-2015-cafe-deve-diminuir-56914/','Canal Rural/Conab'],2015:['https://www.canalrural.com.br/agricultura/cafe/safra-2015-cafe-deve-diminuir-56914/','Canal Rural/Conab'],2022:['https://cnabrasil.org.br/noticias/cafe-safra-2022-sentira-as-adversidades-climaticas','CNA'],2023:['https://cnabrasil.org.br/noticias/cafe-safra-2022-sentira-as-adversidades-climaticas','CNA, sobre a geada de 2021'],2025:['https://www.canalrural.com.br/agricultura/estimativa-aponta-queda-de-44-na-producao-de-cafe-em-2025-diz-conab/','Canal Rural/Conab']};
const bxs=y=>BXS[y]?` <a href="${BXS[y][0]}" target="_blank" rel="noopener">(fonte: ${BXS[y][1]})</a>`:' <i style="opacity:.75">(motivo provável, ainda não conferido em fonte)</i>';
function drawBX(){const [nm,y0,p]=BNS[bn];const yo=p.map((v,i)=>i&&p[i-1]&&v!=null?(v/p[i-1]-1)*100:null);const rows=[];
 for(let i=2;i<p.length;i++){if(yo[i]==null||yo[i-1]==null||y0+i<2000)continue;if((yo[i]>0)===(yo[i-1]>0))rows.push([y0+i,yo[i-1],yo[i]])}
 $('#bnx').innerHTML=`<thead><tr><th>Ano</th><th class="n">Ano anterior</th><th class="n">Este ano</th><th>O que esperar pelo ciclo</th><th>Motivo provável</th></tr></thead><tbody>`+(rows.length?rows.map(r=>`<tr><td>${bn===0?sy(r[0]):r[0]}</td><td class="n">${r[1]>0?'+':''}${nf(r[1],0)}%</td><td class="n">${r[2]>0?'+':''}${nf(r[2],0)}%</td><td>${r[1]>0?'queda':'alta'}</td><td>${bxr(r[0],r[2])}${bxs(r[0])}</td></tr>`).join(''):'<tr><td colspan="5">Nenhum ano fora do padrão desde 2000.</td></tr>')+'</tbody>';}
drawBX();group('bn',()=>drawBX());
/* ===== curva e diferenças ===== */
(()=>{const cv=S.spr.curve,ML={F:'jan',G:'fev',H:'mar',J:'abr',K:'mai',M:'jun',N:'jul',Q:'ago',U:'set',V:'out',X:'nov',Z:'dez'},lab=c=>ML[c[0]]+'/'+c.slice(1);
 let cu=1;const cvx=(v,d)=>v==null?null:cu?v*1.32276*(fxOn(d)||1):v,u=()=>cu?'R$/sc':'US¢/lb';
 const drawCV=()=>{const has=cv[0].length>3;leg('#lgcv',has?[[C1,`Hoje (${cv[0][1].split('-').reverse().join('/')})`],[C2,`1 semana antes (${(cv[0][5]||'').split('-').reverse().join('/')})`,1],[CM,`1 mês antes (${(cv[0][6]||'').split('-').reverse().join('/')})`,1]]:[[C1,'Hoje']]);
  chart($('#cv1 svg'),{xs:cv.map(c=>c[0]),unit:cu?'R$ por saca de 60 kg':'US¢ por libra-peso',series:[{v:cv.map(c=>cvx(c[2],c[1])),c:C1,dots:4,w:2.6},...(has?[{v:cv.map(c=>cvx(c[3],c[5])),c:C2,dots:3,dash:1},{v:cv.map(c=>cvx(c[4],c[6])),c:CM,dots:3,dash:1}]:[])],nomean:1,yfmt:v=>nf(v),xlab:c=>lab(c),xevery:1,
   tipf:i=>{const c=cv[i];return `<b>Entrega em ${lab(c[0])}</b><br>Hoje: ${nf(cvx(c[2],c[1]),cu?0:2)} ${u()}${c[3]!=null?`<br>1 semana antes: ${nf(cvx(c[3],c[5]),cu?0:2)} ${u()}`:''}${c[4]!=null?`<br>1 mês antes: ${nf(cvx(c[4],c[6]),cu?0:2)} ${u()}`:''}${cu?`<br><span style="opacity:.8">Conversão: US¢/lb × 1,32276 × dólar de ${nf(fxOn(c[1])||0,2)} R$ (${fxSrc(c[1])}, ${c[1].split('-').reverse().join('/')}); as curvas antigas usam o dólar do dia delas</span>`:''}${i?`<br>Diferença para a entrega anterior: ${nf(cvx(c[2],c[1])-cvx(cv[i-1][2],cv[i-1][1]),cu?0:2)} ${u()}`:''}`}})};
 watch('#cv1',drawCV);group('cvu',v=>{cu=+v;drawCV()});
 const m1=Object.fromEntries(S.spr.s1),m2=Object.fromEntries(S.spr.s2),ds=[...new Set([...S.spr.s1.map(r=>r[0]),...S.spr.s2.map(r=>r[0])])].sort();
 const dl=d=>d.slice(6)+'/'+d.slice(4,6)+'/'+d.slice(2,4);
 watch('#cv2',()=>chart($('#cv2 svg'),{xs:ds,series:[{v:ds.map(d=>m1[d]??null),c:C1},{v:ds.map(d=>m2[d]??null),c:C2}],keep0:1,yfmt:v=>nf(v),xlab:(d,i)=>d.slice(6)<='07'&&['01','04','07','10'].includes(d.slice(4,6))?MES[+d.slice(4,6)-1]+'/'+d.slice(2,4):'',xevery:1,tipf:i=>`<b>${dl(ds[i])}</b><br>1º − 2º vencimento: ${m1[ds[i]]==null?'—':nf(m1[ds[i]],2)}<br>2º − 3º vencimento: ${m2[ds[i]]==null?'—':nf(m2[ds[i]],2)}`}));
 const a=cv[1][2],z=last(cv)[2],l1=last(S.spr.s1),l2=last(S.spr.s2),mn1=Math.min(...S.spr.s1.map(r=>r[1])),mx1=Math.max(...S.spr.s1.map(r=>r[1]));
 $('#cvt').innerHTML=`<b>Leitura de hoje:</b> a curva está ${a>z?'<b>invertida</b>':'<b>normal</b>'}: o ${lab(cv[1][0])} vale ${nf(a,2)}¢, ${nf(Math.abs(a-z),1)}¢ (${nf(Math.abs(a/z-1)*100,1)}%) ${a>z?'acima':'abaixo'} do ${lab(last(cv)[0])} (${nf(z,2)}¢). A diferença ${lab(cv[0][0])} − ${lab(cv[1][0])} fechou em ${nf(l1[1],2)}¢ em ${dl(l1[0])} (o 1º − 2º vencimento ficou entre ${nf(mn1,1)} e ${nf(mx1,1)} desde dez/2024) e o ${lab(cv[1][0])} − ${lab(cv[2][0])} em ${nf(l2[1],2)}¢. ${l1[1]>0.5?'Diferença positiva: o mercado paga prêmio para ter café agora.':l1[1]<-0.5?'Diferença negativa: há café disponível agora e o mercado paga para estocar.':'Diferença perto de zero: sem aperto no curto prazo.'} ${(()=>{const H=S.iceh,q=last(H),w=H[H.length-3],c=(q[1]/w[1]-1)*100,pb=H.filter(r=>r[1]>q[1]).length/H.length*100;return `O estoque certificado está em ${nf(q[1]/1000,0)} mil sacas em ${ymLab(q[0])} (${c>=0?'+':'−'}${nf(Math.abs(c),0)}% desde ${ymLab(w[0])}; ${nf(pb,0)}% dos meses desde ${H[0][0].slice(0,4)} tiveram mais). ${c>10&&l1[1]>0.5?'O estoque subindo alivia o aperto, mas a diferença positiva mostra que ele ainda não acabou.':c<-10&&l1[1]>0.5?'Estoque caindo e diferença positiva apontam para o mesmo lado: aperto.':''}`})()} ${a>z?`A curva desce até ${lab(last(cv)[0])}: o mercado espera mais oferta à frente. `:''}${l1[1]>0.5?'Quando a diferença entre as duas primeiras datas cai para perto de zero ou fica negativa, é sinal de que o aperto está acabando.':''}`;})();
/* ===== ENSO ===== */
(()=>{const O=S.oni.filter(r=>+r[0].slice(3)>=1995),L=last(O),xs=O.map(r=>r[0]),v=O.map(r=>r[1]);
 const col=x=>x>=0.5?'#c2453a':x<=-0.5?'#2f6db5':'var(--line)';
 watch('#en1',()=>bars($('#en1 svg'),{xs,v,col,yfmt:v=>(v>0?'+':'')+nf(v,1)+'°',xlab:(x,i)=>x.startsWith('DJF')&&+x.slice(3)%5===0?x.slice(3):'',xevery:1,tipf:i=>`<b>${xs[i].slice(0,3)} ${xs[i].slice(3)}</b><br>ONI: ${v[i]>0?'+':''}${nf(v[i],2)} °C<br>${v[i]>=1.5?'El Niño forte':v[i]>=0.5?'El Niño':v[i]<=-1.5?'La Niña forte':v[i]<=-0.5?'La Niña':'Neutro'}`}));
 const pk=(a,b)=>Math.max(...S.oni.filter(r=>{const y=+r[0].slice(3);return y>=a&&y<=b}).map(r=>r[1]));
 $('#enk').innerHTML=[[(L[1]>0?'+':'')+nf(L[1],2)+' °C',`ONI de ${{DJF:'dez–fev',JFM:'jan–mar',FMA:'fev–abr',MAM:'mar–mai',AMJ:'abr–jun',MJJ:'mai–jul',JJA:'jun–ago',JAS:'jul–set',ASO:'ago–out',SON:'set–nov',OND:'out–dez',NDJ:'nov–jan'}[L[0].slice(0,3)]||L[0].slice(0,3)}/${L[0].slice(3)}: ${L[1]>=1.5?'El Niño forte':L[1]>=0.5?'El Niño':L[1]<=-1.5?'La Niña forte':L[1]<=-0.5?'La Niña':'neutro'}`],[(()=>{const E=S.ensostr,r=E&&E.s.find(x=>x[0]==='JFM');return r?nf(r[8]+r[9],0)+'%':'—'})(),`chance de El Niño forte ou muito forte em jan–mar, medida pelo RONI, o índice relativo da NOAA, que não é o ONI ao lado (CPC, emitido em ${S.ensostr?S.ensostr.emitido.split('-').reverse().join('/'):'—'})`],[nf(pk(2015,2016),1)+' °C','pico de 2015/16, o maior antes deste'],[nf(pk(1997,1998),1)+' °C','pico de 1997/98']].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
})();
/* ===== mapas NOAA ===== */
(()=>{const B='https://www.cpc.ncep.noaa.gov/products/Precip_Monitoring/Figures/';
 const M=[['SA/p.7day.figa.gif','Chuva dos últimos 7 dias'],['SA/p.7day.figb.gif','Chuva x média, últimos 7 dias'],['SA/p.30day.figa.gif','Chuva dos últimos 30 dias'],['SA/p.30day.figb.gif','Chuva x média, últimos 30 dias'],['SA/p.90day.figb.gif','Chuva x média, últimos 90 dias'],['GFS/SA_curr.p.gfs1a.gif','Previsão GFS, semana 1'],['GFS/SA_curr.p.gfs1b.gif','Previsão GFS, semana 1, x média'],['GFS/SA_curr.p.gfs2a.gif','Previsão GFS, semana 2'],['GFS/SA_curr.p.gfs2b.gif','Previsão GFS, semana 2, x média']];
 const el=$('#maps');el.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:12px 0';
 const live=!/claude|frame|localhost/.test(location.hostname);
 el.innerHTML=M.map(([u,t])=>`<figure style="margin:0"><a href="${B+u}" target="_blank" rel="noopener">${live?'':'<div class="note" style="border:1px dashed var(--line);border-radius:6px;padding:28px 10px;text-align:center">O mapa aparece no site publicado no GitHub. Aqui, clique para abrir na NOAA.</div>'}<img ${live?'':'hidden '}data-src="${B+u}" src="${live?B+u:''}" alt="${t}" loading="lazy" style="width:100%;border:1px solid var(--line);border-radius:6px;background:#fff" onerror="this.outerHTML='<div class=&quot;note&quot; style=&quot;border:1px dashed var(--line);border-radius:6px;padding:28px 10px;text-align:center&quot;>O mapa aparece no site publicado no GitHub. Aqui, clique para abrir na NOAA.</div>'"></a><figcaption class="note">${t} (NOAA/CPC)</figcaption></figure>`).join('');})();
/* ===== grupos da OIC ===== */
(()=>{const O=S.ico,xs=O.map(r=>r[0]);let oc=0,ou=1;const FXM=Object.fromEntries(S.imf.map(r=>[r[0],r[3]]));const fxl=Object.values(FXM).filter(v=>v).pop();const cvt=(v,i)=>v==null?null:ou?v*1.32276*(FXM[xs[i]]||fxl):v,cva=a=>a.map(cvt),UL=()=>ou?'R$/sc':'US¢/lb';$('#oc0').textContent=ymLab(xs[0]);
 const col=k=>O.map(r=>r[k]),CM_=col(2),OM=col(3),BN=col(4),RB=col(5);
 const d1=O.map(r=>r[2]-r[4]),d2=O.map(r=>r[3]-r[4]),d3=O.map(r=>r[4]-r[5]);
 const draw=()=>{if(oc===0){leg('#lgo',[[C1,'Naturais Brasileiros'],[C2,'Suaves Colombianos'],[C3,'Outros Suaves'],[CM,'Robustas']]);
   chart($('#oc1 svg'),{xs,unit:ou?'R$ por saca de 60 kg':'US¢ por libra-peso',series:[{v:cva(BN),c:C1,w:2.8},{v:cva(CM_),c:C2},{v:cva(OM),c:C3},{v:cva(RB),c:CM}],yfmt:v=>nf(v),xlab:yrLab,tipf:i=>`<b>${ymLab(xs[i])}</b> (${UL()}${ou?`, dólar médio do mês ${nf(FXM[xs[i]]||fxl,2)} R$`:''})<br>Naturais Brasileiros: ${nf(cvt(BN[i],i),ou?0:1)}<br>Suaves Colombianos: ${nf(cvt(CM_[i],i),ou?0:1)}<br>Outros Suaves: ${nf(cvt(OM[i],i),ou?0:1)}<br>Robustas: ${nf(cvt(RB[i],i),ou?0:1)}`})}
  else{leg('#lgo',[[C2,'Colombianos − Brasileiros'],[C3,'Outros Suaves − Brasileiros'],[C1,'Brasileiros − Robustas']]);
   chart($('#oc1 svg'),{xs,unit:ou?'R$ por saca (um grupo − o outro)':'US¢ por libra-peso (um grupo − o outro)',series:[{v:cva(d1),c:C2},{v:cva(d2),c:C3},{v:cva(d3),c:C1,w:2.8}],keep0:1,yfmt:v=>nf(v),xlab:yrLab,tipf:i=>`<b>${ymLab(xs[i])}</b> (${UL()}${ou?`, dólar médio do mês ${nf(FXM[xs[i]]||fxl,2)} R$`:''})<br>Colombianos − Brasileiros: ${nf(cvt(d1[i],i),ou?0:1)}<br>Outros Suaves − Brasileiros: ${nf(cvt(d2[i],i),ou?0:1)}<br>Brasileiros − Robustas: ${nf(cvt(d3[i],i),ou?0:1)}`})}};
 watch('#oc1',draw);group('oc',v=>{oc=+v;draw()});group('ocu',v=>{ou=+v;draw()});
 const n=O.length-1,avg=a=>a.reduce((s,v)=>s+v,0)/a.length,pct=(a,v)=>Math.round(a.filter(x=>x<=v).length/a.length*100);
 $('#ocq').innerHTML=`<b>Compara o quê:</b> o preço do café de cada origem (grupo) no mesmo mês, nas bolsas e no mercado de NY e da Europa. O diferencial é um grupo menos o outro. Exemplo de ${ymLab(xs[n])}: o colombiano valia ${nf(d1[n],1)} US¢/lb (cerca de ${nf(d1[n]*1.32276*(FXM[xs[n]]||fxl))} R$/sc) a mais que o brasileiro, e o brasileiro valia ${nf(d3[n],1)} US¢/lb (cerca de ${nf(d3[n]*1.32276*(FXM[xs[n]]||fxl))} R$/sc) a mais que o robusta. Para converter: US¢/lb × 1,32276 × dólar = R$ por saca. O dólar usado é a média do mês do dólar comercial (Banco Central do Brasil, PTAX venda), ${nf(FXM[xs[n]]||fxl,2)} R$ em ${ymLab(xs[n])}.`;
 $('#oct').innerHTML=`<b>Leitura de ${ymLab(xs[n])}:</b> o Natural Brasileiro ficou em ${nf(BN[n],1)}¢. Os Colombianos estão ${nf(d1[n],1)}¢ acima dele (média desde ${xs[0].slice(0,4)}: ${nf(avg(d1),1)}¢; ${pct(d1,d1[n])}% dos meses tiveram prêmio menor), e o Brasileiro está ${nf(d3[n],1)}¢ acima do Robusta (média ${nf(avg(d3),1)}¢; ${pct(d3,d3[n])}% dos meses tiveram distância menor). Em porcentagem, o robusta custa ${nf(RB[n]/BN[n]*100,0)}% do arábica brasileiro, contra ${nf(avg(O.map(r=>r[5]/r[4]*100)),0)}% na média. Distância grande entre Brasileiro e Robusta favorece a troca por robusta no blend e pesa contra o arábica brasileiro; distância pequena faz o contrário.`;})();
/* ===== Conab x USDA ===== */
(()=>{const R=S.abicbal.map(r=>{const co=r[3]??21.4,up=U.Brazil.prod[r[0]-U.y0];return {y:r[0],c:r[1],u:up,d:r[2]+co,est:r[3]==null}}).filter(r=>r.c!=null&&r.u!=null);
 const m=a=>a.reduce((s,v)=>s+v,0)/a.length,gc=R.map(r=>r.c-r.d),gu=R.map(r=>r.u-r.d),ratio=m(R.slice(-10).map(r=>r.u/r.c));
 ($('#cbf')||{}).textContent=`nos últimos 10 anos o USDA ficou em média ${nf((ratio-1)*100,0)}% acima da Conab`;
 ($('#cvu')||{}).innerHTML=`<thead><tr><th>Safra</th><th class="n">Conab</th><th class="n">USDA</th><th class="n">Exportação + consumo</th><th class="n">Sobra com Conab</th><th class="n">Sobra com USDA</th></tr></thead><tbody>`+R.slice(-10).map(r=>`<tr><td>${r.y}/${String(r.y+1).slice(2)}</td><td class="n">${nf(r.c,1)}</td><td class="n">${nf(r.u,1)}</td><td class="n">${nf(r.d,1)}${r.est?'*':''}</td><td class="n"${r.c-r.d<0?' style="color:var(--cherry)"':''}>${nf(r.c-r.d,1)}</td><td class="n"${r.u-r.d<0?' style="color:var(--cherry)"':''}>${nf(r.u-r.d,1)}</td></tr>`).join('')+'</tbody>';
 const neg=a=>a.filter(v=>v<0).length;
 ($('#cvut')||{}).innerHTML=`<b>Resultado (${R.length} safras, ${R[0].y} a ${last(R).y}):</b> com a produção da Conab, a conta deixa em média <b>${nf(m(gc),1)} milhões de sacas</b> faltando por ano e fica negativa em ${neg(gc)} de ${R.length} safras. Com o USDA, a sobra média é de ${nf(m(gu),1)} milhão e fica negativa em ${neg(gu)} safras, o que é compatível com estoques subindo e descendo. <b>Para o tamanho da safra, o USDA acerta mais.</b> A Conab continua sendo a melhor fonte para o Brasil por região, por espécie e para a direção da safra (sobe ou cai), e sai antes: em janeiro, contra maio e junho do USDA. Recomendação: usar a Conab para a tendência e a região, e o USDA, ou a Conab ajustada pela diferença média, para o tamanho.`;})();
/* ===== ENSO: probabilidades, modelos, impactos, histórico ===== */
(()=>{const P=S.ensoprob,R=P.rows,svgSel='#en2';
 const draw=()=>{const svg=$(svgSel+' svg'),W=svg.clientWidth,H=svg.clientHeight;if(!W)return;const m={l:44,r:12,t:12,b:30},n=R.length,gw=(W-m.l-m.r)/n,bw=Math.min(18,(gw-8)/3),Y=v=>m.t+(H-m.t-m.b)*(1-v/100);let s='';
  for(let v=0;v<=100;v+=20)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${v}%</text>`;
  const cols=['#2f6db5','#9a9a9a','#c2453a'];R.forEach((r,i)=>{const cx=m.l+gw*(i+.5);[3,2,1].forEach((k,j)=>{const x=cx+(j-1.5)*(bw+2);s+=`<rect x="${x}" y="${Y(r[k])}" width="${bw}" height="${Math.max(0,Y(0)-Y(r[k]))}" rx="2" fill="${cols[k-1]}"/>`;if(r[k]>=5)s+=`<text class="ax" x="${x+bw/2}" y="${Y(r[k])-4}" text-anchor="middle">${r[k]}</text>`});s+=`<text class="ax" x="${cx}" y="${H-10}" text-anchor="middle">${r[0]}</text>`});
  svg.innerHTML=s};watch(svgSel,draw);
 $('#en2n').innerHTML=`Fonte: ${P.src}. Desde 2026 a NOAA usa o índice relativo (RONI), que desconta o aquecimento geral dos oceanos. <a href="https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/roni/probabilities.php">Tabela da NOAA</a>`;
 const live=!/claude|frame|localhost/.test(location.hostname),cfs='https://www.cpc.ncep.noaa.gov/products/people/wwang/cfsv2fcst/imagesInd1/nino34Mon.gif';
 const MD=[['Americano (NOAA CFSv2)',cfs,cfs],['Europeu (ECMWF SEAS5)',null,'https://charts.ecmwf.int/products/seasonal_system5_nino_plumes'],['Australiano (BoM ACCESS-S)',null,'https://www.bom.gov.au/climate/ocean/outlooks/'],['Todos os modelos (IRI, 27 modelos)',null,'https://iri.columbia.edu/our-expertise/climate/forecasts/enso/current/?enso_tab=enso-iri_plume']];
 const el=$('#enm');el.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:12px 0';
 el.innerHTML=MD.map(([t,img,url])=>`<figure style="margin:0"><a href="${url}" target="_blank" rel="noopener">${img&&live?`<img src="${img}" alt="${t}" loading="lazy" style="width:100%;border:1px solid var(--line);border-radius:6px;background:#fff">`:`<div class="note" style="border:1px dashed var(--line);border-radius:6px;padding:28px 10px;text-align:center">${img?'O gráfico aparece no site publicado no GitHub. Aqui, clique para abrir.':'Abrir o gráfico oficial do modelo ↗'}</div>`}</a><figcaption class="note">${t}</figcaption></figure>`).join('');
 const T={seco:'seca',umido:'chuva acima',calor:'calor forte',frio:'frio/geada'};const tg=a=>a.map(k=>`<span class="tag ${k==='frio'?'frio':k}">${T[k]}</span>`).join('');
 const C=[['Sul de Minas e Matas de Minas','arábica · florada set–nov, enchimento jan–mar, colheita mai–set',['calor'],'Sinal de chuva fraco; verão mais quente aumenta o risco de veranico no enchimento dos grãos (jan–mar).','Pode reduzir peneira e rendimento: risco moderado de queda.','↑ leve no arábica',['seco','frio'],'Chuvas atrasadas e irregulares na primavera (set–nov) prejudicam a florada; inverno mais frio eleva o risco de geada (jun–ago).','Risco alto: florada ruim e geada afetam duas safras.','↑ arábica'],
 ['Cerrado Mineiro','arábica · muito irrigado · florada set–out',['calor'],'Calor no verão; chuva perto da média.','Risco baixo a moderado (irrigação ameniza).','≈',['seco'],'Atraso das chuvas na florada; a irrigação compensa só em parte.','Risco moderado.','↑ leve'],
 ['Espírito Santo e Bahia','conilon · florada jul–out, colheita abr–jul',['seco','calor'],'Mais seco e quente no norte do ES e na Bahia, como em 2015–2016, quando a safra de conilon quebrou.','Queda provável de conilon.','↑ robusta; sustenta o arábica',['umido'],'Mais chuva no Nordeste e no norte do ES.','Favorável à produção.','↓ robusta'],
 ['Vietnã','robusta · florada jan–mar com irrigação, colheita out–dez',['seco','calor'],'Seca forte na estação seca (jan–abr): falta água para irrigar a florada. Foi o que derrubou o robusta em 2016 e em 2024.','Queda provável e relevante: o Vietnã é o maior produtor de robusta.','↑↑ robusta',['umido'],'Chuva acima da média; às vezes chuva demais na colheita (out–dez), que atrasa e piora a qualidade.','Neutro a levemente negativo.','≈'],
 ['Indonésia','robusta e arábica · florada ago–out',['seco'],'Seca de junho a novembro em Sumatra e Java.','Queda provável.','↑ robusta',['umido'],'Chuva em excesso: florada fraca e mais doença.','Queda leve possível.','↑ leve'],
 ['Colômbia','suaves lavados · colheitas abr–jun e out–dez',['seco','calor'],'Mais seco e quente: menos café e mais broca.','Queda moderada.','↑ prêmio dos colombianos sobre o Brasil',['umido'],'Chuva em excesso: ferrugem e floradas fracas. Em 2010–2012 a produção caiu cerca de um terço.','Queda forte possível.','↑↑ prêmio dos colombianos'],
 ['América Central e México','outros suaves · colheita out–mar',['seco'],'O "corredor seco" fica mais seco no meio do ano (jun–ago).','Queda moderada.','↑ outros suaves',['umido'],'Chuva em excesso e mais furacões no Atlântico.','Perdas pontuais.','↑ leve'],
 ['Etiópia, Uganda e Quênia','arábica (Etiópia) e robusta (Uganda)',['umido'],'Mais chuva na estação curta (out–dez) na África Oriental; na Etiópia, a estação principal (jun–set) tende a ser mais fraca.','Misto: Uganda bem; Etiópia com risco.','≈',['seco'],'Seca na estação curta (out–dez) em Uganda e no Quênia.','Queda provável no robusta de Uganda.','↑ leve robusta'],
 ['Índia','robusta e arábica',['seco'],'Monção mais fraca (jun–set).','Queda leve.','≈',['umido'],'Monção mais forte.','Favorável.','≈']];
 const card=(c,n)=>`<div style="max-width:330px"><b style="font-size:15px">${esc(n)}</b>${n!==c[0]?`<br><span style="opacity:.8">${esc(c[0])}</span>`:''}<br><span style="opacity:.8">${c[1]}</span><div style="margin-top:6px"><b style="color:#ff8a7a">El Niño</b> · ${c[2].map(k=>T[k]).join(', ')}<br>${c[3]}<br><b>Oferta:</b> ${c[4]} <b>Preço:</b> ${c[5]}</div><div style="margin-top:6px"><b style="color:#8ec0ff">La Niña</b> · ${c[6].map(k=>T[k]).join(', ')}<br>${c[7]}<br><b>Oferta:</b> ${c[8]} <b>Preço:</b> ${c[9]}</div></div>`;
 const wcf=document.querySelectorAll('.wm .cf');wcf.forEach(el=>{const h=()=>card(C[+el.dataset.c],el.dataset.n);
  el.addEventListener('mousemove',e=>{showTip(e,h());wcf.forEach(x=>x.classList.toggle('on',x===el))});el.addEventListener('mouseleave',()=>{hideTip();el.classList.remove('on')});
  el.addEventListener('click',e=>{e.stopPropagation();showTip(e,h());wcf.forEach(x=>x.classList.toggle('on',x===el))});});
 const ON=Object.fromEntries(S.oni.map(r=>[r[0],r[1]])),IM=Object.fromEntries(S.imf.map(r=>[r[0],r]));
 const avgP=(y0,m0,k)=>{const v=[];for(let i=0;i<12;i++){const mm=(m0-1+i)%12+1,yy=y0+Math.floor((m0-1+i)/12);const r=IM[`${yy}${String(mm).padStart(2,'0')}`];if(r)v.push(r[k])}return v.length>=10?v.reduce((a,b)=>a+b)/v.length:null};
 const pc=(a,b)=>a!=null&&b?`${a>=b?'+':''}${nf((a/b-1)*100,0)}%`:'—';const prod=(c,k,y)=>{const a=U[c]?.[k];return a?a[y-U.y0]:null};
 const TPI=S.ibge['Três Pontas'],TPC=S.clima['Três Pontas'],tpAvg=TPC.seas.slice(0,30).reduce((a,b)=>a+b,0)/30;
 const tpR=y=>{const v=TPC.seas[y-1991];return v!=null?`${nf(v)} mm (${v>=tpAvg?'+':''}${nf((v/tpAvg-1)*100,0)}%)`:'—'};
 const tpV=y=>TPI.prod[y-TPI.y0],tpP=(w,y0)=>{const y=w-2;return tpV(w)!=null&&tpV(y)?`${nf(tpV(w)*1000/1000)} mil sc (${pc(tpV(w),tpV(y))})`:'—'};
 const cpA=y=>{const v=S.cep.filter(r=>r[0].slice(0,4)==String(y)).map(r=>r[1]);return v.length>=10?v.reduce((a,b)=>a+b)/v.length:null};
 const ev=[];for(let y=1999;y<2026;y++){const v=ON['DJF'+(y+1)];if(v!=null&&Math.abs(v)>=1.0)ev.push([y,v])}
 $('#enh').innerHTML=`<thead><tr><th>Evento (pico no verão)</th><th class="n">ONI dez–fev</th><th class="n">Chuva Três Pontas (set–ago) vs média</th><th class="n">Produção Três Pontas (IBGE) vs 2 anos antes</th><th class="n">Preço do café em R$/sc (Cepea, média do ano)</th><th class="n">Produção Brasil arábica vs 2 anos antes</th><th class="n">Brasil conilon</th><th class="n">Vietnã</th><th class="n">Colômbia</th><th class="n">Indonésia</th><th class="n">Preço arábica</th><th class="n">Preço robusta</th></tr></thead><tbody>`+ev.map(([y,v])=>{const w=y+1;const d=(c,k='prod')=>pc(prod(c,k,w),prod(c,k,w-2));return `<tr><td><b style="color:${v>0?'#c2453a':'#2f6db5'}">${v>0?'El Niño':'La Niña'}</b> ${y}/${String(w).slice(2)}</td><td class="n">${v>0?'+':''}${nf(v,1)}</td><td class="n">${tpR(y)}</td><td class="n">${tpP(w,y)}</td><td class="n">${pc(cpA(w),cpA(y))}</td><td class="n">${d('Brazil','ara')}</td><td class="n">${d('Brazil','rob')}</td><td class="n">${d('Vietnam')}</td><td class="n">${d('Colombia')}</td><td class="n">${d('Indonesia')}</td><td class="n">${pc(avgP(w,1,1),avgP(y,1,1))}</td><td class="n">${pc(avgP(w,1,2),avgP(y,1,2))}</td></tr>`}).join('')+'</tbody>';
 {const EN=ev.filter(e=>e[1]>=1.5).map(([y,v])=>{const w=y+1,P=(c,k='prod')=>{const a=prod(c,k,w),b=prod(c,k,w-2);return a!=null&&b?(a/b-1)*100:null},pr=(k)=>{const a=avgP(w,1,k),b=avgP(y,1,k);return a!=null&&b?(a/b-1)*100:null};
   const tv=TPC.seas[y-1991];return {y,lab:`${y}/${String(w).slice(2)}`,ara:pr(1),rob:pr(2),cep:cpA(w)&&cpA(y)?(cpA(w)/cpA(y)-1)*100:null,col:P('Colombia'),vn:P('Vietnam'),bra:P('Brazil','ara'),tp:tv!=null?(tv/tpAvg-1)*100:null}});
  const L=(k)=>EN.map(e=>`${e.lab}: ${e[k]==null?'—':(e[k]>=0?'+':'−')+nf(Math.abs(e[k]),0)+'%'}`).join('; '),up=k=>EN.filter(e=>e[k]>0).length;
  const n=EN.length;
  if($('#enpg'))$('#enpg').innerHTML=`<div><b>Bolsa de Nova York (arábica)</b><span class="sg up">▲ o histórico favorece alta</span><p>Nos ${n} El Niños fortes desde 1999, o arábica (outros suaves, OIC/FMI) subiu em ${up('ara')} de ${n} nos 12 meses seguintes (${L('ara')}). Mas a produção dos grandes países não caiu de forma clara depois deles (USDA, contra 2 anos antes: Brasil arábica ${L('bra')}; Colômbia ${L('col')}; Vietnã ${L('vn')}), então não dá para dizer que a alta veio de quebra causada pelo El Niño. São só ${n} casos: é tendência, não regra.</p></div>
<div><b>Café do Brasil (Cepea) e diferencial</b><span class="sg fl">■ sem efeito medido no diferencial</span><p>O Cepea em R$ subiu em ${up('cep')} de ${n} casos (${L('cep')}), junto com a bolsa. Não medimos efeito próprio do El Niño no diferencial (Cepea − NY); por isso não damos seta para ele.</p></div>
<div><b>Sul de Minas e Três Pontas</b><span class="sg fl">■ o risco medido é calor, não falta de chuva</span><p>Chuva em Três Pontas de setembro a agosto nos mesmos eventos: ${L('tp')} da média. Não há padrão de seca. O que se repete é calor: no Sudeste, as estações com El Niño tiveram em média 5,6 ondas de calor de agosto a dezembro, contra 4 no normal (<a href="https://www.gov.br/secretariageral/pt-br/assuntos/dialogos-el-nino/encontros-presenciais/CEMADENDilogosRegionais_ElNino2026_2027_Sudeste.pptx.pdf">Cemaden, 2026</a>). Calor forte na granação (janeiro a abril) faz a planta gastar na respiração o açúcar que iria para o grão, e seca nessa fase aumenta grão chocho (<a href="https://www.agenciaminas.mg.gov.br/noticia/fase-de-granacao-do-cafe-influencia-no-rendimento-da-lavoura-cafeeira/">Epamig, 2025</a>). Vale acompanhar o calor de janeiro e fevereiro na aba Clima.</p></div>`;
  const E=S.ensostr,jf=E&&E.s.find(x=>x[0]==='JFM'),mj=E&&E.s.find(x=>x[0]==='MAM'),Ln=last(S.oni),pkPrev=Math.max(...S.oni.filter(r=>+r[0].slice(3)<+Ln[0].slice(3)-1).map(r=>r[1]));
  if($('#en1x'))$('#en1x').innerHTML=`Agora (${Ln[0].slice(0,3)} ${Ln[0].slice(3)}): <b>${Ln[1]>0?'+':''}${nf(Ln[1],1)} °C</b>${Ln[1]>pkPrev?', o maior da série desde 1950':''}.`;
  if($('#ent'))$('#ent').innerHTML=`<p>O Pacífico está em <b>${Ln[1]>=1.5?'El Niño forte':Ln[1]>=0.5?'El Niño':Ln[1]<=-0.5?'La Niña':'neutro'}</b>: o ONI mais recente (${Ln[0].slice(0,3)} ${Ln[0].slice(3)}) é ${nf(Ln[1],2)} °C${Ln[1]>pkPrev?`, acima do maior valor da série desde 1950 (${nf(pkPrev,1)} °C)`:''}. Pela previsão oficial do CPC (emitida em ${E?E.emitido.split('-').reverse().join('/'):'—'}), a chance de ele estar forte ou muito forte em jan–mar, medida por outro índice (o relativo, RONI), é de ${jf?nf(jf[8]+jf[9],0):'—'}%, e em mar–mai cai para ${mj?nf(mj[8]+mj[9],0):'—'}%.</p><p><b>Para o arábica de Minas</b>, o verão de 2026/27 é a granação da safra 2027. Pelos dados acima, o risco medido é mais de <b>calor</b> do que de falta de chuva no total.</p><p><b>Para o preço</b>, o histórico dos ${n} El Niños fortes é de alta no arábica em ${up('ara')} de ${n} casos e no robusta em ${up('rob')} de ${n} (${L('rob')}). O robusta chegou ao maior preço da série da OIC/FMI (desde 2000) em fev/2025, depois do El Niño de 2023/24. Robusta caro encarece a mistura e tende a sustentar o arábica. São poucos casos.</p>`;}
 })();
/* ===== grupos (abas) ===== */
/* insumos */
(()=>{const I0=S.insumos;if(!I0)return;const ff=a=>{let lv=null,g=0;return a.map(v=>{if(v!=null){lv=v;g=0;return v}g++;return g<=5?lv:null})};const I=Object.fromEntries(Object.entries(I0).map(([k,v])=>[k,k==='d'?v:ff(v)]));const D=I.d,dl=d=>d.slice(4)+'/'+d.slice(2,4)+'/'+d.slice(0,2);
 const IT=[['UFB=F','Ureia CFR Brasil','US$/t',0],['UFV=F','Ureia FOB Golfo EUA','US$/t curta',0],['DFN=F','DAP FOB Nova Orleans','US$/t curta',0],['MFC=F','MAP CFR Brasil','US$/t',0],['TTF=F','Gás TTF (Europa)','€/MWh',1],['NG=F','Gás Henry Hub (EUA)','US$/MMBtu',2],['BZ=F','Petróleo Brent','US$/barril',1],['HO=F','Diesel ULSD Nova York','US$/galão',2]];
 const lastI=a=>{for(let i=a.length-1;i>=0;i--)if(a[i]!=null)return i;return -1};
 const valAt=(a,i)=>{for(let k=i;k>=0;k--)if(a[k]!=null)return a[k];return null};
 const brl=I['BRL=X'],cepM=Object.fromEntries(S.cep.map(r=>[r[0],r[1]]));
 const urR=D.map((_,i)=>I['UFB=F'][i]!=null?Math.round(I['UFB=F'][i]*valAt(brl,i)):null);
 const dn=d=>Date.UTC(2000+ +d.slice(0,2),+d.slice(2,4)-1,+d.slice(4))/864e5;
 const chg=(a,n)=>{const j=lastI(a);if(j<0)return null;let k=j;while(k>0&&dn(D[k])>dn(D[j])-n)k--;const b=valAt(a,k);return b?(a[j]/b-1)*100:null};
 const pct=v=>v==null?'—':(v>=0?'+':'')+nf(v,1)+'%';
 const iu=lastI(I0['UFB=F']),ub=I['UFB=F'][iu],fx=valAt(brl,iu);
 // troca diária: sacas de arábica (preço de referência do dia) por tonelada métrica de cada insumo
 const ST=1.10231,F20=S.f20||[],kclAt=d=>{const ym='20'+d.slice(0,4);let r=null;for(const x of F20){if(x[0]<=ym)r=x[4]}return r},urMo=d=>{const ym='20'+d.slice(0,4);let r=null;for(const x of F20){if(x[0]<=ym)r=x[3]}return r};
 const cepD=d=>refOn('20'+d.slice(0,2)+'-'+d.slice(2,4)+'-'+d.slice(4));
 $('#insk').innerHTML=[[`US$ ${nf(ub)}/t`,`ureia CFR Brasil em ${dl(D[iu])} (${pct(chg(I0['UFB=F'],30))} em 30 dias)`],[`R$ ${nf(urR[iu])}/t`,`a mesma ureia em reais, com dólar a R$ ${nf(fx,2)}`],[`${nf(urR[iu]/cepD(D[iu]),2)} sacas`,`de arábica para pagar 1 t de ureia no porto (Cocatrel COC 01 do dia)`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 const TRO=[['UFB=F','ureia CFR Brasil','diária, porto brasileiro',1],['UFV=F','ureia Golfo dos EUA','diária, tonelada curta convertida',ST],['DFN=F','DAP (fosfato) NOLA','diária, tonelada curta convertida',ST],['MFC=F','MAP (fosfato) CFR Brasil','diária; sem negócio desde set/2026',1],['20','20-00-20 (estimado)','ureia diária + cloreto de potássio mensal do Banco Mundial',0],['KCL','cloreto de potássio','mensal, Banco Mundial',0]];
 let tsel=0;const tUSD=(o,i)=>{if(o[0]==='20'){const u=valAt(I['UFB=F'],i),k=kclAt(D[i]);return u!=null&&k!=null?1.70*(0.435*u+0.333*k):null}if(o[0]==='KCL')return kclAt(D[i]);const a=I[o[0]];return a&&a[i]!=null?a[i]*o[3]:null};
 const troS=o=>D.map((d,i)=>{const u=tUSD(o,i),f=valAt(brl,i),c=cepD(d);return u!=null&&f&&c?+(u*f/c).toFixed(2):null});
 let sel=0;const names=['Todos em índice',...IT.map(t=>t[1])];
 $('#insbtn').innerHTML=names.map((t,i)=>`<button class="seg" data-ins="${i}" aria-pressed="${i===0}">${esc(t)}</button>`).join('');
 $('#insbtn').querySelectorAll('button').forEach(b=>b.onclick=()=>{sel=+b.dataset.ins;$('#insbtn').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
 const COLS={'UFB=F':C1,'DFN=F':C2,'TTF=F':C3,'BZ=F':'var(--r3)','HO=F':'var(--cherry)'};
 const DX=D.map(d=>'20'+d.slice(0,2)+'-'+d.slice(2,4)+'-'+d.slice(4)),xl=(x,i)=>{const a=D[i],b=D[i-1];return i===0||a.slice(2,4)!==b.slice(2,4)?MES[+a.slice(2,4)-1]:''};
 function draw(){
  if(sel===0){const ks=Object.keys(COLS);const N=RANGE['in1'];let c0=0;if(N){const c=new Date(DX[DX.length-1]+'T12:00:00');c.setMonth(c.getMonth()-N);const ck=c.toISOString().slice(0,10);c0=DX.findIndex(x=>x>=ck);if(c0<0)c0=0}
   const idx=ks.map(k=>{const a=I[k];const f=a.slice(c0).find(v=>v!=null);return a.map(v=>v==null||!f?null:Math.round(v/f*1000)/10)});
   $('#lgins').innerHTML=ks.map((k,j)=>`<i style="background:${COLS[k]};${j?'margin-left:10px':''}"></i>${IT.find(t=>t[0]===k)[1]}`).join(' ');
   chart($('#in1 svg'),{xs:DX,series:ks.map((k,j)=>({v:idx[j],c:COLS[k],w:k==='UFB=F'?3:1.8})),unit:'índice (1º dia do período = 100)',yfmt:v=>nf(v),xlab:xl,xevery:1,tipf:i=>`<b>${dl(D[i])}</b> · índice, 1º pregão = 100<br>`+ks.map((k,j)=>`${IT.find(t=>t[0]===k)[1]}: ${idx[j][i]==null?'sem negócio':nf(idx[j][i],1)}`).join('<br>')});LASTC['in1']=draw;}
  else{const t=IT[sel-1],a=I[t[0]];$('#lgins').innerHTML=`<i style="background:${C1}"></i>${t[1]}, ${t[2]}`;
   chart($('#in1 svg'),{xs:DX,unit:t[2],series:[{v:a,c:C1,w:2.6}],yfmt:v=>nf(v,t[3]),xlab:xl,xevery:1,tipf:i=>`<b>${dl(D[i])}</b><br>${t[1]}: ${a[i]==null?'sem negócio':nf(a[i],t[3])+' '+t[2]}`});}
  {const j0=Math.max(0,urR.findIndex(v=>v!=null));// começa no 1º dia com preço (a ureia CFR Brasil só existe desde 2019)
   chart($('#in2 svg'),{xs:DX.slice(j0),series:[{v:urR.slice(j0),c:C1,w:2.6}],yfmt:v=>nf(v),xlab:(x,i)=>xl(x,i+j0),xevery:1,tipf:k=>{const i=k+j0;return `<b>${dl(D[i])}</b><br>Ureia CFR Brasil: ${urR[i]==null?'sem negócio':'R$ '+nf(urR[i])+'/t'}<br>US$ ${nf(valAt(I['UFB=F'],i))}/t × R$ ${nf(valAt(brl,i),3)}`}})}
  {const o=TRO[tsel],v0=troS(o),j0=Math.max(0,v0.findIndex(x=>x!=null)),v=v0.slice(j0),DXs=DX.slice(j0);$('#lgin3').innerHTML=`<i style="background:${C2}"></i>Sacas de arábica por tonelada de ${o[1]} (${o[2]})`;
   chart($('#in3 svg'),{xs:DXs,series:[{v,c:C2,w:2.6}],yfmt:x=>nf(x,1),xlab:(x,k)=>xl(x,k+j0),xevery:1,tipf:k=>{const i=k+j0;return `<b>${dl(D[i])}</b><br>${v0[i]==null?'sem negócio':nf(v0[i],2)+' sacas por tonelada de '+o[1]}<br>${o[1]}: ${tUSD(o,i)==null?'—':'US$ '+nf(tUSD(o,i))+'/t métrica'} × dólar ${nf(valAt(brl,i),2)}<br>${DX[i]>=S.refk[0]?'Cocatrel COC 01':'Cocatrel estimada pelo Cepea'}: R$ ${nf(cepD(D[i])||0)}/saca`}});}}
 ['#in1','#in2','#in3'].forEach(s=>watch(s,draw));
 $('#in3btn').innerHTML=TRO.map((o,i)=>`<button class="seg" data-tro="${i}" aria-pressed="${i===0}">${esc(o[1])}</button>`).join('');
 $('#in3btn').querySelectorAll('button').forEach(b=>b.onclick=()=>{tsel=+b.dataset.tro;$('#in3btn').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));draw()});
 const F=S.fertm,fl=last(F),f0=F[0],fp=F[F.length-2];
 $('#inst').innerHTML=`<tr><th>Insumo</th><th>Referência</th><th>Último</th><th>Data</th><th>30 dias</th><th>12 meses</th><th>Para que serve no café</th></tr>`+
  [['UFB=F','Nitrogênio: principal adubo de cobertura (out–mar)'],['UFV=F','Mesmo produto no Golfo dos EUA: mostra se o Brasil paga prêmio'],['DFN=F','Fósforo: plantio e formação'],['MFC=F','Fósforo: plantio e formação'],['TTF=F','Matéria-prima da ureia na Europa: anda antes dela'],['NG=F','Matéria-prima da ureia nos EUA'],['BZ=F','Referência do diesel e do frete marítimo'],['HO=F','Diesel: trator, colheita mecanizada e frete']].map(([k,u])=>{const t=IT.find(x=>x[0]===k),a=I0[k],j=lastI(a),f=a.find(v=>v!=null);return `<tr><td>${t[1]}</td><td>${k.replace('=F','')} (futuro diário)</td><td>${nf(a[j],t[3])} ${t[2]}</td><td>${dl(D[j])}</td><td>${pct(chg(a,30))}</td><td>${pct(chg(a,365))}</td><td>${u}</td></tr>`}).join('')+
  `<tr><td>Cloreto de potássio (KCl)</td><td>Banco Mundial, mensal</td><td>${nf(fl[2],1)} US$/t</td><td>${ymLab(fl[0])}</td><td>${pct((fl[2]/fp[2]-1)*100)} no mês</td><td>${pct((fl[2]/f0[2]-1)*100)} em 12 meses</td><td>Potássio: enchimento do grão; sem preço diário aberto</td></tr>`+
  `<tr><td>Ureia</td><td>Banco Mundial, mensal</td><td>${nf(fl[1],1)} US$/t</td><td>${ymLab(fl[0])}</td><td>${pct((fl[1]/fp[1]-1)*100)} no mês</td><td>${pct((fl[1]/f0[1]-1)*100)} em 12 meses</td><td>Série longa, para comparar com os futuros</td></tr>`+
  `<tr><td>Enxofre</td><td>—</td><td colspan="4">Sem preço diário ou mensal aberto (Argus, CRU, Green Markets)</td><td>Entra no sulfato de amônio e no superfosfato</td></tr>`;
})();
/* variação anual do arábica: todas as fontes */
(()=>{const ua=y=>U.Brazil.ara[y-U.y0],yl=U.y0+U.Brazil.ara.length-1,ys=[];for(let y=2002;y<=yl+1;y++)ys.push(y);
 const SR=['Conab','USDA',...VARF.srcs.filter(x=>x!=='Conab'&&x!=='USDA')],COL={Conab:C2,USDA:C1,StoneX:C3},cl=['#8e5bd0','#b07a2a','#4a8f8f','#d07ab0'];
 const SER=SR.map((x,k)=>({x,v:ys.map(y=>VARF.vr(x,y))})).filter(o=>o.v.filter(v=>v!=null).length>=1);
 const corr2=(p,q)=>{const P=[];p.forEach((v,i)=>{if(v!=null&&q[i]!=null)P.push([v,q[i]])});if(P.length<3)return [null,P.length];const n=P.length,mx=P.reduce((t,r)=>t+r[0],0)/n,my=P.reduce((t,r)=>t+r[1],0)/n;let sxy=0,sx=0,sy=0;P.forEach(r=>{sxy+=(r[0]-mx)*(r[1]-my);sx+=(r[0]-mx)**2;sy+=(r[1]-my)**2});return [sxy/Math.sqrt(sx*sy),n]};
 leg('#lgcu1',SER.map((o,k)=>[COL[o.x]||cl[k%cl.length],o.x]));
 watch('#cu1',()=>chart($('#cu1 svg'),{xs:ys,unit:'% sobre a safra anterior (arábica do Brasil)',series:SER.map((o,k)=>({v:o.v,c:COL[o.x]||cl[k%cl.length],dots:4,w:o.x==='Conab'||o.x==='USDA'?2:0.01})),keep0:1,nomean:1,yfmt:v=>nf(v)+'%',xlab:y=>String(y),tipf:i=>`<b>Safra ${ys[i]}/${String(ys[i]+1).slice(2)}</b>`+SER.map(o=>o.v[i]!=null?`<br>${o.x}: ${o.v[i]>0?'+':'−'}${nf(Math.abs(o.v[i]),1)}%`:'').join('')}));
 const base=SER.find(o=>o.x==='USDA').v,rows=SER.filter(o=>o.x!=='USDA').map(o=>{const [r,n]=corr2(o.v,base);const dif=o.v.map((v,i)=>v!=null&&base[i]!=null?Math.abs(v-base[i]):null).filter(v=>v!=null);return `<tr><td><b>${o.x}</b></td><td class="n">${n}</td><td class="n">${r!=null?nf(r,2):'—'}</td><td class="n">${dif.length?nf(dif.reduce((a,b)=>a+b)/dif.length,1)+' p.p.':'—'}</td></tr>`}).join('');
 const VS=CASA.VS,vr=CASA.vr,proj=CASA.ara,u0=CASA.u0;
 $('#cut').innerHTML=`<div class="scroll"><table><thead><tr><th>Fonte x USDA</th><th class="n">Safras em comum</th><th class="n">Correlação da variação anual</th><th class="n">Diferença média da variação</th></tr></thead><tbody>${rows}</tbody></table></div>
 <p class="lede"><b>Conversam, sim.</b> A variação de um ano para o outro da Conab e a do USDA andam quase juntas (correlação perto de 1, em mais de 20 safras). As outras casas têm poucas safras com número público de arábica para comparar (a StoneX, só ${(SER.find(o=>o.x==='StoneX')||{v:[]}).v.filter((v,i)=>v!=null&&base[i]!=null).length}): ainda não dá para medir, mas a direção bate. O nível de cada uma é diferente (a Conab fica sempre abaixo), mas a direção e o tamanho da mudança batem. Por isso a conta é: <b>USDA como base</b> (é a série que o mundo usa e que fecha com exportação e consumo) e <b>a média das variações de todas as fontes que já publicaram a safra nova</b> para projetar o ano seguinte. Isso é o <b>consenso*</b> do painel.</p>
 <h3>Produção de arábica do Brasil: histórico (USDA) e consenso*</h3><div class="legend"><i style="background:var(--s1)"></i>USDA, realizado e estimativa oficial <i style="background:var(--cherry);margin-left:10px"></i>Consenso* para ${yl+1}/${String(yl+2).slice(2)}</div><div class="fig chart" id="cu2" style="height:300px"><svg></svg></div>
 <p class="note">* <b>Consenso:</b> USDA de ${yl}/${String(yl+1).slice(2)} (${nf(u0,1)} milhões de sacas) × (1 ${vr>=0?'+':'−'} ${nf(Math.abs(vr),1)}%) = <b>${nf(proj,1)} milhões de sacas</b>. A variação é a média de ${VS.length?VS.map(x=>`${x[0]} (${x[1]>0?'+':'−'}${nf(Math.abs(x[1]),1)}%)`).join(', '):'nenhuma fonte ainda (usa StoneX −13,7%)'}. Cada fonte nova que publicar a safra ${yl+1}/${String(yl+2).slice(2)} entra na média: a Conab no começo de fev/2027, a pesquisa da Reuters em fev/mar e o USDA em mai/jun. Histórico: USDA PSD, arábica do Brasil, ano-safra julho a junho.</p>`;
 const HY=[];for(let y=2002;y<=yl;y++)HY.push(y);const hv=HY.map(y=>ua(y));
 watch('#cu2',()=>chart($('#cu2 svg'),{xs:[...HY,yl+1],unit:'milhões de sacas de 60 kg',series:[{v:[...hv,null],c:C1,dots:3,w:2.4},{v:[...HY.map(y=>y===yl?u0:null),proj],c:'var(--cherry)',dots:5,dash:1,w:2.4}],nomean:1,yfmt:v=>nf(v),xlab:y=>String(y).slice(2)==='02'||y%4===2||y===yl+1?String(y):'',xevery:1,tipf:i=>{const y=[...HY,yl+1][i];return y>yl?`<b>${y}/${String(y+1).slice(2)}</b><br>Consenso*: ${nf(proj,1)} mi sc<br>= USDA ${yl}/${String(yl+1).slice(2)} × (1 ${vr>=0?'+':'−'} ${nf(Math.abs(vr),1)}%)`:`<b>${y}/${String(y+1).slice(2)}</b><br>USDA: ${nf(hv[i],1)} mi sc${VARF.est('Conab',y)?`<br>Conab (referência): ${nf(VARF.est('Conab',y),1)} mi sc`:''}`}}));
})();
/* preço na região, diário */
(()=>{let md=0;const VR=Object.fromEntries(regSer('Varginha')),KC=Object.fromEntries(COCK.filter(d=>COC[d]['COC 01']).map(d=>[d,COC[d]['COC 01']])),ds=[...new Set([...Object.keys(CEPD),...Object.keys(KC)])].sort();
 const ny=ds.map(d=>nyRS(d)),cp=ds.map(d=>CEPD[d]?CEPD[d][0]:null),vg=ds.map(d=>VR[d]??null),kc=ds.map(d=>KC[d]??null);
 const draw=()=>{let series,unit,tf,yf=v=>nf(v);
  if(md===0){series=[{v:kc,c:'var(--cherry)',w:2.6},{v:cp,c:C2},{v:ny,c:CM,dash:1}];unit='R$ por saca de 60 kg';leg('#lgr',[['var(--cherry)','Cocatrel COC 01 (Três Pontas)'],[C2,'Cepea (São Paulo)'],[CM,'Bolsa de NY em R$/saca',1]])}
  else{const f=(a,i)=>a[i]==null||ny[i]==null?null:md===1?a[i]-ny[i]:(a[i]/ny[i]-1)*100;series=[{v:ds.map((_,i)=>f(kc,i)),c:'var(--cherry)',w:2.4},{v:ds.map((_,i)=>f(cp,i)),c:C2}];unit=md===1?'R$ por saca (físico − bolsa)':'% sobre a bolsa';yf=v=>nf(v,md===2?0:0);leg('#lgr',[['var(--cherry)','Cocatrel COC 01 − bolsa'],[C2,'Cepea − bolsa']])}
  tf=i=>`<b>${ds[i].split('-').reverse().join('/')}</b><br>Cocatrel COC 01: ${kc[i]==null?'—':nf(kc[i])+' R$/sc'}<br>Cepea: ${cp[i]==null?'—':nf(cp[i])+' R$/sc'}<br>Bolsa de NY: ${ny[i]==null?'—':nf(ny[i])+' R$/sc'+` (${nf(nyOn(ds[i]),1)} US¢/lb × 1,32276 × dólar de ${nf(fxOn(ds[i]),2)} R$, ${fxSrc(ds[i])})`}${ny[i]&&kc[i]!=null?`<br>Diferencial Cocatrel: ${nf(kc[i]-ny[i])} R$/sc (${nf((kc[i]/ny[i]-1)*100,1)}%)`:''}${ny[i]&&cp[i]!=null?`<br>Diferencial Cepea: ${nf(cp[i]-ny[i])} R$/sc (${nf((cp[i]/ny[i]-1)*100,1)}%)`:''}`;
  chart($('#p3 svg'),{xs:ds,series,unit,nomean:1,keep0:md>0,yfmt:yf,xlab:(d,i)=>i&&d.slice(5,7)!==ds[i-1].slice(5,7)&&['01','04','07','10'].includes(d.slice(5,7))?MES[+d.slice(5,7)-1]+'/'+d.slice(2,4):'',xevery:1,tipf:tf})};
 $('#rgb').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#rgb').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));md=+b.dataset.v;draw()});
 watch('#p3',draw);
 const n=Object.keys(VR).length;$('#p3n').innerHTML=`Fontes: Cocatrel (COC 01, sem ICMS, desde mai/2021). Cepea/Esalq, indicador diário. Bolsa: ICE, 1º vencimento, via Yahoo Finance. Dólar: o mesmo que o Cepea usa no dia.`;
})();
/* preço da Cocatrel */
(()=>{if(!COCK.length){const e=$('#cocatrel');if(e)e.style.display='none';const a=document.querySelector('a[href="#cocatrel"]');if(a)a.remove();return}
 let cls='COC 01',md=0,per=0;const pct=(a,v)=>{const b=a.filter(x=>x!=null);return b.length?b.filter(x=>x<=v).length/b.length*100:null};
 const dl=d=>d.split('-').reverse().join('/'),L=COCK[COCK.length-1],P1=COCK[COCK.length-2];
 const ser=c=>COCK.map(d=>COC[d][c]??null),cep=COCK.map(d=>CEPD[d]?CEPD[d][0]:null),/* um critério só em toda a série: 1º vencimento */ny=COCK.map(d=>nyRS(d)),kq=nyOn,kn=()=>'1º vencimento';
 $('#ccc').innerHTML='<b style="margin-right:8px">Classe:</b>'+COCS.map(c=>`<button class="seg" data-v="${c}" aria-pressed="${c===cls}">${c}</button>`).join('');
 const kp=()=>{const o=COC[L],p=COC[P1]||{},n=nyRS(L),v=o[cls],dv=n&&v?(v/n-1)*100:null,H=COCK.map((d,i)=>COC[d][cls]&&ny[i]?(COC[d][cls]/ny[i]-1)*100:null),pc=dv==null?null:pct(H,dv),ci=(()=>{let i=cep.length-1;while(i>0&&cep[i]==null)i--;return i})(),cp=cep[ci],cv=COC[COCK[ci]][cls];
  const dd=p[cls]?v-p[cls]:null,sg=x=>(x<0?'−':'+')+nf(Math.abs(x));
  $('#cck').innerHTML=[[`${nf(v)} R$/sc`,`${cls} em ${dl(L)}${dd==null?'':dd===0?' · igual ao dia anterior':' · '+(dd>0?'▲ +':'▼ −')+nf(Math.abs(dd))+' R$ no dia'}`],dv!=null?[`${dv>0?'+':'−'}${nf(Math.abs(dv),1)}%`,`${cls} sobre a bolsa (${sg(v-n)} R$/sc) · percentil ${nf(pc)} dos dias desde ${COCK[0].slice(0,4)}`]:null,cp&&cv?[`${sg(cv-cp)} R$/sc`,`${cls} menos Cepea em ${dl(COCK[ci])} (Cepea: ${nf(cp)} R$/sc)`]:null].filter(Boolean).map(([a,t])=>`<div class="kpi"><b>${a}</b><span>${t}</span></div>`).join('');
  $('#cca').innerHTML=`<b>Todas as classes em ${dl(L)}:</b> `+COCS.filter(c=>o[c]).map(c=>`${c} ${nf(o[c])}`).join(' · ')+' R$/sc';
  $('#cct').innerHTML=dv==null?'':`<b>Leitura de hoje (${cls}):</b> a Cocatrel paga ${nf(v)} R$/sc; a bolsa de NY dá ${nf(n)} R$/sc (${nf(kq(L),1)} US¢/lb, ${kn(L)}, × 1,32276 × dólar de ${nf(fxOn(L),2)} R$, ${fxSrc(L)}). O preço está ${nf(Math.abs(v-n))} R$/sc (${nf(Math.abs(dv),1)}%) ${dv<0?'abaixo':'acima'} da bolsa. Comparado com todos os dias desde ${dl(COCK[0])}, esse diferencial está no <b>percentil ${nf(pc)}</b>: ${pc<=20?'bem mais fraco que o normal (o físico está barato contra a bolsa)':pc>=80?'bem mais forte que o normal (o físico está caro contra a bolsa)':pc<40?'um pouco mais fraco que o normal':pc>60?'um pouco mais forte que o normal':'perto do normal'}.${cp&&cv?` Contra o Cepea de ${dl(COCK[ci])} (${nf(cp)} R$/sc), a ${cls} do mesmo dia estava ${nf(Math.abs(cv-cp))} R$/sc ${cv<cp?'abaixo':'acima'}.`:''}`};
 const draw=()=>{const n0=0,ds=COCK.slice(n0),cut=a=>a.slice(n0),v=cut(ser(cls)),c=cut(cep),b=cut(ny);let series,unit,yf=v=>nf(v);
  if(md===0){series=[{v,c:C1,w:2.6},{v:c,c:C2},{v:b,c:CM,dash:1}];unit='R$ por saca de 60 kg';leg('#lgcc',[[C1,`Cocatrel ${cls}`],[C2,'Cepea (São Paulo)'],[CM,'Bolsa de NY em R$/saca',1]])}
  else if(md===3){series=[{v:v.map((x,i)=>x!=null&&c[i]!=null?x-c[i]:null),c:C1,w:2.2}];unit='R$ por saca (Cocatrel − Cepea)';leg('#lgcc',[[C1,`${cls} − Cepea`]])}
  else{const f=(a,i)=>a[i]==null||b[i]==null?null:md===1?a[i]-b[i]:(a[i]/b[i]-1)*100;series=[{v:ds.map((_,i)=>f(v,i)),c:C1,w:2.2},{v:ds.map((_,i)=>f(c,i)),c:C2}];unit=md===1?'R$ por saca (físico − bolsa)':'% sobre a bolsa';leg('#lgcc',[[C1,`${cls} − bolsa`],[C2,'Cepea − bolsa']])}
  const tf=i=>{const d=ds[i];return `<b>${dl(d)}</b><br>${COCS.map(k=>COC[d][k]?(k===cls?`<b>${k}: ${nf(COC[d][k])} R$/sc</b>`:`${k}: ${nf(COC[d][k])} R$/sc`):'').filter(Boolean).join('<br>')}<br>Cepea: ${c[i]==null?'—':nf(c[i])+' R$/sc'}<br>Bolsa de NY: ${b[i]==null?'—':nf(b[i])+` R$/sc (${nf(kq(d),1)} US¢/lb, ${kn(d)}, × 1,32276 × dólar de ${nf(fxOn(d),2)} R$)`}${b[i]&&v[i]!=null?`<br>Diferencial ${cls}: ${nf(v[i]-b[i])} R$/sc (${nf((v[i]/b[i]-1)*100,1)}%)`:''}`};
  chart($('#cc1 svg'),{xs:ds,series,unit,nomean:md===0,keep0:md>0,yfmt:yf,xlab:(d,i)=>i&&d.slice(5,7)!==ds[i-1].slice(5,7)&&(ds.length<300?true:['01','07'].includes(d.slice(5,7)))?MES[+d.slice(5,7)-1]+'/'+d.slice(2,4):'',xevery:1,tipf:tf})};
 const grp=(id,fn)=>$(id).querySelectorAll('button').forEach(b=>b.onclick=()=>{$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v);kp();draw()});
 grp('#ccc',v=>cls=v);grp('#ccv',v=>md=+v);kp();watch('#cc1',draw);
 $('#ccn').innerHTML=`Fonte: Cocatrel, portal do cooperado, mercado de café (portal.cocatrel.com.br), ${COCK.length} dias com preço de ${dl(COCK[0])} a ${dl(L)}; o painel busca o preço novo todo dia útil. Cepea/Esalq, indicador diário. Bolsa: ICE, 1º vencimento. Dólar: o mesmo que o Cepea usa no dia. O percentil compara o diferencial em % de hoje com todos os dias da série.`;
})();
/* estimativa do preço Cocatrel de hoje */
(()=>{const sec=$('#cocest');if(!sec)return;if(!COCK.length){sec.style.display='none';const a=document.querySelector('a[href="#cocest"]');if(a)a.remove();return}
 const r5=v=>Math.round(v/5)*5,dl=d=>d.split('-').reverse().join('/'),num=id=>{const v=parseFloat(String($(id).value).replace(',','.'));return isFinite(v)?v:null},pc=v=>nf(v,2).replace(/^-/,'−');
 const rr=(v,p0)=>{const o=((p0%5)+5)%5;return r5(v-o)+o};// arredonda de 5 em 5 mantendo o final do preço de ontem (a COC 06 termina em 2 ou 7)
 const fit=w=>{let a=0,b=0,d=0,e=0,f=0;w.forEach(o=>{a+=o.xk*o.xk;b+=o.xk*o.xf;d+=o.xf*o.xf;e+=o.xk*o.y;f+=o.xf*o.y});const det=a*d-b*b;return [(e*d-b*f)/det,(a*f-b*e)/det]};
 const q=(a,p)=>{const v=a.slice().sort((x,y)=>x-y);return v[Math.min(v.length-1,Math.floor(p*v.length))]};
 const MC={},model=cl=>{if(MC[cl])return MC[cl];const ds=COCK.filter(d=>COC[d][cl]&&KCD[d]&&fxOn(d)),c=d=>COC[d][cl],pr=[];
  for(let i=1;i<ds.length;i++){const a=ds[i-1],b=ds[i];pr.push({a,b,xk:KCD[b]/(KCD[a]+rolS(a,b))-1,xf:fxOn(b)/fxOn(a)-1,y:c(b)/c(a)-1})}
  const [BK,BF]=fit(pr.slice(-500));
  // histórico fora da amostra: cada dia usa a regra medida nos 250 dias anteriores
  const bt=pr.map((o,i)=>{if(i<120)return null;const [k,f]=fit(pr.slice(Math.max(0,i-250),i)),x=k*o.xk+f*o.xf,e=rr(c(o.a)*(1+x),c(o.a));return {...o,x,e,r:c(o.b),err:e-c(o.b),ep:Math.abs(e-c(o.b))/c(o.b)*100}}).filter(Boolean);
  const BIN=[[0,1],[1,2],[2,3],[3,99]].map(([lo,hi])=>{const s=bt.filter(o=>Math.abs(o.x)*100>=lo&&Math.abs(o.x)*100<hi);return {lo,hi,n:s.length,p80:q(s.map(o=>o.ep),.8),g1:s.filter(o=>o.ep>1).length/s.length*100,w10:s.filter(o=>Math.abs(o.err)<=10).length/s.length*100}});
  const n=bt.length;return MC[cl]={cl,ds,pr,BK,BF,bt,BIN,binOf:x=>BIN.find(b=>Math.abs(x)*100>=b.lo&&Math.abs(x)*100<b.hi)||BIN[BIN.length-1],
   mae:bt.reduce((t,o)=>t+Math.abs(o.err),0)/n,ex:bt.filter(o=>o.err===0).length/n*100,w10:bt.filter(o=>Math.abs(o.err)<=10).length/n*100,rep:pr.slice(-n).reduce((t,o)=>t+Math.abs(o.y*c(o.a)),0)/n}};
 // valores de partida
 const L=model('COC 01').ds.slice(-1)[0],A=S.aov||null,ref=A&&A.ref,H=ref&&A.hist&&A.hist[ref];
 const MN={H:'março',K:'maio',N:'julho',U:'setembro',Z:'dezembro'},ctn=c=>`${MN[c[0]]}/${c.slice(1)} (KC${c})`;
 const hm=t=>{const d=new Date((t-3*3600)*1000);return `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')} às ${String(d.getUTCHours()).padStart(2,'0')}h${String(d.getUTCMinutes()).padStart(2,'0')}`};
 const useRef=!!(H&&H[L]&&A.kc[ref]&&A.kc[ref].p),kL=useRef?H[L]:KCD[L],fL=fxOn(L);
 const KN=useRef?{p:A.kc[ref].p,t:A.kc[ref].t}:null;let edK=0;
 const kShow=()=>{const kk=KCDK[KCDK.length-1],v=KN?KN.p:KCD[kk];if(!edK)$('#cek').value=v.toFixed(2);
  $('#cekn').innerHTML=(KN?`Contrato ${ctn(ref)}, o mesmo que a Cocatrel mostra. <b>Última atualização:</b> ${nf(KN.p,2)} (${hm(KN.t)}, Yahoo Finance, até 10 min de atraso)`:`1º vencimento. <b>Última atualização:</b> ${nf(v,2)} (fechamento de ${dLab(kk)})`)+(edK?`<br>No campo: o valor que você digitou. <a href="#cocest" data-k="1">usar a última atualização</a>`:'');
  const a=$('#cekn').querySelector('[data-k]');if(a)a.onclick=e=>{e.preventDefault();edK=0;kShow();run()}};
 $('#cec').innerHTML=COCS.filter(k=>COC[L][k]).map(k=>`<option>${k}</option>`).join('');
 const run=()=>{const k=num('#cek'),f=num('#cef'),cl=$('#cec').value;if(k==null||f==null||k<=0||f<=0){$('#cer').textContent='Preencha a bolsa e o dólar';return}
  const M=model(cl),BK=M.BK,BF=M.BF,BIN=M.BIN,xk=k/kL-1,xf=f/fL-1,x=BK*xk+BF*xf,p0=COC[L][cl],e=rr(p0*(1+x),p0),b=M.binOf(x),w=r5(e*b.p80/100),ny=(k*f)/(kL*fL)-1;
  const dd=e-p0,tag=dd>0?'up':dd<0?'dn':'fl';
  {const m1=model('COC 01'),x1=m1.BK*xk+m1.BF*xf,q0=COC[L]['COC 01'];if(q0){const e1=rr(q0*(1+x1),q0),w1=r5(e1*m1.binOf(x1).p80/100);window.__cocest={L,e:e1,lo:e1-w1,hi:e1+w1};window.dispatchEvent(new Event('cocest'))}}
  $('#cer').innerHTML=`<span class="tag ${tag}" style="font-size:.5em;vertical-align:middle">${dd>0?'▲ deve subir':dd<0?'▼ deve cair':'■ deve ficar igual'}${dd?` ${nf(Math.abs(dd))} R$ (${nf(Math.abs(dd/p0*100),1)}%) contra ontem`:' a ontem'}</span><br>${nf(e-w)} a ${nf(e+w)} R$/sc <small>${cl} hoje · mais provável: ${nf(e)} R$/sc (ontem: ${nf(p0)})</small>`;
  const hB=new Date(Date.now()-3*3600e3).getUTCHours();$('#ceh').innerHTML=hB<14?`<b>Ainda é cedo:</b> antes das 14h a bolsa e o dólar ainda vão mexer até o fechamento, e a estimativa erra bem mais (cerca de 25 R$ às 10h, contra 8 R$ às 15h30). A melhor hora para olhar é logo depois do fechamento de NY, às 15h30 (14h30 no horário de verão dos EUA).`:`A estimativa fica mais firme depois do fechamento de NY, às 15h30 (14h30 no horário de verão dos EUA). A Cocatrel publica à noite.`;
  const big=Math.abs(x)*100>=3||Math.abs(ny)*100>=4;$('#cew').style.display=big?'':'none';
  if(big)$('#cew').innerHTML=`<b>Atenção: dia de variação grande.</b> A conta pede ${x>0?'alta':'queda'} de ${pc(Math.abs(x*100))}% (bolsa em reais ${ny>0?'+':'−'}${pc(Math.abs(ny*100))}%). Nos dias assim, a Cocatrel fugiu da regra mais de 1% em ${nf(BIN[3].g1)}% das vezes (nos dias calmos, em ${nf(BIN[0].g1)}%). A faixa já está mais larga.`;
  $('#ces').innerHTML=`<li>Bolsa: ${nf(kL,2)} → ${nf(k,2)} US¢/lb (${xk>=0?'+':'−'}${pc(Math.abs(xk*100))}%)${useRef?`, contrato ${ctn(ref)}, fechamento de ${dl(L)} contra o valor de agora`:''}</li><li>Dólar: ${nf(fL,3)} → ${nf(f,3)} R$ (${xf>=0?'+':'−'}${pc(Math.abs(xf*100))}%), fechamento usado pelo Cepea em ${dl(L)} contra o valor de agora</li><li>Estimativa para a ${cl}: ${nf(p0)} R$/sc ontem → <b>${nf(e)} R$/sc</b></li><li>Faixa: ± ${nf(w)} R$ (${pc(b.p80)}%), o erro que não foi passado em 8 de cada 10 dias com variação parecida (${b.hi<99?`${b.lo} a ${b.hi}%`:`acima de ${b.lo}%`}; ${b.n} dias)</li>`;
  $('#cea').innerHTML=`<p class="note">Todas as classes (mais provável): ${COCS.filter(q=>COC[L][q]).map(q=>{const m=model(q),y=m.BK*xk+m.BF*xf;return `${q} ${nf(rr(COC[L][q]*(1+y),COC[L][q]))}`}).join(' · ')} R$/sc. Base: preço da Cocatrel de ${dl(L)}.</p>`};
 ['#cek','#cef'].forEach(id=>$(id).addEventListener('input',run));$('#cec').addEventListener('change',()=>{run();hist()});
 // dólar: mostra o das 16h30 de hoje (o horário do Cepea, o mais perto do que a Cocatrel usa) e o de agora; depois das 16h30 o padrão é o das 16h30
 const hojeB=()=>new Date(Date.now()-3*3600e3).toISOString().slice(0,10);
 const FX={now:A&&A.fx&&A.fx.p?{p:A.fx.p,t:A.fx.t,src:'Yahoo Finance'}:null,f16:A&&A.fx1630&&A.fx1630.p?A.fx1630:null};
 let edF=0,fxPick=null;
 const fxShow=()=>{const f16=FX.f16&&FX.f16.d===hojeB()?FX.f16:null,nw=FX.now;
  const use=fxPick||(f16?'16':'now'),v=use==='16'&&f16?f16.p:nw?nw.p:null;
  if(!edF){if(v!=null)$('#cef').value=v.toFixed(4);else{const kk=KCDK[KCDK.length-1];$('#cef').value=fxOn(kk).toFixed(4)}}
  $('#cefn').innerHTML=`<b>16h30 de hoje:</b> ${f16?`R$ ${nf(f16.p,4)} <a href="#cocest" data-fx="16">usar</a>`:'ainda não (sai às 16h30)'} · <b>Agora:</b> ${nw?`R$ ${nf(nw.p,4)} (${hm(nw.t)}, ${nw.src}) <a href="#cocest" data-fx="now">usar</a>`:'—'}<br>No campo: ${edF?'o valor que você digitou':use==='16'&&f16?'o dólar das 16h30, o mesmo horário que o Cepea usa (o mais perto do fechamento que a Cocatrel usa)':'o dólar de agora (depois das 16h30 passa a ser o das 16h30)'}.`;
  $('#cefn').querySelectorAll('[data-fx]').forEach(x=>x.onclick=e=>{e.preventDefault();edF=0;fxPick=x.dataset.fx;fxShow();run()})};
 fxShow();
 kShow();$('#cek').addEventListener('input',e=>{if(e.isTrusted&&!edK){edK=1;kShow()}});$('#cef').addEventListener('input',e=>{if(e.isTrusted){edF=1;fxShow()}});
 const live=async()=>{let ok=0;
  try{const r=await fetch('aovivo.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const a=await r.json(),kc=a.kc&&a.kc[ref];if(a.fx1630&&a.fx1630.p){FX.f16=a.fx1630;ok=1}if(useRef&&a.ref===ref&&kc&&kc.p){KN.p=kc.p;KN.t=kc.t;kShow();ok=1}if(a.fx&&a.fx.p&&(!FX.now||a.fx.t>FX.now.t)){FX.now={p:a.fx.p,t:a.fx.t,src:'Yahoo Finance'};ok=1}}}catch(e){}
  try{const r=await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL',{cache:'no-store'});if(r.ok){const u=(await r.json()).USDBRL;if(u&&+u.bid>0){FX.now={p:+u.bid,t:+u.timestamp,src:'ao vivo, AwesomeAPI'};ok=1}}}catch(e){}
  if(ok){fxShow();run()}};
 run();
 if(location.protocol.startsWith('http')&&!/claude/.test(location.hostname)){live();setInterval(live,60000)}
 const M1=model('COC 01'),BK=M1.BK,BF=M1.BF,o=COC[L],stp=COCS.slice(1).filter(k=>o[k]).map((k,i)=>`${COCS[i].slice(4)}→${k.slice(4)}: ${o[COCS[i]]===o[k]?'igual':'−'+nf(o[COCS[i]]-o[k])}`).join(' · ');
 // histórico (segue a classe escolhida)
 let md=0,xs,rv,ev,er,bt;const hist=()=>{const M=model($('#cec').value),cl=M.cl,{mae,ex,w10,rep,BIN}=M;bt=M.bt;
 $('#cet').innerHTML=`Refazendo a conta para cada dia desde ${dl(bt[0].b)} com a bolsa e o dólar de fechamento do próprio dia (e os pesos medidos só nos 250 dias anteriores, para não acertar por construção): erro médio de <b>${nf(mae,1)} R$/sc</b> na ${cl}, preço exato em <b>${nf(ex)}%</b> dos dias e até 10 R$ em <b>${nf(w10)}%</b>. Só repetir o preço de ontem erra ${nf(rep,1)} R$/sc. O erro cresce com o tamanho do movimento: ${BIN.map(b=>`${b.hi<99?`${b.lo}–${b.hi}%`:`acima de ${b.lo}%`}: até 10 R$ em ${nf(b.w10)}% dos dias`).join('; ')}.`;
 xs=bt.map(o=>o.b);rv=bt.map(o=>o.r);ev=bt.map(o=>o.e);er=bt.map(o=>o.err);
 draw=()=>{const tf=i=>`<b>${dl(xs[i])}</b><br>Estimativa: ${nf(ev[i])} R$/sc<br>Cocatrel deu: ${nf(rv[i])} R$/sc<br>Erro: ${er[i]===0?'0':(er[i]>0?'+':'−')+nf(Math.abs(er[i]))} R$/sc<br>Bolsa ${bt[i].xk>=0?'+':'−'}${pc(Math.abs(bt[i].xk*100))}% · dólar ${bt[i].xf>=0?'+':'−'}${pc(Math.abs(bt[i].xf*100))}%`;
  const xl=(d,i)=>i&&d.slice(5,7)!==xs[i-1].slice(5,7)&&['01','07'].includes(d.slice(5,7))?MES[+d.slice(5,7)-1]+'/'+d.slice(2,4):'';
  if(md===0){leg('#lgce',[[C1,`Preço que a Cocatrel deu (${$('#cec').value})`],[C2,'Estimativa do painel',1]]);chart($('#ce1 svg'),{xs,series:[{v:rv,c:C1,w:2.2},{v:ev,c:C2,dash:1}],unit:'R$ por saca de 60 kg',nomean:1,yfmt:v=>nf(v),xlab:xl,xevery:1,tipf:tf})}
  else{leg('#lgce',[[C1,'Erro do dia (estimativa − real); positivo = a conta ficou acima']]);chart($('#ce1 svg'),{xs,series:[{v:er,c:C1,w:1.2}],unit:'R$ por saca',keep0:1,yfmt:v=>nf(v),xlab:xl,xevery:1,tipf:tf})}};

 draw()};let draw=()=>{};
 $('#cev').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#cev').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));md=+b.dataset.v;draw()});hist();watch('#ce1',()=>draw());
 $('#cen').innerHTML=`Fontes: Cocatrel (preço do dia por classe, sem ICMS, catação 10%); bolsa: ICE via Yahoo Finance; dólar: o comercial de fechamento usado pelo Cepea. No histórico a bolsa é o 1º vencimento (o Yahoo não guarda contratos vencidos), então nos dias de troca de vencimento a conta pode errar mais; a estimativa de hoje usa o contrato certo quando ele está disponível. É uma estimativa, não o preço oficial.`;
})();
/* decomposição do preço ao produtor */
(()=>{const kc=Object.fromEntries(S.kc.map(r=>[r[0],r[1]]));
 const RM=S.cep.filter(r=>r[1]&&r[3]&&kc[r[0]]).map(r=>{const ny=kc[r[0]]*1.3228,fx=r[1]/r[3];return {ym:r[0],p:r[1],usd:r[3],fx,ny,b:r[3]-ny}});
 const KD=S.kcd||{},CD=S.cepd||{},kdays=Object.keys(KD).sort();
 const kOn=d=>{if(KD[d])return KD[d];let v=null;for(const k of kdays){if(k>d)break;v=KD[k]}return v};
 const fxD=d=>CD[d]?CD[d][0]/CD[d][1]:(typeof fxOn==='function'?fxOn(d):null);
 const mkD=src=>{if(src==='coc')return COCK.filter(d=>COC[d]['COC 01']&&kOn(d)&&fxD(d)).map(d=>{const p=COC[d]['COC 01'],fx=fxD(d),usd=p/fx,ny=kOn(d)*1.3228;return {ym:d,p,usd,fx,ny,b:usd-ny}});if(src==='cep')return Object.keys(CD).sort().filter(d=>kOn(d)).map(d=>{const [p,usd]=CD[d],ny=kOn(d)*1.3228;return {ym:d,p,usd,fx:p/usd,ny,b:usd-ny}});
  const o=(S.regp&&S.regp.Varginha&&S.regp.Varginha[REGP])||{};return Object.keys(o).sort().filter(d=>kOn(d)&&fxD(d)).map(d=>{const p=o[d],fx=fxD(d),usd=p/fx,ny=kOn(d)*1.3228;return {ym:d,p,usd,fx,ny,b:usd-ny}})};
 let R=RM,DAILY=0,SRC=COCK.length?'coc':'cep';const HD={1:1,3:5,6:21,12:63,24:126},HL={1:'1 dia',3:'1 semana',6:'1 mês',12:'3 meses',24:'6 meses'},HLm={1:'1 mês',3:'3 meses',6:'6 meses',12:'12 meses',24:'24 meses'};
 const LB=x=>x.length===10?x.slice(8)+'/'+x.slice(5,7)+'/'+x.slice(2,4):ymLab(x),PN=()=>!DAILY?'Cepea':SRC==='coc'?'Cocatrel COC 01':SRC==='var'?'Varginha':'Cepea';
 const dec=(a,b)=>{const rl=DAILY?rolS(a.ym,b.ym)*1.3228:0;if(rl)a={...a,ny:a.ny+rl,b:a.b-rl};const fm=(a.fx+b.fx)/2,um=(a.usd+b.usd)/2;return {ny:(b.ny-a.ny)*fm,b:(b.b-a.b)*fm,fx:(b.fx-a.fx)*um,tot:b.p-a.p,a0:a,a1:b}};
 let H=12,RG=10,UN=0;const HH=()=>DAILY?HD[H]:H;
 const seg=(id,fn)=>$(id).querySelectorAll('button').forEach(b=>b.onclick=()=>{$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(+b.dataset.v);draw()});
 seg('#dch',v=>H=v);seg('#dcr',v=>RG=v);seg('#dcu',v=>UN=v);
 const setMode=()=>{R=DAILY?mkD(SRC):RM;if(DAILY&&R.length<3){R=mkD('cep');SRC='cep';$('#dcp').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v==='cep'))}
  $('#dch').querySelectorAll('button').forEach(b=>b.textContent=(DAILY?HL:HLm)[b.dataset.v]);$('#dcr').style.display=DAILY?'none':'';$('#dcp').style.display=DAILY?'':'none';
  const op=R.map((r,i)=>`<option value="${i}">${LB(r.ym)}${!DAILY&&i===R.length-1?' (parcial)':''}</option>`).reverse().join('');$('#dcfrom').innerHTML=op;$('#dcto').innerHTML=op};
 $('#dcf').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#dcf').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));DAILY=+b.dataset.v;setMode();draw()});
 $('#dcp').querySelectorAll('button').forEach(b=>b.onclick=()=>{$('#dcp').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));SRC=b.dataset.v;setMode();draw()});
 const val=(d,k)=>UN?d[k]/d.a0.p*100:d[k];
 const fmt=v=>UN?(v>=0?'+':'−')+nf(Math.abs(v),1)+'%':(v>=0?'+':'−')+'R$ '+nf(Math.abs(v));
 function draw(){const svg=$('#dc1 svg'),W=svg.clientWidth,Hh=svg.clientHeight;if(!W)return;
  const y0=DAILY?0:RG===99?2006:+last(R).ym.slice(0,4)-RG+1,h=HH();
  const L=[];for(let j=h;j<R.length;j++)if(+R[j].ym.slice(0,4)>=y0)L.push(dec(R[j-h],R[j]));if(!L.length){svg.innerHTML=`<text x="20" y="40" class="ax">Ainda há poucos dias de dado para esse prazo.</text>`;return}
  const m={l:58,r:18,t:12,b:30},n=L.length,bw=(W-m.l-m.r)/n;
  let lo=0,hi=0;L.forEach(d=>{const v=['ny','b','fx'].map(k=>val(d,k));hi=Math.max(hi,v.filter(x=>x>0).reduce((s,x)=>s+x,0),val(d,'tot'));lo=Math.min(lo,v.filter(x=>x<0).reduce((s,x)=>s+x,0),val(d,'tot'))});
  const st=niceStep(hi-lo);lo=Math.floor(lo/st)*st;hi=Math.ceil(hi/st)*st;const Y=v=>m.t+(Hh-m.t-m.b)*(1-(v-lo)/(hi-lo)),X=i=>m.l+bw*(i+.5);
  let s='';for(let v=lo;v<=hi+1e-9;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-9?'stroke-width="1.2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${nf(v)}${UN?'%':''}</text>`;
  const w=Math.max(1.5,Math.min(22,bw-(bw>6?2:0.5))),C=[['ny',C1],['fx',C2],['b',C3]];
  L.forEach((d,i)=>{let up=0,dn=0;C.forEach(([k,c])=>{const v=val(d,k);if(!v)return;let a,b;if(v>0){a=Y(up);b=Y(up+v);up+=v}else{a=Y(dn+v);b=Y(dn);dn+=v}s+=`<rect x="${X(i)-w/2}" y="${Math.min(a,b)}" width="${w}" height="${Math.max(.5,Math.abs(a-b)-(bw>6?1:0))}" fill="${c}"/>`})});
  let dp='';L.forEach((d,i)=>{dp+=(i?'L':'M')+X(i).toFixed(1)+','+Y(val(d,'tot')).toFixed(1)});s+=`<path d="${dp}" fill="none" stroke="var(--ink)" stroke-width="1.8"/>`;
  if(n<=48)L.forEach((d,i)=>{s+=`<circle cx="${X(i)}" cy="${Y(val(d,'tot'))}" r="3" fill="var(--ink)" stroke="var(--bg)" stroke-width="1.5"/>`});
  const step=n>200?(W<560?4:2):n>60?1:0;L.forEach((d,i)=>{const ym=d.a1.ym;if(DAILY){const pm=i?L[i-1].a1.ym.slice(5,7):'';if(ym.slice(5,7)!==pm&&(n<70||['01','04','07','10'].includes(ym.slice(5,7))))s+=`<text class="ax" x="${X(i)}" y="${Hh-8}" text-anchor="middle">${MES[+ym.slice(5,7)-1]}/${ym.slice(2,4)}</text>`;return}const ok=step?(ym.slice(4)==='01'&&(+ym.slice(0,4))%step===0):(ym.slice(4)==='01'||(i===0));if(ok)s+=`<text class="ax" x="${X(i)}" y="${Hh-8}" text-anchor="middle">${step?ym.slice(0,4):ymLab(ym)}</text>`});
  s+=`<line class="xh" y1="${m.t}" y2="${Hh-m.b}" stroke="var(--mute)" style="display:none"/><rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${Hh}" fill="transparent" class="hit"/>`;
  svg.innerHTML=s;const hit=svg.querySelector('.hit'),xh=svg.querySelector('.xh');
  hit.addEventListener('pointermove',ev=>{const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.floor((ev.clientX-r.left-m.l)/bw))),d=L[i];xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';
   showTip(ev,`<b>${LB(d.a0.ym)} → ${LB(d.a1.ym)}</b>${!DAILY&&d.a1.ym===last(R).ym?' (mês parcial)':''}<br>${PN()}: ${nf(d.a0.p)} → ${nf(d.a1.p)} R$/sc (<b>${fmt(val(d,'tot'))}</b>)<br>Bolsa de NY: ${fmt(val(d,'ny'))} (US$ ${nf(d.a0.ny)} → ${nf(d.a1.ny)}/sc)<br>Dólar: ${fmt(val(d,'fx'))} (R$ ${nf(d.a0.fx,2)} → ${nf(d.a1.fx,2)})<br>Diferencial: ${fmt(val(d,'b'))} (US$ ${nf(d.a0.b)} → ${nf(d.a1.b)}/sc)`)});
  hit.addEventListener('pointerleave',()=>{xh.style.display='none';hideTip()});
  // seleção de/até acompanha o prazo escolhido
  const iz=DAILY?R.length-1:R.length-2;$('#dcto').value=String(iz);$('#dcfrom').value=String(Math.max(0,iz-h));lockTo();summ();}
 setMode();
 function summ(){let i0=+$('#dcfrom').value,i1=+$('#dcto').value;if(i0>i1)[i0,i1]=[i1,i0];const d=dec(R[i0],R[i1]),z=R[i1];
  const sh=k=>nf(Math.abs(d[k])/(Math.abs(d.ny)+Math.abs(d.fx)+Math.abs(d.b)||1)*100,0)+'%';
  $('#dck').innerHTML=[[fmt(val(d,'tot')),`variação ${!DAILY?'do Cepea':SRC==='coc'?'da Cocatrel COC 01':SRC==='var'?'em Varginha':'do Cepea'} (${LB(R[i0].ym)} → ${LB(z.ym)})`],[fmt(val(d,'ny')),'veio da bolsa de NY'],[fmt(val(d,'fx')),'veio do dólar'],[fmt(val(d,'b')),'veio do diferencial']].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
  const big=['ny','fx','b'].sort((p,q)=>Math.abs(d[q])-Math.abs(d[p]))[0],NM={ny:'a bolsa de Nova York',fx:'o dólar',b:'o diferencial'};
  $('#dct').innerHTML=`<p>De ${LB(R[i0].ym)} a ${LB(z.ym)}, o arábica ${!DAILY?'no Cepea':SRC==='coc'?'na Cocatrel (COC 01)':SRC==='var'?'em Varginha':'no Cepea'} foi de ${nf(R[i0].p)} R$/sc para ${nf(z.p)} R$/sc. O que mais mexeu foi <b>${NM[big]}</b> (${sh(big)} do movimento). NY passou de US$ ${nf(d.a0.ny)} para US$ ${nf(z.ny)} por saca; o dólar, de R$ ${nf(R[i0].fx,2)} para R$ ${nf(z.fx,2)}; o diferencial, de US$ ${nf(d.a0.b)} para US$ ${nf(z.b)} por saca (${z.b<0?'desconto do físico brasileiro sobre a bolsa':'prêmio do físico brasileiro sobre a bolsa'}).</p><p><b>Como ler:</b> diferencial subindo (verde para cima) quer dizer que o físico ficou mais firme que a bolsa, em geral por oferta curta no Brasil ou produtor segurando a venda; diferencial caindo quer dizer físico sobrando ou pressão de colheita. Dólar subindo aumenta o preço em reais mesmo com a bolsa parada.</p><p class="note">Dólar usado: o mesmo que o Cepea usa para converter o indicador (preço em R$ ÷ preço em US$ do Cepea)${DAILY?', do dia':', média do mês'}. Bolsa em R$/sc = US¢/lb × 1,32276 × esse dólar.${DAILY&&rolS(R[i0].ym,z.ym)?' A bolsa trocou de contrato nesse período: o preço do começo foi passado para o contrato de agora, para comparar a mesma coisa.':''}</p>`;}
 function lockTo(){const i0=+$('#dcfrom').value,to=$('#dcto'),mx=to.options.length-1;if(+to.value<=i0)to.value=String(Math.min(i0+1,mx));[...to.options].forEach(o=>o.disabled=+o.value<i0)}
 $('#dcfrom').onchange=()=>{lockTo();summ()};$('#dcto').onchange=()=>{lockTo();summ()};
 watch('#dc1',draw);
})();
window.FRESH=(()=>{const T=new Date(),td=T.toISOString().slice(0,10),dd=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
 const lk=o=>o?Object.keys(o).sort().pop():null,br=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'—';
 const ymEnd=ym=>{const y=+ym.slice(0,4),m=+ym.slice(4),e=new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);return e>td?td:e};
 const vg=(()=>{const o=S.regp&&S.regp.Varginha&&S.regp.Varginha['Café Arábica Tipo 6 Duro Sc 60Kg'];return o?lk(o):null})();
 const cw=S.cotw&&S.cotw.length?last(S.cotw)[0]:null;
 const io=lk(S.iceo);const cx=last(S.comex)[0];
 const nxtFri=()=>{const d=new Date(T);d.setDate(d.getDate()+((5-d.getDay()+7)%7||7));return br(d.toISOString().slice(0,10))};
 // [rótulo da fonte, data do dado, dias normais até ficar velho, dias para muito atrasado, próxima atualização]
 const M={cepea:['Cepea',lk(S.cepd),4,10,'todo dia útil, à tarde'],ny:['ICE/Yahoo',lk(S.kcd),4,10,'todo dia útil'],
  varginha:['Minasul',vg,4,10,'todo dia útil'],ice:['ICE',io,4,12,'todo dia útil'],
  cot:['CFTC',cw||ymEnd(last(S.cot)[0]),10,20,'sexta '+nxtFri()+' (posição de terça)'],
  clima:['Open-Meteo',S.clima['Três Pontas'].obs[1],3,8,'todo dia'],
  comex:['Comex Stat',ymEnd(cx),40,70,'começo do mês seguinte'],usda:['USDA',S.revs.filter(r=>r.h==='U').map(r=>r.d).sort().pop(),190,260,'jun e dez'],
  curva:['ICE/Yahoo',S.spr.curve[0][1],4,10,'todo dia útil'],
  safras:['Safras & Mercado',null,45,90,'mensal, pela imprensa'],casas:['Casas (manual)',S.casas.safra.map(r=>r[0]).sort().pop(),60,120,'quando sai notícia'],
  conilon:['Cepea',lk(S.cepr),4,10,'todo dia útil'],news:['Google Notícias',S.news.upd,4,10,'todo dia útil'],
  insumos:['ICE/Yahoo',S.insumos&&S.insumos.d?'20'+last(S.insumos.d).replace(/(..)(..)(..)/,'$1-$2-$3'):null,4,10,'todo dia útil'],troca:['Banco Mundial',S.f20&&S.f20.length?ymEnd(last(S.f20)[0]):null,45,80,'começo de cada mês'],
  ndvi:['NASA MODIS',S.ndvi&&S.ndvi.tp?last(S.ndvi.tp)[0]:null,30,50,'a cada 16 dias'],conab:['Conab',S.csem?last(S.csem.rows)[0]:null,10,30,'parou em abr/2025']};
 const MS={jan:'01',fev:'02',mar:'03',abr:'04',mai:'05',jun:'06',jul:'07',ago:'08',set:'09',out:'10',nov:'11',dez:'12'};
 {const p=last(S.com.pts)[0].split('/');M.safras[1]=`${p[2]?('20'+p[2]):T.getFullYear()}-${MS[p[1]]}-${p[0].padStart(2,'0')}`}
 const f=k=>{const m=M[k];if(!m)return {html:''};const age=m[1]?dd(m[1],td):null,cls=age==null?'old':age>m[3]?'old':age>m[2]?'late':'';
  const html=`<span class="selo ${cls}" title="Fonte: ${m[0]}. Próxima atualização: ${m[4]}">${m[0]} · dado de ${br(m[1])}${cls==='old'?' · muito atrasado':cls==='late'?' · atrasado':''}</span><span class="selo" title="Quando a fonte publica">atualiza: ${m[4]}</span>`;
  return {age,cls,html,d:m[1],src:m[0],nxt:m[4]}};
 f.keys=Object.keys(M);return f;})();
/* data da última atualização em cada destaque */
setTimeout(()=>{const FK={precos:'cepea',curva:'ny',diferencial:'conilon',stu:'usda',fundos:'cot',estoques:'ice',export:'comex',comerc:'safras',regiao:'varginha',troca:'troca',insumos:'insumos',clima:'clima'};
 document.querySelectorAll('#kpis a.kpi,#tpk a.kpi').forEach(a=>{const k=FK[(a.getAttribute('href')||'').slice(1)];if(!k)return;const f=FRESH(k);if(!f.d)return;const sp=document.createElement('span');sp.className='upd '+f.cls;sp.textContent=`Atualizado: dado de ${f.d.slice(8,10)}/${f.d.slice(5,7)}/${f.d.slice(0,4)}${f.cls==='old'?' · muito atrasado':f.cls==='late'?' · atrasado':''}`;sp.title=`Fonte: ${f.src}. Atualiza: ${f.nxt}`;a.insertBefore(sp,a.querySelector('.go'))})},0);
/* viés de preço da casa: bolsa de NY + diferencial do Brasil (o câmbio não entra) */
(()=>{const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,pct=(a,v)=>a.filter(x=>x<v).length/a.length*100,sg=v=>v>=0?'+':'−',ab=Math.abs;
 const MES={F:'jan',G:'fev',H:'mar',J:'abr',K:'mai',M:'jun',N:'jul',Q:'ago',U:'set',V:'out',X:'nov',Z:'dez'};
 const cod=c=>MES[c[0]]?MES[c[0]]+'/'+c.slice(1):c;window.codMes=cod;
 const kcA=S.kc,kL=last(kcA),k3=kcA[kcA.length-4],k12=kcA[kcA.length-13];
 const IH=S.iceh,iL=IH[IH.length-1],i1=IH[IH.length-2],i12=IH[IH.length-13],imin=Math.min(...IH.map(r=>r[1]));
 const st=i=>U.World.es[i]/U.World.cons[i]*100,n=U.World.prod.length-1,s10=avg([...Array(10)].map((_,k)=>st(n-1-k)));
 const net=S.cot.map(r=>r[2]-r[3]),nL=last(net),n3=net[net.length-4],pctl=pct(net,nL);
 const cv=S.spr.curve,sp=cv[0][2]-cv[1][2];
 const A=S.analog&&S.analog.c['Três Pontas'];
 const KCm=Object.fromEntries(S.kc);
 const DF=S.cep.filter(r=>KCm[r[0]]&&r[3]).map(r=>{const ny=KCm[r[0]]*1.32276;return [r[0],r[3]-ny,(r[3]/ny-1)*100]});
 const dL=last(DF),d3=DF[DF.length-4],dAvg=avg(DF.map(r=>r[2])),d5=avg(DF.slice(-60).map(r=>r[2])),dch=dL[2]-d3[2];
 const RT=S.cep.filter(r=>r[2]).map(r=>r[1]/r[2]),rL=last(RT),rP=pct(RT,rL);
 const Tc=S.clima['Três Pontas'],Lc=last(Tc.cum);
 const sgn=v=>v>0?['▲ alta','up']:v<0?['▼ baixa','dn']:['■ neutro','fl'];const tag=v=>{const [t,c]=sgn(v);return `<span class="sg ${c}">${t}</span>`};
 const lab=v=>v>=2?['ALTA','up',1]:v<=-2?['BAIXA','dn',-1]:['LATERAL','fl',0];
 const FK=[[/safra de arábica/i,'casas'],[/falta vender/i,'safras'],[/armazéns da bolsa/i,'ice'],[/estoque ÷ consumo/i,'usda'],[/fundos/i,'cot'],[/entrega em/i,'curva'],[/caro ou barato|Direção do preço/i,'ny'],[/Clima nas regiões/i,'clima'],[/Diferencial hoje|Direção do diferencial/i,'cepea'],[/Clima no Sul/i,'clima'],[/conilon/i,'conilon']];
 const fk=t=>{const m=FK.find(x=>x[0].test(t.replace(/<[^>]+>/g,'')));return m?FRESH(m[1]).html:''};
 const LK=[[/^Tamanho da safra/,'#safra'],[/falta vender/,'#comerc'],[/armazéns da bolsa/,'#estoques'],[/^Sobra de café/,'#stu'],[/fundos/,'#fundos'],[/^Preço para entrega/,'#curva'],[/^Direção do preço/,'#precos'],[/El Niño/,'#climavies'],[/^Clima no Sul/,'#clima'],[/^Diferencial hoje|^Direção do diferencial/,'#cocatrel'],[/conilon/,'#diferencial'],[/^Três Pontas x Cepea/,'#regiao'],[/[Uu]reia|[Gg]ás natural|^Época do ano|[Pp]otássio/,'#insumos']],
  lk=n=>{if(/<a /.test(n))return n;const m=LK.find(x=>x[0].test(n));return m?`<a href="${m[1]}">${n}</a>`:n};
 const tbl=(id,f)=>{$(id).innerHTML='<tr><th>Fator</th><th>Dado de hoje</th><th>Curto prazo</th><th>Médio prazo</th><th>Por quê</th></tr>'+f.map(r=>`<tr><td><b>${lk(r[0])}</b></td><td>${r[1]}<div style="margin-top:4px">${fk(r[0])}</div></td><td>${tag(r[2])}</td><td>${tag(r[3])}</td><td>${r[4]}</td></tr>`).join('')};
 const why=(f,k,s)=>f.filter(r=>Math.sign(r[k])===s).map(r=>r[0]).join('; ');
 const card=(h,v,f,k)=>{const [l,c]=lab(v);const s=v>=0?1:-1;return `<div class="bias"><div class="h">${h}</div><div class="v ${c}">Viés ${l==='LATERAL'?l:'de '+l}</div><div>Soma dos sinais: ${v>0?'+':''}${v}. Puxam para ${s>0?'cima':'baixo'}: <b>${why(f,k,s)||'nenhum'}</b>.${why(f,k,-s)?` Contra: ${why(f,k,-s)}.`:''}</div></div>`};
 /* 1. bolsa de Nova York */
 const fNY=[
  ['Tamanho da safra de arábica do Brasil em 2027',(()=>{const f=(w,sf)=>S.casas.safra.filter(r=>r[1]===w&&r[2]===sf&&r[4]).pop(),x=f('StoneX','2027/28'),y=f('StoneX','2026/27'),c=f('Conab','2027/28'),c6=last(S.conabprod.ara),p=(u,v)=>`${u>=v?'+':'−'}${nf(Math.abs(u/v-1)*100,1)}%`,dd=d=>d.split('-').reverse().join('/');return `StoneX (${dd(x[0])}): ${nf(x[4],1)} milhões de sacas, ${p(x[4],y[4])} sobre a safra 2026 (${nf(y[4],1)} milhões na conta da StoneX). Conab: safra 2026 de ${nf(c6,1)} milhões; ${c?`1ª estimativa para 2027: ${nf(c[4],1)} milhões (${p(c[4],c6)}).`:'a 1ª estimativa da Conab para 2027 só sai no começo de fev/2027.'} A StoneX para 2027 fica ${nf(Math.abs(x[4]/c6-1)*100,1)}% ${x[4]<c6?'abaixo':'acima'} da Conab 2026.`})(),1,1,'Ano de safra baixa (bienalidade) e florada irregular por chuva demais no Sul de Minas e nas Matas. Menos café do maior produtor de arábica do mundo puxa o preço para cima. Pesa mais a partir de março, quando as estimativas ficam firmes.'],
  ['Café do Brasil que ainda falta vender',(p=>`${p[1]}% da safra ${S.com.atual} vendida até ${p[0]} (Safras); um ano antes: ${p[2]}%; média de 5 anos: ${p[3]}%. ${100-p[1]}% ainda na mão do produtor.`)(last(S.com.pts)),-1,0,'Café guardado é oferta que ainda vai chegar ao mercado nos próximos meses, conforme o produtor precisar fazer caixa. Isso tende a segurar o preço no curto prazo. No médio prazo pesa menos, porque a conta passa a ser a safra 2027.'],
  ['Estoque guardado nos armazéns da bolsa',`${nf(iL[1]/1000,0)} mil sacas em ${ymLab(iL[0])}; ${nf(i12[1]/1000,0)} mil um ano antes; menor nível desde 2016: ${nf(imin/1000,0)} mil`,iL[1]>i1[1]?-1:1,iL[1]<i12[1]?1:0,`Estoque baixo deixa o preço sensível a qualquer problema de oferta, o que sustenta o médio prazo. Mas ${iL[1]>i1[1]?'voltou a subir com a chegada de café brasileiro, o que alivia o curto prazo':'segue caindo, o que aperta o curto prazo'}.`],
  ['Sobra de café no mundo (estoque ÷ consumo)',`${nf(st(n),1)}% na safra ${uy(n)}/${String(uy(n+1)).slice(2)} (USDA); ${nf(st(n-1),1)}% na anterior; média de 10 anos: ${nf(s10,1)}%. Consenso* para ${CASA.y}/${String(CASA.y+1).slice(2)}: <b>${nf(CASA.stu,1)}%</b>`,0,CASA.stu<st(n)-0.5?1:CASA.stu>st(n)+0.5?-1:0,CASA.stu<st(n)-0.5?`O USDA mostra a sobra mundial subindo em ${uy(n)}/${String(uy(n+1)).slice(2)}, mas isso o mercado já conhece. Com a safra menor de arábica do Brasil que o consenso espera (${nf(CASA.ara,1)} mi sc), a sobra volta a cair para ${nf(CASA.stu,1)}% em ${CASA.y}/${String(CASA.y+1).slice(2)}. Isso pesa para cima no médio prazo.`:'Com o consenso para a próxima safra, a sobra mundial não cai: pesa para baixo no médio prazo.'],
  ['Apostas dos fundos de investimento',`${sg(nL)}${nf(ab(nL),1)} mil contratos apostando na alta em ${ymLab(last(S.cot)[0])}; eram ${sg(n3)}${nf(ab(n3),1)} mil 3 meses antes. A aposta atual é maior que só ${nf(pctl,0)}% do histórico`,nL<n3?-1:1,pctl<25?1:0,`Os fundos ${nL<n3?'estão diminuindo a aposta na alta, o que tira força do preço no curto prazo':'estão aumentando a aposta na alta'}. ${pctl<25?'Como a aposta já é pequena, eles têm espaço para voltar a comprar se a safra 2027 decepcionar.':''}`],
  [`Preço para entrega em ${cod(cv[0][0])} x em ${cod(cv[1][0])}`,`${cod(cv[0][0])}: ${nf(cv[0][2],1)} US¢/lb · ${cod(cv[1][0])}: ${nf(cv[1][2],1)} US¢/lb (diferença de ${sp>=0?'+':''}${nf(sp,1)} US¢/lb)`,sp>0?1:-1,0,sp>0?'O café para entrega mais cedo vale mais que o para entrega depois: o mercado paga para ter café agora, sinal de oferta apertada no curtíssimo prazo.':'O café para entrega mais cedo vale menos: sobra café disponível agora.'],
  (()=>{const R=kcReal(),L=R[R.length-1],pv=R.slice(-121,-1).map(r=>r[1]).sort((x,y)=>x-y),md=pv[pv.length>>1],gm=(L[1]/md-1)*100;
   const W=R.slice(-240),n=W.length,ys=W.map(r=>Math.log(r[1])),mx=(n-1)/2,my=ys.reduce((a,b)=>a+b)/n;let sxy=0,sxx=0;ys.forEach((y,i)=>{sxy+=(i-mx)*(y-my);sxx+=(i-mx)**2});const b=sxy/sxx,tr=(Math.exp(ys[n-1]-(my+b*(n-1-mx)))-1)*100,tg=(Math.exp(b*12)-1)*100;
   return ['<a href="#carobarato">Preço caro ou barato (NY sem inflação)</a>',`${nf(L[1],0)} US¢/lb em dólar de ${ymLab(CPML)} (preço de ${ymLab(L[0])}): ${gm>=0?'+':'−'}${nf(Math.abs(gm),0)}% sobre a mediana dos 10 anos anteriores (${nf(md,0)} US¢/lb) e ${tr>=0?'+':'−'}${nf(Math.abs(tr),0)}% sobre a tendência de 20 anos (que sobe ${nf(tg,1)}% ao ano acima da inflação)`,0,0,gm>20?`O preço está bem acima do normal${tr>10?' mesmo contando que o café subiu acima da inflação nos últimos 20 anos':''}. No teste do painel (2001–2026), preço caro assim acertou a queda em 12 meses em cerca de 68% das vezes: é o sinal de médio prazo que mais acertou sozinho. Não diz quando vira. Por enquanto fica só como referência (sem voto na soma), até o modelo de pesos dos drivers ser aprovado.`:gm<-20?'O preço está bem abaixo do normal: no teste do painel, preço barato assim acertou a alta em 12 meses em cerca de 68% das vezes.':'Preço perto do normal: sem efeito.']})(),
  ['Direção do preço nos últimos meses',`${nf(kL[1],0)} US¢/lb em ${ymLab(kL[0])}; ${nf(k3[1],0)} US¢/lb 3 meses antes; ${nf(k12[1],0)} US¢/lb um ano antes`,kL[1]<k3[1]*0.97?-1:kL[1]>k3[1]*1.03?1:0,0,kL[1]<k3[1]?'O preço vem caindo: o mercado trocou a falta de café de 2024–25 pela safra grande de 2026. Queda costuma continuar até aparecer um fato novo.':'O preço vem subindo.'],
  ['Clima nas regiões de arábica e El Niño',CLIMA?`Viés de clima para a safra 2027/28: ${CLIMA.lab} (soma ${CLIMA.tot>0?'+':CLIMA.tot<0?'−':''}${nf(Math.abs(CLIMA.tot),1)}; Sul de Minas, Cerrado e Matas pesados pela produção). El Niño: índice ${nf(CLIMA.oni,1)} °C`:'—',0,CLIMA?-CLIMA.sig:0,CLIMA&&CLIMA.sig<0?`Pesa contra a safra: ${CLMOT.con.join('; ')}. Safra abaixo do normal pelo clima é alta para NY no médio prazo. Detalhe na aba Clima.`:CLIMA&&CLIMA.sig>0?'Clima a favor da safra: pesa para baixo no médio prazo.':'Clima neutro para a safra.']];
 /* 2. diferencial do Brasil sobre a bolsa */
 const fDF=[
  ['Diferencial hoje x o normal',`${sg(dL[1])}${nf(ab(dL[1]),0)} US$/sc (${nf(dL[2],1)}% sobre NY) em ${ymLab(dL[0])}; média desde 2000: ${nf(dAvg,1)}%; últimos 5 anos: ${nf(d5,1)}%`,0,dL[2]<dAvg-5?1:dL[2]>dAvg+5?-1:0,dL[2]<dAvg-5?'O café brasileiro está bem mais barato que a bolsa do que o normal. Os compradores passam a preferir o Brasil e esse desconto tende a diminuir com o tempo.':dL[2]>dAvg+5?'O café brasileiro está caro em relação à bolsa. Os compradores procuram outras origens e o diferencial tende a voltar para o normal.':'O diferencial está perto do normal.'],
  ['Direção do diferencial nos últimos 3 meses',`${dch>=0?'+':'−'}${nf(ab(dch),1)} ponto percentual (de ${nf(d3[2],1)}% para ${nf(dL[2],1)}% sobre NY)`,dch>3?1:dch<-3?-1:0,0,dch>3?'O café brasileiro vem ganhando valor em relação à bolsa.':dch<-3?'O café brasileiro vem perdendo valor em relação à bolsa: muita oferta do Brasil chegando.':'Sem mudança relevante.'],
  ['Clima no Sul de Minas e florada para 2027',`Chuva em Três Pontas desde 1º/set: ${nf(Lc[1])} mm (média ${nf(Lc[2])} mm, ${Lc[1]>=Lc[2]?'+':''}${nf((Lc[1]/Lc[2]-1)*100,0)}%). ${CLIMA&&CLIMA.ROWS[0].v.flor!=null?`Na florada (set–out): ${CLIMA.ROWS[0].v.flor>=100?'+':'−'}${nf(Math.abs(CLIMA.ROWS[0].v.flor-100),0)}% no Sul de Minas.`:''}`,0,1,'Menos arábica do Sul de Minas em 2027 deixa o café brasileiro mais disputado, o que firma o diferencial. Se o El Niño trouxer veranico em jan–fev, o efeito aumenta. Risco contrário: a florada em ondas deixa a maturação desigual, e café de bebida pior vale menos.'],
  ['Preço do conilon (substituto do arábica na mistura)',`Arábica vale ${nf(rL,2)} vezes o conilon no Brasil (Cepea); mais caro que em ${nf(rP,0)}% dos meses desde 2001`,rP>75?-1:rP<25?1:0,rP>75?-1:rP<25?1:0,rP>75?'Com o arábica muito caro em relação ao conilon, as torrefadoras colocam mais conilon na mistura. Isso tira demanda do arábica brasileiro e pesa no diferencial.':rP<25?'Arábica barato em relação ao conilon: as torrefadoras voltam a usar mais arábica.':'Relação perto do normal.'],
  ['Três Pontas x Cepea (diferencial regional)',(()=>{const K=COCK.filter(d=>COC[d]['COC 01']&&CEPD[d]&&CEPD[d][0]),D=K.map(d=>(COC[d]['COC 01']/CEPD[d][0]-1)*100);if(!K.length)return 'Sem dado da Cocatrel no mesmo dia do Cepea.';const d=last(K),z=last(D),q=D.slice(-250),m=q.reduce((a,b)=>a+b,0)/q.length,f=v=>(v>=0?'+':'−')+nf(Math.abs(v),1)+'%';return `Cocatrel COC 01 a ${nf(COC[d]['COC 01'])} R$/sc em ${d.split('-').reverse().join('/')}: ${f(z)} sobre o Cepea do dia (${nf(CEPD[d][0])} R$/sc). Média dos últimos ${q.length} dias com preço: ${f(m)}.`})(),0,0,'Mostra quanto o café da região vale acima ou abaixo do indicador. Por enquanto é só informação: ainda não soma no viés, porque a regra não foi testada.']];
 const ny=[fNY.reduce((s,r)=>s+r[2],0),fNY.reduce((s,r)=>s+r[3],0)],df=[fDF.reduce((s,r)=>s+r[2],0),fDF.reduce((s,r)=>s+r[3],0)];
 const tot=k=>{const v=lab(ny[k])[2]+lab(df[k])[2];return v>=1?['ALTA','up']:v<=-1?['BAIXA','dn']:['LATERAL','fl']};
 window.VIES={curto:tot(0),medio:tot(1)};
 const H=['Curto prazo · até '+PRAZO.c,`Médio prazo · até a colheita de ${PRAZO.m} (jun–jul)`];
 $('#biasny').innerHTML=card(H[0],ny[0],fNY,2)+card(H[1],ny[1],fNY,3);tbl('#drvny',fNY);
 $('#biasdf').innerHTML=card(H[0],df[0],fDF,2)+card(H[1],df[1],fDF,3);tbl('#drvdf',fDF);
 /* 3. viés do preço do adubo */
 const I=S.insumos,f20=S.f20.filter(r=>r[0]>='201101');
 const ch3=(k,b=63)=>{const v=I[k].filter(x=>x!=null);return [last(v),(last(v)/v[Math.max(0,v.length-1-b)]-1)*100]};
 const [uL,uc]=ch3('UFB=F'),[gL,gc]=ch3('TTF=F');
 const yrs={};f20.forEach(r=>{(yrs[r[0].slice(0,4)]=yrs[r[0].slice(0,4)]||[]).push(r)});
 const sea=Array(12).fill(0).map(()=>[]);Object.values(yrs).filter(a=>a.length===12).forEach(a=>{const m=avg(a.map(r=>r[3]));a.forEach(r=>sea[+r[0].slice(4)-1].push(r[3]/m*100))});
 const SE=sea.map(a=>avg(a)),mo=new Date().getMonth(),nx=k=>avg([1,2,3].map(j=>SE[(mo+j)%12]))-SE[mo],nxm=avg([1,2,3,4,5,6,7].map(j=>SE[(mo+j)%12]))-SE[mo];
 const sd=nx(),uP=pct(f20.map(r=>r[3]),uL),kz=f20.slice(-4),kc3=(last(kz)[4]/kz[0][4]-1)*100;
 const MN=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const fIN=[
  ['Ureia no porto do Brasil: direção nos últimos 3 meses',`${nf(uL,0)} US$/t; ${uc>=0?'+':'−'}${nf(ab(uc),0)}% em 3 meses (bolsa CME, ureia CFR Brasil)`,uc>5?1:uc<-5?-1:0,0,uc>5?'O preço vem subindo e ainda não mostrou sinal de virada.':uc<-5?'O preço vem caindo.':'Preço andando de lado.'],
  ['Gás natural: principal custo da ureia',`${nf(gL,1)} €/MWh na Europa (TTF); ${gc>=0?'+':'−'}${nf(ab(gc),0)}% em 3 meses`,gc>10?1:gc<-10?-1:0,gc>10?1:gc<-10?-1:0,'A ureia é feita de gás natural. Gás mais caro encarece a produção e fecha fábricas na Europa, o que sustenta o preço; gás mais barato faz o contrário.'],
  ['Época do ano',`Nos próximos 3 meses a ureia costuma ficar ${nf(ab(sd),1)}% ${sd>=0?'acima':'abaixo'} do preço de ${MN[mo]}; até julho, ${nf(ab(nxm),1)}% ${nxm>=0?'acima':'abaixo'} (média 2011–2025, Banco Mundial)`,sd>3?1:sd<-3?-1:0,nxm>3?1:nxm<-3?-1:0,'O Brasil importa a maior parte do adubo entre julho e outubro, para a soja e o café. A procura nessa época costuma firmar o preço; no começo do ano a procura é menor.'],
  ['Preço da ureia x histórico',`${nf(uL,0)} US$/t: mais caro que em ${nf(uP,0)}% dos meses desde 2011 (Banco Mundial)`,0,uP>75?-1:uP<25?1:0,uP>75?'Preço alto atrai mais oferta (fábricas voltam a produzir, China exporta mais) e tende a cair com o tempo.':uP<25?'Preço baixo desestimula a produção e tende a subir com o tempo.':'Preço perto do normal.'],
  ['Potássio (cloreto de potássio)',`${nf(last(kz)[4],0)} US$/t em ${ymLab(last(kz)[0])}; ${kc3>=0?'+':'−'}${nf(ab(kc3),0)}% em 3 meses (Banco Mundial)`,kc3>5?1:kc3<-5?-1:0,0,'O café usa muito potássio (o 20-00-20 tem 20% de K₂O). O preço vem de poucas minas (Canadá, Rússia, Belarus), então muda devagar e segue contratos anuais.']];
 const ins=[fIN.reduce((s,r)=>s+r[2],0),fIN.reduce((s,r)=>s+r[3],0)];
 $('#biasins').innerHTML=card(H[0],ins[0],fIN,2)+card(H[1],ins[1],fIN,3);tbl('#drvins',fIN);
 /* 4. trava com insumo */
 const C=S.cep,cM=Object.fromEntries(C.map(r=>[r[0],r])),fz=last(f20),h20=f20.map(r=>r[2]),p20=pct(h20,fz[2]),m20=avg(h20);
 const cafe=tot(0),insL=lab(ins[0]);
 const s1=p20<=35?1:p20>=65?-1:0,s2=cafe[0]==='BAIXA'?1:cafe[0]==='ALTA'?-1:0,s3=insL[2],sc=s1+s2+s3;
 const vd=sc>=2?['ok','Favorável: travar agora']:sc===1?['ok','Favorável: travar uma parte']:sc===0?['nt','Neutro: comprar só o necessário']:['wt','Melhor esperar'];
 const rows=[['Relação de troca histórica',`${nf(fz[2],1)} sacas por tonelada de 20-00-20 (${ymLab(fz[0])}); média desde 2011: ${nf(m20,1)}; mais barato que em ${nf(100-p20,0)}% dos meses`,s1,s1>0?'O adubo está barato em café: a mesma saca compra mais adubo que o normal.':s1<0?'O adubo está caro em café.':'Troca perto do normal.'],
  ['Viés do preço do café (curto prazo)',`Arábica do Brasil em dólar: viés de ${cafe[0]}`,s2,s2>0?'Se o café tende a cair, travar agora garante a troca com o café ainda valendo mais.':s2<0?'Se o café tende a subir, esperar pode render mais adubo por saca.':'Sem direção clara para o café.'],
  ['Viés do preço do adubo (curto prazo)',`Viés de ${insL[0]}`,s3,s3>0?'Se o adubo tende a subir, comprar antes evita pagar mais.':s3<0?'Se o adubo tende a cair, esperar pode sair mais barato.':'Sem direção clara para o adubo.']];
 const tg=v=>v>0?'<span class="sg up">▲ travar</span>':v<0?'<span class="sg dn">▼ esperar</span>':'<span class="sg fl">■ neutro</span>';
 $('#trv').innerHTML=`<div class="biasrow"><div class="bias"><div class="h">Trava com insumo</div><div class="v ${vd[0]==='ok'?'up':vd[0]==='wt'?'dn':'fl'}">${vd[1]}</div><div>Soma dos três pontos: ${sc>0?'+':''}${sc}.</div></div></div><div class="scroll"><table><tr><th>Ponto</th><th>Hoje</th><th>Aponta para</th><th>Por quê</th></tr>${rows.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${tg(r[2])}</td><td>${r[3]}</td></tr>`).join('')}</table></div>`;
 /* 5. cartões do topo */
 const sc1=(k,h)=>{const [l,c]=tot(k),F=fNY.concat(fDF),nm=r=>String(r[0]).replace(/<[^>]+>/g,''),up=F.filter(r=>r[k+2]>0).map(nm),dn=F.filter(r=>r[k+2]<0).map(nm),ls=a=>a.length?a.slice(0,3).join('; ')+(a.length>3?` e mais ${a.length-3}`:''):'nenhum';return `<a class="bias sumc" href="#vies"><div class="h">${h}</div><div class="v ${c}">${c==='up'?'▲':c==='dn'?'▼':'■'} Viés ${l==='LATERAL'?l:'de '+l}</div><div><b>Arábica do Brasil em dólar</b> — Bolsa de NY: <b>${lab(ny[k])[0].toLowerCase()}</b> · Diferencial do Brasil: <b>${lab(df[k])[0].toLowerCase()}</b></div><div style="margin-top:6px;font-size:14px"><b style="color:#17703f">Puxa para cima:</b> ${ls(up)}.<br><b style="color:#b0281a">Puxa para baixo:</b> ${ls(dn)}.</div><span class="go">Ver ponto a ponto →</span></a>`};
 $('#sumc').innerHTML=sc1(0,'Curto prazo · até '+PRAZO.c)+sc1(1,'Médio prazo · até a colheita de '+PRAZO.m)+`<a class="bias sumc" href="#trava"><div class="h">Trava com insumo</div><div class="v ${vd[0]==='ok'?'up':vd[0]==='wt'?'dn':'fl'}">${vd[1]}</div><div>Adubo 20-00-20 a ${nf(fz[2],1)} sc/t (média ${nf(m20,1)}). Café: viés de ${cafe[0].toLowerCase()}. Adubo: viés de ${insL[0].toLowerCase()}.</div><span class="go">Ver por quê →</span></a>`;
 window.__trava={vd,p20,m20,fz};
})();
/* produtor de Três Pontas + notícias */
(()=>{const C=S.cep,cz=C.length-1,cc=C[cz],c12=C[cz-12],ch=(cc[1]/c12[1]-1)*100;
 const T=S.clima['Três Pontas'],Lc=last(T.cum),fs=T.fc.reduce((a,b)=>a+b[1],0),fn=T.fn.reduce((a,b)=>a+b,0);
 const I=S.insumos;let us=null;if(I){const u=I['UFB=F'].filter(v=>v!=null),b=I['BRL=X'].filter(v=>v!=null);us=last(u)*last(b)/cc[1]}
 const F=S.f20.filter(r=>r[0]>='201101'),cepM=Object.fromEntries(C.map(r=>[r[0],r]));
 const pr=(arr,v)=>arr.filter(x=>x<v).length/arr.length*100,avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
 const f20=last(F),h20=F.map(r=>r[2]),p20=pr(h20,f20[2]),m20=avg(h20);
 /* ureia: preço de hoje e histórico da mesma série (porto do Brasil), com a Cocatrel do dia (antes dela, a variação do Cepea) */
 const uT=(()=>{const o=[];if(!I)return o;let f=null;I.d.forEach((d,i)=>{if(I['BRL=X'][i]!=null)f=I['BRL=X'][i];const k='20'+d.slice(0,2)+'-'+d.slice(2,4)+'-'+d.slice(4),u=I['UFB=F'][i],c=refOn(k);if(u!=null&&f&&c)o.push([k,u*f/c])});return o})();
 us=uT.length?last(uT)[1]:null;const hu=uT.map(r=>r[1]),pu=us?pr(hu,us):null,mu=avg(hu);
 const UC=COCK.length>0,VR=UC?COCK.filter(d=>COC[d]['COC 01']).map(d=>[d,COC[d]['COC 01']]):regSer('Varginha'),TPR=regSer('Três Pontas'),vL=VR.length?last(VR):null,vP=VR.length>1?VR[VR.length-2]:null,VN=UC?'Cocatrel COC 01 (Três Pontas)':'Varginha';
 const nyR=vL?nyRS(vL[0]):null,dif=vL&&nyR?vL[1]-nyR:null;
 const k=[vL?['regiao',brl(vL[1])+'/sc',`arábica ${UC?'COC 01 na Cocatrel':'tipo 6 duro em Varginha'} em ${dLab(vL[0])}${UC?'':' (Minasul)'}${vP?`; ${vL[1]>=vP[1]?'+':'−'}${nf(Math.abs(vL[1]-vP[1]))} R$/sc sobre ${dLab(vP[0])}`:''}. Cepea (São Paulo): ${brl(cc[1])}/sc na média de ${ymLab(cc[0])}.`]:['precos',brl(cc[1])+'/sc',`arábica tipo 6 bebida dura (Cepea), média de ${ymLab(cc[0])}`],
  ...(dif!=null?(()=>{const vp=dif/nyR*100,H=VR.map(r=>{const n=nyRS(r[0]);return n?(r[1]/n-1)*100:null}).filter(x=>x!=null),avH=H.reduce((a,b)=>a+b,0)/H.length,ini=VR[0][0];
   const vs=vp<avH-5?'O café daqui está mais barato que o normal em relação à bolsa.':vp>avH+5?'O café daqui está mais caro que o normal em relação à bolsa.':'O desconto está perto do normal.';
   return [['regiao',`${dif>=0?'+':'−'}${nf(Math.abs(dif))} R$/sc`,`diferencial da ${VN} sobre a bolsa de NY em ${dLab(vL[0])} (${vp>=0?'+':'−'}${nf(Math.abs(vp),1)}%). O normal dela desde ${MES[+ini.slice(5,7)-1]}/${ini.slice(0,4)} é ${nf(avH,1)}%. ${vs}`]]})():[]),
  ['troca',nf(f20[2],1)+' sc/t',`sacas de café para 1 t de adubo 20-00-20 (${ymLab(f20[0])}). ${p20<=35?'Troca boa.':p20>=65?'Troca ruim.':'Troca normal.'} Média desde 2011: ${nf(m20,1)} sc/t.`],
  ['insumos',us?nf(us,2)+' sc/t':'—',us?`sacas de café para 1 t de ureia no porto hoje (sem frete e impostos). ${pu<=35?'Barata':pu>=65?'Cara':'Normal'}: média desde ${uT[0][0].slice(0,4)} de ${nf(mu,2)} sc/t (série curta).`:'ureia sem cotação hoje'],
  ['clima',nf(Lc[1])+' mm',`chuva em Três Pontas desde 1º/set (${Lc[1]>=Lc[2]?'+':''}${nf((Lc[1]/Lc[2]-1)*100,0)}% vs a média de ${nf(Lc[2])} mm); ${nf(fs)} mm previstos em 16 dias (normal: ${nf(fn)} mm)`],
  ['comerc',nf(last(S.com.pts)[1])+'%',`da safra ${S.com.atual} já vendida até ${last(S.com.pts)[0]} (Safras); média de 5 anos: ${last(S.com.pts)[3]}%. Venda atrasada = mais café a ofertar adiante`]];
 $('#tpk').innerHTML=k.map(x=>`<a class="kpi" href="#${x[0]}"><b>${x[1]}</b><span>${x[2]}</span><span class="go">Ver no gráfico →</span></a>`).join('');
 $('#tpn').innerHTML=`Preço da região: Cocatrel COC 01 (cotação do dia da cooperativa). Cepea: indicador de São Paulo, média do mês. <a href="#cocatrel">Ver todas as classes da Cocatrel</a>.`;
 const N=S.news;if(N){const lim=new Date(Date.now()-15*864e5).toISOString().slice(0,10),it=[...N.items].filter(r=>r[0]>=lim).sort((a,b)=>b[0].localeCompare(a[0]));const dd=d=>d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4);
  $('#news').innerHTML=it.map(r=>`<div class="nw"><div class="m">${dd(r[0])} · ${esc(r[1])}</div><a href="${r[3]}" target="_blank" rel="noopener">${esc(r[2])}</a>${r[4]?`<div>${esc(r[4])}</div>`:''}</div>`).join('');
  if(!it.length)$('#news').innerHTML='<p class="note">Nenhuma notícia da região nos últimos 15 dias.</p>';
  $('#newsn').textContent=`Só os últimos 15 dias. Lista atualizada em ${dd(N.upd)}. As manchetes entram sozinhas todo dia útil (Google Notícias, buscas por Sul de Minas, Três Pontas, Cocatrel, Cooxupé, Minasul e Varginha, só assuntos de mercado, clima e safra). As que têm resumo foram lidas e resumidas por nós; a matéria completa está no link.`;}
})();
/* esconde os textos "O que é" atrás de um botão */
document.querySelectorAll('p.lede,p.note').forEach(p=>{const b=p.firstElementChild;if(!b||b.tagName!=='B'||!/^O que é/.test(b.textContent))return;const d=document.createElement('details');d.className='wq';d.innerHTML='<summary>O que são os dados</summary>';p.parentNode.insertBefore(d,p);d.appendChild(p);b.remove();p.innerHTML=p.innerHTML.replace(/^\s+/,'');p.style.marginTop='0';let h=d.previousElementSibling;while(h&&!/^H[23]$/.test(h.tagName))h=h.previousElementSibling;if(h&&!h.querySelector('.wqb')){const bt=document.createElement('button');bt.type='button';bt.className='wqb';bt.textContent='O que são os dados';bt.setAttribute('aria-expanded','false');bt.onclick=()=>{d.open=!d.open;bt.setAttribute('aria-expanded',d.open)};h.appendChild(bt);d.classList.add('nosum')}});
/* muitos botões viram lista */
(()=>{const sync=ctl=>{const bs=[...ctl.querySelectorAll('button.seg')];let sel=ctl.querySelector('select.segsel');
  if(bs.length<4){if(sel)sel.remove();bs.forEach(b=>b.style.display='');return}
  if(!sel){sel=document.createElement('select');sel.className='segsel';sel.setAttribute('aria-label',ctl.getAttribute('aria-label')||'Opção');sel.onchange=()=>{const b=[...ctl.querySelectorAll('button.seg')][+sel.value];b&&b.click()};ctl.appendChild(sel)}
  const txt=bs.map(b=>b.textContent).join('|');if(sel.dataset.t!==txt){sel.innerHTML=bs.map((b,i)=>`<option value="${i}">${esc(b.textContent)}</option>`).join('');sel.dataset.t=txt}
  bs.forEach(b=>b.style.display='none');const k=bs.findIndex(b=>b.getAttribute('aria-pressed')==='true');if(k>=0&&+sel.value!==k)sel.value=String(k)};
 document.querySelectorAll('.ctl:not([data-multi])').forEach(ctl=>{sync(ctl);new MutationObserver(()=>sync(ctl)).observe(ctl,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})});})();
(()=>{const tn=document.querySelector('.topnav');if(tn){const setH=()=>document.documentElement.style.setProperty('--navh',tn.offsetHeight+'px');setH();new ResizeObserver(setH).observe(tn)}})();
(()=>{const tabs=[...document.querySelectorAll('.tab')],grps=[...document.querySelectorAll('.grp')];
 const show=g=>{grps.forEach(x=>x.hidden=x.dataset.grp!==g);tabs.forEach(t=>t.setAttribute('aria-selected',t.dataset.g===g));window.dispatchEvent(new Event('resize'))};
 tabs.forEach(t=>t.addEventListener('click',()=>{show(t.dataset.g);history.replaceState(null,'','#g-'+t.dataset.g);$('#g-'+t.dataset.g).scrollIntoView({block:'start'})}));
 const go=id=>{const el=document.getElementById(id);if(!el)return false;const g=el.closest('.grp');if(g&&g.hidden)show(g.dataset.grp);requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));return true};
 document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute('href').slice(1);if(id.startsWith('g-')){e.preventDefault();show(id.slice(2));return}if(document.getElementById(id)?.closest('.grp')){e.preventDefault();go(id)}});
 const h=location.hash.slice(1);if(h.startsWith('g-'))show(h.slice(2));else if(h)go(h);})();
/* O que fala o produtor */
(()=>{const el=$('#falat');if(!el)return;const it=(S.fala&&S.fala.items)||[];
 if(!it.length){el.innerHTML='<p class="note">Ainda não há relatos registrados. Os primeiros vêm das conversas com produtores de Três Pontas e região. Cada relato entra com data, cidade, o que o produtor viu, o dado de mercado que comparamos e se o campo confirma ou contraria o dado.</p>';return;}
 const V={confirma:['var(--s1)','Confirma os dados'],contraria:['var(--cherry)','Contraria os dados'],neutro:['var(--mute)','Ainda não dá para dizer']};
 el.innerHTML='<div class="scroll"><table><tr><th>Data</th><th>Cidade</th><th>O que o produtor viu</th><th>O que os dados mostram</th><th>Bate?</th><th>O que mudaria no viés da casa</th></tr>'+it.slice().sort((a,b)=>(b.data||'').localeCompare(a.data||'')).map(r=>{const v=V[r.veredito]||V.neutro;return `<tr><td>${esc(r.data||'')}</td><td>${esc(r.cidade||'')}</td><td><b>${esc(r.tema||'')}</b>: ${esc(r.relato||'')}</td><td>${esc(r.dado||'')}</td><td><span style="color:${v[0]};font-weight:600">${v[1]}</span></td><td>${esc(r.impacto||'')}</td></tr>`}).join('')+'</table></div>';})();
/* ===== Casas x consenso ===== */
(()=>{const CS=S.casas;if(!CS||!$('#cs1'))return;const dl=d=>d.split('-').reverse().join('/');
 const tgt=f=>{const t=f[2];if(/^\d{4}-\d{2}-\d{2}$/.test(t))return [f[0],t];const y=(t.match(/20\d\d/)||[])[0];if(!y)return null;return [/média/.test(t)?(y+'-01-01'>f[0]?y+'-01-01':f[0]):f[0],y+'-12-31']};
 const FP=[...CS.polls.map(p=>({pub:p[0],who:p[1],ini:p[0],fim:p[2],v:[p[3],p[3]],rng:p[4],tx:'fim do ano',link:p[5]})),...CS.faixas.filter(f=>f[3]).map(f=>{const t=tgt(f);return t?{pub:f[0],who:f[1],ini:t[0],fim:t[1],v:f[3],rng:null,tx:f[2],nota:f[4],link:f[5]}:null}).filter(Boolean)];
 const lastK=KCDK[KCDK.length-1],fut=[];{const end=FP.reduce((m,f)=>f.fim>m?f.fim:m,lastK),d=new Date(lastK+'T12:00:00');while(true){d.setDate(d.getDate()+1);const k=d.toISOString().slice(0,10);if(k>end)break;if(d.getDay()%6)fut.push(k)}}
 const ds=[...KCDK.filter(d=>d>='2023-01-01'),...fut],ny=ds.map(d=>KCD[d]!=null?KCD[d]/100:null),P=CS.polls;
 const cols=['#8e5bd0','var(--cherry)',C3,C2,'#b07a2a','#d07ab0','#4a8f8f','#7a5c2e','#2f6db5','#c2453a','#5a8f3a','#999'];
 const ser=[{v:ny,c:C1,w:2}],BND=[];FP.forEach((f,k)=>{const c=cols[k%cols.length];ser.push({v:ds.map(d=>d>=f.ini&&d<=f.fim?f.v[0]:null),c,dash:1,w:2.2});if(f.v[1]!==f.v[0])ser.push({v:ds.map(d=>d>=f.ini&&d<=f.fim?f.v[1]:null),c,dash:1,w:2.2});const r=f.v[1]!==f.v[0]?f.v:f.rng;if(r)BND.push({lo:ds.map(d=>d>=f.ini&&d<=f.fim?Math.min(r[0],r[1]):null),hi:ds.map(d=>d>=f.ini&&d<=f.fim?Math.max(r[0],r[1]):null),c,op:f.v[1]!==f.v[0]?0.18:0.09})});
 const mm=d=>MESC[+d.slice(5,7)-1]+'/'+d.slice(2,4),fv=f=>f.v[0]===f.v[1]?nf(f.v[0],2):nf(f.v[0],2)+' a '+nf(f.v[1],2);
 leg('#lgcs',[[C1,'NY, 1º vencimento (US$/lb)'],...FP.map((f,k)=>[cols[k%cols.length],`${f.who.replace('Pesquisa Reuters','Consenso Reuters')} de ${mm(f.pub)}: ${fv(f)} (${f.tx==='fim do ano'?'fim de '+f.fim.slice(0,4):f.tx})`,1])]);
 watch('#cs1',()=>chart($('#cs1 svg'),{xs:ds,series:ser,bands:BND,unit:'US$ por libra-peso',nomean:1,yfmt:v=>nf(v,2),xlab:d=>d,tipf:i=>{const d=ds[i],a=FP.filter(f=>d>=f.ini&&d<=f.fim);return `<b>${dl(d)}</b>`+(ny[i]!=null?`<br>NY: ${nf(ny[i],2)} US$/lb`:'<br>(futuro)')+a.map(f=>`<br><b>${f.who}</b>, previsão feita em ${dl(f.pub)}: <b>${fv(f)} US$/lb</b> para ${f.tx==='fim do ano'?dl(f.fim):f.tx}${f.rng?` (faixa ${nf(f.rng[0],2)} a ${nf(f.rng[1],2)})`:''}`).join('')}}));
 const real=p=>{const k=KCDK.filter(d=>d<=p[2]).pop();return k&&k.slice(0,4)===p[2].slice(0,4)&&KCDK[KCDK.length-1]>=p[2]?KCD[k]/100:null};
 const nowNY=KCD[KCDK[KCDK.length-1]]/100,lastD=KCDK[KCDK.length-1];
 let tA=0,tC=0,tO=0;const rows=P.map(p=>{const r=real(p),px=(KCDK.filter(d=>d<=p[0]).pop()),p0=px?KCD[px]/100:null,dirP=p0?Math.sign(p[3]-p0):0,ref=r??nowNY,dirR=p0?Math.sign(ref-p0):0;
  if(r!=null&&dirP){tC++;if(dirP===dirR)tA++}else if(r==null)tO++;
  const ok=dirP===dirR?`<span class="sg up">${r!=null?'acertou a direção':'na direção certa até agora'}</span>`:`<span class="sg dn">${r!=null?'errou a direção':'na direção errada até agora'}</span>`;
  return `<tr><td>${dl(p[0])}</td><td><a href="${p[5]}">${p[1]}</a></td><td class="n">${p0?nf(p0,2):'—'}</td><td class="n"><b>${nf(p[3],2)}</b>${p[4]?` (${nf(p[4][0],2)} a ${nf(p[4][1],2)})`:''}</td><td class="n">${r!=null?nf(r,2):nf(nowNY,2)+' em '+dl(lastD)+' (ano em curso)'}</td><td>${ok}${r!=null?`, ${Math.abs(r-p[3])/p[3]>0.1?'errou o nível em '+nf(Math.abs(r/p[3]-1)*100,0)+'%':'nível perto'}`:''}</td></tr>`}).join('');
 const F=CS.faixas.map(f=>`<tr><td>${dl(f[0])}</td><td><a href="${f[5]}">${f[1]}</a></td><td class="n">—</td><td class="n"><b>${f[3]?nf(f[3][0],2)+' a '+nf(f[3][1],2):'—'}</b> (${f[2]})</td><td colspan="2">${f[4]}</td></tr>`).join('');
 if($('#csac'))$('#csac').textContent=`Desde ${P[0][0].slice(0,4)}, nos anos já fechados, o consenso acertou a direção em ${tA} de ${tC} pesquisas${tO?` (${tO} ainda em aberto)`:''}`;
 $('#cst').innerHTML=`<thead><tr><th>Data</th><th>Quem</th><th class="n">NY no dia, US$/lb</th><th class="n">Aposta para o prazo, US$/lb</th><th class="n">O que aconteceu, US$/lb</th><th>Resultado</th></tr></thead><tbody>${rows}${F}</tbody>`;
 /* ===== Safra do Brasil: casas, consenso e viés da casa ===== */
 const dlx=d=>(CS.notas&&Object.keys(CS.notas).some(k=>k.endsWith(d))&&CS.safra.some(r=>r[0]===d&&CS.notas[r[1]+' '+d])?'~':'')+dl(d);
 const HC={'StoneX':C1,'Conab':C2,'Rabobank':C3,'Consenso Reuters':'var(--cherry)','Sucden':'#8e5bd0','USDA':CM,'USDA (adido)':'#7a7a7a','Marex':'#c98a2b','Sucafina':'#4f8f8b','Hedgepoint':'#b0567a'};
 const D12=(()=>{const d=new Date(KCDK[KCDK.length-1]);d.setFullYear(d.getFullYear()-1);return d.toISOString().slice(0,10)})();
 const prevOf=r=>{const a=CS.safra.filter(x=>x[1]===r[1]&&x[2]===r[2]&&x[0]<r[0]);return a.length?a[a.length-1]:null};
 const latest=sf=>{const m={};CS.safra.filter(r=>r[2]===sf).forEach(r=>{m[r[1]]=r});return Object.values(m)};
 const L6=latest('2026/27'),L7=latest('2027/28'),cons6=L6.find(r=>r[1]==='Consenso Reuters'),casas6=L6.filter(r=>!['Consenso Reuters','Conab'].includes(r[1])&&!r[1].startsWith('USDA')),med=a=>{const b=a.slice().sort((x,y)=>x-y),k=b.length;return k%2?b[(k-1)/2]:(b[k/2-1]+b[k/2])/2};
 const c7=L7.filter(r=>r[1]!=='Conab'&&!r[1].startsWith('USDA')),c7a=c7.filter(r=>r[4]),cons7=c7a.length?med(c7a.map(r=>r[4])):null,cons7t=c7.length?med(c7.map(r=>r[3])):null;
 const ref6=latest('2026/27').find(r=>r[1]===(c7a.length===1?c7a[0][1]:'StoneX')),var7=cons7&&ref6&&ref6[4]?(cons7/ref6[4]-1)*100:null;
 /* todas as estimativas (casas + Conab/USDA/StoneX), unificadas */
 const RVN={C:'Conab',U:'USDA',S:'StoneX'},EST=[];
 const sy2=c=>c+'/'+String(c+1).slice(2),nm=w=>w.startsWith('USDA')?'USDA':w;
 const addE=(d,who,sf,tot,ara,link,nota)=>{const t0=new Date(d+'T12:00:00');const m=EST.find(e=>e.who===who&&e.sf===sf&&Math.abs(new Date(e.d+'T12:00:00')-t0)<=7*864e5);if(m){if(m.tot==null&&tot!=null)m.tot=tot;if(m.ara==null&&ara!=null)m.ara=ara;if(!m.link&&link)m.link=link;return}EST.push({d,who,sf,tot,ara,link,nota})};
 (S.revs||[]).forEach(r=>addE(r.d,RVN[r.h],sy2(r.c),null,r.v,null));
 CS.safra.forEach(r=>addE(r[0],nm(r[1]),r[2],r[3],r[4],r[5],r[1]==='USDA (adido)'?'adido do USDA em Brasília':null));
 EST.sort((a,b)=>a.d<b.d?-1:1);
 const HCe={...HC,'USDA':CM};const SFS=[...new Set(EST.map(e=>e.sf))].sort();let sfs=SFS.indexOf('2026/27'),sfm=0;
 if($('#sfsel'))$('#sfsel').innerHTML=SFS.map((x,i)=>`<button class="seg" data-sfs="${i}" aria-pressed="${i===sfs}">${x}</button>`).join('');
 function drawSF(){const sf=SFS[sfs],key=sfm?'tot':'ara',R=EST.filter(e=>e.sf===sf&&e[key]!=null),HS=[...new Set(R.map(e=>e.who))];
  leg('#lgsf',HS.map(h=>[HCe[h]||CM,h]));
  if(R.length<1){$('#cs2').style.display='none';return}$('#cs2').style.display='';
  const t0=new Date(R[0].d+'T12:00:00');t0.setDate(t0.getDate()-10);const lastD=R[R.length-1].d,end=new Date((lastD>KCDK[KCDK.length-1]?lastD:KCDK[KCDK.length-1])+'T12:00:00');end.setDate(end.getDate()+10);
  const xs=[];for(const d=new Date(t0);d<=end;d.setDate(d.getDate()+1))xs.push(d.toISOString().slice(0,10));const pos={};xs.forEach((d,i)=>pos[d]=i);
  const series=HS.map(h=>({v:xs.map(d=>{const e=R.find(e=>e.who===h&&e.d===d);return e?e[key]:null}),c:HCe[h]||CM,dots:5,dash:2,connect:1,w:1.8}));
  chart($('#cs2 svg'),{xs,series,unit:`milhões de sacas de ${sfm?'café (arábica + conilon)':'arábica'}, safra ${sf}`,nomean:1,yfmt:v=>nf(v),xlab:d=>d,tipf:i=>{const near=R.filter(e=>Math.abs(pos[e.d]-i)<=6);return near.length?near.map(e=>`<b>${e.who}</b>, ${dl(e.d)}${e.nota?' ('+e.nota+')':''}<br>Safra ${e.sf}: ${e.ara!=null?nf(e.ara,1)+' mi sc de arábica':''}${e.ara!=null&&e.tot!=null?' · ':''}${e.tot!=null?nf(e.tot,1)+' mi sc no total':''}`).join('<br>'):`<b>${dl(xs[i])}</b>`}});
  const prevE=e=>{const a=EST.filter(x=>x.who===e.who&&x.sf===e.sf&&x.d<e.d&&x[key]!=null);return a.length?a[a.length-1]:null};
  const rows=EST.filter(e=>e.d>=D12&&e[key]!=null).slice().reverse();
  $('#sft').innerHTML=`<thead><tr><th>Data</th><th>Quem</th><th>Safra</th><th class="n">${sfm?'Total':'Arábica'}, mi sc</th><th class="n">Revisão sobre a anterior da mesma fonte</th></tr></thead><tbody>`+rows.map(e=>{const p=prevE(e);return `<tr><td>${dl(e.d)}</td><td>${e.link?`<a href="${e.link}">${e.who}</a>`:e.who}</td><td>${e.sf}</td><td class="n">${nf(e[key],1)}</td><td class="n">${p?`<span class="sg ${e[key]>=p[key]?'up':'dn'}">${e[key]>=p[key]?'+':'−'}${nf(Math.abs(e[key]-p[key]),1)} (${e[key]>=p[key]?'+':'−'}${nf(Math.abs(e[key]/p[key]-1)*100,1)}%)</span> sobre ${nf(p[key],1)} de ${dl(p.d)}`:'primeira estimativa'}</td></tr>`}).join('')+'</tbody>'}
 if($('#cs2')){watch('#cs2',drawSF);group('sfs',v=>{sfs=+v;drawSF()});group('sfm',v=>{sfm=+v;drawSF()});
 /* resumo */
 const up6=casas6.filter(r=>{const p=prevOf(r);return p&&p[0]>=D12&&r[3]>p[3]}).length,dn6=casas6.filter(r=>{const p=prevOf(r);return p&&p[0]>=D12&&r[3]<p[3]}).length;
 $('#sfres').innerHTML=`<p><b>Safra 2026/27 (colhida em 2026):</b> o consenso da Reuters (${dl(cons6[0])}) é de <b>${nf(cons6[3],0)} milhões de sacas</b>; a mediana das casas privadas é de ${nf(med(casas6.map(r=>r[3])),1)} mi sc (${casas6.map(r=>r[1]+' '+nf(r[3],1)).join(', ')}). A Conab (${nf(L6.find(r=>r[1]==='Conab')[3],1)} mi sc) e o USDA (${nf(U.Brazil.prod[2026-U.y0],1)} mi sc no número oficial mais recente) ${U.Brazil.prod[2026-U.y0]<cons6[3]&&L6.find(r=>r[1]==='Conab')[3]<cons6[3]?'ficam abaixo do consenso':'estão dos dois lados do consenso ou acima dele'}. ${(()=>{const v=casas6.map(r=>[r[1],prevOf(r),r]).filter(x=>x[1]&&x[2][0]>=D12).map(x=>[x[0],x[2][3]-x[1][3],x[1][3],x[2][3],x[2][0]]);return v.length?'Revisões das casas privadas nos últimos 12 meses: '+v.map(x=>`${x[0]} ${x[1]>0?'para cima':x[1]<0?'para baixo':'sem mudança'} (${nf(x[2],1)} para ${nf(x[3],1)}, ${dl(x[4])})`).join('; ')+'.':'Nenhuma casa privada revisou o número nos últimos 12 meses.'})()}</p>
 <p><b>Safra 2027/28 (a colher em 2027):</b> ainda não há pesquisa de consenso (a próxima da Reuters sai em fev/mar de 2027) e a Conab publica o fechamento de 2026 em 07/jan/2027 e a 1ª estimativa de 2027 no começo de fev/2027. Até lá, o <b>consenso provisório é ${c7.map(r=>r[1]).join(' e ')}</b>: ${nf(cons7t,1)} mi sc no total e <b>${nf(cons7,1)} mi sc de arábica</b> (${var7!=null?(var7>0?'+':'−')+nf(Math.abs(var7),1)+'% sobre os '+nf(ref6[4],1)+' mi sc que a mesma casa dava para 2026/27':''}). O Rabobank (out/2026) só disse, sem número, que a chuva da primavera "reforça a perspectiva favorável" para 2027/28.</p>`;
 /* viés da casa: cada sinal compara o que os dados do painel mostram com o que o consenso já assume */
 const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,A=S.analog.c['Três Pontas'],chv=A.cur/A.norm[0]*100,oni=S.analog.oni_now,AR=S.area,af=AR.aform.slice(-1)[0],afm=avg(AR.aform.slice(-6,-1));
 const F=S.f20.filter(r=>r[0]>='201101'),f0=F[F.length-1][2],pT=F.filter(r=>r[2]<=f0).length/F.length*100;
 const FL=(S.fala&&S.fala.items||[]).filter(i=>/safra|florada|produ|chuva|pegamento/i.test((i.tema||'')+' '+(i.relato||''))),fc=FL.filter(i=>i.veredito==='confirma').length,fx=FL.filter(i=>i.veredito==='contraria').length;
 const SG=[
  ['Bienalidade (ano de safra baixa)','2027 é ano baixo depois do recorde de 2026: a planta descansa.',0,'Já está no número do consenso (a StoneX cita bienalidade negativa). Não muda o viés.'],
  ['Clima nas regiões de arábica (aba Clima)',CLIMA?`${CLIMA.lab}: soma ${CLIMA.tot>0?'+':CLIMA.tot<0?'−':''}${nf(Math.abs(CLIMA.tot),1)} (florada, pegamento, solo, previsões e El Niño; Sul de Minas ${nf(CLIMA.ROWS[0].w*100,0)}%, Cerrado ${nf((CLIMA.ROWS[1]||{w:0}).w*100,0)}%, Matas ${nf((CLIMA.ROWS[2]||{w:0}).w*100,0)}%)`:'—',CLIMA?CLIMA.sig:0,CLIMA&&CLIMA.sig<0?`Pesa contra: ${CLMOT.con.join('; ')}.`+' A StoneX (04/12/2026) cita a florada desigual, mas chama o clima de favorável e manteve o número alto para ano de bienalidade negativa: a casa acha que o efeito ainda não está todo no consenso.':CLIMA&&CLIMA.sig>0?'Clima a favor da safra nas regiões produtoras.':'Clima sem efeito claro na safra.'],
  ['Lavouras novas (área em formação)',`${nf(af,1)} mil ha em formação em ${AR.yrs.slice(-1)[0]}; média de 5 anos: ${nf(afm,1)} mil ha`,af>afm*1.05?1:0,af>afm*1.05?'Muito café novo entrando em produção nos próximos 2 anos: soma à safra.':'Área nova perto da média: o consenso já conta com ela. A StoneX (04/12/2026) cita muitas lavouras podadas e em renovação, o que tira café em 2027.'],
  ['Adubação (relação de troca)',`1 t de adubo 20-00-20 custa hoje ${nf(f0,1)} sacas de café; média desde 2011: ${nf(avg(F.map(r=>r[2])),1)} sacas. Em ${nf(100-pT,0)}% dos meses desde 2011 a tonelada custou mais sacas que hoje: o adubo está ${pT<=35?'barato':pT>=65?'caro':'no meio da faixa'} em café`,pT>=65?-1:pT<=35?1:0,pT>=65?'Adubo caro em sacas: produtor tende a adubar menos, o que pesa na safra seguinte.':pT<=35?'Adubo barato em sacas: produtor aduba mais, o que ajuda a safra seguinte.':'Adubo no meio da faixa histórica: sem efeito.'],
  ['Papo com o produtor',FL.length?`${FL.length} relato(s) sobre safra/florada: ${fc} confirmam a safra menor, ${fx} contrariam`:'ainda sem relatos registrados',fc>fx?-1:fx>fc?1:0,FL.length?'O que o produtor vê na lavoura pesa no viés.':'Entra assim que as conversas com os produtores forem registradas no painel.']];
 const sc=SG.reduce((t,g)=>t+g[2],0),pp=1.5,casa7=cons7*(1+sc*pp/100);
 const lb=sc<=-2?'ABAIXO do consenso':sc===-1?'levemente abaixo do consenso':sc===0?'em linha com o consenso':sc===1?'levemente acima do consenso':'ACIMA do consenso';
 $('#sfv').innerHTML=`<thead><tr><th>O que olhamos</th><th>O que o painel mostra</th><th>Sinal</th><th>Por quê</th></tr></thead><tbody>`+SG.map(g=>`<tr><td><b>${g[0]}</b></td><td>${g[1]}</td><td>${g[2]>0?'<span class="sg up">safra maior</span>':g[2]<0?'<span class="sg dn">safra menor</span>':'<span class="sg">neutro</span>'}</td><td>${g[3]}</td></tr>`).join('')+`<tr><td><b>Soma</b></td><td></td><td><b>${sc>0?'+':''}${sc}</b></td><td><b>${lb}</b></td></tr></tbody>`;
 $('#sfvt').innerHTML=`<div style="border:1px solid var(--line);border-left:4px solid var(--cherry);border-radius:8px;padding:12px 16px;margin-top:14px;background:var(--bg)"><p><b>Viés da casa para o arábica do Brasil em 2027/28: ${lb}.</b> Aposta da casa: cerca de <b>${nf(casa7,1)} milhões de sacas de arábica</b>, contra ${nf(cons7,1)} mi sc do consenso provisório (${sc>0?'+':sc<0?'−':''}${nf(Math.abs(sc*pp),1)}%). Horizonte: até a colheita (mai–ago/2027); revisamos quando sair a Conab (07/jan e começo de fev/2027) e a pesquisa da Reuters (fev/mar).</p>
 <p class="note">Como se lê: cada sinal diz se o dado aponta para uma safra maior ou menor <b>do que o consenso já espera</b> (o que já está no consenso conta como neutro). Cada ponto da soma vale ${nf(pp,1)}% sobre o número do consenso: é um peso escolhido pela casa, não medido. O consenso* usado no estoque/consumo mundial (aba Oferta e demanda) é USDA ${CASA.y-1}/${String(CASA.y).slice(2)} × (1 + média das variações das fontes: ${CASA.src}) = ${nf(CASA.ara,1)} mi sc; o viés da casa acima não entra nele.</p></div>`;
 }
 /* ===== Reações do mercado ===== */
 if(S.revs&&$('#rq1')){const K=KCDK,ix=d=>{let lo=0,hi=K.length;while(lo<hi){const m=(lo+hi)>>1;if(K[m]<d)lo=m+1;else hi=m}return lo},px=i=>i>=0&&i<K.length?KCD[K[i]]:null;
  const HN={C:'Conab',U:'USDA',S:'StoneX'},EV=[];
  const byK={};S.revs.slice().sort((a,b)=>a.d<b.d?-1:1).forEach(r=>{const k=r.h+r.c,p=byK[k];byK[k]=r;if(!p)return;const ch=(r.v/p.v-1)*100;if(Math.abs(ch)<2)return;EV.push({d:r.d,quem:HN[r.h],o:`arábica ${r.c}/${String(r.c+1).slice(2)}: ${nf(p.v,1)} → ${nf(r.v,1)} mi sc (${ch>0?'+':'−'}${nf(Math.abs(ch),1)}%)`,dir:ch<0?1:-1})});
  ((S.evts&&S.evts.items)||[]).forEach(e=>EV.push({d:e.data,quem:e.dado,o:`${e.saiu}${e.esperado?' (esperado: '+e.esperado+')':''}`,dir:e.dir}));
  EV.sort((a,b)=>a.d<b.d?-1:1);
  EV.forEach(e=>{const i=ix(e.d);if(i>=K.length||i<61)return;const p0=px(i-1),p3=px(i+2);if(p3==null)return;e.d0=K[i];e.r1=(px(i)/p0-1)*100;e.r3=(p3/p0-1)*100;
   const lr=[];for(let k=i-60;k<i;k++)lr.push(Math.log(px(k)/px(k-1)));const mu=lr.reduce((a,b)=>a+b)/lr.length,sd=Math.sqrt(lr.reduce((a,b)=>a+(b-mu)**2,0)/(lr.length-1))*100;e.z=e.r3/(sd*Math.sqrt(3));
   e.cls=e.z*e.dir>=0.5?'reagiu':e.z*e.dir<=-0.5?'contra':'nao';const a1=px(i+23),a3=px(i+65);e.m1=a1!=null?(a1/p3-1)*100:null;e.m3=a3!=null?(a3/p3-1)*100:null});
  const E=EV.filter(e=>e.cls),CL={reagiu:'reagiu como a notícia',nao:'<b>não reagiu</b> (distorção)',contra:'<b>andou contra</b> (distorção)'};
  /* resumo */
  const G=[];[[1,'Notícia de alta (corte de safra)'],[-1,'Notícia de baixa (aumento de safra)']].forEach(([dr,lab])=>['reagiu','nao','contra'].forEach(c=>{const a=E.filter(e=>e.dir===dr&&e.cls===c);if(!a.length)return;const m=k=>{const v=a.map(e=>e[k]).filter(x=>x!=null);return v.length?(v.reduce((x,y)=>x+y,0)/v.length):null};G.push([lab,CL[c],a.length,m('m1'),m('m3')])}));
  const pc=v=>v==null?'—':(v>0?'+':v<0?'−':'')+nf(Math.abs(v),1)+'%';
  if($('#rqs'))$('#rqs').innerHTML=`<thead><tr><th>Notícia</th><th>Reação de NY em 3 pregões</th><th class="n">Casos</th><th class="n">NY 1 mês depois</th><th class="n">NY 3 meses depois</th></tr></thead><tbody>`+G.map(g=>`<tr><td>${g[0]}</td><td>${g[1]}</td><td class="n">${g[2]}</td><td class="n">${pc(g[3])}</td><td class="n">${pc(g[4])}</td></tr>`).join('')+'</tbody>';
  $('#rqt').innerHTML=`<thead><tr><th>Data</th><th>Quem</th><th>O que saiu</th><th>Notícia</th><th class="n">NY no dia</th><th class="n">NY em 3 pregões</th><th class="n">Em oscilações normais</th><th>Leitura</th><th class="n">1 mês depois</th><th class="n">3 meses depois</th></tr></thead><tbody>`+E.slice().reverse().map(e=>`<tr><td>${dl(e.d)}</td><td>${e.quem}</td><td>${e.o}</td><td>${e.dir>0?'<span class="sg up">de alta</span>':'<span class="sg dn">de baixa</span>'}</td><td class="n">${pc(e.r1)}</td><td class="n">${pc(e.r3)}</td><td class="n">${e.z>0?'+':'−'}${nf(Math.abs(e.z),1)}</td><td>${CL[e.cls]}</td><td class="n">${pc(e.m1)}</td><td class="n">${pc(e.m3)}</td></tr>`).join('')+'</tbody>';
  /* sinal das últimas 6 semanas */
  const lastD=K[K.length-1],d42=(()=>{const d=new Date(lastD);d.setDate(d.getDate()-42);return d.toISOString().slice(0,10)})(),REC=E.filter(e=>e.d>=d42),dist=REC.filter(e=>e.cls!=='reagiu'),sig=dist.reduce((t,e)=>t-e.dir,0);
  const pend=EV.filter(e=>!e.cls&&e.d>=d42);
  $('#rqk').innerHTML=`<div style="border:1px solid var(--line);border-left:4px solid var(--cherry);border-radius:8px;padding:12px 16px;margin:8px 0 6px;background:var(--bg)"><p><b>Sinal de distorção agora (últimas 6 semanas, desde ${dl(d42)}):</b> ${REC.length?`${REC.length} notícia(s) relevante(s), ${dist.length} com distorção. ${sig>0?'<b>Viés de alta</b>: notícias de baixa não derrubaram o preço.':sig<0?'<b>Viés de baixa</b>: notícias de alta não subiram o preço.':'Sem viés: o preço reagiu como as notícias.'}`:'nenhuma revisão de safra de 2% ou mais com 3 pregões de reação.'}${pend.length?` Aguardando 3 pregões de reação: ${pend.map(e=>e.quem+' '+dl(e.d)).join(', ')}.`:''}</p>
  <p class="note">Exemplo: em 04/12/2026 a StoneX deu o arábica 2027/28 13,7% menor e NY caiu no dia. Isso não entra como distorção: é a 1ª estimativa da safra nova, não há estimativa anterior da mesma fonte para comparar, e a queda já era esperada pela bienalidade. Notícia só é de alta se vier pior do que o mercado esperava.</p></div>`;
  /* gráfico */
  const XS=K.filter(d=>d>='2020-01-01'),pos={};XS.forEach((d,i)=>pos[d]=i);
  const up=XS.map(()=>null),dn=XS.map(()=>null),info={};E.forEach(e=>{const i=pos[e.d0];if(i==null)return;(e.dir>0?up:dn)[i]=KCD[e.d0];(info[i]=info[i]||[]).push(e)});
  leg('#lgrq',[[C1,'NY, US¢/lb (fechamento diário)'],['var(--s3)','notícia de alta (corte de safra)'],['var(--cherry)','notícia de baixa (aumento de safra)']]);
  watch('#rq1',()=>chart($('#rq1 svg'),{xs:XS,series:[{v:XS.map(d=>KCD[d]),c:C1,w:1.6},{v:up,c:'var(--s3)',dots:6,w:0.01},{v:dn,c:'var(--cherry)',dots:6,w:0.01}],unit:'US¢ por libra-peso',nomean:1,yfmt:v=>nf(v),xlab:d=>d.slice(0,4),tipf:i=>{let j=null;for(let k=0;k<=6&&j==null;k++){if(info[i-k])j=i-k;else if(info[i+k])j=i+k}if(j==null)return `<b>${dl(XS[i])}</b>: ${nf(KCD[XS[i]],1)} US¢/lb`;return `<b>${dl(XS[j])}</b>: NY a ${nf(KCD[XS[j]],1)} US¢/lb`+info[j].map(e=>`<br><b>${e.quem}</b> revisou a safra de ${e.o}<br>Notícia ${e.dir>0?'de alta (corte)':'de baixa (aumento)'}; NY em 3 pregões: ${pc(e.r3)}, ${CL[e.cls].replace(/<\/?b>/g,'')}`).join('<br>')}}));
 }
 /* ===== O que acompanhar nos próximos dias ===== */
 if($('#agt')){const hoje=KCDK[KCDK.length-1],D0=new Date(hoje+'T12:00:00'),iso=d=>d.toISOString().slice(0,10);
  const sext=[];{const d=new Date(D0);while(sext.length<3){d.setDate(d.getDate()+1);if(d.getDay()===5)sext.push(iso(d))}}
  const qui2=(()=>{for(let k=0;k<3;k++){const d=new Date(D0.getFullYear(),D0.getMonth()+k,1,12);let n=0;while(true){if(d.getDay()===4&&++n===2)break;d.setDate(d.getDate()+1)}if(iso(d)>hoje)return iso(d)}})();
  const iL=last(S.iceh),iP=S.iceh[S.iceh.length-2],pS=last(S.com.pts),cW=last(S.cotw),cN=cW[1]-cW[2],U6=2026-U.y0,X1=(W=>{const k=Object.keys(W||{}).sort().pop();return k?W[k]:null})(S.secs),jf=S.ensostr&&S.ensostr.s.find(x=>x[0]==='JFM'),soR=CLIMA?CLIMA.ROWS.filter(r=>r.v.so):[],soT=(f=>[f(o=>o.a<o.p10),f(o=>o.a>o.p90)])(q=>soR.filter(r=>q(r.v.so)).map(r=>r.n)),pS1=v=>(v>=0?'+':'−')+nf(Math.abs(v),0)+'%';
  const AG=[
   ['todo dia',null,'Chuva dos próximos 15 dias no Sul de Minas e no Cerrado','#clima','Chuva normal (Três Pontas: dez 251 mm, jan 266 mm, fev 160 mm)','Previsão de menos de 50% do normal em jan ou fev, ou 10 a 14 dias sem chuva no enchimento do grão','Chuva no normal mexe pouco: já é o esperado. Nesta época o risco de clima é quase só de alta'],
   ['todo dia',null,'Água no solo nas regiões do café','#solo',soT[0].length?`Solo seco para a época em ${soT[0].join(' e ')}`:soT[1].length?`Solo úmido para a época em ${soT[1].join(' e ')}`:'Solo dentro do normal da época','Solo caindo para perto da faixa seca do histórico em jan–fev','Solo bem acima da faixa normal: pouco efeito no preço'],
   ['todo dia',null,'Estoque certificado da bolsa (ICE)','#estoques',`${nf(iL[1]/1000,0)} mil sacas, ${pS1((iL[1]/iP[1]-1)*100)} sobre o fim de ${ymLab(iP[0])}`,'Estoque voltando para menos de 250 mil sacas','Passar de 500 mil sacas: NY perde o prêmio de curto prazo'],
   [sext[0],sext[0],'Posição dos fundos em NY (CFTC, toda sexta)','#fundos',`${nf(Math.abs(cN),1)} mil contratos líquidos ${cN>=0?'comprados':'vendidos'} em ${cW[0].split('-').reverse().join('/')}`,'Compras de 15 mil contratos ou mais em poucas semanas sem notícia','Vendas fortes (mas com posição pequena perdem força rápido)'],
   [qui2,qui2,'El Niño: boletim da NOAA','#enso',jf?`${jf[8]+jf[9]}% de chance de El Niño forte ou muito forte em jan–mar`:'Ver a seção do El Niño','Durar até o meio de 2027 (Vietnã e Indonésia mais secos na florada)','Virada rápida para neutro'],
   ['meados de jan/2027 (sem dia fixo)','2027-01-15','Vendas e colheita do Brasil (Safras & Mercado)','#comerc',`Último público: ${pS[1]}% da safra ${S.com.atual} vendida até ${pS[0]} (média de 5 anos: ${pS[3]}%)`,'Venda bem atrasada e produtor segurando (menos café no mercado)','Produtor acelerando as vendas para fazer caixa'],
   ['jun/2027 (dia a confirmar)','2027-06-20','USDA: Coffee, World Markets and Trade, 1ª projeção de 2027/28','#safra',`Arábica do Brasil perto de ${nf(CASA.ara,1)} mi sc (consenso* do painel; o USDA dá ${nf(U.Brazil.ara[U6],1)} em 2026/27)`,'Arábica abaixo do consenso* ou estoque final mundial caindo','Arábica acima do consenso* ou estoque final mundial subindo'],
   ['11 a 15/jan/2027','2027-01-11','Rebalanceamento anual dos fundos de índice de commodities','#fundos','Compra de 8 a 11 mil contratos de café, pela Sucafina (<a href="https://www.nasdaq.com/articles/commodity-index-rebalancing-supportive-coffee-prices" target="_blank" rel="noopener">Barchart, 10/12</a>)','Compra maior que o esperado, com estoque parando de subir','Compra já feita antes da data (o mercado antecipa) ou peso do café menor no índice'],
   ['1ª semana de jan/2027','2027-01-05','Exportação de dezembro (Comex Stat, sai antes do Cecafé)','#export',X1?`Secex até a ${X1.sem}ª semana de ${ymLab(X1.mes.replace('-',''))}: ${pS1(X1.var_md)} em dólar por dia útil contra um ano antes`:'Ver a exportação semanal','Exportação caindo contra o ano anterior com o certificado também caindo','Exportação forte e certificado subindo. Se a exportação for forte e NY não cair, a oferta já está no preço'],
   ['2027-01-07','2027-01-07','Conab: 4º levantamento, fecha a safra 2026','#safra',`${nf(last(S.conabprod.ara),1)} mi sc de arábica (último levantamento)`,'47 mi sc ou menos','49 mi sc ou mais'],
   ['meados de jan/2027','2027-01-12','Cecafé: exportação de dezembro por destino e tipo','#politica','Confirma o Comex; mostra arábica x conilon e destinos','Queda nos EUA e na Europa','Destinos comprando mais'],
   ['começo de fev/2027','2027-02-05','Conab: 1ª estimativa da safra 2027','#safra','Pela StoneX, arábica cerca de 44 mi sc na régua da Conab (o viés da casa está na seção Safra)','42 mi sc ou menos','45 mi sc ou mais'],
   ['fev–mar/2027','2027-02-20','Pesquisa de consenso da Reuters (safra e preço)','#casas','Primeiro consenso para 2027/28','Consenso abaixo da StoneX (44,7 mi sc de arábica)','Consenso acima'],
   ['mar–abr/2027','2027-03-20','StoneX: 1ª revisão da safra 2027/28','#safra','44,7 mi sc de arábica','Corte (florada desigual virando perda)','Aumento']];
  window.__AG=AG.sort((a,b)=>(a[1]||'0')<(b[1]||'0')?-1:1);
  const fd=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?dl(d):d;
  $('#agt').innerHTML=`<thead><tr><th>Quando</th><th>O que sai</th><th>O que o mercado já espera</th><th>Alta se</th><th>Baixa se</th></tr></thead><tbody>`+AG.sort((a,b)=>(a[1]||'0')<(b[1]||'0')?-1:1).map(r=>{const dd=r[1]&&/^\d{4}-\d{2}-\d{2}$/.test(r[0])?Math.round((new Date(r[1]+'T12:00:00')-D0)/864e5):null;return `<tr><td><b>${fd(r[0])}</b>${dd!=null&&dd>=0?`<br><span class="note">em ${dd} dia${dd===1?'':'s'}</span>`:''}</td><td><a href="${r[3]}">${r[2]}</a></td><td>${r[4]}</td><td><span class="sg up">▲</span> ${r[5]}</td><td><span class="sg dn">▼</span> ${r[6]}</td></tr>`}).join('')+'</tbody>'}
 /* ===== Água no solo ===== */
 if($('#solo')){if(!S.solo){$('#solo').style.display='none';document.querySelectorAll('a[href="#solo"]').forEach(a=>a.style.display='none')}else{
  const SL=S.solo,CN=Object.keys(SL);let sc=0;const doy=d=>{const t=new Date(d+'T12:00:00'),j=new Date(t.getFullYear(),0,1,12);return Math.round((t-j)/864e5)+1};
  $('#slsel').innerHTML=CN.map((c,i)=>`<button class="seg" data-slc="${i}" aria-pressed="${i===0}">${c}</button>`).join('');
  const stat=c=>{const o=SL[c],ds=Object.keys(o.d).sort(),d=ds[ds.length-1],v=o.d[d],cl=o.clim[doy(d)],d30=ds[ds.length-31];return {d,v,cl,v30:o.d[d30],pos:v<cl[0]?'seco para a época':v>cl[2]?'úmido para a época':'normal para a época'}};
  const mng=(t,d)=>{const m=+d.slice(5,7);const ver=m>=10||m<=3,col=m>=5&&m<=8;if(t.v<t.cl[0])return ver?'<b>Seco para a época.</b> No verão, é estresse no grão em expansão e enchimento: peneira menor e mais grão chocho se durar 2 semanas ou mais.':col?'<b>Seco para a época.</b> Na colheita é bom: secagem mais fácil e menos risco de fermentação. Atenção à florada seguinte se durar até setembro.':'<b>Seco para a época.</b> Planta entra no repouso com pouca reserva.';if(t.v>t.cl[2])return ver?'<b>Úmido para a época.</b> Água garantida para o grão (bom para a produtividade), mas umidade alta com calor favorece ferrugem e cercospora, e phoma nas áreas altas e frias: monitorar e manter o fungicida em dia.':col?'<b>Úmido para a época.</b> Atrapalha a colheita e a secagem no terreiro e aumenta o risco de fermentação (bebida pior).':'<b>Úmido para a época.</b> Boa reserva para a próxima florada.';return 'Normal para a época: sem estresse e sem excesso. Nada a mudar no manejo.'};
  function drawSL(){const c=CN[sc],o=SL[c],xs=Object.keys(o.d).sort(),cl=xs.map(d=>o.clim[doy(d)]||[null,null,null]);
   leg('#lgsl',[[C1,`${c}: água no solo até 1 m`],[CM,'Normal da época (mediana 1991–2020)',1],['#bbb','Faixa normal (8 de cada 10 anos ficam dentro)',1]]);
   chart($('#sl1 svg'),{xs,series:[{v:cl.map(q=>q[0]*100),c:'#bbb',dash:1,w:1.2},{v:cl.map(q=>q[2]*100),c:'#bbb',dash:1,w:1.2},{v:cl.map(q=>q[1]*100),c:CM,dash:1,w:1.5},{v:xs.map(d=>o.d[d]*100),c:C1,w:2.4}],unit:'% de água no volume do solo',nomean:1,yfmt:v=>nf(v),tipf:i=>`<b>${dl(xs[i])}</b><br>${c}: ${nf(o.d[xs[i]]*100,1)}%<br>Normal da época: ${nf(cl[i][1]*100,1)}% (faixa normal, em % de água no solo: ${nf(cl[i][0]*100,1)} a ${nf(cl[i][2]*100,1)}%)`})}
  watch('#sl1',drawSL);group('slc',v=>{sc=+v;drawSL()});
  $('#slt').innerHTML=`<thead><tr><th>Cidade</th><th>Dia</th><th class="n">Água no solo, %</th><th class="n">Normal da época, %</th><th class="n">Faixa normal, %</th><th class="n">30 dias antes, %</th><th>O que significa para o produtor</th></tr></thead><tbody>`+CN.map(c=>{const t=stat(c);return `<tr><td><b>${c}</b></td><td>${dl(t.d)}</td><td class="n"><b>${nf(t.v*100,1)}</b></td><td class="n">${nf(t.cl[1]*100,1)}</td><td class="n">${nf(t.cl[0]*100,1)} a ${nf(t.cl[2]*100,1)}</td><td class="n">${t.v30!=null?nf(t.v30*100,1):'—'}</td><td>${mng(t,t.d)}</td></tr>`}).join('')+'</tbody>'}}
 /* ===== Clima → safra → preço (tabela) ===== */
 if(CLIMA&&$('#cvtab')){const K=CLIMA,R=K.ROWS,f0=v=>v==null?'—':(v>=100?'+':'−')+nf(Math.abs(v-100),0)+'%',pt=g=>` <span class="note">(${g>0?'+':g<0?'−':''}${nf(Math.abs(g),g%1?1:0)})</span>`,sg=g=>g>0?'<span class="sg up">ajuda</span>':g<0?'<span class="sg dn">atrapalha</span>':'<span class="sg">neutro</span>',ph=K.fase;
  const sl=o=>!o?'—':`${nf(o.a*100,0)}% de água<br><span class="note">normal da época: ${nf(o.p10*100,0)} a ${nf(o.p90*100,0)}%</span>`;
  const solN=(()=>{const so=R.map(r=>r.v.so).filter(Boolean),hi=so.filter(o=>o.a>o.p90).length,lo=so.filter(o=>o.a<o.p10).length;return lo?'Solo abaixo do normal: estresse na fase de expansão e enchimento; grão menor e mais chocho se continuar. Irrigar onde der; não adiar adubação de cobertura.':hi?'Solo acima do normal: água garantida para o grão, mas solo encharcado com calor favorece ferrugem e cercospora (e phoma nas áreas altas e frias). Reforçar o monitoramento e o calendário de fungicida.':'Solo dentro do normal para a época: sem estresse e sem excesso.'})();
  const rows=[
   ['Florada','set–out'+(K.mo===8||K.mo===9?' (agora)':' (já passou)'),'flor',v=>f0(v),R.map(r=>r.v.flor),(()=>{const a=R.filter(r=>r.v.flor>140).length,b=R.filter(r=>r.v.flor!=null&&r.v.flor<85).length;return [a?'Chuva muito acima da média na florada abre flores em várias ondas: colheita desigual, mais passadas ou derriça com muito verde, custo maior e risco de bebida pior. Planejar a colheita por talhão.':'',b?'Pouca chuva na florada: menos flor aberta e menos pegamento.':''].filter(Boolean).join(' ')||'Chuva boa na florada.'})()],
   ['Pegamento e chumbinho','nov–dez'+(K.mo>=10?' (agora)':' (já passou)'),'peg',v=>f0(v),R.map(r=>r.v.peg),(()=>{const c=CH7(['Três Pontas','Guaxupé','Varginha','Patrocínio','Manhuaçu'].filter(k=>S.clima[k]));return `${(()=>{const b=K.ROWS.filter(r=>r.g.peg>0).map(r=>r.n),m=K.ROWS.filter(r=>r.g.peg<0).map(r=>r.n);return [b.length?`Chuva boa no período ajuda a segurar o chumbinho no pé (${LISTA(b)}).`:'',m.length?`Pouca chuva aumenta a queda de chumbinho (${LISTA(m)}).`:''].filter(Boolean).join(' ')||'Chuva sem efeito claro no pegamento.'})()} Na última semana choveu de ${nf(c.lo)} a ${nf(c.hi)} mm nas cidades do painel (normal: ${nf(c.n)} mm)${c.p<50?': semana seca. Adubação de cobertura só com o solo úmido e chuva na previsão.':'. Com o solo úmido, é hora da adubação de cobertura.'}`})()],
   ['Água no solo até 1 m','reserva para jan–fev','so',v=>sl(v),R.map(r=>r.v.so),solN],
   ['Previsão: próximos 14 dias','média GFS e ECMWF','f14',v=>f0(v),R.map(r=>r.v.f14),'Metade da média ou menos (−50%) em 2 semanas, no verão, é começo de veranico: o grão em expansão sente.'],
   ['Previsão: semanas 3 a 6','ECMWF e GEFS (mediana)','w36',v=>f0(v),R.map(r=>r.v.w36),'Tendência, não número exato. Com −40% ou menos, aumenta o risco de veranico em janeiro.'],
   ['Previsão: jan–mar (enchimento)','ECMWF sazonal','s5',v=>f0(v),R.map(r=>r.v.s5),'O enchimento do grão define peneira e rendimento. Chuva de −20% ou menos em jan–mar derruba a produtividade. Peso menor (meio ponto): no teste de 2011–2026, a previsão de estação acertou a direção de NY em só 54% a 59% das vezes.']];
  $('#cvtab').innerHTML=`<thead><tr><th>Fator</th><th>Quando importa</th>${R.map(r=>`<th class="n">${r.n}<br><span class="note">peso ${nf(r.w*100,0)}%</span></th>`).join('')}<th>Sinal (ponderado)</th><th>O que significa para o produtor</th></tr></thead><tbody>`+rows.map(x=>{const w=K.wsum(x[2]);return `<tr><td><b>${x[0]}</b></td><td>${x[1]}</td>${R.map((r,i)=>`<td class="n">${x[3](x[4][i])}<br>${sg(r.g[x[2]])}${pt(r.g[x[2]])}</td>`).join('')}<td>${sg(Math.round(w))} <span class="note">(${w>0?'+':w<0?'−':''}${nf(Math.abs(w),1)})</span></td><td>${x[5]}</td></tr>`}).join('')+
   `<tr><td><b>El Niño</b></td><td>dez–mar</td>${R.map(()=>`<td class="n">${sg(K.en)}${pt(K.en)}</td>`).join('')}<td>${sg(K.en)} <span class="note">(${K.en<0?'−':''}${nf(Math.abs(K.en),1)})</span></td><td>${K.en?`Índice ${nf(K.oni,1)} °C (forte a partir de 1,5). Risco de calor forte e veranico no enchimento: acompanhar a previsão de 14 dias.`:'Sem El Niño forte.'}</td></tr>`+
   `<tr><td><b>Soma</b></td><td></td>${R.map(r=>{const t=r.tot+K.en;return `<td class="n"><b>${t>0?'+':t<0?'−':''}${nf(Math.abs(t),t%1?1:0)}</b></td>`}).join('')}<td><b>${K.tot>0?'+':K.tot<0?'−':''}${nf(Math.abs(K.tot),1)}</b></td><td></td></tr></tbody>`;
  (window.__conf=window.__conf||{}).clima={tot:K.tot,en:K.en,reg:R.map(r=>[r.n,r.w,r.tot+K.en])};
  const pr=K.sig<0?'<span class="sg up">▲ alta</span>':K.sig>0?'<span class="sg dn">▼ baixa</span>':'<span class="sg">■ neutro</span>';
  $('#cvk').innerHTML=`<div style="border:1px solid var(--line);border-left:4px solid var(--cherry);border-radius:8px;padding:12px 16px;margin:12px 0;background:var(--bg)"><p><b>Viés de clima para a safra 2027/28: ${K.lab}</b> (soma ${K.tot>0?'+':K.tot<0?'−':''}${nf(Math.abs(K.tot),1)}). ${CLMOT.con.length?`O que pesa contra: ${CLMOT.con.join('; ')}.`:''} ${CLMOT.pro.length?`O que ajuda: ${CLMOT.pro.join('; ')}.`:''}</p>
  <p><b>Viés de preço pelo clima:</b> ${pr} leve para NY no médio prazo (até a colheita). No Brasil, clima ruim nas regiões de arábica tende a <b>firmar o diferencial</b> (o arábica brasileiro fica mais disputado).${K.sig<0&&!S.casas.safra.some(r=>r[1]==='Conab'&&r[2]==='2027/28')?' A Conab ainda não publicou a safra 2027: o risco é a 1ª estimativa (começo de fev/2027) vir abaixo do consenso.':''}</p>
  <p class="note">Este viés entra como uma linha no <a href="#safra">viés da casa para a safra</a> (aba Produção no Brasil) e no fator de clima do <a href="#detalhe">Viés de Preço da Casa</a>.</p></div>`;}
 /* ===== Frete marítimo ===== */
 if($('#frbox')){const FR=S.frete;if(!FR||(!Object.keys(FR.ppi||{}).length&&!Object.keys(FR.wci||{}).length)){$('#frbox').style.display='none'}else{
  const P=FR.ppi||{},pk=Object.keys(P).sort().filter(k=>k>='201501'),W=FR.wci||{},wk=Object.keys(W).sort();
  if(pk.length){const L=pk[pk.length-1],y1=pk[pk.length-13],m3=pk[pk.length-4],pre=pk.filter(k=>k>='201701'&&k<='201912'),av=pre.reduce((t,k)=>t+P[k],0)/pre.length;
   leg('#lgfr',[[C1,'Frete marítimo de longo curso (índice, dez/1988 = 100)']]);
   watch('#fr1',()=>chart($('#fr1 svg'),{xs:pk,series:[{v:pk.map(k=>P[k]),c:C1,w:2.2}],unit:'índice (dez/1988 = 100)',nomean:1,yfmt:v=>nf(v),xlab:yrLab,tipf:i=>`<b>${ymLab(pk[i])}</b><br>Índice: ${nf(P[pk[i]],1)}`}));
   const ch12=(P[L]/P[y1]-1)*100,ch3=(P[L]/P[m3]-1)*100,vsn=(P[L]/av-1)*100;
   $('#frt').innerHTML=`<b>Agora:</b> o índice está em ${nf(P[L],1)} (${ymLab(L)}): ${ch3>=0?'+':'−'}${nf(Math.abs(ch3),0)}% em 3 meses, ${ch12>=0?'+':'−'}${nf(Math.abs(ch12),0)}% em 12 meses e ${vsn>=0?'+':'−'}${nf(Math.abs(vsn),0)}% sobre a média de 2017–2019 (antes da pandemia).${wk.length?` Drewry WCI: <b>${nf(W[wk[wk.length-1]],0)} US$ por contêiner de 40 pés</b> em ${dl(wk[wk.length-1])}.`:''} <b>Efeito no diferencial:</b> frete mais caro é descontado do preço pago ao produtor; ${ch3>5?'o frete subindo pesa contra o diferencial (Brasil mais barato em relação a NY).':ch3<-5?'o frete caindo ajuda o diferencial (Brasil menos descontado).':'o frete parado não muda o diferencial agora.'}`;
   if($('#frsit'))$('#frsit').innerHTML=`Índice de frete de longo curso ${ch12>=0?'+':'−'}${nf(Math.abs(ch12),0)}% em 12 meses (gráfico abaixo)`;}
  else{$('#fr1').style.display='none';$('#lgfr').style.display='none';if(wk.length){const L=wk[wk.length-1];$('#frt').innerHTML=`<b>Agora:</b> Drewry WCI (média de 8 rotas de contêiner leste–oeste) a <b>${nf(W[L],0)} US$ por contêiner de 40 pés</b> em ${dl(L)}. ${wk.length>1?`Semana anterior: ${nf(W[wk[wk.length-2]],0)}.`:'O painel passa a guardar um valor por semana a partir de agora, para formar a série.'} A série longa (índice de frete marítimo dos EUA) entra quando a BLS responder.`;if($('#frsit'))$('#frsit').innerHTML=`Drewry WCI: ${nf(W[L],0)} US$/contêiner de 40 pés (${dl(L)})`}}
 }}
 /* ===== Caro ou barato ===== */
 if($('#cb1')){const R=kcReal(),xs=R.map(r=>r[0]),v=R.map(r=>r[1]);
  const med=v.map((_,i)=>{if(i<120)return null;const a=v.slice(i-120,i).sort((x,y)=>x-y);return (a[59]+a[60])/2});
  const n=v.length,i0=Math.max(0,n-240),ys=v.slice(i0).map(Math.log),m=ys.length,mx=(m-1)/2,my=ys.reduce((a,b)=>a+b)/m;let sxy=0,sxx=0;ys.forEach((y,k)=>{sxy+=(k-mx)*(y-my);sxx+=(k-mx)**2});const b=sxy/sxx,tr=v.map((_,i)=>i<i0?null:Math.exp(my+b*(i-i0-mx)));
  const pc=(a,c)=>a!=null&&c!=null?(a/c-1)*100:null,f=x=>x==null?'—':(x>=0?'+':'−')+nf(Math.abs(x),0)+'%';
  leg('#lgcb',[[C1,`NY sem inflação (US¢/lb em dólar de ${ymLab(CPML)})`],['var(--mute)','Mediana dos 10 anos anteriores',1],['var(--cherry)','Tendência de 20 anos',1]]);
  watch('#cb1',()=>chart($('#cb1 svg'),{xs,series:[{v,c:C1,w:2},{v:med,c:CM,dash:1,w:1.6},{v:tr,c:'var(--cherry)',dash:1,w:1.6}],unit:`US¢ por libra-peso, em dólar de ${ymLab(CPML)}`,nomean:1,yfmt:v=>nf(v),xlab:yrLab,tipf:i=>`<b>${ymLab(xs[i])}</b><br>NY sem inflação: ${nf(v[i],0)} US¢/lb<br>Mediana de 10 anos: ${med[i]!=null?nf(med[i],0):'—'} (${f(pc(v[i],med[i]))})<br>Tendência de 20 anos: ${tr[i]!=null?nf(tr[i],0):'—'} (${f(pc(v[i],tr[i]))})`}));
  const gm=pc(v[n-1],med[n-1]),gt=pc(v[n-1],tr[n-1]);
  $('#cbk').innerHTML=`<p class="lede"><b>Hoje (${ymLab(xs[n-1])}):</b> ${nf(v[n-1],0)} US¢/lb em dólar de ${ymLab(CPML)}, <b>${f(gm)}</b> sobre a mediana dos 10 anos anteriores (${nf(med[n-1],0)}) e <b>${f(gt)}</b> sobre a tendência de 20 anos (${nf(tr[n-1],0)}). ${gm>20&&gt>10?'<b>Caro</b>, mesmo descontando que o café sobe acima da inflação no longo prazo.':gm<-20&&gt<-10?'<b>Barato</b>.':'Perto do normal.'}</p>`;}
 /* ===== El Niño por intensidade (NOAA/CPC) ===== */
 if($('#es1')){const E=S.ensostr;if(!E){$('#esbox').style.display='none'}else{
  const COLS=['#1a2f9e','#3f67c9','#8aa6e0','#c9d6f2','#b9b9b9','#f6d0d0','#e99a9a','#d55252','#8b1a12'],xs=E.s.map(r=>r[0]);
  const bars=E.cat.map((c,k)=>({v:E.s.map(r=>r[k+1]),c:COLS[k]})).reverse();
  leg('#lges',E.cat.map((c,k)=>[COLS[k],c]).reverse());
  watch('#es1',()=>chart($('#es1 svg'),{xs,bars,series:[],timeAxis:false,unit:'% de chance',ymin:0,ymax:100,nomean:1,yfmt:v=>v+'%',xlab:x=>x,xevery:1,tipf:i=>`<b>${xs[i]}</b>`+E.cat.map((c,k)=>E.s[i][k+1]?`<br>${c}: <b>${E.s[i][k+1]}%</b>`:'').reverse().join('')}));
  const j=E.s.findIndex(r=>r[0]==='JFM'),fs=E.s[j]?E.s[j][8]+E.s[j][9]:null;
  $('#estx').innerHTML=fs!=null?`Para jan–mar de 2027, quando o grão enche no Sul de Minas, a chance de El Niño forte ou muito forte é de <b>${fs}%</b> (muito forte: ${E.s[j][9]}%).${(()=>{const T={JFM:'jan–mar',FMA:'fev–abr',MAM:'mar–mai',AMJ:'abr–jun',MJJ:'mai–jul',JJA:'jun–ago',JAS:'jul–set',ASO:'ago–out',SON:'set–nov',OND:'out–dez',NDJ:'nov–jan',DJF:'dez–fev'},g=r=>[r[1]+r[2]+r[3]+r[4],r[5],r[6]+r[7]+r[8]+r[9]],F=E.s.slice(j+1),k=F.find(r=>{const q=g(r);return q[2]<q[0]||q[2]<q[1]}),z=F[F.length-1];if(!z)return '';const q=g(z);return (k?` O El Niño deixa de ser o mais provável em ${T[k[0]]}.`:' O El Niño segue como o mais provável até o fim da previsão.')+` Em ${T[z[0]]}, as chances são: La Niña ${q[0]}%, neutro ${q[1]}%, El Niño ${q[2]}%.`})()}`:'';
  $('#esn').innerHTML=`Fonte: <a href="${E.fonte}">NOAA/CPC, probabilidades de intensidade do ENSO</a> (índice relativo Niño 3.4, RONI), emitido em ${E.emitido.split('-').reverse().join('/')}. Atualiza na 2ª quinta de cada mês.`;}}
 if($('#stucasa'))$('#stucasa').innerHTML=casaTxt;
})();
/* ===== Política e comércio ===== */
(()=>{if(!$('#polt'))return;
 const E=[['30/07/2025','EUA','Tarifa extra de 40% sobre produtos do Brasil, café incluído (50% no total), valendo a partir de 06/08/2025.','Exportação de café para os EUA despencou (−53% em setembro/2025, Cecafé). O comprador americano foi atrás de Colômbia, América Central e Vietnã; café do Brasil sobrou para outros destinos e o diferencial do Brasil ficou mais fraco. A bolsa subiu com o medo de falta de café nos EUA.','https://revistacultivar.com.br/noticias/reversao-de-tarifas-dos-eua-garante-alivio-ao-cafe-brasileiro'],
 ['20/11/2025','EUA','Café verde do Brasil sai da tarifa extra de 40%; o solúvel continua pagando 50%.','Negócios com os EUA voltaram em dezembro/2025. O fim da tarifa foi lido como baixista para a bolsa (mais café chegando aos EUA).','https://www.noticiasagricolas.com.br/noticias/cafe/412266-cecafe-ve-retomada-dos-negocios-de-cafe-com-eua-e-melhora-nos-embarques-em-dezembro.amp.html'],
 ['17/12/2025','União Europeia','Segundo adiamento da EUDR: grandes empresas a partir de 30/12/2026; pequenas, meados de 2027.','Deu mais um ano para o rastreio. Reduz o risco de café brasileiro barrado na Europa em 2026.','https://news.mongabay.com/short-article/2026/01/eudr-antideforestation-law-officially-delayed-for-second-year-in-a-row/'],
 ['28/02/2026','Oriente Médio','Guerra fecha o Estreito de Ormuz para a maioria dos navios de contêiner.','Frete marítimo +30% a 40%, navios atrasados e mais caros (ver Logística). Exportação do Brasil caiu mais de 21% no 1º trimestre de 2026.','https://www.stonex.com/en/insights/shipping-disruptions-continue-to-reshape-coffee-logistics-in-2026/'],
 ['01/05/2026','Mercosul e União Europeia','Acordo comercial entra em vigor. Café verde já entrava sem tarifa; torrado e solúvel vão a tarifa zero em cerca de 4 anos.','Pouco efeito no café verde; ajuda a indústria brasileira de torrado e solúvel a vender na Europa.','https://agenciabrasil.ebc.com.br/economia/noticia/2026-04/acordo-mercosul-ue-entra-em-vigor-nesta-sexta-apos-26-anos/'],
 ['04/05/2026','União Europeia','Revisão da EUDR mantém 30/12/2026 e propõe incluir o café solúvel na lei.','Data confirmada: quem vende para a Europa precisa do rastreio até o fim de 2026.','https://chambers.com/articles/eudr-review-lands-but-the-text-stays-here-is-what-actually-changes']];
 $('#polt').innerHTML=`<thead><tr><th>Data</th><th>Onde</th><th>O que aconteceu</th><th>Efeito no café</th></tr></thead><tbody>${E.map(e=>`<tr><td>${e[0]}</td><td>${e[1]}</td><td><a href="${e[4]}">${e[2]}</a></td><td>${e[3]}</td></tr>`).join('')}</tbody>`;
 const CD=S.cdest;if(!CD){$('#cd1').style.display='none';$('#cdn').textContent='Exportação por país de destino: a série está sendo baixada do Comex Stat e entra na próxima atualização.';return}
 const ms=Object.keys(CD).sort(),tot={};ms.forEach(k=>Object.entries(CD[k]).forEach(([c,v])=>tot[c]=(tot[c]||0)+v));
 const top=Object.entries(tot).sort((a,b)=>b[1]-a[1]).slice(0,5).map(r=>r[0]),cc=[C1,C2,C3,'#8e5bd0','var(--cherry)'];
 leg('#lgcd',[...top.map((c,j)=>[cc[j],c]),[CM,'Demais destinos']]);
 watch('#cd1',()=>chart($('#cd1 svg'),{xs:ms,unit:'mil sacas por mês',bars:[...top.map((c,j)=>({v:ms.map(k=>CD[k][c]||0),c:cc[j]})),{v:ms.map(k=>Object.entries(CD[k]).filter(([c])=>!top.includes(c)).reduce((s,[,v])=>s+v,0)),c:CM}],series:[],nomean:1,yfmt:v=>nf(v),xlab:x=>x,tipf:i=>{const o=CD[ms[i]],t=Object.values(o).reduce((a,b)=>a+b,0);return `<b>${ymLab(ms[i])}</b> (mil sacas)<br>Total: ${nf(t)}<br>`+Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([c,v])=>`${c}: ${nf(v)} (${nf(v/t*100,0)}%)`).join('<br>')}}));
})();
/* ===== Logística ===== */
(()=>{if(!$('#lg1'))return;const A=S.anp,dl=d=>d.split('-').reverse().join('/');
 const I=S.insumos;if(I&&I['BZ=F']){const v=I['BZ=F'],j=v.length-1-[...v].reverse().findIndex(x=>x!=null),j0=Math.max(0,j-63);$('#brt').innerHTML=`${nf(v[j],1)} US$/barril; ${v[j]>=v[j0]?'+':'−'}${nf(Math.abs(v[j]/v[j0]-1)*100,0)}% em 3 meses`}
 if(!A){$('#lg1').style.display='none';$('#lgn').textContent='Diesel e gasolina (ANP): a série está sendo baixada e entra na próxima atualização.';return}
 const ds=Object.keys(A).sort().filter(d=>d>='2019-01-01'),di=ds.map(d=>A[d].diesel_s10??null),ga=ds.map(d=>A[d].gasolina??null);
 const L=ds.length-1,y1=ds.findIndex(d=>d>=String(+ds[L].slice(0,4)-1)+ds[L].slice(4));
 const ch=(a)=>a[L]&&a[y1]?`${a[L]>=a[y1]?'+':'−'}${nf(Math.abs(a[L]/a[y1]-1)*100,0)}% em 12 meses`:'';
 $('#dsl').innerHTML=`${nf(di[L],2)} R$/litro na semana até ${dl(ds[L])}; ${ch(di)}`;$('#gsl').innerHTML=`${nf(ga[L],2)} R$/litro; ${ch(ga)}`;
 watch('#lg1',()=>chart($('#lg1 svg'),{xs:ds,unit:'R$ por litro',series:[{v:di,c:C1,w:2.2},{v:ga,c:C2}],nomean:1,yfmt:v=>nf(v,2),xlab:x=>x,tipf:i=>`<b>Semana até ${dl(ds[i])}</b><br>Diesel S10: ${di[i]!=null?nf(di[i],2):'—'} R$/l<br>Gasolina: ${ga[i]!=null?nf(ga[i],2):'—'} R$/l`}));
})();
/* ===== Resposta do produtor ===== */
(()=>{if(!$('#rp1'))return;const AR=S.area,y0=AR.yrs[0],ys=AR.yrs,af=AR.aform,KM={};S.kc.forEach(r=>{(KM[r[0].slice(0,4)]=KM[r[0].slice(0,4)]||[]).push(r[1])});
 const ny=y=>{const a=KM[String(y)];return a&&a.length>=10?a.reduce((s,v)=>s+v,0)/a.length:null};
 const idx=ys.map((y,i)=>i).filter(i=>af[i]!=null);const X=idx.map(i=>ys[i]),Va=idx.map(i=>af[i]),Vp=X.map(y=>ny(y-2));
 watch('#rp1',()=>chart($('#rp1 svg'),{xs:X,unit:'mil hectares de arábica em formação',bars:[{v:Va,c:C1}],series:[],nomean:1,yfmt:v=>nf(v),xlab:y=>String(y),tipf:i=>`<b>${X[i]}</b><br>Área em formação: ${nf(Va[i],1)} mil ha<br>NY em ${X[i]-2}: ${Vp[i]!=null?nf(Vp[i],0)+' US¢/lb':'—'}`}));
 const pr=X.map((_,i)=>[Va[i],Vp[i]]).filter(r=>r[0]!=null&&r[1]!=null),n=pr.length,ma=pr.reduce((s,r)=>s+r[0],0)/n,mb=pr.reduce((s,r)=>s+r[1],0)/n;
 const r=pr.reduce((s,q)=>s+(q[0]-ma)*(q[1]-mb),0)/Math.sqrt(pr.reduce((s,q)=>s+(q[0]-ma)**2,0)*pr.reduce((s,q)=>s+(q[1]-mb)**2,0));
 $('#rpt').innerHTML=`De ${X[0]} a ${X[X.length-1]}, a área de arábica em formação e o preço de NY 2 anos antes têm correlação de <b>${nf(r,2)}</b> (${n} anos; 1 seria andar junto sempre). ${r>0.3?'Preço alto costuma vir seguido de mais plantio.':'A relação é fraca: o plantio depende também de clima, crédito e custo da muda.'} Em ${X[X.length-1]}, há ${nf(Va[Va.length-1],0)} mil hectares em formação, que começam a produzir em ${X[X.length-1]+2}–${X[X.length-1]+3}.`;
})();

/* ---------- Café hoje: quatro respostas para o produtor (preço, caro/barato, por que mudou, o que o mercado discute) ---------- */
(()=>{try{
 const br=d=>d.slice(8,10)+'/'+d.slice(5,7),brY=d=>br(d)+'/'+d.slice(2,4),sgn=v=>v>0?'+':v<0?'−':'',ab=Math.abs,pf=(v,d=1)=>sgn(v)+nf(ab(v),d);
 const K=S.kcd,C=S.cepd,days=Object.keys(C).filter(d=>K[d]&&C[d][0]&&C[d][1]).sort();
 const CC=d=>COC[d]&&COC[d]['COC 01'],pt=(d,src)=>{const fx=C[d][0]/C[d][1],ny=K[d]*1.32276,p=src==='coc'&&CC(d)?CC(d):C[d][0],usd=p/fx;return {d,p,fx,ny,b:usd-ny,usd}};
 const back=(arr,end,n)=>{if(n===1)return arr[arr.length-2];const t=new Date(end+'T12:00:00');t.setDate(t.getDate()-n);const k=t.toISOString().slice(0,10);let r=arr[0];for(const d of arr){if(d<=k)r=d;else break}return r};
 const pctl=(a,v)=>a.filter(x=>x<v).length/a.length*100;
 let PER=7,SRC=COCK.length?'coc':'cep';const SN=()=>SRC==='coc'?'Cocatrel COC 01':'Cepea';
 const tog=(id,fn)=>document.querySelectorAll(id+' [data-v]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll(id+' [data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)}));
 const SM=S.reg.r['Sul de Minas (média das cidades)'];let cvI=SM.length-1;while(cvI>0&&!(SM[cvI]&&SM[cvI][2]))cvI--;const CV=SM[cvI][2],CT=SM[cvI][3],CVY=S.reg.yrs[cvI];
 // Cepea em reais de hoje (IPCA), para a régua da história
 const IP=S.ipca||{},ipk=Object.keys(IP).sort(),ipL=IP[last(ipk)];
 const real=d=>{const m=d.slice(0,4)+d.slice(5,7);return IP[m]?C[d][0]*ipL/IP[m]:C[d][0]};
 const REAL=days.map(real);

 /* bloco 1: preço de hoje */
 function preco(){
  const arr=SRC==='coc'?days.filter(d=>CC(d)):days;
  // o número grande usa o último preço publicado, mesmo que o Cepea do dia ainda não tenha saído
  const arrP=SRC==='coc'?COCK.filter(d=>CC(d)):days,e=last(arrP),z={d:e,p:SRC==='coc'?CC(e):C[e][0]},pp=d=>({d,p:SRC==='coc'?CC(d):C[d][0]});
  const E=window.__cocest,hasE=SRC==='coc'&&E&&E.L===e;let est='';
  const vs=(hasE?(()=>{const v=E.e-z.p;return `<div class="mc ${v>0?'up':v<0?'dn':'fl'}">Hoje (estimado)<b>${pf(v,0)} R$</b><small>${pf(v/z.p*100)}% · ${nf(E.lo)} a ${nf(E.hi)} R$/sc</small></div>`})():'')+[[1,`No dia ${br(e)}`],[7,'Na semana'],[30,'Em 30 dias'],[365,'Em 1 ano']].map(([n,l])=>{const b=pp(back(arrP,e,n)),v=z.p-b.p;return `<div class="mc ${v>0?'up':v<0?'dn':'fl'}">${l}<b>${pf(v,0)} R$</b><small>${pf((z.p/b.p-1)*100)}% · desde ${brY(b.d)}</small></div>`}).join('');
  if(hasE){const hB=new Date(Date.now()-3*3600e3).getUTCHours();
   est=`<p class="hest"><b>Hoje:</b> entre <b>${nf(E.lo)} e ${nf(E.hi)} R$/sc</b> (mais provável ${nf(E.e)}), pela bolsa e pelo dólar até agora. ${hB<14?'Ainda é cedo: a conta fica firme depois do fechamento de NY (15h30).':'A Cocatrel publica o preço oficial à noite.'} <a href="#cocest">Ver a conta</a></p>`}
  $('#hp1').innerHTML=`<div class="hbig"><b>${nf(z.p)} R$/sc</b><span>${SN()} em ${brY(e)}${SRC==='coc'?' (melhor bebida, sem ICMS)':' (indicador São Paulo)'}</span></div>${est}<div class="mom hv">${vs}</div>`;
  (window.__conf=window.__conf||{}).hoje={src:SRC,data:e,preco:z.p};
  const eC=last(arr);return {arr,e:eC,z:pt(eC,SRC),ultimo:{arr:arrP,e,z,pp}}}

 /* bloco 2: caro ou barato */
 function regua(P){
  const U=P.ultimo,zc=last(days),rv=real(zc),pr=pctl(REAL,rv),y1=back(U.arr,U.e,365),p1=U.pp(y1).p,mv=(U.z.p-CV)/U.z.p*100,mt=(U.z.p-CT)/U.z.p*100;
  const hi=pr>=80?'Alto':pr>=60?'Acima do normal':pr>=40?'Normal':pr>=20?'Abaixo do normal':'Baixo';
  const card=(t,big,txt,cl)=>`<div class="fc"><div class="t"><b>${t}</b></div><div class="d ${cl||''}">${big}</div><p>${txt}</p></div>`;
  $('#hp2').innerHTML=card('Na história',`${hi} na história`,`O Cepea de hoje (${nf(C[zc][0])} R$/sc), corrigido pela inflação, está acima de <b>${nf(pr,0)}%</b> dos dias desde ${days[0].slice(0,4)}.`)
   +card('Contra 1 ano atrás',`${pf((U.z.p/p1-1)*100,0)}%`,`${SN()}: ${nf(U.z.p)} R$/sc em ${brY(U.e)} contra ${nf(p1)} R$/sc em ${brY(y1)} (${pf(U.z.p-p1,0)} R$).`,U.z.p>=p1?'up':'dn')
   +card('Contra o custo',`margem de ${nf(mv,0)}%`,`Sobre o custo variável da Conab no Sul de Minas (${nf(CV)} R$/sc, ${CVY}). Sobre o custo total (${nf(CT)} R$/sc, com depreciação e terra): ${nf(mt,0)}%. <a href="#margem">Ver margem</a>`,mv>=0?'up':'dn');}

 /* bloco 3: por que mudou (conta exata) */
 function porque(P){
  const arr=P.arr,e=P.e,s=back(arr,e,PER),a=pt(s,SRC),z=P.z,rl=rolS(s,e);a.ny+=rl*1.32276;a.b-=rl*1.32276;/* mesma base de contrato nos dois dias */
  const fxm=(a.fx+z.fx)/2,um=(a.usd+z.usd)/2,dNY=(z.ny-a.ny)*fxm,dB=(z.b-a.b)*fxm,dFX=(z.fx-a.fx)*um,tot=z.p-a.p;
  const PL={1:'no último pregão',7:'na semana',30:'em 30 dias',90:'em 3 meses'}[PER];
  // é grande? mesma janela no Cepea desde 2010
  const n={1:1,7:5,30:21,90:63}[PER],D=days,ch=[];for(let i=n;i<D.length;i++)ch.push(ab(C[D[i]][0]/C[D[i-n]][0]-1)*100);
  const v=ab(tot/a.p*100),pm=100-pctl(ch,v),tam=pm<=10?'Variação grande':pm<=30?'Variação acima do normal':'Variação dentro do normal',un={1:'dos pregões',7:'das semanas',30:'dos meses',90:'dos trimestres'}[PER];
  const parts=[['a bolsa de NY',dNY],['o dólar',dFX],['o diferencial',dB]].sort((x,y)=>ab(y[1])-ab(x[1]));
  $('#hfr').innerHTML=`<b>${tot>0?'Subiu':tot<0?'Caiu':'Ficou igual'} ${nf(ab(tot))} R$ por saca ${PL}</b> (${pf(tot/a.p*100)}%). Quem mais mexeu: ${parts[0][0]} (${pf(parts[0][1],0)} R$).<br><b>${tam}</b> (${nf(pm,0)}% ${un} variaram mais que isso).`;
  const rows=[['Bolsa de NY',dNY,'var(--s1)',`de ${nf(K[s]+rl,1)} para ${nf(K[e],1)} US¢/lb${rl?' (mesmo contrato)':''}`],['Dólar',dFX,'var(--s2)',`de R$ ${nf(a.fx,2)} para R$ ${nf(z.fx,2)}`],['Diferencial',dB,'var(--s3)',`de ${pf(a.b,0)} para ${pf(z.b,0)} US$/sc (${pf(a.b/a.ny*100,1)}% → ${pf(z.b/z.ny*100,1)}%)`]];
  const mx=(()=>{let c=0,m=ab(tot);rows.forEach(p=>{m=Math.max(m,ab(c),ab(c+p[1]));c+=p[1]});return m})()*1.05||1;let acc=0;
  const row=(lab,from,to,c,txt,bold)=>{const L=Math.min(from,to),R=Math.max(from,to);return `<div class="r"><span>${bold?'<b>'+lab+'</b>':lab}<br><small style="color:var(--mute)">${txt}</small></span><div class="bar"><span class="z" style="left:50%"></span><i style="left:${(L+mx)/(2*mx)*100}%;width:${Math.max(.4,(R-L)/(2*mx)*100)}%;background:${c}"></i></div><b class="n">${pf(to-from,0)} R$/sc</b></div>`};
  let h='';rows.forEach(p=>{h+=row(p[0],acc,acc+p[1],p[2],p[3]);acc+=p[1]});h+=row('Variação total',0,tot,'var(--ink)',`${SN()}: ${nf(a.p)} → ${nf(z.p)} R$/sc (${brY(s)} → ${brY(e)})`,1);
  $('#hwf').innerHTML=h;
  (window.__conf=window.__conf||{}).porque={src:SRC,per:PER,ini:s,fim:e,nyIni:K[s],nyFim:K[e],pIni:a.p,pFim:z.p,tot,soma:dNY+dFX+dB};
  $('#hwn').innerHTML=`Conta exata, sem sobra: é só aritmética do preço (bolsa × dólar + diferencial), não é modelo. ${rl?`A bolsa trocou de contrato nesse período. No contrato antigo, NY fechou a ${nf(K[s],1)} em ${br(s)}; a conta usa o preço do contrato de agora no mesmo dia (${nf(K[s]+rl,1)}). `:''}NY em US$/saca = US¢/lb × 1,3228; dólar = o que o Cepea usa (Cepea em R$ ÷ Cepea em US$).${SRC==='coc'?' Cocatrel: COC 01 sem ICMS, publicado à noite.':''} ${FRESH('cepea').html} ${FRESH('ny').html}`}

 /* bloco 4: o que o mercado está discutindo. Os assuntos são os que aparecem nas análises de mercado (Reuters, Barchart, Cepea,
    corretoras); entram no máximo 4, os que mais fugiram do normal nos últimos 30 dias, medido no histórico de cada dado. */
 function mercado(){
  const e=last(days),t0=(n=>{const t=new Date(e+'T12:00:00');t.setDate(t.getDate()-n);return t.toISOString().slice(0,10)})(30),T=[];
  const add=(o)=>T.push(o);
  // estoque certificado
  {const O=S.iceo,ks=Object.keys(O).sort(),tt=k=>Object.values(O[k]).reduce((x,y)=>x+y,0),kz=last(ks),k0=ks.filter(k=>k<=t0).pop()||ks[0],v1=tt(kz),v0=tt(k0),c=(v1/v0-1)*100;
   const H=S.iceh.map(r=>r[1]),mc=H.slice(1).map((v,i)=>ab(v/H[i]-1)*100),lv=pctl(H,v1);
   add({k:'ice',t:'Estoque certificado da bolsa',sc:pctl(mc,ab(c)),dir:c>5?-1:c<-5?1:0,
    fala:c>5?'Café entrando nos armazéns da bolsa: o mercado lê como mais oferta disponível e pesa no preço.':c<-5?'Café saindo dos armazéns da bolsa: o mercado lê como aperto e sustenta o preço.':'Estoque da bolsa quase parado.',
    dado:`${nf(v1/1000,0)} mil sacas em ${br(kz)}, ${pf(c,0)}% desde ${br(k0)}. Em ${nf(100-lv,0)}% dos meses desde ${S.iceh[0][0].slice(0,4)} o estoque foi maior que isso.`,
    hist:(()=>{const kc=Object.fromEntries(S.kc),q=S.iceh.filter(r=>r[0]>='201601'&&r[1]&&kc[r[0]]),c=CORR(q.map(r=>r[1]),q.map(r=>kc[r[0]]));return `Mês a mês desde 2016, o nível do estoque e o da bolsa têm correlação de ${sgn2(c)}${c<-0.5?': andam em sentidos opostos':''} (−1 = sempre opostos, 0 = sem relação).`})()+' Para os 12 meses seguintes, estoque subindo não indicou queda no teste de 2001–2026.',fr:'ice'})}
  // safra (estimativas novas)
  {const HN={C:'Conab',U:'USDA',S:'StoneX'},rv=S.revs.filter(r=>r.d>t0).map(r=>{const p=S.revs.filter(x=>x.h===r.h&&x.c===r.c&&x.d<r.d).pop();return {...r,ch:p?(r.v/p.v-1)*100:null}});
   const SF=S.casas.safra.filter(r=>r[4]),ny=SF.length?SF.map(r=>r[2]).sort().pop():null,nx=ny?SF.filter(r=>r[2]===ny):[],cur=ny?SF.filter(r=>r[2]<ny):[];
   let it=rv.map(r=>`${HN[r.h]||r.h} ${br(r.d)}: safra ${r.c} em ${nf(r.v,1)} mi sc${r.ch!=null?` (${pf(r.ch)}%)`:''}`),dir=-Math.sign(rv.reduce((t,r)=>t+(r.ch||0),0)),sc=rv.length?60+Math.min(30,Math.max(...rv.map(r=>ab(r.ch||0)))*10):0,f='';
   if(nx.length&&cur.length){const a=last(nx),b=cur.filter(r=>r[1]===a[1]).pop()||last(cur),d=(a[4]/b[4]-1)*100;
    if(a[0]>t0){sc=Math.max(sc,ab(d)>=3?90:60);if(ab(d)>=3)dir=d<0?1:-1}
    it.unshift(`${a[1]} (${br(a[0])}): arábica ${a[2]} em ${nf(a[4],1)} mi sc, ${pf(d,0)}% contra ${nf(b[4],1)} mi de ${b[2]}`);
    f=d<-3?`A bolsa já negocia a safra ${a[2]}: se ela vier menor que a atual, o mercado sustenta o preço mesmo com a safra de ${b[2]} já colhida.`:d>3?`A safra ${a[2]} maior que a atual pesa no preço.`:''}
   if(it.length)add({k:'casas',t:'Tamanho da safra do Brasil',sc,dir,why:'estimativa nova de safra nos últimos 30 dias.',fala:f||'Revisões de safra do Brasil: corte sustenta o preço, aumento pesa.',dado:it.slice(0,3).join('<br>'),
    hist:'Revisão da safra do Brasil é o fato que mais vira o mercado ao longo do ano; os palpites das casas mudam junto com ela (24 análises de 2021 a 2026).',fr:'casas'})}
  // chuva
  {const mo=new Date(e+'T12:00:00').getMonth(),wet=mo>=9||mo<=2,reg=[['Três Pontas','Sul de Minas'],['Patrocínio','Cerrado'],['Manhuaçu','Matas']];
   const q=reg.map(([c,n])=>{const x=S.clima[c],nm=x.norm[mo]/30.4;return {n,p30:x.obs[3]/(nm*30.4)*100,f14:x.det?x.det.ec.reduce((a,b)=>a+b,0)/(nm*14)*100:null}});
   const m30=q.reduce((t,r)=>t+r.p30,0)/q.length,fq=q.filter(r=>r.f14!=null),f14=fq.length?fq.reduce((t,r)=>t+r.f14,0)/fq.length:null;
   const sc=wet?Math.min(100,Math.max(ab(m30-100),f14!=null?Math.max(0,100-f14):0)*1.5):0,dir=!wet?0:(m30<60||(f14!=null&&f14<50))?1:m30>140?-1:0;
   add({k:'clima',t:'Chuva para a safra que vem',sc,dir,why:'chuva ou previsão longe do normal na época de encher o grão.',fala:dir>0?(m30<60?'Pouca chuva na época de encher o grão: o mercado põe prêmio de risco para a próxima safra.':`Chuva dos últimos 30 dias perto do normal, mas a previsão de 14 dias está fraca (${nf(f14,0)}% do normal): o mercado põe prêmio de risco para a próxima safra.`):dir<0?'Muita chuva: bom para o grão, tira o prêmio de risco (excesso também preocupa por doença e luminosidade).':'Chuva perto do normal: o mercado vê a próxima safra bem encaminhada.',
    dado:q.map(r=>`${r.n}: ${nf(r.p30,0)}% do normal em 30 dias`).join(' · ')+(f14!=null?`<br>Previsão de 14 dias (ECMWF): ${nf(f14,0)}% do normal`:''),
    hist:'Chuva já observada quase sempre já está no preço quando sai o dado. No histórico desde 1990, só desastre mexe forte: 14 dias ou mais sem chuva no verão, ou geada.',fr:'clima'})}
  // exportação
  {const X=S.comex,z=last(X),vol=r=>r[1]+r[3]*2.6+r[4]*1.19,yo=r=>{const y=X.find(q=>q[0]===(+r[0].slice(0,4)-1)+r[0].slice(4));return y?(vol(r)/vol(y)-1)*100:null};
   const all=X.map(yo).filter(v=>v!=null).map(ab),d=yo(z)||0;
   add({k:'comex',t:'Exportação do Brasil',sc:pctl(all,ab(d)),dir:d>10?-1:d<-10?1:0,fala:d>10?'Embarque forte: o mercado lê como café do Brasil chegando aos compradores, pesa no preço.':d<-10?'Embarque fraco: o Brasil segurando café sustenta o preço.':'Embarque perto do ano anterior.',
    dado:`${nf(vol(z)/1000,2)} mi sacas em ${ymLab(z[0])}, ${pf(d,0)}% sobre o mesmo mês do ano anterior (Comex Stat, verde + torrado + solúvel em sacas).`,
    hist:'No teste de 2001–2026, exportação rápida veio antes de alta, não de queda: embarque forte costuma ser sinal de procura. Use com cuidado.',fr:'comex'})}
  // fundos
  {const W=S.cotw||[];if(W.length>8){const z=last(W),a=W.filter(r=>r[0]<=t0).pop()||W[W.length-5],nz=z[1]-z[2],d=nz-(a[1]-a[2]),ch=W.slice(4).map((r,i)=>ab((r[1]-r[2])-(W[i][1]-W[i][2])));
   add({k:'cot',t:'Fundos na bolsa',sc:pctl(ch,ab(d)),dir:d>3?1:d<-3?-1:0,fala:d>3?'Fundos comprando: empurra o preço para cima enquanto dura.':d<-3?'Fundos vendendo: empurra o preço para baixo enquanto dura.':'Fundos quase parados. Em janeiro tem a compra anual dos fundos de índice (veja a agenda).',
    dado:`${pf(nz,1)} mil contratos líquidos comprados em ${br(z[0])} (${pf(d,1)} mil desde ${br(a[0])}).`,
    hist:'Fundos ampliam o movimento do mês (cerca de +3,4% em NY por 10 mil contratos comprados), mas não dizem para onde o preço vai depois (correlação com o mês seguinte: 0,15; teste de dez/2026).',fr:'cot'})}}
  // dólar
  {const fx=days.map(d=>C[d][0]/C[d][1]),n=21,ch=[];for(let i=n;i<fx.length;i++)ch.push(ab(fx[i]/fx[i-n]-1)*100);const dz=(last(fx)/fx[fx.length-1-n]-1)*100;
   add({k:'cepea',t:'Dólar',sc:pctl(ch,ab(dz)),dir:0,fala:dz>0?'Dólar subindo: o café em reais fica mais caro e o produtor vende mais.':'Dólar caindo: o café em reais encolhe e o produtor segura.',
    dado:`R$ ${nf(last(fx),2)} (${pf(dz)}% em 21 pregões).`,hist:(()=>{const kc=Object.fromEntries(S.kc),q=S.imf.filter(r=>r[0]>='201512'&&kc[r[0]]),d=f=>q.slice(1).map((r,i)=>f(r)/f(q[i])-1),c=CORR(d(r=>r[3]),d(r=>kc[r[0]]));return `Variação mês a mês desde 2016: correlação de ${sgn2(c)} entre o dólar e NY${Math.abs(c)<0.3?', ou seja, o dólar quase não explica a bolsa':''}.`})()+' Ele mexe direto no preço em reais: veja a barra "Dólar" acima.',fr:'cepea'})}
  // arábica x conilon
  {const Q=S.cep.filter(r=>r[2]).map(r=>[r[0],r[1]/r[2]]),q=last(Q),p=pctl(Q.map(x=>x[1]),q[1]);
   add({k:'conilon',t:'Arábica x conilon',sc:ab(p-50)*2,dir:p>75?-1:p<25?1:0,why:`a relação entre os dois cafés está mais longe do normal que em ${nf(ab(p-50)*2,0)}% dos meses.`,fala:p>75?'Arábica caro perto do conilon: a torrefação usa mais conilon na mistura.':p<25?'Arábica barato perto do conilon: a torrefação volta para o arábica.':'Relação normal entre os dois cafés.',
    dado:`1 saca de arábica vale ${nf(q[1],2)} sacas de conilon (Cepea, ${ymLab(q[0])}): acima de ${nf(p,0)}% dos meses desde ${Q[0][0].slice(0,4)}.`,
    hist:(()=>{const kc=Object.fromEntries(S.kc),q=S.imf.filter(r=>r[0]>='201512'&&kc[r[0]]),d=f=>q.slice(1).map((r,i)=>f(r)/f(q[i])-1),c=CORR(d(r=>r[2]),d(r=>kc[r[0]]));return `Variação mês a mês desde 2016: correlação de ${sgn2(c)} entre o robusta (OIC) e NY${c>0.5?': andam juntos':''}.`})(),fr:'conilon'})}
  const top=T.sort((a,b)=>b.sc-a.sc).slice(0,4),PU={1:['▲ mercado lê como alta','up'],[-1]:['▼ mercado lê como baixa','dn'],0:['■ sem lado claro','fl']};
  $('#hmk').innerHTML=top.map(f=>`<div class="fc"><div class="t"><b>${f.t}</b><span class="sg ${PU[f.dir][1]}">${PU[f.dir][0]}</span></div><p class="fl1">${f.fala}</p><p><b>O dado:</b> ${f.dado}</p><p><b>O que o histórico diz:</b> ${f.hist}</p><div class="fut">Por que está aqui: ${f.why||(f.sc>=99?'a mudança dos últimos 30 dias é das maiores do histórico deste dado.':`a mudança dos últimos 30 dias foi maior que ${nf(f.sc,0)}% das do histórico deste dado.`)}</div><div>${FRESH(f.fr).html}</div></div>`).join('');
 }

 /* bloco 5: próximos dados (da agenda da Visão geral) */
 function agenda(){const AG=window.__AG||[],hj=new Date(Date.now()-3*3600e3).toISOString().slice(0,10),fd=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d;
  const nx=AG.filter(r=>r[1]&&r[1]>=hj).slice(0,5);
  $('#hag').innerHTML=nx.length?`<table><thead><tr><th>Quando</th><th>O que sai</th><th>Sobe se</th><th>Cai se</th></tr></thead><tbody>`+nx.map(r=>`<tr><td><b>${fd(r[0])}</b></td><td><a href="${r[3]}">${r[2]}</a><br><small class="note">Esperado: ${r[4]}</small></td><td>${r[5]}</td><td>${r[6]}</td></tr>`).join('')+'</tbody></table>':'<p class="note">Sem datas cadastradas.</p>'}

 function render(){const P=preco();regua(P);porque(P)}
 tog('#hper',v=>{PER=+v;const P=preco();porque(P)});tog('#hsrc',v=>{SRC=v;render()});
 render();mercado();agenda();
 window.addEventListener('cocest',()=>preco());
}catch(err){console.warn('cafe hoje',err)}})();
/* ---------- Sazonalidade do mês e conta em teste ---------- */
(()=>{try{
 const br=d=>d.slice(8,10)+'/'+d.slice(5,7),brY=d=>br(d)+'/'+d.slice(2,4),sgn=v=>v>0?'+':v<0?'−':'',ab=Math.abs,pf=(v,d=1)=>sgn(v)+nf(ab(v),d);
 const K=S.kcd,C=S.cepd,days=Object.keys(C).filter(d=>K[d]&&C[d][0]&&C[d][1]).sort();
 const VG=(S.regp&&S.regp.Varginha&&S.regp.Varginha['Café Arábica Tipo 6 Duro Sc 60Kg'])||{};
 const CC=d=>COC[d]&&COC[d]['COC 01'],pt=(d,src)=>{const fx=C[d][0]/C[d][1],ny=K[d]*1.32276,p=src==='coc'&&CC(d)?CC(d):src==='var'&&VG[d]?VG[d]:C[d][0],usd=p/fx;return {d,p,fx,ny,b:usd-ny,usd}};
 const back=(arr,end,n)=>{if(n===1)return arr[arr.length-2];const t=new Date(end+'T12:00:00');t.setDate(t.getDate()-n);const k=t.toISOString().slice(0,10);let r=arr[0];for(const d of arr){if(d<=k)r=d;else break}return r};
 let PER=7,SRC=COCK.length?'coc':'cep';const SN=()=>SRC==='coc'?'Cocatrel COC 01':SRC==='var'?'Varginha':'Cepea';
 const tog=(id,fn)=>document.querySelectorAll(id+' [data-v]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll(id+' [data-v]').forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset.v)}));
/* conta da bolsa (em teste). Regressão (mínimos quadrados) feita aqui mesmo com os dados do painel: mensal desde 2016 e semanal desde 2025. */
 const ATR=(()=>{try{
  const ols=(X,Y)=>{const k=X[0].length+1,A=X.map(r=>[...r,1]),M=Array.from({length:k},()=>Array(k+1).fill(0));
   A.forEach((r,i)=>{for(let a=0;a<k;a++){for(let b=0;b<k;b++)M[a][b]+=r[a]*r[b];M[a][k]+=r[a]*Y[i]}});
   for(let c=0;c<k;c++){let p=c;for(let r=c+1;r<k;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];for(let r=0;r<k;r++){if(r===c)continue;const f=M[r][c]/M[c][c];for(let j=c;j<=k;j++)M[r][j]-=f*M[c][j]}}
   const b=M.map((r,i)=>r[k]/r[i]),pr=A.map(r=>r.reduce((t,v,j)=>t+v*b[j],0)),my=Y.reduce((a,c)=>a+c,0)/Y.length;
   const r2=1-Y.reduce((t,y,i)=>t+(y-pr[i])**2,0)/Y.reduce((t,y)=>t+(y-my)**2,0),hs=Y.map((y,i)=>Math.sign(y)===Math.sign(pr[i])?1:0),h12=hs.slice(-12);return {b,r2,n:Y.length,hit:hs.reduce((a,c)=>a+c,0)/hs.length*100,hit12:h12.reduce((a,c)=>a+c,0)/h12.length*100}};
  const pc=(a,b)=>(b/a-1)*100;
  // mensal
  const KM=Object.fromEntries(S.kc.map(r=>[r[0],r[1]])),CM=Object.fromEntries(S.cep.map(r=>[r[0],r])),IM=Object.fromEntries(S.iceh.map(r=>[r[0],r[1]])),FM=Object.fromEntries(S.cot.map(r=>[r[0],r[2]-r[3]]));
  const ms=Object.keys(KM).filter(m=>CM[m]&&IM[m]&&FM[m]!=null).sort(),Xm=[],Ym=[];
  ms.forEach((m,i)=>{if(!i)return;const a=CM[ms[i-1]],b=CM[m];if(!(a[2]&&b[2]&&a[3]&&b[3]))return;const ra=a[2]/(a[1]/a[3]),rb=b[2]/(b[1]/b[3]);Ym.push(pc(KM[ms[i-1]],KM[m]));Xm.push([pc(ra,rb),pc(IM[ms[i-1]],IM[m]),FM[m]-FM[ms[i-1]]])});
  const mo=ols(Xm,Ym);mo.ini=ms[0];
  // semanal (fundos semanais desde 2025)
  const W=S.cotw||[],ks=Object.keys(S.kcd).sort(),rk=Object.keys(S.cepr).sort(),ik=Object.keys(S.iceo).sort();
  const at=(keys,obj,d)=>{let v=null;for(const k of keys){if(k>d)break;v=obj[k]}return v};
  const itot=d=>{const o=at(ik,S.iceo,d);return o?Object.values(o).reduce((a,b)=>a+b,0):null};
  const Xw=[],Yw=[];for(let i=1;i<W.length;i++){const a=W[i-1][0],b=W[i][0],ka=at(ks,S.kcd,a),kb=at(ks,S.kcd,b),ra=at(rk,S.cepr,a),rb=at(rk,S.cepr,b),ia=itot(a),ib=itot(b);if(!(ka&&kb&&ra&&rb&&ia&&ib))continue;Yw.push(pc(ka+rolS(a,b),kb));Xw.push([pc(ra[1],rb[1]),pc(ia,ib),(W[i][1]-W[i][2])-(W[i-1][1]-W[i-1][2])])}
  const wk=Xw.length>30?ols(Xw,Yw):mo;wk.ini=W.length?W[0][0]:mo.ini;
  const cotAt=d=>{const r=W.filter(x=>x[0]<=d).pop();if(r)return [r[1]-r[2],r[0]];const m=S.cot.filter(x=>x[0]<=d.slice(0,4)+d.slice(5,7)).pop();return m?[m[2]-m[3],m[0]]:[null,null]};
  const x=(s,e)=>{const ra=at(rk,S.cepr,s),rb=at(rk,S.cepr,e),ia=itot(s),ib=itot(e),fa=cotAt(s),fb=cotAt(e);return [ra&&rb?pc(ra[1],rb[1]):0,ia&&ib?pc(ia,ib):0,fa[0]!=null&&fb[0]!=null?fb[0]-fa[0]:0]};
  return {mo,wk,x}}catch(err){console.warn(err);return null}})();
 window.ATR=ATR;
 // Em teste (Viés e trava): conta de pesos da bolsa. Sai do Café hoje até ter teste fora da amostra.
 {const box=$('#atrteste');if(box&&ATR){const e=last(days),s=back(days,e,7),XV=ATR.x(s,e),W=ATR.wk,M=ATR.mo,ex=W.b[0]*XV[0]+W.b[1]*XV[1]+W.b[2]*XV[2],kny=(K[e]/(K[s]+rolS(s,e))-1)*100;
  box.innerHTML=`<p><b>Em teste, não use para decidir.</b> Conta que tenta medir quanto conilon, estoque certificado e fundos mexem na bolsa (mínimos quadrados com os dados do painel). Na semana até ${br(e)} ela dizia ${pf(ex,1)}% e NY andou ${pf(kny,1)}%.</p><ul><li>Semanal (desde ${brY(W.ini)}, ${W.n} semanas): explica ${nf(W.r2*100,0)}% da variação dentro da amostra; acerta a direção em ${nf(W.hit,0)}% das semanas, ${nf(W.hit12,0)}% nas últimas 12.</li><li>Mensal (desde ${ymLab(M.ini)}, ${M.n} meses): explica ${nf(M.r2*100,0)}%; acerta a direção em ${nf(M.hit,0)}%, ${nf(M.hit12,0)}% nos últimos 12 meses.</li></ul><p class="note">Os números acima são dentro da amostra (os pesos foram medidos nos mesmos dados). Falta o teste fora da amostra, com os pesos medidos só no passado de cada semana. Enquanto ele não mostrar acerto bem acima de 50%, a conta fica aqui.</p>`}}
 // sazonalidade
 const SZ=S.seas.rows,cm=new Date().getMonth()+1,cur=SZ[cm-1],nx=SZ[cm%12];
 $('#szk').innerHTML=[[`${pf(cur[1])}%`,`Variação média do Cepea em ${MES[cm-1]} (subiu em ${cur[3]} de ${cur[4]} anos)`],[`${pf(cur[13],1)} p.p.`,`Diferencial em ${MES[cm-1]}: firmou em ${cur[15]} de ${cur[16]} anos`],[`${pf(nx[1])}%`,`Média do Cepea em ${MES[cm%12]} (subiu em ${nx[3]} de ${nx[4]} anos)`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 {let SV=0,SW=0;
  // séries diárias e mensais
  const KD=S.kcd,CDD=S.cepd,dk=Object.keys(CDD).sort().filter(d=>KD[d]!=null);
  const dval=d=>SV===0?CDD[d][0]:SV===1?KD[d]:(CDD[d][1]/(KD[d]*1.32276)-1)*100;
  const KM={};S.kc.forEach(r=>KM[r[0]]=r[1]);const mval=r=>SV===0?r[1]:SV===1?KM[r[0]]:(r[3]&&KM[r[0]]?(r[3]/(KM[r[0]]*1.32276)-1)*100:null);
  let mon={};const remon=()=>{mon={};S.cep.forEach(r=>{const v=mval(r);if(v!=null)mon[r[0]]=v})};
  const chgM=ym=>{const y=+ym.slice(0,4),m=+ym.slice(4),p=m===1?(y-1)+'12':y+String(m-1).padStart(2,'0');if(mon[ym]==null||mon[p]==null)return null;return SV===2?mon[ym]-mon[p]:(mon[ym]/mon[p]-1)*100};
  const YCOL=['#1f6feb','#e8702a','#17a673','#c0392b','#8e5bd0','#b58900'];
  const drawLines=()=>{const svg=$('#sz1 svg');const yN=+dk[dk.length-1].slice(0,4),ys=[];for(let y=yN;y>yN-6;y--)ys.push(y);
   const xs=[];for(let i=0;i<366;i++){const t=new Date(Date.UTC(2024,0,1+i));xs.push(String(t.getUTCMonth()+1).padStart(2,'0')+'-'+String(t.getUTCDate()).padStart(2,'0'))}
   const by={};dk.forEach(d=>{const y=+d.slice(0,4);if(y<yN-10)return;(by[y]=by[y]||{})[d.slice(5)]=dval(d)});
   const lastD=dk[dk.length-1];Object.keys(by).forEach(y=>{let pv=null;xs.forEach(x=>{if(by[y][x]!=null)pv=by[y][x];else if(pv!=null&&(y+'-'+x)<=lastD&&x!=='02-29')by[y][x]=pv})});
   const ser=ys.map((y,j)=>({v:xs.map(x=>by[y]&&by[y][x]!=null?by[y][x]:null),c:YCOL[j],w:j===0?3.2:1.6,n:String(y)}));
   const prev=[1,2,3,4,5].map(k=>yN-k),avg=xs.map(x=>{const v=prev.map(y=>by[y]&&by[y][x]).filter(v=>v!=null);return v.length>=3?v.reduce((a,b)=>a+b,0)/v.length:null});
   ser.push({v:avg,c:'var(--ink)',w:2,dash:1,n:`Média ${yN-5}–${yN-1}`});
   leg('#lgsz',ser.map(s=>[s.c,s.n,s.dash]));
   const MSs=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
   chart(svg,{xs,series:ser.map(s=>({v:s.v,c:s.c,w:s.w,dash:s.dash,connect:1})),unit:SV===0?'Cepea, R$ por saca':SV===1?'NY 1º vencimento, US¢/lb':'Diferencial: Cepea em dólar sobre NY, %',yfmt:x=>nf(x,0)+(SV===2?'%':''),xlab:(x,i)=>x.slice(3)==='01'?MSs[+x.slice(0,2)-1]:'',xevery:1,timeAxis:false,nomean:1,zero:SV===2,ymin:SV===2?undefined:Math.min(...ser.flatMap(s=>s.v).filter(v=>v!=null))*0.95,
    tipf:i=>`<b>${xs[i].slice(3)}/${MSs[+xs[i].slice(0,2)-1]}</b><br>`+ser.map(s=>`${s.n}: ${s.v[i]==null?'—':nf(s.v[i],SV===2?1:0)}`).join('<br>')});
   $('#szl').innerHTML=`Cada linha é um ano no calendário, de janeiro a dezembro: dá para ver em que época o preço costuma subir ou cair e como este ano se compara. A linha preta tracejada é a <b>média dos 5 anos anteriores</b>, dia a dia, ${SV===2?'em % de diferencial':'no valor do preço (nominal, sem descontar inflação)'}.`};
  const drawHeat=()=>{const svg=$('#sz1 svg'),W=svg.clientWidth;if(!W)return;remon();const yN=+S.cep[S.cep.length-1][0].slice(0,4),Y0=Math.max(2001,yN-15),yrs=[];for(let y=yN;y>=Y0;y--)yrs.push(y);
   const cell=(y,m)=>chgM(y+String(m).padStart(2,'0'));const curYm=S.cep[S.cep.length-1][0];
   const av=(a,b)=>[...Array(12)].map((_,m)=>{const v=[];for(let y=a;y<=b;y++){const x=cell(y,m+1);if(x!=null&&(y+String(m+1).padStart(2,'0'))!==curYm)v.push(x)}return v.length?v.reduce((p,q)=>p+q,0)/v.length:null});
   const rows=[[`Média ${yN-5}–${yN-1}`,av(yN-5,yN-1)],[`Média ${Y0}–${yN-1}`,av(Y0,yN-1)],...yrs.map(y=>[String(y),[...Array(12)].map((_,m)=>cell(y,m+1))])];
   const all=rows.flatMap(r=>r[1]).filter(v=>v!=null),mx=Math.max(...all.map(Math.abs))*0.6||1;
   const m={l:132,r:8,t:26,b:8},cw=(W-m.l-m.r)/12,ch=22,H=m.t+m.b+rows.length*ch+6;svg.parentNode.style.height=H+'px';
   const col=v=>{if(v==null)return 'var(--panel)';const a=Math.min(1,Math.abs(v)/mx);return v>=0?`rgba(23,150,70,${0.1+0.6*a})`:`rgba(215,45,35,${0.1+0.6*a})`};
   const MSs=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];let h='';
   MSs.forEach((n,i)=>h+=`<text class="ax" x="${m.l+cw*(i+.5)}" y="16" text-anchor="middle" style="font-weight:700">${n}</text>`);
   rows.forEach((r,j)=>{const y=m.t+j*ch+(j>=2?6:0);h+=`<text class="ax" x="${m.l-8}" y="${y+15}" text-anchor="end" style="${j<2?'font-weight:700':''}">${r[0]}</text>`;
    r[1].forEach((v,i)=>{h+=`<rect x="${m.l+cw*i+1}" y="${y+1}" width="${cw-2}" height="${ch-2}" rx="3" fill="${col(v)}"/><text x="${m.l+cw*(i+.5)}" y="${y+15}" text-anchor="middle" style="font-size:12px;fill:#1d1d1b;stroke:none">${v==null?'':(v>0?'+':v<0?'−':'')+nf(Math.abs(v),1)}</text>`})});
   svg.innerHTML=h;leg('#lgsz',[['rgba(23,140,70,.85)',SV===2?'Diferencial firmou no mês':'Subiu no mês'],['rgba(200,40,30,.85)',SV===2?'Diferencial afrouxou no mês':'Caiu no mês']]);
   $('#szl').innerHTML=`Cada célula é a <b>variação ${SV===2?'do diferencial em pontos percentuais':'percentual'} da média do mês contra a média do mês anterior</b> (${SV===0?'Cepea em R$, nominal':SV===1?'NY em US¢/lb':'Cepea em dólar sobre NY'}). Verde = subiu, vermelho = caiu; quanto mais forte a cor, maior a variação. As duas primeiras linhas são médias: dos últimos 5 anos e do período todo. O mês atual ainda está aberto.`};
  const drawSum=()=>{const svg=$('#sz1 svg'),W=svg.clientWidth,H=340;svg.parentNode.style.height=H+'px';if(!W)return;const o=[1,7,13][SV],pp=SV===2,u=pp?' p.p.':'%';
  const med=SZ.map(r=>r[o+1]),lo=SZ.map(r=>r[o+4]),hi=SZ.map(r=>r[o+5]),up=SZ.map(r=>r[o+2]),n=SZ.map(r=>r[o+3]);
  const m={l:46,r:12,t:58,b:28},vals=lo.concat(hi).filter(x=>x!=null);let y0=Math.min(0,...vals),y1=Math.max(0,...vals);const stp=niceStep(y1-y0);y0=Math.floor(y0/stp)*stp;y1=Math.ceil(y1/stp)*stp;
  const bw=(W-m.l-m.r)/12,X=i=>m.l+bw*(i+.5),Y=v=>m.t+(H-m.t-m.b)*(1-(v-y0)/(y1-y0));let h='';
  h+=`<text class="ax" x="4" y="12" style="font-weight:700">${pp?'Diferencial: variação no mês, pontos percentuais':'Variação no mês, %'}</text><text class="ax" x="4" y="28">Em cima: em quantos anos ${pp?'o diferencial firmou':'o preço subiu'} naquele mês</text>`;
  h+=`<rect x="${X(cm-1)-bw/2}" y="${m.t-18}" width="${bw}" height="${H-m.t-m.b+18}" fill="var(--panel)"/>`;
  for(let v=y0;v<=y1+1e-9;v+=stp)h+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-9?'stroke-width="1.2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${nf(v,0)}${pp?'':'%'}</text>`;
  SZ.forEach((r,i)=>{const sh=up[i]/n[i],c=med[i]>(pp?0.05:0.3)?'#17703f':med[i]<-(pp?0.05:0.3)?'#b0281a':'var(--mute)',tc=sh>=.6?'#17703f':sh<=.4?'#b0281a':'var(--mute)';
   h+=`<text x="${X(i)}" y="${m.t-6}" text-anchor="middle" style="font-size:12px;font-weight:700;fill:${tc}">${up[i]}/${n[i]}</text>`;
   h+=`<line x1="${X(i)}" x2="${X(i)}" y1="${Y(lo[i])}" y2="${Y(hi[i])}" stroke="${c}" stroke-opacity=".35" stroke-width="${Math.min(14,bw*.35)}" stroke-linecap="round"/>`;
   h+=`<circle cx="${X(i)}" cy="${Y(med[i])}" r="6" fill="${c}" stroke="var(--bg)" stroke-width="2"/>`;
   h+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle" ${i===cm-1?'style="font-weight:800"':''}>${MES[i]}</text>`});
  h+=`<rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${H}" fill="transparent" class="hit"/>`;svg.innerHTML=h;
  svg.querySelector('.hit').addEventListener('pointermove',ev=>{const rc=svg.getBoundingClientRect(),i=Math.max(0,Math.min(11,Math.floor((ev.clientX-rc.left-m.l)/bw))),r=SZ[i];showTip(ev,`<b>${MES[i]} (de ${MES[(i+11)%12]} para ${MES[i]})</b><br>Mediana: ${pf(med[i],pp?2:1)}${u}<br>6 em cada 10 anos: de ${pf(lo[i],pp?2:1)} a ${pf(hi[i],pp?2:1)}${u}<br>${pp?'Firmou':'Subiu'} em ${up[i]} de ${n[i]} anos`)});
  svg.querySelector('.hit').addEventListener('pointerleave',hideTip);
  leg('#lgsz',[]);$('#szl').innerHTML=`Cada bolinha é a <b>mediana da variação ${pp?'do diferencial, em pontos percentuais,':'percentual'} de um mês para o seguinte</b> (verde = sobe, vermelho = cai). A barra clara vai do 20º ao 80º percentil dessa variação: em 6 de cada 10 anos a variação ficou dentro dela. O número em cima é em quantos anos ${pp?'o diferencial firmou':'o preço subiu'}. O mês atual está destacado.`;};
  const drawSZ=()=>{const svg=$('#sz1 svg');if(SW!==1)svg.parentNode.style.height=SW===2?'340px':'420px';[drawLines,drawHeat,drawSum][SW]()};
  watch('#sz1',drawSZ);group('szv',x=>{SV=+x;drawSZ()});group('szw',x=>{SW=+x;drawSZ()});}
 $('#szt').innerHTML=`<thead><tr><th>Mês</th><th class="n">Cepea R$, média</th><th class="n">Anos de alta</th><th class="n">Faixa comum: variação %, 20º a 80º percentil (6 em 10 anos)</th><th class="n">NY, média</th><th class="n">Anos de alta</th><th class="n">Diferencial, p.p.</th><th class="n">Anos firmando</th></tr></thead><tbody>${SZ.map((r,i)=>`<tr${i===cm-1?' class="cur"':''}><td${i===cm-1?' class="cur"':''}>${MES[i]}${i===cm-1?' (agora)':''}</td><td class="n">${pf(r[1])}%</td><td class="n">${r[3]}/${r[4]}</td><td class="n">${pf(r[5])}% a ${pf(r[6])}%</td><td class="n">${pf(r[7])}%</td><td class="n">${r[9]}/${r[10]}</td><td class="n">${pf(r[13],2)}</td><td class="n">${r[15]}/${r[16]}</td></tr>`).join('')}</tbody>`;
 $('#szn').textContent=`Fonte: Cepea/Esalq (indicador do arábica, médias mensais, ${S.seas.src.replace('; até','; meses completos até')}) e ICE (via Yahoo Finance). Valores em reais sem descontar a inflação, que soma cerca de 0,4% ao mês à média. Diferencial = Cepea em dólar sobre NY em dólar por saca, em pontos percentuais.`;
}catch(err){console.error('Café hoje',err)}})();
/* ferramentas para o produtor: calculadora de ofertas, minha margem, abertura do custo, quanto vale entender o preço */
try{(()=>{const K=1.32276,$=s=>document.querySelector(s),num=id=>{const v=parseFloat(String($(id).value).replace('%','').replace(',','.'));return isNaN(v)?null:v},R=v=>v==null?'—':nf(v)+' R$/sc',R2=v=>v==null?'—':nf(v,2);
 const dk=KCDK.length?KCDK[KCDK.length-1]:null,kc=dk?KCD[dk]:null,fx=dk?fxOn(dk):null;
 const VR=regSer('Varginha'),vAt=d=>{let x=null;VR.forEach(r=>{if(r[0]<=d)x=r});return x};
 const CK=Object.keys(CEPD).sort(),cAt=d=>{let x=null;for(const k of CK){if(k>d)break;x=k}return x?[x,CEPD[x][0]]:null};
 const vL=VR.length?VR[VR.length-1]:null,cL=CK.length?[CK[CK.length-1],CEPD[CK[CK.length-1]][0]]:null;
 const difOf=r=>{if(!r)return null;const n=nyRS(r[0]);return n?[r[1]-n,(r[1]/n-1)*100,r[0]]:null};
 const dV=difOf(vL),dC=difOf(cL),cK=cocL('COC 01'),dK=(r=>{if(!r)return null;const n=nyC(r[0]);return n?[r[1]-n,(r[1]/n-1)*100,r[0]]:null})(cK);
 // histórico do diferencial da Cocatrel COC 01 sobre a bolsa, para comparar ofertas
 const HDR=COCK.filter(d=>COC[d]['COC 01']&&nyRS(d)).map(d=>{const n=nyRS(d),p=COC[d]['COC 01'];return [d,p-n,(p/n-1)*100]});
 const pctl=(a,v)=>a.filter(x=>x<=v).length/a.length*100,qq=(a,p)=>{const v=a.slice().sort((x,y)=>x-y);return v[Math.min(v.length-1,Math.floor(p*v.length))]};
 /* 1. calculadora de ofertas */
 if($('#ofertas')){
  // bolsa e dólar: sempre a última atualização (e ao vivo no site do GitHub); o valor digitado não apaga a última atualização, que fica visível com "usar"
  const hmd=t=>{const d=new Date((t-3*3600)*1000);return `${String(d.getUTCDate()).padStart(2,'0')}/${String(d.getUTCMonth()+1).padStart(2,'0')} às ${String(d.getUTCHours()).padStart(2,'0')}h${String(d.getUTCMinutes()).padStart(2,'0')}`};
  const AO=S.aov||{},AK=AO.ref&&AO.kc&&AO.kc[AO.ref];
  const LK=AK&&AK.p?{p:AK.p,t:AK.t,n:`Contrato ${window.codMes?codMes(AO.ref):AO.ref} (o que a Cocatrel usa)`}:kc!=null?{p:kc,n:`1º vencimento, fechamento de ${dLab(dk)}`}:null;
  const LF=AO.fx&&AO.fx.p?{p:AO.fx.p,t:AO.fx.t,src:'Yahoo Finance'}:fx!=null?{p:fx,src:`${fxSrc(dk)}, ${dLab(dk)}`}:null;
  const ed={k:0,f:0};
  const showL=()=>{[['k','#ofk','#ofkn',LK,2],['f','#off','#offn',LF,4]].forEach(([w,inp,nt,L,dc])=>{if(!L)return;if(!ed[w])$(inp).value=L.p.toFixed(dc);
   $(nt).innerHTML=`<b>Última atualização:</b> ${w==='f'?'R$ ':''}${nf(L.p,dc)}${L.t?` (${hmd(L.t)}${L.src?', '+L.src:''})`:L.src?` (${L.src})`:''}${w==='k'?'. '+L.n:''}${ed[w]?`<br>No campo: o valor que você digitou. <a href="#ofertas" data-u="${w}">usar a última atualização</a>`:''}`;
   const a=$(nt).querySelector('[data-u]');if(a)a.onclick=e=>{e.preventDefault();ed[w]=0;showL();run()}})};
  $('#ofk').addEventListener('input',e=>{if(e.isTrusted&&!ed.k){ed.k=1;showL()}});$('#off').addEventListener('input',e=>{if(e.isTrusted&&!ed.f){ed.f=1;showL()}});
  const d0=dK||dC;if(d0){$('#ofd').value=String(Math.round(d0[0]));$('#ofdn').textContent=`Padrão: ${dK?'Cocatrel COC 01':'Cepea'} no último preço publicado, ${dLab(d0[2])} (${d0[0]>=0?'+':'−'}${nf(Math.abs(d0[0]))} R$/sc, ${nf(d0[1],1)}% sobre a bolsa)`}
  const CE=window.__cocest;if(CE&&CE.e){$('#ofo').value=Math.round(CE.e);$('#ofon').textContent=`Exemplo: a estimativa da Cocatrel COC 01 de hoje (${nf(CE.e)} R$/sc). Usa a bolsa e o dólar preenchidos ao lado.`}else if(cK)$('#ofo').value=Math.round(cK[1]);else if(vL)$('#ofo').value=Math.round(vL[1]);else if(cL)$('#ofo').value=Math.round(cL[1]);
  let lastU='rs';
  const run=()=>{const k=num('#ofk'),f=num('#off'),u=$('#ofu').value;let d=num('#ofd');
   if(k==null||f==null){$('#ofr').textContent='Preencha a bolsa e o dólar';return}
   const usd=k*K,b=usd*f;
   if(u!==lastU&&d!=null){d=u==='pc'?d/b*100:d*b/100;$('#ofd').value=u==='pc'?d.toFixed(1).replace('.',',')+'%':String(Math.round(d));lastU=u}
   const dr=d==null?0:(u==='pc'?b*d/100:d),p=b+dr;
   $('#ofr').innerHTML=`${nf(p)} <small>R$ por saca</small>`;
   $('#ofs').innerHTML=`<li>Bolsa em dólar por saca: ${nf(k,2)} ¢/lb × 132,28 lb ÷ 100 = <b>US$ ${nf(usd,2)}</b></li><li>Em reais: US$ ${nf(usd,2)} × R$ ${nf(f,4)} = <b>${nf(b)} R$/sc</b></li><li>Diferencial: ${dr>=0?'+':'−'} ${nf(Math.abs(dr))} R$/sc${u==='pc'?` (${nf(d,1)}% da bolsa)`:` (${nf(dr/b*100,1)}% da bolsa)`}</li><li>Preço da saca: <b>${nf(p)} R$/sc</b>. Cada 10 ¢/lb a mais na bolsa somam ${nf(10*K*f)} R$/sc; cada 10 centavos a mais no dólar somam ${nf(usd*0.1)} R$/sc.</li>`;
   const o=num('#ofo');if(o==null){$('#ofr2').textContent='';return}
   const od=o-b,op=od/b*100;
   $('#ofr2').innerHTML=`${od>=0?'+':'−'}${nf(Math.abs(od))} <small>R$/sc de diferencial (${op>=0?'+':'−'}${nf(Math.abs(op),1)}% sobre a bolsa)</small>`;
   $('#ofs2').innerHTML=`<li>Bolsa em reais (com os números ao lado): ${nf(b)} R$/sc</li><li>Oferta ${nf(o)} − bolsa ${nf(b)} = <b>${od>=0?'+':'−'}${nf(Math.abs(od))} R$/sc</b></li>`;
   const ref=[];if(dK)ref.push(['Cocatrel COC 01',dK]);if(dC)ref.push(['Cepea (São Paulo)',dC]);
   $('#ofc').innerHTML=ref.length?'<b>Comparando com o diferencial do mercado:</b><br>'+ref.map(([n,x])=>{const g=op-x[1],gr=g/100*b;return `${n} em ${dLab(x[2])}: ${nf(x[1],1)}% sobre a bolsa. Sua oferta está <span class="tag ${Math.abs(g)<1?'fl':g>0?'up':'dn'}">${Math.abs(g)<1?'parecida':(g>0?'acima':'abaixo')}</span>${Math.abs(g)<1?'':` em ${nf(Math.abs(g),1)} ponto percentual (≈ ${nf(Math.abs(gr))} R$/sc)`}.`}).join('<br>')+'<br><small>Diferença de qualidade (bebida, peneira, defeitos) explica parte disso.</small>':'';
   if(HDR.length>60){const sn=(v,d=0)=>(v<0?'−':v>0?'+':'')+nf(Math.abs(v),d),R$=HDR.map(r=>r[1]),P=HDR.map(r=>r[2]),m=new Date().getMonth()+1,PM=HDR.filter(r=>+r[0].slice(5,7)===m).map(r=>r[2]),y0=HDR[0][0],yl=HDR.filter(r=>r[0]>=HDR[HDR.length-1][0].replace(/^\d{4}/,y=>y-1)),RY=yl.map(r=>r[1]),pR=pctl(R$,od),pP=pctl(P,op),lv=v=>v<=20?'bem abaixo do normal (oferta fraca)':v<=40?'um pouco abaixo do normal':v<60?'normal':v<80?'um pouco acima do normal':'bem acima do normal (oferta boa)';
    $('#ofc').innerHTML+=`<div style="margin-top:10px"><b>E contra o histórico da Cocatrel (COC 01 desde ${dLab(y0)}/${y0.slice(0,4)}, ${HDR.length} dias):</b><div class="scroll"><table><thead><tr><th>Medida</th><th class="n">Sua oferta</th><th class="n">Mediana</th><th class="n">Faixa 20–80%</th><th class="n">Percentil</th></tr></thead><tbody>
    <tr><td><b>%</b>, todos os dias</td><td class="n">${op>=0?'+':'−'}${nf(Math.abs(op),1)}%</td><td class="n">${sn(qq(P,.5),1)}%</td><td class="n">${sn(qq(P,.2),1)}% a ${sn(qq(P,.8),1)}%</td><td class="n"><b>${nf(pP)}</b></td></tr>
    ${PM.length>20?`<tr><td><b>%</b>, só ${MES[m-1]}</td><td class="n">${op>=0?'+':'−'}${nf(Math.abs(op),1)}%</td><td class="n">${sn(qq(PM,.5),1)}%</td><td class="n">${sn(qq(PM,.2),1)}% a ${sn(qq(PM,.8),1)}%</td><td class="n"><b>${nf(pctl(PM,op))}</b></td></tr>`:''}
    <tr><td><b>R$/sc</b>, todos os dias</td><td class="n">${od>=0?'+':'−'}${nf(Math.abs(od))}</td><td class="n">${sn(qq(R$,.5))}</td><td class="n">${sn(qq(R$,.2))} a ${sn(qq(R$,.8))}</td><td class="n"><b>${nf(pR)}</b></td></tr>
    <tr><td><b>R$/sc</b>, últimos 12 meses</td><td class="n">${od>=0?'+':'−'}${nf(Math.abs(od))}</td><td class="n">${sn(qq(RY,.5))}</td><td class="n">${sn(qq(RY,.2))} a ${sn(qq(RY,.8))}</td><td class="n"><b>${nf(pctl(RY,od))}</b></td></tr></tbody></table></div>
    <p>Em %, a oferta está <b>${lv(pP)}</b> (percentil ${nf(pP)}: ${nf(pP)}% dos dias desde 2021 tiveram diferencial igual ou pior). <b>Por que olhar em %:</b> o diferencial em reais cresce junto com o preço. Com a bolsa a 1.100 R$/sc (2023), 15% de desconto eram 165 R$; com a bolsa a 2.700 R$/sc (2025), os mesmos 15% eram 405 R$. Em reais, quase toda oferta de hoje parece "ruim" contra 2021–2023 só porque o café ficou mais caro. Em %, dá para comparar épocas diferentes. Em R$, compare só com o último ano.</p></div>`}};
  ['#ofk','#off','#ofd','#ofo'].forEach(id=>$(id).addEventListener('input',run));$('#ofu').addEventListener('change',run);
  $('#ofd').addEventListener('blur',()=>{const d=num('#ofd');if(d!=null&&$('#ofu').value==='pc')$('#ofd').value=d.toFixed(1).replace('.',',')+'%'});
  showL();run();
  const liveO=async()=>{let ok=0;
   try{const r=await fetch('aovivo.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const a=await r.json(),k=a.kc&&a.kc[AO.ref];if(LK&&LK.t&&k&&k.p&&a.ref===AO.ref){LK.p=k.p;LK.t=k.t;ok=1}if(LF&&a.fx&&a.fx.p&&(!LF.t||a.fx.t>LF.t)){Object.assign(LF,{p:a.fx.p,t:a.fx.t,src:'Yahoo Finance'});ok=1}}}catch(e){}
   try{const r=await fetch('https://economia.awesomeapi.com.br/json/last/USD-BRL',{cache:'no-store'});if(r.ok){const u=(await r.json()).USDBRL;if(LF&&u&&+u.bid>0){Object.assign(LF,{p:+u.bid,t:+u.timestamp,src:'ao vivo, AwesomeAPI'});ok=1}}}catch(e){}
   if(ok){showL();run()}};
  if(location.protocol.startsWith('http')&&!/claude/.test(location.hostname)){liveO();setInterval(liveO,60000)}
 }
 /* 2. minha margem */
 const CI=S.citens&&S.citens.p,CTY=[['Três Pontas-MG-2025','Três Pontas (Sul de Minas)'],['Guaxupé-MG-2025','Guaxupé (Sul de Minas)'],['Patrocínio-MG-2025','Patrocínio (Cerrado Mineiro)'],['Manhuaçu-MG-2025','Manhuaçu (Matas de Minas)']];
 const tot=(k,re)=>{const it=CI&&CI[k]&&CI[k].it.find(r=>re.test(r[0]));return it?it[2]:null},cv=k=>tot(k,/^CUSTO VARI/),ct=k=>tot(k,/^CUSTO TOTAL/);
 if($('#minhamg')){
  const tp=cv('Três Pontas-MG-2025');if(tp){$('#mgc').value=Math.round(tp);$('#mgcn').textContent=`Padrão: custo variável da Conab em Três Pontas (out/2025), ${nf(tp)} R$/sc. Troque pelo seu.`}
  const c0=cocL(),p0=c0||vL||cL;if(p0){$('#mgp').value=Math.round(p0[1]);$('#mgpn').textContent=`Padrão: ${c0?'Cocatrel COC 01':vL?'Minasul (Varginha)':'Cepea'} em ${dLab(p0[0])}. Troque pelo preço da sua classe.`}
  const SUL=RG.r['Sul de Minas (média das cidades)'];
  const run=()=>{const c=num('#mgc'),t=+$('#mgt').value,m=$('#mgm').value;$('#mgpl').style.display=m==='p'?'':'none';$('#mgml').style.display=m==='m'?'':'none';
   if(c==null||c<=0){$('#mgr').textContent='Preencha o seu custo';return}
   let p,mg;if(m==='p'){p=num('#mgp');if(p==null||p<=0)return;mg=(p-c)/p*100;$('#mgr').innerHTML=`${nf(mg,1)}% <small>de margem · sobram ${nf(p-c)} R$ por saca</small>`;$('#mgs').innerHTML=`<li>(${nf(p)} − ${nf(c)}) ÷ ${nf(p)} = <b>${nf(mg,1)}%</b></li><li>Preço que só empata com o custo: ${nf(c)} R$/sc</li>`}
   else{mg=num('#mgd');if(mg==null||mg>=100)return;p=c/(1-mg/100);$('#mgr').innerHTML=`${nf(p)} <small>R$ por saca para ter ${nf(mg,0)}% de margem</small>`;$('#mgs').innerHTML=`<li>${nf(c)} ÷ (1 − ${nf(mg,0)}%) = <b>${nf(p)} R$/sc</b></li>${p0?`<li>Hoje: ${nf(p0[1])} R$/sc (${vL?'Varginha':'Cepea'}, ${dLab(p0[0])}). ${p0[1]>=p?`Já está ${nf(p0[1]-p)} R$/sc acima`:`Faltam ${nf(p-p0[1])} R$/sc (${nf((p/p0[1]-1)*100,1)}%)`}.</li>`:''}`}
   window.MYMG={t,mg,c};
   const rows=CTY.filter(([k])=>CI&&CI[k]).map(([k,n])=>{const cc=t?ct(k):cv(k);return [n,cc,(p-cc)/p*100]});
   $('#mgk').innerHTML=`<thead><tr><th>Quem</th><th class="n">Custo ${t?'total':'variável'}, R$/sc</th><th class="n">Margem a ${nf(p)} R$/sc</th></tr></thead><tbody><tr style="font-weight:700"><td>Você</td><td class="n">${nf(c)}</td><td class="n">${nf(mg,1)}%</td></tr>${rows.map(r=>`<tr><td>${r[0]}</td><td class="n">${nf(r[1])}</td><td class="n">${nf(r[2],1)}%</td></tr>`).join('')}</tbody>`;
   const h=SUL.map((d,i)=>d&&d[t]!=null?[RG.yrs[i],d[t]]:null).filter(Boolean),below=h.filter(x=>x[1]<mg).length,best=h.reduce((a,b)=>b[1]>a[1]?b:a),worst=h.reduce((a,b)=>b[1]<a[1]?b:a);
   const tpr=rows[0];
   $('#mgx').innerHTML=(tpr?`${Math.abs(c-tpr[1])<1?'Seu custo é <b>igual</b> ao do produtor modelo de Três Pontas. ':`Seu custo está <b>${c<tpr[1]?nf(tpr[1]-c)+' R$/sc abaixo':nf(c-tpr[1])+' R$/sc acima'}</b> do produtor modelo de Três Pontas. `}`:'')+`Na história do Sul de Minas (${h[0][0]}–${h[h.length-1][0]}), a margem ${t?'sobre o custo total':'bruta'} ficou abaixo de ${nf(mg,0)}% em ${below} de ${h.length} safras (pior: ${nf(worst[1],0)}% em ${worst[0]}; melhor: ${nf(best[1],0)}% em ${best[0]}).`;
   if(window.drawM1)window.drawM1();};
  ['#mgc','#mgp','#mgd'].forEach(id=>$(id).addEventListener('input',run));['#mgt','#mgm'].forEach(id=>$(id).addEventListener('change',run));run();
 }
 /* 3. abertura do custo da Conab */
 if($('#custoitens')&&CI){let cur=CTY[0][0];
  $('#cibtn').innerHTML='<span>Cidade</span>'+CTY.filter(([k])=>CI[k]).map(([k,n],i)=>`<button class="seg" data-ci="${k}" aria-pressed="${i===0}">${n}</button>`).join('');
  const draw=()=>{const P=CI[cur],it=P.it,T=ct(cur),V=cv(cur),prev=cur.startsWith('Três Pontas')?CI['Três Pontas-MG-2024']:null,pm=prev?Object.fromEntries(prev.it.map(r=>[r[0].replace(/^\d+(\.\d+)? - /,'').toLowerCase(),r[2]])):null;
   const top=it.filter(r=>/^\d/.test(r[0])).sort((a,b)=>b[2]-a[2]).slice(0,3);
   $('#cik').innerHTML=`<div class="kpi"><b>${nf(V)} R$/sc</b>custo variável</div><div class="kpi"><b>${nf(T)} R$/sc</b>custo total</div><div class="kpi"><b>${P.prod.replace(',00','')}</b>produtividade usada (${nf(parseFloat(P.prod)/60,0)} sacas/ha)</div><div class="kpi"><b>${nf(top[0][2]/T*100,0)}%</b>${top[0][0].replace(/^\d+(\.\d+)? - /,'').toLowerCase()}, o maior item; depois ${top.slice(1).map(r=>r[0].replace(/^\d+(\.\d+)? - /,'').toLowerCase()+' ('+nf(r[2]/T*100,0)+'%)').join(' e ')}</div>`;
   const nm=l=>l.replace(/^\d+(\.\d+)? - /,'').replace('CESSR','CESSR (Funrural, contribuição sobre a venda)').replace('Agrotóxicos','Defensivos (agrotóxicos)').replace('Exaustão do cultivo','Exaustão do cafezal (o pé envelhece)').replace('Terra Própria','Terra própria (aluguel que ela renderia)');
   $('#cit').innerHTML=`<thead><tr><th>Item</th><th class="n">R$/ha</th><th class="n">R$/saca</th><th class="n">% do custo total</th>${pm?'<th class="n">R$/saca em out/2024</th>':''}</tr></thead><tbody>`+it.map(r=>{const isT=!/^\d/.test(r[0]),k=r[0].replace(/^\d+(\.\d+)? - /,'').toLowerCase(),pv=pm?pm[k]:null;return `<tr${isT?' style="font-weight:700;background:var(--panel)"':''}><td>${isT?r[0].replace(/\s*\(.*\)$/,'').replace(/^TOTAL D[AEO]S? /,'Total: ').toLowerCase().replace(/^./,c=>c.toUpperCase()):nm(r[0])}</td><td class="n">${nf(r[1])}</td><td class="n">${nf(r[2],2)}</td><td class="n">${nf(r[2]/T*100,1)}%</td>${pm?`<td class="n">${pv==null?'—':nf(pv,2)}</td>`:''}</tr>`}).join('')+'</tbody>';
   $('#cin').innerHTML=`Fonte: <a href="${S.citens.url}" target="_blank" rel="noopener">Conab, série histórica de custos do café arábica</a>, planilha de ${cur.replace(/-MG-/,' (MG), ')}, levantamento de ${P.mes.toLowerCase()}. Itens com valor zero não aparecem. As planilhas mudam de formato entre anos (em 2022–23 o arrendamento ficava na renda de fatores).`};
  document.querySelectorAll('[data-ci]').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('[data-ci]').forEach(x=>x.setAttribute('aria-pressed',x===b));cur=b.dataset.ci;draw()}));draw();
 }
 /* 4. quanto vale entender o preço (Sobre nós) */
 if($('#dezc')&&kc!=null&&fx!=null){const v10=10*K*fx;let n=300;
  const draw=()=>{$('#dezc').innerHTML=`<div style="font-size:13px;font-weight:700;color:var(--mute);text-transform:uppercase;letter-spacing:.04em">Quanto vale entender o preço</div><p style="margin:6px 0">Hoje, cada <b>10 centavos de dólar</b> na bolsa de Nova York valem <b>${nf(v10,2)} R$ por saca</b> (dólar a R$ ${nf(fx,2)}, ${dLab(dk)}).</p><div class="ctl" style="margin:6px 0">${[100,300,1000].map(x=>`<button class="seg" data-dz="${x}" aria-pressed="${x===n}">${nf(x)} sacas</button>`).join('')}</div><p style="margin:6px 0;font-size:20px">Na sua produção de ${nf(n)} sacas, são <b>${nf(v10*n)} R$</b> de diferença no fim da safra.</p><p style="margin:6px 0">E cada <b>1% a menos de diferencial</b> na oferta que você aceita custa ${nf(kc*K*fx*0.01)} R$/sc, ou <b>${nf(kc*K*fx*0.01*n)} R$</b> em ${nf(n)} sacas. <a href="#ofertas">Confira a sua oferta na calculadora →</a></p>`;
   document.querySelectorAll('[data-dz]').forEach(b=>b.addEventListener('click',()=>{n=+b.dataset.dz;draw()}))};draw();}
})()}catch(e){console.error('ferramentas',e)}
/* alertas: os da rodada diária (data/alertas.json, gerados por scripts/alertas.py) + NY ao vivo + preço-alvo do produtor */
(()=>{const A=S.alertas||{ativos:[],encerrados:[],regras:[]},NV={forte:'Forte',atencao:'Atenção',info:'Para saber'};
 const db=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
 /* estado da casa para o gerador de alertas (lido por scripts/estado_casa.py) */
 try{const p=document.createElement('pre');p.id='estado-casa';p.hidden=true;p.textContent=JSON.stringify({curto:VIES.curto[0],medio:VIES.medio[0],trava:window.__trava?__trava.vd[1]:null});document.body.appendChild(p)}catch(e){}
 const card=a=>`<a class="al ${a.nivel}" href="${a.link||'#alertas'}"><div class="nv">${NV[a.nivel]||''}</div><div class="t">${esc(a.titulo)}</div><div class="x">${esc(a.texto)}</div><div class="q">${a.tipo==='evento'?`Fato de ${db(a.data)} · sai do painel em ${db(a.expira)}`:`Desde ${db(a.inicio)} · fica enquanto valer`}</div></a>`;
 const td=new Date().toISOString().slice(0,10),at=A.ativos.filter(a=>!a.expira||a.expira>=td);
 $('#alg').innerHTML=at.length?at.map(card).join(''):'<p class="note">Nenhum alerta agora. O mercado está dentro do normal.</p>';
 if(A.gerado)$('#alg').insertAdjacentHTML('afterend',`<p class="note">Alertas calculados em ${db(A.gerado)}/${A.gerado.slice(0,4)} com os dados da manhã.</p>`);
 $('#alold').innerHTML=A.encerrados.length?'<tr><th>Fato</th><th>Alerta</th><th>Saiu do painel</th></tr>'+A.encerrados.slice().reverse().map(a=>`<tr><td>${db(a.data)}</td><td>${esc(a.titulo)}</td><td>${db(a.fim)}</td></tr>`).join(''):'<tr><td>Nenhum ainda.</td></tr>';
 $('#alreg').innerHTML='<tr><th>Alerta</th><th>Tipo</th><th>Quando dispara</th><th>Quanto tempo fica</th></tr>'+A.regras.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${r[1]}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('');
 /* NY ao vivo: compara o último negócio com o fechamento anterior do mesmo contrato */
 const live=a=>{try{const c=a.ref,k=a.kc[c],h=a.hist[c];if(!k||!k.p||!h)return;const day=new Date(k.t*1000-3*36e5).toISOString().slice(0,10),pv=Object.keys(h).filter(d=>d<day).sort().pop();if(!pv)return;const v=(k.p/h[pv]-1)*100;if(Math.abs(v)<4){$('#alnow').innerHTML='';return}
  const hr=new Date(k.t*1000-3*36e5).toISOString().slice(11,16);$('#alnow').innerHTML=`<div class="alg">${card({nivel:Math.abs(v)>=6?'forte':'atencao',tipo:'agora',titulo:`Agora: bolsa de NY ${v>0?'sobe':'cai'} ${nf(Math.abs(v),1)}% hoje`,texto:`Contrato ${window.codMes?codMes(c):c} a ${nf(k.p,2)} centavos de dólar por libra-peso às ${hr} (Brasília), contra ${nf(h[pv],2)} no fechamento de ${db(pv)}.`,link:'#hoje'}).replace(/<div class="q">.*?<\/div>/,'<div class="q">Ao vivo, atualiza a cada 15 minutos no pregão</div>')}</div>`}catch(e){}};
 const kfx=a=>{try{if(!a.fx||!a.fx.p)return;const el=[...document.querySelectorAll('#kpis a.kpi')].find(x=>x.getAttribute('href')==='#decomp');if(!el)return;const t=new Date(a.fx.t*1000-3*36e5).toISOString();el.querySelector('b').textContent='R$ '+nf(a.fx.p,2);el.querySelector('span').textContent=`dólar comercial (R$ por US$), ${t.slice(8,10)}/${t.slice(5,7)} às ${t.slice(11,16)} (Brasília); Yahoo Finance, atualiza a cada 15 min no pregão`}catch(e){}};
 if(S.aov)live(S.aov);fetch('aovivo.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(a=>{if(a){live(a);kfx(a)}}).catch(()=>{});
 /* preço-alvo (guardado no aparelho) */
 const LS='painel-alvo',num=s=>{const v=parseFloat(String(s).replace(/\./g,'').replace(',','.'));return isFinite(v)&&v>0?v:null};
 const get=()=>{try{return JSON.parse(localStorage.getItem(LS))||{}}catch(e){return {}}};
 const ck=()=>{const o=get(),cp=Object.keys(S.cepd).sort().pop(),c=S.cepd[cp][0];
  const vg=S.regp&&S.regp.Varginha&&(S.regp.Varginha['Café Arábica Tipo 6 Duro Sc 60Kg']||Object.values(S.regp.Varginha)[0]),vd=vg?Object.keys(vg).sort().pop():null,v=vd?vg[vd]:null;
  const k0=cocL('COC 01'),px=(k0?[['Cocatrel COC 01',k0[1],k0[0]]]:[]).concat([['Cepea',c,cp]]),out=[];
  px.forEach(([n,p,d])=>{if(o.a&&p>=o.a)out.push({nivel:'forte',tipo:'condicao',inicio:d,titulo:`${n} passou do seu preço-alvo`,texto:`${nf(p,0)} R$/saca em ${db(d)}; seu alvo é ${nf(o.a,0)} R$/saca.`,link:'#precos'});
   if(o.b&&p<=o.b)out.push({nivel:'forte',tipo:'condicao',inicio:d,titulo:`${n} ficou abaixo do seu limite`,texto:`${nf(p,0)} R$/saca em ${db(d)}; seu limite é ${nf(o.b,0)} R$/saca.`,link:'#precos'})});
  $('#alvor').innerHTML=out.length?`<div class="alg">${out.map(a=>card(a).replace(/<div class="q">.*?<\/div>/,`<div class="q">Dado de ${db(a.inicio)}</div>`)).join('')}</div>`:(o.a||o.b)?`<p class="note">Nada passou do seu alvo. Hoje: ${px.map(([n,p,d])=>`${n} ${nf(p,0)} R$/saca (${db(d)})`).join(' · ')}.</p>`:'';
  if(o.a)$('#alvoa').value=nf(o.a,0);if(o.b)$('#alvob').value=nf(o.b,0)};
 $('#alvos').onclick=()=>{try{localStorage.setItem(LS,JSON.stringify({a:num($('#alvoa').value),b:num($('#alvob').value)}))}catch(e){}ck()};
 try{ck()}catch(e){}
})();
/* insumos: histórico longo mensal (Banco Mundial, desde 1960) */
(()=>{const L=S.fertl;if(!L||!$('#il1'))return;
 const IT=[['ureia','Ureia','US$/t'],['dap','DAP (fosfato)','US$/t'],['tsp','Superfosfato triplo (TSP)','US$/t'],['kcl','Cloreto de potássio (KCl)','US$/t'],['gas_eu','Gás natural Europa','US$/MMBtu'],['brent','Petróleo Brent','US$/barril']].filter(x=>L[x[0]]);
 const cepU=Object.fromEntries(Object.keys(S.refm).map(k=>[k,S.refm[k][1]])),M=L.m;let k=0,u=0;
 $('#ilbtn').innerHTML=IT.map((x,i)=>`<button class="seg" data-v="${i}" aria-pressed="${i===0}">${x[1]}</button>`).join('');
 $('#ilv').innerHTML=['US$ da época','Sacas de café por tonelada'].map((x,i)=>`<button class="seg" data-v="${i}" aria-pressed="${i===0}">${x}</button>`).join('');
 const bind=(id,f)=>$(id).querySelectorAll('button').forEach(b=>b.onclick=()=>{$(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));f(+b.dataset.v);draw()});
 bind('#ilbtn',v=>{k=v});bind('#ilv',v=>{u=v});
 function draw(){const it=IT[k],sac=u===1&&it[2]==='US$/t';const i0=sac?M.findIndex(m=>cepU[m]):M.findIndex((m,i)=>L[it[0]][i]!=null);
  const xs=M.slice(i0),v=L[it[0]].slice(i0).map((x,i)=>x==null?null:sac?(cepU[xs[i]]?+(x/cepU[xs[i]]).toFixed(2):null):x);
  const ok=v.filter(x=>x!=null),av=ok.reduce((a,b)=>a+b,0)/ok.length,cur=last(ok),pc=ok.filter(x=>x<cur).length/ok.length*100,mx=Math.max(...ok),im=v.indexOf(mx);
  chart($('#il1 svg'),{xs,series:[{v,c:C1,w:1.8}],unit:sac?'sacas de café por tonelada':it[2]+' (dólar da época)',yfmt:x=>nf(x,sac?1:0),xlab:ymLab,tipf:i=>`<b>${ymLab(xs[i])}</b><br>${it[1]}: ${v[i]==null?'—':nf(v[i],sac?2:1)+' '+(sac?'sc/t':it[2])}`});
  $('#iln').innerHTML=`${it[1]}${sac?' em sacas de arábica (Cocatrel em dólar do mês; antes de jun/2021, a variação do Cepea)':''}: ${nf(cur,sac?2:0)} ${sac?'sc/t':it[2]} em ${ymLab(last(xs.filter((x,i)=>v[i]!=null)))}. Média desde ${xs[0].slice(0,4)}: ${nf(av,sac?2:0)}. Hoje está acima de ${nf(pc,0)}% dos meses. O pico foi ${nf(mx,sac?2:0)} em ${ymLab(xs[im])}.${u===1&&!sac?' (Gás e petróleo não têm conta em sacas por tonelada; mostrado em US$.)':''}`}
 watch('#il1',draw)})();
}
