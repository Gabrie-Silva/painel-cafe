/* faixa de cotações do topo (tema 17/dez): Cocatrel, Cepea, NY ao vivo e dólar ao vivo */
(()=>{try{const el=document.querySelector('#tick');const nf=(v,d=0)=>v==null||isNaN(v)?'—':v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});if(!el)return;
 const dm=d=>d.slice(8,10)+'/'+d.slice(5,7),hm=t=>new Date(t*1000-3*36e5).toISOString().slice(11,16),pc=(a,b)=>b?(a/b-1)*100:null;
 const hmx=t=>{const d=new Date(t*1000-3*36e5).toISOString(),h=new Date(Date.now()-3*36e5).toISOString().slice(0,10);return (d.slice(0,10)===h?'hoje ':dm(d.slice(0,10))+' ')+d.slice(11,16)};
 const vr=v=>v==null?'':`<i class="${v>0.05?'u':v<-0.05?'d':''}">${v>0?'+':''}${nf(v,1)}%</i>`;
 const it=(l,v,c)=>`<div><small>${l}</small><b>${v}</b>${c||''}</div>`;
 const draw=a=>{const out=[];
  const ck=Object.keys(S.coc||{}).filter(d=>S.coc[d]['COC 01']).sort(),c1=ck[ck.length-1],c0=ck[ck.length-2];
  if(c1)out.push(it(`Cocatrel COC 01 · ${dm(c1)}`,'R$ '+nf(S.coc[c1]['COC 01'],0),vr(pc(S.coc[c1]['COC 01'],c0&&S.coc[c0]['COC 01']))));
  const pk=Object.keys(S.cepd).sort(),p1=pk[pk.length-1],p0=pk[pk.length-2];
  out.push(it(`Cepea arábica · ${dm(p1)}`,'R$ '+nf(S.cepd[p1][0],0),vr(pc(S.cepd[p1][0],S.cepd[p0][0]))));
  const k=a&&a.kc&&a.kc[a.ref],h=a&&a.hist&&a.hist[a.ref];
  if(k&&k.p&&h){const day=new Date(k.t*1000-3*36e5).toISOString().slice(0,10),pv=Object.keys(h).filter(d=>d<day).sort().pop();
   out.push(it(`Bolsa de NY · ${window.codMes?codMes(a.ref):a.ref} · ${hmx(k.t)}`,nf(k.p,2)+' ¢/lb',vr(pv&&pc(k.p,h[pv]))))}
  else{const kk=Object.keys(S.kcd).sort(),k1=kk[kk.length-1],k0=kk[kk.length-2];out.push(it(`Bolsa de NY · ${dm(k1)}`,nf(S.kcd[k1],2)+' ¢/lb',vr(pc(S.kcd[k1],S.kcd[k0]))))}
  if(a&&a.fx&&a.fx.p)out.push(it(`Dólar · ${hmx(a.fx.t)}`,'R$ '+nf(a.fx.p,2),''));
  el.innerHTML=out.join('')};
 draw(S.aov);fetch('aovivo.json?t='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(a=>{if(a)draw(a)}).catch(()=>{});
}catch(e){console.error('faixa',e)}})();
