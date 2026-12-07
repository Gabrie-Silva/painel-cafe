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
 const W=svg.clientWidth,H=svg.clientHeight,m={l:54,r:26,t:12,b:30};if(!W)return;
 const n=xs.length;const stackTop=bars?xs.map((_,i)=>bars.reduce((s,b)=>s+(b.v[i]||0),0)):[];
 const vals=series.flatMap(s=>s.v).concat(stackTop).filter(v=>v!=null);
 const mean=series.length===1&&!nomean?(()=>{const v=series[0].v.filter(x=>x!=null);return v.reduce((a,b)=>a+b,0)/v.length})():null;
 const lo=Math.min(...vals),hi=Math.max(...vals);
 if(ymin===0&&!bars&&!keep0&&lo>0&&lo>0.2*hi)ymin=null;
 if(ymin==null)ymin=lo>0&&!bars?lo-(hi-lo)*0.08:Math.min(0,lo);if(ymax==null)ymax=hi+(hi-ymin)*0.06;
 const st=niceStep(ymax-ymin);ymin=Math.floor(ymin/st)*st;ymax=Math.ceil(ymax/st)*st;
 const bw0=(W-m.l-m.r)/n,X=bars?(i=>m.l+bw0*(i+.5)):(i=>m.l+(W-m.l-m.r)*(n===1?.5:i/(n-1))),Y=v=>m.t+(H-m.t-m.b)*(1-(v-ymin)/(ymax-ymin));
 let s='';for(let v=ymin;v<=ymax+1e-9;v+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" ${Math.abs(v)<1e-9&&zero?'stroke-width="2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(v)+4}" text-anchor="end">${yfmt(v)}</text>`;
 const every=xevery||Math.ceil(n/(W<520?5:10));
 xs.forEach((x,i)=>{const l=xlab(x,i);if(l&&(xevery?true:(i%every===0||i===n-1)))s+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle">${l}</text>`});
 if(bars){const w=Math.max(2,Math.min(26,bw0-3));xs.forEach((_,i)=>{let acc=0;bars.forEach(b=>{const v=b.v[i];if(v==null||v<=0)return;const y1=Y(acc+v),y0=Y(acc);s+=`<rect x="${X(i)-w/2}" y="${y1}" width="${w}" height="${Math.max(1,y0-y1-1)}" fill="${b.c}" rx="1.5"/>`;acc+=v})})}
 if(mean!=null)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(mean)}" y2="${Y(mean)}" stroke="var(--mute)" stroke-width="1.4" stroke-dasharray="5 4"/><text class="ax" x="${W-m.r}" y="${Y(mean)-5}" text-anchor="end">média ${yfmt(mean)}</text>`;
 series.forEach(se=>{const pts=se.v.map((v,i)=>v==null?null:[X(i),Y(v)]);let d='',on=false;pts.forEach(p=>{if(!p){on=false;return}d+=(on?'L':'M')+p[0].toFixed(1)+','+p[1].toFixed(1);on=true});
  s+=`<path d="${d}" fill="none" stroke="${se.c}" stroke-width="${se.w||2.2}" ${se.dash?'stroke-dasharray="5 4"':''}/>`;
  if(se.dots)pts.forEach(p=>{if(p)s+=`<circle cx="${p[0]}" cy="${p[1]}" r="${se.dots}" fill="${se.c}" stroke="var(--bg)" stroke-width="2"/>`});});
 s+=`<line class="xh" y1="${m.t}" y2="${H-m.b}" stroke="var(--mute)" stroke-width="1" style="display:none"/><rect x="${m.l}" y="0" width="${W-m.l-m.r}" height="${H}" fill="transparent" class="hit"/>`;
 svg.innerHTML=s;const hit=svg.querySelector('.hit'),xh=svg.querySelector('.xh');
 hit.addEventListener('pointermove',ev=>{const r=svg.getBoundingClientRect();const fx=(ev.clientX-r.left-m.l)/(W-m.l-m.r);const i=Math.max(0,Math.min(n-1,bars?Math.floor(fx*n):Math.round(fx*(n-1))));xh.setAttribute('x1',X(i));xh.setAttribute('x2',X(i));xh.style.display='';showTip(ev,boldTip(tipf(i))+(mean!=null?`<br><span style="opacity:.8">Média do período: ${yfmt(mean)}</span>`:''))});
 hit.addEventListener('pointerleave',()=>{xh.style.display='none';hideTip()});
}
const watch=(sel,fn)=>{new ResizeObserver(fn).observe($(sel+' svg'))};
const yrLab=(ym,i,arr)=>ym.slice(4)==='01'&&+ym.slice(0,4)%2===0?ym.slice(0,4):'';
/* datas */
const last=a=>a[a.length-1];
const cepL=last(S.cep),imfL=last(S.imf),cotL=last(S.cot),cxL=last(S.comex),U=S.usda,uy=i=>U.y0+i;
$('#upd').textContent=`Último dado: Cepea ${ymLab(cepL[0])} · FMI ${ymLab(imfL[0])} · Comex Stat ${ymLab(cxL[0])} · CFTC ${ymLab(cotL[0])} · USDA safra ${uy(U.World.prod.length-1)}/${String(uy(U.World.prod.length)).slice(2)} · Conab custos 2025 · ICE 04/dez/2026 · Clima 04/dez/2026 · Relatórios até 04/dez/2026.`;
/* KPIs */
const stu=i=>U.World.es[i]/U.World.cons[i]*100,ni=U.World.prod.length-1;
const crop12=(()=>{let s=0;for(const r of S.comex.slice(-12))s+=r[1];return s})();
$('#kpis').innerHTML=[
 [brl(cepL[1]),`arábica Cepea, média de ${ymLab(cepL[0])} (R$/saca)`],
 [nf(imfL[1],0)+'¢',`arábica "outros suaves", ${ymLab(imfL[0])} (US¢/lb)`],
 [brl(cepL[1]-cepL[2]),`diferencial arábica − conilon no Brasil, ${ymLab(cepL[0])}`],
 [nf(stu(ni),1)+'%',`estoque/consumo mundial, safra ${uy(ni)}/${String(uy(ni+1)).slice(2)} (USDA); ${nf(stu(ni-2),1)}% dois anos antes`],
 [(cotL[2]-cotL[3]>0?'+':'−')+nf(Math.abs(cotL[2]-cotL[3]),1)+' mil',`contratos líquidos dos fundos em NY, ${ymLab(cotL[0])}`],
 [nf(last(S.ice)[1]/1000,0)+' mil',`sacas em estoque certificado na ICE (04/dez/2026); eram ${nf(S.ice[0][1]/1000,0)} mil em nov/2024`],
 [nf(crop12/1000,1)+' mi',`sacas de café verde exportadas nos últimos 12 meses (Comex Stat)`],
 [nf(41)+'%',`da safra 2026/27 vendida em 10/set (Safras); média de 5 anos: 53%`]
].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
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
$('#rep').innerHTML=REP.map(r=>`<div class="card" style="margin:0 0 12px"><b>${esc(r[1])}</b> <span class="note">· ${esc(r[0])} · <a href="${r[2]}">${r[2].endsWith('/')?'site da fonte':'original'}</a></span><ul style="margin:6px 0 0;padding-left:18px">${r[3].map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')+'<p class="note">Resumos feitos a partir dos textos públicos; não substituem a leitura dos originais.</p>';
/* preços */
let pp=0;const LB=132.276;const KC=Object.fromEntries(S.kc);
function drawP1(){let A,xs,series,yf=v=>nf(v),tf;
 if(pp===0){A=S.cep;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]),c:C1},{v:A.map(r=>r[2]),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea)'],[C2,'Robusta/conilon (Cepea)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Arábica: ${brl(A[i][1])}<br>Conilon: ${A[i][2]?brl(A[i][2]):'—'}`}
 else if(pp===1){A=S.cep;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[3]),c:C1},{v:A.map(r=>r[4]),c:C2}];leg('#lgp',[[C1,'Arábica (Cepea, US$)'],[C2,'Robusta/conilon (Cepea, US$)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Arábica: US$ ${nf(A[i][3])}<br>Conilon: US$ ${nf(A[i][4])}`}
 else if(pp===2){A=S.imf;xs=S.kc.map(r=>r[0]);const im=Object.fromEntries(A.map(r=>[r[0],r]));series=[{v:xs.map(x=>KC[x]),c:C1},{v:xs.map(x=>im[x]?.[1]??null),c:C3,dash:1},{v:xs.map(x=>im[x]?.[2]??null),c:C2}];leg('#lgp',[[C1,'NY contrato C (ICE, 1º vencimento)'],[C3,'Arábica outros suaves (FMI)',1],[C2,'Robusta (FMI, ≈ Londres)']]);tf=i=>{const x=xs[i],r=im[x];return `<b>${ymLab(x)}</b><br>NY: ${nf(KC[x],1)}¢/lb (US$ ${nf(KC[x]*LB/100)}/saca)<br>Outros suaves: ${r?nf(r[1],1)+'¢':'—'}<br>Robusta: ${r?nf(r[2],1)+'¢/lb (US$ '+nf(r[2]*22.046)+'/t)':'—'}`}}
 else if(pp===3){A=S.imf;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[3]),c:CM}];yf=v=>nf(v,1);leg('#lgp',[[CM,'R$ por US$ (média mensal)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>R$ ${nf(A[i][3],2)} por dólar`}
 else if(pp===5){A=S.cep.filter(r=>KC[r[0]]);xs=A.map(r=>r[0]);const bp=A.map(r=>(r[3]/LB*100/KC[r[0]]-1)*100),av=bp.reduce((s,v)=>s+v,0)/bp.length;series=[{v:bp.map(()=>av),c:CM,dash:1,w:1.5},{v:bp,c:C1}];yf=v=>nf(v)+'%';leg('#lgp',[[C1,'Basis em % de NY'],[CM,`Média desde 2000 (${nf(av,1)}%)`,1]]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Basis: ${nf(bp[i],1)}% de NY<br>Cepea: ${nf(A[i][3]/LB*100,1)}¢/lb · NY: ${nf(KC[xs[i]],1)}¢/lb<br>Média desde 2000: ${nf(av,1)}%`}
 else{A=S.cep.filter(r=>KC[r[0]]);xs=A.map(r=>r[0]);const bs=A.map(r=>r[3]/LB*100-KC[r[0]]);series=[{v:bs,c:C1}];leg('#lgp',[[C1,'Basis = Cepea arábica (US¢/lb) − NY contrato C']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Basis: ${nf(bs[i],1)}¢/lb (US$ ${nf(bs[i]*LB/100)}/saca)<br>Cepea: ${nf(A[i][3]/LB*100,1)}¢/lb · NY: ${nf(KC[xs[i]],1)}¢/lb`}
 chart($('#p1 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:tf});}
watch('#p1',drawP1);group('pp',v=>{pp=+v;drawP1()});
/* diferencial */
let df=0;function drawP2(){let A,xs,series,tf,yf=v=>nf(v);
 if(df===0){A=S.cep.filter(r=>r[2]);xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]-r[2]),c:C1}];leg('#lgd',[[C1,'Arábica − conilon, R$/saca (Cepea)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${brl(A[i][1]-A[i][2])}/saca<br>Arábica ${brl(A[i][1])} · conilon ${brl(A[i][2])}`}
 else if(df===1){A=S.imf;xs=A.map(r=>r[0]);series=[{v:A.map(r=>r[1]-r[2]),c:C2}];leg('#lgd',[[C2,'Outros suaves − robusta, US¢/lb (FMI)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Diferencial: ${nf(A[i][1]-A[i][2],1)}¢/lb (US$ ${nf((A[i][1]-A[i][2])*LB/100)}/saca)`}
 else {const B=S.cep.filter(r=>r[2]),I=S.imf;xs=I.map(r=>r[0]);const bm=Object.fromEntries(B.map(r=>[r[0],r[1]/r[2]]));series=[{v:xs.map(x=>bm[x]??null),c:C1},{v:I.map(r=>r[1]/r[2]),c:C2}];yf=v=>nf(v,1);leg('#lgd',[[C1,'Brasil (Cepea)'],[C2,'Internacional (FMI)']]);tf=i=>`<b>${ymLab(xs[i])}</b><br>Brasil: ${bm[xs[i]]?nf(bm[xs[i]],2):'—'}×<br>Internacional: ${nf(I[i][1]/I[i][2],2)}×`}
 chart($('#p2 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:tf});}
watch('#p2',drawP2);group('df',v=>{df=+v;drawP2()});
/* mundo */
const YS=U.World.prod.map((_,i)=>uy(i)),sy=y=>`${y}/${String(y+1).slice(2)}`+(y===uy(ni)?' (projeção)':y===uy(ni-1)?' (estimativa)':'');
let wm=0;function drawW1(){const W=wm<2?U.World:U.Brazil;let series,tf,lab=wm<2?'Mundo':'Brasil';
 if(wm===2){leg('#lgw',[[C3,'Consumo interno (barra)'],[C2,'Exportação (barra)'],[C1,'Produção (linha)']]);chart($('#w1 svg'),{xs:YS,bars:[{v:W.cons,c:C3},{v:W.exp,c:C2}],series:[{v:W.prod,c:C1,dots:3,w:2.6}],nomean:1,yfmt:v=>nf(v),xlab:y=>String(y),tipf:i=>`<b>Brasil ${sy(YS[i])}</b> (mi sacas)<br>Produção: ${nf(W.prod[i],1)}<br>Demanda: ${nf(W.cons[i]+W.exp[i],1)}<br>· consumo interno ${nf(W.cons[i],1)}<br>· exportação ${nf(W.exp[i],1)}<br>Produção − demanda: ${nf(W.prod[i]-W.cons[i]-W.exp[i],1)}`});return}
 if(wm===0){series=[{v:W.prod,c:C1,dots:3},{v:W.cons,c:C2,dots:3}];leg('#lgw',[[C1,'Produção'],[C2,'Consumo']]);tf=i=>`<b>${lab} ${sy(YS[i])}</b><br>Produção: ${nf(W.prod[i],1)} mi sc<br>Consumo: ${W.cons[i]?nf(W.cons[i],1):'—'} mi sc<br>Saldo: ${W.cons[i]?nf(W.prod[i]-W.cons[i],1):'—'} mi sc`}
 else{series=[{v:W.ara,c:C1,dots:3},{v:W.rob,c:C2,dots:3}];leg('#lgw',[[C1,'Arábica'],[C2,'Robusta/conilon']]);tf=i=>`<b>${lab} ${sy(YS[i])}</b><br>Arábica: ${nf(W.ara[i],1)} mi sc<br>Robusta: ${nf(W.rob[i],1)} mi sc`}
 chart($('#w1 svg'),{xs:YS,series,yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:tf});}
watch('#w1',drawW1);group('wm',v=>{wm=+v;drawW1()});
const STU=YS.map((y,i)=>U.World.cons[i]?U.World.es[i]/U.World.cons[i]*100:null),BSTU=YS.map((y,i)=>U.Brazil.es[i]/(U.Brazil.cons[i]+U.Brazil.exp[i])*100);
watch('#w2',()=>chart($('#w2 svg'),{xs:YS,series:[{v:STU,c:C1,dots:3},{v:BSTU,c:C2,dots:3}],yfmt:v=>v+'%',ymin:0,xlab:y=>String(y),tipf:i=>`<b>${sy(YS[i])}</b><br>Mundo: ${STU[i]?nf(STU[i],1)+'%':'—'} (estoque ${nf(U.World.es[i],1)} mi sc)<br>Brasil: ${nf(BSTU[i],1)}% (estoque ${nf(U.Brazil.es[i],1)} mi sc)`}));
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
 $('#stutxt').innerHTML=su?`<p><b>Brasil: r = ${nf(r,2)}</b> (${n} safras); desde 2010, r = ${nf(rr,2)}.</p><p>A relação existe, mas é mais fraca. O estoque brasileiro medido pelo USDA é pequeno (1% a 8% do uso desde 2015) e mal medido, porque boa parte fica na fazenda e nas cooperativas sem registro; a MB Agro chega a estoques bem maiores usando ABIC e Cecafé. Além disso, o preço no Brasil é formado em Nova York e convertido pelo câmbio: o que define o Cepea é o balanço mundial, o dólar e o basis, não o estoque local.</p><p><b>Conclusão:</b> para nível de preço, use o estoque/consumo mundial contra NY. O balanço brasileiro serve mais para o basis (físico forte quando o Brasil está sem café) e para o diferencial com o robusta.</p>`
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
  chart($('#e1 svg'),{xs:ML,series,yfmt:v=>nf(v),ymin:0,xlab:x=>x,xevery:1,tipf:i=>`<b>Acumulado até ${ML[i]}</b> (mi sacas, verde + torrado + solúvel)<br>`+ys.slice().reverse().map((y,j)=>{const v=series[ys.length-1-j].v[i];return v==null?'':`${y}/${String(y+1).slice(2)}: ${nf(v,1)}`}).filter(Boolean).join('<br>')});}
 else if(ex===1){const A=CX.filter(r=>r[0]>='201001'),xs=A.map(r=>r[0]);leg('#lge',[[C1,'Café verde, mil sacas/mês'],[C2,'Solúvel, mil sacas de produto']]);chart($('#e1 svg'),{xs,series:[{v:A.map(r=>r[1]),c:C1},{v:A.map(r=>r[3]),c:C2}],yfmt:v=>nf(v),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>Verde: ${nf(A[i][1])} mil sc<br>Solúvel: ${nf(A[i][3])} mil sc<br>Torrado: ${nf(A[i][4])} mil sc`});}
 else{const A=CX,xs=A.map(r=>r[0]);leg('#lge',[[C1,'Preço médio FOB do café verde, US$/saca']]);chart($('#e1 svg'),{xs,series:[{v:A.map(r=>r[2]),c:C1}],yfmt:v=>nf(v),ymin:0,xlab:yrLab,xevery:1,tipf:i=>`<b>${ymLab(xs[i])}</b><br>US$ ${nf(A[i][2])} por saca`});}}
watch('#e1',drawE1);group('ex',v=>{ex=+v;drawE1()});
/* comercialização */
const CO=S.com;
(()=>{const XS=['dez/25','jan','mar','mai','jun','set'],mp=d=>{const m=d.split('/')[1];return m==='dez'?0:XS.indexOf(m)};
 const put=(a,k)=>{const r=Array(XS.length).fill(null);a.forEach(p=>{const i=mp(p[0]);if(i>=0&&p[k]!=null)r[i]=p[k]});return r};
 const n=put(CO.pts,1),o=put(CO.vpts,1),py=put(CO.pts,2),av=put(CO.pts,3);
 watch('#v1',()=>chart($('#v1 svg'),{xs:XS,series:[{v:o,c:C3,dots:4},{v:av,c:CM,dots:3,dash:1},{v:py,c:C2,dots:3},{v:n,c:C1,dots:4,w:3}],yfmt:v=>v+'%',ymin:0,ymax:100,xlab:x=>x,xevery:1,tipf:i=>`<b>${XS[i]}${i?'/26':''}</b><br>Safra 2026/27 vendida: ${n[i]??'—'}${n[i]!=null?'%':''}<br>Mesma data, ano anterior: ${py[i]??'—'}${py[i]!=null?'%':''}<br>Média 5 anos: ${av[i]??'—'}${av[i]!=null?'%':''}<br>Safra 2025/26 vendida: ${o[i]??'—'}${o[i]!=null?'%':''}`}));})();
(()=>{const r=(t,a)=>a.map(p=>`<tr><td>${t}</td><td>${p[0]}</td><td class="n">${p[1]}%</td><td class="n">${p[2]??'—'}${p[2]!=null?'%':''}</td><td class="n">${p[3]??'—'}${p[3]!=null?'%':''}</td><td class="n">${p[4]!=null?p[4]+'%':'—'}</td></tr>`).join('');
 $('#vt').innerHTML=`<thead><tr><th>Item</th><th>Data</th><th class="n">Atual</th><th class="n">Ano ant.</th><th class="n">Média 5a</th><th class="n">Arábica</th></tr></thead><tbody>${r('Vendas 2026/27',CO.pts)}${r('Vendas 2025/26',CO.vpts)}${r('Colheita 2026/27',CO.col)}</tbody>`;})();
/* ICE */
(()=>{const L=last(S.ice);$('#icek').innerHTML=[[nf(L[1]/1000,0)+' mil','sacas certificadas em 04/dez/2026'],[nf(L[2]/1000,0)+' mil','delas são café brasileiro (71%)'],['248 mil','sacas brasileiras aguardando classificação'],[nf(S.ice[0][1]/1000,0)+' mil','sacas certificadas em nov/2024']].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 $('#icet').innerHTML=`<thead><tr><th>Origem (04/dez/2026)</th><th class="n">Sacas</th></tr></thead><tbody>${[['Brasil',237996],['Honduras',28154],['Uganda',25191],['Peru',16889],['Venezuela',6500],['México',5333],['Tanzânia',3435],['Ruanda',3391],['Outras',8823],['Total',335712]].map(r=>`<tr${r[0]==='Total'?' style="font-weight:700"':''}><td>${r[0]}</td><td class="n">${nf(r[1])}</td></tr>`).join('')}</tbody>`;})();
/* barras */
function bars(svg,{xs,v,col,line,lineC,yfmt,xlab,tipf,ymin,ymax,xevery}){
 const W=svg.clientWidth,H=svg.clientHeight,m={l:54,r:26,t:12,b:30};if(!W)return;
 const vals=v.concat(line||[]).filter(x=>x!=null);
 if(ymin==null)ymin=Math.min(0,...vals);if(ymax==null)ymax=Math.max(0,...vals)*1.06;
 const st=niceStep(ymax-ymin);ymin=Math.floor(ymin/st)*st;ymax=Math.ceil(ymax/st)*st;
 const n=xs.length,bw=(W-m.l-m.r)/n,X=i=>m.l+bw*(i+.5),Y=x=>m.t+(H-m.t-m.b)*(1-(x-ymin)/(ymax-ymin));
 let s='';for(let y=ymin;y<=ymax+1e-9;y+=st)s+=`<line x1="${m.l}" x2="${W-m.r}" y1="${Y(y)}" y2="${Y(y)}" stroke="var(--line)" ${Math.abs(y)<1e-9?'stroke-width="2" style="stroke:var(--mute)"':''}/><text class="ax" x="${m.l-6}" y="${Y(y)+4}" text-anchor="end">${yfmt(y)}</text>`;
 const every=xevery||Math.ceil(n/(W<520?6:12));
 xs.forEach((x,i)=>{const l=xlab(x,i);if(l&&(i%every===0||i===n-1))s+=`<text class="ax" x="${X(i)}" y="${H-8}" text-anchor="middle">${l}</text>`});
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
const IB=S.ibge,BNS=[['Brasil · arábica (USDA)',U.y0,U.Brazil.ara.map(v=>v*1000)],...['Minas Gerais','Sul/Sudoeste de Minas','Triângulo Mineiro/Alto Paranaíba','Zona da Mata','Três Pontas','Guaxupé','São Sebastião do Paraíso','Patrocínio','Manhuaçu'].map(k=>[k==='Triângulo Mineiro/Alto Paranaíba'?'Cerrado (Triângulo/Alto Paranaíba)':k==='Zona da Mata'?'Matas de Minas (Zona da Mata)':k,IB[k].y0,IB[k].prod])];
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
  chart(svg,{xs:AR.yrs,series:[{v:AR.prod,c:C1,dots:3},{v:AR.form,c:C2,dots:3},{v:AR.aprod,c:C3,dots:3},{v:AR.aform,c:'#8e5bd0',dots:3}],yfmt:v=>nf(v),ymin:0,xlab:y=>String(y),tipf:i=>`<b>${AR.yrs[i]}</b> (mil hectares)<br>Em produção: ${nf(AR.prod[i],1)}<br>Em formação: ${nf(AR.form[i],1)} (${nf(AR.form[i]/(AR.prod[i]+AR.form[i])*100,1)}% da área)<br>Arábica em produção: ${nf(AR.aprod[i],1)}<br>Arábica em formação: ${nf(AR.aform[i],1)}${AR.yrs[i]===2026?' (estimada)':''}`});}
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
 const mN=c.recent.length-1;const novN=c.recent[mN-1],novNorm=c.norm[10];
 $('#clk').innerHTML=[[nf(L[1])+' mm',`chuva desde 1º/set até ${L[0].split('-').reverse().join('/')}; média ${nf(L[2])} mm (${L[1]>=L[2]?'+':''}${nf((L[1]/L[2]-1)*100,0)}%)`],[nf(novN)+' mm',`em novembro de 2026; média ${nf(novNorm)} mm`],[nf(fs)+' mm',`previstos nos próximos 16 dias; média ${nf(fns)} mm`]].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 const dl=d=>d.split('-').reverse().join('/');
 chart($('#cl1 svg'),{xs:c.cum.map(r=>r[0]),series:[{v:c.cum.map(r=>r[1]),c:C1,w:3},{v:c.cum.map(r=>r[2]),c:CM,dash:1}],yfmt:v=>nf(v),ymin:0,xlab:x=>x.slice(3)==='01'||x.slice(3)==='03'&&false?MES[+x.slice(0,2)-1]:'',xevery:1,tipf:i=>`<b>${dl(c.cum[i][0])}</b><br>2026: ${nf(c.cum[i][1])} mm<br>Média: ${nf(c.cum[i][2])} mm`});
 bars($('#cl2 svg'),{xs:c.fc.map(r=>r[0]),v:c.fc.map(r=>r[1]),col:C1,line:c.fn,yfmt:v=>nf(v),xlab:x=>dl(x),xevery:3,ymin:0,tipf:i=>`<b>${dl(c.fc[i][0])}</b><br>Previsão: ${nf(c.fc[i][1],1)} mm<br>Média do dia: ${nf(c.fn[i],1)} mm`});
 const r24=c.recent.slice(-24),xs24=r24.map((_,k)=>{const m=(c.recent.length-24+k);return String(2024+Math.floor(m/12))+String(m%12+1).padStart(2,'0')});
 bars($('#cl3 svg'),{xs:xs24,v:r24,col:(x,k)=>k===23?'color-mix(in srgb,var(--s1) 45%,transparent)':C1,line:xs24.map(ym=>c.norm[+ym.slice(4)-1]),yfmt:v=>nf(v),xlab:ym=>ym.slice(4)==='01'||ym.slice(4)==='07'?ymLab(ym):'',xevery:1,ymin:0,tipf:k=>`<b>${ymLab(xs24[k])}</b>${k===23?' (parcial)':''}<br>Chuva: ${nf(r24[k])} mm<br>Média: ${nf(c.norm[+xs24[k].slice(4)-1])} mm`});
 {const ec=c.ec46,gf=c.gefs,wn=ec.map(r=>Math.round(c.norm[+r[0].slice(5,7)-1]/30.4*7)),xs=ec.map(r=>r[0]),gv=xs.map(d=>{const r=gf.find(x=>x[0]===d);return r?r[1]:null});
  chart($('#cl5 svg'),{xs,series:[{v:ec.map(r=>r[1]),c:C1,dots:4,w:2.6},{v:gv,c:C2,dots:4,w:2.6},{v:wn,c:CM,dash:1,w:1.5}],yfmt:v=>nf(v),ymin:0,keep0:1,xlab:x=>x.slice(8)+'/'+x.slice(5,7),xevery:1,tipf:i=>{const g=gf.find(x=>x[0]===xs[i]);return `<b>Semana de ${xs[i].slice(8)}/${xs[i].slice(5,7)}</b><br>Europeu: ${nf(ec[i][1])} mm (metade dos cenários entre ${nf(ec[i][2])} e ${nf(ec[i][3])})<br>Americano: ${g?nf(g[1])+' mm (entre '+nf(g[2])+' e '+nf(g[3])+')':'—'}<br>Média da semana: ${nf(wn[i])} mm`}});
  const t4e=ec.slice(0,4).reduce((s,r)=>s+r[1],0),t4g=gf.slice(0,4).reduce((s,r)=>s+r[1],0),t4n=wn.slice(0,4).reduce((s,v)=>s+v,0);const pc=v=>(v>=t4n?'+':'')+nf((v/t4n-1)*100,0)+'%';
  $('#cl5t').innerHTML=`<p>Próximas 4 semanas em ${esc(CLN[cl])}: <b>europeu ${nf(t4e)} mm (${pc(t4e)})</b>, <b>americano ${nf(t4g)} mm (${pc(t4g)})</b>, contra ${nf(t4n)} mm da média.</p><p>${Math.abs(t4e-t4g)>t4n*0.2?'Os modelos divergem: o americano está bem mais chuvoso que o europeu. Nessa situação o mercado costuma esperar a convergência das rodadas; em média o europeu tem acertado mais a partir da segunda semana, mas não sempre.':'Os dois modelos concordam no volume, o que dá mais confiança à previsão.'} Semana 3 em diante, use como tendência: a faixa entre cenários é larga.</p>`;}
 const sv=[...c.seas,L[1]],sx=sv.map((_,i)=>1991+i),avg=c.seas.slice(0,30).reduce((a,b)=>a+b,0)/30;
 bars($('#cl4 svg'),{xs:sx,v:sv,col:(x,i)=>i===sv.length-1?'color-mix(in srgb,var(--s1) 45%,transparent)':x<avg*.85?BAD:C1,line:sx.map(()=>avg),yfmt:v=>nf(v),xlab:y=>String(y),ymin:0,tipf:i=>`<b>Set/${sx[i]} a ago/${sx[i]+1}</b>${i===sv.length-1?' (até agora)':''}<br>${nf(sv[i])} mm · média 1991–2020: ${nf(avg)} mm`});}
['#cl1','#cl2','#cl3','#cl4','#cl5'].forEach(s=>watch(s,drawCL));
(()=>{const nd=(c,d0,n)=>{let s=0;const d=new Date(d0+'T12:00:00');for(let k=0;k<n;k++){const m=d.getMonth();s+=c.norm[m]/new Date(d.getFullYear(),m+1,0).getDate();d.setDate(d.getDate()+1)}return s};
 const pc=(v,n)=>{const p=(v/n-1)*100;return `<span style="color:${p>=15?'var(--s1)':p<=-15?'var(--cherry)':'inherit'}">${p>=0?'+':''}${nf(p,0)}%</span>`};
 const reg=k=>k==='Patrocínio'?'Cerrado':k==='Manhuaçu'?'Matas':'Sul de Minas';
 let t1=`<thead><tr><th>Cidade</th><th class="n">7 dias</th><th class="n">vs média</th><th class="n">30 dias</th><th class="n">vs média</th><th class="n">Desde 1º/set</th><th class="n">vs média</th></tr></thead><tbody>`,t2=`<thead><tr><th>Cidade</th><th class="n">GFS 1–7</th><th class="n">ECMWF 1–7</th><th class="n">Média</th><th class="n">GFS 8–14</th><th class="n">ECMWF 8–14</th><th class="n">Média</th></tr></thead><tbody>`;
 const M=CL[CLN[0]].seas5.map(r=>r[0]);let t3=`<thead><tr><th>Cidade</th>${M.map(m=>`<th class="n">${MES[+m.slice(5)-1]}/${m.slice(2,4)}</th>`).join('')}</tr></thead><tbody>`;
 const S={};
 CLN.forEach(k=>{const c=CL[k],o=c.obs,L=last(c.cum);const n7=nd(c,'2026-11-29',7),n30=nd(c,o[0],30);
  t1+=`<tr><td>${esc(k)} <span class="note">(${reg(k)})</span></td><td class="n">${nf(o[2])}</td><td class="n">${pc(o[2],n7)}</td><td class="n">${nf(o[3])}</td><td class="n">${pc(o[3],n30)}</td><td class="n">${nf(L[1])}</td><td class="n">${pc(L[1],L[2])}</td></tr>`;
  const d=c.det,s=(a,i,j)=>a.slice(i,j).reduce((x,y)=>x+y,0),w1=nd(c,d.t0,7),w2=nd(c,'2026-12-13',7),g1=s(d.gfs,0,7),e1=s(d.ec,0,7),g2=s(d.gfs,7,14),e2=s(d.ec,7,14);
  t2+=`<tr><td>${esc(k)}</td><td class="n">${nf(g1)} ${pc(g1,w1)}</td><td class="n">${nf(e1)} ${pc(e1,w1)}</td><td class="n">${nf(w1)}</td><td class="n">${nf(g2)} ${pc(g2,w2)}</td><td class="n">${nf(e2)} ${pc(e2,w2)}</td><td class="n">${nf(w2)}</td></tr>`;
  t3+=`<tr><td>${esc(k)}</td>${c.seas5.map(r=>{const n=c.norm[+r[0].slice(5)-1];return `<td class="n">${nf(r[1])} mm ${pc(r[1],n)}</td>`}).join('')}</tr>`;
  S[k]={a30:(o[3]/n30-1)*100,aS:(L[1]/L[2]-1)*100,f14:((g1+e1)/2+(g2+e2)/2)/(w1+w2)*100-100,s:c.seas5.map(r=>(r[1]/c.norm[+r[0].slice(5)-1]-1)*100)};});
 $('#clt1').innerHTML=t1+'</tbody>';$('#clt2').innerHTML=t2+'</tbody>';$('#clt3').innerHTML=t3+'</tbody>';
 const sul=['Três Pontas','Guaxupé','Varginha'].map(k=>S[k]),av=f=>sul.reduce((s,x)=>s+f(x),0)/sul.length,word=v=>v>=15?'acima da média':v<=-15?'abaixo da média':'perto da média';
 $('#clread').innerHTML=`<p><b>Sul de Minas:</b> a estação de chuvas começou forte: desde 1º de setembro choveu ${nf(av(x=>x.aS),0)}% acima da média nas três cidades, e nos últimos 30 dias ficou ${word(av(x=>x.a30))} (${av(x=>x.a30)>=0?'+':''}${nf(av(x=>x.a30),0)}%). Para os próximos 14 dias, a média dos dois modelos fica ${word(av(x=>x.f14))}. Nos meses seguintes, o europeu indica janeiro ${word(av(x=>x.s[0]))}, fevereiro ${word(av(x=>x.s[1]))} e março ${word(av(x=>x.s[2]))}.</p>
 <p><b>Cerrado (Patrocínio):</b> ${nf(S['Patrocínio'].aS,0)}% acima da média desde setembro; próximos 14 dias ${word(S['Patrocínio'].f14)}; janeiro ${word(S['Patrocínio'].s[0])} e fevereiro ${word(S['Patrocínio'].s[1])} no europeu. <b>Matas de Minas (Manhuaçu):</b> ${nf(S['Manhuaçu'].aS,0)}% acima desde setembro; próximos 14 dias ${word(S['Manhuaçu'].f14)}, com o americano mais chuvoso que o europeu.</p>
 <p><b>O que isso significa para o café:</b> a florada da safra 2027 já passou e foi prejudicada pelo excesso de chuva e pouca luz em novembro (relatos de florada em ondas no Sul de Minas e na Zona da Mata). De dezembro a março o que importa é o enchimento dos grãos: chuva perto ou acima da média é boa para o tamanho do grão, e o risco passa a ser um veranico (duas a três semanas secas e quentes em janeiro ou fevereiro), que não aparece nas previsões atuais. Para o preço, o clima de agora reforça a ideia de uma safra 2027 de arábica menor por causa da florada, e não por falta de água.</p>`;})();group('cl',v=>{cl=+v;drawCL()});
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
let cf=0;function drawF1(){const A=S.cot,xs=A.map(r=>r[0]);let series,tf,yf=v=>nf(v);
 if(cf===0){series=[{v:A.map(r=>r[2]-r[3]),c:C1},{v:A.map(r=>r[4]),c:CM,dash:1}];leg('#lgf',[[C1,'Fundos: líquido (comprados − vendidos)'],[CM,'Produtores e comerciantes: líquido',1]])}
 else if(cf===1){series=[{v:A.map(r=>r[2]),c:C3},{v:A.map(r=>r[3]),c:C2}];leg('#lgf',[[C3,'Fundos comprados'],[C2,'Fundos vendidos']])}
 else{series=[{v:A.map(r=>(r[2]-r[3])/r[1]*100),c:C1}];yf=v=>v+'%';leg('#lgf',[[C1,'Líquido dos fundos em % dos contratos em aberto']])}
 chart($('#f1 svg'),{xs,series,yfmt:yf,xlab:yrLab,xevery:1,tipf:i=>{const r=A[i];return `<b>${ymLab(r[0])}</b><br>Fundos comprados: ${nf(r[2],1)} mil · vendidos: ${nf(r[3],1)} mil<br>Líquido: ${nf(r[2]-r[3],1)} mil (${nf((r[2]-r[3])/r[1]*100,0)}% do aberto)<br>Comerciais líquido: ${nf(r[4],1)} mil<br>Contratos em aberto: ${nf(r[1],1)} mil`}});}
watch('#f1',drawF1);group('cf',v=>{cf=+v;drawF1()});
/* margem regional */
const RG=S.reg,RN=Object.keys(RG.r),RC=[C1,C2,C3,'#8e5bd0','#c9a227','#d0508a','#6f5b4d'];let mm=0,on=new Set([0,1,2,3]);
$('#regbtn').innerHTML='<span>Mostrar</span>'+RN.map((n,i)=>`<button class="seg rb" data-i="${i}" aria-pressed="${on.has(i)}"><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${RC[i]};margin-right:6px"></i>${esc(n.replace('Sul de Minas · ',''))}</button>`).join('');
document.querySelectorAll('.rb').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;on.has(i)?on.delete(i):on.add(i);b.setAttribute('aria-pressed',on.has(i));drawM1()}));
const MI=[0,1,2,3],ML=['Margem bruta','Margem sobre custo total','Custo variável','Custo total'];
function drawM1(){const ids=[...on];const fm=v=>mm<2?pct(v):brl(v);
 chart($('#m1 svg'),{xs:RG.yrs,series:ids.map(i=>({v:RG.r[RN[i]].map(d=>d?d[MI[mm]]:null),c:RC[i],dots:3})),yfmt:v=>mm<2?v+'%':nf(v),ymin:mm<2?-40:0,xlab:y=>y===2026?'2026*':String(y),
  tipf:k=>`<b>Safra ${RG.yrs[k]}${RG.yrs[k]===2026?' (est.)':''}</b> · preço Cepea ${brl(RG.r[RN[0]][k]?.[4]||0)}<br>`+ids.map(i=>{const d=RG.r[RN[i]][k];return `${esc(RN[i])}: ${d&&d[MI[mm]]!=null?fm(d[MI[mm]]):'—'}`}).join('<br>')});heat();}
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
const X=[
 {cur:'R$',p:45.86,un:'por kg (pacote de 500 g a R$ 22,93, jul/2026)',kp:[['R$ 45,86','preço do kg no supermercado (jul/2026)'],['1,19 kg','de café verde por kg torrado'],['R$ 25,40','de café verde por kg torrado (blend 50% arábica rio, 50% conilon)']],
  r:[['ins',4.8,'Adubo, defensivos, energia e combustível comprados pelo produtor','15–25%','3–8%',0.9],
     ['pro',19.3,'Recebe R$ 24,10 por kg torrado e paga os insumos; o resto cobre mão de obra, máquinas, terra e lucro','52% (arábica, Conab 2026)','36% sobre custo total',8.7],
     ['tra',1.3,'Corretor, cooperativa, rebenefício e frete até a indústria (mercado interno)','2–5%','0,5–2%',0.3],
     ['tor',5.8,'Torra, embalagem (cerca de R$ 2), frete, marketing e lucro','18–25%','2–6%',1.2],
     ['imp',3.2,'ICMS (cesta básica, cerca de 7%); PIS/Cofins zerados','—','—',null],
     ['var',11.5,'Supermercado: loja, pessoal, perdas e lucro','20–28%','1,5–3%',1.1]],
  n:'Café tradicional/extraforte, o mais vendido no Brasil (cerca de 3/4 do volume), feito com blend de arábica de bebida inferior e conilon. Fontes: VR (preço médio do pacote de 500 g, jul/2026); Cepea (arábica e conilon, jul/2026); Conab (custos de produção 2026).'},
 {cur:'R$',p:1254,un:'por kg de pó (xícara a R$ 8,78 com 7 g de café, set/2026)',kp:[['R$ 8,78','expresso pequeno, média de 50 padarias de SP (set/2026)'],['R$ 1.254','preço implícito do kg de café na xícara'],['R$ 0,22','é o café verde dentro de cada xícara']],
  r:[['ins',6.0,'Insumos do produtor','15–25%','3–8%',1.2],
     ['pro',24.0,'Recebe R$ 30,00 por kg torrado (arábica tipo 6)','52%','36% sobre custo total',10.8],
     ['tra',1.6,'Corretor, cooperativa e frete','2–5%','0,5–2%',0.4],
     ['tor',58.4,'Torrefação vende a cerca de R$ 90/kg para food service, muitas vezes com a máquina em comodato','35–50%','8–15%',8],
     ['imp',100,'Simples Nacional ou lucro presumido, cerca de 8% da receita','—','—',null],
     ['caf',1064,'Aluguel, pessoal, máquina, energia, copo, açúcar, perdas e lucro','65–80% (após custo do café e insumos)','8–15%',150]],
  n:'Fontes: Procon-SP, pesquisa em 50 padarias da capital (22–23/set/2026); Cepea (arábica, set/2026). Preço de venda da torrefação ao food service é estimativa (faixa comum de R$ 70 a R$ 120/kg). Na cafeteria de especial, o café verde custa mais (prêmio de 20% a 100%), mas a xícara também.'},
 {cur:'US$',p:20.39,un:'por kg (US$ 9,25 por libra, out/2026)',kp:[['US$ 20,39','preço do kg de café moído no supermercado dos EUA (BLS, out/2026)'],['R$ 104,60','o mesmo kg em reais (R$ 5,13 por dólar)'],['US$ 6,46','arábica brasileiro FOB Santos por kg torrado']],
  r:[['ins',1.17,'Insumos do produtor no Brasil','15–25%','3–8%',0.23],
     ['pro',4.67,'Recebe US$ 5,84 por kg torrado','52%','36% sobre custo total',2.1],
     ['tra',0.92,'Cooperativa e corretor (US$ 0,31), exportador até FOB Santos (US$ 0,31), frete marítimo, seguro e importação (US$ 0,30)','2–5%','0,5–2%',0.15],
     ['tor',8.13,'Torrefação nos EUA: torra, embalagem, marca, distribuição e lucro','35–45%','12–20% (JDE Peet’s, Smucker)',1.3],
     ['imp',0,'Café em supermercado é isento de imposto sobre vendas na maioria dos estados; tarifa extra sobre o café brasileiro foi retirada em 2026','—','—',null],
     ['var',5.5,'Supermercado americano','25–30%','1,5–3%',0.4]],
  n:'Fontes: BLS (preço médio do café 100% torrado e moído, out/2026, via FRED APU0000717311); Cepea (arábica em US$, out/2026); Comex Stat (preço FOB). A torrefação americana compra blends de várias origens; aqui o cálculo usa só arábica brasileiro como matéria-prima.'}];
const fm=(c,v,d)=>v==null?'—':c+' '+v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});
function drawX(k){const x=X[k],d=x.p>200?0:2;
 $('#xk').innerHTML=x.kp.map(a=>`<div class="kpi"><b>${a[0]}</b><span>${a[1]}</span></div>`).join('');
 $('#xbar').innerHTML=x.r.filter(r=>r[1]>0).map(r=>{const w=r[1]/x.p*100;return `<div title="${EC[r[0]][0]}: ${w.toFixed(1)}%" style="flex:${r[1]} 0 0;background:${EC[r[0]][1]};min-width:3px;display:flex;align-items:center;justify-content:center;color:#fff;font:700 13px 'Libre Franklin',sans-serif;overflow:hidden;white-space:nowrap">${w>=7?Math.round(w)+'%':''}</div>`}).join('');
 $('#xlg').innerHTML=x.r.map(r=>`<i style="background:${EC[r[0]][1]}"></i>${EC[r[0]][0]} ${(r[1]/x.p*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`).join(' &nbsp; ');
 $('#xt').innerHTML=`<thead><tr><th>Elo</th><th class="n">Fica com (${x.cur}/kg)</th><th class="n">% do preço final</th><th class="n">Lucro estimado (${x.cur}/kg)</th><th>Margem bruta típica</th><th>Margem líquida típica</th><th>O que esse dinheiro paga</th></tr></thead><tbody>`+x.r.map(r=>`<tr><td><i style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${EC[r[0]][1]};margin-right:6px"></i>${EC[r[0]][0]}</td><td class="n">${fm(x.cur,r[1],d)}</td><td class="n">${(r[1]/x.p*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</td><td class="n">${fm(x.cur,r[5],d)}</td><td>${r[3]}</td><td>${r[4]}</td><td>${r[2]}</td></tr>`).join('')+`<tr style="font-weight:700"><td>Consumidor paga</td><td class="n">${fm(x.cur,x.p,d)}</td><td class="n">100%</td><td></td><td></td><td></td><td>${x.un}</td></tr></tbody>`;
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
const BXR={2005:'Matas de Minas tem ciclo próprio, com florada mais tardia e muita lavoura de montanha; o ciclo fica deslocado em relação ao Sul de Minas.',2007:'Seca no fim de 2006 e começo de 2007; variação pequena.',2009:'Lavouras renovadas entrando em produção e revisão da estimativa municipal do IBGE.',2011:'Matas de Minas com ciclo invertido em relação ao resto de Minas; chuva boa na florada de 2010.',2013:'Ano que deveria ser de baixa ficou estável: florada boa em 2012 e lavouras novas compensaram.',
 2014:'Seca e calor recorde em janeiro e fevereiro de 2014, na fase de enchimento dos grãos: o ano de alta virou ano de queda.',2015:'Efeito da seca de 2014: plantas esgotadas e pouco ramo novo; a recuperação ficou para 2016.',2016:'Volta forte depois de dois anos ruins (2014 e 2015), com plantas descansadas e chuva boa na florada. O salto de Três Pontas parte de uma base muito baixa.',2017:'Lavouras renovadas após a seca de 2014 entrando em produção.',2018:'Safra recorde no Brasil todo; o ano anterior já tinha subido por renovação.',2019:'Calor e veranico entre dezembro de 2018 e janeiro de 2019.',
 2022:'Geadas de julho de 2021 e seca de 2021 no Sul de Minas e no Cerrado: o ano de alta veio com queda.',2023:'Recuperação depois da geada: o ciclo foi reiniciado pelas geadas e pelas podas de 2021, então 2023 subiu mesmo sendo ano de baixa no ciclo antigo.',2024:'Ciclo reiniciado pela geada de 2021: a alta de 2024 segue a de 2023. Calor e chuva irregular na florada de 2023 limitaram o ganho.'};
const bxr=(y,v)=>y===2025?(v<0?'Seca e calor de 2024, com florada fraca em setembro e outubro de 2024: a safra de alta veio menor.':'Recuperação local depois de um 2024 fraco; o resultado varia muito de município para município.'):Math.abs(v)<3?'Variação pequena (menos de 3%): na prática a safra ficou estável, e o ciclo achatou mais do que quebrou. '+(BXR[y]||''):(BXR[y]||'Sem um evento climático marcante: provavelmente poda, renovação de lavouras ou revisão da estimativa do IBGE.');
function drawBX(){const [nm,y0,p]=BNS[bn];const yo=p.map((v,i)=>i&&p[i-1]&&v!=null?(v/p[i-1]-1)*100:null);const rows=[];
 for(let i=2;i<p.length;i++){if(yo[i]==null||yo[i-1]==null||y0+i<2000)continue;if((yo[i]>0)===(yo[i-1]>0))rows.push([y0+i,yo[i-1],yo[i]])}
 $('#bnx').innerHTML=`<thead><tr><th>Ano</th><th class="n">Ano anterior</th><th class="n">Este ano</th><th>O que esperar pelo ciclo</th><th>Motivo provável</th></tr></thead><tbody>`+(rows.length?rows.map(r=>`<tr><td>${bn===0?sy(r[0]):r[0]}</td><td class="n">${r[1]>0?'+':''}${nf(r[1],0)}%</td><td class="n">${r[2]>0?'+':''}${nf(r[2],0)}%</td><td>${r[1]>0?'queda':'alta'}</td><td>${bxr(r[0],r[2])}</td></tr>`).join(''):'<tr><td colspan="5">Nenhum ano fora do padrão desde 2000.</td></tr>')+'</tbody>';}
drawBX();group('bn',()=>drawBX());
/* ===== curva e spreads ===== */
(()=>{const cv=S.spr.curve,ML={F:'jan',G:'fev',H:'mar',J:'abr',K:'mai',M:'jun',N:'jul',Q:'ago',U:'set',V:'out',X:'nov',Z:'dez'},lab=c=>ML[c[0]]+'/'+c.slice(1);
 watch('#cv1',()=>chart($('#cv1 svg'),{xs:cv.map(c=>c[0]),series:[{v:cv.map(c=>c[2]),c:C1,dots:4,w:2.6}],nomean:1,yfmt:v=>nf(v),xlab:c=>lab(c),xevery:1,tipf:i=>`<b>Vencimento ${lab(cv[i][0])}</b><br>${nf(cv[i][2],2)} US¢/lb<br>Fechamento de ${cv[i][1].split('-').reverse().join('/')}${i?`<br>Diferença para o anterior: ${nf(cv[i][2]-cv[i-1][2],2)}`:''}`}));
 const m1=Object.fromEntries(S.spr.s1),m2=Object.fromEntries(S.spr.s2),ds=[...new Set([...S.spr.s1.map(r=>r[0]),...S.spr.s2.map(r=>r[0])])].sort();
 const dl=d=>d.slice(6)+'/'+d.slice(4,6)+'/'+d.slice(2,4);
 watch('#cv2',()=>chart($('#cv2 svg'),{xs:ds,series:[{v:ds.map(d=>m1[d]??null),c:C1},{v:ds.map(d=>m2[d]??null),c:C2}],keep0:1,yfmt:v=>nf(v),xlab:(d,i)=>d.slice(6)<='07'&&['01','04','07','10'].includes(d.slice(4,6))?MES[+d.slice(4,6)-1]+'/'+d.slice(2,4):'',xevery:1,tipf:i=>`<b>${dl(ds[i])}</b><br>Dez/26 − Mar/27: ${m1[ds[i]]==null?'—':nf(m1[ds[i]],2)}<br>Mar/27 − Mai/27: ${m2[ds[i]]==null?'—':nf(m2[ds[i]],2)}`}));
 const a=cv[1][2],z=last(cv)[2],l1=last(S.spr.s1),l2=last(S.spr.s2),mn1=Math.min(...S.spr.s1.map(r=>r[1])),mx1=Math.max(...S.spr.s1.map(r=>r[1]));
 $('#cvt').innerHTML=`<b>Leitura de hoje:</b> a curva está ${a>z?'<b>invertida</b>':'<b>normal (em contango)</b>'}: o Mar/27 vale ${nf(a,2)}¢, ${nf(Math.abs(a-z),1)}¢ (${nf(Math.abs(a/z-1)*100,1)}%) ${a>z?'acima':'abaixo'} do ${lab(last(cv)[0])} (${nf(z,2)}¢). O spread Dez/26 − Mar/27 fechou em ${nf(l1[1],2)}¢ em ${dl(l1[0])} (entre ${nf(mn1,1)} e ${nf(mx1,1)} desde dez/2024) e o Mar/27 − Mai/27 em ${nf(l2[1],2)}¢. Spread positivo e alto combina com o que mostram os estoques certificados (o menor nível desde 2002): o café disponível para entrega em NY está escasso, e o mercado paga prêmio para ter café agora. A inclinação para baixo até 2028 também mostra que o mercado espera mais oferta à frente. Quando o spread começa a cair para perto de zero ou negativo, é sinal de que o aperto está acabando.`;})();
/* ===== ENSO ===== */
(()=>{const O=S.oni.filter(r=>+r[0].slice(3)>=1995),L=last(O),xs=O.map(r=>r[0]),v=O.map(r=>r[1]);
 const col=x=>x>=0.5?'#c2453a':x<=-0.5?'#2f6db5':'var(--line)';
 watch('#en1',()=>bars($('#en1 svg'),{xs,v,col,yfmt:v=>(v>0?'+':'')+nf(v,1)+'°',xlab:(x,i)=>x.startsWith('DJF')&&+x.slice(3)%5===0?x.slice(3):'',xevery:1,tipf:i=>`<b>${xs[i].slice(0,3)} ${xs[i].slice(3)}</b><br>ONI: ${v[i]>0?'+':''}${nf(v[i],2)} °C<br>${v[i]>=1.5?'El Niño forte':v[i]>=0.5?'El Niño':v[i]<=-1.5?'La Niña forte':v[i]<=-0.5?'La Niña':'Neutro'}`}));
 const pk=(a,b)=>Math.max(...S.oni.filter(r=>{const y=+r[0].slice(3);return y>=a&&y<=b}).map(r=>r[1]));
 $('#enk').innerHTML=[[(L[1]>0?'+':'')+nf(L[1],2)+' °C','ONI de set–nov/2026: El Niño forte'],['> 79%','chance de seguir forte até jan–mar/2027 (CPC, 12/nov)'],[nf(pk(2015,2016),1)+' °C','pico de 2015/16, o maior antes deste'],[nf(pk(1997,1998),1)+' °C','pico de 1997/98']].map(k=>`<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
 $('#ent').innerHTML=`<p>O Pacífico está em <b>El Niño forte</b>: o ONI de setembro a novembro chegou a ${nf(L[1],2)} °C, e a região Niño 3.4 estava em +2,5 °C na última semana do boletim. O CPC espera que ele siga forte ou muito forte até o começo de 2027 e só então comece a enfraquecer; há chance de ser um dos maiores já medidos.</p><p><b>Para o arábica de Minas</b>, o verão de 2026/27 é a fase de enchimento dos grãos da safra 2027. O risco do El Niño ali é mais de <b>calor e veranicos</b> do que de falta de chuva no total: vale acompanhar a seção de clima acima semana a semana.</p><p><b>Para o preço</b>, o efeito mais conhecido vem da Ásia: El Niños fortes trouxeram seca para o robusta do Vietnã e da Indonésia em 2015/16 e em 2023/24, e em 2024 o robusta bateu recorde. Robusta caro encarece a mistura e sustenta o arábica, porque as torrefações têm menos espaço para trocar um pelo outro. O momento crítico no Vietnã é a florada, de janeiro a março de 2027.</p>`;})();
/* ===== mapas NOAA ===== */
(()=>{const B='https://www.cpc.ncep.noaa.gov/products/Precip_Monitoring/Figures/';
 const M=[['SA/p.7day.figa.gif','Chuva dos últimos 7 dias'],['SA/p.7day.figb.gif','Anomalia dos últimos 7 dias'],['SA/p.30day.figa.gif','Chuva dos últimos 30 dias'],['SA/p.30day.figb.gif','Anomalia dos últimos 30 dias'],['SA/p.90day.figb.gif','Anomalia dos últimos 90 dias'],['GFS/SA_curr.p.gfs1a.gif','Previsão GFS, semana 1'],['GFS/SA_curr.p.gfs1b.gif','Previsão GFS, semana 1, anomalia'],['GFS/SA_curr.p.gfs2a.gif','Previsão GFS, semana 2'],['GFS/SA_curr.p.gfs2b.gif','Previsão GFS, semana 2, anomalia']];
 const el=$('#maps');el.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px;margin:12px 0';
 const live=!/claude|frame|localhost/.test(location.hostname);
 el.innerHTML=M.map(([u,t])=>`<figure style="margin:0"><a href="${B+u}" target="_blank" rel="noopener">${live?'':'<div class="note" style="border:1px dashed var(--line);border-radius:6px;padding:28px 10px;text-align:center">O mapa aparece no site publicado no GitHub. Aqui, clique para abrir na NOAA.</div>'}<img ${live?'':'hidden '}data-src="${B+u}" src="${live?B+u:''}" alt="${t}" loading="lazy" style="width:100%;border:1px solid var(--line);border-radius:6px;background:#fff" onerror="this.outerHTML='<div class=&quot;note&quot; style=&quot;border:1px dashed var(--line);border-radius:6px;padding:28px 10px;text-align:center&quot;>O mapa aparece no site publicado no GitHub. Aqui, clique para abrir na NOAA.</div>'"></a><figcaption class="note">${t} (NOAA/CPC)</figcaption></figure>`).join('');})();
}
