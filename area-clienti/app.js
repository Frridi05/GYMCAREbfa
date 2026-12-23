/* GymCare – Area clienti e gestionale (Supabase) */
(() => {
const SB_URL = 'https://clwzjyhlfedrtqthobxn.supabase.co';
const SB_KEY = 'sb_publishable__c9SLXYOysvxB4jusT3B5g_XthHXEpg';
const sb = window.supabase.createClient(SB_URL, SB_KEY);
const BUCKET = 'foto-report';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ymd = x => x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
const today = () => ymd(new Date());
const addDays = (d,n) => { const [y,m,g]=d.split('-').map(Number); return ymd(new Date(y,m-1,g+n)); };
const fmt = d => { if(!d) return '—'; const [y,m,g]=String(d).slice(0,10).split('-'); return g+'/'+m+'/'+y; };
const fmtTs = t => { if(!t) return ''; const d=new Date(t); return fmt(ymd(d))+' '+d.toTimeString().slice(0,5); };
const eur = n => Number(n||0).toLocaleString('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2})+' €';
const CHK = ['Pulizia','Lubrificazione','Regolazione e tensionamento','Serraggi e bulloneria','Controllo cavi e pulegge','Controllo sicurezza ed emergenza'];
const ST = {ok:['OK','t-ok','c-ok'],wa:['Da tenere d’occhio','t-wa','c-wa'],ko:['Ferma','t-ko','c-ko']};
const ACC = {admin:'Titolare (tutto)',modifica:'Gestionale: modifica',lettura:'Gestionale: sola lettura',report:'Solo report, niente gestionale'};
const toast = t => { const e=$('#toast'); e.textContent=t; e.style.display='block'; clearTimeout(toast.h); toast.h=setTimeout(()=>e.style.display='none',3600); };
const fail = (e, what) => { console.error(e); toast((what||'Operazione non riuscita')+': '+(e?.message||e)); };
const FONTI = ['Passaparola di un cliente','Rivenditore o partner','Visita di persona','Google (ricerca o Maps)','ChatGPT o altro assistente IA','Sito gymcarebfa.com','Pubblicità Google','Pubblicità Meta (Instagram/Facebook)','Instagram o TikTok','Volantino o biglietto','Altro'];
const sel = (a,v) => a.map(([k,l])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(l)}</option>`).join('');
const val = id => ($('#'+id)?.value ?? '').trim();

let ME = null;           // riga di accessi dell'utente collegato
let DB = {clients:[],accessi:[],reports:[],quotes:[],invoices:[],messages:[],tickets:[],fatture_nf:[],recensioni:[]};
const role = () => ME?.ruolo;
const isAdmin = () => role()==='admin', canWrite = () => ['admin','modifica'].includes(role()), canRead = () => ['admin','modifica','lettura'].includes(role());
const canReport = () => ['admin','modifica','report'].includes(role());
const cName = id => DB.clients.find(c=>c.id===id)?.nome || '—';
const qTot = q => (q.voci||[]).reduce((s,v)=>s+Number(v.q||0)*Number(v.p||0),0);
const isNF = i => DB.fatture_nf.some(n=>n.invoice_id===i.id);
const hasAccess = c => DB.accessi.some(a=>a.ruolo==='cliente'&&a.client_id===c.id);

let recErr = '';

/* ---------- caricamento dati ---------- */
const TABLES = {clients:'nome', reports:'data', quotes:'created_at', invoices:'data', messages:'created_at', tickets:'created_at', accessi:'created_at', fatture_nf:'created_at', recensioni:'created_at'};
async function loadImp(){ const {data}=await sb.from('impostazioni').select('*').eq('id',1).maybeSingle(); DB.imp=data||{firma:'',firma_nome:'',firma_ruolo:'',firma_auto:false}; }
async function load(names = Object.keys(TABLES)) {
  await Promise.all([names.length>1?loadImp():null, ...names.map(async t => {
    if (t==='accessi' && !isAdmin()) { DB.accessi = DB.accessi.length ? DB.accessi : []; return; }
    if (t==='fatture_nf' && !isAdmin()) return; // le NF le vede solo il titolare
    if (t==='recensioni' && !isAdmin()) return;
    const asc = t==='clients' || t==='messages';
    const { data, error } = await sb.from(t).select('*').order(TABLES[t], { ascending: asc });
    if (t==='recensioni') recErr = error ? error.message : ''; // un problema qui non deve bloccare il gestionale
    if (error && !(t==='recensioni' && names.length>1)) throw error;
    DB[t] = data || [];
  })]);
}

/* ---------- foto ---------- */
const dataUrlToBlob = u => fetch(u).then(r=>r.blob());
const blobToDataUrl = b => new Promise(r => { const f=new FileReader(); f.onload=()=>r(f.result); f.readAsDataURL(b); });
async function signed(paths) {
  const ps = [...new Set(paths.filter(p => p && !p.startsWith('data:')))];
  if (!ps.length) return {};
  const { data, error } = await sb.storage.from(BUCKET).createSignedUrls(ps, 3600);
  if (error) { console.error(error); return {}; }
  return Object.fromEntries((data||[]).filter(x=>x.signedUrl).map(x=>[x.path, x.signedUrl]));
}
const src = (p, map) => p.startsWith('data:') ? p : (map[p] || '');

/* ---------- firme ---------- */
const SIG_FONTS = [['Great Vibes','Elegante'],['Dancing Script','Corsivo'],['Caveat','A mano']];
const trimCanvas = c => { const x=c.getContext('2d'), {width:w,height:h}=c, d=x.getImageData(0,0,w,h).data; let t=h,l=w,r=0,b=0;
  for(let y=0;y<h;y++) for(let i=0;i<w;i++){ if(d[(y*w+i)*4+3]>10){ if(y<t)t=y; if(y>b)b=y; if(i<l)l=i; if(i>r)r=i; } }
  if(r<l||b<t) return null; const pad=8, o=document.createElement('canvas'); o.width=r-l+1+pad*2; o.height=b-t+1+pad*2; o.getContext('2d').drawImage(c,l,t,r-l+1,b-t+1,pad,pad,r-l+1,b-t+1); return o; };
const scaleTo = (c,maxW=700,maxH=220) => { const k=Math.min(1,maxW/c.width,maxH/c.height); if(k===1) return c; const o=document.createElement('canvas'); o.width=Math.round(c.width*k); o.height=Math.round(c.height*k); o.getContext('2d').drawImage(c,0,0,o.width,o.height); return o; };
const finalize = c => { const t=c&&trimCanvas(c); return t ? scaleTo(t).toDataURL('image/png') : ''; };
const typedSig = async (text,font,color) => { await document.fonts.load(`64px "${font}"`); const c=document.createElement('canvas'); c.width=1400; c.height=300; const x=c.getContext('2d'); x.fillStyle=color; x.font=`${font==='Great Vibes'?130:110}px "${font}"`; x.textBaseline='middle'; x.fillText(text,20,150); return finalize(c); };
const importedSig = file => new Promise((res,rej) => { const i=new Image(); i.onload=()=>{ const k=Math.min(1,1400/i.width), c=document.createElement('canvas'); c.width=i.width*k; c.height=i.height*k; const x=c.getContext('2d'); x.drawImage(i,0,0,c.width,c.height);
  const im=x.getImageData(0,0,c.width,c.height), d=im.data; for(let j=0;j<d.length;j+=4){ const lum=(d[j]*0.3+d[j+1]*0.59+d[j+2]*0.11); if(lum>200) d[j+3]=0; else if(lum>150) d[j+3]=Math.round(d[j+3]*(200-lum)/50); } x.putImageData(im,0,0); URL.revokeObjectURL(i.src); res(finalize(c)); }; i.onerror=rej; i.src=URL.createObjectURL(file); });
const makePad = (cv,color='#0e0f14') => { const x=cv.getContext('2d'); let dr=false, used=false;
  const fitP=()=>{ const r=cv.getBoundingClientRect(); if(!r.width) return; cv.width=r.width*devicePixelRatio; cv.height=r.height*devicePixelRatio; x.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); x.lineWidth=2.6; x.lineCap='round'; x.lineJoin='round'; x.strokeStyle=color; used=false; };
  const p=e=>{ const r=cv.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; };
  cv.addEventListener('pointerdown',e=>{ dr=true; used=true; cv.setPointerCapture(e.pointerId); x.beginPath(); x.moveTo(...p(e)); });
  cv.addEventListener('pointermove',e=>{ if(dr){ x.lineTo(...p(e)); x.stroke(); } });
  cv.addEventListener('pointerup',()=>dr=false);
  requestAnimationFrame(fitP); return { clear:fitP, used:()=>used, data:()=>used?finalize(cv):'' }; };

/* ---------- report: modulo ---------- */
let macs=[], ric=[], sigData='', cur=null;
const drawMacs = () => { $('#macs').innerHTML = macs.length ? macs.map((x,i)=>`<div class="mac"><div class="mh"><h3>Macchina ${i+1}</h3><button class="x" type="button" data-del="${i}">Rimuovi</button></div>
<div class="g2"><div><label for="mn${i}">Nome</label><input id="mn${i}" data-i="${i}" data-k="n" value="${esc(x.n)}"></div><div><label for="mm${i}">Marca e modello</label><input id="mm${i}" data-i="${i}" data-k="m" value="${esc(x.m)}"></div></div>
<div class="st" role="radiogroup" aria-label="Stato macchina ${i+1}">${Object.entries(ST).map(([k,v])=>`<label><input type="radio" name="s${i}" data-i="${i}" data-k="s" value="${k}" ${x.s===k?'checked':''}><span class="${k}">${v[0]}</span></label>`).join('')}</div>
<div class="chk">${CHK.map(c=>`<label><input type="checkbox" data-i="${i}" data-c="${esc(c)}" ${x.c.includes(c)?'checked':''}>${c}</label>`).join('')}</div>
<label for="mo${i}">Note</label><textarea id="mo${i}" data-i="${i}" data-k="no">${esc(x.no)}</textarea>
<div class="row" style="margin-top:8px"><label class="btn s" for="mf${i}" style="margin:0">Aggiungi foto</label><input id="mf${i}" type="file" accept="image/*" multiple data-f="${i}" style="position:absolute;opacity:0;width:1px;height:1px"></div>
<div class="ph">${x.p.map((s,j)=>`<img src="${s}" alt="Foto ${j+1}">`).join('')}</div></div>`).join('') : '<p style="color:var(--mut)">Nessuna macchina: aggiungine una.</p>'; };
const drawRic = () => { $('#ric').innerHTML = ric.map((r,i)=>`<div class="row" style="margin-bottom:8px"><input aria-label="Ricambio ${i+1}" data-r="${i}" data-k="d" value="${esc(r.d)}" style="flex:3 1 220px"><input aria-label="Quantità" type="number" min="1" data-r="${i}" data-k="q" value="${r.q}" style="flex:1 1 70px"><button class="x" type="button" data-rd="${i}">Rimuovi</button></div>`).join('') || '<p style="color:var(--mut);margin-top:0">Nessun ricambio.</p>'; };
const T = $('#v-tecnico');
T.addEventListener('input', e => { const t=e.target;
  if (t.dataset.i!==undefined && t.dataset.k) macs[t.dataset.i][t.dataset.k]=t.value;
  if (t.dataset.c!==undefined) { const m=macs[t.dataset.i]; m.c = t.checked ? [...new Set([...m.c,t.dataset.c])] : m.c.filter(c=>c!==t.dataset.c); }
  if (t.dataset.r!==undefined) ric[t.dataset.r][t.dataset.k] = t.dataset.k==='q' ? Number(t.value) : t.value; });
T.addEventListener('change', async e => { const t=e.target; if (t.dataset.f===undefined) return; for (const f of t.files) macs[t.dataset.f].p.push(await shrink(f)); drawMacs(); });
T.addEventListener('click', e => { const t=e.target; if (t.dataset.del!==undefined){macs.splice(t.dataset.del,1);drawMacs();} if (t.dataset.rd!==undefined){ric.splice(t.dataset.rd,1);drawRic();} });
$('#add').onclick = () => { macs.push({n:'',m:'',s:'ok',c:[],no:'',p:[]}); drawMacs(); $('#mn'+(macs.length-1)).focus(); };
$('#addr').onclick = () => { ric.push({d:'',q:1}); drawRic(); };
const shrink = f => new Promise(r => { const i=new Image(); i.onload=()=>{ const k=Math.min(1,1200/Math.max(i.width,i.height)), c=document.createElement('canvas'); c.width=i.width*k; c.height=i.height*k; c.getContext('2d').drawImage(i,0,0,c.width,c.height); URL.revokeObjectURL(i.src); r(c.toDataURL('image/jpeg',.78)); }; i.src=URL.createObjectURL(f); });
const cv=$('#sig'), cx=cv.getContext('2d'); let dr=false;
const fit = () => { const r=cv.getBoundingClientRect(); if(!r.width) return; cv.width=r.width*devicePixelRatio; cv.height=r.height*devicePixelRatio; cx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); cx.lineWidth=2.2; cx.lineCap='round'; cx.strokeStyle='#0e0f14'; sigData=''; };
const pt = e => { const r=cv.getBoundingClientRect(); return [e.clientX-r.left, e.clientY-r.top]; };
cv.addEventListener('pointerdown', e => { dr=true; cv.setPointerCapture(e.pointerId); cx.beginPath(); cx.moveTo(...pt(e)); });
cv.addEventListener('pointermove', e => { if(dr){ cx.lineTo(...pt(e)); cx.stroke(); } });
cv.addEventListener('pointerup', () => { dr=false; sigData=cv.toDataURL('image/png'); });
$('#clr').onclick = fit;
const resetForm = () => { $('#f').reset(); $('#dat').value=today(); $('#pro').value=addDays(today(),90); $('#not').value=''; macs=[]; ric=[]; fit(); drawMacs(); drawRic(); $('#out').innerHTML=''; cur=null; };
$('#new').onclick = resetForm;

const count = r => { const c={ok:0,wa:0,ko:0}; (r.macchine||[]).forEach(m=>c[m.s]=(c[m.s]||0)+1); return c; };
const docHTML = (r, map={}) => { const c=count(r), cl=DB.clients.find(x=>x.id===r.client_id)||{}; return `<article class="doc"><div class="row" style="justify-content:space-between"><h2>Report di intervento</h2><strong>GYMCARE</strong></div>
<div class="meta"><div><b>Cliente</b>${esc(cl.nome)}</div><div><b>Struttura</b>${esc(cl.indirizzo)||'—'}</div><div><b>Data</b>${fmt(r.data)}</div><div><b>Intervento</b>${esc(r.tipo)}</div><div><b>Pacchetto</b>${esc(cl.pacchetto)}</div><div><b>Ore di lavoro</b>${esc(r.ore)||'—'}</div></div>
<div class="sum"><div><strong class="c-ok">${c.ok}</strong>OK</div><div><strong class="c-wa">${c.wa}</strong>Da tenere d’occhio</div><div><strong class="c-ko">${c.ko}</strong>Ferme</div></div>
${(r.macchine||[]).map(m=>`<div class="dm"><h3>${esc(m.n)||'Macchina'} <span class="tag ${ST[m.s][2]}">${ST[m.s][0]}</span></h3><div style="color:#5b6670;font-size:15px">${esc(m.m)}</div>${m.c?.length?`<div style="font-size:15px;margin-top:4px">Eseguito: ${m.c.map(esc).join(', ')}</div>`:''}${m.no?`<p style="margin:6px 0 0">${esc(m.no)}</p>`:''}${m.p?.length?`<div class="ph">${m.p.map(p=>`<img src="${esc(src(p,map))}" alt="">`).join('')}</div>`:''}</div>`).join('')}
${r.ricambi?.length?`<h3 style="margin-top:18px">Ricambi da preventivare</h3><table><tbody>${r.ricambi.map(x=>`<tr><td>${esc(x.d)}</td><td class="num">q.tà ${esc(x.q)}</td></tr>`).join('')}</tbody></table>`:''}
${r.note?`<h3 style="margin-top:18px">Note</h3><p>${esc(r.note)}</p>`:''}
<div class="foot"><div>Tecnico: ${esc(r.tecnico)}<br>Prossima visita: <strong style="color:#0e0f14">${fmt(r.prossima)}</strong></div><div>${r.firma&&r.firma.startsWith('data:image/png')?`<img src="${r.firma}" alt="Firma del cliente">`:''}Firma del cliente</div></div>
<div class="foot"><div>GymCare di Basit Frridi Abdul · P.IVA IT 04267870360 · 388 305 3433 · gymcarebfa.com</div></div></article>`; };
const collect = () => ({client_id:$('#cli').value, data:$('#dat').value||today(), tipo:$('#tip').value, ore:$('#ore').value?Number($('#ore').value):null, prossima:$('#pro').value||null, tecnico:ME.nome, note:$('#not').value.trim(), macchine:JSON.parse(JSON.stringify(macs)), ricambi:ric.filter(r=>r.d.trim()), firma:sigData});
$('#prev').onclick = () => {
  if (!$('#cli').value) { toast('Prima registra un cliente nel gestionale'); return; }
  cur = collect();
  $('#out').innerHTML = docHTML(cur) + `<div class="row" style="margin-top:14px"><button class="btn p" type="button" id="save">Salva e pubblica nell’area cliente</button><button class="btn" type="button" id="pdf">Scarica PDF</button><button class="btn" type="button" id="wa">Copia riepilogo per WhatsApp</button></div>`;
  $('#out').scrollIntoView({behavior:'smooth'});
  $('#pdf').onclick = () => pdfReport(cur);
  $('#wa').onclick = () => wa(cur);
  $('#save').onclick = async e => { const b=e.target; b.disabled=true; b.textContent='Salvataggio…';
    try {
      const rep = JSON.parse(JSON.stringify(cur));
      for (const m of rep.macchine) { const out=[]; for (const p of m.p) { if (!p.startsWith('data:')) { out.push(p); continue; }
        const path = `${rep.client_id}/${crypto.randomUUID()}.jpg`; const { error } = await sb.storage.from(BUCKET).upload(path, await dataUrlToBlob(p), {contentType:'image/jpeg'}); if (error) throw error; out.push(path); } m.p = out; }
      const { data, error } = await sb.from('reports').insert(rep).select().single(); if (error) throw error;
      DB.reports.unshift(data);
      let extra = '';
      if (data.ricambi.length && canWrite()) { const { error: qe } = await sb.from('quotes').insert({client_id:data.client_id, numero:nextQ(), voci:data.ricambi.map(x=>({d:x.d,q:x.q,u:'pz',p:0})), stato:'Bozza', nota_totale:Q_NOTA, condizioni:Q_COND, oggetto:'Fornitura e sostituzione dei ricambi indicati nel report del '+fmt(data.data)+'.'}); if (!qe) { extra=' Ho creato anche la bozza del preventivo per i ricambi.'; await load(['quotes']); } }
      toast('Report salvato e pubblicato.'+extra); b.textContent='Pubblicato';
    } catch (err) { b.disabled=false; b.textContent='Salva e pubblica nell’area cliente'; fail(err,'Salvataggio non riuscito'); } };
};
const wa = async r => { const c=count(r); const t=`*GymCare · Report ${fmt(r.data)}*\n${cName(r.client_id)}\n${r.macchine.length} macchine controllate: ${c.ok} OK, ${c.wa} da tenere d’occhio, ${c.ko} ferme.\n`+r.macchine.filter(m=>m.s!=='ok').map(m=>`• ${m.n}: ${m.no||ST[m.s][0]}`).join('\n')+(r.ricambi.length?`\nRicambi da preventivare: ${r.ricambi.map(x=>x.d).join(', ')}.`:'')+`\nProssima visita: ${fmt(r.prossima)}.`;
  try { await navigator.clipboard.writeText(t); toast('Copiato: incollalo su WhatsApp'); } catch(_) { toast('Copia non riuscita'); } };
const drawTec = () => {
  $('#cli').innerHTML = DB.clients.length ? sel(DB.clients.map(c=>[c.id,c.nome]), $('#cli').value) : '<option value="">Nessun cliente registrato</option>';
  $('#tec').value = ME.nome;
  const ro = !canReport(); $('#ro-tec').innerHTML = ro ? '<div class="note">Hai accesso in sola lettura: vedi i report nel Gestionale, ma non puoi crearne.</div>' : '';
  T.querySelectorAll('input,select,textarea,button').forEach(e=>e.disabled=ro);
};

/* ---------- PDF (librerie caricate solo quando servono) ---------- */
const LIBS={}; const loadLib = src => LIBS[src] ||= new Promise((ok,ko)=>{ const e=document.createElement('script'); e.src=src; e.onload=ok; e.onerror=()=>{ delete LIBS[src]; ko(new Error('Libreria PDF non raggiungibile: controlla la connessione')); }; document.head.appendChild(e); });
const needJsPDF = () => window.jspdf ? Promise.resolve() : loadLib('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
const needH2P = () => window.html2pdf ? Promise.resolve() : loadLib('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js');
const newPdf = title => { const {jsPDF}=window.jspdf||{}; if(!jsPDF) return null; const d=new jsPDF({unit:'mm',format:'a4'}); d.setFillColor(14,15,20); d.rect(0,0,210,12,'F'); d.setTextColor(2,210,227); d.setFont('helvetica','bold'); d.setFontSize(12); d.text('GYMCARE',16,8); d.setTextColor(255); d.text(title,194,8,{align:'right'});
  const s={d,y:22,nl(h){if(s.y+h>282){d.addPage();s.y=18}},t(x,size=11,b=false,col=[14,15,20]){d.setFont('helvetica',b?'bold':'normal');d.setFontSize(size);d.setTextColor(...col);const L=d.splitTextToSize(String(x??''),178);s.nl(L.length*size*.42+1);d.text(L,16,s.y);s.y+=L.length*size*.42+2}}; return s; };
const finish = (s,name) => { s.d.setFontSize(8); s.d.setTextColor(91,102,112); s.d.text('GymCare di Basit Frridi Abdul · P.IVA IT 04267870360 · 388 305 3433 · gymcarebfa.com',16,290); s.d.save(name); };
const safe = x => String(x||'').replace(/[^\w]+/g,'_');
const pdfReport = async r => { try { await needJsPDF(); } catch(e) { fail(e); return; } const s=newPdf('Report di intervento'); if(!s){toast('Generatore PDF non caricato');return} toast('Preparo il PDF…');
  const cl=DB.clients.find(x=>x.id===r.client_id)||{}, map=await signed((r.macchine||[]).flatMap(m=>m.p||[]));
  s.t(cl.nome,18,true); s.t(cl.indirizzo||'',11,false,[91,102,112]); s.t(`Data: ${fmt(r.data)}  ·  ${r.tipo}  ·  Pacchetto ${cl.pacchetto||'—'}  ·  Ore: ${r.ore??'—'}`,10);
  const c=count(r); s.t(`${r.macchine.length} macchine: ${c.ok} OK, ${c.wa} da tenere d’occhio, ${c.ko} ferme`,12,true);
  for (const m of r.macchine) { s.nl(14); s.t(`${m.n||'Macchina'} — ${ST[m.s][0]}`,12,true,m.s==='ok'?[18,122,60]:m.s==='wa'?[154,91,0]:[180,35,24]); if(m.m)s.t(m.m,10,false,[91,102,112]); if(m.c?.length)s.t('Eseguito: '+m.c.join(', '),10); if(m.no)s.t(m.no,10);
    if (m.p?.length) { let x=16; s.nl(36); for (const p of m.p) { if(x+34>194){x=16;s.y+=36;s.nl(36)} try { const u=src(p,map); const du=u.startsWith('data:')?u:await blobToDataUrl(await (await fetch(u)).blob()); s.d.addImage(du,'JPEG',x,s.y,34,34); } catch(_){} x+=36; } s.y+=38; } }
  if (r.ricambi?.length) { s.t('Ricambi da preventivare',12,true); r.ricambi.forEach(x=>s.t(`• ${x.d}  (q.tà ${x.q})`,10)); }
  if (r.note) { s.t('Note',12,true); s.t(r.note,10); }
  s.y+=4; s.nl(34); s.t(`Tecnico: ${r.tecnico}     Prossima visita: ${fmt(r.prossima)}`,11,true);
  if (r.firma) { try { s.d.addImage(r.firma,'PNG',16,s.y,60,24); } catch(_){} s.y+=26; } s.t('Firma del cliente',9,false,[91,102,112]);
  finish(s,`GymCare_report_${safe(cl.nome)}_${r.data}.pdf`); };
const Q_NOTA = 'Le ore di manodopera sono una stima: se l’intervento richiede più tempo, il costo viene comunicato prima di procedere.';
const Q_COND = ['Dopo l’accettazione del preventivo concordiamo insieme la data dell’intervento','Eventuali ricambi o lavori extra emersi durante le verifiche vengono comunicati e approvati prima dell’esecuzione','Pagamento: bonifico bancario a fine intervento, su fattura'];
const snapQ = () => { if(!draftQ) return; Object.assign(draftQ,{client_id:val('q_cli'),numero:val('q_num'),data:val('q_dat')||today(),validita:Number(val('q_val'))||30,oggetto:val('q_ogg'),nota_totale:val('q_nt'),condizioni:val('q_cond').split('\n').map(x=>x.trim()).filter(Boolean),note:val('q_note')}); if(draftQ.foto) snapFoto(); };
const num = n => Number(n||0).toLocaleString('it-IT',{maximumFractionDigits:2});
const qtyTxt = v => num(v.q) + (v.u ? ' '+v.u : '');
const unitTxt = v => eur(v.p) + (v.u==='h'?'/h':v.u==='km'?'/km':v.u==='gg'?'/giorno':'');
const quoteHTML = q => { const cl=DB.clients.find(x=>x.id===q.client_id)||(q.client_id===NEWC&&q.foto?.cliente)||{}, tot=qTot(q), cond=[`Validità del preventivo: ${q.validita||30} giorni dalla data di emissione`, ...(q.condizioni&&q.condizioni.length?q.condizioni:Q_COND), 'Operazione effettuata ai sensi dell’art. 1, commi da 54 a 89, della Legge n. 190/2014 – regime forfettario: IVA non esposta. Sulle fatture sopra 77,47 € si applica la marca da bollo da 2 €'];
  return `<div class="qdoc"><div class="qbar"></div><div class="qin">
  <div class="qhead"><img src="/logo.png" alt="GymCare" class="qlogo"><div class="qt"><div class="qtt">PREVENTIVO</div><div class="qmeta"><span>N.</span> ${esc(q.numero)} <span>· del</span> ${fmt(q.data)}<br><span>Validità</span> ${esc(q.validita||30)} giorni</div></div></div>
  ${q.oggetto?`<div class="qsum">${esc(q.oggetto)} Totale <b>${eur(tot)}</b>.</div>`:''}
  <h4 class="qh"><i></i>DATI</h4>
  <div class="qdata"><div class="qbox"><small>FORNITORE</small><b>GYMCARE DI BASIT FRRIDI ABDUL</b>P.IVA IT 04267870360<br>Pistoia (PT)<br>+39 388 305 3433<br>gymcarebfa@gmail.com · PEC gymcarebfa@pec.it</div>
  <div class="qbox"><small>CLIENTE</small><b>${esc((cl.nome||'').toUpperCase())}</b>${cl.referente&&cl.referente!==cl.nome?esc(cl.referente)+'<br>':''}${cl.indirizzo?esc(cl.indirizzo)+'<br>':''}${cl.cap_citta?esc(cl.cap_citta)+'<br>':''}${cl.piva?'P.IVA '+esc(cl.piva)+'<br>':''}${cl.cf?'C.F. '+esc(cl.cf)+'<br>':''}${cl.telefono?'Tel. '+esc(cl.telefono)+'<br>':''}${cl.email?esc(cl.email):''}</div></div>
  <h4 class="qh"><i></i>COSTI</h4>
  <table class="qtab"><thead><tr><th>VOCE</th><th class="r">QUANTITÀ</th><th class="r">PREZZO UNITARIO</th><th class="r">IMPORTO</th></tr></thead><tbody>${(q.voci||[]).filter(v=>String(v.d).trim()).map(v=>`<tr><td>${esc(v.d)}</td><td class="r">${esc(qtyTxt(v))}</td><td class="r">${esc(unitTxt(v))}</td><td class="r">${eur(v.q*v.p)}</td></tr>`).join('')}</tbody></table>
  <div class="qtot"><span>TOTALE</span><span>${eur(tot)}</span></div>
  ${q.nota_totale?`<p class="qnote">${esc(q.nota_totale)}</p>`:''}
  <h4 class="qh"><i></i>CONDIZIONI</h4><ul class="qcond">${cond.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
  ${q.note?`<p class="qnote" style="color:#0e0f14">${esc(q.note)}</p>`:''}
  <div class="qsign"><div>${DB.imp?.firma_auto&&DB.imp?.firma?`<img class="qsig" src="${DB.imp.firma}" alt="Firma GymCare">`:'<span class="qsig"></span>'}<p>Per GymCare${DB.imp?.firma_auto&&DB.imp?.firma_nome?` · ${esc(DB.imp.firma_nome)}${DB.imp.firma_ruolo?', '+esc(DB.imp.firma_ruolo):''}`:''}</p></div><div>${q.firma_cliente?`<img class="qsig" src="${q.firma_cliente}" alt="Firma del cliente">`:'<span class="qsig"></span>'}<p>Per accettazione (firma del cliente)${q.stato==='Accettato'&&q.risposta_at?`<br><b>Accettato online il ${fmtTs(q.risposta_at)}${q.accettato_da?' da '+esc(q.accettato_da):''}</b>`:''}</p></div></div>
  <div class="qfoot"><span><b>GymCare</b> · Manutenzione e riparazione attrezzature fitness</span><span>gymcarebfa.com · +39 388 305 3433</span></div>
  </div></div>`; };
const pdfQuote = async q => { toast('Preparo il PDF…'); try { await needH2P(); } catch(e) { fail(e); return; }
  const box=document.createElement('div'); box.className='qprint'; box.innerHTML=quoteHTML(q); document.body.append(box);
  try { await document.fonts.ready; await window.html2pdf().set({margin:0,filename:`GymCare_preventivo_${safe(q.numero)}.pdf`,image:{type:'jpeg',quality:.96},html2canvas:{scale:2,useCORS:true,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},pagebreak:{mode:['css','legacy'],avoid:['tr','.qsign','.qtot','.qbox']}}).from(box.firstElementChild).save(); }
  catch(e){ fail(e,'PDF non riuscito'); } finally { box.remove(); } };
const pdfInvoice = async i => { try { await needJsPDF(); } catch(e) { fail(e); return; } const s=newPdf('Copia di cortesia'); if(!s){toast('Generatore PDF non caricato');return} const cl=DB.clients.find(x=>x.id===i.client_id)||{};
  s.t(`Fattura ${i.numero} del ${fmt(i.data)}`,16,true); s.t(`${cl.nome||''}  ·  ${cl.indirizzo||''}  ·  ${cl.piva||''}`,10,false,[91,102,112]); s.y+=2; s.t(i.descrizione,11); s.t(`Importo ${eur(i.importo)}`,14,true); s.t(`Scadenza ${fmt(i.scadenza)}  ·  ${i.stato}`,11);
  s.t('Copia di cortesia: la fattura elettronica valida ai fini fiscali è quella trasmessa tramite SdI. Regime forfettario, IVA non dovuta.',9,false,[91,102,112]); finish(s,`GymCare_fattura_${safe(i.numero)}.pdf`); };

/* ---------- preventivo da foto o PDF ---------- */
const NEWC = '__nuovo', FC = [['nome','Nome o struttura'],['referente','Referente'],['email','Email'],['telefono','Telefono'],['indirizzo','Indirizzo (via e numero)'],['cap_citta','CAP, città e provincia'],['piva','P.IVA'],['cf','Codice fiscale']];
const readerV = document.currentScript?.src.match(/\?v=\d+/)?.[0]||'';
const snapFoto = () => { const f=draftQ.foto; if($('#fc_nome')) { FC.forEach(([k])=>f.cliente[k]=val('fc_'+k)); f.cliente.fonte=val('fc_fonte'); }
  if($('#fi_on')) f.fattura={on:$('#fi_on').checked,numero:val('fi_num'),data:val('fi_dat'),scadenza:val('fi_scad'),importo:val('fi_imp')}; };
/* stesso cliente se coincide un dato che non si ripete, altrimenti il nome */
const sameClient = c => { const n=x=>String(x||'').toLowerCase().replace(/[^a-z0-9àèéìòù]/g,''), tel=x=>n(x).slice(-9), eq=(a,b)=>n(a)&&n(a)===n(b);
  return DB.clients.find(x=>eq(x.cf,c.cf)||eq(x.piva,c.piva)||eq(x.email,c.email)||(tel(c.telefono).length===9&&tel(x.telefono)===tel(c.telefono))) || DB.clients.find(x=>eq(x.nome,c.nome)); };
const missing = (old,c) => Object.fromEntries(FC.map(([k])=>k).filter(k=>k!=='referente'&&c[k]&&!String(old[k]||'').trim()).map(k=>[k,c[k]]));
const readQuote = async file => { const say=t=>{ const e=$('#qread'); if(e) e.textContent=t; };
  await loadLib('/area-clienti/leggi-preventivo.js'+readerV); const r=await window.LeggiPreventivo.leggi(file,say);
  if (!r.riconosciuto) throw new Error('non riconosco un preventivo in questo file. Prova con una foto più dritta e nitida, oppure con il PDF');
  const old=sameClient(r.cliente), av=r.avvisi; if (r.numero&&DB.quotes.some(q=>q.numero===r.numero)) av.unshift(`il preventivo ${r.numero} è già registrato: se salvi ne avrai due`);
  const data=r.data||today(); edit=null;
  draftQ={id:null,client_id:old?old.id:isAdmin()?NEWC:'',numero:r.numero||nextQ(),data,validita:r.validita,oggetto:r.oggetto,voci:r.voci.length?r.voci:[{d:'',q:1,u:'',p:0}],nota_totale:r.nota_totale,condizioni:r.condizioni.length?r.condizioni:Q_COND.slice(),note:'',
    foto:{cliente:{...r.cliente,fonte:''},trovato:old?.id||null,avvisi:av,file:file.name,macchina:r.macchina||'',fattura:{on:false,numero:nextI(),data:today(),scadenza:addDays(today(),30),importo:''}}}; };
const fotoHTML = q => { const f=q.foto, c=f.cliente, i=f.fattura, add=f.trovato===q.client_id&&isAdmin()?Object.keys(missing(DB.clients.find(x=>x.id===f.trovato)||{},c)):[];
  return `<div class="note" id="fotonote"><b>Letto da ${esc(f.file)}.</b> Controlla e registra: quello che è scritto qui sotto è ciò che viene salvato.${f.avvisi.length?`<br><b>Da controllare:</b> ${f.avvisi.map(esc).join('; ')}.`:''}
    ${q.client_id===NEWC?'<br>Cliente nuovo: viene registrato insieme al preventivo.':f.trovato===q.client_id?`<br>Cliente già registrato: ${esc(cName(q.client_id))}.${add.length?` Aggiungo i dati che mancavano: ${add.map(k=>esc(FC.find(x=>x[0]===k)[1].toLowerCase()+' '+c[k])).join(', ')}.`:''}`:!isAdmin()&&!f.trovato?`<br><b>${esc(c.nome||'Il cliente')} non è tra i clienti</b>: può registrarlo solo il titolare.`:''}</div>
  ${q.client_id===NEWC?`<h3 style="margin:0 0 8px">Nuovo cliente</h3><div class="g2" style="margin-bottom:16px">${FC.map(([k,l])=>`<div><label for="fc_${k}">${l}</label><input id="fc_${k}" value="${esc(c[k])}" ${k==='nome'?'required':''} ${k==='email'?'type="email"':''}></div>`).join('')}<div><label for="fc_fonte">Come ci ha conosciuto</label><select id="fc_fonte"><option value="">Da chiedere</option>${sel(FONTI.map(x=>[x,x]),c.fonte)}</select></div></div>`:''}`; };
const fattHTML = q => { const i=q.foto.fattura; return `<label style="display:flex;gap:10px;align-items:center;margin-top:14px"><input type="checkbox" id="fi_on" ${i.on?'checked':''} style="width:24px;min-height:24px">Registra anche la fattura</label>
  <div id="fi_box" ${i.on?'':'hidden'}><p style="font-size:14px;color:var(--mut);margin:6px 0">Solo se l’hai già emessa con Fiscozen: entra nel fatturato e il cliente la vede.</p>
  <div class="g2"><div><label for="fi_num">Numero fattura</label><input id="fi_num" value="${esc(i.numero)}"></div><div><label for="fi_imp">Importo (€)</label><input id="fi_imp" type="number" step="0.01" min="0" value="${esc(i.importo)}" placeholder="${qTot(q).toFixed(2)}"></div><div><label for="fi_dat">Data</label><input id="fi_dat" type="date" value="${esc(i.data)}"></div><div><label for="fi_scad">Scadenza</label><input id="fi_scad" type="date" value="${esc(i.scadenza)}"></div></div></div>`; };
/* cliente nuovo, oppure dati mancanti di quello già registrato. Se poi il salvataggio si ferma, riprovando non crea doppioni */
const saveFotoClient = async () => { const f=draftQ.foto, c=f.cliente; if(!draftQ.client_id) throw new Error('scegli il cliente');
  if (draftQ.client_id===NEWC) { if(!c.nome) throw new Error('scrivi il nome del cliente'); const {data,error}=await sb.from('clients').insert({...c,email:c.email.toLowerCase(),cf:c.cf.toUpperCase(),pacchetto:'Nessuno'}).select().single(); if(error) throw error;
    DB.clients.push(data); DB.clients.sort((a,b)=>a.nome.localeCompare(b.nome)); draftQ.client_id=f.trovato=data.id; return 'cliente nuovo'; }
  if (f.trovato===draftQ.client_id&&isAdmin()) { const add=missing(DB.clients.find(x=>x.id===f.trovato)||{},c); if (Object.keys(add).length) { const {data,error}=await sb.from('clients').update(add).eq('id',f.trovato).select().single(); if(error) throw error; DB.clients=DB.clients.map(x=>x.id===data.id?data:x); return 'dati del cliente'; } }
  return ''; };

/* ---------- gestionale ---------- */
// Panoramica: il riquadro del fatturato comprende le NF solo se il titolare accende il pulsante (scelta ricordata sul dispositivo)
let conNF = (() => { try { return localStorage.getItem('gc_con_nf')==='1'; } catch(_) { return false; } })();
const fatturati = () => { const y=year(), ofY=DB.invoices.filter(i=>String(i.data).startsWith(y)), sum=a=>a.reduce((s,i)=>s+Number(i.importo),0), fat=sum(ofY), nf=sum(ofY.filter(isNF));
  return {y, nf, mostrato:isAdmin()&&!conNF?fat-nf:fat, etichetta:`fatturato ${y}${isAdmin()?`<i class="boll ${conNF?'si':'no'}" role="img" aria-label="${conNF?'con NF':'senza NF'}" title="${conNF?'NF comprese':'NF escluse'}"></i>`:''}`}; };
let gTab='panoramica', edit=null, draftQ=null, sigMode='draw', sigNew='', sigPadG=null, sigTyped={t:'Basit Frridi Abdul',f:'Great Vibes',c:'#0e0f14'};
const year = () => String(new Date().getFullYear());
const nextQ = () => { const y=year(), ns=DB.quotes.map(q=>String(q.numero||'').match(/^(\d+)\/(\d{4})$/)).filter(m=>m&&m[2]===y).map(m=>Number(m[1])); const floor = y==='2026' ? 2 : 0; return `${Math.max(floor,...ns)+1}/${y}`; };
const nextI = () => { const y=year(), ns=DB.invoices.map(i=>String(i.numero||'').match(/^(\d+)\/(\d{4})$/)).filter(m=>m&&m[2]===y).map(m=>Number(m[1])); return `${(ns.length?Math.max(...ns):DB.invoices.filter(i=>String(i.data).startsWith(y)).length)+1}/${y}`; };
/* cancellazioni definitive: solo il titolare (lo impone anche il database). Con il cliente il database cancella tutto quello che gli è collegato */
const legati = id => [['reports','report','report'],['quotes','preventivo','preventivi'],['invoices','fattura','fatture'],['messages','messaggio','messaggi'],['tickets','segnalazione','segnalazioni'],['accessi','accesso all’area clienti','accessi all’area clienti']].map(([t,uno,più])=>[DB[t].filter(x=>x.client_id===id).length,uno,più]).filter(([n])=>n).map(([n,uno,più])=>`${n} ${n===1?uno:più}`).join(', ');
const DEL = {
  clients:{ask:c=>legati(c.id)?`Cancello anche ${legati(c.id)}?`:'Confermi?',ok:c=>`Cliente ${c.nome} cancellato`},
  reports:{ask:()=>'Sparisce anche al cliente: cancello?',ok:()=>'Report cancellato'},
  invoices:{ask:()=>'Sparisce anche al cliente: cancello?',ok:i=>`Fattura ${i.numero} cancellata dal gestionale. Su Fiscozen non cambia niente`},
  messages:{ask:()=>'Sparisce anche al cliente: cancello?',ok:()=>'Messaggio cancellato'}};
const delBtn = (t,id,cls='btn s') => isAdmin()?`<button class="${cls}" type="button" data-a="del" data-t="${t}" data-id="${id}">Cancella</button>`:'';
async function cancella(t, o, visto) {
  if (t==='clients') { await load(['reports','quotes','invoices','messages','tickets','accessi']); if (legati(o.id)!==visto) throw new Error('nel frattempo i dati del cliente sono cambiati: ricontrolla e riprova'); }
  const foto = DB.reports.filter(r=>t==='clients'?r.client_id===o.id:t==='reports'&&r.id===o.id).flatMap(r=>(r.macchine||[]).flatMap(m=>m.p||[])).filter(p=>p&&!p.startsWith('data:'));
  const {data,error}=await sb.from(t).delete().eq('id',o.id).select('id'); if(error) throw error; if(!data.length) throw new Error('non c’è più o non hai il permesso');
  if (foto.length) { const {error}=await sb.storage.from(BUCKET).remove(foto); if(error) console.error(error); } // le foto restano solo come file, nessuno le vede
  if (t==='clients') await load(); else if (t==='invoices') await load(['invoices','fatture_nf']); else await load([t]);
  toast(DEL[t].ok(o));
}
/* risposta_at c'è solo se il cliente ha risposto online: quella risposta (e la firma) lo staff non la tocca.
   Una risposta segnata dallo staff cambia solo lo stato, così il PDF non scrive "Accettato online" */
const qChiuso = q => ['Accettato','Rifiutato'].includes(q.stato);
const qSegna = q => { if (!canWrite()||q.risposta_at) return ''; const b=(k,t)=>`<button class="btn s" data-a="qstato" data-id="${q.id}" data-k="${k}">${t}</button>`;
  return qChiuso(q) ? b('Inviato','Rimetti in attesa') : b('Accettato','Segna accettato')+b('Rifiutato','Segna rifiutato'); };
const qTag = s => `<span class="tag ${s==='Accettato'?'t-ok':s==='Rifiutato'?'t-ko':s==='Inviato'?'t-wa':'t-mu'}">${esc(s)}</span>`;
/* recensioni: la provincia è quella del cliente, non il comune. Le province di REC_PAGINE hanno la loro pagina sul sito */
const PROVINCE = 'Agrigento,Alessandria,Ancona,Aosta,Arezzo,Ascoli Piceno,Asti,Avellino,Bari,Barletta-Andria-Trani,Belluno,Benevento,Bergamo,Biella,Bologna,Bolzano,Brescia,Brindisi,Cagliari,Caltanissetta,Campobasso,Caserta,Catania,Catanzaro,Chieti,Como,Cosenza,Cremona,Crotone,Cuneo,Enna,Fermo,Ferrara,Firenze,Foggia,Forlì-Cesena,Frosinone,Genova,Gorizia,Grosseto,Imperia,Isernia,L’Aquila,La Spezia,Latina,Lecce,Lecco,Livorno,Lodi,Lucca,Macerata,Mantova,Massa-Carrara,Matera,Messina,Milano,Modena,Monza e Brianza,Napoli,Novara,Nuoro,Oristano,Padova,Palermo,Parma,Pavia,Perugia,Pesaro e Urbino,Pescara,Piacenza,Pisa,Pistoia,Pordenone,Potenza,Prato,Ragusa,Ravenna,Reggio Calabria,Reggio Emilia,Rieti,Rimini,Roma,Rovigo,Salerno,Sassari,Savona,Siena,Siracusa,Sondrio,Sud Sardegna,Taranto,Teramo,Terni,Torino,Trapani,Trento,Treviso,Trieste,Udine,Varese,Venezia,Verbano-Cusio-Ossola,Vercelli,Verona,Vibo Valentia,Vicenza,Viterbo'.split(',');
const REC_PAGINE = ['Alessandria','Ancona','Aosta','Arezzo','Ascoli Piceno','Asti','Belluno','Bergamo','Biella','Bologna','Bolzano','Brescia','Como','Cremona','Cuneo','Fermo','Ferrara','Firenze','Forlì-Cesena','Genova','Gorizia','Grosseto','Imperia','La Spezia','Lecco','Livorno','Lodi','Lucca','Macerata','Mantova','Massa-Carrara','Milano','Modena','Monza e Brianza','Novara','Padova','Parma','Pavia','Perugia','Pesaro e Urbino','Piacenza','Pisa','Pistoia','Pordenone','Prato','Ravenna','Reggio Emilia','Rieti','Rimini','Roma','Rovigo','Savona','Siena','Sondrio','Terni','Torino','Trento','Treviso','Trieste','Udine','Varese','Venezia','Verbano-Cusio-Ossola','Vercelli','Verona','Vicenza','Viterbo'];
const recDove = p => REC_PAGINE.includes(p) ? `in home e nella pagina di ${p}` : 'in home';
const recStelle = n => '★'.repeat(n)+'☆'.repeat(5-n);
const recAbbrevia = n => { const w=n.trim().split(/\s+/); return w.length<2||/\.$/.test(w[w.length-1]) ? w.join(' ') : w.slice(0,-1).join(' ')+' '+w[w.length-1][0].toUpperCase()+'.'; };
const recForm = () => ({nome:val('r_nome'),provincia:val('r_prov'),stelle:Number(val('r_st')),testo:val('r_testo').replace(/^[“"]+|[”"]+$/g,'').trim()});
const recAnteprima = () => { const o=recForm(), b=$('#r_ant'); if(b) b.innerHTML=o.testo?`<span style="color:#f5b301;font-size:20px">${recStelle(o.stelle)}</span><strong>“${esc(o.testo)}”</strong><small>${esc([o.nome||'Nome',o.provincia].filter(Boolean).join(', '))} · recensione su Google</small><small>Si vede ${esc(recDove(o.provincia))}</small>`:'<small>Scrivi il testo e qui vedi come viene sul sito.</small>'; };
const staff = () => DB.accessi.filter(a=>a.ruolo!=='cliente');
const G = {
panoramica(){ const {y,nf,mostrato,etichetta}=fatturati(), inc=DB.invoices.filter(i=>i.stato!=='Pagata').reduce((s,i)=>s+Number(i.importo),0);
  const last=new Map(); DB.reports.forEach(r=>{ if(!last.has(r.client_id)||last.get(r.client_id).data<r.data) last.set(r.client_id,r); });
  const nx=[...last.values()].filter(r=>r.prossima).sort((a,b)=>a.prossima<b.prossima?-1:1);
  return `<div class="kpi${isAdmin()?' k5':''}"><div><strong>${DB.clients.length}</strong><span>clienti</span></div><div><strong>${eur(mostrato)}</strong><span>${etichetta}</span></div>${isAdmin()?`<div><strong>${eur(nf)}</strong><span>NF ${y}</span></div>`:''}<div><strong>${eur(inc)}</strong><span>da incassare</span></div><div><strong>${DB.quotes.filter(q=>q.stato==='Inviato').length}</strong><span>preventivi in attesa</span></div></div>${isAdmin()?`<div class="row" style="margin-bottom:16px"><button class="btn s" type="button" data-a="nftot">${conNF?'Togli NF dal fatturato':'Includi NF nel fatturato'}</button><button class="btn s" type="button" data-a="schermo">Modalità fatturati</button></div>`:''}
  <section class="card"><h2>Prossime visite</h2><ul class="list">${nx.map(r=>`<li><div><strong>${fmt(r.prossima)} · ${esc(cName(r.client_id))}</strong><small>dall’ultimo report del ${fmt(r.data)}</small></div>${r.prossima<today()?'<span class="tag t-ko">In ritardo</span>':''}</li>`).join('')||'<li>Nessuna visita in programma.</li>'}</ul></section>
  ${(()=>{ const m={}; DB.clients.forEach(c=>{ const k=c.fonte||'Da chiedere'; m[k]=(m[k]||0)+1; }); const t=DB.clients.length, rows=Object.entries(m).sort((a,b)=>b[1]-a[1]);
    return t?`<section class="card"><h2>Da dove arrivano i clienti</h2><ul class="list">${rows.map(([k,n])=>`<li><span>${esc(k)}</span><strong>${n} · ${Math.round(n/t*100)}%</strong></li>`).join('')}</ul></section>`:''; })()}
  <section class="card"><h2>Da guardare</h2><ul class="list"><li><span>Segnalazioni aperte</span><strong>${DB.tickets.filter(k=>k.stato==='Aperta').length}</strong></li><li><span>Messaggi non letti</span><strong>${DB.messages.filter(m=>m.da==='cliente'&&!m.letto).length}</strong></li><li><span>Preventivi accettati da lavorare</span><strong>${DB.quotes.filter(q=>q.stato==='Accettato').length}</strong></li><li><span>Fatture scadute</span><strong>${DB.invoices.filter(i=>i.stato!=='Pagata'&&i.scadenza&&i.scadenza<today()).length}</strong></li></ul></section>`; },
clienti(){ const f = edit&&edit.t==='c' ? (DB.clients.find(c=>c.id===edit.id)||{id:'',nome:'',referente:'',email:'',telefono:'',indirizzo:'',cap_citta:'',piva:'',cf:'',pacchetto:'Base',fonte:'',fonte_note:''}) : null;
  return `${!isAdmin()?'<div class="note">I clienti li registra e li modifica solo il titolare.</div>':''}<section class="card"><div class="mh"><h2>Clienti</h2>${isAdmin()?'<button class="btn s" data-a="cnew">+ Nuovo cliente</button>':''}</div>
  ${f?`<form class="panel" id="cf"><div class="g2"><div><label for="c_nome">Nome struttura</label><input id="c_nome" value="${esc(f.nome)}" required></div><div><label for="c_ref">Referente</label><input id="c_ref" value="${esc(f.referente)}"></div><div><label for="c_email">Email</label><input id="c_email" type="email" value="${esc(f.email)}"></div><div><label for="c_tel">Telefono</label><input id="c_tel" value="${esc(f.telefono)}"></div><div><label for="c_ind">Indirizzo (via e numero)</label><input id="c_ind" value="${esc(f.indirizzo)}"></div><div><label for="c_cap">CAP, città e provincia</label><input id="c_cap" value="${esc(f.cap_citta)}" placeholder="51100 Pistoia (PT)"></div><div><label for="c_piva">P.IVA</label><input id="c_piva" value="${esc(f.piva)}"></div><div><label for="c_cf">Codice fiscale</label><input id="c_cf" value="${esc(f.cf)}"></div><div><label for="c_pac">Pacchetto</label><select id="c_pac">${sel(['Base','Pro','Premium','Nessuno'].map(x=>[x,x]),f.pacchetto)}</select></div><div><label for="c_fonte">Come ci ha conosciuto</label><select id="c_fonte"><option value="">Da chiedere</option>${sel(FONTI.map(x=>[x,x]),f.fonte)}</select></div><div><label for="c_fnote">Dettaglio (chi, quale annuncio…)</label><input id="c_fnote" value="${esc(f.fonte_note)}" placeholder="es. Lino di DHZ Fitness"></div></div>
  <label style="display:flex;gap:10px;align-items:center;margin-top:14px"><input type="checkbox" id="c_acc" ${f.id&&hasAccess(f)?'checked':''} style="width:24px;min-height:24px">Accesso all’area clienti per questa email</label>
  <div class="row" style="margin-top:12px"><button class="btn p">Salva</button><button class="btn" type="button" data-a="cancel">Annulla</button></div></form>`:''}
  <ul class="list">${DB.clients.map(c=>`<li><div><strong>${esc(c.nome)}</strong><small>${esc(c.referente)} · ${esc(c.email)} · ${esc(c.telefono)}</small><small>${esc(c.indirizzo)} · pacchetto ${esc(c.pacchetto)} · ${c.fonte?'arrivato da '+esc(c.fonte)+(c.fonte_note?' ('+esc(c.fonte_note)+')':''):'<b>fonte da chiedere</b>'}</small></div><div class="row">${isAdmin()?`<span class="tag ${hasAccess(c)?'t-ok':'t-mu'}">${hasAccess(c)?'Area clienti attiva':'Senza accesso'}</span><button class="btn s" data-a="cedit" data-id="${c.id}">Modifica</button>${delBtn('clients',c.id)}`:''}</div></li>`).join('')||'<li>Nessun cliente. Aggiungi il primo.</li>'}</ul></section>`; },
report(){ return `<section class="card"><h2>Report</h2><ul class="list">${DB.reports.map(r=>{const c=count(r);return `<li><div><strong>${fmt(r.data)} · ${esc(cName(r.client_id))}</strong><small>${esc(r.tipo)} · ${r.macchine.length} macchine: ${c.ok} OK, ${c.wa} da guardare, ${c.ko} ferme · ${esc(r.tecnico)}</small></div><div class="row"><button class="btn s" data-a="ropen" data-id="${r.id}">Apri</button><button class="btn s" data-a="rpdf" data-id="${r.id}">PDF</button>${delBtn('reports',r.id)}</div></li>`}).join('')||'<li>Nessun report ancora.</li>'}</ul><div id="rv"></div></section>`; },
preventivi(){ const q=draftQ;
  return `<section class="card"><div class="mh"><h2>Preventivi</h2>${canWrite()?'<div class="row"><button class="btn s" type="button" data-a="qfoto">Da foto o PDF</button><button class="btn s" data-a="qnew">+ Nuovo preventivo</button></div><input type="file" id="qfile" accept="image/*,application/pdf" aria-label="Foto o PDF del preventivo" hidden>':''}</div>
  <p id="qread" role="status" style="margin:0"></p>
  ${q?`<form class="panel" id="qf">${q.foto?fotoHTML(q):''}<div class="g2"><div><label for="q_cli">Cliente</label><select id="q_cli">${sel([...(q.foto&&isAdmin()&&!q.id?[[NEWC,'Nuovo cliente (dalla foto)']]:q.foto&&!q.client_id?[['','Scegli il cliente']]:[]),...DB.clients.map(c=>[c.id,c.nome])],q.client_id)}</select></div><div><label for="q_num">Numero</label><input id="q_num" value="${esc(q.numero)}"></div><div><label for="q_dat">Data</label><input id="q_dat" type="date" value="${esc(q.data)}"></div><div><label for="q_val">Validità (giorni)</label><input id="q_val" type="number" min="1" value="${esc(q.validita||30)}"></div></div>
  <div style="margin-top:12px"><label for="q_ogg">Descrizione in breve (riquadro in alto)</label><textarea id="q_ogg" placeholder="Diagnosi e riparazione di un’ellittica Kettler Cross 4.1 che non si accende.">${esc(q.oggetto)}</textarea></div>
  <h3 style="margin:14px 0 8px">Voci</h3><div class="row" style="font-size:13px;color:var(--mut);margin-bottom:4px"><span style="flex:3 1 220px">Voce</span><span style="flex:1 1 70px">Quantità</span><span style="flex:1 1 70px">Unità</span><span style="flex:1 1 100px">Prezzo unitario €</span><span style="width:70px"></span></div>
  <div id="qv">${q.voci.map((v,i)=>`<div class="row" style="margin-bottom:8px"><input aria-label="Voce" data-qv="${i}" data-k="d" value="${esc(v.d)}" style="flex:3 1 220px"><input aria-label="Quantità" type="number" min="0" step="0.1" data-qv="${i}" data-k="q" value="${v.q}" style="flex:1 1 70px"><select aria-label="Unità" data-qv="${i}" data-k="u" style="flex:1 1 70px">${sel([['',''],['h','ore (h)'],['km','km'],['pz','pezzi'],['gg','giorni']],v.u||'')}</select><input aria-label="Prezzo unitario in euro" type="number" min="0" step="0.01" data-qv="${i}" data-k="p" value="${v.p}" style="flex:1 1 100px"><button class="x" type="button" data-a="qvdel" data-i="${i}">Rimuovi</button></div>`).join('')}</div>
  <div class="row"><button class="btn s" type="button" data-a="qvadd">+ Voce</button><button class="btn s" type="button" data-a="qvstd" data-k="call">+ Diritto di chiamata</button><button class="btn s" type="button" data-a="qvstd" data-k="man">+ Manodopera</button><button class="btn s" type="button" data-a="qvstd" data-k="km">+ Trasferta</button></div>
  <p><strong id="qtot">Totale ${eur(qTot(q))}</strong> <small style="color:var(--mut)">IVA non esposta (forfettario)</small></p>
  <label for="q_nt">Nota sotto il totale</label><textarea id="q_nt">${esc(q.nota_totale)}</textarea>
  <div style="margin-top:12px"><label for="q_cond">Condizioni (una per riga; validità e regime forfettario si aggiungono da sole)</label><textarea id="q_cond" style="min-height:120px">${esc((q.condizioni||[]).join('\n'))}</textarea></div>
  <div style="margin-top:12px"><label for="q_note">Note interne o per il cliente (facoltative)</label><textarea id="q_note">${esc(q.note)}</textarea></div>
  ${q.foto?fattHTML(q):''}
  <div class="row" style="margin-top:12px">${q.foto?'<button class="btn p">Registra tutto</button><button class="btn" data-send="1">Registra e mostra al cliente</button>':'<button class="btn p" data-send="1">Salva e invia al cliente</button><button class="btn">Salva bozza</button>'}<button class="btn" type="button" data-a="qprev">Anteprima</button><button class="btn" type="button" data-a="cancel">Chiudi</button></div><div id="qpv"></div></form>`:''}
  <ul class="list">${DB.quotes.map(q=>`<li><div><strong>${esc(q.numero)} · ${esc(cName(q.client_id))}</strong><small>${fmt(q.data)} · ${eur(qTot(q))}${q.risposta_at?` · risposta online del ${fmtTs(q.risposta_at)}`:qChiuso(q)?' · segnato da GymCare':''}</small></div><div class="row">${qTag(q.stato)}${qSegna(q)}${canWrite()&&!qChiuso(q)?`<button class="btn s" data-a="qedit" data-id="${q.id}">Modifica</button>`:''}<button class="btn s" data-a="qview" data-id="${q.id}">Apri</button><button class="btn s" data-a="qpdf" data-id="${q.id}">PDF</button>${isAdmin()?`<button class="btn s" data-a="qdel" data-id="${q.id}">Cancella</button>`:''}</div></li>`).join('')||'<li>Nessun preventivo.</li>'}</ul><div id="qvw"></div></section>`; },
fatture(){ const nf=edit&&edit.t==='i';
  return `<section class="card"><div class="mh"><h2>Fatture</h2>${canWrite()?'<button class="btn s" data-a="inew">+ Registra fattura</button>':''}</div>
  <div class="note">Le fatture elettroniche si emettono con Fiscozen. Qui le registri per seguire incassi e scadenze, e il cliente ne vede una copia di cortesia.</div>
  ${nf?`<form class="panel" id="if"><div class="g2"><div><label for="i_cli">Cliente</label><select id="i_cli">${sel(DB.clients.map(c=>[c.id,c.nome]),'')}</select></div><div><label for="i_num">Numero</label><input id="i_num" value="${nextI()}" required></div><div><label for="i_dat">Data</label><input id="i_dat" type="date" value="${today()}"></div><div><label for="i_scad">Scadenza</label><input id="i_scad" type="date" value="${addDays(today(),30)}"></div><div><label for="i_desc">Descrizione</label><input id="i_desc" required></div><div><label for="i_imp">Importo (€)</label><input id="i_imp" type="number" step="0.01" min="0" required></div></div>
  ${isAdmin()?'<label style="display:flex;gap:10px;align-items:center;margin-top:14px"><input type="checkbox" id="i_nf" style="width:24px;min-height:24px">NF: contala anche nella voce NF (la vedi solo tu)</label>':''}
  <div class="row" style="margin-top:12px"><button class="btn p">Registra</button><button class="btn" type="button" data-a="cancel">Annulla</button></div></form>`:''}
  <ul class="list">${DB.invoices.map(i=>{const late=i.stato!=='Pagata'&&i.scadenza&&i.scadenza<today();return `<li><div><strong>${esc(i.numero)} · ${esc(cName(i.client_id))}</strong><small>${esc(i.descrizione)} · ${fmt(i.data)} · scade ${fmt(i.scadenza)}</small></div><div class="row"><strong class="num">${eur(i.importo)}</strong>${isAdmin()?`<button class="btn s" data-a="inf" data-id="${i.id}" aria-pressed="${isNF(i)}">${isNF(i)?'NF ✓':'Segna NF'}</button>`:''}<span class="tag ${i.stato==='Pagata'?'t-ok':late?'t-ko':'t-wa'}">${i.stato==='Pagata'?'Pagata':late?'Scaduta':'Da pagare'}</span>${canWrite()&&i.stato!=='Pagata'?`<button class="btn s" data-a="ipaid" data-id="${i.id}">Segna pagata</button>`:''}<button class="btn s" data-a="ipdf" data-id="${i.id}">PDF</button>${delBtn('invoices',i.id)}</div></li>`}).join('')||'<li>Nessuna fattura registrata.</li>'}</ul></section>`; },
messaggi(){ if(!DB.clients.length) return '<section class="card"><h2>Messaggi</h2><p>Nessun cliente ancora.</p></section>';
  const cid = edit&&edit.t==='m' ? edit.id : (DB.messages.filter(m=>m.da==='cliente'&&!m.letto)[0]?.client_id || DB.clients[0].id), th=DB.messages.filter(m=>m.client_id===cid);
  if (canWrite() && th.some(m=>m.da==='cliente'&&!m.letto)) { th.forEach(m=>{ if(m.da==='cliente') m.letto=true; }); sb.from('messages').update({letto:true}).eq('client_id',cid).eq('da','cliente').eq('letto',false).then(({error})=>error&&console.error(error)); }
  return `<section class="card"><h2>Messaggi</h2><div class="sub">${DB.clients.map(c=>{const n=DB.messages.filter(m=>m.client_id===c.id&&m.da==='cliente'&&!m.letto).length;return `<button type="button" data-a="mth" data-id="${c.id}" aria-pressed="${c.id===cid}">${esc(c.nome)}${n?`<span class="badge">${n}</span>`:''}</button>`}).join('')}</div>
  <div class="chat" id="chat">${th.map(m=>`<div class="msg ${m.da==='gymcare'?'me':''}">${esc(m.testo)}<small>${m.da==='gymcare'?'GymCare'+(m.autore?' · '+esc(m.autore):''):esc(cName(m.client_id))} · ${fmtTs(m.created_at)} ${delBtn('messages',m.id,'x')}</small></div>`).join('')||'<p style="color:var(--mut)">Nessun messaggio.</p>'}</div>
  ${canWrite()?`<form id="mf" class="row" data-cli="${cid}"><input id="mt" aria-label="Scrivi un messaggio" placeholder="Scrivi a ${esc(cName(cid))}…" style="flex:1 1 240px" required maxlength="4000"><button class="btn p">Invia</button></form>`:''}</section>`; },
segnalazioni(){ return `<section class="card"><h2>Segnalazioni guasti</h2><ul class="list">${DB.tickets.map(k=>`<li><div><strong>${esc(cName(k.client_id))} · ${esc(k.macchina)}</strong><small>${esc(k.urgenza)} · ${fmtTs(k.created_at)}</small><small>${esc(k.descrizione)}</small></div><div class="row"><span class="tag ${k.stato==='Aperta'?'t-ko':'t-ok'}">${esc(k.stato)}</span>${canWrite()&&k.stato==='Aperta'?`<button class="btn s" data-a="kclose" data-id="${k.id}">Segna risolta</button>`:''}</div></li>`).join('')||'<li>Nessuna segnalazione.</li>'}</ul></section>`; },
recensioni(){ const f = edit&&edit.t==='r' ? (edit.v||DB.recensioni.find(r=>r.id===edit.id)||{nome:'',provincia:'',stelle:5,testo:''}) : null;
  return `<section class="card"><div class="mh"><h2>Recensioni</h2>${recErr?'':'<button class="btn s" type="button" data-a="rnew">+ Nuova recensione</button>'}</div>
  ${recErr?`<div class="note">Le recensioni non si caricano: ${esc(recErr)}</div>`:'<div class="note">Quello che salvi qui va subito sul sito: in home e, se c’è, nella pagina della provincia.</div>'}
  ${f?`<form class="panel" id="rf"><div class="g2"><div><label for="r_nome">Nome del cliente</label><input id="r_nome" value="${esc(f.nome)}" placeholder="Mario Rossi" maxlength="60" autocomplete="off" required><small style="color:var(--mut)">Il cognome diventa l’iniziale: Mario R.</small></div><div><label for="r_prov">Provincia</label><select id="r_prov" required><option value="">Scegli la provincia</option>${sel(PROVINCE.map(p=>[p,p]),f.provincia)}</select><small style="color:var(--mut)">Quella del cliente, non il comune: San Felice sul Panaro è Modena.</small></div><div><label for="r_st">Stelle</label><select id="r_st">${sel([5,4,3,2,1].map(n=>[n,`${recStelle(n)} (${n})`]),f.stelle)}</select></div></div>
  <div style="margin-top:12px"><label for="r_testo">Testo, parola per parola da Google</label><textarea id="r_testo" style="min-height:120px" maxlength="2000" required>${esc(f.testo)}</textarea></div>
  <div id="r_ant" class="recant" aria-live="polite"></div>
  <div class="row" style="margin-top:12px"><button class="btn p">${edit.id?'Salva modifiche':'Pubblica sul sito'}</button><button class="btn" type="button" data-a="cancel">Annulla</button></div></form>`:''}
  <ul class="list">${DB.recensioni.map(r=>`<li><div style="flex:1 1 260px"><strong>${esc(r.nome)}, ${esc(r.provincia)}</strong> <span style="color:#f5b301" role="img" aria-label="${r.stelle} stelle su 5">${recStelle(r.stelle)}</span><small>“${esc(r.testo)}”</small><small>Si vede ${esc(recDove(r.provincia))}</small></div><div class="row"><button class="btn s" type="button" data-a="redit" data-id="${r.id}">Modifica</button><button class="btn s" type="button" data-a="rdel" data-id="${r.id}">Cancella</button></div></li>`).join('')||(recErr?'':'<li>Nessuna recensione.</li>')}</ul></section>`; },
firma(){ const im=DB.imp||{}, m=sigMode;
  return `<section class="card"><h2>La tua firma</h2><p style="margin-top:0;color:var(--mut)">Va in automatico su ogni preventivo, nello spazio “Per GymCare”. Puoi disegnarla, caricarne una foto o scriverla con un carattere a mano.</p>
  <div class="sigprev">${im.firma?`<img src="${im.firma}" alt="Firma attuale">`:'<span style="color:var(--mut)">Nessuna firma salvata</span>'}<div>${esc(im.firma_nome)}${im.firma_ruolo?' · '+esc(im.firma_ruolo):''}</div></div>
  <div class="sub" style="margin-top:16px">${[['draw','Disegna'],['upload','Carica immagine'],['type','Scrivi']].map(([k,l])=>`<button type="button" data-a="sigm" data-id="${k}" aria-pressed="${m===k}">${l}</button>`).join('')}</div>
  ${m==='draw'?`<canvas id="sigpad" class="sigpad" aria-label="Disegna qui la tua firma"></canvas><div class="row"><button class="x" type="button" data-a="sigclr">Cancella</button><span style="font-size:14px;color:var(--mut)">Con il dito dal telefono viene meglio.</span></div>`:''}
  ${m==='upload'?`<label class="btn s" for="sigfile" style="margin:0">Scegli la foto della firma</label><input id="sigfile" type="file" accept="image/png,image/jpeg,image/webp" style="position:absolute;opacity:0;width:1px;height:1px"><p style="font-size:14px;color:var(--mut)">Firma con penna nera su un foglio bianco e fai una foto dritta: lo sfondo bianco viene tolto da solo.</p>`:''}
  ${m==='type'?`<div class="g2"><div><label for="sigtxt">Testo della firma</label><input id="sigtxt" value="${esc(sigTyped.t)}"></div><div><label for="sigfont">Stile</label><select id="sigfont">${sel(SIG_FONTS,sigTyped.f)}</select></div></div><div class="row" style="margin-top:10px">${[['#0e0f14','Nero'],['#123a8c','Blu']].map(([c,l])=>`<label style="display:flex;gap:6px;align-items:center;margin:0"><input type="radio" name="sigcol" value="${c}" ${sigTyped.c===c?'checked':''} style="width:20px;min-height:20px">${l}</label>`).join('')}</div>`:''}
  <div id="signew" class="sigprev" style="margin-top:12px">${sigNew?`<img src="${sigNew}" alt="Nuova firma">`:'<span style="color:var(--mut)">Anteprima della nuova firma</span>'}</div>
  <div class="g2" style="margin-top:12px"><div><label for="signome">Nome sotto la firma</label><input id="signome" value="${esc(im.firma_nome)}"></div><div><label for="sigruolo">Ruolo</label><input id="sigruolo" value="${esc(im.firma_ruolo)}"></div></div>
  <label style="display:flex;gap:10px;align-items:center;margin-top:12px"><input type="checkbox" id="sigauto" ${im.firma_auto?'checked':''} style="width:24px;min-height:24px">Metti la firma in automatico su tutti i preventivi</label>
  <div class="row" style="margin-top:12px"><button class="btn p" type="button" data-a="sigsave">Salva</button>${m==='draw'?'<button class="btn" type="button" data-a="sigusedraw">Usa il disegno</button>':''}${im.firma?'<button class="btn" type="button" data-a="sigdel">Togli la firma</button>':''}</div>
  <p style="font-size:13px;color:var(--mut)">È una firma elettronica semplice: ha lo stesso valore della tua firma su un PDF mandato per email. Per gli atti che chiedono la firma digitale qualificata serve un kit apposito.</p></section>`; },
utenti(){ const f = edit&&edit.t==='u' ? (DB.accessi.find(u=>u.email===edit.id)||{email:'',nome:'',ruolo:'report'}) : null;
  return `<section class="card"><div class="mh"><h2>Tecnici e accessi</h2><button class="btn s" data-a="unew">+ Aggiungi tecnico</button></div>
  <div class="note">Solo tu decidi chi entra. I clienti li registri solo tu. <b>Modifica</b>: report, preventivi, fatture, messaggi. <b>Sola lettura</b>: vede tutto senza cambiare niente. <b>Solo report</b>: compila i report. Il tecnico entra dall’indirizzo gymcarebfa.com/area-clienti con l’email che inserisci qui.</div>
  ${f?`<form class="panel" id="uf"><div class="g2"><div><label for="u_nome">Nome</label><input id="u_nome" value="${esc(f.nome)}" required></div><div><label for="u_email">Email</label><input id="u_email" type="email" value="${esc(f.email)}" ${f.email?'readonly':''} required></div><div><label for="u_acc">Accesso</label><select id="u_acc">${sel(Object.entries(ACC).filter(([k])=>k!=='admin'),f.ruolo)}</select></div></div>
  <div class="row" style="margin-top:12px"><button class="btn p">Salva</button><button class="btn" type="button" data-a="cancel">Annulla</button>${f.email?`<button class="btn" type="button" data-a="udel" data-id="${esc(f.email)}">Togli l’accesso</button>`:''}</div></form>`:''}
  <ul class="list">${staff().map(u=>`<li><div><strong>${esc(u.nome)}</strong><small>${esc(u.email)}</small></div><div class="row"><span class="tag ${u.ruolo==='admin'?'t-ok':u.ruolo==='modifica'?'t-wa':'t-mu'}">${ACC[u.ruolo]}</span>${u.ruolo!=='admin'?`<button class="btn s" data-a="uedit" data-id="${esc(u.email)}">Cambia</button>`:''}</div></li>`).join('')}</ul></section>`; }
};
const LBL = {panoramica:'Panoramica',clienti:'Clienti',report:'Report',preventivi:'Preventivi',fatture:'Fatture',messaggi:'Messaggi',segnalazioni:'Segnalazioni',utenti:'Tecnici e accessi',firma:'Firma',recensioni:'Recensioni'};
const SOLO_TITOLARE = ['utenti','firma','recensioni'];
/* modalità fatturati: un solo numero a schermo intero, per i display grandi (solo titolare) */
let sch=null;
const drawSchermo = () => { if(!sch) return; const f=fatturati(), nf=sch.v==='nf', n=eur(nf?f.nf:f.mostrato);
  const num=sch.el.querySelector('.sch-n'); num.textContent=n; num.style.setProperty('--n',n.length);
  sch.el.querySelector('.sch-l').innerHTML = nf?`NF ${f.y}`:f.etichetta;
  sch.el.querySelector('.sch-t').textContent = `Aggiornato alle ${sch.ora}`;
  sch.el.querySelectorAll('[data-s]').forEach(b=>{ b.setAttribute('aria-pressed',b.dataset.s===sch.v); b.textContent=b.dataset.s==='nf'?`NF ${f.y}`:`Fatturato ${f.y}`; }); };
const oraOra = () => new Date().toTimeString().slice(0,5);
const chiudiSchermo = () => { if(!sch) return; const x=sch; sch=null; clearInterval(x.giro); clearTimeout(x.fermo); x.stop.abort(); x.lock?.release().catch(()=>{});
  if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  x.el.remove(); x.sotto.forEach(e=>e.inert=false); document.documentElement.style.overflow=''; if(!$('#v-gestionale').hidden) drawG(); $('[data-a=schermo]')?.focus(); };
const apriSchermo = () => { if(sch||!isAdmin()) return; const el=document.createElement('div'), stop=new AbortController(), on={signal:stop.signal};
  el.className='schermo'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','Modalità fatturati');
  el.innerHTML='<div class="sch-c"><div class="sch-l"></div><div class="sch-n"></div></div><div class="sch-b"><button type="button" data-s="fat"></button><button type="button" data-s="nf"></button><span class="sch-t"></span><button type="button" data-s-esci>Esci</button></div>';
  let v='fat'; try { if(localStorage.getItem('gc_schermo')==='nf') v='nf'; } catch(_){}
  const sotto=[...document.body.children].filter(e=>!e.inert); sotto.forEach(e=>e.inert=true); document.body.append(el); document.documentElement.style.overflow='hidden';
  sch={el,stop,sotto,v,ora:oraOra()}; drawSchermo(); el.querySelector(`[data-s=${v}]`).focus();
  // i comandi spariscono dopo 4 secondi fermi e tornano appena si muove o si tocca qualcosa
  const mosso=()=>{ if(!sch) return; el.classList.remove('fermo'); clearTimeout(sch.fermo); sch.fermo=setTimeout(()=>el.classList.add('fermo'),4000); };
  ['pointermove','pointerdown','keydown'].forEach(t=>document.addEventListener(t,mosso,on)); mosso();
  el.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.s===undefined){ chiudiSchermo(); return; } sch.v=b.dataset.s; try{localStorage.setItem('gc_schermo',sch.v)}catch(_){} drawSchermo(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') chiudiSchermo(); },on);
  let intero=false; document.addEventListener('fullscreenchange',()=>{ if(document.fullscreenElement) intero=true; else if(intero) chiudiSchermo(); },on);
  document.documentElement.requestFullscreen?.().catch(()=>{}); // su iPhone non c'è: il riquadro copre comunque la pagina
  const sveglio=async()=>{ try { const l=await navigator.wakeLock?.request('screen'); if(l){ if(sch?.el===el) sch.lock=l; else l.release(); } } catch(_){} }; sveglio();
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) sveglio(); },on);
  sch.giro=setInterval(async()=>{ try { await load(['invoices','fatture_nf']); if(sch?.el===el) { sch.ora=oraOra(); drawSchermo(); } } catch(e) { console.error(e); } },60000); };
const drawG = () => { const v=$('#v-gestionale'); if (SOLO_TITOLARE.includes(gTab)&&!isAdmin()) gTab='panoramica';
  const unread=DB.messages.filter(m=>m.da==='cliente'&&!m.letto).length, open=DB.tickets.filter(k=>k.stato==='Aperta').length;
  v.innerHTML = `${role()==='lettura'?'<div class="note">Accesso in sola lettura: vedi tutto, ma non puoi modificare.</div>':''}<div class="sub" role="toolbar" aria-label="Sezioni del gestionale">${Object.keys(G).filter(k=>!SOLO_TITOLARE.includes(k)||isAdmin()).map(k=>`<button type="button" data-g="${k}" aria-pressed="${k===gTab}">${LBL[k]}${k==='messaggi'&&unread?`<span class="badge">${unread}</span>`:''}${k==='segnalazioni'&&open?`<span class="badge">${open}</span>`:''}</button>`).join('')}</div>${G[gTab]()}`;
  const ch=$('#chat'); if (ch) ch.scrollTop=ch.scrollHeight;
  if (gTab==='firma' && sigMode==='draw' && $('#sigpad')) sigPadG=makePad($('#sigpad'));
  if (gTab==='firma' && sigMode==='type') renderTyped();
  if (gTab==='recensioni') recAnteprima(); };
const renderTyped = async () => { sigTyped={t:val('sigtxt')||sigTyped.t, f:val('sigfont')||sigTyped.f, c:document.querySelector('input[name=sigcol]:checked')?.value||sigTyped.c}; if(!sigTyped.t) return; sigNew=await typedSig(sigTyped.t,sigTyped.f,sigTyped.c); const b=$('#signew'); if(b) b.innerHTML=`<img src="${sigNew}" alt="Nuova firma">`; };
const V = $('#v-gestionale');
const busy = async (fn) => { try { await fn(); } catch (e) { fail(e); } drawG(); };
V.addEventListener('click', e => { const b=e.target.closest('button'); if(!b) return;
  if (b.dataset.g) { gTab=b.dataset.g; edit=null; draftQ=null; drawG(); return; }
  const a=b.dataset.a, id=b.dataset.id; if(!a) return;
  const find = t => DB[t].find(o=>o.id===id);
  if (a==='cancel') { edit=null; draftQ=null; }
  if (a==='cnew') edit={t:'c',id:''}; if (a==='cedit') edit={t:'c',id};
  if (a==='ropen') { const r=find('reports'); signed(r.macchine.flatMap(m=>m.p||[])).then(map=>{ $('#rv').innerHTML=docHTML(r,map); $('#rv').scrollIntoView({behavior:'smooth'}); }); return; }
  if (a==='rpdf') { pdfReport(find('reports')); return; }
  if (a==='qnew') { if(!DB.clients.length){toast('Prima registra un cliente');return} draftQ={id:null,client_id:DB.clients[0].id,numero:nextQ(),data:today(),validita:30,oggetto:'',voci:[{d:'Diritto di chiamata',q:1,u:'',p:30},{d:'Manodopera',q:1,u:'h',p:42.7}],nota_totale:Q_NOTA,condizioni:Q_COND.slice(),note:''}; }
  if (a==='qedit') { const q=find('quotes'); draftQ=JSON.parse(JSON.stringify(q)); if(!draftQ.condizioni?.length) draftQ.condizioni=Q_COND.slice(); }
  if (a==='qfoto') { $('#qfile').click(); return; }
  if (a==='qpdf') { pdfQuote(find('quotes')); return; }
  if (a==='qdel') { const q=find('quotes');
    if (!b.dataset.sure) { b.dataset.sure='1'; b.textContent=q.stato==='Accettato'?'È già accettato: cancello?':q.stato==='Inviato'?'Sparisce anche al cliente: cancello?':'Confermi?'; setTimeout(()=>{ delete b.dataset.sure; b.textContent='Cancella'; },5000); return; }
    b.disabled=true; snapQ();
    return busy(async()=>{ const {data,error}=await sb.from('quotes').delete().eq('id',id).select('id'); if(error) throw error; if(!data.length) throw new Error('il preventivo non c’è più o non hai il permesso'); DB.quotes=DB.quotes.filter(x=>x.id!==id); if(draftQ?.id===id) draftQ=null; toast(`Preventivo ${q.numero} cancellato`); }); }
  if (a==='qstato') { const q=find('quotes'), k=b.dataset.k; if (draftQ?.id===id) { toast('Prima salva o chiudi la modifica di questo preventivo'); return; }
    if (q.stato==='Bozza'&&!b.dataset.sure) { const t=b.textContent; b.dataset.sure='1'; b.textContent='Lo vedrà anche il cliente: confermi?'; setTimeout(()=>{ delete b.dataset.sure; b.textContent=t; },5000); return; }
    b.disabled=true; snapQ();
    return busy(async()=>{ const {data,error}=await sb.from('quotes').update({stato:k}).eq('id',id).eq('stato',q.stato).is('risposta_at',null).select('id'); if(error) throw error; await load(['quotes']); if(!data.length) throw new Error('nel frattempo il preventivo è cambiato: ricontrolla lo stato');
      toast(k==='Inviato'?`Preventivo ${q.numero} di nuovo in attesa`:`Preventivo ${q.numero} segnato come ${k.toLowerCase()}`); }); }
  if (a==='del') { const t=b.dataset.t, o=find(t); if (edit&&edit.t!=='m') { toast('Prima salva o annulla il modulo aperto'); return; }
    if (!b.dataset.sure) { b.dataset.sure='1'; b.dataset.visto=t==='clients'?legati(id):''; b.textContent=DEL[t].ask(o); setTimeout(()=>{ delete b.dataset.sure; b.textContent='Cancella'; },5000); return; }
    b.disabled=true; const testo=val('mt'), chat=$('#mf')?.dataset.cli; if (chat) edit={t:'m',id:chat};
    return busy(()=>cancella(t,o,b.dataset.visto)).then(()=>{ if(testo&&$('#mt')) $('#mt').value=testo; }); }
  if (a==='qvadd') draftQ.voci.push({d:'',q:1,p:0});
  if (a==='qvdel') draftQ.voci.splice(b.dataset.i,1);
  if (a==='qvstd') { const cl=DB.clients.find(c=>c.id===val('q_cli')); draftQ.voci.push(b.dataset.k==='call'?{d:'Diritto di chiamata',q:1,u:'',p:30}:b.dataset.k==='man'?{d:'Manodopera',q:1,u:'h',p:42.7}:{d:`Trasferta Pistoia – ${cl?.cap_citta?cl.cap_citta.replace(/^\d{5}\s*/,'').replace(/\s*\(.*\)$/,''):'cliente'} (andata e ritorno)`,q:0,u:'km',p:0.6}); }
  if (a==='qprev') { snapQ(); $('#qpv').innerHTML=`<div class="qwrap">${quoteHTML(draftQ)}</div>`; $('#qpv').scrollIntoView({behavior:'smooth'}); return; }
  if (a==='qview') { $('#qvw').innerHTML=`<div class="qwrap">${quoteHTML(find('quotes'))}</div>`; $('#qvw').scrollIntoView({behavior:'smooth'}); return; }
  if (a==='inew') { if(!DB.clients.length){toast('Prima registra un cliente');return} edit={t:'i'}; }
  if (a==='ipaid') return busy(async()=>{ const {error}=await sb.from('invoices').update({stato:'Pagata'}).eq('id',id); if(error) throw error; find('invoices').stato='Pagata'; toast('Fattura segnata come pagata'); });
  if (a==='schermo') { apriSchermo(); return; }
  if (a==='nftot') { conNF=!conNF; try { localStorage.setItem('gc_con_nf',conNF?'1':'0'); } catch(_){} }
  if (a==='inf') { b.disabled=true; return busy(async()=>{ const on=isNF({id}); const {error}=on?await sb.from('fatture_nf').delete().eq('invoice_id',id):await sb.from('fatture_nf').insert({invoice_id:id}); if(error) throw error; await load(['fatture_nf']); toast(on?'Tolta dalle NF':'Segnata NF'); }); }
  if (a==='ipdf') { pdfInvoice(find('invoices')); return; }
  if (a==='mth') edit={t:'m',id};
  if (a==='sigm') { sigMode=id; sigNew=''; }
  if (a==='sigclr') { sigPadG?.clear(); return; }
  if (a==='sigusedraw') { sigNew=sigPadG?.data()||''; if(!sigNew){toast('Disegna prima la firma');return} $('#signew').innerHTML=`<img src="${sigNew}" alt="Nuova firma">`; return; }
  if (a==='sigsave') return busy(async()=>{ if(sigMode==='draw'&&!sigNew&&sigPadG?.used()) sigNew=sigPadG.data(); const upd={firma_nome:val('signome'),firma_ruolo:val('sigruolo'),firma_auto:$('#sigauto').checked,updated_at:new Date().toISOString()}; if(sigNew) upd.firma=sigNew; const {data,error}=await sb.from('impostazioni').update(upd).eq('id',1).select().single(); if(error) throw error; DB.imp=data; sigNew=''; toast('Firma salvata: da ora compare sui preventivi'); });
  if (a==='sigdel') return busy(async()=>{ const {data,error}=await sb.from('impostazioni').update({firma:''}).eq('id',1).select().single(); if(error) throw error; DB.imp=data; toast('Firma tolta'); });
  if (a==='kclose') return busy(async()=>{ const {error}=await sb.from('tickets').update({stato:'Risolta'}).eq('id',id); if(error) throw error; find('tickets').stato='Risolta'; toast('Segnalazione chiusa'); });
  if (a==='rnew') edit={t:'r',id:''}; if (a==='redit') edit={t:'r',id};
  if (a==='rdel') {
    if (!b.dataset.sure) { b.dataset.sure='1'; b.textContent='Sparisce dal sito: cancello?'; setTimeout(()=>{ delete b.dataset.sure; b.textContent='Cancella'; },5000); return; }
    b.disabled=true; if(edit?.t==='r'&&$('#rf')) edit.v=recForm();
    return busy(async()=>{ const {data,error}=await sb.from('recensioni').delete().eq('id',id).select('id'); if(error) throw error; if(!data.length) throw new Error('la recensione non c’è più o non hai il permesso'); DB.recensioni=DB.recensioni.filter(r=>r.id!==id); if(edit?.id===id) edit=null; toast('Recensione tolta dal sito'); }); }
  if (a==='unew') edit={t:'u',id:''}; if (a==='uedit') edit={t:'u',id};
  if (a==='udel') return busy(async()=>{ const {error}=await sb.from('accessi').delete().eq('email',id); if(error) throw error; DB.accessi=DB.accessi.filter(u=>u.email!==id); edit=null; toast('Accesso tolto'); });
  drawG(); });
const qvSet = t => { draftQ.voci[t.dataset.qv][t.dataset.k] = (t.dataset.k==='d'||t.dataset.k==='u') ? t.value : Number(t.value); };
V.addEventListener('change', async e => { const t=e.target; if (t.dataset.qv!==undefined&&draftQ) qvSet(t);
  if (t.id==='sigfile'&&t.files[0]) { try { sigNew=await importedSig(t.files[0]); $('#signew').innerHTML=sigNew?`<img src="${sigNew}" alt="Nuova firma">`:'Immagine non valida: prova con una foto più chiara'; } catch(err){ fail(err,'Immagine non leggibile'); } }
  if (t.id==='sigfont'||t.name==='sigcol') renderTyped(); });
V.addEventListener('input', e => { if (e.target.id==='sigtxt') { clearTimeout(renderTyped.h); renderTyped.h=setTimeout(renderTyped,250); } });
V.addEventListener('input', e => { const t=e.target; if (t.dataset.qv===undefined||!draftQ) return; qvSet(t); $('#qtot').textContent='Totale '+eur(qTot(draftQ)); });
V.addEventListener('change', async e => { const t=e.target;
  if (t.id==='q_cli'&&draftQ?.foto) { snapQ(); drawG(); return; }
  if (t.id==='fi_on') { $('#fi_box').hidden=!t.checked; return; }
  if (t.id!=='qfile'||!t.files[0]) return; const file=t.files[0], b=V.querySelector('[data-a=qfoto]'); t.value=''; b.disabled=true;
  try { await readQuote(file); if (gTab==='preventivi') { drawG(); $('#qf')?.scrollIntoView({behavior:'smooth'}); } } catch(err) { fail(err,'Lettura non riuscita'); const r=$('#qread'); if(r) r.textContent='Lettura non riuscita: '+err.message+'.'; } finally { b.disabled=false; } });
V.addEventListener('submit', e => { e.preventDefault(); const id=e.target.id, btn=e.submitter; if(btn) btn.disabled=true;
  busy(async () => {
    if (id==='cf') {
      const o={nome:val('c_nome'),referente:val('c_ref'),email:val('c_email').toLowerCase(),telefono:val('c_tel'),indirizzo:val('c_ind'),cap_citta:val('c_cap'),piva:val('c_piva'),cf:val('c_cf').toUpperCase(),pacchetto:val('c_pac'),fonte:val('c_fonte'),fonte_note:val('c_fnote')};
      const want=$('#c_acc').checked; let c;
      if (edit.id) { const {data,error}=await sb.from('clients').update(o).eq('id',edit.id).select().single(); if(error) throw error; c=data; DB.clients=DB.clients.map(x=>x.id===c.id?c:x); }
      else { const {data,error}=await sb.from('clients').insert(o).select().single(); if(error) throw error; c=data; DB.clients.push(c); DB.clients.sort((a,b)=>a.nome.localeCompare(b.nome)); }
      const had=DB.accessi.find(a=>a.ruolo==='cliente'&&a.client_id===c.id);
      if (want) { if(!c.email) throw new Error('per dare l’accesso serve l’email del cliente');
        if (had && had.email!==c.email) { await sb.from('accessi').delete().eq('email',had.email); }
        if (!had || had.email!==c.email) { const {error}=await sb.from('accessi').upsert({email:c.email,nome:c.referente||c.nome,ruolo:'cliente',client_id:c.id}); if(error) throw error; }
        toast(had?'Cliente salvato':'Accesso attivo: il cliente entra da gymcarebfa.com/area-clienti con '+c.email);
      } else { if (had) { const {error}=await sb.from('accessi').delete().eq('email',had.email); if(error) throw error; } toast('Cliente salvato'); }
      await load(['accessi']); edit=null;
    }
    if (id==='qf') {
      const send=btn?.dataset.send, foto=draftQ.foto; snapQ(); const done=foto?[await saveFotoClient()]:[]; const rec={client_id:draftQ.client_id,numero:draftQ.numero,data:draftQ.data,validita:draftQ.validita,oggetto:draftQ.oggetto,nota_totale:draftQ.nota_totale,condizioni:draftQ.condizioni,note:draftQ.note,voci:draftQ.voci.filter(v=>String(v.d).trim()),stato:send?'Inviato':'Bozza'};
      if (draftQ.id) { const {error}=await sb.from('quotes').update(rec).eq('id',draftQ.id); if(error) throw error; } else { const {data,error}=await sb.from('quotes').insert(rec).select('id').single(); if(error) throw error; draftQ.id=data.id; }
      if (foto?.fattura.on) { const i=foto.fattura; if(!i.numero) throw new Error('scrivi il numero della fattura'); const {error}=await sb.from('invoices').insert({client_id:rec.client_id,numero:i.numero,data:i.data||today(),scadenza:i.scadenza||null,descrizione:`Preventivo ${rec.numero}${foto.macchina?' · '+foto.macchina:''}`,importo:i.importo===''?Math.round(qTot(rec)*100)/100:Number(i.importo)}); if(error) throw error; await load(['invoices']); done.push('fattura'); }
      await load(['quotes']); draftQ=null; toast(foto?`Registrato: ${['preventivo '+rec.numero,...done.filter(Boolean)].join(', ')}${send?'. Il cliente lo vede nella sua area':''}`:send?'Preventivo inviato: il cliente lo vede nella sua area':'Bozza salvata');
    }
    if (id==='if') { const nf=$('#i_nf')?.checked; const {data:inv,error}=await sb.from('invoices').insert({client_id:val('i_cli'),numero:val('i_num'),data:val('i_dat'),scadenza:val('i_scad')||null,descrizione:val('i_desc'),importo:Number(val('i_imp'))}).select('id').single(); if(error) throw error; edit=null; const mark=nf?await sb.from('fatture_nf').insert({invoice_id:inv.id}):{}; await load(['invoices','fatture_nf']); if(mark.error) throw new Error('fattura registrata, ma non segnata NF. Usa “Segna NF” nell’elenco'); toast(nf?'Fattura registrata e segnata NF':'Fattura registrata'); }
    if (id==='mf') { const cli=e.target.dataset.cli; const {error}=await sb.from('messages').insert({client_id:cli,da:'gymcare',autore:ME.nome,testo:val('mt'),letto:true}); if(error) throw error; await load(['messages']); edit={t:'m',id:cli}; }
    if (id==='rf') { const o=recForm(); edit.v=o; if(!o.nome||!o.testo) throw new Error('scrivi nome e testo');
      const {data,error}=edit.id?await sb.from('recensioni').update(o).eq('id',edit.id).select('id'):await sb.from('recensioni').insert(o).select('id'); if(error) throw error; if(!data.length) throw new Error('la recensione non c’è più o non hai il permesso');
      edit=null; await load(['recensioni']); toast(`Recensione online: si vede ${recDove(o.provincia)}`); }
    if (id==='uf') { const o={email:val('u_email').toLowerCase(),nome:val('u_nome'),ruolo:val('u_acc'),client_id:null}; const {error}=await sb.from('accessi').upsert(o); if(error) throw error; await load(['accessi']); edit=null; toast(`${o.nome}: ${ACC[o.ruolo]}. Entra da gymcarebfa.com/area-clienti con ${o.email}`); }
  }); });

V.addEventListener('input', e => { if (e.target.closest('#rf')) recAnteprima(); });
/* il cognome si abbrevia una volta sola: se poi lo riscrivi a mano resta come vuoi tu */
V.addEventListener('change', e => { if (e.target.id==='r_nome'&&edit&&!edit.abb) { const n=recAbbrevia(e.target.value); if(n!==e.target.value.trim()) edit.abb=true; e.target.value=n; } if (e.target.closest('#rf')) recAnteprima(); });

/* ---------- area cliente ---------- */
let cTab='panoramica', cMap={}, accMode='draw', accPad=null;
const confirmBox = b => { if (b.dataset.sure) return true; b.dataset.sure='1'; b.textContent='Confermi il rifiuto?'; setTimeout(()=>{ delete b.dataset.sure; b.textContent='Rifiuta'; },4000); return false; };
const CT = {panoramica:'Panoramica',macchine:'Macchine',preventivi:'Preventivi',fatture:'Fatture',messaggi:'Messaggi',guasto:'Segnala un guasto'};
const drawC = () => { const c=DB.clients[0]; if(!c){ $('#dash').innerHTML='<section class="card"><p>Scheda cliente non trovata. Scrivi a GymCare.</p></section>'; return; }
  const rs=DB.reports, mm=new Map(); [...rs].reverse().forEach(r=>r.macchine.forEach(m=>mm.set(m.n,{...m,data:r.data}))); const n={ok:0,wa:0,ko:0}; mm.forEach(m=>n[m.s]++);
  const qs=DB.quotes, is=DB.invoices, ms=DB.messages, wait=qs.filter(q=>q.stato==='Inviato').length, due=is.filter(i=>i.stato!=='Pagata');
  const body = {
  panoramica:()=>`<div class="kpi"><div><strong>${mm.size}</strong><span>macchine seguite</span></div><div><strong style="color:var(--ok)">${n.ok}</strong><span>OK</span></div><div><strong style="color:var(--warn)">${n.wa}</strong><span>da tenere d’occhio</span></div><div><strong style="color:var(--bad)">${n.ko}</strong><span>ferme</span></div></div>
   ${wait?`<div class="note">Hai ${wait===1?'un preventivo':wait+' preventivi'} da approvare. <button class="x" type="button" data-c="preventivi">Vedi</button></div>`:''}${due.length?`<div class="note">Fatture da pagare: ${eur(due.reduce((s,i)=>s+Number(i.importo),0))}. <button class="x" type="button" data-c="fatture">Vedi</button></div>`:''}
   <section class="card"><h2>Storico interventi</h2><ul class="list">${rs.map(r=>`<li><div><strong>${fmt(r.data)} · ${esc(r.tipo)}</strong><small>${r.macchine.length} macchine · tecnico ${esc(r.tecnico)}</small></div><div class="row"><button class="btn s" data-open="${r.id}">Apri</button><button class="btn s" data-rp="${r.id}">PDF</button></div></li>`).join('')||'<li>Nessun intervento ancora.</li>'}</ul><div id="crv"></div></section>
   <section class="card"><h2>Documenti</h2><ul class="list"><li><div><strong>Contratto di manutenzione ${esc(c.pacchetto)}</strong><small><a href="/contratti.html" style="text-decoration:underline">Leggi le condizioni</a></small></div></li></ul></section>`,
  macchine:()=>`<section class="card"><h2>Le tue macchine</h2><ul class="list">${[...mm.values()].map(m=>`<li><div><strong>${esc(m.n)}</strong><small>${esc(m.m)} · controllata il ${fmt(m.data)}</small>${m.no?`<small>${esc(m.no)}</small>`:''}</div><span class="tag ${ST[m.s][1]}">${ST[m.s][0]}</span></li>`).join('')||'<li>Le macchine compaiono dopo il primo intervento.</li>'}</ul></section>`,
  preventivi:()=>`<section class="card"><h2>Preventivi</h2><ul class="list">${qs.map(q=>`<li><div><strong>${esc(q.numero)} · ${eur(qTot(q))}</strong><small>${fmt(q.data)} · ${(q.voci||[]).map(v=>esc(v.d)).join(', ')}</small>${q.note?`<small>${esc(q.note)}</small>`:''}</div><div class="row">${qTag(q.stato)}${q.stato==='Inviato'?`<button class="btn s p" data-qa="${q.id}">Accetta</button><button class="btn s" data-qr="${q.id}">Rifiuta</button>`:''}<button class="btn s" data-qo="${q.id}">Apri</button><button class="btn s" data-qp="${q.id}">PDF</button></div></li>`).join('')||'<li>Nessun preventivo.</li>'}</ul><div id="cqv"></div></section>`,
  fatture:()=>`<section class="card"><h2>Fatture</h2><ul class="list">${is.map(i=>`<li><div><strong>Fattura ${esc(i.numero)}</strong><small>${esc(i.descrizione)} · ${fmt(i.data)} · scade ${fmt(i.scadenza)}</small></div><div class="row"><strong class="num">${eur(i.importo)}</strong><span class="tag ${i.stato==='Pagata'?'t-ok':'t-wa'}">${esc(i.stato)}</span><button class="btn s" data-ip="${i.id}">PDF</button></div></li>`).join('')||'<li>Nessuna fattura.</li>'}</ul><p style="color:var(--mut);font-size:14px">Copie di cortesia. La fattura elettronica valida arriva nel tuo cassetto fiscale tramite SdI.</p></section>`,
  messaggi:()=>`<section class="card"><h2>Messaggi con GymCare</h2><div class="chat" id="chat">${ms.map(m=>`<div class="msg ${m.da==='cliente'?'me':''}">${esc(m.testo)}<small>${m.da==='cliente'?'Tu':'GymCare'} · ${fmtTs(m.created_at)}</small></div>`).join('')||'<p style="color:var(--mut)">Scrivici qui per qualsiasi cosa.</p>'}</div><form id="cmf" class="row"><input id="cmt" aria-label="Scrivi un messaggio" placeholder="Scrivi a GymCare…" style="flex:1 1 240px" required maxlength="4000"><button class="btn p">Invia</button></form></section>`,
  guasto:()=>`<section class="card"><h2>Segnala un guasto</h2><form id="gf"><div class="g2"><div><label for="gm">Macchina</label><select id="gm">${[...mm.keys()].map(x=>`<option>${esc(x)}</option>`).join('')}<option>Altra macchina</option></select></div><div><label for="gu">Urgenza</label><select id="gu"><option>Macchina ferma</option><option>Funziona ma con problemi</option><option>Non urgente</option></select></div></div><div style="margin-top:12px"><label for="gd">Cosa succede?</label><textarea id="gd" required maxlength="2000"></textarea></div><button class="btn p" style="margin-top:12px">Invia segnalazione</button></form><p style="font-size:14px;color:var(--mut)">Se la macchina è ferma, chiama anche il 388 305 3433.</p></section>`};
  const last=rs[0];
  $('#dash').innerHTML = `<div class="hero"><h2>${esc(c.nome)}</h2><p>Contratto ${esc(c.pacchetto)}${last?.prossima?' · prossima visita '+fmt(last.prossima):''}</p></div>
  <div class="sub" role="toolbar" aria-label="Sezioni">${Object.entries(CT).map(([k,l])=>`<button type="button" data-c="${k}" aria-pressed="${k===cTab}">${l}${k==='preventivi'&&wait?`<span class="badge">${wait}</span>`:''}</button>`).join('')}</div>${body[cTab]()}`;
  const ch=$('#chat'); if (ch) ch.scrollTop=ch.scrollHeight; };
const D = $('#dash');
D.addEventListener('click', async e => { const b=e.target.closest('button'); if(!b) return; const d=b.dataset;
  if (d.c) { cTab=d.c; drawC(); return; }
  if (d.open) { const r=DB.reports.find(x=>x.id===d.open); const map=await signed(r.macchine.flatMap(m=>m.p||[])); $('#crv').innerHTML=docHTML(r,map); $('#crv').scrollIntoView({behavior:'smooth'}); return; }
  if (d.rp) { pdfReport(DB.reports.find(r=>r.id===d.rp)); return; }
  if (d.qp) { pdfQuote(DB.quotes.find(q=>q.id===d.qp)); return; }
  if (d.qo) { $('#cqv').innerHTML=`<div class="qwrap">${quoteHTML(DB.quotes.find(q=>q.id===d.qo))}</div>`; $('#cqv').scrollIntoView({behavior:'smooth'}); return; }
  if (d.ip) { pdfInvoice(DB.invoices.find(i=>i.id===d.ip)); return; }
  if (d.qa) { const q=DB.quotes.find(x=>x.id===d.qa); $('#cqv').innerHTML=`<div class="panel" id="accp"><h3>Firma per accettare il preventivo ${esc(q.numero)} (${eur(qTot(q))})</h3><div class="sub" style="margin-top:10px"><button type="button" data-am="draw" aria-pressed="true">Disegna</button><button type="button" data-am="type" aria-pressed="false">Scrivi il nome</button></div><div id="accbody"><canvas id="accpad" class="sigpad" aria-label="Firma qui"></canvas><button class="x" type="button" data-acclr="1">Cancella</button></div><p style="font-size:14px;color:var(--mut)">Firmando accetti il preventivo e le sue condizioni. Salviamo firma, data, ora e la tua email.</p><div class="row"><button class="btn p" type="button" data-accok="${q.id}">Firma e accetta</button><button class="btn" type="button" data-accno="1">Annulla</button></div></div>`; accMode='draw'; accPad=makePad($('#accpad')); $('#accp').scrollIntoView({behavior:'smooth'}); return; }
  if (d.am) { accMode=d.am; document.querySelectorAll('[data-am]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.am===accMode)); $('#accbody').innerHTML = accMode==='draw' ? '<canvas id="accpad" class="sigpad" aria-label="Firma qui"></canvas><button class="x" type="button" data-acclr="1">Cancella</button>' : `<label for="accname">Nome e cognome</label><input id="accname" value="${esc(ME.nome||'')}">`; if(accMode==='draw') accPad=makePad($('#accpad')); return; }
  if (d.acclr) { accPad?.clear(); return; }
  if (d.accno) { $('#cqv').innerHTML=''; return; }
  if (d.accok) { b.disabled=true; const firma = accMode==='draw' ? accPad?.data() : (val('accname') ? await typedSig(val('accname'),'Dancing Script','#123a8c') : ''); if(!firma){ toast('Serve la firma per accettare'); b.disabled=false; return; }
    const { error } = await sb.rpc('rispondi_preventivo', { q: d.accok, accetta: true, firma }); if (error) { fail(error); b.disabled=false; return; } await load(['quotes']); toast('Preventivo accettato e firmato: GymCare riceve la conferma'); drawC(); return; }
  if (d.qr) { if(!confirmBox(b)) return; b.disabled=true; const { error } = await sb.rpc('rispondi_preventivo', { q: d.qr, accetta: false, firma: '' }); if (error) { fail(error); b.disabled=false; return; }
    await load(['quotes']); toast('Preventivo rifiutato'); drawC(); } });
D.addEventListener('submit', async e => { e.preventDefault(); const btn=e.submitter; if(btn) btn.disabled=true; const cid=DB.clients[0]?.id;
  try {
    if (e.target.id==='cmf') { const {error}=await sb.from('messages').insert({client_id:cid,da:'cliente',autore:ME.nome,testo:val('cmt')}); if(error) throw error; await load(['messages']); }
    if (e.target.id==='gf') { const {error}=await sb.from('tickets').insert({client_id:cid,macchina:val('gm'),urgenza:val('gu'),descrizione:val('gd')}); if(error) throw error; toast('Segnalazione inviata a GymCare'); cTab='panoramica'; }
  } catch (err) { fail(err); }
  drawC(); });

/* ---------- navigazione e accesso ---------- */
const VIEWS = ['login','loading','noaccess','setpwd','tecnico','gestionale','cliente'];
const show = v => VIEWS.forEach(k => $('#v-'+k).hidden = k!==v);
const tabsFor = () => role()==='cliente' ? [] : [ ...(canReport()?[['tecnico','Report']]:[]), ...(canRead()?[['gestionale','Gestionale']]:[]) ];
const route = () => { if (!ME) return;
  if (role()==='cliente') { show('cliente'); drawC(); return; }
  const tabs=tabsFor(), want=location.hash.slice(1), v=tabs.some(t=>t[0]===want)?want:(canRead()?'gestionale':'tecnico');
  $('#tabs').innerHTML = tabs.length>1 ? tabs.map(([k,l])=>`<a href="#${k}" ${k===v?'aria-current="page"':''}>${l}</a>`).join('') : '';
  $('#tabs').hidden = tabs.length<2; show(v);
  if (v==='tecnico') { drawTec(); requestAnimationFrame(fit); } else drawG(); };
addEventListener('hashchange', route);

let channel=null;
async function enter(session) {
  show('loading');
  const email = (session.user.email||'').toLowerCase();
  const { data, error } = await sb.from('accessi').select('*').eq('email', email).maybeSingle();
  if (error) { fail(error,'Errore di accesso'); return; }
  if (!data) { $('#na-txt').textContent = `L’email ${email} non ha ancora un accesso. Se sei un cliente o un tecnico di GymCare, chiedi a Basit di attivarlo (388 305 3433).`; show('noaccess'); return; }
  ME = data;
  const staff = role()!=='cliente';
  $('#chpwd').hidden = !staff;
  if (staff && (!session.user.user_metadata?.pwd_set || wantPwd()===email)) { askPwd(session, true); return; }
  $('#whoami').textContent = `${ME.nome||email} · ${role()==='cliente'?'Area cliente':ACC[role()]}`; $('#bar').hidden=false;
  try { await load(); } catch (e) { fail(e,'Errore nel caricare i dati'); }
  if (role()==='admin' && !DB.accessi.length) DB.accessi=[ME];
  resetForm(); route();
  channel?.unsubscribe();
  channel = sb.channel('msg').on('postgres_changes', {event:'*', schema:'public', table:'messages'}, async () => {
    await load(['messages']); if (role()==='cliente' && cTab==='messaggi') drawC(); else if (!$('#v-gestionale').hidden) drawG(); }).subscribe();
}
/* ---------- password per lo staff ---------- */
let pendingSession=null;
const wantPwd = () => { try { return localStorage.getItem('gc_setpwd')||''; } catch(_) { return ''; } };
const askPwd = (session, first) => { pendingSession=session; $('#sp-t').textContent = first ? 'Scegli la tua password' : 'Cambia password'; $('#spcancel').hidden = first; $('#spf').reset(); $('#spmsg').textContent=''; $('#bar').hidden=!!first; show('setpwd'); $('#sp1').focus(); };
$('#spshow').onchange = e => ['sp1','sp2'].forEach(i=>$('#'+i).type=e.target.checked?'text':'password');
$('#spf').onsubmit = async e => { e.preventDefault(); const p1=val('sp1'), p2=val('sp2'), m=$('#spmsg');
  if (p1.length<8) { m.textContent='Serve almeno 8 caratteri.'; return; }
  if (p1!==p2) { m.textContent='Le due password non coincidono.'; return; }
  const b=e.submitter; b.disabled=true;
  const { data, error } = await sb.auth.updateUser({ password: p1, data: { pwd_set: true } });
  b.disabled=false;
  if (error) { m.textContent = /same|different/i.test(error.message) ? 'È uguale a quella di prima: scegline una diversa.' : /weak|short|least/i.test(error.message) ? 'Password troppo debole: allungala o aggiungi numeri e simboli.' : /reauth|recent/i.test(error.message) ? 'Per sicurezza esci e usa “Prima volta o password dimenticata?” per impostarla.' : 'Non salvata: '+error.message; return; }
  try{localStorage.removeItem('gc_setpwd')}catch(_){}
  toast('Password salvata: la prossima volta entri con email e password');
  const first = !$('#v-setpwd').dataset.change; delete $('#v-setpwd').dataset.change;
  if (first) { entered=true; enter({ ...pendingSession, user: data.user }); } else route(); };
$('#spcancel').onclick = () => { delete $('#v-setpwd').dataset.change; route(); };
$('#chpwd').onclick = () => { $('#v-setpwd').dataset.change='1'; sb.auth.getSession().then(({data})=>askPwd(data.session,false)); };
const STAFF_MODE = document.body.dataset.mode==='staff';
$('#lm-cli').hidden=STAFF_MODE; $('#lm-staff').hidden=!STAFF_MODE; $('#tostaff').hidden=STAFF_MODE; $('#tocli').hidden=!STAFF_MODE;
$('#pf').onsubmit = async e => { e.preventDefault(); const b=e.submitter; b.disabled=true; const m=$('#lmsg'); m.textContent='';
  const { error } = await sb.auth.signInWithPassword({ email: val('pem').toLowerCase(), password: val('ppw') });
  b.disabled=false;
  if (error) m.textContent = /invalid/i.test(error.message) ? 'Email o password sbagliate. Se è la prima volta, usa “Prima volta o password dimenticata?”.' : 'Accesso non riuscito: '+error.message; };
$('#pfirst').onclick = async () => { const em=val('pem').toLowerCase(), m=$('#lmsg');
  if (!em || !/^\S+@\S+\.\S+$/.test(em)) { m.textContent='Scrivi prima la tua email qui sopra.'; $('#pem').focus(); return; }
  $('#pfirst').disabled=true;
  const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: location.origin + location.pathname } });
  if (!error) try{localStorage.setItem('gc_setpwd',em)}catch(_){}
  $('#pfirst').disabled=false;
  m.textContent = error ? 'Invio non riuscito: '+error.message+'. Riprova tra qualche minuto.' : 'Ti abbiamo mandato un link a '+em+': aprilo da questo dispositivo e scegli la password.'; };
$('#lf').onsubmit = async e => { e.preventDefault(); const b=e.submitter; b.disabled=true; const p=$('#lmsg');
  const { error } = await sb.auth.signInWithOtp({ email: val('em').toLowerCase(), options: { emailRedirectTo: location.origin + location.pathname } });
  b.disabled=false;
  p.textContent = error ? 'Invio non riuscito: '+error.message+'. Riprova tra qualche minuto.' : 'Fatto! Controlla la posta (anche lo spam) e apri il link da questo dispositivo.'; };
const logout = async () => { await sb.auth.signOut(); ME=null; DB={clients:[],accessi:[],reports:[],quotes:[],invoices:[],messages:[],tickets:[],fatture_nf:[],recensioni:[]}; $('#bar').hidden=true; $('#tabs').hidden=true; $('#chpwd').hidden=true; show('login'); };
$('#logout').onclick = logout; document.addEventListener('click', e => { if (e.target.closest('[data-logout]')) logout(); });

let entered=false;
sb.auth.onAuthStateChange((ev, session) => {
  if (session && !entered) { entered=true; setTimeout(()=>enter(session),0); }
  if (!session) { chiudiSchermo(); entered=false; if (!ME) show('login'); }
});
sb.auth.getSession().then(({data}) => { if (!data.session) show('login'); });
})();
