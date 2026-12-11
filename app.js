{
const QB = window.QB, CARDS = window.CARDS;
const CH = {1:"ICRC and humanitarian action",2:"The double face of technology",3:"Dual use I: policy",4:"International humanitarian law",5:"Dual use II: technology",6:"Cyber operations",7:"AI and decision support",8:"Hybrid warfare",9:"Cognitive warfare",10:"Tech companies",11:"A look ahead"};
const NCH = Object.keys(CH).length;
const SRC = {W1:"Week 1 quiz",W2:"Week 2 quiz",W3:"Week 3 quiz",W4:"Week 4 quiz",W5:"Week 5 quiz",W6:"Week 6 quiz",W7:"Week 7 quiz",W8:"Week 8 quiz",W9:"Week 9 quiz",W10:"Week 10 quiz",W11:"Week 11 quiz",K:"IHL Kahoot",L:"Last year's quiz",P:"Practice"};
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

// stable ids
const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
QB.forEach(q => { q.id = q.ch + "-" + hash(q.q); });

// storage
const KEY = "armed-dtac-v1";
let store = { stats: {}, streak: 0, best: 0 };
try { const raw = localStorage.getItem(KEY); if (raw) store = Object.assign(store, JSON.parse(raw)); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
const stat = id => store.stats[id] || (store.stats[id] = { s: 0, c: 0, last: null });
function record(q, ok) {
  const st = stat(q.id); st.s++; if (ok) st.c++; st.last = ok;
  store.streak = ok ? store.streak + 1 : 0; store.best = Math.max(store.best, store.streak); save(); updateTop();
}
function updateTop() {
  const seen = QB.filter(q => store.stats[q.id] && store.stats[q.id].s).length;
  const mastered = QB.filter(q => store.stats[q.id] && store.stats[q.id].last === true).length;
  $("#topStats").innerHTML = `<span><b>${seen}</b>/${QB.length} seen</span><span><b>${mastered}</b> right last time</span><span>streak <b>${store.streak}</b> · best <b>${store.best}</b></span>`;
}

// ---------- related-facts matching ----------
const STOP = new Set("the a an of and or to in on for by with is are be it its as at from that this which who what all only any not no into their they them was were has have can may must one two three".split(" "));
const ROMAN = new Set(["i","ii","iii","iv"]);
const norm = s => " " + String(s).toLowerCase()
  .replace(/geneva conventions?/g, "gc").replace(/additional protocol/g, "ap")
  .replace(/[“”"'’().,:;!?/]/g, " ").replace(/–|—|-/g, " ").replace(/\s+/g, " ").trim() + " ";
const toks = s => norm(s).trim().split(" ").filter(w => (w.length > 2 && !STOP.has(w)) || ROMAN.has(w) || /^\d+$/.test(w));
function rowScore(row, text) {
  const t = norm(text), lab = norm(row[0]).trim();
  let sc = 0;
  if (lab && new RegExp("(^| )" + lab.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "( |$)").test(t.trim())) sc += 10;
  const tt = new Set(toks(text));
  toks(row[0]).forEach(w => { if (tt.has(w)) sc += 3; });
  toks(row[1]).forEach(w => { if (tt.has(w)) sc += 1; });
  return sc;
}
function bestRow(card, text, min) {
  let b = -1, bs = 0;
  card.r.forEach((row, i) => { const s = rowScore(row, text); if (s > bs) { bs = s; b = i; } });
  return bs >= (min || 3) ? b : -1;
}
function relatedHTML(q, pickIdx) {
  const card = CARDS[q.card]; if (!card) return "";
  let rightRow = bestRow(card, q.o[q.a], 2);
  if (rightRow < 0) rightRow = bestRow(card, q.o[q.a] + " " + q.ex, 3);
  if (rightRow < 0) rightRow = bestRow(card, q.q + " " + q.o[q.a] + " " + q.ex, 3);
  let wrongRow = -1;
  if (pickIdx != null && pickIdx !== q.a) {
    wrongRow = bestRow(card, q.o[pickIdx], 4);
    if (wrongRow === rightRow) wrongRow = -1;
  }
  const rows = card.r.map((r, i) => {
    const cls = i === rightRow ? "hit" : i === wrongRow ? "miss" : "";
    const lbl = i === rightRow ? '<span class="lbl">answer</span>' : i === wrongRow ? '<span class="lbl">your pick</span>' : "";
    return `<tr class="${cls}"><td>${esc(r[0])}${lbl}</td><td>${esc(r[1])}</td></tr>`;
  }).join("");
  return `<h4>Related facts: ${esc(card.t)}</h4><table class="rtable"><tbody>${rows}</tbody></table>`;
}

// ---------- start screen ----------
let selCh = new Set(Object.keys(CH).map(Number)), src = "all", mode = "learn";
function counts() {
  const c = {}; QB.forEach(q => c[q.ch] = (c[q.ch] || 0) + 1); return c;
}
function renderChips() {
  const c = counts();
  $("#chapChips").innerHTML = `<button class="chip ${selCh.size === NCH ? "on" : ""}" data-ch="all"><span class="n">All chapters</span><span class="c">${QB.length}</span></button>` +
    Object.keys(CH).map(k => `<button class="chip ${selCh.has(+k) && selCh.size < NCH ? "on" : ""}" data-ch="${k}"><span class="n">${k} · ${esc(CH[k])}</span><span class="c">${c[k]}</span></button>`).join("");
}
function pool() {
  return QB.filter(q => selCh.has(q.ch)).filter(q => {
    const st = store.stats[q.id];
    if (src === "real") return q.src !== "P";
    if (src === "practice") return q.src === "P";
    if (src === "wrong") return st && st.last === false;
    if (src === "new") return !st || !st.s;
    return true;
  });
}
function renderStart() {
  renderChips();
  const p = pool(), n = Math.min(p.length, +$("#count").value);
  $("#poolInfo").textContent = p.length ? `${p.length} questions match. This session: ${n}${mode === "exam" ? `, ${Math.ceil(n * 1.5)} minutes` : ""}.` : "No questions match this selection.";
  $("#startBtn").disabled = !p.length;
  const seen = QB.filter(q => store.stats[q.id] && store.stats[q.id].s).length;
  const mastered = QB.filter(q => store.stats[q.id] && store.stats[q.id].last === true).length;
  const pct = Math.round(100 * mastered / QB.length);
  $("#ringPct").textContent = pct + "%"; document.querySelector(".ring").style.setProperty("--p", pct);
  $("#heroMini").innerHTML = QB.map(q => { const st = store.stats[q.id]; return `<i class="${st && st.last ? "m" : st && st.s ? "s" : ""}"></i>`; }).join("");
  updateTop();
}
$("#chapChips").addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  const v = b.dataset.ch;
  if (v === "all") selCh = new Set(Object.keys(CH).map(Number));
  else {
    const k = +v;
    if (selCh.size === NCH) selCh = new Set([k]);
    else if (selCh.has(k)) { selCh.delete(k); if (!selCh.size) selCh = new Set(Object.keys(CH).map(Number)); }
    else selCh.add(k);
  }
  renderStart();
});
function segInit(id, set) {
  $(id).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $(id).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); set(b.dataset.v); renderStart();
  });
}
segInit("#srcSeg", v => src = v);
segInit("#modeSeg", v => mode = v);
$("#count").addEventListener("change", renderStart);

// ---------- session ----------
let S = null, timerId = null;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function show(id) { ["#start", "#quiz", "#result"].forEach(s => $(s).hidden = s !== id); window.scrollTo(0, 0); }
function startSession(qs, m) {
  const items = qs.map(q => ({ q, order: q.o.some(o => /all options/i.test(o)) ? [0,1,2,3] : shuffle([0,1,2,3]), pick: null, done: false }));
  S = { items, i: 0, mode: m, end: m === "exam" ? Date.now() + Math.ceil(items.length * 1.5) * 60000 : 0 };
  clearInterval(timerId);
  $("#timer").hidden = m !== "exam";
  if (m === "exam") { tick(); timerId = setInterval(tick, 1000); }
  show("#quiz"); renderQ();
}
function tick() {
  const left = Math.max(0, S.end - Date.now()), mm = Math.floor(left / 60000), ss = Math.floor(left % 60000 / 1000);
  const t = $("#timer"); t.textContent = `${mm}:${String(ss).padStart(2, "0")} left`; t.classList.toggle("low", left < 5 * 60000);
  if (!left) finish();
}
$("#startBtn").addEventListener("click", () => {
  const p = shuffle(pool().slice()); startSession(p.slice(0, Math.min(p.length, +$("#count").value)), mode);
});
function scoreNow() { return S.items.filter(it => it.done && it.pick === it.q.a).length; }
function renderQ() {
  const it = S.items[S.i], q = it.q, n = S.items.length;
  $("#qPos").textContent = `Question ${S.i + 1} of ${n}`;
  $("#qScore").textContent = S.mode === "learn" ? `${scoreNow()} correct` : `${S.items.filter(x => x.pick != null).length} answered`;
  $("#prog").style.width = (100 * (S.i + (it.done || it.pick != null ? 1 : 0)) / n) + "%";
  $("#qChap").textContent = `Chapter ${q.ch} · ${CH[q.ch]}`;
  const s = $("#qSrc"); s.textContent = SRC[q.src]; s.classList.toggle("real", q.src !== "P");
  $("#qText").textContent = q.q;
  const reveal = S.mode === "learn" && it.done;
  $("#opts").innerHTML = it.order.map((oi, k) => {
    let cls = "";
    if (reveal) cls = oi === q.a ? "right" : oi === it.pick ? "wrong" : "";
    else if (it.pick === oi) cls = "picked";
    return `<button class="opt ${cls}" data-oi="${oi}" ${reveal ? "disabled" : ""}><span class="k">${"ABCD"[k]}</span><span>${esc(q.o[oi])}</span></button>`;
  }).join("");
  const fb = $("#fb");
  if (reveal) {
    const ok = it.pick === q.a;
    fb.hidden = false;
    const v = $("#verdict"); v.className = "verdict " + (ok ? "ok" : "no");
    v.textContent = ok ? "Correct." : `Not quite. The answer is ${"ABCD"[it.order.indexOf(q.a)]}: ${q.o[q.a]}`;
    $("#expl").textContent = q.ex;
    $("#related").innerHTML = relatedHTML(q, it.pick);
  } else fb.hidden = true;
  $("#prevBtn").disabled = S.i === 0;
  const last = S.i === n - 1;
  $("#nextBtn").textContent = last ? "Finish" : "Next";
  $("#nextBtn").disabled = S.mode === "learn" ? !it.done : false;
}
function pick(oi) {
  const it = S.items[S.i]; if (S.mode === "learn" && it.done) return;
  it.pick = oi;
  if (S.mode === "learn") { it.done = true; record(it.q, oi === it.q.a); }
  renderQ();
  if (S.mode === "learn") $("#fb").scrollIntoView({ behavior: "smooth", block: "nearest" });
}
$("#opts").addEventListener("click", e => { const b = e.target.closest(".opt"); if (b && !b.disabled) pick(+b.dataset.oi); });
function next() { if (S.i < S.items.length - 1) { S.i++; renderQ(); $("#qcard").scrollIntoView({ block: "start", behavior: "smooth" }); } else finish(); }
$("#nextBtn").addEventListener("click", () => { if (!$("#nextBtn").disabled) next(); });
$("#prevBtn").addEventListener("click", () => { if (S.i > 0) { S.i--; renderQ(); } });
$("#quitBtn").addEventListener("click", finish);
document.addEventListener("keydown", e => {
  if ($("#quiz").hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase(), idx = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
  if (idx >= 0 && k.length === 1) { const it = S.items[S.i]; pick(it.order[idx]); }
  else if (k === "enter" && !$("#nextBtn").disabled) { e.preventDefault(); next(); }
  else if (k === "arrowleft" && S.i > 0) { S.i--; renderQ(); }
});

// ---------- results ----------
function finish() {
  clearInterval(timerId);
  if (S.mode === "exam") S.items.forEach(it => { if (!it.done) { it.done = true; if (it.pick != null) record(it.q, it.pick === it.q.a); else record(it.q, false); } });
  const answered = S.items.filter(it => it.done);
  const right = answered.filter(it => it.pick === it.q.a).length, n = S.items.length;
  const base = S.mode === "learn" ? Math.max(1, answered.length) : Math.max(1, n);
  const pct = Math.round(100 * right / base);
  $("#resPct").textContent = pct + "%"; $("#resRaw").textContent = `${right} of ${S.mode === "learn" ? answered.length : n}`;
  $("#resTitle").textContent = pct >= 90 ? "Excellent. You are ready." : pct >= 75 ? "Solid. Polish the red rows below." : pct >= 50 ? "Getting there. Review the mistakes." : "Keep going. Read the explanations below.";
  $("#resSub").textContent = (S.mode === "exam" ? "Exam mode" : "Learn mode") + (answered.length < n ? ` · ${n - answered.length} not reached` : "");
  const by = {};
  S.items.forEach(it => { const c = it.q.ch; by[c] = by[c] || [0, 0]; by[c][1]++; if (it.done && it.pick === it.q.a) by[c][0]++; });
  $("#resBars").innerHTML = Object.keys(by).sort((a, b) => a - b).map(c => { const [r, t] = by[c]; return `<div class="bar"><span>${c} · ${esc(CH[c])}</span><span class="t"><i style="width:${100 * r / t}%"></i></span><span class="v">${r}/${t}</span></div>`; }).join("");
  const wrong = S.items.filter(it => it.done && it.pick !== it.q.a), ok = S.items.filter(it => it.done && it.pick === it.q.a);
  $("#revTitle").textContent = wrong.length ? `Review: ${wrong.length} to look at` : "Review";
  $("#retryWrong").hidden = !wrong.length;
  const item = (it, good) => `<div class="rv ${good ? "ok" : ""}"><p class="q">${esc(it.q.q)}</p>
    <p class="ans">${it.pick != null && !good ? `<s>${esc(it.q.o[it.pick])}</s><br>` : it.pick == null ? "<s>No answer</s><br>" : ""}<b>${esc(it.q.o[it.q.a])}</b></p>
    <details ${good ? "" : "open"}><summary>Explanation and related facts</summary><p>${esc(it.q.ex)}</p>${relatedHTML(it.q, good ? null : it.pick)}</details></div>`;
  $("#review").innerHTML = wrong.map(it => item(it, false)).join("") + (ok.length ? `<details><summary class="muted">Show the ${ok.length} correct ones</summary>${ok.map(it => item(it, true)).join("")}</details>` : "");
  S.wrong = wrong.map(it => it.q);
  show("#result"); renderStart();
}
$("#retryWrong").addEventListener("click", () => startSession(shuffle(S.wrong.slice()), "learn"));
$("#backStart").addEventListener("click", () => { show("#start"); renderStart(); });
$("#home").addEventListener("click", e => { e.preventDefault(); clearInterval(timerId); show("#start"); renderStart(); });

$("#qTotal").textContent = QB.length;
renderStart();
}
