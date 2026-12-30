{
const STG=['Origem','Comercialização','Mercado e logística','Indústria','Consumo'];
const MAPA=__MAPA__,E=MAPA.elos;
const $=s=>document.querySelector(s), esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>(v<0?'−':'')+Math.abs(v).toFixed(0)+'%', brl=v=>Math.round(v).toLocaleString('pt-BR')+' R$';
const tip=$('#tip');
const showTip=(e,h)=>{tip.innerHTML=h;tip.style.display='block';tip.style.maxWidth=Math.min(340,innerWidth-16)+'px';const w=tip.offsetWidth,hh=tip.offsetHeight;let x=e.clientX+14;if(x+w>innerWidth-8)x=e.clientX-w-14;x=Math.max(8,Math.min(x,innerWidth-w-8));let y=e.clientY+14;if(y+hh>innerHeight-8)y=e.clientY-hh-14;y=Math.max(8,Math.min(y,innerHeight-hh-8));tip.style.left=x+'px';tip.style.top=y+'px'};
const hideTip=()=>{tip.style.display='none'};
/* ---------- mapa ---------- */
let metric='mg', sel=2;
const LV={conc:['Muito baixa','Baixa','Média','Alta','Muito alta'],bar:['Muito baixa','Baixa','Média','Alta','Muito alta'],pod:['Muito baixo','Baixo','Médio','Alto','Muito alto'],mg:['< 5%','5% a 15%','15% a 30%','30% a 50%','> 50%']};
const lvl=(e,m)=>{const v=e[m];if(v==null)return -1;if(m==='mg')return v<5?0:v<15?1:v<30?2:v<50?3:4;return v-1};
const fillOf=k=>k<0?'var(--na)':'var(--r'+k+')', inkOf=k=>k>=3?'var(--rt4)':'var(--rt0)';
function legend(){$('#leg').innerHTML=LV[metric].map((t,i)=>`<i style="background:var(--r${i})"></i>${t}`).join(' ')+' <i style="background:var(--na);margin-left:8px"></i>não se aplica'}
const map=$('#mapsvg');
const LAY=[[0,.3],[0,.7],[1,.5],[2,.5],[3,.3],[3,.7],[4,.5],[5,.28],[5,.72],[6,.5],[7,.3],[7,.7],[8,.5]];
const BANDS=[[0,2,0],[3,4,1],[5,5,2],[6,6,3],[7,8,4]];
const EDG=[[0,2],[1,2],[2,3],[3,4],[3,5],[4,6],[5,6],[6,7],[7,9],[9,10],[9,11],[10,12],[11,12]];
function drawMap(){
 const W=map.clientWidth,H=map.clientHeight;if(W<50||H<50)return;const narrow=W<560,fs=narrow?13:15,ph=fs+18;
 const lab=narrow?0:132, x0=lab+12, x1=W-12, top=narrow?22:10, rh=(H-top-10)/9;
 const P=E.map((e,i)=>{const [r,f]=LAY[i];const w=((i+1)+' '+e.n).length*fs*0.56+26;return {x:x0+(x1-x0)*f,y:top+rh*(r+.5),w}});
 let s='<defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" fill="var(--r3)"/></marker></defs>';
 BANDS.forEach(([a,b,k],j)=>{const y=top+rh*a,h=rh*(b-a+1);s+=`<rect x="0" y="${y}" width="${W}" height="${h}" fill="${j%2?'var(--panel)':'transparent'}"/>`;
  s+=narrow?`<text x="6" y="${y+14}" font-size="12" font-weight="600" style="fill:var(--mute);stroke:none">${STG[k]}</text>`:`<text x="12" y="${y+h/2+5}" font-size="14" font-weight="600" style="fill:var(--mute);stroke:none">${STG[k]}</text>`});
 const curve=(a,b)=>{const y1=a.y+ph/2,y2=b.y-ph/2-2,m=(y1+y2)/2;return `M${a.x},${y1} C${a.x},${m} ${b.x},${m} ${b.x},${y2}`};
 EDG.forEach(([a,b])=>{s+=`<path d="${curve(P[a],P[b])}" fill="none" stroke="var(--r3)" stroke-width="2" marker-end="url(#ar)"/>`});
 {const a=P[5],b=P[9],xr=Math.min(x1-4,Math.max(a.x+a.w/2,b.x+b.w/2)+(narrow?14:40));s+=`<path d="M${a.x+a.w/2},${a.y} C${xr},${a.y} ${xr},${b.y} ${b.x+b.w/2+2},${b.y}" fill="none" stroke="var(--r3)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ar)"/>`;
  if(!narrow)s+=`<text x="${xr-8}" y="${(P[8].y+b.y)/2+5}" text-anchor="end" font-size="13" style="fill:var(--mute)">mercado interno</text>`;}
 {const a=P[8],b=P[6];s+=`<path d="M${a.x},${a.y-ph/2} C${a.x},${b.y} ${a.x},${b.y} ${b.x+b.w/2+2},${b.y}" fill="none" stroke="var(--r3)" stroke-width="2" stroke-dasharray="2 4" marker-end="url(#ar)"/>`;
  if(!narrow)s+=`<text x="${a.x+8}" y="${(a.y+b.y)/2+4}" font-size="13" style="fill:var(--mute)">preço de referência</text>`;}
 E.forEach((e,i)=>{const k=lvl(e,metric),p=P[i],t=(i+1)+' '+e.n,on=i===sel;
  s+=`<g class="node" tabindex="0" role="button" data-i="${i}" aria-label="${esc(e.f)}" style="cursor:pointer"><rect x="${p.x-p.w/2}" y="${p.y-ph/2}" width="${p.w}" height="${ph}" rx="${ph/2}" fill="${fillOf(k)}" stroke="var(--ink)" stroke-width="${on?3:1}"/><text x="${p.x}" y="${p.y+fs*.36}" text-anchor="middle" font-size="${fs}" font-weight="${on?800:600}" style="fill:${inkOf(k)};stroke:none">${esc(t)}</text></g>`});
 map.innerHTML=s;
}
const mapRO=new ResizeObserver(drawMap);mapRO.observe(map);
const dots=v=>v==null?'':`<span class="lvl" aria-hidden="true">${[0,1,2,3,4].map(i=>`<i class="${i<v?'on':''}"></i>`).join('')}</span>`;
function ficha(){
 const e=E[sel];
 let h=`<div class="stage">Elo ${sel+1} de 13 · ${STG[e.s]}</div><h2 style="margin-top:4px">${esc(e.f)}</h2>
 <div style="display:flex;gap:18px;align-items:flex-end;margin-top:14px;flex-wrap:wrap"><div><b class="note" style="display:block">Mg% bruta</b><span class="mgbig">${esc(e.mgV)}</span></div><div class="note">${dots(e.conc)}concentração<br>${dots(e.bar)}barreira de entrada<br>${dots(e.pod)}poder de barganha</div></div>
 <div class="kv">
 <div><b>Tamanho de mercado</b>${esc(e.tam)}</div>
 <div><b>Principais players</b>${esc(e.pl)}</div>
 <div><b>Concentração</b>${esc(e.concT)}</div>
 <div><b>Margem</b>${esc(e.mgT)}</div>
 <div><b>Barreira de entrada</b>${esc(e.barT)}</div>
 <div><b>Capital para entrar</b>${esc(e.cap)}</div>
 <div><b>Poder de barganha</b>${esc(e.podT)}</div>
 <div><b>Quanto vale 1% de share</b>${esc(e.sh)}</div>
 <div><b>Regiões</b>${esc(e.reg)}</div></div>`;
 if(e.sub)h+=`<h3 style="margin-top:18px">Sub-elos</h3><table class="stack"><thead><tr><th>Sub-elo</th><th>Tamanho</th><th>Concentração</th><th>Margem</th><th>Capital ou barreira</th></tr></thead><tbody>${e.sub.map(r=>`<tr>${r.map((c,j)=>j?`<td>${esc(c)}</td>`:`<td><b>${esc(c)}</b></td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">* estimativa</p>`;
 if(sel===2)h+=`<p><a href="#margem" style="color:var(--ink);font-weight:600">Ver a margem do produtor safra a safra</a></p>`;
 $('#ficha').innerHTML=h;
}
const pick=i=>{sel=i;drawMap();ficha()};
map.addEventListener('click',ev=>{const g=ev.target.closest('.node');if(g)pick(+g.dataset.i)});
map.addEventListener('keydown',ev=>{const g=ev.target.closest('.node');if(g&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();pick(+g.dataset.i);setTimeout(()=>{const n=map.querySelector(`.node[data-i="${g.dataset.i}"]`);n&&n.focus()},0)}});
const group=(attr,fn)=>document.querySelectorAll(`[data-${attr}]`).forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll(`[data-${attr}]`).forEach(x=>x.setAttribute('aria-pressed',x===b));fn(b.dataset[attr])}));
group('m',m=>{metric=m;legend();drawMap()});
legend();ficha();
