/* Apollo Coffee theme script for EasyStore.
   Cart and checkout are EasyStore's own: "Add to cart" calls EasyStore.Action.addToCart
   and the cart icon opens /cart. The rest (sliders, story section, carousels, reviews,
   forms) comes from the approved Apollo design. */
(function(){
const d=document;
const S=window.apolloSettings||{};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- toast ---------- */
let toastT;
function toast(m,link){const t=d.getElementById("toast");if(!t)return;t.innerHTML=esc(m)+(link?' <a href="'+link.href+'">'+esc(link.label)+'</a>':'');t.classList.add("show");clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove("show"),link?4200:2400)}
window.apolloToast=toast;

/* ---------- cart count + EasyStore cart hooks ---------- */
function setCount(n){d.querySelectorAll(".js-content-cart-count").forEach(el=>el.textContent=n);const a=d.getElementById("cartOpen");if(a)a.setAttribute("aria-label","My cart, "+n+" items")}
if(!customElements.get("cart-notification")){
  /* EasyStore's cart.js and product forms look for <cart-notification>; Apollo shows a toast instead */
  customElements.define("cart-notification",class extends HTMLElement{
    setActiveElement(){}
    updateCartCount(cart){if(cart&&cart.item_count!=null)setCount(cart.item_count)}
    renderContents(cart){this.updateCartCount(cart);toast("Added to your cart.",{href:S.cartUrl||"/cart",label:"View cart"})}
  });
}
if(!d.querySelector("cart-notification"))d.body.appendChild(d.createElement("cart-notification"));

function serialize(form){
  if(typeof window.serializeForm==="function"){try{return JSON.parse(window.serializeForm(form))}catch(e){}}
  const o={};new FormData(form).forEach((v,k)=>{o[k]=v});return o;
}
function addToCart(body,btn,done){
  const was=btn?btn.innerHTML:"",icon=btn&&btn.classList.contains("cc-add");
  if(btn){btn.disabled=true;btn.classList.add("loading")}
  const finish=(ok,msg)=>{
    if(btn){btn.disabled=false;btn.classList.remove("loading");
      if(ok){btn.classList.add("done");btn.innerHTML=icon?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':"Added ✓";setTimeout(()=>{btn.classList.remove("done");btn.innerHTML=was},1400)}}
    if(ok)toast("Added to your cart.",{href:S.cartUrl||"/cart",label:"View cart"});else toast(msg||"Sorry, that could not be added. Please try again.");
    if(done)done(ok,msg);
  };
  if(window.EasyStore&&EasyStore.Action&&EasyStore.Action.addToCart){
    EasyStore.Action.addToCart(body,cart=>{
      if(cart&&cart.description!=null&&cart.item_count==null){finish(false,String(cart.description).replace(/<[^>]+>/g,""));return}
      if(cart&&cart.item_count!=null)setCount(cart.item_count);
      if(location.pathname==="/cart"){location.reload();return}
      finish(true);
    });
  }else{
    /* no EasyStore script (e.g. a local preview): fall back to a normal form post */
    const f=d.createElement("form");f.method="post";f.action="/cart/add";
    Object.keys(body).forEach(k=>{const i=d.createElement("input");i.type="hidden";i.name=k;i.value=body[k];f.appendChild(i)});
    d.body.appendChild(f);f.submit();
  }
}
window.apolloAddToCart=addToCart;

/* shop cards and the home carousel: one click adds the single variant */
d.addEventListener("click",e=>{
  const b=e.target.closest("button[data-variant-id]");if(!b)return;
  e.preventDefault();
  addToCart({_token:b.dataset.token,id:b.dataset.variantId,quantity:1},b);
});

/* product page form */
d.querySelectorAll("form[data-apollo-add]").forEach(form=>{
  form.addEventListener("submit",e=>{
    e.preventDefault();e.stopImmediatePropagation();
    const btn=form.querySelector('[type="submit"]');
    const q=form.querySelector('[name="quantity"]');if(q)q.value=Math.max(1,Math.min(99,parseInt(q.value,10)||1));
    addToCart(serialize(form),btn,(ok,msg)=>{const m=form.querySelector(".form__message");if(m){m.classList.toggle("hidden",ok);const c=m.querySelector(".js-error-content");if(c)c.textContent=ok?"":(msg||"")}});
  },true);
});

/* product page: variant buttons, price, picture */
d.querySelectorAll(".pdp[data-product-key]").forEach(pdp=>{
  const key=pdp.dataset.productKey,json=d.getElementById("ProductJson-"+key);
  let product=null;try{product=JSON.parse(json.textContent)}catch(e){}
  const sel=d.getElementById("productSelect-"+key),btns=[...pdp.querySelectorAll(".variant-pills [data-variant]")];
  if(!product||!sel||!btns.length)return;
  const fmt=v=>{try{if(window.EasyStore&&EasyStore.Currencies&&EasyStore.Currencies.formatMoney)return EasyStore.Currencies.formatMoney(v)}catch(e){}return "RM "+(+v).toFixed(2)};
  const addBtn=pdp.querySelector(".product-form__submit"),now=pdp.querySelector(".price .now"),was=pdp.querySelector(".price s"),main=pdp.querySelector(".gallery .main img"),pack=pdp.querySelector(".js-pack-size");
  btns.forEach(b=>b.addEventListener("click",()=>{
    const v=(product.variants||[]).find(x=>String(x.id)===b.dataset.variant);if(!v)return;
    sel.value=String(v.id);btns.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
    if(now){now.innerHTML=fmt(v.price);now.classList.toggle("sale",v.compare_at_price>v.price)}
    if(was){was.innerHTML=fmt(v.compare_at_price);was.hidden=!(v.compare_at_price>v.price)}
    if(addBtn){addBtn.disabled=!v.available;addBtn.textContent=v.available?"Add to cart":"Sold out"}
    if(pack)pack.textContent=v.title;
    const img=v.featured_image&&(v.featured_image.src||v.featured_image);if(img&&main&&typeof img==="string")main.src=img;
    const sb=d.querySelector(".sbuy .t span");if(sb&&now)sb.textContent=now.textContent;
  }));
});

/* "You may also like": EasyStore recommendations replace the collection fallback when available */
d.querySelectorAll("[data-recommend-url]").forEach(grid=>{
  const url=grid.dataset.recommendUrl;if(!url||!window.fetch)return;
  fetch(url+location.search,{method:"GET",headers:{"X-Requested-With":"XMLHttpRequest"}}).then(r=>r.json()).then(res=>{
    if(res&&res.status==="success"&&res.html&&/pcard/.test(res.html)){grid.innerHTML=res.html;try{EasyStore.Currencies.convertAll()}catch(e){}}
  }).catch(()=>{});
});

/* ---------- header: phone menu ---------- */
const mt=d.getElementById("menuToggle"),nb=d.getElementById("navbar");
if(mt&&nb){
  mt.addEventListener("click",()=>{const o=nb.classList.toggle("open");mt.setAttribute("aria-expanded",String(o))});
  nb.addEventListener("click",e=>{if(e.target.closest("a")){nb.classList.remove("open");mt.setAttribute("aria-expanded","false")}});
}
if(matchMedia("(prefers-reduced-motion: reduce)").matches)d.querySelectorAll("video.bgv").forEach(v=>{v.removeAttribute("autoplay");v.pause()});

/* ---------- copy buttons, enquiry type shortcuts ---------- */
d.addEventListener("click",e=>{
  const t=e.target.closest("button,a");if(!t)return;
  if(t.dataset.copy){navigator.clipboard?.writeText(t.dataset.copy).then(()=>toast("Copied"),()=>toast("Select the text to copy it"))}
  if(t.dataset.enquiry){const s=d.getElementById("e-type");if(s){s.value=t.dataset.enquiry;setTimeout(()=>{const n=d.getElementById("e-name");if(n)n.focus({preventScroll:true})},400)}}
});

/* scroll-drawn sketches (pages with data-draw): line art traces itself in, pencil sketches sweep in */
if(document.body.hasAttribute("data-draw")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
  const svgs=[...document.querySelectorAll("main svg.ico, main svg.shophouses, main svg.art-ico, footer svg.shophouses")];
  const items=[];
  svgs.forEach(svg=>{
    const shapes=[...svg.querySelectorAll("path,circle,ellipse,rect,line,polyline")].filter(el=>typeof el.getTotalLength==="function");
    const segs=[];
    shapes.forEach(el=>{let L=0;try{L=el.getTotalLength()}catch(e){}if(!L)return;el.style.strokeDasharray=L;el.style.strokeDashoffset=L;segs.push([el,L])});
    if(segs.length)items.push({el:svg,segs,last:-1,foot:!!svg.closest("footer"),wrap:svg.closest(".lineart-wrap")});
  });
  const imgs=[...document.querySelectorAll("img.reveal")].map(el=>({el,last:-1}));
  imgs.forEach(o=>o.el.style.setProperty("--p","0"));
  let ticking=false;
  function prog(el){const r=el.getBoundingClientRect(),vh=innerHeight;return Math.max(0,Math.min(1,(vh*0.95-r.top)/(Math.min(r.height,vh*0.6)+vh*0.25)))}
  function footProg(el){const r=el.getBoundingClientRect(),vh=innerHeight;return Math.max(0,Math.min(1,(vh-r.top)/(r.height+140)))}
  function update(){
    ticking=false;
    const atEnd=innerHeight+scrollY>=document.documentElement.scrollHeight-4;
    items.forEach(o=>{const p=atEnd?1:(o.foot?footProg(o.el):prog(o.el));if(Math.abs(p-o.last)<0.004)return;o.last=p;
      if(o.wrap)o.wrap.style.setProperty("--p",p.toFixed(3));
      const n=o.segs.length;o.segs.forEach(([el,L],k)=>{const start=(k/n)*0.35,local=Math.max(0,Math.min(1,(p-start)/(1-0.35)));el.style.strokeDashoffset=L*(1-local)})});
    imgs.forEach(o=>{const p=atEnd?1:prog(o.el);if(Math.abs(p-o.last)<0.004)return;o.last=p;o.el.style.setProperty("--p",p.toFixed(3))});
  }
  addEventListener("scroll",()=>{if(!ticking){ticking=true;requestAnimationFrame(update)}},{passive:true});
  addEventListener("resize",update);update();
}


/* roast journey: drum spins, beans darken and the stage/temperature advance as the milestones scroll */
document.querySelectorAll(".roast-journey").forEach(sec=>{
  const panel=sec.querySelector(".rj-panel"),steps=[...sec.querySelectorAll(".rj-steps li")],
        st=sec.querySelector(".rj-stage"),tp=sec.querySelector(".rj-temp b"),vid=sec.querySelector(".rj-video img"),rod=[...sec.querySelectorAll(".stir-rod line")],
        reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
  const stops=[[138,154,62],[201,160,74],[160,102,48],[110,62,30],[74,37,18],[42,19,10]];
  const mix=t=>{const x=t*(stops.length-1),i=Math.min(stops.length-2,Math.floor(x)),f=x-i;return "rgb("+stops[i].map((c,k)=>Math.round(c+(stops[i+1][k]-c)*f)).join(",")+")"};
  let tick=false;
  function upd(){tick=false;
    const list=sec.querySelector(".rj-steps").getBoundingClientRect(),vh=innerHeight;
    const p=Math.max(0,Math.min(1,(vh*.55-list.top)/(list.height-vh*.45)));
    panel.style.setProperty("--roast",p.toFixed(3));
    if(rod){const th=0.75+p*Math.PI*8,ex=443+330*Math.cos(th),ey=690+85*Math.sin(th);rod.forEach(l=>{l.setAttribute("x2",ex.toFixed(1));l.setAttribute("y2",ey.toFixed(1))});
      const st=vid.parentElement.style;st.setProperty("--ax",(Math.cos(th)*1.6).toFixed(2)+"%");st.setProperty("--ay",(Math.sin(th)*2.2).toFixed(2)+"%");st.setProperty("--ar",(Math.sin(th)*2.5).toFixed(2)+"deg")}
    const vb=vid.parentElement.getBoundingClientRect();vid.parentElement.style.setProperty("--rv",(reduce?1:Math.max(0,Math.min(1,(vh-vb.top)/(vb.height+vh*.35)))).toFixed(3));
    panel.style.setProperty("--spin",(p*900).toFixed(1)+"deg");panel.style.setProperty("--bean",mix(p));
    let cur=0;steps.forEach((li,k)=>{if(li.getBoundingClientRect().top<vh*.6)cur=k});
    steps.forEach((li,k)=>li.classList.toggle("on",k===cur));
    st.textContent=steps[cur].dataset.stage;
    const t0=+steps[cur].dataset.temp,t1=+(steps[cur+1]||steps[cur]).dataset.temp;tp.textContent=Math.round(t0+(t1-t0)*Math.min(1,Math.max(0,(p*steps.length)-cur)));
  }
  addEventListener("scroll",()=>{if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});addEventListener("resize",upd);upd();
});

/* hero sliders: slow crossfade, 7s per slide, pauses while hovered or focused, no autoplay with reduced motion */
document.querySelectorAll(".slider").forEach(sl=>{
  const slides=[...sl.querySelectorAll(".slide")];
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;let i=0,timer=null,hold=false;const DUR=7000;
  function show(n){
    i=(n+slides.length)%slides.length;
    slides.forEach((s,k)=>{const on=k===i;s.classList.toggle("is-active",on);s.setAttribute("aria-hidden",String(!on));
      s.querySelectorAll("a,button").forEach(x=>x.tabIndex=on?0:-1);
      const v=s.querySelector("video");if(v){if(on&&!reduce){v.play().catch(()=>{})}else v.pause()}});
    schedule();
  }
  function schedule(){clearTimeout(timer);if(!reduce&&!hold)timer=setTimeout(()=>show(i+1),DUR)}
  sl.querySelector(".prev").addEventListener("click",()=>show(i-1));
  sl.querySelector(".next").addEventListener("click",()=>show(i+1));
  sl.addEventListener("mouseenter",()=>{hold=true;clearTimeout(timer)});
  sl.addEventListener("mouseleave",()=>{hold=false;schedule()});
  sl.addEventListener("focusin",()=>{hold=true;clearTimeout(timer)});
  sl.addEventListener("focusout",()=>{hold=false;schedule()});
  sl.addEventListener("keydown",e=>{if(e.key==="ArrowLeft")show(i-1);if(e.key==="ArrowRight")show(i+1)});
  /* swipe (touch), drag (mouse) and sideways trackpad scroll */
  sl.querySelectorAll("img,a").forEach(im=>im.draggable=false);
  sl.addEventListener("dragstart",e=>e.preventDefault());
  let x0=null,y0=0,dragged=false,wheelLock=0;
  sl.addEventListener("pointerdown",e=>{if(e.target.closest(".arrow"))return;x0=e.clientX;y0=e.clientY;dragged=false});
  sl.addEventListener("pointermove",e=>{if(x0!==null&&Math.abs(e.clientX-x0)>8)dragged=true});
  const end=e=>{if(x0===null)return;const dx=e.clientX-x0,dy=e.clientY-y0;x0=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)){show(dx<0?i+1:i-1)}};
  sl.addEventListener("pointerup",end);sl.addEventListener("pointercancel",()=>{x0=null});
  sl.addEventListener("click",e=>{if(dragged){e.preventDefault();e.stopPropagation();dragged=false}},true);
  sl.addEventListener("wheel",e=>{if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)||Math.abs(e.deltaX)<25)return;e.preventDefault();
    const now=Date.now();if(now<wheelLock)return;wheelLock=now+700;show(e.deltaX>0?i+1:i-1)},{passive:false});
  show(0);
});
})();

/* review filters */
(function(){const tabs=[...document.querySelectorAll(".rv-tabs button")];if(!tabs.length)return;
  const cards=[...document.querySelectorAll(".rv-card")],empty=document.querySelector(".rv-empty");
  function apply(v){tabs.forEach(t=>t.setAttribute("aria-pressed",String(t.dataset.rv===v)));let n=0;
    cards.forEach(c=>{const show=v==="all"||(v==="media")===(c.dataset.media==="true");c.hidden=!show;if(show)n++});empty.hidden=n>0}
  tabs.forEach(t=>t.addEventListener("click",()=>apply(t.dataset.rv)));apply("media");
})();

/* shop: gallery, quantity, wishlist, share (sorting is EasyStore's ?sort=) */
(function(){
  document.querySelectorAll(".thumbs button").forEach(b=>b.addEventListener("click",()=>{const m=document.querySelector(".gallery .main img");
    m.src=b.querySelector("img").src;m.className=b.dataset.cls;document.querySelectorAll(".thumbs button").forEach(x=>x.setAttribute("aria-pressed",String(x===b)))}));
  const q=document.getElementById("qty");
  if(q){document.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>{q.value=Math.max(1,Math.min(99,(parseInt(q.value,10)||1)+(+b.dataset.step)))}))}
  let wish=[];try{wish=JSON.parse(localStorage.getItem("apollo-wish")||"[]")||[]}catch(e){}
  const paint=()=>document.querySelectorAll(".heart[data-wish]").forEach(h=>{const on=wish.includes(h.dataset.wish);h.setAttribute("aria-pressed",String(on));h.setAttribute("aria-label",(on?"Remove ":"Add ")+h.dataset.wish+(on?" from":" to")+" wishlist")});
  document.addEventListener("click",e=>{const h=e.target.closest(".heart[data-wish]");if(!h)return;e.preventDefault();const n=h.dataset.wish;
    wish=wish.includes(n)?wish.filter(x=>x!==n):[...wish,n];try{localStorage.setItem("apollo-wish",JSON.stringify(wish))}catch(err){}paint()});
  paint();
  const sh=document.getElementById("shareBtn");if(sh)sh.addEventListener("click",()=>{navigator.clipboard?.writeText(location.href).then(()=>{sh.textContent="Link copied"},()=>{sh.textContent="Copy the address bar link"})});
})();

/* Our journey: chapter on screen -> media, year, rail and progress follow */
document.querySelectorAll(".sj").forEach(sec=>{
  const ch=[...sec.querySelectorAll(".sj-ch")],media=[...sec.querySelectorAll(".sj-media")],rail=[...sec.querySelectorAll(".sj-rail li")],
        yr=sec.querySelector(".sj-big-yr"),bar=sec.querySelector(".sj-prog i"),list=sec.querySelector(".sj-chapters");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;let cur=-1,tick=false;
  function set(k){if(k===cur)return;cur=k;
    ch.forEach((c,i)=>c.classList.toggle("on",i===k));rail.forEach((r,i)=>{r.classList.toggle("on",i===k);r.classList.toggle("done",i<k)});
    media.forEach((m,i)=>{const on=i===k;m.classList.toggle("on",on);const v=m.querySelector("video");if(v){if(on&&!reduce){v.play().catch(()=>{})}else v.pause()}});
    yr.textContent=ch[k].querySelector(".sj-yr").textContent}
  function upd(){tick=false;const vh=innerHeight,mid=vh*(innerWidth<=860?.85:.55);let k=0;
    ch.forEach((c,i)=>{if(c.getBoundingClientRect().top<mid)k=i});set(k);
    const r=list.getBoundingClientRect();bar.style.width=(Math.max(0,Math.min(1,(vh*.55-r.top)/(r.height-vh*.45)))*100).toFixed(1)+"%";
    const s=sec.getBoundingClientRect(),inView=s.top<vh&&s.bottom>0;const v=media[cur]&&media[cur].querySelector("video");if(v&&!reduce){inView?v.play().catch(()=>{}):v.pause()}}
  addEventListener("scroll",()=>{if(!tick){tick=true;requestAnimationFrame(upd)}},{passive:true});addEventListener("resize",upd);
  sec.querySelectorAll("[data-goto]").forEach(b=>b.addEventListener("click",()=>{const c=ch[+b.dataset.goto];scrollTo({top:c.getBoundingClientRect().top+scrollY-innerHeight*.3,behavior:reduce?"auto":"smooth"})}));
  upd();
});

/* coffee carousel: arrows, drag, progress */
document.querySelectorAll(".coffee-row").forEach(sec=>{
  const tr=sec.querySelector(".cr-track"),pv=sec.querySelector(".cr-btn.prev"),nx=sec.querySelector(".cr-btn.next"),bar=sec.querySelector(".cr-progress i");
  const step=()=>{const c=tr.querySelector(".cc");return c?(c.getBoundingClientRect().width+18)*Math.max(1,Math.floor(tr.clientWidth/((c.getBoundingClientRect().width+18)*1.15))):300};
  pv.addEventListener("click",()=>tr.scrollBy({left:-step()}));nx.addEventListener("click",()=>tr.scrollBy({left:step()}));
  function upd(){const max=tr.scrollWidth-tr.clientWidth,f=max>0?tr.scrollLeft/max:0,w=max>0?Math.max(12,tr.clientWidth/tr.scrollWidth*100):100;
    bar.style.width=w+"%";bar.style.marginLeft=(f*(100-w))+"%";pv.disabled=tr.scrollLeft<4;nx.disabled=tr.scrollLeft>max-4}
  tr.addEventListener("scroll",()=>requestAnimationFrame(upd),{passive:true});addEventListener("resize",upd);upd();
  let x0=null,s0=0,moved=false;tr.querySelectorAll("img,a").forEach(el=>el.draggable=false);
  tr.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse"||e.target.closest("button"))return;x0=e.clientX;s0=tr.scrollLeft;moved=false;tr.style.scrollSnapType="none";tr.style.scrollBehavior="auto"});
  addEventListener("pointermove",e=>{if(x0===null)return;const d=e.clientX-x0;if(Math.abs(d)>6)moved=true;tr.scrollLeft=s0-d});
  addEventListener("pointerup",()=>{if(x0===null)return;x0=null;tr.style.scrollBehavior="";tr.style.scrollSnapType=""});
  tr.addEventListener("click",e=>{if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
});


/* ===== ux-fixes-js ===== */
(function(){
  var d=document;
  function $(s,r){return (r||d).querySelector(s)} function $$(s,r){return [].slice.call((r||d).querySelectorAll(s))}
  function errOn(el,msg){ el.setAttribute('aria-invalid','true'); var lab=el.closest('label')||el.parentNode; var e=lab.querySelector('.ferr'); if(!e){e=d.createElement('small');e.className='ferr';lab.appendChild(e);} e.textContent=msg; el.setAttribute('aria-describedby',''); }
  function errOff(el){ el.removeAttribute('aria-invalid'); var lab=el.closest('label')||el.parentNode; var e=lab&&lab.querySelector('.ferr'); if(e) e.remove(); }
  var okEmail=function(s){return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s).trim())};
  var okPhone=function(s){return String(s).replace(/[^\d]/g,'').length>=9};

  /* ---- 1. field-level form errors ---- */
  function checkForm(f){
    var bad=null;
    $$('input,select,textarea',f).forEach(function(el){
      var v=el.value.trim(), msg='';
      if(el.dataset.req==='name' && !v) msg='Please add your name.';
      else if(el.type==='email' && (el.required||el.dataset.req||f.id==='newsForm'||el.id==='e-email') && !okEmail(v)) msg=v?'This email looks incomplete, e.g. name@email.com':'Please add your email, e.g. name@email.com';
      else if(el.type==='tel' && el.required && !okPhone(v)) msg='Please add a phone number we can call.';
      else if(el.required && !v) msg=el.dataset.msg||'Please fill this in.';
      if(msg){ errOn(el,msg); if(!bad) bad=el; } else errOff(el);
    });
    if(bad) bad.focus();
    return !bad;
  }
  d.addEventListener('submit',function(e){ var f=e.target; if(f.matches('form[data-apollo-enquiry],#newsForm')) checkForm(f); },true);
  d.addEventListener('input',function(e){ if(e.target.getAttribute('aria-invalid')==='true') errOff(e.target); },true);

    window.apolloCheckForm=checkForm;

  /* ---- 4. shop: search + format filter ---- */
  var grid=$('.pgrid[data-sortable]:not(.no-tools)');
  var pills=$('nav.pills');
  if(grid && pills){
    var tools=d.createElement('div'); tools.className='shop-tools';
    tools.innerHTML='<label class="shop-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="Search kopi, belacan, peanuts…" aria-label="Search products"></label>'+
      '<div class="fmt" role="group" aria-label="Filter by format"><button type="button" data-f="all" aria-pressed="true">All formats</button><button type="button" data-f="powder" aria-pressed="false">Coffee powder</button><button type="button" data-f="bag" aria-pressed="false">Kopi-O bag</button><button type="button" data-f="instant" aria-pressed="false">Instant mix</button></div>';
    pills.parentNode.insertBefore(tools,pills.nextSibling);
    var q='', fm='all';
    function fmtOf(n){ n=n.toLowerCase(); if(/kopi.o bag|kow/.test(n)) return 'bag'; if(/coffee powder/.test(n)) return 'powder'; if(/instant|3 in 1|2 in 1|white coffee|barliecafe|chocolate drink/.test(n)) return 'instant'; return 'other'; }
    var empty=d.createElement('p'); empty.className='shop-empty'; empty.innerHTML='No products match. Try another word or format.<button type="button" class="btn btn-red btn-sm">Show all products</button>'; empty.hidden=true; grid.appendChild(empty);
    function apply(){ var shown=0; $$('.pcard',grid).forEach(function(c){ var n=c.getAttribute('data-name')||''; var ok=(!q||window.apolloMatch(n,q))&&(fm==='all'||fmtOf(n)===fm); c.classList.toggle('is-hidden',!ok); if(ok) shown++; }); empty.hidden=shown>0; var cn=[].slice.call(d.querySelectorAll('main *')).filter(function(x){return x.children.length===0&&/^\d+ products?$/.test(x.textContent.trim())})[0]; if(cn) cn.textContent=shown+(shown===1?' product':' products'); }
    $('input',tools).addEventListener('input',function(e){ q=e.target.value.trim().toLowerCase(); apply(); });
    $('input',tools).addEventListener('keydown',function(e){ if(e.key==='Enter'&&e.target.value.trim()){ location.href='/search?q='+encodeURIComponent(e.target.value.trim()); } });
    $$('.fmt button',tools).forEach(function(b){ b.addEventListener('click',function(){ $$('.fmt button',tools).forEach(function(x){x.setAttribute('aria-pressed','false')}); b.setAttribute('aria-pressed','true'); fm=b.dataset.f; apply(); }); });
  }
})();

/* ===== ux-fixes-2-js ===== */
(function(){
  var d=document;
  /* phone menu toggle for the shop list */
  d.querySelectorAll('.has-sub').forEach(function(h){
    if(h.querySelector('.sub-tg')) return;
    var b=d.createElement('button'); b.type='button'; b.className='sub-tg'; b.setAttribute('aria-expanded','false'); b.setAttribute('aria-label','Show shop categories');
    b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var a=h.querySelector(':scope > a'); a.insertAdjacentElement('afterend',b);
    b.addEventListener('click',function(e){ e.preventDefault(); e.stopPropagation(); var o=h.classList.toggle('sub-open'); b.setAttribute('aria-expanded',String(o)); });
  });
})();

/* ===== ux-fixes-3-js ===== */
(function(){
  var d=document;
  /* ---- smarter search: understands local words, spacing and hyphens ---- */
  var norm=function(s){return String(s).toLowerCase().replace(/[^a-z0-9]/g,'')};
  var SYN={kacang:['kacang','peanut'],peanut:['peanut','kacang'],teh:['teh','tea'],tea:['tea','teh'],kopi:['kopi','coffee'],coffee:['coffee','kopi'],susu:['susu','milk'],milk:['milk','susu'],coklat:['chocolate'],chocolate:['chocolate'],udang:['udang','shrimp'],sambal:['belacan'],sohhoon:['sohhoon'],tauhu:['tauhu'],kow:['kow']};
  window.apolloMatch=function(name,q){
    var n=norm(name), nq=norm(q); if(!nq) return true; if(n.indexOf(nq)>-1) return true;
    return q.trim().split(/\s+/).every(function(t){ var k=norm(t); if(!k) return true; var alts=SYN[k]||[k]; return alts.some(function(a){return n.indexOf(a)>-1}); });
  };
  d.addEventListener('click',function(e){ var b=e.target.closest('.shop-empty button'); if(!b) return; var i=d.querySelector('.shop-search input'); if(i){ i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); } var all=d.querySelector('.fmt button[data-f="all"]'); if(all) all.click(); });

  /* ---- trade chooser ---- */
  d.querySelectorAll('.trade-pick button').forEach(function(b,i,all){ b.addEventListener('click',function(){ all.forEach(function(x){x.setAttribute('aria-pressed','false')}); b.setAttribute('aria-pressed','true'); }); });
})();


/* ===== ux-fixes-6-js ===== */
(function(){
  var d=document;
  function say(m){ var t=d.getElementById('toast'); if(!t) return; t.textContent=m; t.classList.add('show'); clearTimeout(say.t); say.t=setTimeout(function(){t.classList.remove('show')},2400); }
  /* subscription builder */
  var list=d.querySelector('.sub-list');
  if(list){
    var rows=[].slice.call(list.querySelectorAll('.sub-it[data-unit]'));
    var prod=d.querySelector('.sub-sum .ln.prod span:last-child');
    function calc(){ var sum=0; rows.forEach(function(r){ var q=+r.querySelector('.q span').textContent, u=+r.getAttribute('data-unit'); sum+=q*u; r.querySelector('.p').textContent='RM '+(q*u).toFixed(2); r.classList.toggle('zero',q===0); }); if(prod) prod.textContent='RM '+sum.toFixed(2); }
    rows.forEach(function(r){ var b=r.querySelectorAll('.q button'), s=r.querySelector('.q span');
      b[0].addEventListener('click',function(){ s.textContent=Math.max(0,+s.textContent-1); calc(); });
      b[1].addEventListener('click',function(){ s.textContent=+s.textContent+1; calc(); }); });
    d.querySelectorAll('.sub-days button').forEach(function(b,i,all){ b.addEventListener('click',function(){ all.forEach(function(x){x.setAttribute('aria-pressed','false')}); b.setAttribute('aria-pressed','true'); }); });
  }
})();


/* product page accordions: add the Apollo icons to summaries typed in the admin */
(function(){
  var I={"inc": "<svg class=\"ico\" width=\"24\" height=\"24\" viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M10 22l22-10 22 10v24L32 56 10 46z\"/><path d=\"M10 22l22 10 22-10M32 32v24\"/><path d=\"M21 17l22 10v8\"/></svg>", "feat": "<svg class=\"ico\" width=\"24\" height=\"24\" viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><circle cx=\"32\" cy=\"25\" r=\"14\"/><path d=\"M24 37l-6 19 8-4 6 6 6-6 8 4-6-19\"/><path d=\"M26 25l4 4 8-8\"/></svg>", "how": "<svg class=\"ico\" width=\"24\" height=\"24\" viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M18 54h28l-3-27H21z\"/><path d=\"M21 27c2-6 20-6 22 0\"/><path d=\"M29 19h6v3h-6z\"/><path d=\"M43 31c6 0 9 4 9 10s-3 10-6 12\"/><path d=\"M20 33C13 31 9 25 6 18\"/><path d=\"M22 40h20\"/></svg>", "store": "<svg class=\"ico\" width=\"24\" height=\"24\" viewBox=\"0 0 64 64\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M32 6l20 8v16c0 14-9 22-20 28C21 52 12 44 12 30V14z\"/><path d=\"M24 31l6 6 11-12\"/></svg>"};
  function pick(t){t=t.toLowerCase();if(/includ|in the box|contents/.test(t))return I.inc;if(/feature|why|about/.test(t))return I.feat;if(/how|use|brew|serv|recipe/.test(t))return I.how;if(/stor|keep|shelf/.test(t))return I.store;return I.inc}
  document.querySelectorAll('.pinfo .acc summary').forEach(function(s){ if(!s.querySelector('svg')) s.insertAdjacentHTML('afterbegin',pick(s.textContent)); });
})();

/* ===== Apollo on EasyStore: forms, newsletter, language, sorting, sticky add to cart ===== */
(function(){
  var d=document, S=window.apolloSettings||{};
  function say(m){ if(window.apolloToast) window.apolloToast(m); }
  function $(s,r){return (r||d).querySelector(s)} function $$(s,r){return [].slice.call((r||d).querySelectorAll(s))}

  /* enquiry forms (Talk to Us, Be A Distributor): open WhatsApp or the visitor's email app with the message ready */
  function labelOf(el){ var l=el.closest('label'); if(!l) return el.name||el.id; var t=''; l.childNodes.forEach(function(n){ if(n.nodeType===3) t+=n.textContent; }); return t.replace(/\*/g,'').trim(); }
  $$('form[data-apollo-enquiry]').forEach(function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(window.apolloCheckForm && !window.apolloCheckForm(f)) return;
      var lines=[]; $$('input,select,textarea',f).forEach(function(el){ if(el.type==='hidden'||el.type==='submit') return; var v=String(el.value||'').trim(); if(v) lines.push(labelOf(el)+': '+v); });
      var type=($('#e-type',f)||{}).value||'Enquiry';
      var text=lines.join('\n'), note=$('.note',f);
      var wa=String(S.whatsapp||'').replace(/[^\d]/g,'');
      if(wa){ window.open('https://wa.me/'+wa+'?text='+encodeURIComponent(text),'_blank','noopener'); }
      else { location.href='mailto:'+(S.contactEmail||'')+'?subject='+encodeURIComponent(type+' from the Apollo website')+'&body='+encodeURIComponent(text); }
      if(note){ note.hidden=false; note.textContent=wa?'WhatsApp is opening with your message. Press send there to reach us.':'Your email app is opening with your message. Press send there to reach us.'; }
    });
  });

  /* newsletter: posts to the sign-up form address set in Theme settings > Apollo, or emails the team */
  var nf=$('#newsForm');
  if(nf){ nf.addEventListener('submit',function(e){
    e.preventDefault(); var em=$('#nEmail').value.trim(), n=$('#newsNote');
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){ if(n){n.hidden=false;n.textContent='Enter a full email address, like name@email.com.';} return; }
    if(S.newsletterUrl){
      var body=new FormData(); body.append('email',em); body.append('EMAIL',em);
      fetch(S.newsletterUrl,{method:'POST',body:body,mode:'no-cors'}).then(function(){ if(n){n.hidden=false;n.textContent='Thank you! You are on the list.';} nf.reset(); },function(){ if(n){n.hidden=false;n.textContent='Sorry, that did not go through. Please try again.';} });
    } else {
      location.href='mailto:'+(S.contactEmail||'')+'?subject='+encodeURIComponent('Please add me to the Apollo mailing list')+'&body='+encodeURIComponent(em);
      if(n){n.hidden=false;n.textContent='Your email app is opening. Press send to join the list.';}
    }
  }); }

  /* language switch: goes to the BM / 中文 site when set in Theme settings > Apollo */
  $$('.lang button').forEach(function(b){
    b.addEventListener('click',function(){
      var l=b.getAttribute('data-lang'), url=l==='bm'?S.langBm:l==='zh'?S.langZh:'';
      if(l!=='en' && url){ location.href=url; return; }
      $$('.lang button').forEach(function(x){ x.setAttribute('aria-pressed', String(x.getAttribute('data-lang')===l)); });
      if(l!=='en') say(l==='bm'?'Versi Bahasa Malaysia akan datang':'中文版本即将推出');
    });
  });

  /* collection sorting uses EasyStore's ?sort= */
  var sort=$('#sort[data-sort-current]');
  if(sort){
    var cur=sort.getAttribute('data-sort-current'); if(cur && [].some.call(sort.options,function(o){return o.value===cur})) sort.value=cur;
    sort.addEventListener('change',function(){ var u=new URL(location.href); u.searchParams.set('sort',sort.value); u.searchParams.delete('page'); location.href=u.toString(); });
  }

  /* sticky add to cart on phone product pages */
  var buy=$('.pinfo .buy'), h1=$('.pinfo h1'), pr=$('.pinfo .price .now'), addBtn=buy&&buy.querySelector('[type=submit]');
  if(buy&&h1&&addBtn){
    var bar=d.createElement('div'); bar.className='sbuy'; bar.setAttribute('aria-hidden','true');
    bar.innerHTML='<div class="t"><b></b><span></span></div><button class="btn btn-red" type="button">Add to cart</button>';
    bar.querySelector('b').textContent=h1.textContent.trim(); bar.querySelector('span').textContent=pr?pr.textContent:'';
    bar.querySelector('button').addEventListener('click',function(){ if(!addBtn.disabled) addBtn.click(); });
    d.body.appendChild(bar); d.body.classList.add('has-sbuy');
    if('IntersectionObserver' in window){ new IntersectionObserver(function(es){ var vis=es[0].isIntersecting; bar.classList.toggle('on',!vis); bar.setAttribute('aria-hidden',String(vis)); }).observe(buy); }
  }

  /* subscription: the sign-up button goes to Talk to Us until a subscription app is connected */
  var go=$('.sub-sum .btn');
  if(go){ go.addEventListener('click',function(e){ var href=go.getAttribute('href'); if(href && href!=='#' && href.charAt(0)!=='#') return; e.preventDefault(); location.href='/pages/talk-to-us#contact'; }); }
})();
