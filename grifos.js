// Grifos anônimos nos textos do blog. Uso: iniciarGrifos(elementoDoTexto, slug)
// O que fica no navegador do leitor: os trechos que ele grifou.
// O que vai para o banco (se GRIFOS_DB estiver configurado): só uma contagem por frase,
// sem nome, conta ou identificador de quem grifou.
window.iniciarGrifos = async function (root, slug) {
  const DB = (window.GRIFOS_DB || "").replace(/\/+$/, "");
  const MIN = window.GRIFOS_MINIMO || 2, MAX = window.GRIFOS_MAXIMO || 8;
  const KEY = "grifos:" + slug;

  function hash(s) { // cyrb53
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(4, "0");
  }

  function sentences(t) {
    // Não corta em abreviações comuns nem em iniciais ("cf.", "p.", "M. Weber")
    const out = [], re = /[.!?…]+["”’»)\]]*\s+(?=["“‘«(\[]?[A-ZÀ-Ý])/g;
    let ini = 0, m;
    while ((m = re.exec(t))) {
      if (/(^|[\s("“])(cf|p|pp|ex|etc|al|ed|eds|org|orgs|vol|n|v|dr|dra|prof|sr|sra|[A-ZÀ-Ý])\.\s+$/.test(t.slice(ini, re.lastIndex))) continue;
      out.push([ini, re.lastIndex]); ini = re.lastIndex;
    }
    if (ini < t.length) out.push([ini, t.length]);
    return out;
  }

  // ── Blocos grifáveis: parágrafos, citações e listas, exceto as referências ──
  const seen = {}, uniq = k => { seen[k] = (seen[k] || 0) + 1; return seen[k] > 1 ? k + seen[k] : k; };
  const blocks = [...root.querySelectorAll("p, li")]
    .filter(el => !el.closest(".refs") && !el.querySelector("p, li, img") && el.textContent.trim())
    .map(el => {
      const text = el.textContent;
      return { el, html: el.innerHTML, text, key: uniq("b" + hash(text)),
               sents: sentences(text).map(([s, e]) => ({ s, e, id: uniq(hash(text.slice(s, e).trim())) })) };
    });
  const byEl = new Map(blocks.map(b => [b.el, b]));

  // ── Estado ──
  let st = { own: {}, sent: [] }, counts = {}, popular = new Set();
  try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.own) st = { own: v.own, sent: v.sent || [] }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const own = b => st.own[b.key] || [];

  // ── Desenho ──
  function draw(b) {
    b.el.innerHTML = b.html;
    const pops = b.sents.filter(x => popular.has(x.id)), mine = own(b);
    if (!pops.length && !mine.length) return;
    const cuts = [...new Set([...pops.flatMap(x => [x.s, x.e]), ...mine.flat()])].sort((x, y) => x - y);
    const w = document.createTreeWalker(b.el, NodeFilter.SHOW_TEXT), nodes = [];
    while (w.nextNode()) nodes.push(w.currentNode);
    let pos = 0;
    for (let n of nodes) {
      const end = pos + n.length;
      for (const c of cuts) if (c > pos && c < end) { const r = n.splitText(c - pos); mark(b, n, pos, pops, mine); pos = c; n = r; }
      mark(b, n, pos, pops, mine); pos = end;
    }
  }
  function mark(b, n, pos, pops, mine) {
    const p = pops.find(x => x.s <= pos && pos < x.e), i = mine.findIndex(r => r[0] <= pos && pos < r[1]);
    if (!p && i < 0) return;
    const m = document.createElement("mark");
    if (p) { m.classList.add("popular"); m.title = `${counts[p.id]} leitores grifaram`; }
    if (i >= 0) { m.classList.add("meu"); m.dataset.i = i; m.title = "Seu grifo: clique para remover"; }
    n.replaceWith(m); m.append(n);
  }
  function rank() {
    const all = blocks.flatMap(b => b.sents).filter(x => counts[x.id] >= MIN);
    popular = new Set(all.sort((a, b) => counts[b.id] - counts[a.id]).slice(0, MAX).map(x => x.id));
  }

  // ── Contagem anônima por frase ──
  function wanted() {
    const ids = new Set();
    for (const b of blocks) for (const [s, e] of own(b)) for (const x of b.sents) {
      const len = b.text.slice(x.s, x.e).trim().length;
      if (Math.min(e, x.s + len) - Math.max(s, x.s) >= Math.min(12, len)) ids.add(x.id);
    }
    return ids;
  }
  let queue = Promise.resolve();
  const sync = () => (queue = queue.then(push, push));
  async function push() {
    if (!DB) return;
    const want = wanted(), sent = new Set(st.sent), body = {};
    want.forEach(id => { if (!sent.has(id)) body[id] = { ".sv": { increment: 1 } }; });
    sent.forEach(id => { if (!want.has(id)) body[id] = { ".sv": { increment: -1 } }; });
    if (!Object.keys(body).length) return;
    try {
      const r = await fetch(`${DB}/grifos/${slug}.json`, { method: "PATCH", body: JSON.stringify(body) });
      if (!r.ok) return; // tenta de novo no próximo grifo ou na próxima visita
      for (const id in body) counts[id] = (counts[id] || 0) + body[id][".sv"].increment;
      st.sent = [...want]; save(); rank();
      if (getSelection().isCollapsed) blocks.forEach(draw);
    } catch (e) {}
  }

  // ── Botão que aparece sobre a seleção ──
  const tip = document.createElement("button");
  tip.type = "button"; tip.id = "grifo-botao"; tip.hidden = true;
  document.body.append(tip);
  let act = null;
  const touch = matchMedia("(pointer: coarse)").matches;
  function show(rect, label, fn) {
    tip.textContent = label; act = fn; tip.hidden = false;
    const x = Math.max(8, Math.min(rect.left + rect.width / 2 - tip.offsetWidth / 2, document.documentElement.clientWidth - tip.offsetWidth - 8));
    // No celular fica embaixo, para não brigar com o menu "Copiar" do sistema
    const below = touch || rect.top < tip.offsetHeight + 12;
    tip.style.left = x + scrollX + "px";
    tip.style.top = (below ? rect.bottom + (touch ? 26 : 10) : rect.top - tip.offsetHeight - 10) + scrollY + "px";
  }
  const hide = () => { tip.hidden = true; act = null; };

  function selected() {
    const sel = getSelection();
    if (!sel.rangeCount || sel.isCollapsed) return null;
    const r = sel.getRangeAt(0), parts = [];
    for (const b of blocks) {
      if (!r.intersectsNode(b.el)) continue;
      const at = (n, o) => { const q = document.createRange(); q.selectNodeContents(b.el); q.setEnd(n, o); return q.toString().length; };
      let s = b.el.contains(r.startContainer) ? at(r.startContainer, r.startOffset) : 0;
      let e = b.el.contains(r.endContainer) ? at(r.endContainer, r.endOffset) : b.text.length;
      while (s < e && /\s/.test(b.text[s])) s++;
      while (e > s && /\s/.test(b.text[e - 1])) e--;
      if (e - s >= 2) parts.push([b, s, e]);
    }
    return parts.length ? { parts, rect: r.getBoundingClientRect() } : null;
  }
  function add(parts) {
    for (const [b, s, e] of parts) {
      let a = s, z = e;
      const rest = own(b).filter(([x, y]) => { if (y < a || x > z) return true; a = Math.min(a, x); z = Math.max(z, y); return false; });
      st.own[b.key] = [...rest, [a, z]].sort((x, y) => x[0] - y[0]);
    }
    getSelection().removeAllRanges(); save(); parts.forEach(p => draw(p[0])); hide(); sync();
  }
  function remove(b, i) {
    st.own[b.key].splice(i, 1);
    if (!st.own[b.key].length) delete st.own[b.key];
    save(); draw(b); hide(); sync();
  }

  let timer;
  document.addEventListener("selectionchange", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const x = selected();
      if (x) show(x.rect, "Grifar", () => add(x.parts));
      else if (tip.textContent === "Grifar") hide();
    }, 180);
  });
  tip.addEventListener("pointerdown", e => e.preventDefault()); // mantém a seleção
  tip.addEventListener("click", () => act && act());
  document.addEventListener("click", ev => {
    if (tip.contains(ev.target) || !getSelection().isCollapsed) return;
    const m = ev.target.closest && ev.target.closest("mark.meu");
    if (!m || !root.contains(m) || ev.target.closest("a")) return hide();
    const b = byEl.get(m.closest("p, li")), i = +m.dataset.i;
    show(m.getBoundingClientRect(), "Remover grifo", () => remove(b, i));
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });

  // ── Aviso ao leitor ──
  const note = document.getElementById("grifo-aviso");
  if (note) {
    note.textContent = "Selecione um trecho para grifar. " + (DB
      ? "Os grifos são anônimos, e os trechos mais grifados aparecem levemente destacados."
      : "Seus grifos ficam salvos neste navegador.");
    note.hidden = false;
  }

  blocks.forEach(draw);
  if (DB) {
    try {
      const r = await fetch(`${DB}/grifos/${slug}.json`);
      const j = r.ok ? await r.json() : null;
      for (const k in j || {}) if (typeof j[k] === "number") counts[k] = j[k];
      rank(); if (getSelection().isCollapsed) blocks.forEach(draw);
    } catch (e) {}
    sync();
  }
};
