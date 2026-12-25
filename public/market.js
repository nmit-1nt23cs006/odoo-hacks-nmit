'use strict';
const $=id=>document.getElementById(id);
const art={
 notebook:['#ece5d9','#d4633d',`<g transform="rotate(9 120 100)"><rect x="61" y="23" width="121" height="161" rx="7" fill="#87371f"/><rect x="63" y="22" width="116" height="158" rx="6" fill="#fffaeb"/><rect x="59" y="16" width="120" height="158" rx="6" fill="#ce5933"/><path d="M74 16v158M162 16v158" stroke="#8c351b" stroke-width="5"/><path d="M86 46h62v39H86z" fill="#ffefcd"/><text x="117" y="63" text-anchor="middle" font-size="12" font-family="Georgia" fill="#573126">NOTES</text><path stroke="#9c6e50" d="M97 72h40"/></g>`],
 tote:['#eadfbf','#f4e5c6',`<path d="M84 81Q77 18 119 18T156 81" stroke="#c6ac77" fill="none" stroke-width="12"/><path d="M43 60h154l-9 119H52z" fill="#f9efda"/><path d="M52 168h136l-5 14H57z" fill="#c7b183"/><path d="M45 68h150M55 63l8 109M186 63l-7 109" stroke="#c4af8c" fill="none" stroke-dasharray="3 2"/><path fill="#315442" d="M120 150Q65 117 98 93q23 15 22 57Q115 96 151 90q18 33-31 60"/>`],
 bottle:['#dde7e8','#567a79',`<rect x="96" y="9" width="48" height="32" rx="8" fill="#233937"/><path d="M99 36h42v10q15 10 15 22v104q0 12-12 12H96q-12 0-12-12V68q0-12 15-22z" fill="#628782"/><path d="M100 39h40M86 172h68" stroke="#dce1d9" stroke-width="6"/><path d="M97 63v100" stroke="#fff" opacity=".3" stroke-width="8"/><path d="M145 63v100" stroke="#1e4543" opacity=".3" stroke-width="9"/><path d="M119 135l10-19 10 19z" fill="#eae5c8"/>`],
 pencils:['#f5e4c6','#ed9c38',Array.from({length:6},(_,i)=>`<g transform="rotate(24 120 100) translate(${66+i*18} ${i%2*10})"><rect y="20" width="14" height="135" fill="${i%2?'#325944':'#e48d28'}"/><path d="M0 155h14l-7 24z" fill="#e3bf8e"/><path d="M4 170h6l-3 9z" fill="#252525"/><path d="M0 30h14" stroke="#e7dbc9" stroke-width="7"/><path d="M3 35v120" stroke="#fff" opacity=".35" stroke-width="3"/></g>`).join('')],
 pouch:['#dce5d3','#34634d',`<path d="M29 61h182l9 90H20z" fill="#30513f"/><path d="M32 66h176l-6 78H38z" fill="#47745a"/><path d="M32 67h176" stroke="#e7c176" stroke-width="6" stroke-dasharray="2 1"/><rect x="47" y="64" width="10" height="26" rx="4" fill="#ecc573"/><rect x="96" y="94" width="48" height="24" rx="2" fill="#e8ddbf"/><path d="M106 106h28" stroke="#335841" stroke-width="3"/>`],
 mug:['#ecdfd6','#e79451',`<path d="M155 77c71-25 65 68 0 61" stroke="#b75831" fill="none" stroke-width="17"/><path d="M40 56h127l-8 90q-2 26-55 26t-56-26z" fill="#da7447"/><ellipse cx="103" cy="56" rx="64" ry="17" fill="#f6ce9e"/><ellipse cx="103" cy="57" rx="55" ry="12" fill="#8f442c"/><path d="M50 110q25-24 55 0t56 0" stroke="#ffe4aa" stroke-width="12" fill="none"/><path d="M55 76l5 65" stroke="#fff" stroke-width="7" opacity=".2"/>`]
};
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 240 200">'+art[id][2]+'</svg>';
$('art').innerHTML=icon('notebook')+icon('bottle');
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('cm-'+key))??fallback}catch{return fallback}};
function save(key,value){try{localStorage.setItem('cm-'+key,JSON.stringify(value))}catch{}}
const money=n=>'₹'+n.toLocaleString('en-IN');
const dialog=$('drawer'),panel=$('panel');
let products=[],bag=read('bag',{}),receipt=read('receipt',null),category='All',busy=false,customer='',timer;
const selected=()=>products.filter(p=>bag[p.id]>0);
const total=()=>selected().reduce((n,p)=>n+p.price*bag[p.id],0);
function toast(text){clearTimeout(timer);$('toast').textContent=text;timer=setTimeout(()=>$('toast').textContent='',1800)}
async function api(path,options){
 const response=await fetch('/api/'+path,options);
 const data=await response.json();
 if(!response.ok)throw Error(data.error||'Please try again.');
 return data;
}
async function load(){
 try{
  products=await api('products');
  bag=Object.fromEntries(selected().filter(p=>p.stock&&Number.isInteger(bag[p.id])).map(p=>[p.id,Math.min(bag[p.id],p.stock)]));
  save('bag',bag);render();
 }catch{
  $('grid').innerHTML='<div class="empty">Could not load supplies.<br><button id="retry">Retry</button></div>';
  $('retry').onclick=load;
 }
}
function controls(p){
 const n=bag[p.id]||0;
 if(!n)return `<button class="add" data-id="${p.id}" data-step="1" ${p.stock?'':'disabled'}>${p.stock?'＋ Add':'Sold out'}</button>`;
 return `<div class="qty"><button data-id="${p.id}" data-step="-1" aria-label="Remove one ${p.name}">−</button>${n}<button data-id="${p.id}" data-step="1" aria-label="Add one ${p.name}" ${n>=p.stock?'disabled':''}>+</button></div>`;
}
function render(){
 $('count').textContent=selected().reduce((n,p)=>n+bag[p.id],0);
 $('tabs').innerHTML=['All',...new Set(products.map(p=>p.category))].map(c=>`<button aria-pressed="${c===category}" class="${c===category?'active':''}" data-tab="${c}">${c}</button>`).join('');
 const query=$('query').value.trim().toLowerCase();
 const matches=products.filter(p=>(category==='All'||category===p.category)&&[p.name,p.category,p.detail].join(' ').toLowerCase().includes(query));
 const sort=$('sort').value;
 if(sort!=='default')matches.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name):(a.price-b.price)*(sort==='low'?1:-1));
 $('grid').innerHTML=matches.map(p=>`<article><div class="photo" style="background:${art[p.id][0]}">${icon(p.id)}<span>${p.stock?p.stock+' left':'Sold out'}</span></div><div class="info"><h3>${p.name}</h3><p>${p.detail}</p><div class="row"><b>${money(p.price)}</b>${controls(p)}</div></div></article>`).join('')||'<div class="empty">No matching supplies.<br><button id="reset">Clear filters</button></div>';
}
function show(title,html){
 $('title').textContent=title;panel.innerHTML=html;
 if(!dialog.open)dialog.showModal();
}
function showBag(){
 let html=selected().map(p=>`<div class="row line"><div><b>${p.name}</b><p>${money(p.price*bag[p.id])}</p></div>${controls(p)}</div>`).join('');
 html=html?`${html}<div class="row"><b>Due at pickup</b><b>${money(total())}</b></div><form><label>Pickup name<input autocomplete="off" required maxlength="60" placeholder="Use a demo name"></label><p class="muted">Demo only · No real payment or collection.</p><button class="primary">Reserve for pickup</button><p class="error" role="alert"></p></form>`:'<p>Your bag is empty.</p><button class="primary" id="continue">Browse supplies</button>';
 show('My bag',html+(receipt?'<button id="last">View latest receipt</button>':''));
 if(panel.querySelector('form')){
  panel.querySelector('input').value=customer;
  panel.querySelector('input').oninput=e=>customer=e.target.value;
  panel.querySelector('form').onsubmit=checkout;
 }
}
function showReceipt(){
 show('Pickup receipt','<small>DEMO RESERVATION</small><p id="person"></p><div id="lines"></div><div class="row"><b>Due at pickup</b><b id="due"></b></div><button class="primary" id="continue">Continue shopping</button><button id="forget">Clear saved receipt</button>');
 $('person').textContent=receipt.name+' · #'+receipt.id.slice(0,8).toUpperCase();
 $('due').textContent=money(receipt.total);
 for(const line of receipt.lines){
  const entry=document.createElement('p');entry.className='line';entry.textContent=line.qty+' × '+line.name+' · '+money(line.qty*line.price);$('lines').append(entry);
 }
}
async function checkout(event){
 event.preventDefault();if(busy)return;
 const name=customer.trim(),err=panel.querySelector('.error');
 if(!name){err.textContent='Enter a pickup name.';return}
 const items=selected().map(p=>({id:p.id,qty:bag[p.id]}));
 const signature=JSON.stringify([name,items]),last=read('pending',{});
 const token=last.signature===signature?last.token:crypto.randomUUID();
 save('pending',{signature,token});busy=true;
 dialog.querySelectorAll('button,input').forEach(e=>e.disabled=true);
 panel.querySelector('.primary').textContent='Reserving…';
 try{
  receipt=await api('orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,items,token}),signal:AbortSignal.timeout(18000)});
  for(const product of selected())product.stock=Math.max(0,product.stock-bag[product.id]);
  save('receipt',receipt);save('pending',{});bag={};customer='';save('bag',bag);render();showReceipt();
 }catch(e){
  await load();showBag();const alert=panel.querySelector('.error')||panel.appendChild(document.createElement('p'));alert.textContent=e.message+' Check your bag before retrying.';
 }finally{busy=false;$('close').disabled=false}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 const {id,step,tab}=b.dataset;
 if(id){
  const p=products.find(p=>p.id===id);
  bag[id]=Math.min(p.stock,Math.max(0,(bag[id]||0)+Number(step)));
  save('bag',bag);render();
  if(dialog.open)showBag();else toast(p.name+(step==='1'?' added':' removed'));
  const root=dialog.open?panel:$('grid');
  const target=root.querySelector(`[data-id="${id}"][data-step="${step}"]:enabled`)||root.querySelector(`[data-id="${id}"]:enabled`);
  target?.focus({preventScroll:true});
 }
 if(tab){category=tab;render();$('tabs').querySelector('.active').focus({preventScroll:true})}
 if(b.id==='reset'){category='All';$('query').value='';render()}
 if(b.id==='bag')showBag();
 if(b.id==='last')showReceipt();
 if(b.id==='forget'){receipt=null;save('receipt',null);showBag()}
 if(b.id==='how')show('How pickup works','<p>1. Choose supplies and quantities.</p><p>2. Enter a demo pickup name and reserve your bag.</p><p>3. Check your receipt for the reference and total due at pickup.</p><p class="muted">This is a student project. No payment is taken and no physical order is placed.</p>');
 if(['close','continue'].includes(b.id))dialog.close();
});
dialog.oncancel=e=>{if(busy)e.preventDefault()};
$('query').oninput=render;$('sort').onchange=render;load();
