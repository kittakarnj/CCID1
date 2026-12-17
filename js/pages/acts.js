/* เมนู ไล่เงินเรียงกรรม
   เกณฑ์นับ (ตั้งค่าได้ในแท็บ เลือกกรรม ; ค่าเริ่มต้นจาก DB.actsCfg ถ้ามี) :
   - บัญชีต้นทาง = บัญชีที่รับเงินจากการกระทำผิด (เริ่มต้น : กลุ่มที่มีคำว่า "รับบริจาค" / "รับเงิน")
   - กรรมฉ้อโกง = เงินที่ผู้เสียหาย / ผู้บริจาคโอนเข้าบัญชีต้นทางจริง จัดกลุ่ม ต่อรายการ / ต่อผู้โอนต่อวัน / ต่อผู้โอน
     ไม่นับเงินจากบัญชีในคดีที่มี statement และเงินจากบัญชีของผู้ต้องหาเอง
   - กรรมฟอกเงิน = เงินออกจากบัญชีต้นทาง 1 รายการ (โอน / ถอนเงินสด) = 1 กรรม เรียงตามเวลา
     ไม่นับ : ไปบัญชีกลุ่มที่ยกเว้น (เช่น ช่วยเหลือจริง) · ย้ายระหว่างบัญชีต้นทางด้วยกัน · ค่าธรรมเนียม/ภาษี · ไม่ระบุผู้รับ
   - ทอดถัดไป = ไล่ตามสัดส่วนของเงินแต่ละกรรมในบัญชี ณ เวลาที่โอน (ไม่ปนยอดคงเหลือเดิม) ใช้บรรยายประกอบ ไม่นับกรรมเพิ่ม
     เป็นการไล่ตามลำดับเวลา ไม่ใช่การระบุตัวเงิน ; ยอดปลายทางของทุกกรรมรวมเท่ายอดกรรมเสมอ */
"use strict";
(() => {
  const CSS = `
.ac-top{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0;border-radius:var(--r);overflow:hidden}
.ac-top>div{padding:20px 22px;display:grid;gap:4px;align-content:start}
.ac-top .fr{background:#1B5E3B;color:#fff}.ac-top .ld{background:var(--navy);color:#fff}
.ac-top small{color:#C9D6E6}.ac-top b{font-size:clamp(1.8rem,4.4vw,2.8rem);line-height:1.05;color:#FFD403;font-weight:800}
.ac-top p{margin:.2em 0 0;color:#E6ECF5;font-size:.92rem}
@media (max-width:700px){.ac-top{grid-template-columns:minmax(0,1fr)}}
.cfg{display:grid;gap:12px}
.cfg h3{margin:0 0 4px;font-size:.95rem;color:var(--nv)}
.cfg .chips button[aria-pressed=true]{background:var(--navy);border-color:var(--navy);color:#fff}
.cfg .hint{margin:0}
.ckt td:first-child{width:44px}
.ckt input{width:20px;height:20px;accent-color:var(--navy)}
.wit{display:inline-block;margin-left:6px;padding:0 8px;border-radius:20px;background:#FFD403;color:#00264D;font-size:.75rem;font-weight:700}
.ends{display:flex;height:8px;border-radius:4px;overflow:hidden;background:var(--soft);min-width:90px}
.ends i{display:block;height:100%}
.tlx{display:block}
.tlx text{font-family:inherit}
.rp-tb{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin:12px 0}
.paper{background:#fff;color:#000;padding:clamp(18px,4vw,48px);border:1px solid var(--line);border-radius:6px;font-family:"Sarabun",serif;font-size:15px;line-height:1.6;max-width:900px;margin:0 auto;box-shadow:var(--shadow)}
.paper h1{font-size:20px;text-align:center;margin:0 0 4px}
.paper h2{font-size:16px;margin:22px 0 8px;border-bottom:1px solid #000;padding-bottom:2px;color:#000}
.paper h1{color:#000}
.paper .c{text-align:center;margin:0}
.paper table{width:100%;border-collapse:collapse;font-size:13.5px;margin:6px 0}
.paper th,.paper td{border:1px solid #000;padding:4px 6px;vertical-align:top;text-align:left}
.paper td.r,.paper th.r{text-align:right}
.paper .note{font-size:13px}
@media print{body.rp-print #app>*:not(#col),body.rp-print #col>*:not(#main),body.rp-print .rp-hide{display:none!important}body.rp-print .paper{border:0;box-shadow:none;padding:0;max-width:none}}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  let styled = false, ENG = null;
  const KEY = "cib_acts";
  const ST = Object.assign({ tab: "pick", sel: null, mo: "", who: "" }, LS.get(KEY, {}));
  const save = () => LS.set(KEY, ST);
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const thDate = () => { const d = new Date(); return `${d.getDate()} ${TH_MF[d.getMonth()]} ${d.getFullYear() + 543}`; };

  /* ---------- ตั้งค่าเกณฑ์ ---------- */
  function cfg() {
    const d = DB.actsCfg || {}, L = LS.get("cib_acts_cfg", {}) || {};
    const src = (L.src || d.src || DB.accounts.filter((a) => a.stm && /รับบริจาค|รับเงิน/.test(a.group || "")).map((a) => a.id)).filter((id) => DB.A.get(id));
    const groups = [...new Set(DB.accounts.map((a) => a.group).filter(Boolean))];
    const excl = L.excl || d.excl || groups.filter((g) => /ช่วยเหลือ|สาธารณกุศล|การกุศล|คืนเงิน/.test(g));
    return { src, excl, fby: L.fby || d.fraudBy || "day" };
  }
  const setCfg = (o) => { LS.set("cib_acts_cfg", Object.assign(cfg(), o)); ENG = null; };

  /* ---------- นับกรรม + ไล่ตามสัดส่วน ---------- */
  function engine() {
    const C = cfg(), sig = JSON.stringify(C);
    if (ENG && ENG.db === DB && ENG.sig === sig) return ENG;
    const SRC = new Set(C.src), EX = new Set(C.excl), sus = new Set(DB.persons.filter((p) => p.role === "ผู้ต้องหา").map((p) => p.id));
    const recip = (t) => { const cp = t._cp && DB.A.get(t._cp); if (cp) return { per: cp.owner || "", lab: accName(cp), acc: cp.id }; const m = t.cpName && matchPerson(t.cpName); return { per: m ? m.id : "", lab: t.cpName || t.cpNo || t.ch, acc: "" }; };
    /* กรรมฉ้อโกง */
    const FR = new Map();
    for (const t of DB.tx) {
      if (!SRC.has(t.acc) || t.amt <= 0) continue;
      const cp = t._cp && DB.A.get(t._cp); if (cp && (cp.stm || (cp.owner && sus.has(cp.owner)) || SRC.has(cp.id))) continue;
      const who = String(t.cpNo || "").replace(/\D/g, "") || nameKey(t.cpName) || "ไม่ระบุ";
      const k = C.fby === "tx" ? t.id : C.fby === "person" ? who : who + "|" + t.dt.slice(0, 10);
      if (!FR.has(k)) { const m = t.cpName && matchPerson(t.cpName), p = m && DB.P.get(m.id); FR.set(k, { name: t.cpName || t.cpNo || "ไม่ระบุชื่อ", bank: t.cpBank || "", no: t.cpNo || "", dt: t.dt, hi: t.dt, n: 0, amt: 0, accs: new Set(), ids: [], wit: p && /พยาน|ผู้เสียหาย/.test(p.role || "") ? p.id : "" }); }
      const f = FR.get(k); f.n++; f.amt += t.amt; f.accs.add(t.acc); f.ids.push(t.id); if (t.dt > f.hi) f.hi = t.dt;
    }
    const fraud = [...FR.values()].sort((a, b) => (a.dt < b.dt ? -1 : 1)); fraud.forEach((f, i) => (f.no = i + 1));
    /* กรรมฟอกเงิน + รายการที่ไม่นับ */
    const acts = [], skip = [];
    for (const t of DB.tx) {
      if (!SRC.has(t.acc) || t.amt >= 0) continue;
      const cp = t._cp && DB.A.get(t._cp); let why = "";
      if (cp && SRC.has(cp.id)) why = "ย้ายระหว่างบัญชีต้นทาง";
      else if (cp && EX.has(cp.group)) why = "ไปบัญชีกลุ่ม " + cp.group + " (ยกประโยชน์ให้ผู้ต้องหา)";
      else if (/ค่าธรรมเนียม|ภาษี|ดอกเบี้ย/.test((t.ch || "") + (t.desc || ""))) why = "รายการของธนาคาร";
      else if (!isCash(t) && !cp && !t.cpNo && !t.cpName) why = "ไม่ระบุผู้รับ";
      if (why) { skip.push({ t, why }); continue; }
      const r = recip(t); acts.push({ id: t.id, t, amt: -t.amt, cash: isCash(t), per: r.per, lab: isCash(t) ? "ถอนเงินสด" + (t.loc ? " · " + t.loc : "") : r.lab, acc: r.acc });
    }
    acts.forEach((a, i) => (a.no = i + 1));
    const LA = new Map(acts.map((a) => [a.id, a]));
    /* ไล่ตามสัดส่วน */
    const S = new Map(), st = (id) => { if (!S.has(id)) S.set(id, { tot: 0, sh: new Map(), hop: new Map() }); return S.get(id); };
    acts.forEach((a) => { a.steps = []; a.ends = new Map(); });
    const end = (a, k, lab, v) => { if (!a.ends.has(k)) a.ends.set(k, { k, lab, v: 0 }); a.ends.get(k).v += v; };
    const byNo = acts;
    for (const t of DB.tx) {
      const A = DB.A.get(t.acc); if (!A || !A.stm) continue;
      const s = st(t.acc), before = t.bal != null ? t.bal - t.amt : s.tot;
      if (t.amt > 0) { s.tot = before + t.amt; continue; }
      const v = -t.amt, P = new Map(), act = LA.get(t.id);
      if (act) P.set(act.no, v);
      else if (s.sh.size) { const f = before > 0 ? Math.min(1, v / before) : 1; for (const [k, x] of s.sh) { const o = x * f; if (o > 1e-9) { P.set(k, o); const r = x - o; if (r > 1e-9) s.sh.set(k, r); else s.sh.delete(k); } } }
      s.tot = before - v;
      if (!P.size) continue;
      const cp = t._cp && DB.A.get(t._cp);
      let toK, toLab, kind;
      if (isCash(t)) { toK = "cash"; toLab = "ถอนเงินสด"; kind = "cash"; }
      else if (cp && cp.stm) { toK = "a:" + cp.id; toLab = accName(cp) + " · " + cp.bank; kind = "acc"; }
      else if (cp) { toK = "a:" + cp.id; toLab = accName(cp) + " · " + cp.bank + " (ไม่มี statement)"; kind = "acc2"; }
      else { const m = t.cpName && matchPerson(t.cpName); toK = m ? "p:" + m.id : "x:" + (t.cpNo || t.cpName || t.ch); toLab = (t.cpName || t.cpNo || t.ch) + (m ? " (บัญชีนอกคดี)" : ""); kind = m ? "per" : "out"; }
      for (const [k, o] of P) {
        const a = byNo[k - 1], hop = act ? 1 : (s.hop.get(k) || 1) + 1;
        a.steps.push({ t, from: t.acc, toK, toLab, kind, v: o, hop });
        if (kind === "acc") { const d = st(cp.id); d.sh.set(k, (d.sh.get(k) || 0) + o); d.hop.set(k, hop); }
        else end(a, toK, toLab, o);
      }
    }
    S.forEach((s, id) => s.sh.forEach((x, k) => { if (x > 0.005) { const a = byNo[k - 1]; a.steps.push({ t: null, from: id, toK: "stay:" + id, toLab: "ค้างใน " + accName(DB.A.get(id)) + " · " + DB.A.get(id).bank, kind: "stay", v: x, hop: (s.hop.get(k) || 1) }); end(a, "stay:" + id, "ค้างใน " + accName(DB.A.get(id)) + " · " + DB.A.get(id).bank, x); } }));
    acts.forEach((a) => (a.endL = [...a.ends.values()].sort((x, y) => y.v - x.v)));
    return (ENG = { db: DB, sig, C, fraud, acts, skip });
  }
  const ENDC = (k) => k === "cash" ? "#C77700" : k.startsWith("stay") ? "#9AA8BA" : k.startsWith("p:") ? perColor(k.slice(2)) : k.startsWith("a:") ? (DB.A.get(k.slice(2)).owner ? perColor(DB.A.get(k.slice(2)).owner) : "#6A1B9A") : "#8E2A23";
  const endsBar = (a) => `<div class="ends" title="${esc(a.endL.map((e) => `${e.lab} ${fmtB(e.v)}`).join(" · "))}">${a.endL.map((e) => `<i style="width:${(e.v / a.amt) * 100}%;background:${ENDC(e.k)}"></i>`).join("")}</div>`;
  const selected = (E) => { if (ST.sel == null) return E.acts; const S = new Set(ST.sel); return E.acts.filter((a) => S.has(a.id)); };
  /* ผู้รับ = บัญชีผู้รับ (บุคคลเดียวมีหลายบัญชีได้) ; นอกคดีที่จับชื่อได้ = บุคคล ; ไม่รู้จัก = ชื่อในรายการ */
  const recipName = (a) => { if (a.cash) return "ถอนเงินสด"; if (a.acc) { const x = DB.A.get(a.acc); return `${accName(x)} · ${x.bank} ${x.no}`; } return a.per ? DB.P.get(a.per).name + " (บัญชีนอกคดี)" : a.lab; };
  const recipKey = (a) => a.cash ? "cash" : a.acc ? "a:" + a.acc : a.per ? "p:" + a.per : "x:" + a.lab;

  /* ---------- หน้า ---------- */
  function page(el) {
    const E = engine(), sel = selected(E), F = E.fraud;
    const fsum = F.reduce((s, f) => s + f.amt, 0), lsum = sel.reduce((s, a) => s + a.amt, 0);
    el.innerHTML = `<div class="grid">
      <div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ไล่เงินเรียงกรรม</h1><p class="muted" style="margin:.35em 0 0">บัญชีต้นทาง ${E.C.src.length ? E.C.src.map((id) => esc(accName(DB.A.get(id)) + " " + DB.A.get(id).bank)).join(" · ") : "<b>ยังไม่ได้เลือก — ตั้งค่าในแท็บ เลือกกรรม</b>"}</p></div>
      <div class="ac-top"><div class="fr"><small>กรรมฉ้อโกง</small><b class="num">${fmt0(F.length)} กรรม</b><p>เงินที่ผู้เสียหายโอนเข้าจริง ${fmtB(fsum)} บาท · ${{ tx: "นับต่อรายการโอน", day: "นับต่อผู้โอนต่อวัน", person: "นับต่อผู้โอน" }[E.C.fby]}${F.some((f) => f.wit) ? ` · เป็นพยาน/ผู้เสียหายในคดี ${F.filter((f) => f.wit).length} กรรม` : ""}</p></div>
        <div class="ld"><small>กรรมฟอกเงิน${ST.sel != null ? " (ที่เลือก)" : ""}</small><b class="num">${fmt0(sel.length)} กรรม</b><p>${fmtB(lsum)} บาท${ST.sel != null ? ` · จากทั้งหมด ${fmt0(E.acts.length)} กรรม` : ""} · ไม่นับเป็นกรรม ${fmt0(E.skip.length)} รายการ</p></div></div>
      <section class="card"><div class="vt" role="tablist">${[["pick", "เลือกกรรม"], ["flow", "ผังเส้นเงิน"], ["time", "ตามเวลา"], ["fraud", "กรรมฉ้อโกง"], ["laund", "กรรมฟอกเงิน"], ["rpt", "ออกรายงาน"]].map(([k, l]) => `<button type="button" role="tab" data-at="${k}" aria-selected="${ST.tab === k}">${l}</button>`).join("")}</div><div id="acV"></div></section></div>`;
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-at]"); if (!b) return; ST.tab = b.dataset.at; save(); $$(".vt button", el).forEach((x) => x.setAttribute("aria-selected", String(x === b))); view(el); };
    view(el);
  }
  function view(el) {
    const box = $("#acV", el), E = engine(); box.onclick = null; box.onchange = null; box.oninput = null;
    ({ pick: pickView, flow: flowView, time: timeView, fraud: fraudView, laund: laundView, rpt: rptView }[ST.tab] || pickView)(box, E, el);
  }

  /* ---------- แท็บ เลือกกรรม ---------- */
  function pickView(box, E, el) {
    const groups = [...new Set(DB.accounts.map((a) => a.group).filter(Boolean))], C = E.C;
    const months = [...new Set(E.acts.map((a) => a.t.dt.slice(0, 7)))].sort(), whos = [...new Map(E.acts.map((a) => [recipKey(a), recipName(a)]))];
    const vis = E.acts.filter((a) => (!ST.mo || a.t.dt.startsWith(ST.mo)) && (!ST.who || recipKey(a) === ST.who));
    const S = new Set(ST.sel == null ? E.acts.map((a) => a.id) : ST.sel);
    box.innerHTML = `<div class="cfg mt">
      <div><h3>บัญชีต้นทาง (รับเงินจากการกระทำผิด)</h3><div class="chips" data-cf="src">${DB.accounts.filter((a) => a.stm).map((a) => `<button type="button" data-v="${a.id}" aria-pressed="${C.src.includes(a.id)}">${esc(short(accName(a), 22))} · ${esc(a.bank)}</button>`).join("")}</div></div>
      <div><h3>กลุ่มบัญชีปลายทางที่ไม่นับเป็นกรรมฟอกเงิน</h3><div class="chips" data-cf="excl">${groups.map((g) => `<button type="button" data-v="${esc(g)}" aria-pressed="${C.excl.includes(g)}">${esc(g)}</button>`).join("")}</div></div>
      <div><h3>นับกรรมฉ้อโกง</h3><div class="chips" data-cf="fby">${[["tx", "ต่อรายการโอน"], ["day", "ต่อผู้โอนต่อวัน"], ["person", "ต่อผู้โอน (รวมทุกวัน)"]].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${C.fby === k}">${l}</button>`).join("")}</div>
      <p class="hint">เปลี่ยนเกณฑ์แล้วเลขกรรมจะเรียงใหม่ทันที · ตั้งค่าจำไว้ในเครื่องนี้ (ผู้ดูแลกำหนดค่าเริ่มต้นของทั้งทีมได้ที่ actsCfg ในไฟล์ข้อมูล)</p></div></div>
      <div class="x-h" style="display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:18px 0 8px"><h3 style="margin:0;font-size:1.05rem;color:var(--nv)">กรรมฟอกเงินที่จะใช้ในผัง ตามเวลา และรายงาน</h3>
        <div class="an-r"><select id="pkMo" aria-label="เดือน"><option value="">ทุกเดือน</option>${months.map((m) => `<option value="${m}" ${ST.mo === m ? "selected" : ""}>${TH_MF[m.slice(5) - 1]} ${+m.slice(0, 4) + 543}</option>`).join("")}</select>
        <select id="pkWho" aria-label="ผู้รับ"><option value="">ทุกผู้รับ</option>${whos.map(([k, l]) => `<option value="${esc(k)}" ${ST.who === k ? "selected" : ""}>${esc(short(l, 30))}</option>`).join("")}</select>
        <button type="button" class="btn" data-pa="on">เลือกที่แสดง (${vis.length})</button><button type="button" class="btn" data-pa="off">ไม่เลือกที่แสดง</button><button type="button" class="btn" data-pa="all">เลือกทั้งหมด</button></div></div>
      <p class="hint" style="margin:0 0 8px">เลือกอยู่ ${fmt0(S.size)} จาก ${fmt0(E.acts.length)} กรรม · ${fmtB(E.acts.filter((a) => S.has(a.id)).reduce((s, a) => s + a.amt, 0))} บาท</p>
      ${vis.length ? `<div class="scroll"><table class="tbl ckt"><thead><tr><th></th><th>กรรมที่</th><th>วันเวลา</th><th>ผู้รับ / ปลายทาง</th><th class="r">จำนวนเงิน</th></tr></thead><tbody>${vis.map((a) => `<tr><td><input type="checkbox" data-ck="${esc(a.id)}" ${S.has(a.id) ? "checked" : ""} aria-label="เลือกกรรมที่ ${a.no}"></td><td class="num">${a.no}</td><td class="num">${dtTh(a.t.dt)}</td><td>${a.per ? perDot(a.per) : ""}${esc(short(a.lab, 40))}</td><td class="r num">${fmtB(a.amt)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ไม่มีกรรมตามตัวกรอง</div>`}`;
    const commit = (set) => { ST.sel = set.size === E.acts.length ? null : [...set]; save(); page(el); };
    box.onclick = (e) => {
      const c = e.target.closest("[data-cf] [data-v]"); if (c) { const k = c.parentElement.dataset.cf, v = c.dataset.v; if (k === "fby") setCfg({ fby: v }); else { const L = new Set(cfg()[k]); L.has(v) ? L.delete(v) : L.add(v); setCfg({ [k]: [...L] }); } ST.sel = null; save(); return page(el); }
      const p = e.target.closest("[data-pa]"); if (p) { const s = new Set(S); if (p.dataset.pa === "all") return commit(new Set(E.acts.map((a) => a.id))); vis.forEach((a) => (p.dataset.pa === "on" ? s.add(a.id) : s.delete(a.id))); return commit(s); }
    };
    box.onchange = (e) => {
      if (e.target.id === "pkMo") { ST.mo = e.target.value; save(); return pickView(box, E, el); }
      if (e.target.id === "pkWho") { ST.who = e.target.value; save(); return pickView(box, E, el); }
      const ck = e.target.closest("[data-ck]"); if (ck) { const s = new Set(S); ck.checked ? s.add(ck.dataset.ck) : s.delete(ck.dataset.ck); ST.sel = s.size === E.acts.length ? null : [...s]; save(); const pg = $("#main"); const y = scrollY; page(pg); scrollTo(0, y); }
    };
  }

  /* ---------- แท็บ ผังเส้นเงิน ---------- */
  /* ผังเส้นเงินของกรรมที่เลือก : แบบกล่อง (ค่าเริ่มต้น เหมือนหน้าวิเคราะห์เส้นเงิน) หรือ แบบน้ำตก */
  function flowView(box, E) {
    const sel = selected(E); if (!sel.length) { box.innerHTML = `<div class="empty">ยังไม่ได้เลือกกรรมฟอกเงิน</div>`; return; }
    const mode = ST.fm === "sankey" || !window.BOX ? "sankey" : ST.fm === "boxed" ? "boxed" : "box";
    box.innerHTML = `<div class="seg" role="group" aria-label="รูปแบบผัง" style="display:flex;gap:6px;margin-bottom:10px">${[["box", "แบบกล่อง"], ["boxed", "แก้ไขได้ (ลบกล่อง)"], ["sankey", "แบบน้ำตก"]].map(([k, l]) => `<button type="button" class="btn ${mode === k ? "pri" : ""}" data-fm="${k}">${l}</button>`).join("")}</div><div id="acFl"></div>`;
    $$("[data-fm]", box).forEach((b) => (b.onclick = () => { ST.fm = b.dataset.fm; save(); flowView(box, E); }));
    const host = $("#acFl", box);
    if (mode !== "sankey") return boxFlow(host, E, sel, mode === "boxed");
    sankeyFlow(host, E, sel);
  }
  function boxFlow(host, E, sel, edit) {
    const G = BOX.newGraph(), accK = (id) => { const a = DB.A.get(id); return a && a.owner && DB.P.get(a.owner) ? "p:" + a.owner : "a:" + id; };
    const nodeFor = (key, lab) => {
      if (key.startsWith("a:")) { const a = DB.A.get(key.slice(2)), k = accK(a.id), n = G.mk(k, k.startsWith("p:") ? DB.P.get(a.owner).name : accName(a) || a.no, k.startsWith("p:") ? "per" : "acc"); n.nos.add(a.no); if (a.stm) n.stm = true; if (a.imported) n.imp = true; return k; }
      if (key === "cash") { G.mk("cash", "ถอนเงินสด", "cash"); return "cash"; }
      if (key.startsWith("stay:")) { const k = "stay:" + (lab || ""); G.mk(k, lab || "ยังค้างในบัญชี", "unk"); return k; }   /* ค้างหลายบัญชีของคนเดียวกัน = กล่องเดียว */
      if (key.startsWith("p:") && DB.P.get(key.slice(2))) { G.mk(key, DB.P.get(key.slice(2)).name, "per"); return key; }
      G.mk("x:" + key, lab || key, "ext"); return "x:" + key;
    };
    E.C.src.forEach((id) => nodeFor("a:" + id));
    /* ซ้าย : ผู้โอนเงิน (กรรมฉ้อโกง) เข้าบัญชีต้นทาง */
    for (const f of E.fraud) { const to = accK([...f.accs][0]), dk = "d:" + nameKey(f.name); if (!G.N.has(to)) continue; const m = f.name && matchPerson(f.name); const key = m && DB.P.get(m.id) ? nodeFor("p:" + m.id) : (G.mk(dk, f.name, "ext"), dk); G.ed(key, to, f.amt, f.ids || [], f.no); }
    /* ขวา : เงินของกรรมที่เลือก ไล่ตามสัดส่วนทุกทอด */
    for (const a of sel) for (const s of a.steps) { const f = nodeFor("a:" + s.from), d = nodeFor(s.toK, s.toLab.replace(/ · [A-Z]+( \(ไม่มี statement\))?$/, "")); G.ed(f, d, s.v, s.t ? [s.t.id] : [], a.no); }
    BOX.chart(host, G, { key: edit ? "cib_box_acts_ed" : "cib_box_acts", edit, rebuild: () => boxFlow(host, E, sel, edit), cands: [...new Set(E.C.src.map(accK))], inLab: "รับ", outLab: "ส่งต่อ", empty: "ไม่มีเส้นเงินของกรรมที่เลือก",
      note: `ผังของ ${fmt0(sel.length)} กรรมที่เลือก · ตัวเลขบนเส้น = เงินของกรรมที่ไหลผ่าน (ไล่ตามสัดส่วน) · จำนวนกรรม/ครั้ง` });
  }
  function sankeyFlow(box, E, sel) {
    const N = new Map(), M = new Map();
    const node = (k, lab, kind, ref) => { if (!N.has(k)) N.set(k, { k, lab, kind, ref, vi: 0, vo: 0 }); return N.get(k); };
    const nodeOf = (k, lab, kind) => {
      if (k.startsWith("a:")) { const a = DB.A.get(k.slice(2)); return node(k, accName(a), a.stm ? "acc" : "acc2", a.id); }
      if (k === "cash") return node(k, "ถอนเงินสด", "cash");
      if (k.startsWith("stay:")) return node(k, lab, "stay");
      if (k.startsWith("p:")) return node(k, DB.P.get(k.slice(2)).name + " (บัญชีนอกคดี)", "per", k.slice(2));
      return node(k, lab, kind || "out");
    };
    for (const a of sel) for (const s of a.steps) {
      const f = nodeOf("a:" + s.from), d = nodeOf(s.toK, s.toLab.replace(/ · [A-Z]+( \(ไม่มี statement\))?$/, ""), s.kind);
      const k = f.k + ">" + d.k; if (!M.has(k)) M.set(k, { s: f, d, v: 0, ids: [], acts: new Set() }); const e = M.get(k); e.v += s.v; if (s.t) e.ids.push(s.t.id); e.acts.add(a.no); f.vo += s.v; d.vi += s.v;
    }
    ANA.sankey(box, { N: [...N.values()], E: [...M.values()] }, {
      legend: `<span style="--c:#C77700">ถอนเงินสด</span><span style="--c:#8E2A23">ปลายทางภายนอก</span><span style="--c:#9AA8BA">ยังค้างในบัญชี</span><span style="--c:var(--nv)">บัญชีในคดี (สีตามเจ้าของ)</span>`,
      note: `ผังของ ${fmt0(sel.length)} กรรม · ทอดแรก = ตัวกรรม ทอดถัดไปไล่ตามสัดส่วน (บรรยายประกอบ ไม่นับกรรมเพิ่ม) · กดเส้นดูกรรมที่ผ่าน`,
      onEdge: (e) => { const L = sel.filter((a) => e.acts.has(a.no)); openModal(`${e.s.lab} → ${e.d.lab}`, `<p class="muted" style="margin:0 0 10px">ส่วนของเงินกรรมที่เลือก <b class="num">${fmtB(e.v)}</b> บาท · ผ่านเส้นนี้ ${fmt0(L.length)} กรรม</p>${actTable(L.slice(0, 200))}`); }
    });
  }
  const actTable = (L) => `<div class="scroll"><table class="tbl stack"><thead><tr><th>กรรมที่</th><th>วันเวลา</th><th>ผู้รับ / ปลายทาง</th><th class="r">จำนวนเงิน</th><th>ไปจบที่</th></tr></thead><tbody>${L.map((a) => `<tr class="click" data-act="${a.no}"><td class="num"><b>${a.no}</b></td><td class="num">${dtTh(a.t.dt)}</td><td>${a.per ? perDot(a.per) : ""}${esc(short(a.lab, 38))}</td><td class="r num">${fmtB(a.amt)}</td><td>${endsBar(a)}<small class="muted">${esc(short(a.endL[0] ? a.endL[0].lab : "", 26))} ${a.endL[0] ? Math.round((a.endL[0].v / a.amt) * 100) + "%" : ""}</small></td></tr>`).join("")}</tbody></table></div>`;
  function actDetail(no) {
    const a = engine().acts[no - 1]; if (!a) return;
    const A = DB.A.get(a.t.acc);
    openModal(`กรรมฟอกเงินที่ ${a.no}`, `${kv([["วันเวลา", dtTh(a.t.dt)], ["จากบัญชี", `<a href="#" data-acc="${A.id}">${esc(accName(A))} · ${esc(A.bank)} ${esc(A.no)}</a>`], ["ผู้รับ / ปลายทาง", `${a.per ? perDot(a.per) + `<a href="#" data-per="${a.per}">${esc(DB.P.get(a.per).name)}</a> · ` : ""}${esc(a.lab)}`], ["ช่องทาง", esc(a.t.ch)], ["จำนวนเงิน", `<b class="num">${fmtB(a.amt)} บาท</b>`], ["รายการต้นฉบับ", `<a href="#" data-txid="${esc(a.t.id)}">${esc(a.t.id)}</a>`]])}
      <h3 style="margin:18px 0 8px;font-size:1rem">ไปจบที่ (ไล่ตามสัดส่วน)</h3>${endsBar(a)}<div class="scroll"><table class="tbl"><tbody>${a.endL.map((e) => `<tr><td><i class="pdot" style="background:${ENDC(e.k)}"></i>${esc(e.lab)}</td><td class="r num">${fmtB(e.v)}</td><td class="r num">${((e.v / a.amt) * 100).toFixed(1)}%</td></tr>`).join("")}</tbody></table></div>
      <h3 style="margin:18px 0 8px;font-size:1rem">ทอดถัดไป ${fmt0(a.steps.length - 1)} ทอด <small class="muted">(บรรยายประกอบ ไม่นับเป็นกรรมเพิ่ม)</small></h3>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>ทอด</th><th>วันเวลา</th><th>จาก → ไป</th><th class="r">ส่วนของกรรมนี้</th></tr></thead><tbody>${a.steps.slice(0, 300).map((s) => `<tr ${s.t ? `class="click" data-txid="${esc(s.t.id)}"` : ""}><td class="num">${s.hop}</td><td class="num">${s.t ? dtTh(s.t.dt) : "สิ้นสุดข้อมูล"}</td><td>${esc(short(accName(DB.A.get(s.from)), 22))} → ${esc(short(s.toLab, 34))}</td><td class="r num">${fmtB(s.v)}${s.t && Math.abs(s.t.amt) - s.v > 0.5 ? `<br><small class="muted">จาก ${fmtB(Math.abs(s.t.amt))}</small>` : ""}</td></tr>`).join("")}</tbody></table></div>
      <p class="hint">ทอดถัดไปคำนวณตามสัดส่วนเงินของกรรมนี้ในบัญชี ณ เวลาที่โอน เป็นข้อสันนิษฐานตามลำดับเวลา ไม่ใช่การระบุตัวเงิน</p>`);
  }

  /* ---------- แท็บ ตามเวลา ---------- */
  function timeView(box, E) {
    const sel = selected(E), F = E.fraud; if (!sel.length && !F.length) { box.innerHTML = `<div class="empty">ไม่มีกรรม</div>`; return; }
    const by = new Map(); sel.forEach((a) => { const k = recipKey(a), x = a.acc && DB.A.get(a.acc); if (!by.has(k)) by.set(k, { lab: x ? short(accName(x), 13) + " · " + x.bank : short(recipName(a), 20), v: 0, L: [] }); const r = by.get(k); r.v += a.amt; r.L.push(a); });
    let rows = [...by.values()].sort((a, b) => b.v - a.v); if (rows.length > 9) { const rest = rows.slice(8); rows = rows.slice(0, 8).concat([{ lab: `ผู้รับอื่น ${rest.length} ราย`, v: 0, L: rest.flatMap((r) => r.L) }]); }
    box.innerHTML = `<p class="hint" style="margin:12px 0 6px">แถวบนสุด = กรรมฉ้อโกง (เงินเข้า) · แถวถัดไป = กรรมฟอกเงินแยกตามผู้รับ · ขนาดจุดตามยอดเงิน · กดจุดเพื่อดูรายละเอียด</p><div class="scroll"><svg class="tlx" id="tlx" role="img" aria-label="กรรมตามเวลา"></svg></div>`;
    const svg = $("#tlx", box), all = [...F.map((f) => f.dt), ...sel.map((a) => a.t.dt)].sort(), t0 = all[0], t1 = all[all.length - 1];
    const ms = (s) => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0);
    const draw = () => {
      const W = Math.max(720, box.clientWidth), LW = 170, rh = 44, H = 40 + (rows.length + 1) * rh + 10, a0 = ms(t0), a1 = Math.max(ms(t1), a0 + 864e5);
      const X = (s) => LW + 14 + ((ms(s) - a0) / (a1 - a0)) * (W - LW - 34), Y = (i) => 34 + i * rh + rh / 2;
      const vm = Math.max(1, ...F.map((f) => f.amt), ...sel.map((a) => a.amt)), R = (v) => 2.5 + 11 * Math.sqrt(v / vm);
      let g = "";
      const d0 = new Date(a0), d1 = new Date(a1);
      for (let y = d0.getUTCFullYear(), m = d0.getUTCMonth(); y < d1.getUTCFullYear() || (y === d1.getUTCFullYear() && m <= d1.getUTCMonth()); m++, (m > 11 && ((m = 0), y++))) { const s = `${y}-${String(m + 1).padStart(2, "0")}-01 00:00`; if (ms(s) < a0) continue; g += `<line x1="${X(s)}" x2="${X(s)}" y1="24" y2="${H - 8}" stroke="var(--line)"/><text x="${X(s) + 4}" y="18" font-size="11.5" fill="var(--mut)">${TH_M[m]} ${String((y + 543) % 100)}</text>`; }
      g += `<rect x="0" y="${Y(0) - rh / 2 + 3}" width="${W}" height="${rh - 6}" fill="#1B7A4A" opacity=".07"/><text x="${LW - 8}" y="${Y(0) + 4}" text-anchor="end" font-size="12.5" font-weight="700" fill="#1B7A4A">กรรมฉ้อโกง ${fmt0(F.length)}</text>`;
      g += F.map((f) => `<circle cx="${X(f.dt)}" cy="${Y(0)}" r="${R(f.amt)}" fill="#1B7A4A" fill-opacity=".45" stroke="#1B7A4A" data-fr="${f.no}" style="cursor:pointer"><title>กรรมฉ้อโกงที่ ${f.no} · ${esc(f.name)} · ${fmtB(f.amt)}</title></circle>`).join("");
      rows.forEach((r, i) => {
        const y = Y(i + 1), c0 = r.L[0], col = c0.cash ? "#C77700" : c0.per && r.L.every((a) => a.per === c0.per) ? perColor(c0.per) : "#8E2A23";
        g += `<line x1="${LW}" x2="${W}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${LW - 8}" y="${y + 4}" text-anchor="end" font-size="12.5" fill="var(--ink)">${esc(r.lab)} (${r.L.length})</text>`;
        g += r.L.map((a) => `<circle cx="${X(a.t.dt)}" cy="${y}" r="${R(a.amt)}" fill="${col}" fill-opacity=".7" stroke="var(--card)" data-act="${a.no}" style="cursor:pointer"><title>กรรมฟอกเงินที่ ${a.no} · ${esc(dtTh(a.t.dt))} · ${fmtB(a.amt)}</title></circle>`).join("");
      });
      svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
    };
    draw();
    box.onclick = (e) => { const f = e.target.closest("[data-fr]"); if (f) fraudDetail(+f.dataset.fr); };
  }

  /* ---------- แท็บ กรรมฉ้อโกง ---------- */
  function fraudDetail(no) { const f = engine().fraud[no - 1]; if (!f) return; openModal(`กรรมฉ้อโกงที่ ${f.no}`, `${kv([["ผู้โอน", esc(f.name) + (f.wit ? ` <span class="wit">${esc(DB.P.get(f.wit).role)}ในคดี</span>` : "")], ["บัญชีผู้โอน", esc([f.bank, f.no].filter(Boolean).join(" "))], ["วันที่", f.dt.slice(0, 10) === f.hi.slice(0, 10) ? dTh(f.dt) : `${dTh(f.dt)} – ${dTh(f.hi)}`], ["จำนวนครั้งที่โอน", fmt0(f.n)], ["รวม", `<b class="num">${fmtB(f.amt)} บาท</b>`]])}<h3 style="margin:16px 0 8px;font-size:1rem">รายการโอน</h3>${txTable(f.ids.map((id) => DB.T.get(id)), true)}`); }
  function fraudView(box, E) {
    const F = E.fraud, q = (ST.fq || "").toLowerCase(), L = F.filter((f) => !q || (f.name + " " + f.no).toLowerCase().includes(q) || (q === "พยาน" && f.wit));
    const W = F.filter((f) => f.wit), byw = new Map(); W.forEach((f) => byw.set(f.wit, (byw.get(f.wit) || 0) + f.amt));
    box.innerHTML = `<div class="an-r mt"><input type="search" id="frQ" value="${esc(ST.fq || "")}" placeholder="ค้นชื่อผู้โอน (พิมพ์ “พยาน” เพื่อดูเฉพาะผู้ที่เป็นพยาน/ผู้เสียหายในคดี)" aria-label="ค้นกรรมฉ้อโกง"><button type="button" class="btn" id="frCp">คัดลอกตาราง</button></div>
      ${W.length ? `<p class="warn" style="margin:12px 0">ผู้โอนที่เป็นพยาน/ผู้เสียหายในคดี : ${[...byw].map(([id, v]) => `${perDot(id)}<a href="#" data-per="${id}">${esc(DB.P.get(id).name)}</a> ${fmtB(v)} บาท`).join(" · ")}</p>` : ""}
      <p class="hint" style="margin:10px 0">${fmt0(L.length)} กรรม · ${fmtB(L.reduce((s, f) => s + f.amt, 0))} บาท · ${fmt0(L.reduce((s, f) => s + f.n, 0))} รายการโอน</p>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>กรรมที่</th><th>วันที่</th><th>ผู้โอน</th><th>บัญชีผู้โอน</th><th class="r">ครั้ง</th><th class="r">จำนวนเงิน</th></tr></thead><tbody>${L.slice(0, 600).map((f) => `<tr class="click" data-frow="${f.no}"><td class="num"><b>${f.no}</b></td><td class="num">${dTh(f.dt)}</td><td>${esc(f.name)}${f.wit ? `<span class="wit">${esc(DB.P.get(f.wit).role)}</span>` : ""}</td><td><small>${esc([f.bank, f.no].filter(Boolean).join(" "))}</small></td><td class="r num">${f.n}</td><td class="r num in">${fmtB(f.amt)}</td></tr>`).join("")}</tbody></table></div>${L.length > 600 ? `<p class="hint">แสดง 600 จาก ${fmt0(L.length)} กรรม (ทั้งหมดอยู่ในรายงาน)</p>` : ""}`;
    let tm = 0; $("#frQ", box).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { ST.fq = e.target.value; save(); fraudView(box, E); const i = $("#frQ", box); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    box.onclick = async (e) => { const r = e.target.closest("[data-frow]"); if (r && !e.target.closest("a")) return fraudDetail(+r.dataset.frow);
      if (e.target.id === "frCp") { try { await navigator.clipboard.writeText([["กรรมที่", "วันที่", "ผู้โอน", "ธนาคาร", "เลขบัญชี", "ครั้ง", "จำนวนเงิน"].join("\t"), ...L.map((f) => [f.no, f.dt.slice(0, 10), f.name, f.bank, f.no, f.n, f.amt].join("\t"))].join("\n")); toast(`คัดลอก ${fmt0(L.length)} กรรมแล้ว`); } catch (er) { toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"); } } };
  }

  /* ---------- แท็บ กรรมฟอกเงิน ---------- */
  function laundView(box, E) {
    const sel = selected(E), by = new Map();
    sel.forEach((a) => { const k = recipKey(a); if (!by.has(k)) by.set(k, { a, n: 0, v: 0, lo: a.t.dt, hi: a.t.dt }); const r = by.get(k); r.n++; r.v += a.amt; r.hi = a.t.dt; });
    const R = [...by.values()].sort((x, y) => y.v - x.v), mx = R.length ? R[0].v : 1;
    box.innerHTML = `<div class="x-h" style="margin:16px 0 8px"><h3 style="margin:0;font-size:1.05rem;color:var(--nv)">ขมวดรวมตามผู้รับ</h3></div>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>ผู้รับ / ปลายทาง</th><th class="r">กรรม</th><th class="r">รวม</th><th>ช่วงเวลา</th></tr></thead><tbody>${R.map((r) => `<tr><td>${r.a.per ? perDot(r.a.per) : r.a.cash ? '<i class="pdot" style="background:#C77700"></i>' : ""}${esc(recipName(r.a))}<div style="height:6px;border-radius:3px;background:var(--soft);margin-top:4px;overflow:hidden"><i style="display:block;height:100%;width:${(r.v / mx) * 100}%;background:${r.a.cash ? "#C77700" : r.a.per ? perColor(r.a.per) : "#8E2A23"}"></i></div></td><td class="r num">${fmt0(r.n)}</td><td class="r num">${fmtB(r.v)}</td><td class="num">${esc(dTh(r.lo))} – ${esc(dTh(r.hi))}</td></tr>`).join("")}</tbody></table></div>
      <div class="x-h" style="margin:22px 0 8px"><h3 style="margin:0;font-size:1.05rem;color:var(--nv)">รายการกรรม ${fmt0(sel.length)} กรรม</h3></div>${sel.length ? actTable(sel) : `<div class="empty">ยังไม่ได้เลือกกรรม</div>`}
      ${E.skip.length ? `<details class="mt"><summary style="cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:700;color:var(--nv)">รายการที่ไม่นับเป็นกรรม ${fmt0(E.skip.length)} รายการ (${fmtB(E.skip.reduce((s, x) => s - x.t.amt, 0))} บาท)</summary><div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th><th>ปลายทาง</th><th class="r">จำนวนเงิน</th><th>เหตุผลที่ไม่นับ</th></tr></thead><tbody>${E.skip.map((x) => `<tr class="click" data-txid="${esc(x.t.id)}"><td class="num">${dtTh(x.t.dt)}</td><td>${esc(x.t._cp ? accName(DB.A.get(x.t._cp)) : x.t.cpName || x.t.cpNo || "-")}</td><td class="r num">${fmtB(-x.t.amt)}</td><td>${esc(x.why)}</td></tr>`).join("")}</tbody></table></div></details>` : ""}`;
  }

  /* ---------- แท็บ ออกรายงาน ---------- */
  function report(E) {
    const sel = selected(E), F = E.fraud, fs = F.reduce((s, f) => s + f.amt, 0), ls = sel.reduce((s, a) => s + a.amt, 0);
    const endT = new Map(); sel.forEach((a) => a.endL.forEach((e) => { const k = e.k === "cash" ? "ถอนเป็นเงินสด" : e.k.startsWith("stay") ? "ยังค้างในบัญชี" : e.lab.replace(/ \((ไม่มี statement|บัญชีนอกคดี)\)$/, ""); endT.set(k, (endT.get(k) || 0) + e.v); }));
    const by = new Map(); sel.forEach((a) => { const k = recipKey(a); if (!by.has(k)) by.set(k, { a, n: 0, v: 0 }); const r = by.get(k); r.n++; r.v += a.amt; });
    const tr = (cells) => `<tr>${cells.map((c) => `<td${/^[\d,.\-−]+$/.test(String(c).replace(/<[^>]+>/g, "")) ? ' class="r"' : ""}>${c}</td>`).join("")}</tr>`;
    return `<div class="paper" id="paper">
      <h1>รายงานสรุปการไล่เงินเรียงกรรม</h1><p class="c">${esc(DB.case || "")}</p><p class="c">${esc([DB.caseNo, DB.unit].filter(Boolean).join(" · "))}</p><p class="c note">จัดทำเมื่อ ${esc(thDate())} · ข้อมูล ณ ${esc(dtTh(DB.made || ""))}${DB.sample ? " · ข้อมูลสมมติ" : ""}</p>
      <h2>1. สรุปผล</h2><p>กรรมฉ้อโกง ${fmt0(F.length)} กรรม เป็นเงิน ${fmtB(fs)} บาท และกรรมฟอกเงิน ${fmt0(sel.length)} กรรม เป็นเงิน ${fmtB(ls)} บาท${ST.sel != null ? ` (เลือกจากทั้งหมด ${fmt0(E.acts.length)} กรรม)` : ""} โดยเงินจากกรรมฟอกเงินไปจบที่ ${[...endT].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${esc(k)} ${fmtB(v)} บาท (${Math.round((v / (ls || 1)) * 100)}%)`).join(" ")}</p>
      ${DB.charges.length ? `<h2>2. ผู้ต้องหาและข้อหา</h2><table><tr><th>ผู้ต้องหา</th><th>ข้อหา</th><th>บทกฎหมาย</th><th>สถานะ</th></tr>${DB.charges.map((c) => tr([esc((DB.P.get(c.person) || {}).name || c.person), esc(c.charge), esc(c.law), esc(c.status)])).join("")}</table>` : ""}
      <h2>3. บัญชีต้นทางและหลักเกณฑ์การนับ</h2><p>บัญชีต้นทาง : ${E.C.src.map((id) => { const a = DB.A.get(id); return esc(`${accName(a)} ธนาคาร${bankName(a.bank)} เลขที่ ${a.no}`); }).join(" ; ")}</p>
      <p class="note">กรรมฉ้อโกงนับ${{ tx: "ต่อรายการโอน", day: "ต่อผู้โอนต่อวัน", person: "ต่อผู้โอน" }[E.C.fby]} จากเงินที่ผู้เสียหายโอนเข้าบัญชีต้นทางจริง · กรรมฟอกเงินนับเงินออกจากบัญชีต้นทาง 1 รายการ (โอนหรือถอนเงินสด) เป็น 1 กรรม เรียงตามเวลา ไม่นับรายการไปบัญชีกลุ่ม ${esc(E.C.excl.join(", ") || "-")} รายการย้ายระหว่างบัญชีต้นทาง รายการของธนาคาร และรายการไม่ระบุผู้รับ · ทอดถัดไปไล่ตามสัดส่วนเงินของแต่ละกรรมในบัญชี ณ เวลาที่โอน เป็นข้อสันนิษฐานตามลำดับเวลา ไม่ใช่การระบุตัวเงิน และไม่นับเป็นกรรมเพิ่ม</p>
      <h2>4. กรรมฟอกเงิน ขมวดรวมตามผู้รับ</h2><table><tr><th>ผู้รับ / ปลายทาง</th><th class="r">จำนวนกรรม</th><th class="r">จำนวนเงิน (บาท)</th></tr>${[...by.values()].sort((a, b) => b.v - a.v).map((r) => tr([esc(recipName(r.a)), fmt0(r.n), fmtB(r.v)])).join("")}${tr(["<b>รวม</b>", `<b>${fmt0(sel.length)}</b>`, `<b>${fmtB(ls)}</b>`])}</table>
      <h2>5. รายการกรรมฟอกเงิน</h2><table><tr><th>กรรมที่</th><th>วันเวลา</th><th>จากบัญชี</th><th>ผู้รับ / ปลายทาง</th><th class="r">จำนวนเงิน (บาท)</th><th>ไปจบที่ (ตามสัดส่วน)</th></tr>${sel.map((a) => tr([String(a.no), esc(dtTh(a.t.dt)), esc(`${DB.A.get(a.t.acc).bank} ${DB.A.get(a.t.acc).no}`), esc(a.lab), fmtB(a.amt), esc(a.endL.slice(0, 2).map((e) => `${e.lab.replace(/ · [A-Z]+/, "")} ${Math.round((e.v / a.amt) * 100)}%`).join(" ; "))])).join("")}</table>
      <h2>6. รายการกรรมฉ้อโกง</h2><table><tr><th>กรรมที่</th><th>วันที่</th><th>ผู้โอน</th><th>บัญชีผู้โอน</th><th class="r">ครั้ง</th><th class="r">จำนวนเงิน (บาท)</th></tr>${F.map((f) => tr([String(f.no), esc(dTh(f.dt)), esc(f.name) + (f.wit ? ` (${esc(DB.P.get(f.wit).role)}ในคดี)` : ""), esc([f.bank, f.no].filter(Boolean).join(" ")), String(f.n), fmtB(f.amt)])).join("")}${tr(["<b>รวม</b>", "", "", "", `<b>${fmt0(F.reduce((s, f) => s + f.n, 0))}</b>`, `<b>${fmtB(fs)}</b>`])}</table>
      ${E.skip.length ? `<h2>7. รายการเงินออกที่ไม่นับเป็นกรรม</h2><table><tr><th>วันเวลา</th><th>ปลายทาง</th><th class="r">จำนวนเงิน (บาท)</th><th>เหตุผล</th></tr>${E.skip.map((x) => tr([esc(dtTh(x.t.dt)), esc(x.t._cp ? accName(DB.A.get(x.t._cp)) : x.t.cpName || x.t.cpNo || "-"), fmtB(-x.t.amt), esc(x.why)])).join("")}</table>` : ""}
      <p class="note" style="margin-top:20px">ตัวเลขจาก statement ต้องตรวจทานกับเอกสารต้นฉบับก่อนอ้างอิง</p></div>`;
  }
  function rptView(box, E) {
    box.innerHTML = `<div class="rp-tb rp-hide"><button type="button" class="btn pri" id="rpDoc">ดาวน์โหลดเป็น Word (.doc)</button><button type="button" class="btn" id="rpPr">พิมพ์</button><button type="button" class="btn" id="rpCp">คัดลอกข้อความ</button></div>${report(E)}`;
    box.onclick = async (e) => {
      if (e.target.id === "rpDoc") {
        const css = `body{font-family:"TH Sarabun New","Sarabun",serif;font-size:16pt}h1{font-size:20pt;text-align:center}h2{font-size:17pt}p.c{text-align:center}table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:2pt 4pt;font-size:14pt;vertical-align:top}td.r,th.r{text-align:right}.note{font-size:14pt}`;
        const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>รายงานไล่เงินเรียงกรรม</title><style>${css}</style></head><body>${$("#paper", box).innerHTML}</body></html>`;
        const u = URL.createObjectURL(new Blob(["﻿" + html], { type: "application/msword" })), a = document.createElement("a"); a.href = u; a.download = `รายงานไล่เงินเรียงกรรม ${todayStr()}.doc`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast("ดาวน์โหลดรายงานแล้ว (ถ้าไม่ขึ้น ให้เปิดจากเว็บของหน่วยงาน)");
      }
      if (e.target.id === "rpPr") { document.body.classList.add("rp-print"); try { window.print(); } catch (er) { } setTimeout(() => document.body.classList.remove("rp-print"), 800); }
      if (e.target.id === "rpCp") { try { await navigator.clipboard.writeText($("#paper", box).innerText); toast("คัดลอกข้อความรายงานแล้ว"); } catch (er) { toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"); } }
    };
  }

  reg("acts", {
    render(el) {
      
      el.onclick = (e) => { const r = e.target.closest("[data-act]"); if (r && !e.target.closest("a,[data-txid]:not([data-act])")) { e.preventDefault(); actDetail(+r.dataset.act); } };
      page(el);
    }
  });
  window.ACTS_ENGINE = () => engine();
  window.ACT_DETAIL = (no) => actDetail(no);
})();
