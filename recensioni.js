/* Recensioni Google mostrate nelle pagine città.
   Per aggiungerne una: copia una riga, cambia provincia, nome, stelle e testo (parola per parola da Google).
   Province: pistoia, prato, firenze, lucca, pisa, livorno, modena, bologna, reggio-emilia, parma,
             milano, torino, genova, verona, venezia, roma
   Finché una provincia non ha recensioni, nella sua pagina la sezione resta nascosta. */
const RECENSIONI = [
  { provincia: "modena", nome: "Vittorio C.", stelle: 5, testo: "Cortesia, puntualità, disponibilità e competenza. Sicuramente consigliato." },
];

(() => {
  const box = document.querySelector("#recensioni[data-provincia]");
  if (!box) return;
  const mie = RECENSIONI.filter(r => r.provincia === box.dataset.provincia);
  if (!mie.length) return;
  const css = document.createElement("style");
  css.textContent = `.rvg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px;margin:20px 0 0}
.rvc{margin:0;background:#fff;border:1px solid var(--line);border-left:4px solid var(--acc);padding:22px 24px}
.rvs{color:#f5b301;font-size:22px;letter-spacing:2px}
.rvc blockquote{margin:10px 0 0;font-size:20px;line-height:1.35;font-weight:700}
.rvc figcaption{margin-top:12px;font-size:15px;color:rgba(9,10,11,.65)}`;
  /* prima di tema.css, così la modalità notte resta valida */
  document.head.prepend(css);
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const griglia = el("div", "rvg");
  for (const r of mie) {
    const f = el("figure", "rvc"), s = el("div", "rvs", "★".repeat(r.stelle) + "☆".repeat(5 - r.stelle));
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", r.stelle + " stelle su 5");
    f.append(s, el("blockquote", "", "“" + r.testo + "”"), el("figcaption", "", r.nome + " · recensione su Google"));
    griglia.append(f);
  }
  box.append(griglia);
  box.hidden = false;
})();
