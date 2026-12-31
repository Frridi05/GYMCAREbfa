/* Recensioni Google: tutte in home, e nella pagina di ogni città quelle della sua provincia
   (se non ce ne sono, le ultime tre delle altre province).
   Si aggiungono, modificano e cancellano dall'area staff (Gestionale > Recensioni): il sito le legge da lì.
   L'elenco qui sotto è solo la copia di riserva, usata se il database non risponde.
   Una recensione di sole stelle (testo vuoto) si vede solo nella pagina della sua provincia, non in home.
   provincia = la PROVINCIA del cliente, non il comune (San Felice sul Panaro -> "Modena"). */
const RISERVA = [
  { provincia: "Prato", nome: "Hasan A.", stelle: 5, testo: "Mi sono rivolto a GymcareBFA per alcuni problemi tecnici riscontrati su diversi tapis roulant, che presentavano guasti e malfunzionamenti. Fin dal primo contatto ho trovato grande disponibilità, attenzione e competenza. L'intervento è stato gestito con professionalità, rapidità e precisione, dimostrando un'ottima capacità di individuare e risolvere i problemi.\nPersonale preparato, affidabile e sempre all'altezza della situazione. Un servizio davvero eccellente, consigliatissimo a chi cerca serietà e competenza nel settore della manutenzione delle attrezzature fitness!" },
  { provincia: "Modena", nome: "Vittorio C.", stelle: 5, testo: "Cortesia, puntualità, disponibilità e competenza. Sicuramente consigliato." },
  { provincia: "Bari", nome: "Francesco D.", stelle: 5, testo: "Persone molto preparate e professionali" },
];

(async () => {
  const box = document.querySelector("#recensioni[data-provincia]");
  if (!box) return;
  let elenco = RISERVA;
  try {
    const r = await fetch("https://clwzjyhlfedrtqthobxn.supabase.co/rest/v1/recensioni?select=provincia,nome,stelle,testo&order=created_at.desc", {
      headers: { apikey: "sb_publishable__c9SLXYOysvxB4jusT3B5g_XthHXEpg" }, signal: AbortSignal.timeout(5000) });
    if (r.ok) elenco = await r.json();
  } catch (_) { /* resta la copia di riserva */ }
  const chiave = s => s.toLowerCase().replace(/\s+/g, "-");
  const dove = box.dataset.provincia;
  const scritte = elenco.filter(r => (r.testo || "").trim());
  let mie = dove === "tutte" ? scritte : elenco.filter(r => chiave(r.provincia) === dove);
  if (!mie.length) {
    /* nessuna recensione di questa provincia: si mostrano le altre, ognuna con la sua provincia vera */
    mie = scritte.slice(0, 3);
    const h = box.querySelector("h2");
    if (h) h.textContent = "Cosa dicono i nostri clienti";
  }
  if (!mie.length) return;
  const css = document.createElement("style");
  css.textContent = `.rvg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px;margin:20px 0 0}
.rvc{margin:0;background:#fff;border:1px solid var(--line);border-left:4px solid var(--acc);padding:22px 24px}
.rvs{color:#f5b301;font-size:22px;letter-spacing:2px}
.rvc blockquote{margin:10px 0 0;font-size:20px;line-height:1.35;font-weight:700}
.rvc figcaption{margin-top:12px;font-size:15px;color:rgba(9,10,11,.65)}`;
  /* prima di tema.css, così la modalità notte resta valida */
  if (dove !== "tutte") document.head.prepend(css);
  /* recensioni lunghe: tutta la riga e testo più piccolo, le corte si dividono la riga sotto */
  const lunghe = document.createElement("style");
  lunghe.textContent = `#recensioni .rvg.con-lunghe{display:flex;flex-wrap:wrap}
#recensioni .con-lunghe .rvc{flex:1 1 min(100%,320px)}
#recensioni .con-lunghe .rvc.lunga{flex-basis:100%}
#recensioni .rvc.lunga blockquote{font-size:17px;line-height:1.5;font-weight:500;white-space:pre-line}`;
  document.head.append(lunghe);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const griglia = el("div", "rvg");
  for (const r of mie) {
    const f = el("figure", "rvc"), s = el("div", "rvs", "★".repeat(r.stelle) + "☆".repeat(5 - r.stelle));
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", r.stelle + " stelle su 5");
    const testo = (r.testo || "").trim();
    if (testo.length > 200) { f.classList.add("lunga"); griglia.classList.add("con-lunghe"); }
    f.append(s);
    if (testo) f.append(el("blockquote", "", "“" + testo + "”"));
    f.append(el("figcaption", "", r.nome + (r.provincia ? ", " + r.provincia : "") + " · recensione su Google"));
    griglia.append(f);
  }
  box.append(griglia);
  box.hidden = false;
})();
