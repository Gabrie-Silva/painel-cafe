/* o que é divulgado pela fonte e o que é conta nossa (data/origem.json): linha sob cada título, etiqueta em cada número-chave e nas colunas calculadas */
(()=>{try{
 const O=S.orig,TX={d:['divulgado','Número como a fonte publicou; no máximo mudamos a unidade'],n:['conta nossa','Calculado por nós a partir de dados divulgados']};
 const et=k=>`<i class="og ${k}" title="${TX[k][1]}">${TX[k][0]}</i>`,falta=[];
 document.querySelectorAll('section.band').forEach(s=>{const o=O.sec[s.id],h=s.querySelector('h2');if(!h||O.sem.includes(s.id))return;if(!o){falta.push('seção '+s.id);return}
  const p=document.createElement('p');p.className='ogl';p.innerHTML=`<span>${et('d')} ${esc(o.d)}.</span><span>${et('n')} ${esc(o.n)}.</span>`;h.after(p);
  Object.entries(O.sub[s.id]||{}).forEach(([t,k])=>{const x=[...s.querySelectorAll('h3')].find(e=>e.textContent.trim().startsWith(t));if(x)x.insertAdjacentHTML('beforeend',' '+et(k));else falta.push(`subtítulo "${t}"`)})});
 const T=k=>{const [a,i]=k.split(':');return i===undefined?document.getElementById(a):[...document.querySelectorAll('#'+a+' table')].filter(t=>!t.id)[+i]};
 const marca=aviso=>{
  Object.entries(O.kpi).forEach(([id,k])=>{const b=document.getElementById(id),c=b?[...b.children]:[];if(aviso&&(!b||c.length&&c.length!==k.length))falta.push('números de '+id);
   c.forEach((e,i)=>{const v=e.querySelector('b');if(v&&k[i]&&!e.querySelector('.og'))v.insertAdjacentHTML('afterend',et(k[i]))})});
  Object.entries(O.tab).forEach(([id,cs])=>{const t=T(id),r=t&&t.querySelector('tr'),h=r?[...r.children]:[];if(!h.length){if(aviso&&!t)falta.push('tabela '+id);return}
   cs.forEach(i=>{const x=h[i<0?h.length+i:i];if(!x){if(aviso)falta.push(`tabela ${id}, coluna ${i}`)}else if(!x.querySelector('.og'))x.insertAdjacentHTML('beforeend','<br>'+et('n'))})})};
 marca(false);
 let q=0;new MutationObserver(()=>{if(!q)q=setTimeout(()=>{q=0;marca(false)},30)}).observe(document.body,{childList:true,subtree:true});
 setTimeout(()=>{marca(true);(window.__conf=window.__conf||{}).origem=falta},2000);
}catch(e){console.error('origem',e)}})();
