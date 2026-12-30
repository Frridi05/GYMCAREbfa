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
/* area clienti e area staff, in alto a destra */
.gca{display:flex!important;gap:8px;text-transform:none}
.gca a{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:52px;height:48px;padding:0 5px;border:2px solid currentColor;color:inherit;font:700 12px/1.1 "Space Grotesk",system-ui,sans-serif;text-decoration:none}
.gca svg{width:22px;height:22px;flex:none}.gca a:hover{background:#02d2e3;border-color:#02d2e3;color:#0e0f14}.gca a:focus-visible{outline:3px solid #02d2e3;outline-offset:2px}
@media(max-width:1180px){.tt b{display:none}}
@media(max-width:600px){.hr{gap:6px!important}.gca{gap:6px}.gca a{min-width:46px;padding:0 2px;font-size:11px}.tt{min-width:44px!important;padding:0 8px!important}header{gap:8px!important}header img{height:auto!important;width:auto!important;max-width:clamp(92px,30vw,126px)}header .lp-tel{display:none}header .mb{width:48px;height:48px}}
@media print{.gcq,.gcb,.gch,.gca{display:none!important}}`;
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
 let tk=false;const upd=()=>{tk=false;b.classList.toggle("on",scrollY>500)};
 addEventListener("scroll",()=>{if(!tk){tk=true;requestAnimationFrame(upd)}},{passive:true});upd();
}
const go=()=>{tema();bar();home();banner(false);document.querySelectorAll("a[href]").forEach(provenienza)};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go();
})();
