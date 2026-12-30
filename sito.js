(()=>{
const GA="G-DQXE5RQ8M1",TEL="+393883053433",KEY="gc_consent";
const get=()=>{try{return localStorage.getItem(KEY)}catch(_){return null}},set=v=>{try{localStorage.setItem(KEY,v)}catch(_){}};
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;
const st=v=>({ad_storage:v,analytics_storage:v,ad_user_data:v,ad_personalization:v});
gtag("consent","default",st("denied"));
/* Google Analytics e Metricool si caricano SOLO dopo "Accetta" */
let on=false;
const start=()=>{if(on)return;on=true;
 gtag("consent","update",st("granted"));
 const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+GA;document.head.append(s);
 gtag("js",new Date());gtag("config",GA);
 const m=document.createElement("script");m.async=true;m.src="https://tracker.metricool.com/resources/be.js";
 m.onload=()=>{try{beTracker.t({hash:"14f0bb9e0d26154dae464a17d2c008a8"})}catch(_){}};document.head.append(m);
};
if(get()==="ok")start();
window.gcLead=t=>gtag("event","generate_lead",{form_name:t});
document.addEventListener("click",e=>{const a=e.target.closest("a");if(!a)return;const h=a.getAttribute("href")||"";
 if(h.startsWith("tel:"))gtag("event","click_to_call");else if(h.includes("wa.me"))gtag("event","click_whatsapp");
 if(a.hasAttribute("data-cookie-reset")){e.preventDefault();banner(true)}});
/* Da dove parte la richiesta: la pagina va nel link ai moduli e nel testo WhatsApp, senza salvare nulla nel browser */
const MODULI=/^\/(preventivo|appuntamento|informazioni|registrazione|ricontatto)(\.html)?$/;
const citta=()=>document.body.dataset.citta||"";
const pagina=()=>location.pathname.replace(/^\/|\.html$/g,"").replace(/^index$/,"")||"home";
function provenienza(a){let u;try{u=new URL(a.getAttribute("href"),location.href)}catch(_){return}
 if(u.host==="wa.me"){if(!u.searchParams.has("text"))a.href=u.origin+u.pathname+"?text="+encodeURIComponent("Ciao GymCare, vi scrivo dal sito"+(citta()?" (pagina "+citta()+")":"")+".");return}
 if(u.origin!==location.origin||!MODULI.test(u.pathname)||u.searchParams.has("da"))return;
 u.searchParams.set("da",MODULI.test(location.pathname)?new URLSearchParams(location.search).get("da")||pagina():pagina());
 if(citta()&&!u.searchParams.has("citta"))u.searchParams.set("citta",citta());
 a.href=u.href}
const css=`
.gcb{position:fixed;right:20px;bottom:92px;width:400px;z-index:2147483000;background:#0e0f14;color:#fff;font:16px/1.4 "Space Grotesk",system-ui,sans-serif;padding:18px 20px;border-top:3px solid #02d2e3;display:flex;gap:14px 20px;align-items:center;flex-wrap:wrap}
.gcb p{margin:0;flex:1 1 100%;text-transform:none}.gcb a{color:#02d2e3;text-decoration:underline}
.gcb div{display:flex;gap:12px;flex-wrap:wrap}
.gcb button{font:700 17px "Space Grotesk",system-ui,sans-serif;min-height:46px;padding:0 24px;cursor:pointer;border:2px solid #02d2e3;background:#02d2e3;color:#0e0f14}
/* su telefono sta sopra la barra Chiama / WhatsApp / Preventivo, senza coprirla */
@media(max-width:820px){.gcb{left:0;width:auto;right:0;bottom:calc(56px + env(safe-area-inset-bottom));padding:10px 14px;gap:10px;font-size:14px;line-height:1.35}.gcb div{width:100%;gap:10px}.gcb button{flex:1;min-height:44px;font-size:15px}}
.gcb button.n{background:transparent;color:#fff}
.gcb button:focus-visible{outline:3px solid #fff;outline-offset:2px}
.gcq{position:fixed;z-index:2147482000;display:flex;font:700 17px "Space Grotesk",system-ui,sans-serif;text-transform:uppercase}
.gcq a{display:flex;align-items:center;justify-content:center;gap:8px;min-height:56px;color:#0e0f14;background:#02d2e3;text-decoration:none}
.gcq a:hover{color:#0e0f14;background:#fff}
.gcq a{white-space:nowrap}.gcq .d{display:none}
@media(min-width:821px){.gcq{right:20px;bottom:20px}.gcq a{padding:0 22px;box-shadow:0 4px 18px rgba(0,0,0,.25)}.gcq .d{display:inline;margin-left:4px}.gcq a+a{display:none}}
@media(max-width:820px){.gcq{left:0;right:0;bottom:0;padding-bottom:env(safe-area-inset-bottom);background:#0e0f14}.gcq a{flex:1;font-size:15px;border-right:2px solid #0e0f14}body{padding-bottom:calc(56px + env(safe-area-inset-bottom))}}
.gch{position:fixed;z-index:2147481900;left:20px;bottom:20px;display:inline-flex;align-items:center;gap:8px;min-height:56px;padding:0 20px;background:#0e0f14;color:#fff;border:2px solid #02d2e3;font:700 17px "Space Grotesk",system-ui,sans-serif;text-transform:uppercase;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.25);opacity:0;visibility:hidden;transform:translateY(12px);transition:opacity .25s,transform .25s,visibility .25s}
.gch.on{opacity:1;visibility:visible;transform:none}
.gch:hover{background:#02d2e3;color:#0e0f14}.gch:focus-visible{outline:3px solid #02d2e3;outline-offset:3px}
.gch svg{width:20px;height:20px;flex:none}
@media(max-width:820px){.gch{left:auto;right:14px;bottom:calc(56px + 14px + env(safe-area-inset-bottom));min-height:52px;padding:0 16px;font-size:15px}}
@media(prefers-reduced-motion:reduce){.gch{transition:none}}
/* area clienti e area staff: stesse scritte del menu, con l'icona */
.gca{display:flex!important;gap:18px}
.gca a{display:flex;align-items:center;gap:7px;min-height:48px;color:inherit;font:400 15px/1.1 "Space Grotesk",system-ui,sans-serif;text-transform:uppercase;text-decoration:none}
.gca svg{width:21px;height:21px;flex:none}.gca a:hover{color:#007f8a}html[data-theme=dark] .gca a:hover{color:#02d2e3}.gca a:focus-visible{outline:3px solid #02d2e3;outline-offset:2px}
@media(max-width:1180px){.tt b{display:none}}
@media(max-width:1040px){.gca{gap:10px}.gca a{flex-direction:column;justify-content:center;gap:3px;min-width:44px;font-size:12px;text-transform:none}}
@media(max-width:600px){.hr{gap:8px!important}.gca{gap:4px}.tt{min-width:44px!important;padding:0 8px!important}header{gap:8px!important}header img{height:auto!important;width:auto!important;max-width:clamp(92px,30vw,126px)}header .lp-tel{display:none}header .mb{width:48px;height:48px}}
/* quanto manca alla fine della pagina: l'omino corre mentre si scende */
.gcp{position:fixed;z-index:2147481800;left:0;right:0;top:0;height:30px;background:#0e0f14;color:#fff;pointer-events:none;font:700 14px/30px "Space Grotesk",system-ui,sans-serif}
.gcp i{position:absolute;left:0;bottom:0;height:3px;width:calc(100% - 66px);background:#02d2e3;transform:scaleX(var(--k,0));transform-origin:left}
.gcp div{position:absolute;inset:0 84px 0 8px}.gcp div span{position:absolute;inset:0;transform:translateX(calc(var(--k,0)*100%))}
.gcp svg{position:absolute;left:0;bottom:3px;width:23px;height:26px}.gcp .b{display:none}.gcp.p .a{display:none}.gcp.p .b{display:block}
.gcp b{position:absolute;right:14px;top:0;font-variant-numeric:tabular-nums}.gcp.f{color:#02d2e3}
html{scroll-padding-top:30px}
/* computer: passata la testata, la stessa barra segue la pagina, piu' bassa */
header.gcs{position:fixed;z-index:2147481700;top:30px;left:0;right:0;height:60px;padding:0 clamp(20px,3vw,40px);box-sizing:border-box;background:var(--bg,#f7fafb);color:var(--fg,#0e0f14);border-bottom:2px solid #02d2e3;text-transform:uppercase;font-family:"Space Grotesk",system-ui,sans-serif;line-height:1.1;animation:gcs .22s ease-out}
header.gcs img{height:36px!important}header.gcs .tt{height:44px}
@keyframes gcs{from{transform:translateY(-60px)}}
@media(prefers-reduced-motion:reduce){header.gcs{animation:none}}
@media(min-width:821px){html{scroll-padding-top:90px}}
@media print{header.gcs{position:static}}
@media print{.gcq,.gcb,.gch,.gca,.gcp{display:none!important}}`;
const st2=document.createElement("style");st2.textContent=css;document.head.append(st2);
function banner(force){
 if(!force&&get())return;document.querySelector(".gcb")?.remove();
 const d=document.createElement("div");d.className="gcb";d.setAttribute("role","dialog");d.setAttribute("aria-label","Cookie");
 d.innerHTML='<p>Possiamo misurare le visite con Google Analytics e Metricool? Solo se accetti. <a href="privacy.html#cookie">Informativa</a></p><div><button type="button" data-v="ok">Accetta</button><button type="button" class="n" data-v="no">Rifiuta</button></div>';
 d.addEventListener("click",e=>{const v=e.target.dataset&&e.target.dataset.v;if(!v)return;const was=get();set(v);d.remove();if(v==="ok")start();else if(was==="ok"){gtag("consent","update",st("denied"));location.reload()}});
 document.body.append(d);
}
function bar(){
 const q=document.createElement("nav");q.className="gcq";q.setAttribute("aria-label","Contatti rapidi");
 const pv=/preventivo\.html/.test(location.pathname);
 q.innerHTML='<a href="tel:'+TEL+'"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.300.2 2.500.6 3.600.1.3 0 .7-.2 1l-2.300 2.200z"/></svg>Chiama<span class="d">388 305 3433</span></a><a href="https://wa.me/393883053433">WhatsApp</a>'+(pv?'':'<a href="preventivo.html">Preventivo</a>');
 document.body.append(q);
}
function tema(){
 const h=document.querySelector("header");if(!h||h.querySelector(".tt"))return;
 const b=document.createElement("button");b.type="button";b.className="tt";
 b.innerHTML='<svg class="tm" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/></svg><svg class="ts" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></svg><b></b>';
 const lab=()=>{const d=document.documentElement.dataset.theme==="dark";b.querySelector("b").textContent=d?"Chiaro":"Notte";b.setAttribute("aria-label",d?"Passa alla modalità chiara":"Passa alla modalità notte");b.setAttribute("aria-pressed",d)};
 b.addEventListener("click",()=>{const n=document.documentElement.dataset.theme==="dark"?"light":"dark";document.documentElement.dataset.theme=n;try{localStorage.setItem("gc_theme",n)}catch(_){}lab()});
 lab();
 const kids=[...h.children].slice(1).filter(e=>e.tagName!=="NAV");
 const aree=document.createElement("nav");aree.className="gca";aree.setAttribute("aria-label","Aree riservate");
 aree.innerHTML='<a href="/area-clienti/" aria-label="Area clienti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4.2"/><path d="M4 21c.6-4.6 3.8-7 8-7s7.4 2.4 8 7"/></svg><span>Clienti</span></a><a href="/area-staff/" aria-label="Area staff"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M20.5 6.5l-3.6 3.6-3-3 3.6-3.6a5.5 5.5 0 0 0-7.2 7.2L3.5 17.5a2.1 2.1 0 0 0 3 3l6.8-6.8a5.5 5.5 0 0 0 7.2-7.2z"/></svg><span>Staff</span></a>';
 const r=document.createElement("div");r.className="hr";r.append(b,...kids);h.append(r);const mb=r.querySelector(".mb");mb?mb.before(aree):r.append(aree);
}
function home(){
 const b=document.createElement("button");b.type="button";b.className="gch";b.setAttribute("aria-label","Torna all’inizio della pagina");
 b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>Home';
 b.addEventListener("click",()=>{scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});const t=document.querySelector("header a");t&&setTimeout(()=>t.focus({preventScroll:true}),600)});
 document.body.append(b);
 let tk=false;const seg=segue(),upd=()=>{tk=false;seg();b.classList.toggle("on",scrollY>500)};
 addEventListener("scroll",()=>{if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
/* la testata sta dentro sezioni che si muovono: per seguirci va spostata nel body, con un segnaposto alto uguale */
function segue(){
 const h=document.querySelector("header");if(!h)return()=>{};
 const p=document.createElement("div"),largo=matchMedia("(min-width:821px)");p.setAttribute("aria-hidden","true");let su=false;
 const sposta=f=>{const a=document.activeElement,mio=h.contains(a);f();if(mio)a.focus({preventScroll:true})};
 return()=>{
  const r=(su?p:h).getBoundingClientRect(),ora=largo.matches&&scrollY>0&&r.bottom<30;if(ora===su)return;su=ora;
  if(ora)sposta(()=>{const c=getComputedStyle(h);p.style.cssText="flex:none;height:"+h.getBoundingClientRect().height+"px;margin:"+c.margin;h.before(p);h.classList.add("gcs");document.body.prepend(h)});
  else sposta(()=>{h.classList.remove("gcs");p.replaceWith(h)})}
}
/* barra di avanzamento della pagina */
function avanza(){
 const d=document.createElement("div");d.className="gcp";d.setAttribute("aria-hidden","true");
 const om=(c,g)=>'<g class="'+c+'"><path d="'+g+'"/></g>';
 d.innerHTML='<i></i><div><span><svg viewBox="0 0 38 44" fill="none" stroke="#02d2e3" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="23" cy="7" r="5" fill="#02d2e3" stroke="none"/>'+om("a","M20 15L16 27L24 32L21 41M16 27L11 34L3 34M20 16L28 21L33 17M20 16L11 18L8 24")+om("b","M20 15L17 27L19 34L14 41M17 27L22 33L17 38M20 16L23 24L29 25M20 16L14 21L14 27")+'</svg></span></div><b>0%</b>';
 document.body.append(d);const b=d.querySelector("b"),fermo=matchMedia("(prefers-reduced-motion:reduce)");let tk=false;
 const seg=segue(),upd=()=>{tk=false;seg();const m=document.documentElement.scrollHeight-innerHeight,k=m>0?Math.min(1,Math.max(0,scrollY/m)):1,n=k>.995?100:Math.floor(k*100);
  d.style.setProperty("--k",n===100?1:k);b.textContent=n+"%";d.classList.toggle("f",n===100);d.classList.toggle("p",!fermo.matches&&n<100&&Math.floor(scrollY/45)%2===1)};
 const chiedi=()=>{if(!tk){tk=true;requestAnimationFrame(upd)}};
 addEventListener("scroll",chiedi,{passive:true});addEventListener("resize",chiedi);new ResizeObserver(chiedi).observe(document.body);upd();
}
const go=()=>{tema();avanza();bar();home();banner(false);document.querySelectorAll("a[href]").forEach(provenienza)};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go();
})();
