const inventory = [
 ['Red Track Jacket','Jackets','Stand collar, full zip and white piping across the shoulders.',['S','M','L','XL','XXL']],
 ['Olive Quarter-Zip','Pullovers','Long sleeves, a fold-down collar and ribbed cuffs.',['S','M','L','XL','XXL']],
 ['Washed Denim Jeans','Denim','Charcoal wash with a relaxed straight leg.',['28','30','32','34','36']],
 ['Navy Overshirt','Shirts','Dark blue button front with two flap pockets.',['S','M','L','XL','XXL']],
 ['Lyon Arena Varsity Jacket','Jackets','Royal wool body with leather sleeves, chenille lettering and a Lion-L patch.',['S','M','L','XL','XXL'],'0'],
 ['Washed Black Tee','T-Shirts','Acid-washed cotton with a cracked Lyon Arena chest print and dropped shoulders.',['S','M','L','XL','XXL'],'1'],
 ['Baggy Washed Jeans','Denim','Washed black denim cut wide through the leg with a stacked hem.',['28','30','32','34','36'],'2'],
 ['Lion-L Cap','Accessories','Six-panel royal blue cotton cap with an embroidered Lion-L front.',['One size'],'3']
]
const pic=i=>`assets/${inventory[i][4]||'pick-'+i}.webp`
const cats=['All',...new Set(inventory.map(p=>p[1]))]
const paths={
 heart:'M20 5C18 3 14 3 12 6C10 3 6 3 4 5S1 11 5 15L12 21L19 15Q25 9 20 5Z',
 bag:'M4 7H20L21 22H3ZM8 9V6A4 4 0 0 1 16 6V9',
 search:'M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22',
 arrow:'M2 12H22M15 5L22 12L15 19',plus:'M3 12H21M12 3V21',
 down:'M5 9L12 16L19 9',close:'M5 5L19 19M19 5L5 19',menu:'M2 6H22M2 12H22M2 18H22'
}
const icon=k=>`<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
document.querySelectorAll('i').forEach(i=>i.innerHTML=icon(i.dataset.icon))
const el=id=>document.getElementById(id), panel=el('panel'), modal=document.querySelector('dialog')
const ids=inventory.map((_,i)=>i)
const state=JSON.parse(localStorage.getItem('lyon-boutique-v2')||'{"saved":[],"bag":{}}')
const persist=()=>{
 localStorage.setItem('lyon-boutique-v2',JSON.stringify(state))
 el('count').textContent=Object.values(state.bag).reduce((a,b)=>a+b,0)
}
const cards=list=>list.map(i=>`<article>
<button class="product" data-go="item" data-id="${i}"><img width="626" height="626" src="${pic(i)}" alt="">${inventory[i][0]}<span>Ask for price</span></button>
<button class="save" aria-label="Save ${inventory[i][0]}" aria-pressed="${state.saved.includes(i)}" data-go="save" data-id="${i}">${icon('heart')}</button></article>`).join('')
el('products').innerHTML=cards(ids)
persist()
let current,product,size
function show(key,title,body){
 current=key
 el('title').textContent=title
 panel.innerHTML=body
 if(!modal.open) modal.showModal()
 modal.scrollTop=0
 modal.querySelector('button').focus()
}
const shopButton='<button class="action" data-go="shop">Shop all</button>'
const grid=list=>`<div class="grid">${cards(list)}</div>`
const wa='https://wa.me/2349047685340'
function bag(){
 const entries=Object.entries(state.bag)
 const description=([key,n])=>{
  const [id,s]=key.split(':')
  return inventory[id][0]+' / '+s+' × '+n
 }
 const msg='Hello Lyon Arena, please confirm availability and prices for the following pieces.\n'+entries.map(description).join('\n')
 show('bag','Shopping bag',entries.length?entries.map(([k,n])=>`<div class="lineitem"><img width="96" height="96" src="${pic(k.split(':')[0])}" alt=""><div>${description([k,n])}<div class="qty"><button data-go="minus" data-key="${k}" aria-label="Decrease quantity">−</button>${n}<button data-go="plus" data-key="${k}" aria-label="Increase quantity">+</button><button data-go="remove" data-key="${k}">Remove</button></div></div></div>`).join('')+`<p>Confirm prices, sizes and delivery with the store before paying.</p><a class="action" href="${wa}?text=${encodeURIComponent(msg)}">Enquire on WhatsApp ${icon('arrow')}</a>`:'<p>Your bag is empty. Choose a piece and select your size to add it here.</p>'+shopButton)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(!b)return
 const {go,key,id}=b.dataset,i=Number(id)
 switch(go){
 case 'close':modal.close();break
 case 'menu':show(go,'Menu','<div class="menu">'+shopButton+'<a href="#new" data-go="close">New arrivals</a><button data-go="about">Our store</button></div>');break
 case 'about':show(go,'Our store',`<p>Lyon Arena is a menswear boutique. Find the piece you like and ask us which colours and sizes are in store.</p><p>Shopping in person? Message Lyon Arena for directions, opening hours or a size check before your visit.</p><a class="action" href="${wa}">WhatsApp the store</a>`);break
 case 'shop':show(go,'Shop all','<div class="options">'+cats.map((t,j)=>`<button data-go="filter" data-id="${j-1}" aria-pressed="${!j}">${t}</button>`).join('')+'</div>'+grid(ids));break
 case 'filter':panel.querySelectorAll('.options button').forEach(v=>v.setAttribute('aria-pressed',v===b));panel.querySelector('.grid').innerHTML=cards(i<0?ids:ids.filter(j=>inventory[j][1]===cats[i+1]));break
 case 'look':show(go,'Shop the look',grid([0,2]));break
 case 'search':
 show(go,'Search','<label for="query">Find a piece</label><input id="query" type="search" placeholder="Try denim or olive">'+grid(ids))
 el('query').focus()
 el('query').oninput=ev=>{
 const q=ev.target.value.trim().toLowerCase()
 panel.querySelector('.grid').innerHTML=cards(ids.filter(j=>inventory[j].slice(0,3).join(' ').toLowerCase().includes(q)))||'<p role="status">No matches. Try another style or colour.</p>'
 };break
 case 'save':
 state.saved=state.saved.includes(i)?state.saved.filter(x=>x!==i):[...state.saved,i]
 persist()
 document.querySelectorAll('.save[data-id="'+i+'"]').forEach(v=>v.setAttribute('aria-pressed',state.saved.includes(i)))
 if(!modal.open||current!=='saved')break
 case 'saved':show('saved','Saved items',state.saved.length?grid(state.saved):'<p>Tap the heart on a piece to keep it here.</p>'+shopButton);break
 case 'item':{
 product=i
 const [name,,desc,sizes]=inventory[i]
 size=sizes.length===1?sizes[0]:null
 show(go,name,`<img class="detail" src="${pic(i)}" alt="${name}" width="626" height="626"><p>${desc}</p><p>Ask for price and availability via your bag.</p>${inventory[i][1]==='Denim'?'Waist (inches)':'Size'}<div class="options">${sizes.map(s=>`<button data-go="size" aria-pressed="${s===size}">${s}</button>`).join('')}</div><p id="error" role="alert"></p><button class="action" data-go="add">Add to bag ${icon('plus')}</button>`);break}
 case 'size':size=b.textContent;el('error').textContent='';panel.querySelectorAll('.options button').forEach(v=>v.setAttribute('aria-pressed',v===b));break
 case 'add':{
 if(!size){el('error').textContent='Choose a size first.';break}
 const k=product+':'+size
 state.bag[k]=(state.bag[k]||0)+1;persist();bag();break}
 case 'plus':case 'minus':case 'remove':
 state.bag[key]+=go==='plus'?1:-1
 if(!state.bag[key]||go==='remove')delete state.bag[key]
 persist();bag();break
 case 'bag':bag()
 }
})

const campaign = el('campaign')
const playback = el('playback')
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

function syncPlayback(){
 const paused = campaign.paused
 playback.setAttribute('aria-label', paused ? 'Play video' : 'Pause video')
 playback.querySelector('path').setAttribute('d', paused ? 'M5 3L17 10L5 17Z' : 'M4 3H8V17H4ZM12 3H16V17H12Z')
}
function playCampaign(){
 campaign.play().catch(syncPlayback)
}
function followMotionPreference(){
 campaign.autoplay = !reducedMotion.matches
 if(reducedMotion.matches) campaign.pause()
 else playCampaign()
}
campaign.addEventListener('play', syncPlayback)
campaign.addEventListener('pause', syncPlayback)
playback.addEventListener('click', () => campaign.paused ? playCampaign() : campaign.pause())
reducedMotion.addEventListener('change', followMotionPreference)
followMotionPreference()
syncPlayback()
