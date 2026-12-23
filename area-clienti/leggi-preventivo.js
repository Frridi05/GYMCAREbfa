/* GymCare – legge un preventivo da foto o PDF e ne ricava i dati.
   Tutto avviene nel browser: il file non viene mandato a nessun servizio esterno.
   Due formati riconosciuti: i preventivi PDF preparati a parte e quelli scaricati dal gestionale. */
window.LeggiPreventivo = (() => {
const CDN = 'https://cdn.jsdelivr.net/npm/';
const LIB = { ocr:CDN+'tesseract.js@5.1.1/dist/tesseract.min.js', ocrWorker:CDN+'tesseract.js@5.1.1/dist/worker.min.js', ocrCore:CDN+'tesseract.js-core@5.1.1', ocrLang:CDN+'@tesseract.js-data/ita@1.0.0/4.0.0_best_int',
  pdf:CDN+'pdfjs-dist@3.11.174/build/pdf.min.js', pdfWorker:CDN+'pdfjs-dist@3.11.174/build/pdf.worker.min.js' };
const libs = {};
const lib = src => libs[src] ||= new Promise((ok,ko) => { const e=document.createElement('script'); e.src=src; e.onload=ok; e.onerror=()=>{ delete libs[src]; ko(new Error('Lettore non raggiungibile: controlla la connessione')); }; document.head.appendChild(e); });

/* ---------- dal file alle parole con la loro posizione: {t,x0,y0,x1,y1} ---------- */
const canvas = (w,h) => { const c=document.createElement('canvas'); c.width=Math.round(w); c.height=Math.round(h); return c; };
/* foto storta: cerca il foglio (la macchia chiara più grande), ne prende i quattro angoli e lo raddrizza. null se il foglio riempie già l'immagine */
const straighten = c => { const k=360/Math.max(c.width,c.height), s=canvas(c.width*k,c.height*k), w=s.width, h=s.height, x=s.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(c,0,0,w,h); const d=x.getImageData(0,0,w,h).data, g=new Uint8Array(w*h), H=new Array(256).fill(0);
  for (let i=0;i<g.length;i++) { g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11; H[g[i]]++; }
  let sum=0, sb=0, wb=0, best=0, th=128; H.forEach((n,i)=>sum+=n*i); for (let i=0;i<256;i++) { wb+=H[i]; if (!wb||wb===g.length) continue; sb+=i*H[i]; const v=wb*(g.length-wb)*((sb/wb)-(sum-sb)/(g.length-wb))**2; if (v>best) { best=v; th=i; } }
  const seen=new Uint8Array(w*h); let big=[];
  for (let i=0;i<g.length;i++) { if (seen[i]||g[i]<=th) continue; const st=[i], a=[]; seen[i]=1; while (st.length) { const p=st.pop(), px=p%w; a.push(p); for (const n of [px>0?p-1:-1,px<w-1?p+1:-1,p-w,p+w]) if (n>=0&&n<g.length&&!seen[n]&&g[n]>th) { seen[n]=1; st.push(n); } } if (a.length>big.length) big=a; }
  if (big.length<w*h*.25) return null;
  const ex=f=>{ let b=null,m=-Infinity; for (const p of big) { const v=f(p%w,p/w|0); if (v>m) { m=v; b=[p%w,p/w|0]; } } return b; };
  const q=[ex((a,b)=>-a-b),ex((a,b)=>a-b),ex((a,b)=>a+b),ex((a,b)=>b-a)], area=Math.abs(q.reduce((t,p,i)=>{ const n=q[(i+1)%4]; return t+p[0]*n[1]-n[0]*p[1]; },0))/2;
  if (area<w*h*.25||area>w*h*.97) return null;
  const Q=q.map(p=>[p[0]/k,p[1]/k]), len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), W=Math.max(len(Q[0],Q[1]),len(Q[3],Q[2])), HH=Math.max(len(Q[0],Q[3]),len(Q[1],Q[2])), z=2400/Math.max(W,HH), o=canvas(W*z,HH*z), ow=o.width, oh=o.height;
  /* omografia dal rettangolo di arrivo ai quattro angoli */
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=Q, dx1=x1-x2, dx2=x3-x2, sx=x0-x1+x2-x3, dy1=y1-y2, dy2=y3-y2, sy=y0-y1+y2-y3, dn=dx1*dy2-dx2*dy1, G=(sx*dy2-dx2*sy)/dn, J=(dx1*sy-sx*dy1)/dn;
  const A=x1-x0+G*x1, B=x3-x0+J*x3, D=y1-y0+G*y1, E=y3-y0+J*y3, S=c.getContext('2d').getImageData(0,0,c.width,c.height).data, cw=c.width, ch=c.height, oi=new ImageData(ow,oh), O=oi.data;
  for (let y=0;y<oh;y++) { const v=y/oh; for (let i=0;i<ow;i++) { const u=i/ow, t=G*u+J*v+1, fx=Math.min(cw-1.01,Math.max(0,(A*u+B*v+x0)/t)), fy=Math.min(ch-1.01,Math.max(0,(D*u+E*v+y0)/t)), X=fx|0, Y=fy|0, a=fx-X, b=fy-Y, p=(Y*cw+X)*4, r=(y*ow+i)*4;
    for (let j=0;j<3;j++) O[r+j]=(S[p+j]*(1-a)+S[p+4+j]*a)*(1-b)+(S[p+cw*4+j]*(1-a)+S[p+cw*4+4+j]*a)*b; O[r+3]=255; } }
  o.getContext('2d').putImageData(oi,0,0); return o; };
/* toglie ombre e luce irregolare: ogni punto viene confrontato con lo sfondo che ha intorno */
const flatten = c => { const w=c.width, h=c.height, x=c.getContext('2d'), im=x.getImageData(0,0,w,h), d=im.data;
  const k=16, sw=Math.ceil(w/k), sh=Math.ceil(h/k), bg=new Float32Array(sw*sh);
  for (let y=0;y<h;y++) for (let i=0;i<w;i++) { const p=(y*w+i)*4, g=Math.max(d[p],d[p+1],d[p+2]); d[p]=g; /* il canale più chiaro: l'azzurro del marchio diventa sfondo bianco */ const b=(y/k|0)*sw+(i/k|0); if (g>bg[b]) bg[b]=g; }
  /* il massimo su un'area più larga di una riga di testo: così le bande nere restano nere */
  const R=4, mx=new Float32Array(sw*sh);
  for (let y=0;y<sh;y++) for (let i=0;i<sw;i++) { let m=0; for (let a=Math.max(0,y-R);a<=Math.min(sh-1,y+R);a++) for (let b=Math.max(0,i-R);b<=Math.min(sw-1,i+R);b++) { const v=bg[a*sw+b]; if (v>m) m=v; } mx[y*sw+i]=m; }
  for (let y=0;y<h;y++) for (let i=0;i<w;i++) { const p=(y*w+i)*4, r=d[p]/Math.max(60,mx[(y/k|0)*sw+(i/k|0)]), v=Math.max(0,Math.min(255,(r-.3)/.6*255)); d[p]=d[p+1]=d[p+2]=v; }
  x.putImageData(im,0,0); return c; };
const ocr = async (c, say) => { await lib(LIB.ocr);
  const w = await window.Tesseract.createWorker('ita', 1, { workerPath:LIB.ocrWorker, corePath:LIB.ocrCore, langPath:LIB.ocrLang, logger:m=>{ if (m.status==='recognizing text') say(`Leggo il preventivo… ${Math.round(m.progress*100)}%`); } });
  try { await w.setParameters({ tessedit_pageseg_mode:'6', preserve_interword_spaces:'1' });
    const { data } = await w.recognize(c, { rotateAuto:true });
    const ws=(data.words||[]).filter(o=>o.text.trim() && o.confidence>20).map(o=>({ t:o.text.trim(), x0:o.bbox.x0, y0:o.bbox.y0, x1:o.bbox.x1, y1:o.bbox.y1 }));
    ws.incerta=data.confidence<LIMITE; return ws;
  } finally { w.terminate(); } };
const fromImage = async (file, say) => { let b; try { b=await createImageBitmap(file); } catch(_) { throw new Error('questa immagine non si apre: usa una foto JPG o PNG, oppure il PDF'); }
  const k=Math.min(3, 2400/Math.max(b.width,b.height)), c=canvas(b.width*k,b.height*k), x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.imageSmoothingQuality='high'; x.drawImage(b,0,0,c.width,c.height);
  /* prima il foglio raddrizzato; se resta qualche dubbio si legge anche la foto com'è e si tiene la lettura migliore */
  const dritta=straighten(c), prima=dritta&&parse(await ocr(flatten(dritta),say)); if (prima&&!prima.avvisi.length) return prima;
  const intera=parse(await ocr(flatten(c),say)); return prima&&prima.avvisi.length<=intera.avvisi.length?prima:intera; };
const fromPdf = async (file, say) => { await lib(LIB.pdf); const L=window.pdfjsLib;
  /* il worker sta su un altro dominio: passa da un blob */
  L.GlobalWorkerOptions.workerSrc ||= URL.createObjectURL(new Blob([`importScripts('${LIB.pdfWorker}')`],{type:'text/javascript'}));
  const pdf=await L.getDocument({data:await file.arrayBuffer(), isEvalSupported:false}).promise, all=[]; let off=0;
  for (let n=1;n<=Math.min(pdf.numPages,3);n++) { const pg=await pdf.getPage(n), vp=pg.getViewport({scale:3}), tc=await pg.getTextContent(); let ws=[];
    for (const it of tc.items) { if (!it.str.trim()) continue; const [a,b]=vp.convertToViewportPoint(it.transform[4],it.transform[5]), h=Math.abs(it.transform[3])*3, wd=it.width*3, per=wd/it.str.length;
      for (const m of it.str.matchAll(/\S+/g)) ws.push({ t:m[0], x0:a+per*m.index, x1:a+per*(m.index+m[0].length), y0:b-h*.8, y1:b }); }
    if (ws.length<20) { const c=canvas(vp.width,vp.height); await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise; ws=await ocr(c, say); }
    all.push(...ws.map(o=>({...o,y0:o.y0+off,y1:o.y1+off}))); off+=vp.height; }
  return all; };

/* ---------- dalle parole ai dati ---------- */
const euro = s => { const m=String(s).replace(/\s/g,'').match(/(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/); return m ? Number(m[1].replace(/\./g,'')+'.'+(m[2]||'0')) : null; };
const iso = s => { const m=String(s).match(/(\d{2})[\/.](\d{2})[\/.](\d{4})/); return m && +m[2]>=1 && +m[2]<=12 && +m[1]>=1 && +m[1]<=31 ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
const r2 = n => Math.round(n*100)/100;
const txt = ws => ws.map(o=>o.t).join(' ').replace(/[\u2010-\u2015\u2212]/g,'–').replace(/(^|\s)ll(?=\s)/g,'$1Il').replace(/\s+([,.;:)])/g,'$1').replace(/\s+/g,' ').trim();
const lines = words => { const ls=[]; for (const o of [...words].sort((a,b)=>(a.y0+a.y1)-(b.y0+b.y1))) { const cy=(o.y0+o.y1)/2, h=o.y1-o.y0;
    const l=ls.slice(-6).reverse().find(l=>{ const n=l.w.reduce((p,q)=>Math.abs(q.x0-o.x0)<Math.abs(p.x0-o.x0)?q:p); return Math.abs((n.y0+n.y1)/2-cy) < Math.max(4,Math.min(h,n.y1-n.y0)*.55); });
    l ? l.w.push(o) : ls.push({w:[o]}); }
  return ls.map(l=>{ const w=l.w.sort((a,b)=>a.x0-b.x0); return { w, t:txt(w), y0:Math.min(...w.map(o=>o.y0)), y1:Math.max(...w.map(o=>o.y1)), x0:w[0].x0, x1:w[w.length-1].x1 }; }).sort((a,b)=>a.y0+a.y1-b.y0-b.y1); };
const cut = (ls,x0,x1) => ls.map(l=>{ const w=l.w.filter(o=>(o.x0+o.x1)/2>=x0&&(o.x0+o.x1)/2<x1); return w.length?{...l,w,t:txt(w),x0:w[0].x0,x1:w[w.length-1].x1}:null; }).filter(Boolean);

const readClient = ls => { const c={nome:'',referente:'',email:'',telefono:'',indirizzo:'',cap_citta:'',piva:'',cf:''}, free=[];
  for (const l of ls) { let t=l.t, m;
    if ((m=t.match(/P\.?\s?IVA\s*:?\s*(?:IT)?\s*(\d{11})/i))) { c.piva=m[1]; continue; }
    if ((m=t.match(/C\.?\s?F\.?\s*:?\s*([A-Z0-9]{10,18})\b/i))) { c.cf=findCf(m[1].toUpperCase()); continue; }
    if ((m=t.replace(/\s/g,'').match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/))) { c.email=m[0].toLowerCase(); continue; }
    if ((m=t.match(/(?:Tel|Cell)[^\d+]*([+\d][\d\s]{6,})/i)) || (m=t.match(/^(\+?\d[\d\s]{7,})$/))) { c.telefono=m[1].trim(); continue; }
    if ((m=t.match(/^(.*?)\s*[–—,-]?\s*(\d{5}\s+\D.*)$/))) { if (m[1]) c.indirizzo=m[1].replace(/[\s–,-]+$/,''); c.cap_citta=m[2].trim(); continue; }
    if (!c.indirizzo && /^(via|viale|v\.le|piazza|p\.zza|piazzale|corso|c\.so|largo|vicolo|strada|localit|loc\.|contrada)\b/i.test(t)) { c.indirizzo=t; continue; }
    free.push(t); }
  c.nome=free[0]||''; if (free[1]) c.referente=free[1];
  if (c.nome && c.nome===c.nome.toUpperCase() && !/\b(S\.?R\.?L|S\.?P\.?A|SNC|SAS|ASD|SSD)\b/.test(c.nome)) c.nome=c.nome.toLowerCase().replace(/(^|[\s'’])(\p{L})/gu,(_,a,b)=>a+b.toUpperCase());
  return c; };
/* nel codice fiscale si sa dove stanno lettere e numeri: corregge gli scambi tipici (O/0, I/1, S/5…) */
const fixCf = s => { if (s.length!==16) return s; const N={O:'0',Q:'0',D:'0',I:'1',L:'1',Z:'2',S:'5',B:'8',G:'6'}, A={0:'O',1:'I',2:'Z',5:'S',8:'B',6:'G'};
  return [...s].map((ch,i)=>'LLLLLLNNLNNLNNNL'[i]==='N'?(N[ch]||ch):(A[ch]||ch)).join(''); };
/* un carattere letto due volte (es. "0Q" al posto di "Q"): si toglie solo se così il codice di controllo torna */
const findCf = s => { const a=fixCf(s); if (cfOk(a)||s.length!==17) return a; const ok=new Set([...s].map((_,i)=>fixCf(s.slice(0,i)+s.slice(i+1))).filter(cfOk)); return ok.size===1?[...ok][0]:a; };
const cfOk = s => { if (!/^[A-Z]{6}\d{2}[A-Z]\d{2}[A-Z]\d{3}[A-Z]$/.test(s)) return false; const D=[1,0,5,7,9,13,15,17,19,21,2,4,18,20,11,3,6,8,12,14,16,10,22,25,24,23], v=ch=>/\d/.test(ch)?+ch:ch.charCodeAt(0)-65;
  let t=0; for (let i=0;i<15;i++) t+=i%2?v(s[i]):D[v(s[i])]; return String.fromCharCode(65+t%26)===s[15]; };
const pivaOk = s => { if (!/^\d{11}$/.test(s)) return false; let t=0; for (let i=0;i<10;i++) { let n=+s[i]; if (i%2) { n*=2; if (n>9) n-=9; } t+=n; } return (10-t%10)%10===+s[10]; };

const readRows = (ls, head) => { const right=re=>{ const o=head.w.find(o=>re.test(o.t)); return o||null; };
  const hv=right(/^VOCE/i), hq=right(/^QUANT/i), hp=right(/^PREZZO/i), rows=[]; let pend=[];
  const W=head.x1-head.x0, lh=head.y1-head.y0;
  for (const l of ls) {
    /* gli importi stanno a destra; quello che resta a sinistra è la descrizione */
    const w=[...l.w]; let tail=[]; const last=w[w.length-1];
    if (!(last.x1>head.x1-W*.06 && last.x0>(hp?hp.x0:head.x0+W*.6))) { const t=l.t.replace(/^[—–-]\s*/,''); if (t) pend.push({t,y0:l.y0,y1:l.y1}); continue; }
    const qx = hq ? hq.x0-W*.09 : head.x0+W*.5; let i=w.length;
    while (i>0 && w[i-1].x0>=qx) i--;
    /* "fino a 2,5 h" comincia prima della colonna: si taglia sullo spazio più largo */
    let g=0, gi=i; for (let k=Math.max(1,i-3);k<=Math.min(i+1,w.length-1);k++) { const s=w[k].x0-w[k-1].x1; if (s>g) { g=s; gi=k; } } i=gi;
    /* ma se una parte della riga ha proprio la forma "quantità, prezzo, importo", vale quella */
    for (let k=w.length-2;k>=0;k--) if (/^(?:fino a\s+)?\d+(?:[.,]\d+)?\s*(?:h|km|pz|gg|ore|pezzi|giorni)?\s+\d[\d.]*,\d{2}\s*€?\s*(?:\/\s*\w+)?\s+\d[\d.]*,\d{2}\s*€?$/i.test(txt(w.slice(k)))) { i=k; if (/^fino a/i.test(txt(w.slice(Math.max(0,k-2))))) i=k-2; break; }
    tail=txt(w.slice(i)).replace(/(\d)\s+([,.]\d)/g,'$1$2').replace(/(^|\s)[A-Za-z]\d*,\d{2}/g,'$1?'); /* S0,00: la prima cifra non è leggibile, meglio non indovinare */
    const row={ d:txt(w.slice(0,i)), tail, y0:l.y0, y1:l.y1, after:[], before:pend.splice(0) }, pr=rows[rows.length-1];
    /* le righe tra due importi si dividono dove lo spazio è più largo */
    if (pr&&row.before.length) { const seq=[pr,...row.before,row]; let k=1, mg=-Infinity; for (let j=1;j<seq.length;j++) { const s=seq[j].y0-seq[j-1].y1; if (s>mg) { mg=s; k=j; } } pr.after=row.before.splice(0,k-1); }
    rows.push(row); }
  if (rows.length) { let pr=rows[rows.length-1]; for (const o of pend) { if (o.y0-pr.y1>(pr.y1-pr.y0)*1.5) break; rows[rows.length-1].after.push(o); pr=o; } }
  return rows.map(r=>{ const tail=r.tail, money=[...tail.matchAll(/(\d[\d.]*,\d{2})\s*(?:€|E\b|£)?\s*(\/\s*\w+)?/g)], imp=money.length?euro(money[money.length-1][1]):null, unit=money.length>1?money[money.length-2]:null;
    const p=unit?euro(unit[1]):null, qs=(unit?tail.slice(0,unit.index):tail).match(/(\d+(?:[.,]\d+)?)\s*([a-zà]*)/i), u0=((unit?.[2]||'').replace(/[\/\s]/g,'')||qs?.[2]||'').toLowerCase();
    const u=/^h|^or/.test(u0)?'h':/^k/.test(u0)?'km':/^g/.test(u0)?'gg':/^p/.test(u0)?'pz':/^(manodopera|ore)\b/i.test(r.d)?'h':/^trasferta\b/i.test(r.d)&&p<3?'km':'';
    let q=qs?Number(qs[1].replace(',','.')):null, warn=false; if (r.before.length||!r.d) { r.d=[...r.before.map(o=>o.t),r.d,...r.after.map(o=>o.t)].filter(Boolean).join(' '); r.after=[]; } const dett=r.after.map(o=>o.t).join(' ');
    if (imp===null) return /esclus|inclus|^[\s–—-]*$/i.test(tail) ? { d:r.d, dett, escluso:true } : { d:r.d, dett, q:q??1, u, p:0, manca:true };
    if (p && q===null) q=r2(imp/p);
    if (p && Math.abs(r2(q*p)-imp)>.01) { const q2=r2(imp/p); if (Math.abs(r2(q2*p)-imp)<=.01 && Math.abs(q2*10-Math.round(q2*10))<1e-6) q=q2;
      else { const p2=r2(imp/q); /* prima cifra del prezzo persa: 189,50 al posto di 1189,50 */ if (q&&Math.abs(r2(p2*q)-imp)<=.01&&p2.toFixed(2).endsWith(p.toFixed(2))) return { d:r.d, dett, q, u, p:p2, imp }; warn=true; } }
    return { d:r.d, dett, q:q??1, u, p:p??imp, imp, warn }; }); };

const LIMITE = 89; /* sotto questa sicurezza media del lettore la foto è da ricontrollare */
const CLI = /^.{0,2}LIENTE\W*$/; /* la prima lettera a volte si perde */
const parse = words => { const ls=lines(words), all=ls.map(l=>l.t).join('\n'), out={ avvisi:[] }; let m;
  const at = re => ls.findIndex(l=>re.test(l.t));
  m=all.match(/N[.°ºo]*\s*[:.]?\s*(P-\d{4}-\d{1,4}|\d{4}\s?-\s?\d{2}\s?-\s?\d{1,4}|\d{1,4}\s?\/\s?\d{4})/); out.numero=m?m[1].replace(/\s/g,''):'';
  m=all.match(/(?:Data\s*:?|\bdel)\s*(\d{2}[\/.]\d{2}[\/.]\d{4})/i); out.data=m?iso(m[1]):'';
  m=all.match(/\(\s*(\d{1,3})\s*giorni|Validit\S*\s*(?:del preventivo\s*:?)?\s*(\d{1,3})\s*giorni/i); out.validita=m?Number(m[1]||m[2]):30;
  /* cliente: il riquadro sotto la scritta CLIENTE, a sinistra o a destra */
  let ih=ls.findIndex(l=>l.w.some(o=>CLI.test(o.t))), hd=ls[ih], ig=-1, machine=[];
  /* scritta CLIENTE illeggibile: nei preventivi del gestionale il cliente sta a destra di "GymCare di Basit Frridi Abdul" */
  if (!hd) { const i=ls.findIndex(l=>{ ig=l.w.findIndex(o=>/^ABDUL$/.test(o.t))+1; return ig>0&&ig<l.w.length; }); if (i>0) { hd=ls[i]; ih=i-1; } }
  let iv=ls.findIndex(l=>/^VOCE\b/i.test(l.t)&&/IMPORTO/i.test(l.t)), testa=ls[iv];
  if (iv<0) { /* intestazione della tabella illeggibile: si parte dalla prima riga con prezzo e importo */
    const rg=ls.filter(l=>/[\dSOB],\d{2}\s*€?\s*(\/\s*\w+)?\s+[\dSOB][\d.]*,\d{2}\s*€?$/.test(l.t)); if (rg.length) { iv=ls.indexOf(rg[0])-1; while (iv>=0&&ls[iv+1].y0-ls[iv].y1<(ls[iv+1].y1-ls[iv+1].y0)*1.2) iv--; testa={w:[],x0:Math.min(...ls.slice(iv+1).map(l=>l.x0)),x1:Math.max(...rg.map(l=>l.x1)),y0:0,y1:0}; } }
  const it=ls.findIndex((l,i)=>i>iv&&/^TOTALE\b/i.test(l.t)||(i>iv&&/\bTOTALE\s+(MASSIMO|\d)/.test(l.t)));
  if (hd) { const me=hd.w.find(o=>CLI.test(o.t))||hd.w[ig], ot=hd.w.find(o=>/^.{0,2}(ACCHINA|NITOR)/.test(o.t)||/^(MACCH|FORN)/.test(o.t)), pad=(me.y1-me.y0);
    const stop=ls.findIndex((l,i)=>i>ih&&/^\S{0,2}\s*(LAVORO\s+DA|COSTI\b|VOCE\b)/i.test(l.t)), body=ls.slice(ih+1,stop>0?stop:iv>ih?iv+1:ih+9);
    const right=ot&&ot.x0>me.x0, L=!right&&me.x0>Math.max(...ls.map(l=>l.x1))*.45?me.x0-pad*2:-1, R=right?ot.x0-pad:Infinity;
    out.cliente=readClient(cut(body,L,R)); if (right&&/ACCHI/.test(ot.t)) machine=cut(body,ot.x0-pad,Infinity).map(l=>l.t); }
  else out.cliente=readClient([]);
  /* descrizione */
  const il=at(/^\W*LAVORO\s+DA\s+FARE/i), work=il>=0&&iv>il?ls.slice(il+1,iv).map(l=>l.t).join(' '):'';
  if (machine.length) { const cod=machine.map(t=>t.match(/^Codice(?: prodotto)?\s*:?\s*(.+)$/i)?.[1]).find(Boolean), mat=machine.map(t=>t.match(/^Matricola\s*:?\s*(.+)$/i)?.[1]).find(Boolean), luogo=machine.map(t=>t.match(/^Luogo(?: intervento)?\s*:?\s*(.+)$/i)?.[1]).find(Boolean), nome=machine.filter(t=>!/^(Codice|Matricola|Luogo)/i.test(t)).join(' ');
    const extra=[cod&&'codice '+cod,mat&&'matricola '+mat].filter(Boolean).join(', '); out.macchina=nome; out.oggetto=[nome+(extra?` (${extra})`:'')+'.', work, luogo&&`Luogo intervento: ${luogo}.`].filter(Boolean).join(' ').trim(); }
  else { const ic=at(/^\S{0,2}\s*DATI\W*$/); const ip=at(/Validit/i); out.oggetto=work||(ic>ip&&ip>=0?ls.slice(ip+1,ic).map(l=>l.t).join(' ').replace(/^\W+/,'').replace(/^di Basit Frridi Abdul\s*/i,'').replace(/\s*Totale\s+[\d.,]+\s*\S?\s*\.?$/,''):''); }
  /* voci e totale */
  const fine=it>=0?it:ls.findIndex((l,i)=>i>iv&&/CONDIZIONI|Validit\S* del/i.test(l.t)), rows=iv>=0?readRows(ls.slice(iv+1,fine<0?iv+20:fine),testa):[], esc=rows.filter(r=>r.escluso&&/[a-z]{3}/i.test(r.d)), persi=rows.filter(r=>r.manca);
  if (it>=0) { const tl=[ls[it],...ls.slice(it+1,it+3)].map(l=>l.t.match(/\d[\d.]*,\d{2}/)).find(Boolean); out.totale=tl?euro(tl[0]):null; } else { m=all.match(/Totale\s+(\d[\d.]*,\d{2})/i); out.totale=m?euro(m[1]):null; }
  /* un solo importo illeggibile: si ricava dal totale, e lo si dice */
  if (persi.length===1&&out.totale!==null) { const v=persi[0], resto=r2(out.totale-rows.reduce((t,x)=>t+(x.manca||x.escluso?0:x.q*x.p),0)); if (resto>0) { v.p=r2(resto/v.q); out.avvisi.push(`importo di “${v.d}” poco leggibile: l’ho ricavato dal totale`); } }
  out.voci=rows.filter(r=>!r.escluso).map(r=>({ d:r.dett?`${r.d}. ${r.dett}`:r.d, q:r.q, u:r.u, p:r.p }));
  /* condizioni: quelle su validità e regime forfettario le aggiunge già il gestionale */
  const ic=at(/^\S{0,2}\s*CONDIZIONI\W*$/i), after=ic>=0?ls.slice(ic+1):[], end=after.findIndex(l=>/^(GymCare\s*[–—-]|Per GymCare|Per accettazione|PREZZO FISSO)/i.test(l.t)), cl=(end<0?after:after.slice(0,end));
  /* una riga continua quella sopra se comincia in minuscolo, o se quella sopra arriva a fine riga senza punto */
  const xr=Math.max(...cl.map(l=>l.x1)), xl=Math.min(...cl.map(l=>l.x0)), cond=[]; let prev=null;
  for (const l of cl) { const pt=/^(?:[^\w\sÈ(€]{1,2}\s*|[eo][.,]?\s+)(?=[A-ZÈ])/, bul=pt.test(l.t), t=l.t.replace(pt,'').replace(/^[^\w\sÈ(€]{1,2}\s+/,''); if (!t) continue;
    const nuova=!prev||bul||/^[A-ZÈ0-9]/.test(t)&&(/[.;]$/.test(prev.t)||prev.x1<xr-(xr-xl)*.15);
    nuova ? cond.push(t) : cond[cond.length-1]+=' '+t; prev=l; }
  out.condizioni=[...cond.filter(c=>!/regime forfettario|Legge n|Validit\S* del preventivo|marca da bollo|imposta di bollo|senza applicazione/i.test(c)), ...esc.map(r=>`${r.d}: esclus${/i\b/.test(r.d.split(' ')[0])?'i':'o'}. ${r.dett}`.trim())];
  if (it>=0&&ic>it) { const n=ls.slice(it+1,ic).map(l=>l.t).join(' '); out.nota_totale=/[a-z]{3}/.test(n)?n.replace(/^\d[\d.,]*\s*€\s*/,''):''; } else out.nota_totale='';
  /* controlli: niente passa in silenzio */
  if (words.incerta) out.avvisi.push('la foto è poco nitida: rileggi bene le descrizioni');
  const sum=r2(out.voci.reduce((s,v)=>s+v.q*v.p,0));
  if (!out.numero) out.avvisi.push('numero del preventivo non trovato'); if (!out.data) out.avvisi.push('data non trovata');
  if (!out.cliente.nome) out.avvisi.push('nome del cliente non trovato');
  if (!out.voci.length) out.avvisi.push('voci di costo non trovate'); else if (rows.some(r=>r.warn)) out.avvisi.push('una voce ha quantità e prezzo che non tornano con l’importo');
  if (out.totale===null) out.avvisi.push('totale non trovato sul foglio'); else if (Math.abs(sum-out.totale)>.01) out.avvisi.push(`le voci fanno ${sum.toFixed(2).replace('.',',')} € ma sul foglio il totale è ${out.totale.toFixed(2).replace('.',',')} €`);
  if (out.cliente.cf && !cfOk(out.cliente.cf) && !pivaOk(out.cliente.cf)) out.avvisi.push('il codice fiscale letto non è valido');
  if (out.cliente.piva && !pivaOk(out.cliente.piva)) out.avvisi.push('la partita IVA letta non è valida');
  out.riconosciuto = !!(out.voci.length || out.cliente.nome && out.numero);
  return out; };

const leggi = async (file, say=()=>{}) => { say('Apro il file…'); const pdf=file.type==='application/pdf'||/\.pdf$/i.test(file.name);
  if (pdf) return parse(await fromPdf(file,say));
  const r=await fromImage(file,say); if (r.riconosciuto) r.avvisi.push('email, codice e matricola: in foto alcune lettere si confondono (zero e O, f e t)'); return r; };
return { leggi };
})();
