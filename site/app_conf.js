/* conferente: faixa no topo (verde = dados conferidos, amarela = avisos), marca nas seções afetadas
   e, para scripts/conferir.py, um bloco oculto (id conferencia-site) com os números que o site calculou */
(()=>{try{
 const CF=S.conf,el=document.querySelector('#conf'),now=new Date(),brt=t=>new Date(t.getTime()-3*36e5);
 const dm=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'',hm=d=>d.toISOString().slice(11,16);
 // última rodada esperada: o dia útil mais recente às 04h30 de Brasília, com 1h30 de folga
 const esperada=(()=>{const d=brt(now);d.setUTCHours(6,0,0,0);if(brt(now)<d)d.setUTCDate(d.getUTCDate()-1);while([0,6].includes(d.getUTCDay()))d.setUTCDate(d.getUTCDate()-1);return new Date(d.getTime()+3*36e5)})();
 if(el&&CF){
  const g=new Date(CF.gerado),gb=brt(g),hoje=brt(now).toISOString().slice(0,10),quando=(gb.toISOString().slice(0,10)===hoje?'hoje':'em '+dm(gb.toISOString()))+' às '+hm(gb);
  const it=CF.itens.slice();
  if(g<esperada)it.unshift({nivel:'aviso',tipo:'rodada',msg:`A rodada das 5h de hoje não aconteceu: os dados são da rodada de ${dm(gb.toISOString())} às ${hm(gb)}. Bolsa e dólar ao vivo seguem atualizando.`});
  const NM={velho:'Dado atrasado',falha:'Download falhou',salto:'Salto estranho',conta:'Conta não bate',data_fixa:'Data fixa',site:'Erro no site',rodada:'Rodada pulada'};
  const er=it.filter(i=>i.nivel==='erro').length,ok=!it.length;
  const li=i=>`<li><b>${NM[i.tipo]||'Aviso'}:</b> ${esc(i.msg)}${i.secao&&document.getElementById(i.secao)?` <a href="#${i.secao}">ver</a>`:''}</li>`;
  el.className='conf '+(ok?'ok':er?'er':'av');
  el.innerHTML=ok?`<span>✓ Dados conferidos ${quando}: ${CF.checagens} checagens, tudo certo.</span>`
   :`<details><summary>⚠ ${it.length} ${it.length>1?'pontos':'ponto'} para conferir nos dados (rodada ${quando}). <u>Ver quais</u></summary><ul>${it.map(li).join('')}</ul><p class="note">O site continua mostrando os números, mas os marcados acima podem estar atrasados ou errados. As outras ${CF.checagens-CF.itens.length} checagens passaram.</p></details>`;
  // marca na seção afetada
  const curto=i=>i.tipo==='velho'&&i.desde?`desatualizado desde ${dm(i.desde)}`:i.tipo==='falha'?(i.desde?`não atualiza desde ${dm(i.desde)}`:'atualização falhou'):i.tipo==='salto'?'salto a conferir':i.tipo==='conta'?'conta a conferir':'a conferir';
  const por={};CF.itens.forEach(i=>(i.secoes||[i.secao]).forEach(x=>{if(x)(por[x]=por[x]||[]).push(i)}));
  Object.entries(por).forEach(([s,L])=>{const h=document.querySelector('#'+s+' h2');if(!h)return;const sp=document.createElement('span');sp.className='confmk';sp.textContent='⚠ '+[...new Set(L.map(curto))].join(' · ');sp.title=L.map(i=>i.msg).join('\n');h.appendChild(sp)});
 }
 // para o conferente (lido por scripts/conferir.py num Chrome sem tela)
 setTimeout(()=>{try{const bad=[],frases=[],rx=/\bNaN\b|\bundefined\b|\bInfinity\b|\[object /;
  document.querySelectorAll('section.band').forEach(s=>{const c=s.cloneNode(true);c.querySelectorAll('style,script').forEach(x=>x.remove());const m=c.textContent.match(rx);if(m)bad.push([s.id,m[0]]);const f=c.textContent.match(/(?<![+−\-\d,.])\d+(?:,\d+)?% da (?:média|normal)/);if(f)frases.push([s.id,f[0]])});
  const AG=(window.__AG||[]).filter(a=>a[1]&&!/todo dia/.test(a[0])).map(a=>[a[2],a[1]]);
  const p=document.createElement('pre');p.id='conferencia-site';p.hidden=true;
  p.textContent=JSON.stringify(Object.assign({},window.__conf||{},{ruins:bad,frases,agenda:AG,erros:window.__jserr||[]}));document.body.appendChild(p)}catch(e){console.error('conferente',e)}},2500);
}catch(e){console.error('conferente',e)}})();
