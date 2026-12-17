/* เมนู วิเคราะห์เส้นเงิน (รอบ 1) — ตัวกรองกลาง · ตัวเลขใต้ตัวกรอง · ผังเส้นเงินแบบชั้น · ตารางรายการ · สรุปรายบัญชี
   ตัวกรองจำไว้ในเครื่อง (cib_ana) ; เปิดจากหน้าอื่นด้วย go("ana", { accs: [id,...] }) เพื่อกรองบัญชีทันที */
"use strict";
(() => {
  const CSS = `
.an-hd h1{margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);line-height:1.1;color:var(--nv)}
.an-hd p{margin:.35em 0 0;color:var(--mut);max-width:80ch}
.an-hd p b{color:var(--ink)}
.an-f{display:grid;gap:10px}
.an-r{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.an-r label{display:inline-flex;align-items:center;gap:6px;font-size:.9rem;color:var(--mut)}
.an-r input,.an-r select{min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink)}
.an-r input[type=number]{width:8.5em}
.an-r input[type=search]{flex:1 1 220px}
@media (max-width:600px){.an-r label{flex:1 1 calc(50% - 8px);display:grid;gap:2px}.an-r label input{width:100%!important}.an-r select{flex:1 1 calc(50% - 8px)}.an-r #anReset{flex:1 1 100%}.fl-tb .sw{display:block}}
.fl-tb .sw{display:none;color:var(--acc);font-weight:600}
.accbtn{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:6px 14px;border-radius:10px;border:2px solid var(--navy);background:var(--card);color:var(--nv);font-weight:700}
.accbtn small{font-weight:400;color:var(--mut)}
.pill{display:inline-flex;align-items:center;gap:6px;min-height:34px;padding:2px 6px 2px 12px;border-radius:20px;background:var(--soft);font-size:.88rem}
.pill button{width:28px;height:28px;border:0;border-radius:50%;background:none;color:var(--mut);display:grid;place-items:center}
.pill button:hover{background:var(--line)}
.an-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
.an-k div{padding:12px 14px;border-radius:var(--r);background:var(--card);border:1px solid var(--line)}
.an-k small{display:block;color:var(--mut);font-size:.82rem}
.an-k b{font-size:1.35rem;line-height:1.2}
.an-k em{display:block;font-style:normal;color:var(--mut);font-size:.8rem}
.vt{display:flex;gap:4px;border-bottom:2px solid var(--line);overflow-x:auto;scrollbar-width:thin}
.vt button{flex:none;white-space:nowrap}
.vtb{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}
.card:fullscreen{overflow:auto;padding:20px;border-radius:0}
.card.fsx{position:fixed;inset:0;z-index:70;overflow:auto;border-radius:0;margin:0}
@media print{#side,#top,#bnav,#foot,#sampleBar,.an-f,.vt,.vtb,.an-hd,.fl-tb .sw,.pager,.btn{display:none!important}#app{display:block}#main{padding:0;max-width:none}.card{box-shadow:none;border:0}.fl-wrap{overflow:visible}}
.vt button{min-height:46px;padding:8px 16px;border:0;border-bottom:3px solid transparent;margin-bottom:-2px;background:none;color:var(--mut);font-weight:700}
.vt button[aria-selected=true]{color:var(--nv);border-bottom-color:#FFD403}
.fl-wrap{overflow-x:auto;margin-top:6px}
.fl{display:block;width:100%}
.fl text{font-family:inherit}
.fl .rb{fill:none;cursor:pointer;transition:stroke-opacity .12s}
.fl .rb:hover,.fl .rb.on{stroke-opacity:.75}
.fl .nd{cursor:pointer}
.fl .nd:hover rect{stroke:#FFD403;stroke-width:3}
.fl-tb{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin-top:12px;font-size:.86rem;color:var(--mut)}
.fl-tb .leg{display:flex;flex-wrap:wrap;gap:4px 14px}
.fl-tb .leg span{display:inline-flex;align-items:center;gap:6px}
.fl-tb .leg span::before{content:"";width:12px;height:12px;border-radius:3px;background:var(--c)}
.th-s{border:0;background:none;padding:0;font:inherit;color:inherit;font-weight:600;cursor:pointer}
.th-s[aria-sort]::after{content:" ↓"}.th-s[aria-sort=ascending]::after{content:" ↑"}
.an-pk{display:grid;gap:14px}
.an-pk fieldset{border:1px solid var(--line);border-radius:12px;padding:8px 12px 10px;margin:0}
.an-pk legend{padding:0 6px;font-weight:700;color:var(--nv)}
.an-pk label{display:flex;align-items:center;gap:10px;min-height:44px;border-bottom:1px solid var(--line);font-size:.93rem}
.an-pk label:last-child{border:0}
.an-pk input{width:20px;height:20px;accent-color:var(--navy);flex:none}
.an-pk .q{display:flex;flex-wrap:wrap;gap:6px}
.an-pk .acts{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;position:sticky;bottom:-20px;background:var(--card);padding:12px 0 4px;border-top:1px solid var(--line)}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  let styled = false;
  const DEF = { accs: [], from: "", to: "", dir: "all", ch: [], min: "", max: "", q: "", v: "box", sort: "dt", asc: false, pg: 0 };
  let F = Object.assign({}, DEF, LS.get("cib_ana", {}));
  if (!LS.get("cib_ana_v2")) { F.v = "box"; LS.set("cib_ana_v2", 1); }   /* รุ่น 0.17 : ผังกล่องเป็นค่าเริ่มต้น */
  const save = () => LS.set("cib_ana", F);
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const stmIds = () => DB.accounts.filter((a) => a.stm).map((a) => a.id);
  const selSet = () => new Set(F.accs.length ? F.accs.filter((id) => DB.A.has(id)) : stmIds());

  /* ---------- กรอง ---------- */
  function filtered() {
    const A = selSet(), q = F.q.trim().toLowerCase(), qd = q.replace(/\D/g, ""), mn = parseFloat(F.min), mx = parseFloat(F.max), CH = new Set(F.ch);
    return DB.tx.filter((t) => {
      if (!A.has(t.acc)) return false;
      const d = t.dt.slice(0, 10); if ((F.from && d < F.from) || (F.to && d > F.to)) return false;
      if ((F.dir === "in" && t.amt < 0) || (F.dir === "out" && t.amt > 0)) return false;
      if (CH.size && !CH.has(t.ch)) return false;
      const v = Math.abs(t.amt); if ((!isNaN(mn) && v < mn) || (!isNaN(mx) && v > mx)) return false;
      if (q) { const cp = t._cp ? DB.A.get(t._cp) : null; const s = [t.cpName, t.desc, t.loc, t.cpBank, cp ? accName(cp) : ""].join(" ").toLowerCase(); if (!s.includes(q) && !(qd.length >= 4 && String(t.cpNo || "").replace(/\D/g, "").includes(qd))) return false; }
      return true;
    });
  }

  /* ---------- หน้าเมนู ---------- */
  function page(el) {
    const chs = [...new Set(DB.tx.map((t) => t.ch))].sort((a, b) => a.localeCompare(b, "th"));
    el.innerHTML = `<div class="grid">
      <div class="an-hd"><h1>วิเคราะห์เส้นเงิน</h1><p id="anFind"></p></div>
      <section class="card an-f" aria-label="ตัวกรอง">
        <div class="an-r"><button type="button" class="accbtn" id="anAcc"></button><span id="anPills" class="an-r"></span></div>
        <div class="an-r">
          <label>ตั้งแต่ <input type="date" id="anFrom" min="${DB.lo}" max="${DB.hi}" value="${esc(F.from)}"></label>
          <label>ถึง <input type="date" id="anTo" min="${DB.lo}" max="${DB.hi}" value="${esc(F.to)}"></label>
          <select id="anMo" aria-label="เลือกเดือน"><option value="">ช่วงเวลา: ทั้งหมด</option>${[...new Set(DB.tx.map((t) => t.dt.slice(0, 7)))].sort().map((m) => `<option value="${m}">${TH_MF[m.slice(5) - 1]} ${+m.slice(0, 4) + 543}</option>`).join("")}</select>
          <select id="anDir" aria-label="ทิศทางเงิน"><option value="all">เงินเข้าและออก</option><option value="in" ${F.dir === "in" ? "selected" : ""}>เฉพาะเงินเข้า</option><option value="out" ${F.dir === "out" ? "selected" : ""}>เฉพาะเงินออก</option></select>
          <select id="anCh" aria-label="ช่องทาง"><option value="">ทุกช่องทาง</option>${chs.map((c) => `<option ${F.ch.length === 1 && F.ch[0] === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        </div>
        <div class="an-r">
          <label>ยอดตั้งแต่ <input type="number" inputmode="decimal" id="anMin" min="0" value="${esc(F.min)}" placeholder="บาท"></label>
          <label>ถึง <input type="number" inputmode="decimal" id="anMax" min="0" value="${esc(F.max)}" placeholder="บาท"></label>
          <input type="search" id="anQ" value="${esc(F.q)}" placeholder="ค้นชื่อคู่โอน เลขบัญชีคู่โอน รายละเอียด สถานที่" aria-label="ค้นคู่โอน">
          <button type="button" class="btn" id="anReset">ล้างตัวกรอง</button>
        </div>
      </section>
      <div class="an-k" id="anK"></div>
      <section class="card">
        <div class="vt" role="tablist">${TABS().map(([k, l]) => `<button type="button" role="tab" data-vt="${k}" aria-selected="${F.v === k}">${l}</button>`).join("")}</div>
        <div class="vtb"><button type="button" class="btn" id="anFs">${ic("grid", 18)} เต็มจอ</button><button type="button" class="btn" id="anPr">${ic("file", 18)} พิมพ์</button></div>
        <div id="anV"></div>
      </section></div>`;
    const set = (k, v) => { F[k] = v; F.pg = 0; save(); refresh(el); };
    $("#anFrom", el).onchange = (e) => set("from", e.target.value);
    $("#anTo", el).onchange = (e) => set("to", e.target.value);
    $("#anMo", el).onchange = (e) => { const m = e.target.value; if (!m) { F.from = ""; F.to = ""; } else { const [y, mm] = m.split("-").map(Number); F.from = m + "-01"; F.to = m + "-" + String(new Date(y, mm, 0).getDate()).padStart(2, "0"); } $("#anFrom", el).value = F.from; $("#anTo", el).value = F.to; set("pg", 0); };
    $("#anDir", el).onchange = (e) => set("dir", e.target.value);
    $("#anCh", el).onchange = (e) => set("ch", e.target.value ? [e.target.value] : []);
    let tq = 0; const deb = (k) => (e) => { clearTimeout(tq); tq = setTimeout(() => set(k, e.target.value), 250); };
    $("#anMin", el).oninput = deb("min"); $("#anMax", el).oninput = deb("max"); $("#anQ", el).oninput = deb("q");
    $("#anReset", el).onclick = () => { F = Object.assign({}, DEF, { v: F.v }); save(); page(el); };
    $("#anAcc", el).onclick = () => picker(el);
    $("#anFs", el).onclick = () => fullscreen($("#anV", el).closest(".card"));
    $("#anPr", el).onclick = () => { try { window.print(); } catch (e) { } toast("ถ้าหน้าต่างพิมพ์ไม่ขึ้น ให้เปิดจากเว็บของหน่วยงาน (หน้าตัวอย่างห้ามพิมพ์)"); };
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-vt]"); if (!b) return; F.v = b.dataset.vt; save(); $$(".vt button", el).forEach((x) => x.setAttribute("aria-selected", String(x === b))); view(el, filtered()); };
    $("#anPills", el).onclick = (e) => { const b = e.target.closest("[data-rm]"); if (!b) return; const k = b.dataset.rm; if (k === "acc") F.accs = []; else if (k === "date") { F.from = ""; F.to = ""; $("#anFrom", el).value = ""; $("#anTo", el).value = ""; } else if (k === "min") { F.min = ""; F.max = ""; } else F[k] = DEF[k]; save(); page(el); };
    refresh(el);
  }

  function refresh(el) {
    const T = filtered(), A = selSet(), allStm = !F.accs.length;
    /* ปุ่มบัญชี + ป้ายตัวกรองที่ใช้อยู่ */
    $("#anAcc", el).innerHTML = `${ic("bank", 20)} ${allStm ? "ทุกบัญชีที่มี statement" : A.size === 1 ? esc(accName(DB.A.get([...A][0]))) : `${A.size} บัญชีที่เลือก`} <small>(${A.size}) · เปลี่ยน</small>`;
    const pills = [];
    if (!allStm) pills.push(["acc", "บัญชีที่เลือก " + A.size]);
    if (F.from || F.to) pills.push(["date", `${F.from ? dTh(F.from) : "แรกสุด"} – ${F.to ? dTh(F.to) : "ล่าสุด"}`]);
    if (F.dir !== "all") pills.push(["dir", F.dir === "in" ? "เฉพาะเงินเข้า" : "เฉพาะเงินออก"]);
    if (F.ch.length) pills.push(["ch", F.ch.join(", ")]);
    if (F.min || F.max) pills.push(["min", `ยอด ${F.min ? fmt0(F.min) : "0"}–${F.max ? fmt0(F.max) : "ไม่จำกัด"}`]);
    if (F.q) pills.push(["q", `“${F.q}”`]);
    $("#anPills", el).innerHTML = pills.map(([k, l]) => `<span class="pill">${esc(l)}<button type="button" data-rm="${k}" aria-label="ล้าง ${esc(l)}">${ic("x", 16)}</button></span>`).join("");
    /* ตัวเลขใต้ตัวกรอง */
    const inn = T.filter((t) => t.amt > 0), out = T.filter((t) => t.amt < 0), sum = (L) => L.reduce((s, t) => s + Math.abs(t.amt), 0);
    const ext = inn.filter((t) => !(t._cp && A.has(t._cp))), cash = out.filter(isCash), leave = out.filter((t) => !(t._cp && A.has(t._cp)));
    const I = sum(inn), O = sum(out);
    $("#anK", el).innerHTML = `<div><small>เงินเข้า</small><b class="num in">${fmtK(I)}</b><em>${fmt0(inn.length)} รายการ</em></div><div><small>เงินออก</small><b class="num out">${fmtK(O)}</b><em>${fmt0(out.length)} รายการ</em></div>
      <div><small>สุทธิ</small><b class="num">${I - O < 0 ? "−" : ""}${fmtK(I - O)}</b><em>${fmtB(I - O)}</em></div><div><small>ถอนเงินสด</small><b class="num">${fmtK(sum(cash))}</b><em>${fmt0(cash.length)} ครั้ง</em></div>
      <div><small>รายการทั้งหมด</small><b class="num">${fmt0(T.length)}</b><em>จาก ${fmt0(A.size)} บัญชี</em></div>`;
    $("#anFind", el).innerHTML = T.length ? `ในช่วงที่กรอง มีเงินเข้าจากนอกกลุ่มบัญชีที่เลือก <b>${fmtB(sum(ext))}</b> บาท และออกนอกกลุ่ม <b>${fmtB(sum(leave))}</b> บาท — เป็นเงินสด <b>${fmtB(sum(cash))}</b> บาท (${sum(leave) ? Math.round((sum(cash) / sum(leave)) * 100) : 0}%)` : "ไม่มีรายการตามตัวกรอง";
    view(el, T);
  }

  /* แท็บมุมมอง : ไฟล์อื่น (ana2.js) เพิ่มมุมมองผ่าน window.ANA_V = { key: { label, render(box, T) } } */
  const TABS = () => { const X = window.ANA_V || {}; return [...(X.box ? [["box", "ผังเส้นเงิน"]] : []), ...(X.boxed ? [["boxed", "ผังแก้ไขได้"]] : []), ["flow", X.box ? "ผังน้ำตก" : "ผังเส้นเงิน"], ...["net", "lot", "atm", "ab"].filter((k) => X[k]).map((k) => [k, X[k].label]), ["tx", "ตารางรายการ"], ["acc", "สรุปรายบัญชี"]]; };
  function fullscreen(card) {
    const off = () => { card.classList.remove("fsx"); document.body.style.overflow = ""; removeEventListener("keydown", esc2); };
    const esc2 = (e) => { if (e.key === "Escape") off(); };
    if (document.fullscreenElement) return document.exitFullscreen();
    if (card.classList.contains("fsx")) return off();
    const p = card.requestFullscreen ? card.requestFullscreen() : null;
    const fb = () => { card.classList.add("fsx"); document.body.style.overflow = "hidden"; addEventListener("keydown", esc2); toast("กด Esc หรือปุ่มเต็มจออีกครั้งเพื่อออก"); };
    if (p && p.catch) p.catch(fb); else if (!p) fb();
  }
  function view(el, T) {
    const box = $("#anV", el), X = window.ANA_V || {};
    box.onclick = null; const vtb = $(".vtb", el); if (vtb) vtb.style.display = /^box/.test(F.v) ? "none" : "";   /* ผังกล่องมีปุ่มเต็มจอ / พิมพ์ ของตัวเอง */
    if (X[F.v]) return X[F.v].render(box, T, el);
    if (F.v === "tx") return txView(box, T, el);
    if (F.v === "acc") return accView(box, T);
    flowView(box, T);
  }

  /* ---------- เลือกบัญชี ---------- */
  function picker(el) {
    const cur = selSet(), groups = [...new Set(DB.accounts.map((a) => a.group || "ไม่ระบุกลุ่ม"))];
    const sus = DB.persons.filter((p) => DB.accounts.some((a) => a.owner === p.id && a.stm));
    openModal("เลือกบัญชีที่จะวิเคราะห์", `<div class="an-pk">
      <div class="q"><button type="button" class="btn" data-pq="all">ทุกบัญชีที่มี statement</button><button type="button" class="btn" data-pq="none">ไม่เลือกเลย</button>${sus.map((p) => `<button type="button" class="btn" data-pq="p:${p.id}">${perDot(p.id)}${esc(p.name)}</button>`).join("")}</div>
      ${groups.map((g) => `<fieldset><legend>${esc(g)}</legend>${DB.accounts.filter((a) => (a.group || "ไม่ระบุกลุ่ม") === g).map((a) => `<label><input type="checkbox" value="${a.id}" ${cur.has(a.id) ? "checked" : ""} ${a.stm ? "" : "disabled"}>${bankChip(a.bank)}<span>${esc(a.no)} · ${esc(accName(a))}${a.stm ? "" : ' <small class="muted">(ยังไม่มี statement)</small>'}</span></label>`).join("")}</fieldset>`).join("")}
      <div class="acts"><button type="button" class="btn" data-close>ยกเลิก</button><button type="button" class="btn pri" id="pkOk">ใช้บัญชีที่เลือก</button></div></div>`);
    const body = $("#mBody"), boxes = () => $$("input[type=checkbox]", body);
    body.onclick = (e) => {
      const q = e.target.closest("[data-pq]"); if (q) { const v = q.dataset.pq; boxes().forEach((c) => { if (c.disabled) return; const a = DB.A.get(c.value); c.checked = v === "all" ? true : v === "none" ? false : a.owner === v.slice(2); }); return; }
      if (e.target.id === "pkOk") { const s = boxes().filter((c) => c.checked).map((c) => c.value); if (!s.length) return toast("เลือกอย่างน้อย 1 บัญชี"); F.accs = s.length === stmIds().length ? [] : s; F.pg = 0; save(); closeModal(); page(el); }
    };
  }

  /* ---------- ผังเส้นเงินแบบชั้น (Sankey) ---------- */
  const KC = { ext: "#7A8BA3", cash: "#C77700", out: "#8E2A23", per: null, stay: "#9AA8BA", src: "#1B7A4A" };
  function build(T) {
    const A = selSet(), N = new Map(), E = new Map();
    const node = (k, lab, kind, ref) => { if (!N.has(k)) N.set(k, { k, lab, kind, ref, vi: 0, vo: 0 }); return N.get(k); };
    const accNode = (id) => { const a = DB.A.get(id); return node("a:" + id, accName(a), a.stm ? "acc" : "acc2", id); };
    const edge = (s, d, v, t) => { const k = s.k + ">" + d.k; if (!E.has(k)) E.set(k, { s, d, v: 0, ids: [] }); const e = E.get(k); e.v += v; e.ids.push(t.id); s.vo += v; d.vi += v; };
    const ext = new Set();
    for (const t of T) {
      const me = accNode(t.acc), v = Math.abs(t.amt);
      if (t.amt < 0) {
        let d;
        if (t._cp) d = accNode(t._cp);
        else if (isCash(t)) d = node("cash", "ถอนเป็นเงินสด", "cash");
        else { const m = t.cpName && matchPerson(t.cpName); d = m ? node("p:" + m.id, DB.P.get(m.id).name + " (บัญชีนอกคดี)", "per", m.id) : node("x:" + (t.cpNo || t.cpName || t.ch), t.cpName || t.cpNo || t.ch, "out"); }
        if (d !== me) edge(me, d, v, t);
      } else {
        if (t._cp && A.has(t._cp)) continue;            // นับจากฝั่งผู้โอนแล้ว
        let s;
        if (t._cp) s = accNode(t._cp);
        else { const m = t.cpName && matchPerson(t.cpName); if (m) s = node("p:" + m.id, DB.P.get(m.id).name + " (บัญชีนอกคดี)", "per", m.id); else { s = node("ext", "", "ext"); ext.add(t.cpName || t.cpNo || "?"); } }
        if (s !== me) edge(s, me, v, t);
      }
    }
    if (N.has("ext")) N.get("ext").lab = `ผู้โอนเข้าภายนอก ${fmt0(ext.size)} ราย`;
    /* ปลายทางภายนอกเก็บ 6 รายใหญ่ ที่เหลือรวมเป็นก้อนเดียว */
    const outs = [...N.values()].filter((n) => n.kind === "out").sort((a, b) => b.vi - a.vi);
    if (outs.length > 7) {
      const rest = outs.slice(6), o = node("x:*", `ปลายทางอื่น ${fmt0(rest.length)} ราย`, "out"), R = new Set(rest.map((n) => n.k));
      for (const [k, e] of [...E]) if (R.has(e.d.k)) { E.delete(k); const kk = e.s.k + ">x:*"; if (!E.has(kk)) E.set(kk, { s: e.s, d: o, v: 0, ids: [] }); const m = E.get(kk); m.v += e.v; m.ids.push(...e.ids); o.vi += e.v; }
      rest.forEach((n) => N.delete(n.k));
    }
    return { N: [...N.values()], E: [...E.values()] };
  }
  function layout(G, W) {
    const { N, E } = G, out = new Map(N.map((n) => [n, []])), inc = new Map(N.map((n) => [n, []]));
    E.forEach((e) => { out.get(e.s).push(e); inc.get(e.d).push(e); });
    /* ตัดเส้นย้อนกลับ (วงเงินวน) เพื่อจัดชั้น : DFS เริ่มจากต้นทางที่ไม่มีเงินเข้า */
    const col = new Map(), back = new Set(), order = [...N].sort((a, b) => inc.get(a).length - inc.get(b).length || b.vo - a.vo);
    const dfs = (n) => { col.set(n, 1); for (const e of out.get(n).sort((a, b) => b.v - a.v)) { const c = col.get(e.d); if (c === 1) back.add(e); else if (!c) dfs(e.d); } col.set(n, 2); };
    order.forEach((n) => { if (!col.get(n)) dfs(n); });
    const L = new Map(N.map((n) => [n, 0]));
    for (let i = 0; i < N.length; i++) { let ch = false; E.forEach((e) => { if (!back.has(e) && L.get(e.d) < L.get(e.s) + 1) { L.set(e.d, L.get(e.s) + 1); ch = true; } }); if (!ch) break; }
    let mxL = Math.max(0, ...L.values());
    N.forEach((n) => { if (["cash", "out", "stay"].includes(n.kind) || (n.kind === "per" && !out.get(n).length) || (!out.get(n).length && n.kind === "acc2")) L.set(n, Math.max(mxL, L.get(n))); });
    N.forEach((n) => { if (n.kind === "ext") L.set(n, 0); });
    mxL = Math.max(1, ...L.values());
    const cols = Array.from({ length: mxL + 1 }, () => []); N.forEach((n) => cols[L.get(n)].push(n));
    const val = (n) => Math.max(n.vi, n.vo), gap = 12, nw = 14, SLOT = 30, Ht = 420;
    const k = Math.min(...cols.filter((c) => c.length).map((c) => (Ht - (c.length - 1) * gap) / c.reduce((s, n) => s + val(n), 0)));
    /* ป้ายคอลัมน์ขวาสุดอยู่ด้านขวาของกล่อง จึงกันพื้นที่ padR ไว้ */
    const padL = 8, padR = 250, x0 = padL, span = W - padL - padR - nw;
    N.forEach((n) => { n.h = Math.max(3, val(n) * k); n.x = x0 + (L.get(n) / mxL) * span; n.L = L.get(n); });
    const slot = (n) => Math.max(n.h, SLOT);
    const H = Math.max(Ht, ...cols.map((c) => c.reduce((s, n) => s + slot(n), 0) + (c.length - 1) * gap));
    const place = (c) => { const tot = c.reduce((s, n) => s + slot(n), 0) + (c.length - 1) * gap; let y = (H - tot) / 2; c.forEach((n) => { n.y = y + (slot(n) - n.h) / 2; y += slot(n) + gap; }); };
    cols.forEach((c) => { c.sort((a, b) => val(b) - val(a)); place(c); });
    const bary = (n, list, end) => { let s = 0, w = 0; list.forEach((e) => { const o = end === "s" ? e.s : e.d; s += (o.y + o.h / 2) * e.v; w += e.v; }); return w ? s / w : n.y + n.h / 2; };
    for (let it = 0; it < 4; it++) {
      for (let i = 1; i < cols.length; i++) { cols[i].sort((a, b) => bary(a, inc.get(a), "s") - bary(b, inc.get(b), "s")); place(cols[i]); }
      for (let i = cols.length - 2; i >= 0; i--) { cols[i].sort((a, b) => bary(a, out.get(a), "d") - bary(b, out.get(b), "d")); place(cols[i]); }
    }
    /* จุดออก/เข้าของแต่ละเส้นบนกล่อง */
    N.forEach((n) => {
      let y = n.y; out.get(n).sort((a, b) => a.d.y - b.d.y).forEach((e) => { e.w = Math.max(1, e.v * k); e.y0 = y + e.w / 2; y += e.w; });
      y = n.y; inc.get(n).sort((a, b) => a.s.y - b.s.y).forEach((e) => { e.y1 = y + Math.max(1, e.v * k) / 2; y += Math.max(1, e.v * k); });
    });
    return { H, nw, mxL, back };
  }
  function color(n) {
    if (n.kind === "acc" || n.kind === "acc2") { const a = DB.A.get(n.ref); return a.owner ? perColor(a.owner) : "#5B6B7F"; }
    if (n.kind === "per") return perColor(n.ref);
    return KC[n.kind];
  }
  function flowView(box, T) {
    if (!T.length) { box.innerHTML = `<div class="empty">ไม่มีรายการตามตัวกรอง</div>`; return; }
    sankey(box, build(T));
  }
  /* วาดผังแบบชั้นจากกราฟ G = { N:[{k,lab,kind,ref,vi,vo}], E:[{s,d,v,ids}] } ; หน้าอื่นเรียกผ่าน ANA.sankey ได้ (opt.legend, opt.note) */
  function sankey(box, G, opt = {}) {
    box.innerHTML = `<div class="fl-wrap"><svg class="fl" id="fl" role="img" aria-label="ผังเส้นเงิน"></svg></div>
      <div class="fl-tb"><div class="leg">${opt.legend || `<span style="--c:#7A8BA3">ผู้โอนเข้าภายนอก</span><span style="--c:#C77700">ถอนเงินสด</span><span style="--c:#8E2A23">ปลายทางภายนอก</span><span style="--c:var(--nv)">บัญชีในคดี (สีตามเจ้าของ)</span>`}</div><span>${opt.note || "กดเส้นเพื่อดูรายการ · กดกล่องเพื่อดูบัญชี · ความหนาตามยอดเงิน"}</span><span class="sw">เลื่อนผังซ้าย-ขวาเพื่อดูต่อ</span></div>`;
    const svg = $("#fl", box), wrap = svg.parentElement;
    const draw = () => {
      /* แต่ละชั้นห่างกันอย่างน้อย 170px ; จอแคบเลื่อนผังซ้าย-ขวาได้ */
      const W = wrap.clientWidth || 800; let Lo = layout(G, W), Wd = W;
      if (Lo.mxL * 170 + 280 > W) { Wd = Lo.mxL * 170 + 280; Lo = layout(G, Wd); }
      const { H, nw } = Lo;
      svg.style.width = Wd + "px"; svg.style.height = H + 30 + "px"; svg.setAttribute("viewBox", `0 -10 ${Wd} ${H + 30}`);
      const rib = G.E.map((e, i) => {
        const x0 = e.s.x + nw, x1 = e.d.x, back = x1 <= x0, c = color(e.s);
        let d;
        if (!back) { const m = (x0 + x1) / 2; d = `M${x0},${e.y0}C${m},${e.y0} ${m},${e.y1} ${x1},${e.y1}`; }
        else { const dy = Math.max(e.y0, e.y1) + 40 + e.w; d = `M${x0},${e.y0}C${x0 + 80},${e.y0} ${x0 + 80},${dy} ${(x0 + x1) / 2},${dy}S${x1 - 80},${e.y1} ${x1},${e.y1}`; }
        return `<path class="rb" data-e="${i}" d="${d}" stroke="${c}" stroke-width="${e.w}" stroke-opacity=".32"${back ? ' stroke-dasharray="6 4"' : ""}><title>${esc(e.s.lab)} → ${esc(e.d.lab)} : ${fmtB(e.v)} บาท (${e.ids.length} รายการ)</title></path>`;
      }).join("");
      const nodes = G.N.map((n, i) => {
        const c = color(n), tx = n.x + nw + 6, anchor = "start", v = Math.max(n.vi, n.vo);
        const lab = String(n.lab).length > 26 ? String(n.lab).slice(0, 25) + "…" : n.lab;
        const a = n.kind.startsWith("acc") ? DB.A.get(n.ref) : null;
        return `<g class="nd" data-n="${i}" tabindex="0" role="button" aria-label="${esc(n.lab)} ${fmtB(v)} บาท"><rect x="${n.x}" y="${n.y}" width="${nw}" height="${n.h}" rx="3" fill="${c}"/>
          <text x="${tx}" y="${n.y + n.h / 2 - (a ? 2 : -4)}" text-anchor="${anchor}" font-size="13" font-weight="700" fill="var(--ink)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${esc(lab)} <tspan font-weight="400" fill="var(--mut)">${fmtK(v)}</tspan></text>
          ${a ? `<text x="${tx}" y="${n.y + n.h / 2 + 13}" text-anchor="${anchor}" font-size="11.5" fill="var(--mut)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${esc(a.bank)} ${esc(a.no)}${a.stm ? "" : " · ไม่มี statement"}</text>` : ""}
          <title>${esc(n.lab)} · เข้า ${fmtB(n.vi)} · ออก ${fmtB(n.vo)}</title></g>`;
      }).join("");
      svg.innerHTML = rib + nodes;
    };
    const ro = new ResizeObserver(() => draw()); ro.observe(wrap);
    svg.onclick = (e) => {
      const r = e.target.closest("[data-e]"); if (r && opt.onEdge) return opt.onEdge(G.E[+r.dataset.e]); if (r) { const ed = G.E[+r.dataset.e]; return openModal(`${ed.s.lab} → ${ed.d.lab}`, `<p class="muted" style="margin:0 0 10px">${fmt0(ed.ids.length)} รายการ · รวม <b class="num">${fmtB(ed.v)}</b> บาท</p>${txTable(ed.ids.map((id) => DB.T.get(id)).reverse().slice(0, 300), true, ed.ids.length > 300 ? "แสดง 300 รายการล่าสุด" : "")}`); }
      const g = e.target.closest("[data-n]"); if (g) (opt.onNode || nodeInfo)(G.N[+g.dataset.n], G);
    };
    svg.onkeydown = (e) => { const g = e.target.closest("[data-n]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); (opt.onNode || nodeInfo)(G.N[+g.dataset.n], G); } };
  }
  function nodeInfo(n, G) {
    if (n.kind.startsWith("acc")) return showAccount(n.ref);
    const ids = G.E.filter((e) => e.s === n || e.d === n).flatMap((e) => e.ids), T = ids.map((id) => DB.T.get(id));
    const by = new Map(); T.forEach((t) => { const k = n.kind === "cash" ? t.loc || "ไม่ระบุสถานที่" : t.cpName || t.cpNo || "ไม่ระบุ"; if (!by.has(k)) by.set(k, { v: 0, n: 0 }); const m = by.get(k); m.v += Math.abs(t.amt); m.n++; });
    const L = [...by].sort((a, b) => b[1].v - a[1].v);
    openModal(n.lab, `${n.kind === "per" ? `<p><button type="button" class="btn pri" data-open-per="${n.ref}">เปิดหน้าบุคคล</button></p>` : ""}<p class="muted" style="margin:0 0 10px">${fmt0(T.length)} รายการ · รวม <b class="num">${fmtB(T.reduce((s, t) => s + Math.abs(t.amt), 0))}</b> บาท</p>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>${n.kind === "cash" ? "สถานที่ถอน" : "ชื่อ / เลขบัญชี"}</th><th class="r">รายการ</th><th class="r">ยอดรวม</th></tr></thead><tbody>${L.slice(0, 200).map(([k, m]) => `<tr><td>${esc(k)}</td><td class="r num">${fmt0(m.n)}</td><td class="r num">${fmtB(m.v)}</td></tr>`).join("")}</tbody></table></div>${L.length > 200 ? `<p class="hint">แสดง 200 จาก ${fmt0(L.length)} ราย</p>` : ""}`);
  }

  /* ---------- ตารางรายการ ---------- */
  const PG = 100;
  function txView(box, T, el) {
    const L = [...T].sort(F.sort === "amt" ? (a, b) => Math.abs(a.amt) - Math.abs(b.amt) : (a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
    if (!F.asc) L.reverse();
    const n = Math.max(1, Math.ceil(L.length / PG)); F.pg = Math.min(F.pg, n - 1);
    const rows = L.slice(F.pg * PG, F.pg * PG + PG).map((t) => { const a = DB.A.get(t.acc), cp = t._cp ? DB.A.get(t._cp) : null;
      return `<tr class="click" data-txid="${esc(t.id)}"><td class="num">${dtTh(t.dt)}</td><td>${a.owner ? perDot(a.owner) : ""}${esc(accName(a))}<br><small class="muted">${esc(a.bank)} ${esc(a.no)}</small></td><td>${esc(t.ch)}</td><td>${cp ? `${cp.owner ? perDot(cp.owner) : ""}<a href="#" data-acc="${cp.id}">${esc(accName(cp))}</a>` : esc(t.cpName || t.loc || "")}${t.cpNo && !cp ? `<br><small class="muted">${esc(t.cpBank || "")} ${esc(t.cpNo)}</small>` : ""}${t.desc ? `<br><small class="muted">${esc(t.desc)}</small>` : ""}</td><td class="r num ${t.amt < 0 ? "out" : "in"}">${t.amt < 0 ? "−" : "+"}${fmtB(Math.abs(t.amt))}</td><td class="r num">${t.bal != null ? fmtB(t.bal) : ""}</td></tr>`; }).join("");
    const th = (k, l) => `<button type="button" class="th-s" data-sort="${k}" ${F.sort === k ? `aria-sort="${F.asc ? "ascending" : "descending"}"` : ""}>${l}</button>`;
    box.innerHTML = T.length ? `<div class="fl-tb" style="margin:10px 0"><span>${fmt0(T.length)} รายการ · หน้า ${F.pg + 1}/${n}</span><span class="an-r"><button type="button" class="btn" id="csvDl">ดาวน์โหลด CSV</button><button type="button" class="btn" id="csvCp">คัดลอกเป็นตาราง</button></span></div>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>${th("dt", "วันเวลา")}</th><th>บัญชี</th><th>ช่องทาง</th><th>คู่รายการ</th><th class="r">${th("amt", "จำนวนเงิน")}</th><th class="r">คงเหลือ</th></tr></thead><tbody>${rows}</tbody></table></div>
      <div class="pager"><button type="button" class="btn" data-pg="-1" ${F.pg ? "" : "disabled"}>ก่อนหน้า</button><button type="button" class="btn" data-pg="1" ${F.pg < n - 1 ? "" : "disabled"}>ถัดไป</button></div>` : `<div class="empty">ไม่มีรายการตามตัวกรอง</div>`;
    box.onclick = async (e) => {
      const s = e.target.closest("[data-sort]"); if (s) { if (F.sort === s.dataset.sort) F.asc = !F.asc; else { F.sort = s.dataset.sort; F.asc = false; } F.pg = 0; save(); return txView(box, T, el); }
      const p = e.target.closest("[data-pg]"); if (p) { F.pg += +p.dataset.pg; save(); txView(box, T, el); box.scrollIntoView({ block: "start" }); return; }
      if (e.target.id === "csvDl") { const u = URL.createObjectURL(new Blob(["﻿" + csv(L, ",")], { type: "text/csv;charset=utf-8" })), a = document.createElement("a"); a.href = u; a.download = `รายการเดินบัญชี ${todayStr()}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(`ส่งออก ${fmt0(L.length)} รายการ`); }
      if (e.target.id === "csvCp") { try { await navigator.clipboard.writeText(csv(L, "\t")); toast(`คัดลอก ${fmt0(L.length)} รายการแล้ว วางใน Excel ได้เลย`); } catch (er) { toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"); } }
    };
  }
  function csv(L, sep) {
    const q = (v) => { v = String(v ?? ""); return sep === "," && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v.replace(/[\t\n]/g, " "); };
    const H = ["วันที่", "เวลา", "ธนาคาร", "เลขบัญชี", "ชื่อบัญชี", "ช่องทาง", "จำนวนเงิน", "คงเหลือ", "ธนาคารคู่โอน", "เลขบัญชีคู่โอน", "ชื่อคู่โอน", "รายละเอียด", "สถานที่", "รหัสรายการ"];
    return [H, ...L.map((t) => { const a = DB.A.get(t.acc); return [t.dt.slice(0, 10), t.dt.slice(11, 16), a.bank, a.no, accName(a), t.ch, t.amt, t.bal ?? "", t.cpBank || "", t.cpNo || "", t.cpName || "", t.desc || "", t.loc || "", t.id]; })].map((r) => r.map(q).join(sep)).join("\r\n");
  }

  /* ---------- สรุปรายบัญชี ---------- */
  function accView(box, T) {
    const M = new Map();
    T.forEach((t) => { if (!M.has(t.acc)) M.set(t.acc, { i: 0, o: 0, n: 0, c: 0, lo: t.dt, hi: t.dt }); const m = M.get(t.acc); m.n++; if (t.amt > 0) m.i += t.amt; else { m.o -= t.amt; if (isCash(t)) m.c -= t.amt; } if (t.dt > m.hi) m.hi = t.dt; });
    const L = [...M].sort((a, b) => b[1].i + b[1].o - (a[1].i + a[1].o)), mx = Math.max(1, ...L.map(([, m]) => Math.max(m.i, m.o)));
    box.innerHTML = L.length ? `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>บัญชี</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th><th class="r">สุทธิ</th><th class="r">ถอนเงินสด</th><th class="r">รายการ</th><th>ช่วงเวลา</th></tr></thead><tbody>${L.map(([id, m]) => { const a = DB.A.get(id);
      return `<tr class="click" data-acc="${id}"><td>${a.owner ? perDot(a.owner) : ""}${esc(accName(a))}<br><small class="muted">${esc(a.bank)} ${esc(a.no)}</small><div style="display:flex;gap:2px;margin-top:4px;height:6px"><i style="width:${(m.i / mx) * 50}%;background:var(--in);border-radius:3px"></i><i style="width:${(m.o / mx) * 50}%;background:var(--out);border-radius:3px"></i></div></td><td class="r num in">${fmtB(m.i)}</td><td class="r num out">${fmtB(m.o)}</td><td class="r num">${fmtB(m.i - m.o)}</td><td class="r num">${m.c ? fmtB(m.c) : "—"}</td><td class="r num">${fmt0(m.n)}</td><td class="num">${esc(dTh(m.lo))} – ${esc(dTh(m.hi))}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ไม่มีรายการตามตัวกรอง</div>`;
  }

  window.ANA = { get F() { return F; }, set(o) { Object.assign(F, o); save(); }, selSet, isCash, build, color, nodeInfo, filtered, sankey, rerender: () => { const el = $("#main"); if (TAB === "ana") page(el); } };
  reg("ana", {
    render(el, opt) {
      
      if (opt.accs) { F = Object.assign({}, DEF, { v: F.v === "lot" || F.v === "ab" ? "box" : F.v, accs: opt.accs.filter((id) => DB.A.get(id) && DB.A.get(id).stm) }); save(); }
      if (opt.lot) { F.v = "lot"; F.lot = opt.lot; save(); }
      if (!TABS().some((t) => t[0] === F.v)) F.v = "flow";
      page(el);
    }
  });
})();
