/* เมนู รายงานสอบสวน (rpt)
   q = รายงานการสอบสวน (แบบรายงานของพนักงานสอบสวน : ข้อมูลคดี ข้อเท็จจริง การสอบสวน พยาน เส้นทางการเงิน ข้อกฎหมาย/การนับกรรม ความเห็น + บัญชีแนบท้ายทุกกรรม)
   s = รายงานสืบสวนเส้นเงิน (บันทึกข้อความ : เรื่องเดิม ข้อเท็จจริง ข้อกฎหมาย ข้อพิจารณา ข้อเสนอ)
   reg = ทะเบียนฝ่ายสอบสวน (หนังสือรับ-ส่ง กำหนดตอบ ค้างตอบ) : DB.reg [{id, dir:"ออก"|"รับ", no, date, party, subject, ref, due, status}] + แก้ในเครื่อง (EDITS "reg")
   - ตัวเลขทุกตัวคำนวณสดจากข้อมูล (ACTS_ENGINE) ไม่มีตัวเลขพิมพ์ตายตัว ; ค่าตั้งของคดีอยู่ใน DB.rpt (แก้ในเครื่องได้)
   - [[…]] พื้นเหลือง = ช่องที่พนักงานสอบสวนต้องเติมเอง ; ระบบไม่สรุปเจตนา ไม่ลงความเห็นสั่งฟ้องแทนพนักงานสอบสวน
   - แก้ข้อความในหน้ารายงานได้ เก็บร่างในเครื่องแบบเข้ารหัส (SEAL) */
"use strict";
(() => {
  const CSS = `
.paper .fill{background:#FFF176;padding:0 3px;border-radius:2px}
.paper .hd2{display:grid;grid-template-columns:11em minmax(0,1fr);gap:3px 10px;margin:14px 0}
.paper .hd2 b{font-weight:700}
.paper .memo{text-align:center;font-size:24px;font-weight:700;margin:0 0 10px}
.paper .ind{text-indent:2.5em}
.paper h3{font-size:15px;margin:14px 0 4px}
.paper .annex{page-break-before:always;break-before:page;margin-top:36px}
.paper[contenteditable=true]{outline:3px dashed #FFD403;outline-offset:6px}
.rpcfg{border:1px solid var(--line);border-radius:var(--r);background:var(--card);padding:10px 14px}
.rpcfg summary{cursor:pointer;font-weight:700;color:var(--nv);min-height:32px;display:flex;align-items:center}
.rpcfg .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px;margin-top:10px}
.rpcfg label,.rgf label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.rpcfg input,.rpcfg select,.rgf input,.rgf select{min-height:40px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.rpbn{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 14px;border-radius:12px;background:light-dark(#FFF8E1,#2E2610);border:1px solid light-dark(#FFE082,#5C4A12)}
.rpop{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center}
.rpop label{display:flex;gap:6px;align-items:center;min-height:36px}
.rgf{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:10px;align-items:end}
.rgf .w2{grid-column:span 2}
@media (max-width:600px){.rgf .w2{grid-column:auto}}
.dirc{display:inline-block;min-width:2.6em;text-align:center;padding:1px 8px;border-radius:20px;font-size:.8rem;font-weight:700;color:#fff}
.od{color:#C62828;font-weight:700}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const ST = Object.assign({ tab: "q", ax1: true, ax2: true, rf: "all" }, LS.get("cib_rpt", {}));
  const save = () => LS.set("cib_rpt", ST);
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const E_ = () => (window.ACTS_ENGINE ? ACTS_ENGINE() : null);
  const fill = (x) => `<span class="fill">[[${esc(x)}]]</span>`;
  const dFull = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? `${+m[3]} ${TH_MF[m[2] - 1]} ${+m[1] + 543}` : ""; };
  const dtFull = (s) => { const t = String(s || "").slice(11, 16); return dFull(s) + (t ? ` เวลา ${t} น.` : ""); };
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0.0");
  const RC = () => Object.assign({ station: DB.unit || "" }, DB.rpt || {}, LS.get("cib_rpt_cfg", {}));
  const susList = () => [...new Set([...DB.persons.filter((p) => p.role === "ผู้ต้องหา").map((p) => p.id), ...DB.charges.map((c) => c.person)])].filter((id) => DB.P.get(id));
  const accTxt = (a) => `${bankName(a.bank)} เลขที่ ${a.no} ชื่อบัญชี ${accName(a)}`;
  const shortEnd = (lab) => lab.replace(/ · [A-Z]+.*$/, "").replace(/ \(.*\)$/, "");

  /* ---------- ตัวเลขกลางที่ทั้งสองรายงานใช้ ---------- */
  function facts() {
    const E = E_(), F = E ? E.fraud : [], A = E ? E.acts : [], SK = E ? E.skip : [];
    const fs = F.reduce((s, f) => s + f.amt, 0), ls = A.reduce((s, a) => s + a.amt, 0);
    const help = SK.filter((x) => /ยกประโยชน์/.test(x.why)).reduce((s, x) => s - x.t.amt, 0);
    const lo = F.length ? F[0].dt : DB.lo, hi = F.length ? F.reduce((m, f) => (f.hi > m ? f.hi : m), F[0].hi) : DB.hi;
    const ends = new Map(); A.forEach((a) => a.endL.forEach((e) => { const k = e.k === "cash" ? "ถอนเป็นเงินสด" : e.k.startsWith("stay") ? "ยังค้างอยู่ในบัญชี" : shortEnd(e.lab); ends.set(k, (ends.get(k) || 0) + e.v); }));
    const rcp = new Map(); A.forEach((a) => { const k = a.cash ? "ถอนเงินสด" : a.acc ? (() => { const x = DB.A.get(a.acc); return `${accName(x)} (${bankName(x.bank)} ${x.no})`; })() : a.per ? DB.P.get(a.per).name + " (บัญชีนอกคดี)" : a.lab; if (!rcp.has(k)) rcp.set(k, { n: 0, v: 0 }); const r = rcp.get(k); r.n++; r.v += a.amt; });
    const cashL = new Map(); A.filter((a) => a.cash).forEach((a) => { const l = a.t.loc || "ไม่ระบุสถานที่"; if (!cashL.has(l)) cashL.set(l, { n: 0, v: 0 }); const c = cashL.get(l); c.n++; c.v += a.amt; });
    const mo = new Map(); F.forEach((f) => { const k = f.dt.slice(0, 7); if (!mo.has(k)) mo.set(k, { n: 0, v: 0 }); const m = mo.get(k); m.n++; m.v += f.amt; });
    const don = new Map(); F.forEach((f) => { const k = nameKey(f.name); if (!don.has(k)) don.set(k, { name: f.name, n: 0, v: 0 }); const d = don.get(k); d.n += f.n; d.v += f.amt; });
    const src = E ? E.C.src.map((id) => DB.A.get(id)).filter(Boolean) : [];
    const bySrc = src.map((a) => ({ a, fr: F.filter((f) => f.accs.has(a.id)), ac: A.filter((x) => x.t.acc === a.id) }));
    const hid = new Set(); DB.tx.forEach((t) => { if (!t._cp && t.cpName && !isCash(t)) { const m = matchPerson(t.cpName); if (m && suspectish(m.id) && !DB.accounts.some((a) => a.owner === m.id && String(a.no).replace(/\D/g, "") === String(t.cpNo || "").replace(/\D/g, ""))) hid.add(`${m.name} ${t.cpBank || ""} ${t.cpNo || ""}`.trim()); } });
    const stm = DB.accounts.filter((a) => a.stm).map((a) => { const T = DB.tx.filter((t) => t.acc === a.id); return { a, n: T.length, lo: T.length ? T[0].dt : "", hi: T.length ? T[T.length - 1].dt : "", i: T.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0), o: T.filter((t) => t.amt < 0).reduce((s, t) => s - t.amt, 0) }; });
    return { E, F, A, SK, fs, ls, help, lo, hi, ends: [...ends].sort((a, b) => b[1] - a[1]), rcp: [...rcp].sort((a, b) => b[1].v - a[1].v), cashL: [...cashL].sort((a, b) => b[1].v - a[1].v), mo: [...mo].sort(), don: [...don.values()].sort((a, b) => b.v - a.v), bySrc, hid: [...hid], stm, sus: susList() };
  }
  const lawList = () => { const m = new Map(); DB.charges.forEach((c) => { const k = c.charge + "|" + c.law; if (!m.has(k)) m.set(k, { charge: c.charge, law: c.law, per: [] }); m.get(k).per.push(c.person); }); return [...m.values()]; };

  /* ---------- รายงานการสอบสวน ---------- */
  function docQ() {
    const C = RC(), X = facts(), comp = C.complainant && DB.P.get(C.complainant);
    const seized = [...DB.assets.filter((g) => /ยึด|อายัด/.test(g.status || "")), ...DB.search.flatMap((s) => s.items || [])];
    const seizedV = DB.assets.filter((g) => /ยึด|อายัด/.test(g.status || "")).reduce((s, g) => s + (+g.value || 0), 0);
    const W = DB.wit.map((w) => Object.assign({ name: (DB.P.get(w.person) || {}).name || w.name || "" }, w));
    const docs = DB.files.filter((f) => f.kind === "doc");
    const issues = DB.issues.filter((i) => i.status !== "เสร็จแล้ว"), plan = EDITS.merge("plan", DB.plan).filter((k) => !/เสร็จ/.test(k.status || ""));
    let n = 0; const H = (t) => `<h2>${++n}. ${t}</h2>`;
    return `<div class="paper" id="paper">
      <h1>รายงานการสอบสวน</h1><p class="c">${esc(DB.case || "")}</p>${DB.sample ? `<p class="c note">(ข้อมูลสมมติเพื่อทดลองระบบ)</p>` : ""}
      <div class="hd2">
        <b>หน่วยงาน</b><span>${C.station ? esc(C.station) : fill("หน่วยงาน")}</span>
        <b>คดีอาญาที่</b><span>${DB.caseNo ? esc(DB.caseNo) : fill("เลขคดี")}</span>
        <b>ผู้กล่าวหา</b><span>${C.accuser ? esc(C.accuser) : comp ? esc(comp.name) : fill("ผู้กล่าวหา")}</span>
        <b>ผู้ต้องหา</b><span>${X.sus.map((id, i) => `${i + 1}. ${esc(DB.P.get(id).name)}`).join("<br>") || fill("ผู้ต้องหา")}</span>
        <b>ข้อหา</b><span>${lawList().map((l, i) => `${i + 1}. ${esc(l.charge)} (${esc(l.law)})`).join("<br>") || fill("ข้อหา")}</span>
        <b>วันเวลาเกิดเหตุ</b><span>${X.lo ? `ระหว่างวันที่ ${esc(dFull(X.lo))} ถึงวันที่ ${esc(dFull(X.hi))} ต่อเนื่องกัน` : fill("วันเวลาเกิดเหตุ")}</span>
        <b>สถานที่เกิดเหตุ</b><span>${C.place ? esc(C.place) : fill("สถานที่เกิดเหตุ")}</span>
        <b>วันที่รับคำร้องทุกข์</b><span>${C.received ? esc(dFull(C.received)) : fill("วันที่รับคำร้องทุกข์")}</span>
        <b>ของกลาง</b><span>${seized.length ? `${fmt0(seized.length)} รายการ${seizedV ? ` (ทรัพย์สินที่ยึด/อายัด มูลค่ารวม ${fmtB(seizedV)} บาท)` : ""} ตามบัญชีของกลาง` : "ไม่มี"}</span>
      </div>
      ${H("ข้อเท็จจริงและพฤติการณ์แห่งคดี")}<p class="ind">${esc(DB.brief.facts || DB.summary || "") || fill("พฤติการณ์แห่งคดี")}</p>
      ${X.sus.filter((id) => DB.P.get(id).facts).map((id, i) => `<p class="ind">ผู้ต้องหา ${esc(DB.P.get(id).name)} : ${esc(DB.P.get(id).facts)}</p>`).join("")}
      ${H("การสอบสวน")}
      <h3>${n}.1 พยานบุคคล</h3>${W.length ? `<table><tr><th>ที่</th><th>ชื่อ</th><th>ฐานะ</th><th>วันที่สอบ</th><th>สาระสำคัญ</th></tr>${W.map((w, i) => `<tr><td>${i + 1}</td><td>${esc(w.name)}</td><td>${esc(w.role)}</td><td>${/สอบแล้ว/.test(w.status) ? esc(dTh(w.date)) : esc(w.status) + (w.date ? " " + esc(dTh(w.date)) : "")}</td><td>${w.summary ? esc(w.summary) : fill("สาระสำคัญของคำให้การ")}</td></tr>`).join("")}</table>` : `<p>${fill("พยานบุคคล")}</p>`}
      <h3>${n}.2 พยานเอกสาร</h3><ol>${X.stm.map((s) => `<li>รายการเดินบัญชี (statement) ${esc(accTxt(s.a))} ช่วง ${esc(dTh(s.lo))} – ${esc(dTh(s.hi))} จำนวน ${fmt0(s.n)} รายการ</li>`).join("")}${docs.map((f) => `<li>${esc(f.title)}${f.date ? ` ลงวันที่ ${esc(dFull(f.date))}` : ""}</li>`).join("")}<li>${fill("เอกสารอื่น ๆ")}</li></ol>
      <h3>${n}.3 พยานวัตถุและของกลาง</h3>${seized.length ? `<ol>${DB.assets.filter((g) => /ยึด|อายัด/.test(g.status || "")).map((g) => `<li>${esc(g.name)} มูลค่า ${fmtB(g.value)} บาท (${esc(g.status)}${g.loc ? ` · ${esc(g.loc)}` : ""})</li>`).join("")}${DB.search.flatMap((s) => (s.items || []).map((it) => `<li>${esc(it.name)} ${esc(it.qty || "")} — ได้จากการตรวจค้น${esc(s.place ? " " + s.place : "")} ${esc(dTh(s.date))}</li>`)).join("")}</ol>` : "<p>ไม่มี</p>"}
      ${H("ผลการตรวจสอบเส้นทางการเงิน")}
      <table><tr><td>บัญชีที่ได้รับรายการเดินบัญชี</td><td class="r">${fmt0(X.stm.length)} บัญชี (${fmt0(DB.tx.length)} รายการ)</td></tr>
        <tr><td>เงินที่ผู้เสียหายโอนเข้าบัญชีต้นทาง</td><td class="r">${fmtB(X.fs)} บาท · ${fmt0(X.F.length)} กรรม · ผู้โอน ${fmt0(X.don.length)} ราย</td></tr>
        <tr><td>เงินที่โอน/ถอนออกจากบัญชีต้นทางไปยังบุคคลอื่น</td><td class="r">${fmtB(X.ls)} บาท · ${fmt0(X.A.length)} รายการ</td></tr>
        <tr><td>เงินที่ใช้ช่วยเหลือผู้ประสบภัยหรือคืนผู้บริจาคจริง</td><td class="r">${fmtB(X.help)} บาท (ร้อยละ ${pct(X.help, X.fs)} ของเงินที่รับเข้า)</td></tr></table>
      <p class="ind">เมื่อไล่ตามสัดส่วนเงินในแต่ละบัญชีตามลำดับเวลา เงินที่ออกจากบัญชีต้นทางไปจบที่ ${X.ends.slice(0, 6).map(([k, v]) => `${esc(k)} ${fmtB(v)} บาท (ร้อยละ ${pct(v, X.ls)})`).join(" ")}${X.ends.length > 6 ? ` และปลายทางอื่นอีก ${X.ends.length - 6} ปลายทาง` : ""} รายละเอียดทุกกรรมตามบัญชีแนบท้าย</p>
      ${H("คำให้การของผู้ต้องหาและข้อต่อสู้")}${X.sus.map((id, i) => { const p = DB.P.get(id), w = W.find((x) => x.person === id), D = EDITS.merge("def", DB.defences).filter((d) => d.person === id); return `<p><b>ผู้ต้องหาที่ ${i + 1} ${esc(p.name)}</b> — ${w ? (/สอบแล้ว/.test(w.status) ? `ให้การเมื่อ ${esc(dFull(w.date))} : ${esc(w.summary || "")}` : `${esc(w.status)}${w.date ? ` (นัด ${esc(dFull(w.date))})` : ""}`) : "ยังไม่ได้สอบปากคำ"}</p>${D.map((d) => `<p class="ind">ข้อต่อสู้ : ${esc(d.claim)}${d.counter ? `<br>ข้อหักล้าง : ${esc(d.counter)}` : ""}</p>`).join("")}`; }).join("")}
      ${H("ข้อกฎหมายและการนับกรรม")}
      <table><tr><th>ข้อหา</th><th>บทกฎหมาย</th><th>ผู้ต้องหา</th></tr>${lawList().map((l) => `<tr><td>${esc(l.charge)}</td><td>${esc(l.law)}</td><td>${l.per.map((id) => esc((DB.P.get(id) || {}).name || id)).join("<br>")}</td></tr>`).join("")}</table>
      <p class="ind">ข้อมูลจำนวนกรรมที่ตรวจพบจากบัญชีต้นทาง (นับกรรมฉ้อโกง ${X.E ? { tx: "1 รายการโอน = 1 กรรม", person: "1 ผู้โอน = 1 กรรม", day: "1 ผู้โอนต่อ 1 วัน = 1 กรรม" }[X.E.C.fby] : ""} · นับการโอน/ถอนออก 1 รายการ = 1 รายการ)</p>
      <table><tr><th>บัญชีต้นทาง</th><th>เจ้าของบัญชี</th><th class="r">กรรมฉ้อโกง</th><th class="r">เงินเข้า (บาท)</th><th class="r">โอน/ถอนออก</th><th class="r">เงินออก (บาท)</th></tr>${X.bySrc.map((b) => `<tr><td>${esc(bankName(b.a.bank))} ${esc(b.a.no)}</td><td>${esc((ownerOf(b.a) || {}).name || accName(b.a))}</td><td class="r">${fmt0(b.fr.length)}</td><td class="r">${fmtB(b.fr.reduce((s, f) => s + f.amt, 0))}</td><td class="r">${fmt0(b.ac.length)}</td><td class="r">${fmtB(b.ac.reduce((s, a) => s + a.amt, 0))}</td></tr>`).join("")}</table>
      <p class="ind">การวินิจฉัยว่าผู้ต้องหาแต่ละรายต้องรับผิดในข้อหาใด จำนวนกี่กรรม : ${fill("พนักงานสอบสวนพิจารณาจากพยานหลักฐานทั้งปวง")}</p>
      ${H("ประเด็นที่ต้องสอบสวนเพิ่มเติม")}${issues.length || plan.length ? `<ol>${issues.map((i) => `<li>${esc(i.title)} (${esc(i.status)}${i.due ? ` · กำหนด ${esc(dTh(i.due))}` : ""})</li>`).join("")}${plan.slice(0, 8).map((k) => `<li>${esc(k.title || k.task || "")}${k.due ? ` (กำหนด ${esc(dTh(k.due))})` : ""}</li>`).join("")}</ol>` : "<p>ไม่มี</p>"}
      ${H("ความเห็นพนักงานสอบสวน")}<p class="ind">${fill("ความเห็นของพนักงานสอบสวน — ระบบไม่ลงความเห็นแทน")}</p>
      <div class="sig">(ลงชื่อ) ........................................... พนักงานสอบสวน<br>(${C.invName ? esc(C.invName) : fill("ชื่อพนักงานสอบสวน")})<br>${C.invPos ? esc(C.invPos) : fill("ตำแหน่ง")}<br>${esc(dFull(todayStr()))}</div>
      ${ST.ax1 ? annexFraud(X) : ""}${ST.ax2 ? annexActs(X) : ""}</div>`;
  }
  const annexFraud = (X) => `<div class="annex"><h1>บัญชีแนบท้าย ก : กรรมฉ้อโกง</h1><p class="c">${fmt0(X.F.length)} กรรม รวม ${fmtB(X.fs)} บาท</p>
    <table><tr><th>กรรมที่</th><th>วันเวลา</th><th>ผู้โอน</th><th>เข้าบัญชี</th><th class="r">ครั้ง</th><th class="r">จำนวนเงิน (บาท)</th></tr>${X.F.map((f) => `<tr><td>${f.no}</td><td>${esc(dtTh(f.dt))}</td><td>${esc(f.name)}${f.bank ? ` <span class="note">${esc(f.bank)}</span>` : ""}</td><td>${[...f.accs].map((id) => esc(DB.A.get(id).no)).join(", ")}</td><td class="r">${fmt0(f.n)}</td><td class="r">${fmtB(f.amt)}</td></tr>`).join("")}</table></div>`;
  const annexActs = (X) => `<div class="annex"><h1>บัญชีแนบท้าย ข : การโอน/ถอนเงินออกจากบัญชีต้นทาง</h1><p class="c">${fmt0(X.A.length)} รายการ รวม ${fmtB(X.ls)} บาท · ปลายทางสุดท้ายไล่ตามสัดส่วน</p>
    <table><tr><th>ที่</th><th>วันเวลา</th><th>จากบัญชี</th><th>ไปยัง</th><th class="r">จำนวนเงิน (บาท)</th><th>ปลายทางสุดท้าย</th></tr>${X.A.map((a) => `<tr><td>${a.no}</td><td>${esc(dtTh(a.t.dt))}</td><td>${esc(DB.A.get(a.t.acc).no)}</td><td>${esc(a.cash ? "ถอนเงินสด" + (a.t.loc ? " " + a.t.loc : "") : a.lab)}</td><td class="r">${fmtB(a.amt)}</td><td class="note">${a.endL.slice(0, 2).map((e) => `${esc(shortEnd(e.lab))} ${fmtB(e.v)}`).join("<br>")}${a.endL.length > 2 ? `<br>อีก ${a.endL.length - 2} ปลายทาง` : ""}</td></tr>`).join("")}</table></div>`;

  /* ---------- รายงานสืบสวนเส้นเงิน (บันทึกข้อความ) ---------- */
  function docS() {
    const C = RC(), X = facts(), B = DB.brief || {};
    const recs = EDITS.merge("recs", DB.recs).filter((r) => /รับ|ดำเนิน/.test(r.status || ""));
    const susAcc = new Set(DB.accounts.filter((a) => a.owner && suspectish(a.owner)).map((a) => a.id));
    const toSus = X.A.reduce((s, a) => s + a.endL.filter((e) => e.k === "cash" || (e.k.startsWith("a:") && susAcc.has(e.k.slice(2))) || (e.k.startsWith("p:") && suspectish(e.k.slice(2)))).reduce((x, e) => x + e.v, 0), 0);
    let n = 0; const H = (t) => `<h2>${++n}. ${t}</h2>`;
    return `<div class="paper" id="paper">
      <p class="memo">บันทึกข้อความ</p>
      <div class="hd2"><b>ส่วนราชการ</b><span>${C.station ? esc(C.station) : fill("ส่วนราชการ")}</span>
        <b>ที่</b><span>${C.docNo ? esc(C.docNo) : ""}${fill("เลขที่หนังสือ")}</span><b>วันที่</b><span>${esc(dFull(todayStr()))}</span>
        <b>เรื่อง</b><span>รายงานผลการสืบสวนเส้นทางการเงิน ${esc(DB.case || "")}</span>
        <b>เรียน</b><span>${esc(C.chiefPos || B.to || "") || fill("ผู้บังคับบัญชา")}</span></div>
      ${H("เรื่องเดิม")}<p class="ind">${C.received ? `เมื่อวันที่ ${esc(dFull(C.received))} ` : ""}${C.accuser ? `${esc(C.accuser)} ` : ""}ได้ร้องทุกข์ต่อพนักงานสอบสวน ${DB.caseNo ? `(คดีอาญาที่ ${esc(DB.caseNo)}) ` : ""}${esc(B.facts || DB.summary || "")}</p>
      ${H("ข้อเท็จจริง")}
      <h3>${n}.1 รายการเดินบัญชีที่ได้รับ</h3><table><tr><th>บัญชี</th><th>ชื่อบัญชี</th><th>ช่วง</th><th class="r">รายการ</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th></tr>${X.stm.map((s) => `<tr><td>${esc(bankName(s.a.bank))} ${esc(s.a.no)}</td><td>${esc(accName(s.a))}</td><td>${esc(dTh(s.lo))} – ${esc(dTh(s.hi))}</td><td class="r">${fmt0(s.n)}</td><td class="r">${fmtB(s.i)}</td><td class="r">${fmtB(s.o)}</td></tr>`).join("")}</table>
      <h3>${n}.2 เงินที่ผู้เสียหายโอนเข้า</h3><p class="ind">ระหว่างวันที่ ${esc(dFull(X.lo))} ถึง ${esc(dFull(X.hi))} มีผู้โอนเงินเข้าบัญชีต้นทาง ${fmt0(X.don.length)} ราย รวม ${fmtB(X.fs)} บาท นับเป็น ${fmt0(X.F.length)} กรรม แยกรายเดือนดังนี้</p>
      <table><tr><th>เดือน</th><th class="r">กรรม</th><th class="r">จำนวนเงิน (บาท)</th></tr>${X.mo.map(([k, m]) => `<tr><td>${esc(mTh(k))}</td><td class="r">${fmt0(m.n)}</td><td class="r">${fmtB(m.v)}</td></tr>`).join("")}</table>
      <p class="ind">ผู้โอนยอดสูงสุด 5 ราย : ${X.don.slice(0, 5).map((d) => `${esc(d.name)} ${fmt0(d.n)} ครั้ง ${fmtB(d.v)} บาท`).join(" · ")}</p>
      <h3>${n}.3 การกระจายเงินออกจากบัญชีต้นทาง</h3><table><tr><th>ผู้รับ / ช่องทาง</th><th class="r">รายการ</th><th class="r">จำนวนเงิน (บาท)</th><th class="r">ร้อยละ</th></tr>${X.rcp.slice(0, 12).map(([k, r]) => `<tr><td>${esc(k)}</td><td class="r">${fmt0(r.n)}</td><td class="r">${fmtB(r.v)}</td><td class="r">${pct(r.v, X.ls)}</td></tr>`).join("")}${X.rcp.length > 12 ? `<tr><td>อื่น ๆ ${X.rcp.length - 12} ราย</td><td class="r">${fmt0(X.rcp.slice(12).reduce((s, x) => s + x[1].n, 0))}</td><td class="r">${fmtB(X.rcp.slice(12).reduce((s, x) => s + x[1].v, 0))}</td><td></td></tr>` : ""}</table>
      ${X.cashL.length ? `<h3>${n}.4 การถอนเงินสด</h3><p class="ind">ถอนเงินสดจากบัญชีต้นทาง ${fmt0(X.cashL.reduce((s, x) => s + x[1].n, 0))} ครั้ง รวม ${fmtB(X.cashL.reduce((s, x) => s + x[1].v, 0))} บาท สถานที่ถอนมากที่สุด : ${X.cashL.slice(0, 4).map(([k, c]) => `${esc(k)} ${fmt0(c.n)} ครั้ง ${fmtB(c.v)} บาท`).join(" · ")}</p>` : ""}
      <h3>${n}.${X.cashL.length ? 5 : 4} ปลายทางสุดท้ายของเงิน (ไล่ตามสัดส่วน)</h3><table><tr><th>ปลายทาง</th><th class="r">จำนวนเงิน (บาท)</th><th class="r">ร้อยละ</th></tr>${X.ends.slice(0, 10).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${fmtB(v)}</td><td class="r">${pct(v, X.ls)}</td></tr>`).join("")}</table>
      ${DB.assets.length ? `<p class="ind">ทรัพย์สินที่ตรวจพบ : ${DB.assets.map((g) => `${esc(g.name)} ${fmtB(g.value)} บาท (${esc(g.status || "")})`).join(" · ")}</p>` : ""}
      ${H("ข้อกฎหมาย")}<ol>${lawList().map((l) => `<li>${esc(l.charge)} — ${esc(l.law)}</li>`).join("")}</ol>
      ${H("ข้อพิจารณา")}<ol>
        <li>เงินที่รับเข้าบัญชีต้นทาง ${fmtB(X.fs)} บาท ใช้ช่วยเหลือหรือคืนผู้บริจาคจริงเพียง ${fmtB(X.help)} บาท (ร้อยละ ${pct(X.help, X.fs)})</li>
        <li>เงินที่ออกจากบัญชีต้นทาง ${fmtB(X.ls)} บาท ไปจบที่บัญชีของบุคคลที่เกี่ยวข้องกับคดีหรือถอนเป็นเงินสด ${fmtB(toSus)} บาท (ร้อยละ ${pct(toSus, X.ls)})</li>
        ${X.hid.length ? `<li>พบบัญชีนอกคดี ${fmt0(X.hid.length)} บัญชีที่ชื่อเจ้าของตรงกับบุคคลในคดี ยังไม่ได้ขอรายการเดินบัญชี : ${X.hid.slice(0, 6).map(esc).join(" · ")}</li>` : ""}
        <li>${fill("ข้อพิจารณาเพิ่มเติมของผู้รายงาน")}</li></ol>
      ${H("ข้อเสนอ")}<ol>${(B.next || []).map((x) => `<li>${esc(x)}</li>`).join("")}${recs.map((r) => `<li>${esc(r.text)}</li>`).join("")}<li>${fill("ข้อเสนอเพิ่มเติม")}</li></ol>
      <p class="ind">จึงเรียนมาเพื่อโปรดทราบและพิจารณา</p>
      <div class="sig">(ลงชื่อ) ...........................................<br>(${C.invName ? esc(C.invName) : fill("ชื่อผู้รายงาน")})<br>${C.invPos ? esc(C.invPos) : fill("ตำแหน่ง")}</div></div>`;
  }

  /* ---------- หน้ารายงาน (ร่างที่แก้เอง เก็บแบบเข้ารหัส) ---------- */
  async function docPage(box, k) {
    const C = RC(), saved = await SEAL.get("rpt_" + k, null);
    const name = k === "q" ? "รายงานการสอบสวน" : "รายงานสืบสวนเส้นเงิน";
    const fld = (f, lab, t = "text") => `<label>${lab}<input data-rc="${f}" type="${t}" value="${esc(C[f] || "")}"></label>`;
    box.innerHTML = `<details class="rpcfg rp-hide"><summary>ค่าตั้งรายงาน (หน่วยงาน ผู้กล่าวหา พนักงานสอบสวน)</summary><div class="g">
        ${fld("station", "หน่วยงาน / ส่วนราชการ")}${fld("docNo", "เลขที่หนังสือ (ส่วนหน้า)")}${fld("accuser", "ผู้กล่าวหา")}
        <label>ผู้ร้องทุกข์ (บุคคลในระบบ)<select data-rc="complainant"><option value="">—</option>${DB.persons.map((p) => `<option value="${p.id}" ${p.id === C.complainant ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
        ${fld("place", "สถานที่เกิดเหตุ")}${fld("received", "วันที่รับคำร้องทุกข์", "date")}${fld("invName", "พนักงานสอบสวน / ผู้รายงาน")}${fld("invPos", "ตำแหน่ง")}${fld("chiefPos", "เรียน (ผู้บังคับบัญชา)")}</div>
        <p class="muted" style="margin:.6em 0 0;font-size:.85rem">ค่าที่แก้เก็บในเครื่องนี้ ค่าตั้งของคดีสำหรับทั้งทีมอยู่ในข้อมูลคดี (rpt)</p></details>
      ${k === "q" ? `<div class="rpop rp-hide"><label><input type="checkbox" id="ax1" ${ST.ax1 ? "checked" : ""}> แนบบัญชีกรรมฉ้อโกงทุกกรรม</label><label><input type="checkbox" id="ax2" ${ST.ax2 ? "checked" : ""}> แนบบัญชีการโอน/ถอนออกทุกรายการ</label></div>` : ""}
      ${saved ? `<div class="rpbn rp-hide"><span>กำลังแสดง<b>ร่างที่แก้ไว้</b>เมื่อ ${esc(dtTh(saved.at))} — ตัวเลขอาจไม่ตรงกับข้อมูลล่าสุด</span><button type="button" class="btn" id="rpReset">สร้างใหม่จากข้อมูลล่าสุด</button></div>` : ""}
      <div class="rp-tb rp-hide"><button type="button" class="btn" id="rpEd" aria-pressed="false">แก้ข้อความในหน้า</button><button type="button" class="btn pri" id="rpDoc">ดาวน์โหลดเป็น Word (.doc)</button><button type="button" class="btn" id="rpPr">พิมพ์ / PDF</button><button type="button" class="btn" id="rpCp">คัดลอกข้อความ</button></div>
      <div id="rpBox">${saved ? `<div class="paper" id="paper">${saved.html}</div>` : k === "q" ? docQ() : docS()}</div>
      <p class="muted rp-hide" style="font-size:.85rem">ช่องพื้นเหลือง [[…]] คือส่วนที่ต้องเติมเอง · ระบบไม่สรุปเจตนาและไม่ลงความเห็นแทนพนักงานสอบสวน · ร่างที่แก้เก็บในเครื่องนี้แบบเข้ารหัส</p>`;
    const P = () => $("#paper", box);
    $$("[data-rc]", box).forEach((i) => (i.onchange = () => { const L = LS.get("cib_rpt_cfg", {}); L[i.dataset.rc] = i.value; LS.set("cib_rpt_cfg", L); if (!saved) $("#rpBox", box).innerHTML = k === "q" ? docQ() : docS(); else toast("บันทึกค่าตั้งแล้ว — กด สร้างใหม่จากข้อมูลล่าสุด เพื่อใช้ค่าใหม่"); }));
    if (k === "q") ["ax1", "ax2"].forEach((x) => ($("#" + x, box).onchange = (e) => { ST[x] = e.target.checked; save(); if (!saved) $("#rpBox", box).innerHTML = docQ(); else toast("กด สร้างใหม่จากข้อมูลล่าสุด เพื่อใช้ตัวเลือกใหม่"); }));
    let tm = 0;
    $("#rpEd", box).onclick = (e) => {
      const on = P().getAttribute("contenteditable") !== "true"; P().setAttribute("contenteditable", String(on)); e.target.setAttribute("aria-pressed", String(on));
      e.target.textContent = on ? "เลิกแก้ (บันทึกแล้ว)" : "แก้ข้อความในหน้า"; e.target.classList.toggle("pri", on);
      if (on) { P().focus(); toast("พิมพ์แก้ในหน้ารายงานได้เลย ระบบบันทึกให้อัตโนมัติ"); } else { clearTimeout(tm); keep(); }
    };
    const keep = async () => { await SEAL.put("rpt_" + k, { html: P().innerHTML, at: todayStr() + " " + new Date().toTimeString().slice(0, 5) }); };
    box.oninput = (e) => { if (e.target.closest && e.target.closest("#paper")) { clearTimeout(tm); tm = setTimeout(keep, 600); } };
    if ($("#rpReset", box)) $("#rpReset", box).onclick = () => { if (!confirm("ทิ้งร่างที่แก้ไว้ แล้วสร้างรายงานใหม่จากข้อมูลล่าสุด?")) return; SEAL.del("rpt_" + k); docPage(box, k); };
    $("#rpDoc", box).onclick = () => downloadDoc(`${name} ${DB.caseNo || ""}`.trim(), P().innerHTML);
    $("#rpPr", box).onclick = printPaper;
    $("#rpCp", box).onclick = () => copyText(P().innerText, `คัดลอก${name}แล้ว`);
  }

  /* ---------- ทะเบียนฝ่ายสอบสวน ---------- */
  const REG = () => EDITS.merge("reg", DB.reg).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const waiting = (r) => r.dir === "ออก" && /รอ/.test(r.status || "");
  const overdue = (r) => waiting(r) && r.due && r.due < todayStr();
  function nextNo(list) { const o = list.filter((r) => r.dir === "ออก" && /\d+$/.test(r.no || "")).sort((a, b) => (+/\d+$/.exec(b.no)[0]) - (+/\d+$/.exec(a.no)[0]))[0]; return o ? o.no.replace(/\d+$/, (d) => String(+d + 1).padStart(d.length, "0")) : (RC().docNo || ""); }
  function regPage(box) {
    const L = REG(), F = { all: L, out: L.filter((r) => r.dir === "ออก"), in: L.filter((r) => r.dir === "รับ"), wait: L.filter(waiting) }[ST.rf] || L;
    const od = L.filter(overdue).length, ST_OUT = ["รอตอบ", "ตอบแล้ว", "ส่งแล้ว", "ได้รับหมายแล้ว", "ยกเลิก"], ST_IN = ["รับแล้ว", "ดำเนินการแล้ว", "รอดำเนินการ"];
    box.innerHTML = `${EDITS.bar("reg", "ทะเบียน")}
      <div class="an-k"><div><small>หนังสือออก</small><b class="num">${fmt0(L.filter((r) => r.dir === "ออก").length)}</b></div><div><small>หนังสือรับ</small><b class="num">${fmt0(L.filter((r) => r.dir === "รับ").length)}</b></div><div><small>รอตอบกลับ</small><b class="num">${fmt0(L.filter(waiting).length)}</b></div><div><small>เกินกำหนดตอบ</small><b class="num ${od ? "od" : ""}">${fmt0(od)}</b></div></div>
      <div class="rp-tb" style="justify-content:space-between"><div class="seg" role="group" aria-label="กรอง">${[["all", "ทั้งหมด"], ["out", "ออก"], ["in", "รับ"], ["wait", "รอตอบ"]].map(([k, l]) => `<button type="button" class="btn ${ST.rf === k ? "pri" : ""}" data-rf="${k}">${l}</button>`).join(" ")}</div>
        <div><button type="button" class="btn" id="rgCsv">ส่งออก CSV</button> <button type="button" class="btn pri" id="rgAdd">ลงทะเบียนหนังสือ</button></div></div>
      <form class="card rgf" id="rgForm" hidden><label>ประเภท<select name="dir"><option>ออก</option><option>รับ</option></select></label><label>เลขที่<input name="no" value="${esc(nextNo(L))}" required></label><label>ลงวันที่<input name="date" type="date" value="${todayStr()}" required></label>
        <label class="w2">ถึง / จาก<input name="party" required></label><label class="w2">เรื่อง<input name="subject" required></label><label>กำหนดตอบ<input name="due" type="date"></label>
        <label>อ้างถึง<select name="ref"><option value="">—</option>${L.filter((r) => r.dir === "ออก").map((r) => `<option value="${r.id}">${esc(r.no)}</option>`).join("")}</select></label>
        <div><button class="btn pri" type="submit">บันทึก</button> <button class="btn" type="button" id="rgX">ยกเลิก</button></div></form>
      <div class="scroll"><table class="tbl stack"><thead><tr><th></th><th>เลขที่</th><th>ลงวันที่</th><th>ถึง / จาก</th><th>เรื่อง</th><th>กำหนดตอบ</th><th>สถานะ</th></tr></thead><tbody>
      ${F.map((r) => { const ref = r.ref && L.find((x) => x.id === r.ref), ans = L.find((x) => x.ref === r.id); return `<tr><td><span class="dirc" style="background:${r.dir === "ออก" ? "#00264D" : "#2E7D32"}">${esc(r.dir)}</span></td><td><b>${esc(r.no)}</b>${r._loc ? ' <span class="chip">ในเครื่อง</span>' : ""}</td><td>${esc(dTh(r.date))}</td><td>${esc(r.party)}</td><td>${esc(r.subject)}${ref ? `<br><small class="muted">อ้างถึง ${esc(ref.no)}</small>` : ""}${ans ? `<br><small class="muted">ตอบกลับแล้ว : ${esc(ans.no)} (${esc(dTh(ans.date))})</small>` : ""}</td><td class="${overdue(r) ? "od" : ""}">${r.due ? esc(dTh(r.due)) + (overdue(r) ? " · เกินกำหนด" : "") : "-"}</td>
        <td><select data-rs="${r.id}" aria-label="สถานะ ${esc(r.no)}">${(r.dir === "ออก" ? ST_OUT : ST_IN).concat(r.status && !(r.dir === "ออก" ? ST_OUT : ST_IN).includes(r.status) ? [r.status] : []).map((s) => `<option ${s === r.status ? "selected" : ""}>${esc(s)}</option>`).join("")}</select></td></tr>`; }).join("") || `<tr><td colspan="7" class="muted">ไม่มีรายการ</td></tr>`}</tbody></table></div>`;
    box.onclick = (e) => { const b = e.target.closest("[data-rf]"); if (b) { ST.rf = b.dataset.rf; save(); regPage(box); } };
    $("#rgAdd", box).onclick = () => { $("#rgForm", box).hidden = false; $("#rgForm [name=party]", box).focus(); };
    $("#rgX", box).onclick = () => ($("#rgForm", box).hidden = true);
    $("#rgForm", box).onsubmit = (e) => { e.preventDefault(); const o = Object.fromEntries(new FormData(e.target)); o.status = o.dir === "ออก" ? "รอตอบ" : "รับแล้ว"; if (o.dir === "รับ" && o.ref) EDITS.put("reg", o.ref, { status: "ตอบแล้ว" }); EDITS.add("reg", o); toast("ลงทะเบียนแล้ว (เก็บในเครื่องนี้ ส่งผู้ดูแลรวมเข้าข้อมูลคดี)"); regPage(box); };
    $$("[data-rs]", box).forEach((s) => (s.onchange = () => { EDITS.put("reg", s.dataset.rs, { status: s.value }); toast("แก้สถานะแล้ว"); regPage(box); }));
    $("#rgCsv", box).onclick = () => { const rows = [["ประเภท", "เลขที่", "ลงวันที่", "ถึง/จาก", "เรื่อง", "กำหนดตอบ", "สถานะ"], ...F.map((r) => [r.dir, r.no, r.date, r.party, r.subject, r.due || "", r.status || ""])]; const csv = "\ufeff" + rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "ทะเบียนหนังสือ.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); };
  }

  function page(el, opt) {
    if (opt && opt.tab) { ST.tab = opt.tab; save(); }
    const T = [["q", "รายงานการสอบสวน"], ["s", "รายงานสืบสวนเส้นเงิน"], ["reg", "ทะเบียนฝ่ายสอบสวน"]];
    el.innerHTML = `<div class="grid"><div class="an-hd rp-hide"><h1>รายงานสอบสวน</h1><p>ร่างรายงานจากข้อมูลในระบบ ตัวเลขคำนวณสดทุกครั้งที่เปิด · ส่งออก Word แล้วแก้ต่อได้ · ทะเบียนหนังสือรับ-ส่งของฝ่ายสอบสวน</p></div>
      <section class="card"><div class="vt rp-hide" role="tablist">${T.map(([k, l]) => `<button type="button" role="tab" data-rt="${k}" aria-selected="${ST.tab === k}">${l}</button>`).join("")}</div><div id="rtV" style="margin-top:14px;display:grid;gap:12px"></div></section></div>`;
    const v = () => { const box = $("#rtV", el); box.onclick = null; box.oninput = null; ST.tab === "reg" ? regPage(box) : docPage(box, ST.tab); };
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-rt]"); if (!b) return; ST.tab = b.dataset.rt; save(); $$(".vt button", el).forEach((x) => x.setAttribute("aria-selected", String(x === b))); v(); };
    v();
  }
  window.RPT_FACTS = facts;
  reg("rpt", { render: (el, opt) => page(el, opt) });
})();
