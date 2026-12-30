/* "Trova il tuo pacchetto": prezzi e limiti sono gli stessi delle tabelle di contratti.html */
(()=>{
const el=document.getElementById("trova");if(!el)return;
const $=s=>el.querySelector(s),f=$("form"),num=f.quante,room=$(".tp-room"),year=$(".tp-y");
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const LUOGHI={casa:{max:8,def:1},studio:{max:15,def:5},palestra:{max:40,def:15}};
const COMUNE=["Report con foto dopo ogni visita","Area clienti completa"];
const P={
 casa2:{n:"Casa 1-2",e:89,v:1,q:"Piano Casa 1-2",a:"#privati",x:["Una chiamata per guasti gratis all’anno","Nessun rinnovo automatico"]},
 casa5:{n:"Casa 3-5",e:149,v:1,q:"Piano Casa 3-5",a:"#privati",x:["Una chiamata per guasti gratis all’anno","Nessun rinnovo automatico"]},
 studio:{n:"Studio",e:249,v:2,q:"Studio",a:"#studi",x:["Una chiamata per guasti gratis all’anno","Visite quando non hai clienti"]},
 base:{n:"Base",e:390,v:2,max:15,piu:20,q:"Base",a:"#palestre",x:["Date concordate, anche sera e weekend","Panche e pesi liberi controllati senza contarli"]},
 pro:{n:"Pro",e:790,v:4,max:20,piu:40,q:"Pro",a:"#palestre",x:["Chiamata per guasti gratuita","−10% sulla manodopera"]},
 premium:{n:"Premium",e:1290,v:6,max:20,piu:60,q:"Premium",a:"#palestre",x:["Guasti: intervento entro 48 ore lavorative","−15% sulla manodopera"]}
};
const euro=n=>String(n).replace(/\B(?=(\d{3})+$)/g,".")+" €";
const scegli=(dove,n,uso)=>dove==="casa"?(n>5?null:n>2?P.casa5:P.casa2):dove==="studio"?(n>8?P.base:P.studio):P[uso];
let timers=[];
const stop=()=>{timers.forEach(clearTimeout);timers=[]};
/* l'anno scorre e a ogni visita le macchine si accendono */
const anno=v=>{
 stop();const mesi=[...year.children],passo=12/v,visite=new Set(Array.from({length:v},(_,i)=>i*passo));
 mesi.forEach((m,i)=>{m.className=visite.has(i)?"v":""});
 const luci=()=>room.querySelectorAll("svg").forEach(s=>s.classList.add("ok"));
 if(calm.matches||!v){mesi.forEach(m=>v&&m.classList.add("p"));if(v)luci();return}
 mesi.forEach((m,i)=>timers.push(setTimeout(()=>{m.classList.add("p");
  if(visite.has(i)){room.querySelectorAll("svg").forEach(s=>s.classList.remove("ok"));void room.offsetWidth;luci()}},500+i*190)));
};
const FORME=["tapis","bike","cavi","ellittica","vogatore"];
const macchine=n=>{
 while(room.children.length>n)room.lastElementChild.remove();
 while(room.children.length<n){const i=room.children.length;room.insertAdjacentHTML("beforeend",'<svg viewBox="0 0 32 32"><use href="#m-'+FORME[i%5]+'"/></svg>')}
 const w=room.clientWidth-49,h=room.clientHeight-20;let m=132;
 while(m>18&&Math.ceil(n/Math.max(1,Math.floor((w+14)/(m+14))))*(m+10)>h)m-=2;
 room.style.setProperty("--m",m+"px");
};
let ultimo="",attesa;
const mostra=()=>{
 const dove=f.dove.value,n=+num.value,uso=f.uso.value,p=scegli(dove,n,uso);
 $("#tp-uso").hidden=dove!=="palestra";$("output").textContent=n;
 num.setAttribute("aria-valuetext",n===1?"1 macchina":n+" macchine");
 macchine(n);
 const extra=p&&p.max&&n>p.max?n-p.max:0,tot=p?p.e+extra*(p.piu||0):0;
 $("h3").textContent=p?p.n:"Su misura";
 $(".tp-pr").innerHTML=p?euro(tot)+"<small>all’anno</small>":"Preventivo<small>gratuito</small>";
 const righe=p?[p.v===1?"1 visita completa all’anno":p.v+" visite complete all’anno",...COMUNE,...p.x]:["Più di 5 macchine in casa: guardiamo insieme cosa serve","Nessun impegno"];
 if(extra)righe.unshift(p.max+" macchine comprese, "+extra+" in più a "+p.piu+" € l’una");
 $(".tp-b ul").innerHTML=righe.map(r=>"<li>"+r+"</li>").join("");
 const b=$(".tp-a .lp-b"),d=$(".tp-a a:not(.lp-b)");
 b.textContent=p?"Scegli "+p.n:"Chiedi il preventivo";
 b.href=p?"registrazione.html?servizio="+encodeURIComponent(p.q)+"&macchine="+n:"preventivo.html";
 d.hidden=!p;if(p)d.href=p.a;
 year.hidden=!p;
 $(".tp-c").textContent=!p?"Le visite le decidiamo insieme.":p.v===1?"Esempio: una visita nei 12 mesi, nella data che scegliamo insieme.":"Esempio: una visita ogni "+12/p.v+" mesi, nelle date che scegliamo insieme.";
 const id=(p?p.n:"-")+n;if(id===ultimo)return;ultimo=id;
 stop();clearTimeout(attesa);
 attesa=setTimeout(()=>{anno(p?p.v:0);$(".tp-sr").textContent=p?"Pacchetto "+p.n+", "+euro(tot)+" all’anno.":"Preventivo su misura."},250);
};
f.addEventListener("submit",e=>e.preventDefault());
f.addEventListener("change",e=>{if(e.target.name==="dove"){const l=LUOGHI[f.dove.value];num.max=l.max;num.value=l.def}mostra()});
num.addEventListener("input",mostra);
f.querySelectorAll("[data-passo]").forEach(b=>b.addEventListener("click",()=>{num.value=+num.value+ +b.dataset.passo;mostra()}));
addEventListener("resize",()=>macchine(+num.value));
num.max=LUOGHI[f.dove.value].max;
/* la prima animazione parte quando la sezione si vede */
if("IntersectionObserver"in window){mostra();clearTimeout(attesa);new IntersectionObserver((v,o)=>{if(v[0].isIntersecting){o.disconnect();ultimo="";mostra()}},{threshold:.2}).observe($(".tp-r"))}else mostra();
})();
