/* Un modulo alla volta: "radice" contiene il riquadro del modulo e quello di conferma. Nelle pagine è il documento, in home lo chiama vivo.js. */
window.gcModulo=(radice,partenza)=>{
/* Access Key di Web3Forms */
const ACCESS_KEY="3df13f8d-1a8d-48a7-a40b-c0f703116979";
const casa=radice!==document,f=radice.querySelector(".card>form"),ok=radice.querySelector("#ok"),err=radice.querySelector("#err"),b=f.querySelector("button[type=submit]");
const t0=new Date();t0.setDate(t0.getDate()+1);
f.querySelectorAll("[data-date]").forEach(i=>i.min=t0.toISOString().slice(0,10));
/* campi preselezionati da link (?servizio=Base, ?tipo_appuntamento=Check-up, ?servizi=Progettazione) */
try{const q=new URLSearchParams(location.search);const ct=f.querySelector("#citta");if(ct&&!ct.value&&q.get("citta"))ct.value=q.get("citta").slice(0,60);for(const[k,v]of q){const lv=v.toLowerCase();const sel=f.querySelector('select[name="'+k+'"]');if(sel){const o=[...sel.options].find(o=>o.text.toLowerCase().startsWith(lv));if(o)sel.value=o.value||o.text;continue}for(const r of f.querySelectorAll('input[type=radio][name="'+k+'"],input[type=checkbox][name="'+k+'"]')){const rv=r.value.toLowerCase();if(rv.startsWith(lv)||rv.startsWith("contratto "+lv)){r.checked=true;break}}}}catch(_){}
/* pagina del sito da cui è partita la richiesta (?da=...) */
const DA=(partenza||new URLSearchParams(location.search).get("da")||"").replace(/[^a-z0-9\/-]/gi,"").slice(0,80);
const ref=()=>{const n=new Date(),p=x=>String(x).padStart(2,"0");return"GC-"+String(n.getFullYear()).slice(2)+p(n.getMonth()+1)+p(n.getDate())+"-"+Math.random().toString(36).slice(2,6).toUpperCase()};
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
/* coppie [etichetta, valore] dei campi compilati */
const pairs=fd=>{const out=[],seen=new Set();for(const k of fd.keys()){if(seen.has(k))continue;seen.add(k);const el=f.querySelector('[name="'+k+'"]');if(!el||!el.dataset.l)continue;const v=fd.getAll(k).filter(Boolean).join(", ");if(v)out.push([el.dataset.l,v])}return out};
const tipo=()=>f.querySelector("[name=tipo_richiesta]").value;
f.addEventListener("submit",async e=>{
 e.preventDefault();err.hidden=true;
 for(const i of f.querySelectorAll("[data-date]")){if(i.value&&new Date(i.value+"T12:00").getDay()===0)i.setCustomValidity("La domenica non fissiamo appuntamenti dal modulo: scegli un altro giorno o chiamaci al 388 305 3433.");else i.setCustomValidity("")}
 const ck=f.querySelector("[data-one]");if(ck){const any=ck.querySelector("input:checked");ck.querySelector("input").setCustomValidity(any?"":"Seleziona almeno una voce.");ck.querySelectorAll("input").forEach(i=>i.onchange=()=>ck.querySelector("input").setCustomValidity(""))}
 if(!f.reportValidity())return;
 const r=ref();f.querySelector("[name=riferimento]").value=r;
 const fd=new FormData(f),old=b.textContent;b.disabled=true;b.textContent="Invio in corso…";
 try{
  if(!/^[0-9a-f-]{36}$/i.test(ACCESS_KEY))throw new Error("chiave mancante");
  const pl={access_key:ACCESS_KEY,subject:"[GymCare sito] "+tipo(),from_name:"Sito GymCare","Tipo di richiesta":tipo(),"Riferimento":r,name:fd.get("nome")||"Cliente sito"};
  pairs(fd).forEach(([l,v])=>{if(l!=="Riferimento")pl[l==="Email"?"email":l]=v});
  if(DA)pl["Pagina di partenza"]=DA;
  if(fd.get("botcheck"))pl.botcheck="1";
  let res;try{res=await fetch("https://api.web3forms.com/submit",{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify(pl)})}catch(x){throw new Error("rete bloccata o non raggiungibile ("+(x&&x.message||x)+")")}
  let jr={};try{jr=await res.json()}catch(_){}
  if(!res.ok||jr.success!==true)throw new Error("risposta "+res.status+": "+(jr.message||"nessun dettaglio"));
  radice.querySelector("#rec").innerHTML=pairs(fd).map(([l,v])=>"<div><dt>"+esc(l)+"</dt><dd>"+esc(v)+"</dd></div>").join("");
  radice.querySelectorAll(".ref b").forEach(x=>x.textContent=r);
  const w=radice.querySelector("#wa");if(w)w.href=w.href.replace("RIF",r);
  window.gcLead&&window.gcLead(tipo());
  f.closest(".card").hidden=true;ok.hidden=false;ok.focus();scrollTo({top:casa?scrollY+radice.getBoundingClientRect().top-20:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
 }catch(x){
  console.error("Invio GymCare non riuscito:",x);
  let d=err.querySelector(".why");if(!d){d=document.createElement("div");d.className="why";d.style.cssText="margin-top:8px;font-size:12px;opacity:.8";err.append(d)}
  d.textContent="Dettaglio tecnico: "+(x&&x.message||x);
  let a=err.querySelector(".wa2");if(!a){a=document.createElement("a");a.className="wa2";a.style.cssText="display:inline-block;margin-top:10px;font-weight:700;text-decoration:underline";a.target="_blank";a.rel="noopener";a.textContent="Invia la richiesta su WhatsApp";err.append(a)}
  a.href="https://wa.me/393883053433?text="+encodeURIComponent("Richiesta dal sito ("+tipo()+") — "+r+"\n"+pairs(fd).filter(p=>p[0]!=="Riferimento").map(p=>p[0]+": "+p[1]).join("\n"));
  err.hidden=false;err.focus();
 }
 finally{b.disabled=false;b.textContent=old}
});
radice.querySelector("#again")?.addEventListener("click",()=>{f.reset();ok.hidden=true;f.closest(".card").hidden=false;f.querySelector("input,select,textarea").focus()});
radice.querySelector("#print")?.addEventListener("click",()=>print());
};
if(document.querySelector(".card>form"))window.gcModulo(document);
