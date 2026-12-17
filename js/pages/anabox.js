/* ผังเส้นเงินแบบกล่อง "คลี่ไปทางขวา" (หน้า วิเคราะห์เส้นเงิน → แท็บแรก)
   ซ้าย = ผู้โอนเข้ามา · กลาง = บุคคลศูนย์กลาง · ขวา = ผู้รับเงินทีละแถว กด + คลี่ต่อได้ทุกทอด
   - 1 ชื่อ = 1 กล่อง (รวมทุกบัญชีของบุคคล) ; คู่โอนนอกคดีรวมตามชื่อ ; ถอนเงินสด = กล่องเดียว
   - เส้น = ยอดรวม · จำนวนครั้ง ; เส้นประ = โอนให้คนที่มีกล่องอยู่แล้วในผัง (ไม่สร้างกล่องซ้ำ)
   - คลี่ให้เองแถวแรก ยกเว้นคนที่เงินหมุนเวียนมากกว่ายอดที่รับในผัง 3 เท่าขึ้นไป (กด + เพื่อคลี่)
   - คู่บัญชีที่มี statement ทั้งสองฝั่ง นับจากฝั่งผู้โอนครั้งเดียว ไม่บวกซ้ำ
   - พื้นหลังขาวเสมอ (อ่านง่าย พิมพ์ได้) ซูม / พอดีจอ / เต็มจอ / พิมพ์ */
"use strict";
(() => {
  const CSS = `
.bx-tb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.bx-tb .g{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.bx-tb select{min-height:40px;padding:5px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:15px;max-width:min(100%,320px)}
.bx-tb .z{min-width:3.4em;text-align:center;font-variant-numeric:tabular-nums;color:var(--mut)}
.bx-tb .btn.sq{min-width:40px;padding:0 10px}
.bx-card{display:grid;gap:10px}
body.bx-fs .bx-card{position:fixed;inset:0;z-index:50;background:#fff;color:#16202E;padding:12px max(12px,env(safe-area-inset-right)) 10px max(12px,env(safe-area-inset-left));grid-template-rows:auto minmax(0,1fr) auto}
body.bx-fs .bx-w{height:auto}
body.bx-fs{overflow:hidden}
.bx-w{color-scheme:light;background:#fff;border:1px solid #DCE2EA;border-radius:12px;overflow:auto;height:min(76vh,900px);position:relative;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
.bx-s{position:relative}
.bx-in{position:absolute;left:0;top:0;transform-origin:0 0}
.bx-in svg{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.bx-in svg text{font-family:"Sarabun",sans-serif;font-size:12.5px;fill:#22324A;paint-order:stroke;stroke:#fff;stroke-width:4px;stroke-linejoin:round;font-variant-numeric:tabular-nums}
.bx-in svg .dl{fill:#6A7A90;font-size:11.5px}
.bx-hd{position:absolute;font:700 14px/1 "Sarabun",sans-serif;color:#5B6B7F;white-space:nowrap}
.bx{position:absolute;display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:8px;align-items:center;padding:7px 8px 7px 10px;border-radius:12px;background:#fff;border:2px solid var(--c);box-shadow:0 1px 3px rgba(16,32,56,.12);color:#16202E;font-family:"Sarabun",sans-serif;cursor:pointer;overflow:visible}
.bx.t-ext{background:color-mix(in srgb,var(--c) 10%,#fff);border-color:color-mix(in srgb,var(--c) 70%,#fff)}
.bx.t-stm{background:#F2FAF4}
.bx.t-sus{background:#FFF4F3}
.bx.t-cash,.bx.t-unk{background:#F4F6F9;border-color:#B8C3D1}
.bx.t-more{background:#fff;border:2px dashed #9AA8BA;grid-template-columns:40px minmax(0,1fr)}
.bx.foc{border-width:3px;background:#fff;box-shadow:0 0 0 4px rgba(106,27,154,.12),0 2px 8px rgba(16,32,56,.15)}
.bx:hover{box-shadow:0 0 0 3px rgba(0,38,77,.12),0 2px 8px rgba(16,32,56,.15)}
.bx .av{width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--c);color:#fff;font-weight:800;font-size:17px;overflow:hidden;flex:none}
.bx .av.ic{background:#E8EDF3;color:#5B6B7F;border-radius:10px}
.bx .av img{width:100%;height:100%;object-fit:cover}
.bx b{display:block;font-size:15px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bx small{display:block;font-size:12.5px;color:#5B6B7F;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bx .i{color:#1565C0;font-weight:700}.bx .o{color:#B3261E;font-weight:700}
.bx .ok{position:absolute;left:-7px;top:-7px;width:18px;height:18px;border-radius:50%;background:#2E7D32;color:#fff;font-size:11px;display:grid;place-items:center;border:2px solid #fff}
.bx .nw{position:absolute;right:10px;top:-9px;background:#C62828;color:#fff;font-size:10px;font-weight:800;padding:1px 6px;border-radius:8px;letter-spacing:.04em}
.bx .ex,.bx .fc{width:30px;height:30px;border-radius:50%;border:2px solid var(--c);background:#fff;color:var(--c);font:800 18px/1 "Sarabun",sans-serif;display:grid;place-items:center;cursor:pointer;padding:0}
.bx .ex{position:absolute;right:-17px;top:50%;transform:translateY(-50%)}
.bx .fc{width:26px;height:26px;font-size:14px;border-color:#B8C3D1;color:#5B6B7F}
.bx .rm{position:absolute;right:-9px;top:-9px;width:24px;height:24px;border-radius:50%;border:2px solid #fff;background:#C62828;color:#fff;font:800 13px/1 "Sarabun",sans-serif;display:grid;place-items:center;cursor:pointer;padding:0;box-shadow:0 1px 3px rgba(0,0,0,.25);z-index:2}
.bx .rm:hover{background:#8E0000;transform:scale(1.12)}
.bx-ed{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 14px;border-radius:12px;background:light-dark(#FFF8E1,#2E2610);border:1px solid light-dark(#FFE082,#5C4A12)}
.bx-ed input{min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px;min-width:min(100%,320px)}
.bx-ttl{font:800 20px/1.3 "Sarabun",sans-serif;color:#00264D;margin:0 0 4px}
.bx .ex:hover,.bx .fc:hover{background:var(--c);color:#fff;border-color:var(--c)}
.bx-lg{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;font-size:.88rem;color:var(--mut)}
.bx-lg i{display:inline-block;width:26px;height:0;border-top:2px solid #5B6B7F;vertical-align:middle;margin-right:6px}
.bx-lg i.d{border-top-style:dashed}
.bx-lg label{display:flex;gap:6px;align-items:center;min-height:36px;cursor:pointer}
@media print{body.bx-print #app>*:not(#col),body.bx-print #col>*:not(#main),body.bx-print .rp-hide,body.bx-print .bx-tb,body.bx-print .an-f,body.bx-print .vt{display:none!important}
  body.bx-print .bx-w{height:auto;overflow:visible;border:0}body.bx-print .bx,body.bx-print .bx-w{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`;
  let css = false;
  const ensureCss = () => { if (css) return; css = true; const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); };
  /* สถานะแยกตามหน้าที่ใช้ผัง (วิเคราะห์เส้นเงิน / ไล่เงินเรียงกรรม) */
  const STATES = {};
  let ST, save;
  const use = (key) => { if (!STATES[key]) { STATES[key] = Object.assign({ focus: "", lim: 25, exp: [], col: [], dash: true, z: 0 }, LS.get(key, {})); if (!STATES[key].v2) { STATES[key].lim = 25; STATES[key].moreL = 0; STATES[key].more = {}; STATES[key].v2 = 1; } }   /* ค่าเริ่มต้น 25 กล่องต่อแถว */ ST = STATES[key]; save = () => LS.set(key, ST); };
  /* กราฟเปล่า สำหรับหน้าอื่นที่สร้างเส้นเอง : mk(k, name, kind) · ed(s, d, v, ids, tag) — n = จำนวน tag ที่ต่างกัน (เช่น เลขกรรม) */
  function newGraph() {
    const N = new Map(), E = new Map();
    const mk = (k, name, kind) => { if (!N.has(k)) N.set(k, { k, name, kind, nos: new Set(), i: 0, o: 0, stm: false, imp: false, out: new Map(), inn: new Map() }); return N.get(k); };
    const ed = (s, d, v, ids, tag) => { if (s === d) return; const k = s + ">" + d; let e = E.get(k); if (!e) { e = { k, s, d, v: 0, n: 0, ids: [], tags: new Set() }; E.set(k, e); N.get(s).out.set(d, e); N.get(d).inn.set(s, e); } e.v += v; if (ids) e.ids.push(...ids); if (tag != null) { e.tags.add(tag); e.n = e.tags.size; } else e.n++; N.get(s).o += v; N.get(d).i += v; };
    return { N, E, mk, ed };
  }
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const dg = (s) => String(s || "").replace(/\D/g, "");
  const W = 268, GAP = 250, PAD = 34, TOP = 56, VG = 12;
  const short = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1) + "…" : String(s));
  const fmt2 = (v) => Number(v).toLocaleString("th-TH", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });

  /* ---------- สร้างกราฟระดับบุคคลจากรายการที่กรองแล้ว ---------- */
  function graph(T, split) {
    const stmSet = new Set(T.map((t) => t.acc)), N = new Map(), E = new Map();
    const nodeOfAcc = (id) => { const a = DB.A.get(id); return a && a.owner && DB.P.get(a.owner) ? "p:" + a.owner : "a:" + id; };
    const meta = (k, name, kind) => { if (!N.has(k)) N.set(k, { k, name, kind, nos: new Set(), i: 0, o: 0, stm: false, imp: false, out: new Map(), inn: new Map() }); return N.get(k); };
    const ensure = (k, t) => {
      if (N.has(k)) return N.get(k);
      if (k.startsWith("p:")) { const p = DB.P.get(k.slice(2)); return meta(k, p.name, "per"); }
      if (k.startsWith("a:")) { const a = DB.A.get(k.slice(2)); return meta(k, accName(a) || a.no, "acc"); }
      if (k === "cash") return meta(k, "ถอนเงินสด", "cash");
      if (k === "unk") return meta(k, "ไม่ระบุคู่โอน", "unk");
      return meta(k, (t && (t.cpName || t.cpNo)) || k.slice(2), "ext");
    };
    const cpKey = (t) => {
      if (t._cp) return nodeOfAcc(t._cp);
      if (isCash(t)) return "cash";
      /* แยกตามเลขบัญชี : บัญชีนอกคดีแต่ละเลข = 1 กล่อง (ไม่รวมตามชื่อ) */
      if (split && t.cpNo) { const k = "x:" + (t.cpBank || "") + "|" + dg(t.cpNo); if (!N.has(k)) { const m = t.cpName && matchPerson(t.cpName), n = meta(k, t.cpName || t.cpNo, "ext"); n.bank = t.cpBank || ""; n.pid = m && DB.P.get(m.id) ? m.id : ""; } return k; }
      if (t.cpName) { const m = matchPerson(t.cpName); if (m && DB.P.get(m.id)) return "p:" + m.id; return "n:" + nameKey(t.cpName); }
      if (t.cpNo) return "n:" + dg(t.cpNo);
      return "unk";
    };
    const edge = (s, d, t) => { if (s === d) return; const k = s + ">" + d; if (!E.has(k)) E.set(k, { k, s, d, v: 0, n: 0, ids: [] }); const e = E.get(k); e.v += Math.abs(t.amt); e.n++; e.ids.push(t.id); N.get(s).out.set(d, e); N.get(d).inn.set(s, e); };
    for (const t of T) {
      const me = nodeOfAcc(t.acc), cp = cpKey(t), a = DB.A.get(t.acc);
      const M = ensure(me, t), C = ensure(cp, t);
      M.stm = true; M.nos.add(a.no); if (a.imported) M.imp = true;
      if (t.amt > 0) M.i += t.amt; else M.o -= t.amt;
      if (/^[pnax]:/.test(cp)) { if (t._cp) C.nos.add(DB.A.get(t._cp).no); else if (t.cpNo) C.nos.add(cp.startsWith("x:") ? t.cpNo : dg(t.cpNo)); }
      if (t.amt < 0) edge(me, cp, t);
      else { if (t._cp && stmSet.has(t._cp)) continue; edge(cp, me, t); }
    }
    N.forEach((n) => { if (n.k.startsWith("p:")) DB.accounts.filter((a) => a.owner === n.k.slice(2)).forEach((a) => n.nos.add(a.no)); });
    return { N, E };
  }
  /* คู่โอนนอกคดี : ชื่อเดียวกัน = สีเดียวกัน (ทุกบัญชีของคนนั้น) คนละชื่อ = คนละสี */
  const EXT_PAL = ["#C62828", "#1565C0", "#2E7D32", "#6A1B9A", "#EF6C00", "#00838F", "#AD1457", "#4E342E", "#283593", "#558B2F", "#D84315", "#00695C", "#7B1FA2", "#9E7700", "#37474F", "#0277BD"];
  const extColor = (name) => EXT_PAL[[...nameKey(name || "")].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 11) % EXT_PAL.length];
  const nodeColor = (n) => n.pid ? perColor(n.pid) : n.kind === "ext" ? extColor(n.name) : n.kind === "per" ? perColor(n.k.slice(2)) : n.kind === "cash" ? "#8D6E63" : n.kind === "unk" ? "#90A4AE" : n.kind === "acc" ? "#546E7A" : "#C9A227";
  const nodeType = (n) => n.kind === "cash" ? "t-cash" : n.kind === "unk" ? "t-unk" : n.kind === "ext" ? "t-ext" : n.kind === "per" && suspectish(n.k.slice(2)) && DB.P.get(n.k.slice(2)).role === "ผู้ต้องหา" ? "t-sus" : n.stm ? "t-stm" : "t-ext";

  /* ---------- จัดวาง ---------- */
  let HIDE = new Set();   /* กล่องที่ลบในผังแก้ไขได้ : เว้นที่ไว้ ไม่ดึงกล่องถัดไปมาแทน */
  function layout(G, focus) {
    const { N } = G, cols = [[], [focus]], place = new Map(), tree = new Set(), notes = { big: 0, dash: 0 };
    const F = N.get(focus), lim = ST.lim, limL = Math.max(10, ST.lim + (ST.moreL || 0)), exp = new Set(ST.exp), col = new Set(ST.col);
    place.set(focus, 1); const bases = new Map();
    /* ซ้าย : ผู้โอนเข้ามา */
    const ins = [...F.inn.values()].sort((a, b) => (a.s === "unk" ? -1 : b.s === "unk" ? 1 : b.v - a.v));
    const byName = (L, key) => { const g = new Map(); L.forEach((e) => { const nm = nameKey(N.get(e[key]).name); if (!g.has(nm)) g.set(nm, []); g.get(nm).push(e); }); return [...g.values()].flat(); };   /* ชื่อเดียวกันอยู่ติดกัน เรียงตามยอดสูงสุดของกลุ่ม */
    byName(ins.slice(0, limL), "s").filter((e) => !HIDE.has(e.s)).forEach((e) => { cols[0].push(e.s); place.set(e.s, 0); tree.add(e.k); });
    if (ins.length > limL) { const r = ins.slice(limL); cols[0].push({ more: "L", n: r.length, v: r.reduce((s, e) => s + e.v, 0), c: r.reduce((s, e) => s + e.n, 0), to: focus }); }
    { const sh = Math.min(ins.length, limL); if (sh > 10) cols[0].push({ less: "L", n: Math.min(10, sh - 10) }); }   /* ย่อได้ทีละ 10 จนเหลือน้อยสุด 10 กล่อง */
    /* ขวา : คลี่ทีละแถว */
    let c = 1, frontier = [focus], parent = new Map();
    while (frontier.length && c < 9) {
      const next = [];
      for (const pk of frontier) {
        const P = N.get(pk), auto = c === 2 && P.stm && !col.has(pk) && (() => { const got = [...P.inn.values()].filter((e) => place.get(e.s) < 2 || e.s === parent.get(pk)).reduce((s, e) => s + e.v, 0); const big = P.o > Math.max(got, 1) * 3; if (big) notes.big++; return !big; })();
        const open = pk === focus || (P.stm && !col.has(pk) && (exp.has(pk) || auto));
        if (!open) continue;
        const outs = [...P.out.values()].sort((a, b) => b.v - a.v), mine = [];
        for (const e of outs) { if (place.has(e.d)) continue; mine.push(e); }
        const L = pk === focus ? lim + 2 : Math.max(6, lim - 2), show = mine.slice(0, (ST.more && ST.more[pk]) || L);
        bases.set(pk, L);
        byName(show, "d").filter((e) => !HIDE.has(e.d)).forEach((e) => { place.set(e.d, c + 1); parent.set(e.d, pk); next.push(e.d); tree.add(e.k); });
        if (mine.length > show.length) { const r = mine.slice(show.length); next.push({ more: pk, base: L, n: r.length, v: r.reduce((s, e) => s + e.v, 0), c: r.reduce((s, e) => s + e.n, 0), from: pk }); }
        if (show.length > 10) next.push({ less: pk, n: Math.min(10, show.length - 10), base: L });
      }
      if (!next.length) break;
      cols[c + 1] = next; frontier = next.filter((x) => typeof x === "string"); c++;
    }
    return { cols, place, tree, parent, notes };
  }

  function chart(box, G, O) {
    ensureCss(); use(O.key);
    const { N, E } = G;
    const cands = O.cands ? O.cands.map((k) => N.get(k)).filter(Boolean) : [...N.values()].filter((n) => n.stm).sort((a, b) => b.i + b.o - (a.i + a.o));
    if (!N.size || !cands.length) { box.innerHTML = `<div class="empty">${O.empty || "ไม่มีรายการในช่วงที่กรอง"}</div>`; return; }
    if (!cands.some((n) => n.k === ST.focus)) { ST.focus = cands[0].k; ST.exp = []; ST.col = []; ST.more = {}; ST.moreL = 0; save(); }
    HIDE = new Set(O.edit ? ST.hide || [] : []); HIDE.delete(ST.focus);
    const focus = ST.focus, L = layout(G, focus);
    /* เส้นทั้งหมด (ระบุด้วยคีย์กล่อง) — คำนวณก่อน เพื่อกำหนดความสูงกล่องตามจำนวนเส้นเข้า-ออก */
    const pk = (x, c) => (typeof x === "string" ? x : x.less ? `less:${x.less}:${c}` : `more:${x.more}:${c}`);
    const placed = new Set(); L.cols.forEach((list, c) => (list || []).forEach((x) => placed.add(pk(x, c))));
    const lines = [], dash = [];
    L.cols[0].forEach((x) => { const k = pk(x, 0); if (typeof x === "string") { const e = E.get(x + ">" + focus); if (e) lines.push({ s: k, d: focus, v: e.v, n: e.n, col: nodeColor(N.get(x)) }); } else if (!x.less) lines.push({ s: k, d: focus, v: x.v, n: x.c, col: "#9AA8BA", dashed: true }); });
    L.cols.forEach((list, c) => { if (c < 2) return; (list || []).forEach((x) => { const k = pk(x, c); if (typeof x === "string") { const p = L.parent.get(x), e = E.get(p + ">" + x); if (e) lines.push({ s: p, d: k, v: e.v, n: e.n, col: nodeColor(N.get(p)) }); } else if (!x.less) lines.push({ s: x.from, d: k, v: x.v, n: x.c, col: "#9AA8BA", dashed: true }); }); });
    E.forEach((e) => { if (L.tree.has(e.k) || !placed.has(e.s) || !placed.has(e.d) || (L.place.get(e.s) === 0 && L.place.get(e.d) === 0)) return;   /* ผู้โอนด้วยกันเองไม่เกี่ยวกับศูนย์กลาง */ dash.push({ s: e.s, d: e.d, v: e.v, n: e.n, col: nodeColor(N.get(e.s)), back: true }); });
    L.notes.dash = dash.length;
    const all = [...lines, ...(ST.dash ? dash : [])], cntO = new Map(), cntI = new Map();
    all.forEach((l) => { cntO.set(l.s, (cntO.get(l.s) || 0) + 1); cntI.set(l.d, (cntI.get(l.d) || 0) + 1); });
    /* ขนาดกล่องและตำแหน่ง */
    const pos = new Map(), PORT = 22;
    const colX = (c) => PAD + c * (W + GAP);
    L.cols.forEach((list, c) => {
      let y = TOP;
      (list || []).forEach((x) => {
        const k = pk(x, c), n = typeof x === "string" ? N.get(x) : null;
        const base = !n ? 54 : k === focus ? 104 : n.stm ? 80 : 56;
        const h = Math.max(base, Math.max(cntO.get(k) || 0, cntI.get(k) || 0) * PORT + 16);
        if (c >= 3 && n && L.parent.get(x) && pos.has(L.parent.get(x))) y = Math.max(y, pos.get(L.parent.get(x)).y - 6);
        pos.set(k, { x: colX(c), y, w: W, h, c, n, more: n ? null : x });
        y += h + VG;
      });
    });
    /* จัดกล่องศูนย์กลางให้อยู่กลางแถวผู้โอน */
    const fp = pos.get(focus), c0 = L.cols[0].map((x) => pos.get(pk(x, 0))).filter(Boolean);
    if (c0.length) { const mid = (c0[0].y + c0[c0.length - 1].y + c0[c0.length - 1].h) / 2; fp.y = Math.max(TOP, mid - fp.h / 2); }
    const outP = new Map(), inP = new Map();
    all.forEach((l) => { (outP.get(l.s) || outP.set(l.s, []).get(l.s)).push(l); (inP.get(l.d) || inP.set(l.d, []).get(l.d)).push(l); });
    /* พอร์ต : กระจายจุดเข้า-ออกตามความสูงกล่อง เรียงตามตำแหน่งปลายทาง */
    const cy = (k) => { const p = pos.get(k); return p.y + p.h / 2; };
    outP.forEach((arr, k) => { const p = pos.get(k); arr.sort((a, b) => cy(a.d) - cy(b.d)); arr.forEach((l, i) => (l.y1 = arr.length === 1 ? p.y + p.h / 2 : p.y + 14 + ((p.h - 28) * i) / (arr.length - 1))); });
    inP.forEach((arr, k) => { const p = pos.get(k); arr.sort((a, b) => cy(a.s) - cy(b.s)); arr.forEach((l, i) => (l.y2 = arr.length === 1 ? p.y + p.h / 2 : p.y + 14 + ((p.h - 28) * i) / (arr.length - 1))); });
    /* ช่องทางเดินเส้นแนวตั้งระหว่างแถว */
    const lane = new Map();
    let svg = "";
    lines.forEach((l) => {
      const s = pos.get(l.s), d = pos.get(l.d), x1 = s.x + s.w, x2 = d.x - 2, ci = s.c, li = lane.get(ci) || 0; lane.set(ci, li + 1);
      const lx = x1 + 22 + ((li * 9) % (GAP - 150));
      svg += `<path d="M${x1} ${l.y1}H${lx}V${l.y2}H${x2 - 6}" fill="none" stroke="${l.col}" stroke-width="2.2" ${l.dashed ? 'stroke-dasharray="6 5"' : ""} opacity=".9"/><path d="M${x2 - 8} ${l.y2 - 5}L${x2} ${l.y2}L${x2 - 8} ${l.y2 + 5}Z" fill="${l.col}"/>`;
      svg += `<text x="${x2 - 12}" y="${l.y2 - 5}" text-anchor="end">${fmt2(l.v)} · ${fmt0(l.n)}</text>`;
    });
    if (ST.dash) dash.forEach((l) => {
      const s = pos.get(l.s), d = pos.get(l.d), same = s.c === d.c, fwd = d.x > s.x;
      /* คนละแถว : จากด้านที่หันเข้าหากัน ; แถวเดียวกัน : โค้งออกทางขวา */
      const x1 = same || fwd ? s.x + s.w : s.x, x2 = same ? d.x + d.w + 2 : fwd ? d.x - 2 : d.x + d.w + 2;
      const k = same ? 70 + Math.min(120, Math.abs(l.y2 - l.y1) / 4) : Math.max(60, Math.abs(x2 - x1) / 3);
      const c1 = same || fwd ? x1 + k : x1 - k, c2 = same ? x2 + k : fwd ? x2 - k : x2 + k, ar = fwd && !same ? -1 : 1;
      svg += `<path d="M${x1} ${l.y1}C${c1} ${l.y1},${c2} ${l.y2},${x2 + ar * 6} ${l.y2}" fill="none" stroke="${l.col}" stroke-width="1.8" stroke-dasharray="5 5" opacity=".75"><title>${esc(N.get(l.s)?.name || "")} → ${esc(N.get(l.d)?.name || "")} ${fmt2(l.v)} บาท · ${fmt0(l.n)} ครั้ง</title></path><path d="M${x2 + ar * 8} ${l.y2 - 5}L${x2} ${l.y2}L${x2 + ar * 8} ${l.y2 + 5}Z" fill="${l.col}" opacity=".8"/>`;
      svg += `<text class="dl" x="${ar < 0 ? x2 - 12 : x2 + 12}" y="${l.y2 - 5}" text-anchor="${ar < 0 ? "end" : "start"}">${fmt2(l.v)} · ${fmt0(l.n)}</text>`;
    });
    /* กล่อง */
    const html = [...pos.entries()].map(([k, p]) => {
      if (p.more && p.more.less) return `<div class="bx t-more" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--c:#9AA8BA" data-less="${esc(p.more.less)}" data-base="${p.more.base || 0}" role="button" tabindex="0"><span class="av ic" style="font-size:22px">−</span><div><b>ย่อลง ${fmt0(p.more.n)} กล่อง</b><small>ย่อได้จนเหลือ 10 กล่อง</small></div></div>`;
      if (p.more) return `<div class="bx t-more" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--c:#9AA8BA" data-more="${esc(p.more.more)}" data-base="${p.more.base || 0}" role="button" tabindex="0"><span class="av ic" style="font-size:22px">+</span><div><b>อีก ${fmt0(p.more.n)} ราย</b><small>${fmtB(p.more.v)} บาท · กด = แสดงเพิ่ม</small></div></div>`;
      const n = p.n, col = k === focus ? "#6A1B9A" : nodeColor(n), pid = n.kind === "per" ? n.k.slice(2) : n.pid || "", per = pid && DB.P.get(pid);
      const av = per ? faceHTML(per, "av") : n.kind === "cash" ? `<span class="av ic" style="font-size:20px">฿</span>` : n.kind === "unk" ? `<span class="av ic">—</span>` : `<span class="av" style="background:${col}">${esc(initial(n.name))}</span>`;
      const cnt = [...n.inn.values(), ...n.out.values()].reduce((s, e) => s + e.n, 0);
      const sub = n.kind === "cash" ? `${fmt0(cnt)} ครั้ง` : (n.nos.size > 1 ? `${fmt0(n.nos.size)} บัญชี` : n.nos.size ? esc((n.bank ? n.bank + " " : "") + [...n.nos][0]) : n.kind === "ext" ? "บัญชีนอกคดี" : "") + (!n.stm && cnt ? ` · ${fmt0(cnt)} ครั้ง` : "");
      const canX = n.stm && k !== focus && p.c >= 2 && n.out.size;
      const opened = canX && pos && [...n.out.keys()].some((d) => L.parent.get(d) === k);
      return `<div class="bx ${k === focus ? "foc" : nodeType(n)}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--c:${col}" data-bk="${esc(k)}" role="button" tabindex="0" aria-label="${esc(n.name)}">
        ${n.stm ? '<span class="ok" title="มี statement">✓</span>' : ""}${n.imp ? '<span class="nw">NEW</span>' : ""}${av}
        <div><b title="${esc(n.name)}">${esc(n.name)}</b>${sub ? `<small>${sub}</small>` : ""}${n.stm ? `<small><span class="i">${O.inLab || "เข้า"} ${fmt2(n.i)}</span></small><small><span class="o">${O.outLab || "ออก"} ${fmt2(n.o)}</span></small>` : ""}</div>
        ${O.edit && k !== focus ? `<button type="button" class="rm" data-rm="${esc(k)}" title="ลบกล่องนี้ออกจากผัง" aria-label="ลบ ${esc(n.name)} ออกจากผัง">✕</button>` : ""}
        ${k !== focus && n.stm ? `<button type="button" class="fc" data-fc="${esc(k)}" title="ตั้งเป็นศูนย์กลาง" aria-label="ตั้ง ${esc(n.name)} เป็นศูนย์กลาง">◎</button>` : "<span></span>"}
        ${canX ? `<button type="button" class="ex" data-ex="${esc(k)}" aria-label="${opened ? "หุบ" : "คลี่"} ${esc(n.name)}">${opened ? "−" : "+"}</button>` : ""}</div>`;
    }).join("");
    const maxC = L.cols.length - 1, w = colX(maxC) + W + PAD + 40, h = Math.max(...[...pos.values()].map((p) => p.y + p.h)) + 60;
    const heads = L.cols.map((_, c) => `<div class="bx-hd" style="left:${colX(c)}px;top:20px">${c === 0 ? "โอนเข้ามา" : c === 1 ? "ศูนย์กลาง" : "แถว " + (c - 1)}</div>`).join("");
    const opts = cands.map((n) => `<option value="${esc(n.k)}" ${n.k === focus ? "selected" : ""}>${esc(short(n.name, 40))} · เข้า ${fmtK(n.i)}</option>`).join("");
    const H = ST.hide || [];
    const edBar = O.edit ? `<div class="bx-ed"><span><b>ผังแก้ไขได้</b> — กด <b style="color:#C62828">✕</b> ที่มุมกล่องเพื่อลบกล่องที่ไม่สำคัญ (ข้อมูลจริงไม่ถูกลบ ลบเฉพาะในผังนี้)${H.length ? ` · ลบแล้ว <b>${fmt0(H.length)}</b> กล่อง` : ""}</span>
      <span style="display:flex;flex-wrap:wrap;gap:6px;align-items:center"><input id="bxTt" value="${esc(ST.title || "")}" placeholder="ชื่อผัง (แสดงตอนพิมพ์ / นำเสนอ)" aria-label="ชื่อผัง">${H.length ? `<button type="button" class="btn" id="bxUn">ย้อนกลับ 1 กล่อง</button><button type="button" class="btn" id="bxLs">กล่องที่ลบ (${fmt0(H.length)})</button><button type="button" class="btn" id="bxRa">คืนทั้งหมด</button>` : ""}</span></div>` : "";
    box.innerHTML = `<div class="bx-card" id="bxCard">${edBar}
      ${O.edit && ST.title ? `<p class="bx-ttl">${esc(ST.title)}</p>` : ""}
      <div class="bx-tb"><div class="g"><label class="muted" for="bxF" style="font-size:.88rem">ศูนย์กลาง</label><select id="bxF">${opts}</select>
        ${O.splitOpt ? `<select id="bxSp" aria-label="การรวมกล่อง"><option value="1" ${ST.split !== false ? "selected" : ""}>บัญชีนอกคดี : แยกตามเลขบัญชี</option><option value="0" ${ST.split === false ? "selected" : ""}>บัญชีนอกคดี : รวมตามชื่อ</option></select>` : ""}
        <select id="bxL" aria-label="จำนวนกล่องต่อแถว">${[10, 25, 50, 100].map((v) => `<option value="${v}" ${v === ST.lim ? "selected" : ""}>${v} กล่องต่อแถว</option>`).join("")}</select></div>
        <div class="g"><button type="button" class="btn sq" id="bxZo" aria-label="ย่อ">−</button><span class="z" id="bxZ"></span><button type="button" class="btn sq" id="bxZi" aria-label="ขยาย">+</button><button type="button" class="btn" id="bxFit">พอดีจอ</button><button type="button" class="btn ${document.body.classList.contains("bx-fs") ? "pri" : ""}" id="bxFs">${document.body.classList.contains("bx-fs") ? "ออกจากเต็มจอ" : "เต็มจอ"}</button><button type="button" class="btn" id="bxPr">พิมพ์</button></div></div>
      <div class="bx-w" id="bxW"><div class="bx-s" id="bxS"><div class="bx-in" id="bxIn" style="width:${w}px;height:${h}px">${heads}<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${svg}</svg>${html}</div></div></div>
      <div class="bx-lg"><span><i></i>เส้นทึบ = ยอดรวม · จำนวนครั้ง</span><label><i class="d"></i><input type="checkbox" id="bxD" ${ST.dash ? "checked" : ""}> เส้นประ = โอนให้คนที่มีกล่องอยู่แล้ว ${fmt0(L.notes.dash)} คู่</label>
        ${L.notes.big ? `<span>ไม่คลี่ให้เอง ${fmt0(L.notes.big)} คน เพราะเงินหมุนเวียนมากกว่ายอดที่รับในผังหลายเท่า กด + เพื่อคลี่</span>` : ""}${O.note ? `<span>${O.note}</span>` : ""}<span>ซูม : ล้อเมาส์ (เต็มจอ) หรือ Ctrl + ล้อเมาส์ · ลากพื้นที่ว่างเพื่อเลื่อน</span><span>กล่อง ✓ = มี statement · ◎ = ตั้งเป็นศูนย์กลาง · คลิกกล่อง = ดูรายละเอียด</span></div></div>`;
    /* ซูม */
    const wrap = $("#bxW", box), inner = $("#bxIn", box), sizer = $("#bxS", box);
    const fitZ = () => Math.max(0.3, Math.min(1, (wrap.clientWidth - 8) / w));
    let z = ST.z || fitZ();
    const setZ = (v) => { z = Math.max(0.2, Math.min(3, v)); inner.style.transform = `scale(${z})`; sizer.style.width = w * z + "px"; sizer.style.height = h * z + "px"; $("#bxZ", box).textContent = Math.round(z * 100) + "%"; };
    setZ(z);
    $("#bxZo", box).onclick = () => { setZ(z - 0.1); ST.z = z; save(); };
    $("#bxZi", box).onclick = () => { setZ(z + 0.1); ST.z = z; save(); };
    $("#bxFit", box).onclick = () => { ST.z = 0; save(); setZ(fitZ()); };
    /* ล้อเมาส์ : เต็มจอ = ซูมได้เลย · ปกติ = กด Ctrl ค้างแล้วหมุน (ไม่ให้แย่งการเลื่อนหน้า) ; ซูมโดยจุดใต้เมาส์อยู่ที่เดิม */
    const zoomAt = (nz, cx, cy) => { const r = wrap.getBoundingClientRect(), px = (wrap.scrollLeft + cx - r.left) / z, py = (wrap.scrollTop + cy - r.top) / z; setZ(nz); wrap.scrollLeft = px * z - (cx - r.left); wrap.scrollTop = py * z - (cy - r.top); ST.z = z; save(); };
    wrap.addEventListener("wheel", (e) => {
      const fs = document.body.classList.contains("bx-fs");
      if (!fs && !e.ctrlKey) return;
      e.preventDefault(); const d = Math.max(-1, Math.min(1, -e.deltaY / 100));   /* ล้อ 1 ครั้ง = 5% (ทัชแพดหมุนละเอียดก็ซูมละเอียดตาม) */
      zoomAt(z * (1 + 0.05 * d), e.clientX, e.clientY);
    }, { passive: false });
    /* นิ้วสองนิ้วบนจอสัมผัส : ถ่าง/บีบ = ซูม */
    let pinch = null;
    wrap.addEventListener("touchstart", (e) => { if (e.touches.length === 2) { const [a, b] = e.touches; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z }; } }, { passive: true });
    wrap.addEventListener("touchmove", (e) => { if (!pinch || e.touches.length !== 2) return; e.preventDefault(); const [a, b] = e.touches, d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoomAt(pinch.z * (d / pinch.d), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); }, { passive: false });
    wrap.addEventListener("touchend", () => (pinch = null));
    /* ลากเพื่อเลื่อนผัง */
    let drag = null;
    wrap.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse" || e.target.closest(".bx,button")) return; drag = { x: e.clientX, y: e.clientY, l: wrap.scrollLeft, t: wrap.scrollTop }; wrap.style.cursor = "grabbing"; });
    addEventListener("pointermove", (e) => { if (!drag) return; wrap.scrollLeft = drag.l - (e.clientX - drag.x); wrap.scrollTop = drag.t - (e.clientY - drag.y); });
    addEventListener("pointerup", () => { drag = null; wrap.style.cursor = ""; });
    /* เต็มจอ : ทั้งหน้าเข้าเต็มจอ แล้วให้กรอบผังคลุมทั้งจอ — หน้าต่างรายละเอียด / ค้นหา / แจ้งเตือน จึงยังขึ้นทับได้ */
    $("#bxFs", box).onclick = async () => {
      if (document.body.classList.contains("bx-fs")) { document.body.classList.remove("bx-fs"); if (document.fullscreenElement) try { await document.exitFullscreen(); } catch (e) { } return again(); }
      document.body.classList.add("bx-fs"); try { await document.documentElement.requestFullscreen(); } catch (e) { }
      again();
    };
    $("#bxPr", box).onclick = () => { const z0 = z; setZ(Math.min(1, 1050 / w)); document.body.classList.add("bx-print"); setTimeout(() => { try { window.print(); } catch (e) { } document.body.classList.remove("bx-print"); setZ(z0); }, 100); };
    const again = () => chart(box, G, O);
    $("#bxF", box).onchange = (e) => { ST.focus = e.target.value; ST.exp = []; ST.col = []; ST.more = {}; ST.moreL = 0; save(); again(); };
    if ($("#bxSp", box)) $("#bxSp", box).onchange = (e) => { ST.split = e.target.value === "1"; ST.exp = []; ST.col = []; ST.more = {}; ST.moreL = 0; save(); O.rebuild(); };
    if (O.edit) {
      const t = $("#bxTt", box); if (t) t.onchange = () => { ST.title = t.value.trim(); save(); again(); };
      if ($("#bxUn", box)) $("#bxUn", box).onclick = () => { ST.hide.pop(); save(); O.rebuild(); };
      if ($("#bxRa", box)) $("#bxRa", box).onclick = () => { if (!confirm(`คืนกล่องที่ลบทั้งหมด ${ST.hide.length} กล่อง?`)) return; ST.hide = []; save(); O.rebuild(); };
      if ($("#bxLs", box)) $("#bxLs", box).onclick = () => {
        openModal("กล่องที่ลบออกจากผัง", `<div style="display:grid;gap:6px">${ST.hide.map((k) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line);border-radius:10px"><span>${esc((ST.hideName || {})[k] || k)}</span><button type="button" class="btn" data-unh="${esc(k)}">คืนกล่องนี้</button></div>`).join("")}</div>`, "sm");
        $("#mBody").onclick = (e) => { const b = e.target.closest("[data-unh]"); if (!b) return; ST.hide = ST.hide.filter((x) => x !== b.dataset.unh); save(); closeModal(); O.rebuild(); };
      };
    }
    $("#bxL", box).onchange = (e) => { ST.lim = +e.target.value; ST.more = {}; ST.moreL = 0; save(); again(); };
    $("#bxD", box).onchange = (e) => { ST.dash = e.target.checked; save(); again(); };
    const center = () => { const p = pos.get(focus); wrap.scrollTop = Math.max(0, (p.y + p.h / 2) * z - wrap.clientHeight / 2); };
    center();
    box.onclick = (e) => {
      const f = e.target.closest("[data-fc]"); if (f) { e.stopPropagation(); ST.focus = f.dataset.fc; ST.exp = []; ST.col = []; ST.more = {}; ST.moreL = 0; save(); toast("เปลี่ยนศูนย์กลางแล้ว"); return again(); }
      const x = e.target.closest("[data-ex]"); if (x) { e.stopPropagation(); const k = x.dataset.ex, open = x.textContent.trim() === "−"; ST.exp = ST.exp.filter((y) => y !== k); ST.col = ST.col.filter((y) => y !== k); (open ? ST.col : ST.exp).push(k); save(); return again(); }
      const rm = e.target.closest("[data-rm]"); if (rm) { e.stopPropagation(); ST.hide = [...new Set([...(ST.hide || []), rm.dataset.rm])]; ST.hideName = Object.assign(ST.hideName || {}, { [rm.dataset.rm]: N.get(rm.dataset.rm)?.name || "" }); save(); return O.rebuild(); }
      const ls = e.target.closest("[data-less]"); if (ls) { const k = ls.dataset.less; if (k === "L") ST.moreL = Math.max(10 - ST.lim, (ST.moreL || 0) - 10); else { ST.more = ST.more || {}; const b = +ls.dataset.base || ST.lim; ST.more[k] = Math.max(10, (ST.more[k] || b) - 10); } save(); return again(); }
      const m = e.target.closest("[data-more]"); if (m) { const k = m.dataset.more; if (k === "L") ST.moreL = (ST.moreL || 0) + 10; else { ST.more = ST.more || {}; ST.more[k] = (ST.more[k] || +m.dataset.base || Math.max(6, ST.lim - 2)) + 10; } save(); return again(); }
      const b = e.target.closest("[data-bk]"); if (b) { const k = b.dataset.bk, n = N.get(k); if (k.startsWith("p:") && n.stm) showPerson(k.slice(2)); else if (k.startsWith("a:") && n.stm) showAccount(k.slice(2)); else txByAcc(n, k); }
    };
    box.onkeydown = (e) => { if (e.key === "Enter" && e.target.matches(".bx")) e.target.click(); };
  }
  /* ออกจากเต็มจอด้วย Esc / ปุ่มของเบราว์เซอร์ / เปลี่ยนหน้า → คืนกรอบผังกลับที่เดิม */
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && document.body.classList.contains("bx-fs")) { document.body.classList.remove("bx-fs"); const b = $("#bxFs"); if (b) { b.textContent = "เต็มจอ"; b.classList.remove("pri"); } } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && document.body.classList.contains("bx-fs") && !document.fullscreenElement && $("#modal").hidden) { const b = $("#bxFs"); if (b) b.click(); } });
  /* รายการของกล่องหนึ่ง แยกตามบัญชีของคู่โอน : แต่ละบัญชีแสดงทุกยอดพร้อมวันเวลา */
  function txByAcc(n, k) {
    const ids = [...new Set([...n.inn.values(), ...n.out.values()].flatMap((e) => e.ids))], T = ids.map((id) => DB.T.get(id)).filter(Boolean).sort((a, b) => (a.dt < b.dt ? -1 : 1));
    const G = new Map();
    T.forEach((t) => { const ak = t._cp ? t._cp : [t.cpBank || "", dg(t.cpNo)].join("|"); if (!G.has(ak)) G.set(ak, { t0: t, L: [], i: 0, o: 0 }); const g = G.get(ak); g.L.push(t); t.amt > 0 ? (g.i += t.amt) : (g.o -= t.amt); });   /* i = คู่โอนโอนเข้าบัญชีในคดี · o = คู่โอนได้รับจากบัญชีในคดี */
    const accLab = (g) => { const t = g.t0; if (t._cp) { const a = DB.A.get(t._cp); return `${bankChip(a.bank)} <b>${esc(a.no)}</b> ${esc(accName(a))}`; } if (k === "cash") return `<b>ถอนเงินสด</b>`; return t.cpNo || t.cpBank ? `${t.cpBank ? bankChip(t.cpBank) : ""} <b>${esc(t.cpNo || "ไม่ทราบเลขบัญชี")}</b> ${esc(t.cpName || "")}` : `<b>ไม่ทราบเลขบัญชี</b> ${esc(t.cpName || "")}`; };
    const groups = [...G.values()].sort((a, b) => b.i + b.o - (a.i + a.o));
    const tot = groups.reduce((s, g) => s + g.i + g.o, 0);
    const per = k.startsWith("p:") ? k.slice(2) : n.pid || "";
    openModal(n.name, `${per ? `<p style="margin:0 0 10px"><button type="button" class="btn pri" data-open-per="${per}">เปิดหน้าบุคคล</button></p>` : ""}
      <p class="muted" style="margin:0 0 12px">${k === "cash" ? "" : `${fmt0(groups.length)} บัญชี · `}${fmt0(T.length)} ครั้ง · รวม <b class="num">${fmtB(tot)}</b> บาท</p>
      ${groups.map((g) => `<section style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px">
        <div style="display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:space-between"><span>${accLab(g)}</span><span class="muted" style="font-size:.88rem">${fmt0(g.L.length)} ครั้ง${g.i ? ` · โอนเข้าบัญชีในคดี <b class="num" style="color:#1565C0">${fmtB(g.i)}</b>` : ""}${g.o ? ` · ได้รับจากบัญชีในคดี <b class="num" style="color:#B3261E">${fmtB(g.o)}</b>` : ""}</span></div>
        <div class="scroll"><table class="tbl" style="margin-top:6px"><thead><tr><th>วันเวลา</th><th>${k === "cash" ? "ถอนจากบัญชี" : "ทิศทาง"}</th><th class="r">จำนวนเงิน (บาท)</th><th>ช่องทาง / สถานที่</th></tr></thead><tbody>${g.L.map((t) => { const a = DB.A.get(t.acc); return `<tr class="click" data-txid="${t.id}"><td class="num">${esc(dtTh(t.dt))}</td><td>${k === "cash" ? "" : t.amt > 0 ? "โอนให้ → " : "รับจาก ← "}${esc(accName(a))} <span class="muted">${esc(a.no)}</span></td><td class="r num"><b>${fmtB(Math.abs(t.amt))}</b></td><td class="muted">${esc([t.ch, t.loc].filter(Boolean).join(" · "))}</td></tr>`; }).join("")}</tbody></table></div></section>`).join("")}`, "xl");
  }
  /* ตัดกล่องที่ผู้ใช้ลบออก (และเส้นที่ต่อกับกล่องนั้น) ออกจากกราฟ — ข้อมูลจริงไม่เปลี่ยน */
  function without(G, H) {
    if (!H.size) return G;
    const N = new Map(), E = new Map();
    G.E.forEach((e, k) => { if (!H.has(e.s) && !H.has(e.d)) E.set(k, e); });
    G.N.forEach((n, k) => { if (H.has(k)) return; N.set(k, Object.assign({}, n, { out: new Map([...n.out].filter(([d]) => !H.has(d))), inn: new Map([...n.inn].filter(([s2]) => !H.has(s2))) })); });
    return { N, E };
  }
  window.BOX = { chart, newGraph, without };
  window.ANA_V = Object.assign(window.ANA_V || {}, { box: { label: "ผังเส้นเงิน", render(box, T) { const run = () => { use("cib_box"); chart(box, graph(T, ST.split !== false), { key: "cib_box", rebuild: run, splitOpt: true }); }; run(); } },
    /* ผังแก้ไขได้ : ใช้ผังเส้นเงินเป็นแม่แบบ ลบกล่องที่ไม่สำคัญออก ตั้งชื่อผัง แล้วพิมพ์ / นำเสนอ — แยกสถานะจากผังหลัก */
    boxed: { label: "ผังแก้ไขได้", render(box, T) { const run = () => { use("cib_box_ed"); chart(box, graph(T, ST.split !== false), { key: "cib_box_ed", rebuild: run, edit: true, splitOpt: true }); }; run(); } } });
})();
