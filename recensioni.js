/* Recensioni Google: tutte in home, e nella pagina di ogni città quelle della sua provincia
   (se non ce ne sono, le ultime tre delle altre province).
   Si aggiungono, modificano e cancellano dall'area staff (Gestionale > Recensioni): il sito le legge da lì.
   L'elenco qui sotto è solo la copia di riserva, usata se il database non risponde.
   Una recensione di sole stelle (testo vuoto) si vede solo nella pagina della sua provincia, non in home.
   provincia = la PROVINCIA del cliente, non il comune (San Felice sul Panaro -> "Modena"). */
const RISERVA = [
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
  /* schede tutte uguali: stesso testo e stessa altezza (4 righe); le più lunghe si aprono con "Leggi altro".
     In coda, così vince sulle regole della pagina. */
  const uguali = document.createElement("style");
  uguali.textContent = `#recensioni .rvg{align-items:start}
#recensioni .rvc{scroll-margin-top:130px}
#recensioni .rvc blockquote{font-size:17px;line-height:1.5;font-weight:500}
#recensioni .rvc:not(.aperta) blockquote{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
#recensioni .rvc figcaption{line-height:1.4}
#recensioni .pari .rvc blockquote{min-height:6em}
#recensioni .pari .rvc figcaption{min-height:2.8em}
#recensioni .rvb{display:block;min-height:44px;margin:4px 0 0;padding:0;border:0;background:none;color:inherit;font:inherit;font-size:16px;font-weight:700;text-transform:none;text-decoration:underline;text-decoration-color:var(--acc);text-decoration-thickness:3px;text-underline-offset:5px;cursor:pointer}
#recensioni .rvb[hidden]{display:none}
#recensioni .pari .rvb[hidden]{display:block;visibility:hidden}
#recensioni .rvb+figcaption{margin-top:4px}`;
  document.head.append(uguali);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const griglia = el("div", mie.length > 1 ? "rvg pari" : "rvg");
  for (const r of mie) {
    const f = el("figure", "rvc"), s = el("div", "rvs", "★".repeat(r.stelle) + "☆".repeat(5 - r.stelle));
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", r.stelle + " stelle su 5");
    const testo = (r.testo || "").trim();
    f.append(s);
    if (testo || mie.length > 1) {
      const q = el("blockquote", "", testo && "“" + testo + "”"), b = el("button", "rvb", "Leggi altro");
      q.id = "rec-" + griglia.children.length;
      b.type = "button";
      b.hidden = true;
      b.setAttribute("aria-controls", q.id);
      b.setAttribute("aria-expanded", "false");
      b.onclick = () => {
        const aperta = f.classList.toggle("aperta");
        b.textContent = aperta ? "Leggi meno" : "Leggi altro";
        b.setAttribute("aria-expanded", aperta);
        if (!aperta && f.getBoundingClientRect().top < 0) f.scrollIntoView();
      };
      f.append(q, b);
    }
    f.append(el("figcaption", "", r.nome + (r.provincia ? ", " + r.provincia : "") + " · recensione su Google"));
    griglia.append(f);
  }
  box.append(griglia);
  box.hidden = false;
  /* il pulsante compare solo dove il testo non ci sta davvero, a qualsiasi larghezza */
  const misura = () => griglia.querySelectorAll(".rvc:not(.aperta) blockquote").forEach(q => { q.nextElementSibling.hidden = q.scrollHeight <= q.clientHeight + 2; });
  new ResizeObserver(misura).observe(griglia);
  document.fonts.ready.then(misura);
})();
