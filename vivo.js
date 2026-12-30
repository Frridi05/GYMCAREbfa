/* Parti interattive GymCare. Ogni blocco si monta su [data-vivo="..."] oppure da solo dove trova la mappa, le marche o un modulo.
   Con "riduci movimento" attivo le scene restano ferme e tutto il resto funziona. */
(()=>{
"use strict";
const RM=matchMedia("(prefers-reduced-motion: reduce)");
const WA=t=>"https://wa.me/393883053433?text="+encodeURIComponent(t);
const CITTA=document.body.dataset.citta||"";
const DOVE=CITTA?" Scrivo dalla zona di "+CITTA+".":"";
const el=(h)=>{const t=document.createElement("template");t.innerHTML=h.trim();return t.content.firstElementChild};
const conta=(n,d)=>{try{window.gtag&&window.gtag("event",n,d)}catch(_){}};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,T2=Math.PI*2;
/* avvia fn(secondi, dt) solo quando il blocco è sullo schermo */
function anima(box,fn){let vis=false,raf=0,last=0,t=0;
 const giro=n=>{raf=0;const dt=last?Math.min(.05,(n-last)/1000):0;last=n;t+=dt;fn(t,dt);if(vis&&!RM.matches)raf=requestAnimationFrame(giro)};
 const via=()=>{last=0;if(!raf&&vis)raf=requestAnimationFrame(giro)};
 new IntersectionObserver(e=>{vis=e[e.length-1].isIntersecting;vis?via():(cancelAnimationFrame(raf),raf=0)}).observe(box);
 RM.addEventListener&&RM.addEventListener("change",via);
 return via}

/* ---------- disegno: macchine e persona ---------- */
const L=(id,c,w,extra="")=>`<path data-k="${id}" class="${c}" stroke-width="${w}" ${extra}/>`;
const persona=()=>({dietro:`<g class="b">${L("bB","p",11)}${L("gB","p",15)}</g>`,davanti:`${L("tr","p",24)}<circle data-k="te" class="pf" r="18"/>${L("gA","p",15)}${L("bA","p",11)}`});
/* articolazione a due segmenti: verso=1 ginocchio in avanti, -1 gomito indietro */
function piega(x1,y1,x2,y2,a,b,verso){let dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy)||1;const m=a+b-.5;if(d>m){dx*=m/d;dy*=m/d;x2=x1+dx;y2=y1+dy;d=m}
 const k=(a*a-b*b+d*d)/(2*d),h=Math.sqrt(Math.max(0,a*a-k*k));
 const jx=x1+dx*k/d+verso*h*dy/d,jy=y1+dy*k/d-verso*h*dx/d;return`M${x1.toFixed(1)} ${y1.toFixed(1)}L${jx.toFixed(1)} ${jy.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`}
const giro=(cx,cy,r,a)=>[cx+Math.cos(a)*r,cy+Math.sin(a)*r];
const raggi=(cx,cy,r,a,n)=>{let s="";for(let i=0;i<n;i++){const q=a+i*T2/n;s+=`M${cx} ${cy}L${(cx+Math.cos(q)*r).toFixed(1)} ${(cy+Math.sin(q)*r).toFixed(1)}`}return s};
const TERRA=`<path class="g" stroke-width="3" d="M40 372H600"/>`;
const SCHERMO=(x,y)=>`<g data-k="cs" transform="translate(${x} ${y})"><rect class="mf" data-k="cr" x="-34" y="-25" width="68" height="50"/><rect x="-27" y="-18" width="54" height="36" fill="#0e0f14" stroke="none"/><text data-k="ct" text-anchor="middle" y="9" font-size="24" fill="#02d2e3"></text></g>`;

const FOTO="Ti mando un video e la foto della targhetta.";
const M={
tapis:{nome:"Tapis roulant",art:"un tapis roulant",vel:"Velocità",un:v=>(v*1.4+2).toFixed(1).replace(".",","),uni:" km/h",
 guasti:[
 {id:"slitta",n:"Il nastro slitta",k:["na"],at:[330,335],c:"Nastro poco teso, cinghia del motore consumata, attrito tra nastro e piano.",f:"Tensionamento, controllo di rulli e cinghia, lubrificazione dove prevista."},
 {id:"spento",n:"Non si accende",k:["cr"],at:[546,128],c:"Alimentazione, interruttore, chiave di sicurezza o scheda.",f:"Controllo dalla presa alla scheda, un passaggio alla volta."},
 {id:"errore",n:"Dà errore e non parte",k:["cr"],at:[546,128],c:"Sensore di velocità, cavi, scheda di potenza o motore.",f:"Lettura del codice di errore e diagnosi elettronica."},
 {id:"fumo",n:"Odore di bruciato",k:["mo"],at:[512,312],c:"Cuscinetti dei rulli, spazzole del motore, attrito eccessivo.",f:"Apertura del vano motore, pulizia e sostituzione del pezzo.",al:"Spegnilo subito, stacca la spina e non farlo usare a nessuno."}],
 svg(){const p=persona();return p.dietro+`
 <g data-p="montante"><path class="m b" stroke-width="10" d="M500 318L528 150"/><path class="m" stroke-width="12" d="M520 318L548 150M548 160L478 178"/></g>
 <g data-p="console">${SCHERMO(546,128)}</g>
 <g data-p="piano"><path class="g" stroke-width="10" d="M160 352H505"/><circle class="gf" cx="160" cy="339" r="9"/><circle class="gf" cx="488" cy="339" r="9"/><path class="g" stroke-width="8" d="M185 354V370M480 354V370"/></g>
 <g data-p="nastro"><path data-k="na" class="m" stroke-width="7" d="M160 325H488A14 14 0 0 1 488 353H160A14 14 0 0 1 160 325Z"/><path data-k="nt" stroke="var(--vc)" stroke-width="3" fill="none" stroke-dasharray="3 27" d="M160 325H488"/></g>
 <g data-p="motore"><path data-k="mo" class="mf" d="M476 326Q482 296 512 296H540Q560 298 562 326V356H476Z"/></g>`+p.davanti},
 passo(s,t,dt){const g=s.g;let v=s.v*1.4+2;if(g==="spento"||g==="errore")v=0;if(g==="fumo")v=2.4;
  let inciampo=0;if(g==="slitta"){const q=(t%1.25)/1.25;if(q<.24){v*=.06;inciampo=Math.sin(q/.24*Math.PI)}else v*=1.12}
  s.w=mix(s.w,v,Math.min(1,dt*9));const w=s.w,cad=w<.15?0:.42+w*.052;s.f=(s.f+cad*dt)%1;s.o-=cad*250*dt;
  const mosso=clamp(w/2,0,1),cor=clamp((w-5)/7,0,1),sx=(g==="fumo"?Math.sin(t*50)*1.6:0);
  const bob=Math.abs(Math.sin(s.f*T2+.6))*mix(3,11,cor)*mosso,hx=318+inciampo*16,hy=mix(204,200,cor)-bob+inciampo*5,lean=(mix(3,15,cor)*mosso)+inciampo*30;
  const piede=f=>{f%=1;const A=mix(30,56,cor);if(f<.46){const q=f/.46;return[mix(A,-A,q),0]}const q=(f-.46)/.54;return[mix(-A,A,(1-Math.cos(q*Math.PI))/2),-Math.sin(q*Math.PI)*mix(20,62,cor)*(1.15-q*.5)]};
  const pa=piede(s.f),pb=piede(s.f+.5),gy=316;
  s.d("gA",piega(hx,hy,mix(hx+6,hx+pa[0],mosso),gy+pa[1]*mosso,60,60,1));s.d("gB",piega(hx,hy,mix(hx-10,hx+pb[0],mosso),gy+pb[1]*mosso,60,60,1));
  const shx=hx+lean,shy=hy-78;s.d("tr",`M${hx} ${hy-4}L${shx} ${shy+8}`);s.c("te",shx+4+lean*.3,shy-28);
  const br=mix(16,34,cor),sw=Math.sin(s.f*T2);
  if(w<.4&&g){/* si gratta la testa */const q=Math.sin(t*9)*4;s.d("bA",piega(shx,shy+8,shx+18+q*.5,shy-40+q,44,44,1));s.d("bB",piega(shx,shy+8,shx+14,shy+84,44,44,-1))}
  else{s.d("bA",piega(shx,shy+8,shx+mix(4,26,cor)-sw*br*-1,shy+mix(80,48,cor)-Math.abs(sw)*8,44,44,-1));s.d("bB",piega(shx,shy+8,shx+mix(4,26,cor)-sw*br,shy+mix(80,48,cor)-Math.abs(sw)*8,44,44,-1))}
  s.a("nt","stroke-dashoffset",s.o);s.a("mo","transform",`translate(${sx} ${sx/2})`);
  s.t("ct",g==="spento"?"":g==="errore"?(t%.9<.55||RM.matches?"ERR":""):w.toFixed(1).replace(".",","));
  s.fumo(g==="fumo",512,292,t)}},
bike:{nome:"Bike",art:"una bike",vel:"Pedalata",un:v=>50+v*7,uni:" giri/min",
 guasti:[
 {id:"scatti",n:"Pedala a scatti",k:["ci"],at:[390,268],c:"Cinghia o catena lenta o consumata.",f:"Tensionamento o cambio della trasmissione."},
 {id:"freno",n:"Il freno non tiene",k:["fr"],at:[452,222],c:"Pattini consumati, freno magnetico o manopola di regolazione.",f:"Controllo e regolazione del freno, sostituzione delle parti consumate."},
 {id:"gioco",n:"La pedivella gioca",k:["pA"],at:[330,290],c:"Pedivella allentata, cuscinetti o filettature rovinate.",f:"Controllo di pedivelle, pedali e movimento centrale, poi serraggio o cambio del pezzo."},
 {id:"spento",n:"Lo schermo è spento",k:["cr"],at:[470,118],c:"Batterie, alimentatore, cavi o sensore.",f:"Controllo dall’alimentazione alla console, un passaggio alla volta."}],
 svg(){const p=persona();return p.dietro+`<g class="b">${L("pB","m",9)}</g>
 <path class="m" stroke-width="13" d="M210 366H510M250 366L330 290L452 290L482 366M330 290L268 196M452 290L474 150"/><path class="m" stroke-width="14" d="M242 188H290"/><path class="m" stroke-width="9" d="M474 156L438 158"/>
 ${SCHERMO(474,118)}
 <circle data-k="vo" class="g" cx="452" cy="290" r="52" stroke-width="12"/>${L("ra","g",4)}<path data-k="fr" class="m" stroke-width="11" d="M432 226H472"/>
 <path data-k="ci" class="m" stroke-width="5" d="M330 268L452 277M330 312L452 303"/><circle class="m" cx="330" cy="290" r="22" stroke-width="6"/>
 `+p.davanti+L("pA","m",9)},
 passo(s,t,dt){const g=s.g;let v=(50+s.v*7)/60;if(g==="freno")v*=1.9;if(g==="scatti"){const q=t%.9;v*=q<.16?2.6:q<.3?.05:.9}
  s.w=mix(s.w,v,Math.min(1,dt*(g==="scatti"?22:6)));s.f=(s.f+s.w*dt*.8)%1;const a=s.f*T2;s.o+=s.w*dt*T2*2;
  const wob=g==="gioco"?Math.sin(a*2)*7:0,cx=330+wob,cy=290+wob*.7,A=giro(cx,cy,32,a),B=giro(330,290,32,a+Math.PI),tr=g==="freno"?Math.sin(t*34)*2.5:0;
  const hx=270+tr,hy=174,sx=350+tr*1.4,sy=100;
  s.d("pA",`M${cx} ${cy}L${A[0]} ${A[1]}M${A[0]-12} ${A[1]}h24`);s.d("pB",`M330 290L${B[0]} ${B[1]}M${B[0]-12} ${B[1]}h24`);
  s.d("gA",piega(hx,hy,A[0]-2,A[1]-10,80,80,1));s.d("gB",piega(hx,hy,B[0]-2,B[1]-10,80,80,1));
  s.d("tr",`M${hx+4} ${hy-6}L${sx-6} ${sy+6}`);s.c("te",sx+20,sy-24);s.d("bA",piega(sx-4,sy+8,438,150,56,56,-1));s.d("bB",piega(sx-4,sy+8,446,150,56,56,-1));
  s.d("ra",raggi(452,290,46,s.o,5));s.t("ct",g==="spento"?"":Math.round((g==="freno"?1.9:1)*(50+s.v*7)))}},
ellittica:{nome:"Ellittica",art:"un’ellittica",vel:"Passo",un:v=>40+v*5,uni:" passi/min",
 guasti:[
 {id:"cigola",n:"Cigola a ogni giro",k:["sn"],at:[455,294],c:"Viti allentate, snodi asciutti, boccole o cuscinetti consumati.",f:"Ricerca del punto esatto, serraggio, lubrificazione dove prevista, cambio del pezzo usurato."},
 {id:"balla",n:"Una pedana balla",k:["pA"],at:[330,290],c:"Gioco nello snodo della pedana, boccole consumate, perno allentato.",f:"Misura del gioco, controllo di perno e sede, sostituzione delle parti consumate."},
 {id:"colpo",n:"Dà un colpo a ogni pedalata",k:["ma"],at:[200,290],c:"Pedivella allentata, cuscinetti del movimento centrale, ruota rovinata.",f:"Controllo di pedivelle, cuscinetti e ruote, uno alla volta."},
 {id:"spento",n:"Lo schermo è spento",k:["cr"],at:[500,112],c:"Alimentatore, batterie, cavo nel montante o sensore di velocità.",f:"Controllo dall’alimentazione alla console, un passaggio alla volta."}],
 svg(){const p=persona();return`<g class="b">${L("mB","m",9)}${L("pB","m",10)}</g>`+p.dietro+`
 <path class="m" stroke-width="13" d="M130 366H540M200 290L160 366M200 290L240 366M500 366L455 165L498 140"/>${SCHERMO(500,112)}
 <circle class="g" cx="200" cy="290" r="56" stroke-width="12"/>${L("ra","g",4)}<circle data-k="ma" class="mf" cx="200" cy="290" r="13"/>
 ${L("pA","m",10)}${L("mA","m",9)}<circle data-k="sn" class="mf" r="9"/>`+p.davanti+`<text data-k="cr2" font-size="26" fill="var(--bad)"></text>`},
 passo(s,t,dt){const g=s.g;let v=(40+s.v*5)/60;if(g==="colpo"){const q=s.f;v*=q>.02&&q<.14?.12:1.15}
  s.w=mix(s.w,v,Math.min(1,dt*(g==="colpo"?24:6)));const pr=s.f;s.f=(s.f+s.w*dt*.62)%1;const a=s.f*T2;if(g==="colpo"&&pr<.14&&s.f>=.14)s.j=1;s.j=(s.j||0)*Math.pow(.001,dt);
  const lato=(ang,w)=>{const P=giro(200,290,38,ang),X=455,Y=165,r=130,l=256,dx=X-P[0],dy=Y-P[1],d=Math.hypot(dx,dy),k=(l*l-r*r+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-k*k)),jx=P[0]+dx*k/d-h*dy/d,jy=P[1]+dy*k/d+h*dx/d,th=Math.atan2(jy-Y,jx-X)-Math.PI/2,c=Math.cos(th),q=Math.sin(th),hx=X+(-38*c+62*q),hy=Y+(-38*q-62*c);
   return{P,j:[jx,jy],m:[hx,hy],e:[X+(-4*c+58*q),Y+(-4*q-58*c)],f:[mix(P[0],jx,.5),mix(P[1],jy,.5)+w]}};
  const A=lato(a,g==="balla"?Math.sin(t*19)*6:0),B=lato(a+Math.PI,0),inc=g==="balla"?Math.sin(t*19)*13:0;
  const ped=(o,i)=>`M${o.P[0]} ${o.P[1]}L${o.j[0]} ${o.j[1]}M${o.f[0]-26} ${o.f[1]-9-i}L${o.f[0]+28} ${o.f[1]-9+i}`;
  s.d("pA",ped(A,inc));s.d("pB",ped(B,0));const mn=o=>`M${o.j[0]} ${o.j[1]}L455 165L${o.e[0]} ${o.e[1]}L${o.m[0]} ${o.m[1]}`;s.d("mA",mn(A));s.d("mB",mn(B));s.c("sn",A.j[0],A.j[1]);
  const J=s.j*9,hx=318+Math.cos(a)*3,hy=170+J+Math.sin(a*2)*3,sx=hx+12,sy=hy-84;
  s.d("gA",piega(hx,hy,A.f[0]-6,A.f[1]-17,62,62,1));s.d("gB",piega(hx,hy,B.f[0]-6,B.f[1]-17,62,62,1));
  s.d("tr",`M${hx} ${hy-4}L${sx} ${sy+8}`);s.c("te",sx+5,sy-28);s.d("bA",piega(sx,sy+8,A.m[0],A.m[1],52,52,-1));s.d("bB",piega(sx,sy+8,B.m[0],B.m[1],52,52,-1));
  s.d("ra",raggi(200,290,50,a,5));s.t("ct",g==="spento"?"":Math.round(40+s.v*5));
  const cr=g==="cigola"&&(s.f%.5<.2||RM.matches);s.t("cr2",cr?"cric!":"");s.a("cr2","x",486);s.a("cr2","y",270+(s.f%.5)*-60)}},
cavi:{nome:"Macchina a cavi",art:"una macchina a cavi",vel:"Peso",un:v=>v*5+5,uni:" kg",
 guasti:[
 {id:"cavo",n:"Il cavo è sfilacciato",k:["ca"],at:[394,50],c:"Cavo o terminali usurati.",f:"Sostituzione del cavo e controllo di terminali e pulegge.",al:"Ferma la macchina e metti un cartello: un cavo così non si usa ancora per qualche giorno."},
 {id:"scatti",n:"Il pacco pesi va a scatti",k:["as"],at:[470,220],c:"Aste di guida sporche o asciutte, piastre non allineate.",f:"Pulizia e lubrificazione delle aste, controllo dell’allineamento."},
 {id:"cigola",n:"La puleggia stride",k:["u1","u2"],at:[328,62],c:"Puleggia consumata o cuscinetto rovinato.",f:"Controllo di tutte le pulegge e sostituzione di quelle consumate."}],
 svg(){const p=persona();return p.dietro+`
 <path data-k="as" class="g" stroke-width="5" d="M446 60V352M494 60V352"/><path class="m" stroke-width="13" d="M420 366V36H520V366M420 36H314M250 366H550"/>
 <g data-k="pf"></g><g data-k="pm"></g>
 <path data-k="ca" class="m" stroke-width="4"/><circle data-k="u1" class="m" cx="328" cy="62" r="13" stroke-width="7"/><circle data-k="u2" class="m" cx="470" cy="62" r="13" stroke-width="7"/>
 <path class="m" stroke-width="16" d="M262 282H338"/><path class="m" stroke-width="11" d="M300 288V366M372 366V246"/><circle class="mf" cx="366" cy="240" r="13"/>`+p.davanti+`${L("ba","m",11)}<text data-k="cr2" font-size="26" fill="var(--bad)"></text>`},
 passo(s,t,dt){const g=s.g,n=s.v+1;let v=mix(.62,.34,s.v/10);if(g==="cavo")v=0;s.f=(s.f+v*dt)%1;
  let y=(1-Math.cos(s.f*T2))/2;if(g==="cavo")s.q=mix(s.q||0,.12,Math.min(1,dt*5));else{if(g==="scatti")y=Math.round(y*5)/5+Math.sin(t*40)*.01;s.q=mix(s.q||0,y,Math.min(1,dt*(g==="scatti"?26:16)))}
  if(RM.matches)s.q=g==="cavo"?.12:.5;const k=s.q,by=98+k*64,su=k*64;
  let F="",P="";for(let i=0;i<11;i++){const base=158+i*17.5,m=i<n,r=`<rect x="438" y="${base-(m?su:0)}" width="64" height="14" class="${m?"mf":"gf"}"/>`;m?P+=r:F+=r}
  s.h("pf",F);s.h("pm",P);const tw=g==="cavo"?Math.sin(t*14)*1.5:0;
  s.d("ca",g==="cavo"?`M328 ${by}V62M328 50H378L387 ${43+tw}M379 50L390 ${56+tw}M378 50L384 ${61+tw}M470 50H412L402 ${43-tw}M411 50L400 ${57-tw}M470 50V${158-su}`:`M328 ${by}V62M328 49H470V${158-su}`);
  s.d("ba",`M311 ${by}H345`);const hx=290,hy=262,sx=294+k*-6,sy=172+k*3;
  s.d("tr",`M${hx} ${hy-6}L${sx} ${sy+8}`);s.c("te",sx+3,sy-27);s.d("gA",piega(hx,hy,356,352,70,86,1));s.d("gB",piega(hx,hy,344,352,68,86,1));
  s.d("bA",piega(sx,sy+6,324,by,46,46,-1));s.d("bB",piega(sx,sy+6,332,by,46,46,-1));
  s.t("cr2",g==="cigola"&&(k>.25&&k<.75)?"iiih!":"");s.a("cr2","x",346);s.a("cr2","y",96)}}
};

/* scena: prepara l'SVG e i comandi rapidi per ridisegnarlo */
function scena(id,box){const sv=box;sv.innerHTML=TERRA+M[id].svg()+`<g data-k="fu"></g><g data-k="ch" visibility="hidden"><circle r="34" fill="#0e0f14"/><path fill="none" stroke="#02d2e3" stroke-width="8" stroke-linecap="round" d="M-13 13L6 -6M2 -16A12 12 0 1 0 16 -2"/></g>`;
 const k={};sv.querySelectorAll("[data-k]").forEach(e=>k[e.dataset.k]=e);
 const s={id,k,v:4,w:0,f:.12,o:0,g:null,d:(n,p)=>k[n].setAttribute("d",p),a:(n,a,v)=>k[n].setAttribute(a,v),c:(n,x,y)=>{k[n].setAttribute("cx",x);k[n].setAttribute("cy",y)},t:(n,x)=>{x=String(x);if(k[n].textContent!==x)k[n].textContent=x},h:(n,x)=>{k[n].innerHTML=x},
 fumo(on,x,y,t){let h="";if(on)for(let i=0;i<6;i++){const q=(t*.45+i/6)%1;h+=`<circle cx="${(x+Math.sin(q*5+i)*16*q+q*14).toFixed(1)}" cy="${(y-q*130).toFixed(1)}" r="${(7+q*22).toFixed(1)}" fill="#8d9aa3" opacity="${(.6*(1-q)).toFixed(2)}"/>`}s.h("fu",h)},
 segna(gu,cl){sv.querySelectorAll(".bad,.fx").forEach(e=>e.classList.remove("bad","fx"));gu&&gu.k.forEach(n=>k[n]&&k[n].classList.add(cl))}};
 return s}

/* ---------- 1. officina: rompi la macchina, noi la ripariamo ---------- */
function officina(b){
 const solo=b.dataset.m&&b.hasAttribute("data-solo"),uid="vo"+Math.random().toString(36).slice(2,6);let id=M[b.dataset.m]?b.dataset.m:"tapis",s,g=null,rip=0,cur=4;const fatti={};
 const titolo=b.dataset.t||"Rompi la macchina. La ripariamo noi.";
 const w=el(`<div class="vv-in"><div class="vv-hd"><h2 id="${uid}">${titolo}</h2><p>${b.dataset.p||"Scegli un difetto e guarda che cosa succede. Poi premi Ripara."}</p></div>
 <div class="vv-g"><div class="vv-st"><svg class="vv-sc" viewBox="40 18 560 372" role="img"></svg><label class="vv-sp"><span></span><input type="range" min="0" max="10" step="1" value="4"><output></output></label></div>
 <div class="vv-cn"><div class="vv-ch" data-r="m" role="group" aria-label="Macchina"></div><fieldset class="vv-ch" data-r="g"><legend>Che cosa fa?</legend></fieldset><div class="vv-rs" aria-live="polite"></div></div></div></div>`);
 b.setAttribute("aria-labelledby",uid);b.append(w);
 const svg=w.querySelector("svg"),rm=w.querySelector("[data-r=m]"),rg=w.querySelector("[data-r=g]"),rs=w.querySelector(".vv-rs"),sl=w.querySelector("input"),lb=w.querySelector(".vv-sp span"),ou=w.querySelector("output");
 if(solo)rm.hidden=true;else Object.keys(M).forEach(k=>{const q=el(`<button type="button">${M[k].nome}</button>`);q.onclick=()=>monta(k);q.dataset.id=k;rm.append(q)});
 const via=anima(svg,(t,dt)=>{M[id].passo(s,t,dt||(RM.matches?.3:0));if(rip){const p=clamp((performance.now()-rip)/1100,0,1),a=g.at;s.k.ch.setAttribute("transform",`translate(${a[0]} ${a[1]}) rotate(${Math.sin(p*Math.PI*4)*45})`);if(p>=1)finito()}});
 const vel=()=>{cur=s.v=+sl.value;ou.textContent=M[id].un(s.v)+M[id].uni;via()};sl.oninput=vel;
 const premuti=()=>{rm.querySelectorAll("button").forEach(q=>q.setAttribute("aria-pressed",q.dataset.id===id));rg.querySelectorAll("button").forEach(q=>q.setAttribute("aria-pressed",!!g&&q.dataset.id===g.id))};
 const chiedi=(gu)=>WA(gu?`Ciao GymCare, ho ${M[id].art} con questo problema: ${gu.n.toLowerCase()}. ${FOTO}${DOVE}`:`Ciao GymCare, ho ${M[id].art} da far controllare. ${FOTO}${DOVE}`);
 const riposo=()=>{rs.className="vv-rs";rs.innerHTML=`<h3>${M[id].nome}: tutto a posto</h3><p>Prova a rompere la macchina con uno dei pulsanti qui sopra, o cambia ${M[id].vel.toLowerCase()} sotto il disegno.</p>`};
 function monta(k){id=k;g=null;rip=0;s=scena(k,svg);s.v=cur;svg.setAttribute("aria-label","Disegno animato: una persona usa "+M[k].art);lb.textContent=M[k].vel;vel();rg.querySelectorAll("button").forEach(q=>q.remove());M[k].guasti.forEach(x=>{const q=el(`<button type="button">${x.n}</button>`);q.dataset.id=x.id;q.onclick=()=>rompi(x);rg.append(q)});riposo();premuti();via()}
 function rompi(x){if(rip){rip=0;s.k.ch.setAttribute("visibility","hidden")}g=x;s.g=x.id;s.segna(x,"bad");premuti();rs.className="vv-rs ko";
  rs.innerHTML=`<h3>${x.n}</h3><dl><div><dt>Di solito è</dt><dd>${x.c}</dd></div><div><dt>Che cosa facciamo</dt><dd>${x.f}</dd></div></dl>${x.al?`<p class="al">${x.al}</p>`:""}<div class="vv-ac"><button type="button" class="vv-go">Ripara</button><a class="vv-wa" href="${chiedi(x)}">Succede anche alla mia: scrivi su WhatsApp</a></div>`;
  rs.querySelector("button").onclick=()=>{if(rip)return;rs.querySelector("button").textContent="Riparazione in corso";if(RM.matches)return finito();s.k.ch.setAttribute("visibility","visible");rip=performance.now();via()};conta("officina_difetto",{macchina:id,difetto:x.id});via()}
 function finito(){const x=g;rip=0;s.k.ch.setAttribute("visibility","hidden");s.g=null;s.segna(x,"fx");(fatti[id]=fatti[id]||new Set()).add(x.id);const n=fatti[id].size,tot=M[id].guasti.length;g=null;premuti();
  const avevaFuoco=rs.contains(document.activeElement);rs.className="vv-rs";
  rs.innerHTML=`<h3>${n===tot?"Tutti i difetti riparati":"Riparata, si riparte"}</h3><p>${n===tot?"Qui bastano pochi tocchi. Quella vera lasciala a noi: aprire una macchina senza esperienza è pericoloso.":`Hai riparato ${n} ${n===1?"difetto":"difetti"} su ${tot}. Sulla macchina vera la causa certa si trova solo controllandola dal vivo.`}</p><div class="vv-ac"><a class="vv-go" href="${chiedi(x)}">Ho questo problema davvero</a></div>`;
  if(avevaFuoco)rs.querySelector("a").focus({preventScroll:true});conta("officina_ripara",{macchina:id,difetto:x.id});via()}
 monta(id)}

/* ---------- 2. montaggio e trasloco: trascina e guarda i pezzi ---------- */
function montaggio(b){const tr=b.dataset.modo==="trasloco";
 const tappe=tr?["Smontiamo le macchine","Mettiamo in sicurezza pacchi pesi e cavi","Il tuo trasportatore le porta nella nuova sala","Rimontiamo e mettiamo in piano","Collaudo: si riapre"]:["Apriamo le scatole e controlliamo i pezzi","Telaio, piano e nastro","Montanti e console","Collegamento elettrico","Collaudo: ci si può salire"];
 const w=el(`<div class="vv-in"><div class="vv-hd"><h2>${b.dataset.t}</h2><p>${b.dataset.p}</p></div><div class="vv-g"><div class="vv-st"><svg class="vv-sc" viewBox="40 18 560 372" role="img" aria-label="${tr?"Un tapis roulant smontato, spostato e rimontato":"Un tapis roulant che si monta pezzo per pezzo"}"></svg><label class="vv-sp"><span>${tr?"Trasloca":"Monta"}</span><input type="range" min="0" max="100" value="0"><output></output></label></div><div class="vv-cn"><ol class="vv-tp">${tappe.map(x=>`<li>${x}</li>`).join("")}</ol><div class="vv-ac"><a class="vv-go" href="${WA(tr?"Ciao GymCare, devo spostare le attrezzature della mia palestra. Vi mando l’elenco delle macchine.":"Ciao GymCare, ho delle attrezzature da montare. Vi mando marca, modello e foto dello spazio.")}">${tr?"Manda l’elenco delle macchine":"Manda marca e modello"}</a></div></div></div></div>`);
 b.append(w);const svg=w.querySelector("svg"),sl=w.querySelector("input"),ou=w.querySelector("output"),li=[...w.querySelectorAll("li")],s=scena("tapis",svg);s.v=3;
 const uomo=["gA","gB","bA","bB","tr","te"],pz=n=>svg.querySelector(`[data-p=${n}]`);
 /* spostamento x, y, rotazione, poi inizio e fine della tappa in cui il pezzo va al suo posto */
 const OFF={piano:[0,-6,0,0,.08],nastro:[-34,-92,-7,.1,.38],montante:[-150,-70,-62,.42,.66],console:[-190,-34,-24,.5,.72],motore:[34,-150,14,.74,.96]};
 let k=0,sm=0;const via=anima(svg,(t,dt)=>{sm=RM.matches?k:mix(sm,k,Math.min(1,dt*9));const e=tr?1-Math.min(1,Math.abs(sm-.5)/.36):1-Math.min(1,sm/.84),pieno=e<=.005;
  M.tapis.passo(s,t,dt||.3);
  for(const n in OFF){const o=OFF[n],q=1-clamp((1-e-o[3])/(o[4]-o[3]),0,1),u=q*q*(3-2*q);pz(n).setAttribute("transform",`translate(${(o[0]*u).toFixed(1)} ${(o[1]*u+Math.sin(t*1.6+o[0])*3*u).toFixed(1)}) rotate(${(o[2]*u).toFixed(1)} 520 240)`)}
  uomo.forEach(n=>s.k[n].style.opacity=pieno?(n==="gB"||n==="bB"?"":1):0);s.v=pieno?3:0;if(!pieno){s.a("nt","stroke-dashoffset",0);s.t("ct","")}
 });
 const upd=()=>{k=sl.value/100;const n=tr?[.02,.22,.42,.6,.9]:[0,.31,.6,.8,.9];li.forEach((x,i)=>x.classList.toggle("on",k>=n[i]));ou.textContent=k>=.9?"Pronta":Math.round(k*100)+"%";via()};
 sl.oninput=upd;sl.addEventListener("change",()=>conta("montaggio_gioco",{modo:tr?"trasloco":"montaggio"}),{once:true});upd()}

/* ---------- 3. disegna la tua sala ---------- */
const P={tapis:["Tapis roulant","tapis roulant","tapis roulant",'<path d="M9 3h14v26H9zM13 9v16M19 9v16M7 6h18"/>'],bike:["Bike","bike","bike",'<path d="M16 5v22M10 8h12M11 17h10M13 27h6"/><circle cx="16" cy="13" r="3"/>'],ell:["Ellittica","ellittica","ellittiche",'<path d="M11 5v22M21 5v22M11 9h10M9 24h14"/>'],cavi:["Macchina a cavi","macchina a cavi","macchine a cavi",'<path d="M5 7h22M5 4v8M27 4v8M16 7v9M11 18h10v8H11z"/>'],rack:["Rack","rack","rack",'<path d="M7 7v18M25 7v18M7 25h18M2 13h28M4 10v6M28 10v6"/>'],panca:["Panca","panca","panche",'<path d="M12 4h8v24h-8zM7 9h18"/>']};
const ico=k=>`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true">${P[k][3]}</svg>`;
function sala(b){const COL=matchMedia("(max-width:600px)").matches?6:8,RIG=5;let at="tapis";const c=Array(COL*RIG).fill(null);
 const w=el(`<div class="vv-in"><div class="vv-hd"><h2>${b.dataset.t}</h2><p>${b.dataset.p}</p></div><div class="vv-g"><div class="vv-sala"><div class="vv-gr" role="group" aria-label="Pianta della sala"></div><div class="vv-door">Ingresso</div></div><div class="vv-cn"><fieldset class="vv-ch vv-pal"><legend>Che cosa metti?</legend></fieldset><div class="vv-rs"></div></div></div></div>`);
 b.append(w);const gr=w.querySelector(".vv-gr"),pa=w.querySelector(".vv-pal"),rs=w.querySelector(".vv-rs");
 Object.keys(P).forEach(k=>{const q=el(`<button type="button" aria-pressed="${k===at}">${ico(k)}${P[k][0]}</button>`);q.onclick=()=>{at=k;pa.querySelectorAll("button").forEach(x=>x.setAttribute("aria-pressed",x===q))};pa.append(q)});
 const bt=c.map((_,i)=>{const q=el("<button type=\"button\"></button>");q.onclick=()=>{c[i]=c[i]===at?null:at;q.innerHTML=c[i]?ico(c[i]):"";q.classList.remove("pn");void q.offsetWidth;c[i]&&q.classList.add("pn");upd()};gr.append(q);return q});
 gr.style.gridTemplateColumns=`repeat(${COL},minmax(0,1fr))`;
 let usata=false;
 function upd(){const n={};let stretti=0;c.forEach((x,i)=>{if(x)n[x]=(n[x]||0)+1;const g=c[i-COL]==="tapis"&&!!x;if(g)stretti++;bt[i].classList.toggle("wr",g);bt[i].setAttribute("aria-label",`Fila ${(i/COL|0)+1}, posto ${i%COL+1}: ${x?P[x][0]:"libero"}`)});
  const tot=c.filter(Boolean).length,el2=Object.keys(n).map(k=>`${n[k]} ${P[k][n[k]>1?2:1]}`);
  if(tot&&!usata){usata=true;conta("sala_gioco",{})}
  rs.className="vv-rs"+(stretti?" ko":"");
  rs.innerHTML=!tot?`<h3>La sala è vuota</h3><p>Tocca un quadrato per mettere un attrezzo. Toccalo di nuovo per toglierlo.</p>`:`<h3>${tot} ${tot>1?"attrezzi":"attrezzo"} in sala</h3><p>${el2.join(", ")}.</p>${stretti?`<p class="al">Dietro a un tapis roulant c’è qualcosa. Lascia lo spazio libero: chi scivola deve poter uscire senza sbattere.</p>`:""}<div class="vv-ac"><a class="vv-go" href="${WA(`Ciao GymCare, vorrei allestire una sala con: ${el2.join(", ")}. Vi mando misure e foto dello spazio.`)}">Manda la lista su WhatsApp</a><button type="button">Svuota la sala</button></div><p class="vv-nt">È uno schizzo per partire, non in scala: le misure vere le prendiamo noi.</p>`;
  const v=rs.querySelector("button");if(v)v.onclick=()=>{c.fill(null);bt.forEach(x=>x.innerHTML="");upd();bt[0].focus({preventScroll:true})}}
 /* si parte con una sala già iniziata, così si capisce il gioco */
 [[1,"tapis"],[2,"tapis"],[COL-2,"rack"],[COL*3+1,"bike"],[COL*3+2,"bike"]].forEach(([i,k])=>{c[i]=k;bt[i].innerHTML=ico(k)});upd();usata=false}

/* ---------- 4. cerca: provincia e marca ---------- */
const norma=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const SEMPRE=["pistoia","prato","firenze","lucca","modena"];
function cercaZona(b){const voci=[...document.querySelectorAll(".lp-rg .lp-pl li")].map(li=>({li,n:li.textContent.trim(),h:li.querySelector("a").getAttribute("href")})),righe=[...document.querySelectorAll(".lp-rg .lp-row")];
 const w=el(`<div class="vv-in"><div class="vv-cq" style="margin:0"><label for="vvz">Dove si trova la tua macchina?</label><input id="vvz" type="search" autocomplete="off" placeholder="Scrivi la provincia"><div class="o" aria-live="polite"></div></div></div>`);b.append(w);
 const i=w.querySelector("input"),o=w.querySelector(".o"),carta=[...document.querySelectorAll(".lp-it a")];
 i.oninput=()=>{const q=norma(i.value),ok=q?voci.filter(v=>norma(v.n).split(" ").some((x,j,a)=>a.slice(j).join(" ").startsWith(q))):[];
  voci.forEach(v=>{v.li.classList.toggle("no",!!q&&ok.length>0&&!ok.includes(v));v.li.classList.toggle("si",ok.length===1&&ok[0]===v)});
  righe.forEach(r=>r.classList.toggle("no",!!q&&ok.length>0&&!ok.some(v=>r.contains(v.li))));
  carta.forEach(a=>a.classList.toggle("hit",ok.length>0&&ok.length<4&&ok.some(v=>v.h===a.getAttribute("href"))));
  if(!q)o.innerHTML="";else if(ok.length===1){const s=SEMPRE.includes(norma(ok[0].n));o.innerHTML=`<b>${esc(ok[0].n)}</b>${s?"Ci siamo ogni settimana.":"Ci veniamo con uscite programmate da Pistoia."} <a href="${ok[0].h}">Vai alla pagina</a>`}
  else if(ok.length)o.textContent=`${ok.length} province: continua a scrivere o scegli qui sotto.`;
  else if(q.length>2)o.innerHTML=`Non trovo questa provincia. Se è un comune, scrivi la sua provincia; se è più a sud, <a href="${WA("Ciao GymCare, lavorate in questa zona: "+i.value.slice(0,60)+"?")}">chiedici su WhatsApp</a>.`;else o.textContent=""}}
function cercaMarca(sez){const li=[...sez.querySelectorAll(".mk-c li")],g=sez.querySelector(".mk-g");if(!g||!li.length)return;
 const w=el(`<div class="vv vv-cq"><label for="vvm">Che marca è la tua macchina?</label><input id="vvm" type="search" autocomplete="off" placeholder="Per esempio Technogym"><div class="o" aria-live="polite"></div></div>`);g.before(w);
 const i=w.querySelector("input"),o=w.querySelector(".o");i.oninput=()=>{const q=norma(i.value),ok=q?li.filter(x=>norma(x.textContent).includes(q)):[];li.forEach(x=>{x.classList.toggle("no",!!q&&!ok.includes(x));x.classList.toggle("si",ok.includes(x))});
  if(!q)o.innerHTML="";else if(ok.length===1)o.innerHTML=`<b>${esc(ok[0].textContent.trim())}: ci lavoriamo</b><a href="${WA(`Ciao GymCare, ho una macchina ${ok[0].textContent.trim()} da sistemare. ${FOTO}`)}">Manda la foto della targhetta su WhatsApp</a>`;
  else if(ok.length)o.textContent=`${ok.length} marche corrispondono.`;else o.innerHTML=`Non è in elenco, ma non vuol dire no. <a href="${WA(`Ciao GymCare, lavorate su macchine ${i.value.slice(0,60)}? ${FOTO}`)}">Mandaci la foto della targhetta</a>.`}}

/* ---------- 5. il furgone parte da Pistoia (mappa delle province) ---------- */
function furgone(){const v=document.querySelector(".lp-map path.v");if(!v)return;const sv=v.ownerSVGElement,NS="http://www.w3.org/2000/svg",len=v.getTotalLength(),vb=sv.viewBox.baseVal,k=vb.width/400;if(len<6*k)return;
 const a=v.getPointAtLength(0),z=v.getPointAtLength(len),sin=z.x<a.x,g=document.createElementNS(NS,"g");g.setAttribute("class","vv-van");
 /* disegnato verso destra, si specchia se la strada va a sinistra */
 g.innerHTML='<path d="M-20-13H6V-9H13L20 0V9H-20Z" fill="var(--fg)" stroke="var(--bg)" stroke-width="2.5"/><path d="M8-6H12L16 0H8Z" fill="var(--bg)"/><path d="M-15-5H1" stroke="#02d2e3" stroke-width="5"/><circle cx="-11" cy="9" r="5" fill="var(--fg)" stroke="var(--bg)" stroke-width="2"/><circle cx="11" cy="9" r="5" fill="var(--fg)" stroke="var(--bg)" stroke-width="2"/>';
 sv.append(g);let t0=0,raf=0;const metti=q=>{const p=v.getPointAtLength(len*q);g.setAttribute("transform",`translate(${p.x} ${p.y}) scale(${(sin?-1:1)*k} ${k}) translate(0 ${-Math.abs(Math.sin(q*len/k*.09))*2.5})`)};
 const passo=n=>{t0=t0||n;const q=clamp((n-t0)/clamp(len/k*9,1100,2600),0,1),e=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2;metti(e);if(q<1)raf=requestAnimationFrame(passo);else raf=0};
 const parti=()=>{if(RM.matches)return metti(1);if(!raf){t0=0;raf=requestAnimationFrame(passo)}};metti(RM.matches?1:0);
 const io=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){io.disconnect();setTimeout(parti,500)}},{threshold:.5});io.observe(sv);sv.addEventListener("click",parti)}

/* ---------- 6. moduli: quanto manca all'invio ---------- */
function modulo(f){const nomi=()=>[...new Set([...f.querySelectorAll("[required]")].map(x=>x.name))],uno=f.querySelector("[data-one]");
 const w=el(`<div class="vv vv-pr"><div class="t"><div class="r"><svg viewBox="0 0 38 44" fill="none" stroke="var(--fg)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="23" cy="7" r="5" fill="var(--fg)" stroke="none"/><path d="M20 15L16 27L24 32L21 41M16 27L11 34L3 34M20 16L28 21L33 17M20 16L11 18L8 24"/></svg></div></div><p role="status"></p></div>`);
 f.prepend(w);const p=w.querySelector("p");let prima="";
 const upd=()=>{const n=nomi(),fatto=n.filter(x=>[...f.querySelectorAll(`[name="${CSS.escape(x)}"]`)].some(e=>/radio|checkbox/.test(e.type)?e.checked:e.value.trim()&&(e.validity.valid||e.validity.customError))).length+(uno&&uno.querySelector("input:checked")?1:0),tot=n.length+(uno?1:0),m=tot-fatto;
  w.style.setProperty("--k",tot?fatto/tot:0);const t=m?`${m===1?"Manca 1 risposta obbligatoria":`Mancano ${m} risposte obbligatorie`}`:"Tutto pronto: puoi inviare";if(t!==prima)p.textContent=prima=t};
 f.addEventListener("input",upd);f.addEventListener("change",upd);f.addEventListener("reset",()=>setTimeout(upd));upd();setTimeout(upd,300)}

const MOD={officina,montaggio,sala,zona:cercaZona};
const go=()=>{document.querySelectorAll("[data-vivo]").forEach(b=>{try{MOD[b.dataset.vivo](b)}catch(e){console.error("vivo",e);b.hidden=true}});
 for(const f of[furgone,()=>{const m=document.querySelector("#marche");m&&cercaMarca(m)},()=>{const f=document.querySelector(".card>form");f&&modulo(f)}])try{f()}catch(e){console.error("vivo",e)}};
document.readyState==="loading"?document.addEventListener("DOMContentLoaded",go):go();
})();
