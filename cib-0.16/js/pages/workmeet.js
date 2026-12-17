/* เมนู งาน / ความคืบหน้า (work) และ ประชุม / คำสั่งการ (meet)
   งาน : DB.plan [{ id, date, task, owner, due, status, issue, note }] + เพิ่ม/แก้ในเครื่อง (EDITS "plan")
     ตะกร้าขอ statement : บัญชีในคดีที่ยังไม่มี statement · บัญชีนอกคดีที่ชื่อตรงกับบุคคลในคดี · statement ที่ยอดไม่ต่อเนื่อง
       สถานะในเครื่อง (EDITS "stmreq") + หนังสือขอข้อมูลรายธนาคาร (Word)
   ประชุม : DB.meet [{ id, no, date, time, place, chair, attendees[], agenda[], resolutions[], orders:[{ id, text, owner, due, status }] }]
     บันทึกการประชุมใหม่ (EDITS "meet") · สถานะคำสั่งการ (EDITS "meetord") */
"use strict";
(() => {
  const CSS = `
.wk-me{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.wk-add{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) 160px max-content;gap:8px;align-items:end;margin-top:12px}
.wk-add label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.wk-add input,.wk-sel,.mt-f input,.mt-f textarea{min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink);font-family:inherit}
@media (max-width:760px){.wk-add{grid-template-columns:minmax(0,1fr)}}
.wk-sel{min-height:38px;padding:4px 8px;font-size:15px}
.wk-add .btn{white-space:nowrap}
tr.mine td{background:color-mix(in srgb,#FFD403 12%,transparent)}
.pl{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(170px,1fr);gap:10px;overflow-x:auto;padding-bottom:6px;margin-top:12px}
.pl .d{background:var(--soft);border-radius:12px;padding:10px;display:grid;gap:6px;align-content:start;border-top:4px solid var(--c,var(--line));min-height:160px}
.pl .d h3{margin:0 0 4px;font-size:.9rem;color:var(--c,var(--ink))}
.pl .t{padding:8px 10px;border-radius:8px;background:var(--card);border:1px solid var(--line);font-size:.86rem;line-height:1.35}
.pl .t small{display:block;color:var(--mut)}
.sb-g{border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin-top:12px}
.sb-g h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px;font-size:1rem}
.mt-l{display:grid;gap:10px;margin-top:12px}
.mt-c{display:grid;grid-template-columns:88px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card);text-align:left;color:var(--ink)}
.mt-c:hover{border-color:var(--acc)}
.mt-c .n{display:grid;justify-items:center;padding:8px;border-radius:10px;background:var(--navy);color:#FFD403;font-weight:800}
.mt-c .n small{color:#B9C7D8;font-weight:400}
@media (max-width:600px){.mt-c{grid-template-columns:70px minmax(0,1fr)}.mt-c>:last-child{grid-column:1/-1}}
.mt-f{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:12px}
.mt-f label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.mt-f label.w{grid-column:1/-1}
.mt-f textarea{min-height:90px;resize:vertical}
@media (max-width:700px){.mt-f{grid-template-columns:minmax(0,1fr)}}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const STS = [["ยังไม่เริ่ม", "#6B7A8F"], ["กำลังดำเนินการ", "#1565C0"], ["ติดปัญหา", "#B3261E"], ["เสร็จแล้ว", "#1B7A4A"]];
  const sc = (s) => (STS.find((x) => x[0] === s) || [, "#6B7A8F"])[1];
  const late = (x) => x.status !== "เสร็จแล้ว" && x.due && x.due < todayStr();
  const ME = () => LS.get("cib_me", "");
  const addD = (d, n) => { const [y, m, dd] = d.split("-").map(Number), x = new Date(y, m - 1, dd + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  const DW = ["อา.", "จ.", "อ.", "พ.", "พฤ.", "ศ.", "ส."];
  const stSel = (cur, attr) => `<select class="wk-sel" ${attr} aria-label="สถานะ">${STS.map(([s]) => `<option ${cur === s ? "selected" : ""}>${s}</option>`).join("")}</select>`;
  const tasks = () => EDITS.merge("plan", DB.plan);
  const orders = () => { const E = EDITS.get("meetord"); return meets().flatMap((m) => (m.orders || []).map((o) => Object.assign({}, o, E[o.id] ? { status: E[o.id].status, _loc: 1 } : {}, { meet: m }))); };
  const meets = () => EDITS.merge("meet", DB.meet).sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1));
  const owners = () => [...new Set([...tasks().map((t) => t.owner), ...orders().map((o) => o.owner)].filter(Boolean))].sort((a, b) => a.localeCompare(b, "th"));

  /* =====================================================
     งาน / ความคืบหน้า
     ===================================================== */
  const WS = Object.assign({ v: "list", own: "", st: "", q: "" }, LS.get("cib_work", {}));
  const wsave = () => LS.set("cib_work", WS);
  function workPage(el) {
    const T = tasks(), me = ME(), O = owners();
    const done = T.filter((t) => t.status === "เสร็จแล้ว").length, nl = T.filter(late).length;
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">งาน / ความคืบหน้า</h1><p class="muted" style="margin:.35em 0 0">${fmt0(T.length)} งาน · เสร็จ ${fmt0(done)} · เลยกำหนด <b style="color:${nl ? "#B3261E" : "inherit"}">${fmt0(nl)}</b> · คำสั่งการจากที่ประชุมที่ยังไม่เสร็จ ${fmt0(orders().filter((o) => o.status !== "เสร็จแล้ว").length)}</p></div>
      ${EDITS.bar("plan", "งาน")}${EDITS.bar("stmreq", "ตะกร้าขอ statement")}
      <section class="card"><div class="wk-me"><label for="wkMe" class="muted">ฉันคือ</label><select id="wkMe" class="wk-sel" style="min-height:44px"><option value="">— เลือกชื่อเพื่อไฮไลต์งานของฉัน —</option>${O.map((o) => `<option ${me === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>
        <div class="vt mt" role="tablist">${[["list", "งานทั้งหมด"], ["plan", "แผน 14 วัน"], ["stm", "ตะกร้าขอ statement"]].map(([k, l]) => `<button type="button" role="tab" data-wv="${k}" aria-selected="${WS.v === k}">${l}</button>`).join("")}</div><div id="wkV"></div></section></div>`;
    $("#wkMe", el).onchange = (e) => { LS.set("cib_me", e.target.value); workPage(el); };
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-wv]"); if (b) { WS.v = b.dataset.wv; wsave(); workPage(el); } };
    const box = $("#wkV", el); ({ list: listView, plan: planView, stm: stmView }[WS.v] || listView)(box, el);
  }
  function listView(box, el) {
    const T = tasks(), me = ME(), q = WS.q.trim().toLowerCase(), O = owners();
    const V = T.filter((t) => (!WS.own || t.owner === WS.own) && (!WS.st || t.status === WS.st) && (!q || (t.task + " " + (t.note || "")).toLowerCase().includes(q))).sort((a, b) => (late(b) - late(a)) || ((a.due || "9") < (b.due || "9") ? -1 : 1));
    box.innerHTML = `<form class="wk-add" id="wkAdd"><label>งานใหม่<input id="wkT" required placeholder="เช่น ขอ statement บัญชี..."></label><label>ผู้รับผิดชอบ<input id="wkO" list="wkOl" value="${esc(me)}"><datalist id="wkOl">${O.map((o) => `<option value="${esc(o)}">`).join("")}</datalist></label><label>กำหนดเสร็จ<input id="wkD" type="date"></label><button type="submit" class="btn pri">เพิ่มงาน</button></form>
      <div class="an-r mt"><select id="wkOw" aria-label="ผู้รับผิดชอบ"><option value="">ทุกคน</option>${O.map((o) => `<option ${WS.own === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select><select id="wkSt" aria-label="สถานะ"><option value="">ทุกสถานะ</option>${STS.map(([s]) => `<option ${WS.st === s ? "selected" : ""}>${s}</option>`).join("")}</select><input type="search" id="wkQ" value="${esc(WS.q)}" placeholder="ค้นงาน" aria-label="ค้นงาน"></div>
      ${V.length ? `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>งาน</th><th>ผู้รับผิดชอบ</th><th>กำหนด</th><th>สถานะ</th></tr></thead><tbody>${V.map((t) => { const is = t.issue && (DB.issues || []).find((x) => x.id === t.issue);
        return `<tr class="${t.owner && t.owner === me ? "mine" : ""}"><td><b>${esc(t.task)}</b>${t._loc ? ` <span class="locb">${t._new ? "เพิ่มในเครื่อง" : "แก้ในเครื่อง"}</span>` : ""}${t.note ? `<br><small class="muted">${esc(t.note)}</small>` : ""}${is ? `<br><a href="#" data-tab="iss"><small>ประเด็น: ${esc(is.title)}</small></a>` : ""}</td><td>${esc(t.owner || "-")}</td><td class="num ${late(t) ? "late" : ""}">${t.due ? esc(dTh(t.due)) : "—"}${late(t) ? "<br><small>เลยกำหนด</small>" : ""}</td><td>${stSel(t.status, `data-tk="${esc(t.id)}"`)}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ไม่พบงาน</div>`}`;
    $("#wkAdd", box).onsubmit = (e) => { e.preventDefault(); const t = $("#wkT", box).value.trim(); if (!t) return; EDITS.add("plan", { date: todayStr(), task: t, owner: $("#wkO", box).value.trim(), due: $("#wkD", box).value, status: "ยังไม่เริ่ม", note: "" }); toast("เพิ่มงานแล้ว (ในเครื่องนี้)"); workPage(el); };
    box.onchange = (e) => { const s = e.target.closest("[data-tk]"); if (s) { EDITS.put("plan", s.dataset.tk, { status: s.value }); toast("บันทึกสถานะแล้ว (ในเครื่องนี้)"); return workPage(el); } if (e.target.id === "wkOw") { WS.own = e.target.value; wsave(); listView(box, el); } if (e.target.id === "wkSt") { WS.st = e.target.value; wsave(); listView(box, el); } };
    let tm = 0; $("#wkQ", box).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { WS.q = e.target.value; wsave(); listView(box, el); const i = $("#wkQ", box); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  }
  function planView(box) {
    const T0 = todayStr(), me = ME(), items = [...tasks().map((t) => ({ k: "งาน", text: t.task, owner: t.owner, due: t.due, status: t.status })), ...orders().map((o) => ({ k: "คำสั่งการ " + o.meet.no, text: o.text, owner: o.owner, due: o.due, status: o.status }))].filter((x) => x.status !== "เสร็จแล้ว");
    const card = (x) => `<div class="t" style="${x.owner && x.owner === me ? "border-color:#FFD403;border-width:2px" : ""}"><b>${esc(x.text)}</b><small>${esc(x.k)} · ${esc(x.owner || "-")}</small><small style="color:${sc(x.status)}">${esc(x.status)}</small></div>`;
    const over = items.filter((x) => x.due && x.due < T0), cols = Array.from({ length: 14 }, (_, i) => addD(T0, i)), later = items.filter((x) => !x.due || x.due > cols[13]);
    const dw = (d) => { const [y, m, dd] = d.split("-").map(Number); return DW[new Date(y, m - 1, dd).getDay()]; };
    box.innerHTML = `<p class="hint mt">งานและคำสั่งการที่ยังไม่เสร็จ ตามวันกำหนด · กรอบเหลือง = งานของฉัน</p><div class="pl">
      <div class="d" style="--c:#B3261E"><h3>เลยกำหนด (${over.length})</h3>${over.map(card).join("") || '<small class="muted">ไม่มี</small>'}</div>
      ${cols.map((d, i) => { const L = items.filter((x) => x.due === d); return `<div class="d" style="--c:${i === 0 ? "#B26A00" : L.length ? "#1565C0" : "var(--line)"}"><h3>${i === 0 ? "วันนี้" : dw(d)} ${esc(dTh(d))}</h3>${L.map(card).join("") || '<small class="muted">—</small>'}</div>`; }).join("")}
      <div class="d" style="--c:#6B7A8F"><h3>หลังจากนั้น / ไม่กำหนดวัน (${later.length})</h3>${later.map(card).join("") || '<small class="muted">ไม่มี</small>'}</div></div>`;
  }

  /* ---------- ตะกร้าขอ statement ---------- */
  function candidates() {
    const out = new Map(), add = (k, o) => { if (!out.has(k)) out.set(k, Object.assign({ k, reasons: [], v: 0, n: 0, lo: "", hi: "" }, o)); return out.get(k); };
    const seen = (r, t) => { r.v += Math.abs(t.amt); r.n++; const d = t.dt.slice(0, 10); if (!r.lo || d < r.lo) r.lo = d; if (!r.hi || d > r.hi) r.hi = d; };
    DB.accounts.filter((a) => !a.stm && !/ช่วยเหลือ|กุศล/.test(a.group || "")).forEach((a) => { const r = add(a.bank + "|" + String(a.no).replace(/\D/g, ""), { bank: a.bank, no: a.no, name: accName(a), acc: a.id }); r.reasons.push(/ใช้จ่าย|ทรัพย์/.test(a.group || "") ? "ร้านค้า / ผู้ขายที่รับเงิน — ขอหลักฐานการซื้อขายแทน statement ได้" : "อยู่ในคดีแต่ยังไม่มี statement"); DB.tx.forEach((t) => { if (t._cp === a.id) seen(r, t); }); });
    DB.tx.forEach((t) => { if (t._cp || !t.cpName || !t.cpNo || /ถอนเงินสด|ATM|บัตรเครดิต/.test(t.ch || "")) return; const m = matchPerson(t.cpName); if (!m || !suspectish(m.id)) return; const dg = String(t.cpNo).replace(/\D/g, ""); if (DB.accounts.some((a) => String(a.no).replace(/\D/g, "") === dg)) return;
      const r = add((t.cpBank || "?") + "|" + dg, { bank: t.cpBank || "", no: t.cpNo, name: t.cpName }); const why = `ชื่อตรงกับ ${DB.P.get(m.id).name} (บัญชีนอกคดี)`; if (!r.reasons.includes(why)) r.reasons.push(why); seen(r, t); });
    DB.accounts.filter((a) => a.stm).forEach((a) => { const L = DB.tx.filter((t) => t.acc === a.id && t.bal != null); for (let i = 1; i < L.length; i++) if (Math.abs(L[i].bal - (L[i - 1].bal + L[i].amt)) > 0.01) { const r = add(a.bank + "|" + String(a.no).replace(/\D/g, ""), { bank: a.bank, no: a.no, name: accName(a), acc: a.id }); r.reasons.push(`ยอดคงเหลือไม่ต่อเนื่อง ${dTh(L[i - 1].dt)}–${dTh(L[i].dt)}`); seen(r, L[i]); } });
    const E = Object.assign({}, DB.stmreq || {}, EDITS.get("stmreq"));
    return [...out.values()].map((r) => Object.assign(r, { st: (E[r.k] || {}).st || "ยังไม่ขอ" }));
  }
  function letter(bank, L) {
    return `<p class="frm">ร่างหนังสือ</p><div class="kv"><b>ที่</b><span>.............................</span><b>วันที่</b><span>${esc(thToday())}</span><b>เรื่อง</b><span>ขอความอนุเคราะห์ข้อมูลรายการเดินบัญชีเงินฝาก</span><b>เรียน</b><span>ผู้จัดการธนาคาร${esc(bankName(bank))}</span></div>
      <p class="ind">ด้วย ${esc(DB.unit || "..................")} กำลังดำเนินการสืบสวน${esc(DB.case ? "กรณี" + DB.case : "")}${DB.caseNo ? ` (${esc(DB.caseNo)})` : ""} มีความจำเป็นต้องใช้ข้อมูลรายการเดินบัญชีเงินฝากเพื่อประกอบการสืบสวนสอบสวน จึงขอความอนุเคราะห์ข้อมูลของบัญชีตามรายการด้านล่าง ได้แก่ ข้อมูลผู้เปิดบัญชี ภาพบัตรประจำตัว รายการเดินบัญชี (statement) พร้อมยอดคงเหลือทุกรายการ ข้อมูลบัญชีคู่โอน และข้อมูลการใช้งานอินเทอร์เน็ตแบงก์กิ้ง (IP Address / อุปกรณ์) ทั้งนี้ อาศัยอำนาจตาม ..............................................</p>
      <table><tr><th>ที่</th><th>เลขที่บัญชี</th><th>ชื่อบัญชี (ตามที่ปรากฏ)</th><th>ช่วงวันที่ที่ขอ</th></tr>${L.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.no)}</td><td>${esc(r.name || "-")}</td><td>${esc(dTh(addD(r.lo || DB.lo, -30)))} – ${esc(dTh(addD(r.hi || DB.hi, 30)))}</td></tr>`).join("")}</table>
      <p class="ind">จึงเรียนมาเพื่อโปรดพิจารณาให้ความอนุเคราะห์ ขอขอบคุณมา ณ โอกาสนี้</p><div class="sig">ขอแสดงความนับถือ<br><br>(ลงชื่อ) ........................................<br>(........................................)<br>${esc(DB.unit || "")}</div>`;
  }
  function stmView(box, el) {
    const C = candidates(), G = new Map(); C.forEach((r) => { if (!G.has(r.bank)) G.set(r.bank, []); G.get(r.bank).push(r); });
    const SS = [["ยังไม่ขอ", "#B26A00"], ["ส่งหนังสือแล้ว", "#1565C0"], ["ได้รับแล้ว", "#1B7A4A"]];
    box.innerHTML = `<p class="hint mt">ระบบหาบัญชีที่ควรขอ statement ให้อัตโนมัติ: บัญชีในคดีที่ยังไม่มี statement · บัญชีนอกคดีที่ชื่อตรงกับบุคคลในคดี · statement ที่ยอดคงเหลือไม่ต่อเนื่อง · ช่วงวันที่ขอ = ช่วงที่พบรายการ ±30 วัน</p>
      ${C.length ? [...G].map(([b, L]) => `<div class="sb-g"><h3>${bankChip(b)} ${esc(bankName(b))} <small class="muted">${L.length} บัญชี · ยังไม่ขอ ${L.filter((r) => r.st === "ยังไม่ขอ").length}</small><button type="button" class="btn" data-ltr="${esc(b)}" style="margin-left:auto">ร่างหนังสือถึงธนาคาร (Word)</button></h3>
        <div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th>เหตุผล</th><th class="r">ยอดที่พบ</th><th>สถานะ</th></tr></thead><tbody>${L.map((r) => `<tr><td><b class="num">${esc(r.no)}</b><br><small class="muted">${esc(r.name || "")}</small>${r.acc ? `<br><a href="#" data-acc="${r.acc}"><small>ดูบัญชี</small></a>` : ""}</td><td>${r.reasons.map(esc).join("<br>")}</td><td class="r num">${fmtB(r.v)}<br><small class="muted">${fmt0(r.n)} รายการ</small></td><td><select class="wk-sel" data-sq="${esc(r.k)}" aria-label="สถานะการขอ" style="color:${(SS.find((s) => s[0] === r.st) || SS[0])[1]};font-weight:700">${SS.map(([s]) => `<option ${r.st === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div></div>`).join("") : `<div class="empty">ไม่มีบัญชีที่ต้องขอเพิ่ม</div>`}`;
    box.onchange = (e) => { const s = e.target.closest("[data-sq]"); if (s) { EDITS.put("stmreq", s.dataset.sq, { st: s.value }); toast("บันทึกแล้ว (ในเครื่องนี้)"); workPage(el); } };
    box.onclick = (e) => { const l = e.target.closest("[data-ltr]"); if (l) { const L = G.get(l.dataset.ltr).filter((r) => r.st !== "ได้รับแล้ว"); if (!L.length) return toast("ได้รับครบทุกบัญชีแล้ว"); downloadDoc(`หนังสือขอ statement ${bankName(l.dataset.ltr)}`, letter(l.dataset.ltr, L)); } };
  }

  /* =====================================================
     ประชุม / คำสั่งการ
     ===================================================== */
  const MS = Object.assign({ v: "list", id: "", st: "", own: "" }, LS.get("cib_meetv", {}));
  const msave = () => LS.set("cib_meetv", MS);
  function minutes(m) {
    const O = orders().filter((o) => o.meet.id === m.id);
    return `<h1>รายงานการประชุม${m.no ? " ครั้งที่ " + esc(m.no) : ""}</h1><p class="c">${esc(DB.case || "")}</p><p class="c note">วันที่ ${m.date ? `${+m.date.slice(8)} ${TH_MF[m.date.slice(5, 7) - 1]} ${+m.date.slice(0, 4) + 543}` : "-"}${m.time ? " เวลา " + esc(m.time) + " น." : ""} ณ ${esc(m.place || "-")}</p>
      <h2>ผู้มาประชุม</h2><ol>${[m.chair ? `${m.chair} (ประธาน)` : "", ...(m.attendees || [])].filter(Boolean).map((x) => `<li>${esc(x)}</li>`).join("")}</ol>
      <h2>ระเบียบวาระ</h2><ol>${(m.agenda || []).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>"}</ol>
      <h2>มติที่ประชุม</h2><ol>${(m.resolutions || []).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>"}</ol>
      <h2>คำสั่งการ</h2>${O.length ? `<table><tr><th>ที่</th><th>คำสั่งการ</th><th>ผู้รับผิดชอบ</th><th>กำหนด</th><th>สถานะ</th></tr>${O.map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.text)}</td><td>${esc(o.owner || "-")}</td><td>${o.due ? esc(dTh(o.due)) : "-"}</td><td>${esc(o.status || "-")}</td></tr>`).join("")}</table>` : "<p>-</p>"}
      <div class="sig">(ลงชื่อ) ........................................ ผู้จดรายงานการประชุม<br><br>(ลงชื่อ) ........................................ ผู้ตรวจรายงานการประชุม</div>`;
  }
  function meetPage(el) {
    const M = meets(), O = orders(), open = O.filter((o) => o.status !== "เสร็จแล้ว"), nl = O.filter(late).length;
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ประชุม / คำสั่งการ</h1><p class="muted" style="margin:.35em 0 0">${fmt0(M.length)} ครั้ง · คำสั่งการ ${fmt0(O.length)} ข้อ · ค้าง ${fmt0(open.length)} · เลยกำหนด <b style="color:${nl ? "#B3261E" : "inherit"}">${fmt0(nl)}</b></p></div>
      ${EDITS.bar("meet", "การประชุม")}${EDITS.bar("meetord", "สถานะคำสั่งการ")}
      <section class="card"><div class="vt" role="tablist">${[["list", "การประชุม"], ["ord", "ติดตามคำสั่งการ"], ["new", "บันทึกการประชุมใหม่"]].map(([k, l]) => `<button type="button" role="tab" data-mv="${k}" aria-selected="${MS.v === k}">${l}</button>`).join("")}</div><div id="mtV"></div></section></div>`;
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-mv]"); if (b) { MS.v = b.dataset.mv; MS.id = ""; msave(); meetPage(el); } };
    const box = $("#mtV", el);
    if (MS.v === "ord") return ordView(box, el);
    if (MS.v === "new") return newView(box, el);
    const m = MS.id && M.find((x) => x.id === MS.id);
    if (m) {
      box.innerHTML = `<div class="rp-tb rp-hide" style="justify-content:space-between"><button type="button" class="back" data-mback>${ic("arrow", 18)} การประชุมทั้งหมด</button><span style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn pri" id="mDoc">ดาวน์โหลดรายงานการประชุม (Word)</button><button type="button" class="btn" id="mPr">พิมพ์</button></span></div><div class="paper" id="paper">${minutes(m)}</div>`;
      box.onclick = (e) => { if (e.target.closest("[data-mback]")) { MS.id = ""; msave(); meetPage(el); } };
      $("#mDoc", box).onclick = () => downloadDoc(`รายงานการประชุม ${m.no || m.date}`, $("#paper", box).innerHTML); $("#mPr", box).onclick = printPaper; return;
    }
    box.innerHTML = M.length ? `<div class="mt-l">${M.map((m) => { const L = O.filter((o) => o.meet.id === m.id), d = L.filter((o) => o.status === "เสร็จแล้ว").length; return `<button type="button" class="mt-c" data-mid="${esc(m.id)}"><span class="n">${esc(m.no || "-")}<small>${esc(dTh(m.date))}</small></span><span><b>${esc((m.agenda || []).slice(0, 2).join(" · ") || "การประชุม")}</b>${m._loc ? ' <span class="locb">เพิ่มในเครื่อง</span>' : ""}<br><small class="muted">${esc(m.place || "")} · ${fmt0((m.attendees || []).length + (m.chair ? 1 : 0))} คน · มติ ${(m.resolutions || []).length} ข้อ</small></span><span class="sts" style="--c:${d === L.length ? "#1B7A4A" : "#1565C0"}">คำสั่งการ ${d}/${L.length}</span></button>`; }).join("")}</div>` : `<div class="empty">ยังไม่มีบันทึกการประชุม</div>`;
    box.onclick = (e) => { const c = e.target.closest("[data-mid]"); if (c) { MS.id = c.dataset.mid; msave(); meetPage(el); } };
  }
  function ordView(box, el) {
    const O = orders(), me = ME(), V = O.filter((o) => (!MS.st || o.status === MS.st) && (!MS.own || o.owner === MS.own)).sort((a, b) => (late(b) - late(a)) || (a.status === "เสร็จแล้ว") - (b.status === "เสร็จแล้ว") || ((a.due || "9") < (b.due || "9") ? -1 : 1));
    box.innerHTML = `<div class="an-r mt"><select id="moSt" aria-label="สถานะ"><option value="">ทุกสถานะ</option>${STS.map(([s]) => `<option ${MS.st === s ? "selected" : ""}>${s}</option>`).join("")}</select><select id="moOw" aria-label="ผู้รับผิดชอบ"><option value="">ทุกคน</option>${owners().map((o) => `<option ${MS.own === o ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>
      <div class="scroll mt"><table class="tbl stack"><thead><tr><th>คำสั่งการ</th><th>จากการประชุม</th><th>ผู้รับผิดชอบ</th><th>กำหนด</th><th>สถานะ</th></tr></thead><tbody>${V.map((o) => `<tr class="${o.owner && o.owner === me ? "mine" : ""}"><td><b>${esc(o.text)}</b>${o._loc ? ' <span class="locb">แก้ในเครื่อง</span>' : ""}</td><td>${esc(o.meet.no || "")}<br><small class="muted">${esc(dTh(o.meet.date))}</small></td><td>${esc(o.owner || "-")}</td><td class="num ${late(o) ? "late" : ""}">${o.due ? esc(dTh(o.due)) : "—"}${late(o) ? "<br><small>เลยกำหนด</small>" : ""}</td><td>${stSel(o.status, `data-mo="${esc(o.id)}"`)}</td></tr>`).join("")}</tbody></table></div>`;
    box.onchange = (e) => { const s = e.target.closest("[data-mo]"); if (s) { EDITS.put("meetord", s.dataset.mo, { status: s.value }); toast("บันทึกแล้ว (ในเครื่องนี้)"); return meetPage(el); } if (e.target.id === "moSt") { MS.st = e.target.value; msave(); ordView(box, el); } if (e.target.id === "moOw") { MS.own = e.target.value; msave(); ordView(box, el); } };
  }
  function newView(box, el) {
    const n = meets().length + 1, y = new Date().getFullYear() + 543;
    box.innerHTML = `<form class="mt-f" id="mtF"><label>ครั้งที่<input id="mfNo" value="${n}/${y}"></label><label>วันที่<input id="mfD" type="date" value="${todayStr()}" required></label><label>เวลา<input id="mfT" type="time"></label>
      <label class="w">สถานที่<input id="mfP"></label><label class="w">ประธาน<input id="mfC"></label>
      <label class="w">ผู้เข้าประชุม (บรรทัดละ 1 คน)<textarea id="mfA"></textarea></label><label class="w">ระเบียบวาระ (บรรทัดละ 1 วาระ)<textarea id="mfG"></textarea></label><label class="w">มติที่ประชุม (บรรทัดละ 1 ข้อ)<textarea id="mfR"></textarea></label>
      <label class="w">คำสั่งการ (บรรทัดละ 1 ข้อ รูปแบบ : งาน | ผู้รับผิดชอบ | กำหนด ปปปป-ดด-วว)<textarea id="mfO" placeholder="ขอภาพกล้องวงจรปิด | ร.ต.อ.สมมติ | 2026-12-25"></textarea></label>
      <div class="w" style="grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end"><button type="submit" class="btn pri">บันทึกการประชุม</button></div></form>`;
    const lines = (id) => $(id, box).value.split("\n").map((s) => s.trim()).filter(Boolean);
    $("#mtF", box).onsubmit = (e) => { e.preventDefault(); const base = "o" + Date.now().toString(36);
      const id = EDITS.add("meet", { no: $("#mfNo", box).value.trim(), date: $("#mfD", box).value, time: $("#mfT", box).value, place: $("#mfP", box).value.trim(), chair: $("#mfC", box).value.trim(), attendees: lines("#mfA"), agenda: lines("#mfG"), resolutions: lines("#mfR"),
        orders: lines("#mfO").map((l, i) => { const [text, owner, due] = l.split("|").map((x) => (x || "").trim()); return { id: base + i, text, owner: owner || "", due: /^\d{4}-\d\d-\d\d$/.test(due || "") ? due : "", status: "ยังไม่เริ่ม" }; }) });
      MS.v = "list"; MS.id = id; msave(); toast("บันทึกการประชุมแล้ว (ในเครื่องนี้)"); meetPage(el); };
  }

  reg("work", { render: (el) => workPage(el) });
  reg("meet", { render: (el) => meetPage(el) });
})();
