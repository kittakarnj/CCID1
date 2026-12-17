/* เมนู ตั้งค่าคดี (setup) : กรอก/แก้ข้อมูลหลักของคดีในเว็บ ไม่ต้องแก้ไฟล์ JSON
   - ข้อมูลคดี (ชื่อ เลขคดี หน่วย สรุปย่อ เรียน ผู้รับรายงาน สิ่งที่จะทำต่อ ค่าตั้งรายงาน รอบเปิดรับเงิน)
   - บุคคล · บัญชี · ข้อหา · ความสัมพันธ์ · เหตุการณ์ · คำให้การ/นัดหมาย · ทรัพย์สิน · ตรวจค้น · ประเด็นนำสืบ
   - การแก้เก็บในเครื่องนี้แบบเข้ารหัส (CORE) มีผลทันทีทุกเมนู → ผู้ดูแลออกไฟล์ข้อมูลใหม่ที่เมนู รับ-ส่งไฟล์ ; ผู้ใช้อื่นกด "ส่งให้ผู้ดูแล" */
"use strict";
(() => {
  const CSS = `
.su-tabs{display:flex;flex-wrap:wrap;gap:6px}
.su-tabs button{min-height:40px;padding:6px 14px;border-radius:20px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-weight:600;cursor:pointer}
.su-tabs button[aria-selected=true]{background:#00264D;color:#fff;border-color:#00264D}
.su-tabs button b{font-weight:400;opacity:.75;margin-left:4px}
.su-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:10px}
.su-f label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.su-f label.w{grid-column:1/-1}
.su-f input,.su-f select,.su-f textarea{min-height:42px;padding:7px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.su-f textarea{min-height:90px;resize:vertical}
.su-f textarea.big{min-height:220px}
.su-f .ck{display:flex;gap:8px;align-items:center;color:var(--ink);font-size:.95rem;min-height:42px}
.su-f .req::after{content:" *";color:#C62828}
.su-start{display:grid;gap:10px;counter-reset:s;margin:0;padding:0}
.su-start li{list-style:none;display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.su-start li::before{counter-increment:s;content:counter(s);width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#FFD403;color:#00264D;font-weight:800}
.su-start li.done::before{content:"✓";background:#2E7D32;color:#fff}
.su-start small{display:block;color:var(--mut)}
@media (max-width:600px){.su-start li{grid-template-columns:36px minmax(0,1fr)}.su-start li .btn{grid-column:2}}
.su-loc{font-size:.75rem;padding:1px 7px;border-radius:10px;background:#FFF3C4;color:#6B4E00;margin-left:6px}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const ST = Object.assign({ tab: "case" }, LS.get("cib_setup", {}));
  const save = () => LS.set("cib_setup", ST);
  const perOpts = () => DB.persons.map((p) => [p.id, p.name]);
  const pname = (id) => (DB.P.get(id) || {}).name || "";
  const uniq = (arr) => [...new Set(arr.filter(Boolean))];
  const ROLES = ["ผู้ต้องหา", "ผู้เสียหาย", "พยาน", "ผู้เกี่ยวข้อง", "นิติบุคคล"];
  /* นิยามฟอร์ม : [key, label, type, options/req]  type : text textarea big select person date time number check list(คั่นด้วย ,) items(บรรทัดละรายการ ชื่อ | จำนวน | หมายเหตุ) */
  const DEF = {
    persons: { label: "บุคคล", pre: "p", cols: [["name", "ชื่อ"], ["role", "ฐานะ"], ["note", "หมายเหตุ"]], fields: () => [["name", "ชื่อ-สกุล (มีคำนำหน้า)", "text", 1], ["role", "ฐานะในคดี", "select", ROLES], ["alias", "ชื่ออื่น / ชื่อภาษาอังกฤษในสลิป (คั่นด้วย ,)", "list"], ["note", "หมายเหตุสั้น (เช่น ผู้ต้องหาที่ 1 · ผู้ดูแลเพจ)", "text"], ["idno", "เลขประจำตัวประชาชน (ถ้ามี)", "text"], ["facts", "พฤติการณ์ / ข้อเท็จจริงของบุคคลนี้", "textarea"], ["photo", "รูปบุคคล (เพิ่มรูปที่ รับ-ส่งไฟล์ ก่อน)", "select", [["", "—"], ...DB.files.filter((f) => f.kind === "img").map((f) => [f.id, f.title])]]] },
    accounts: { label: "บัญชี", pre: "a", cols: [["bank", "ธนาคาร"], ["no", "เลขบัญชี"], ["name", "ชื่อบัญชี"], ["owner", "เจ้าของ", pname], ["stm", "statement", (v) => (v ? "มีแล้ว" : "ยังไม่มี")]], fields: () => [["bank", "ธนาคาร", "select", [...Object.entries(BANKS).map(([k, v]) => [k, `${v[0]} (${k})`]), ["OTHER", "อื่น ๆ"]]], ["no", "เลขบัญชี", "text", 1], ["name", "ชื่อบัญชี", "text"], ["owner", "เจ้าของบัญชี (บุคคลในคดี)", "person"], ["group", "กลุ่มบัญชี", "text", 0, uniq(["บัญชีรับบริจาค", "บัญชีรับเงินผู้เสียหาย", "ผู้ต้องหา", "บัญชีม้า", "เครือญาติ", "นิติบุคคล", "ปลายทางใช้จ่าย", "ช่วยเหลือจริง", "คืนเงิน", ...DB.accounts.map((a) => a.group)])], ["type", "ประเภทบัญชี", "text", 0, ["ออมทรัพย์", "กระแสรายวัน", "ฝากประจำ", "e-Wallet"]], ["stm", "ได้รับ statement แล้ว (ปกติระบบตั้งให้เองเมื่อนำเข้า)", "check"], ["note", "หมายเหตุ", "text"]] },
    charges: { label: "ข้อหา", pre: "c", cols: [["person", "ผู้ต้องหา", pname], ["charge", "ข้อหา"], ["law", "บทกฎหมาย"], ["status", "สถานะ"]], fields: () => [["person", "ผู้ต้องหา", "person", 1], ["charge", "ข้อหา", "text", 1, uniq(["ฉ้อโกงประชาชน", "ฉ้อโกง", "ร่วมกันฉ้อโกงประชาชน", "นำเข้าข้อมูลอันเป็นเท็จสู่ระบบคอมพิวเตอร์", "ฟอกเงิน", "ยินยอมให้ผู้อื่นใช้บัญชี", "สมคบกันฟอกเงิน", ...DB.charges.map((c) => c.charge)])], ["law", "บทกฎหมาย", "text", 0, uniq(["ป.อ. มาตรา 341", "ป.อ. มาตรา 343", "ป.อ. มาตรา 343, 83", "พ.ร.บ.คอมพิวเตอร์ฯ มาตรา 14(1)", "พ.ร.บ.ป้องกันและปราบปรามการฟอกเงิน มาตรา 5", "พ.ร.ก.มาตรการป้องกันและปราบปรามอาชญากรรมทางเทคโนโลยี มาตรา 9", ...DB.charges.map((c) => c.law)])], ["status", "สถานะ", "text", 0, ["รวบรวมพยานหลักฐาน", "ออกหมายเรียก", "ออกหมายจับ", "แจ้งข้อกล่าวหาแล้ว", "ส่งสำนวนแล้ว"]]] },
    rel: { label: "ความสัมพันธ์", pre: "r", cols: [["a", "บุคคล", pname], ["type", "เป็น"], ["b", "ของ", pname]], fields: () => [["a", "บุคคล", "person", 1], ["type", "ความสัมพันธ์ (เช่น คู่สมรส มารดา ลูกจ้าง)", "text", 1, uniq(["คู่สมรส", "บิดา", "มารดา", "บุตร", "พี่น้อง", "ญาติ", "ลูกจ้าง", "หุ้นส่วน", "กรรมการบริษัท", ...DB.rel.map((r) => r.type)])], ["b", "ของ", "person", 1]] },
    events: { label: "เหตุการณ์", pre: "e", cols: [["dt", "วันที่", dTh], ["title", "เหตุการณ์"], ["tag", "ประเภท"]], fields: () => [["dt", "วันที่", "date", 1], ["title", "เหตุการณ์", "text", 1], ["tag", "ประเภท", "text", 0, uniq(["เหตุการณ์", "คดี", "สืบสวน", "สอบสวน", "ประชุม", "เส้นเงิน", ...DB.events.map((e) => e.tag)])], ["detail", "รายละเอียด", "textarea"]] },
    wit: { label: "คำให้การ / นัดหมาย", pre: "w", cols: [["person", "ผู้ให้ถ้อยคำ", (v, x) => pname(v) || x.name || ""], ["role", "ฐานะ"], ["status", "สถานะ"], ["date", "วันที่", dTh]], fields: () => [["person", "บุคคลในคดี", "person"], ["name", "หรือชื่อ (ถ้ายังไม่อยู่ในรายชื่อบุคคล)", "text"], ["role", "ฐานะ", "select", ["ผู้เสียหาย", "ผู้กล่าวหา", "พยาน", "ผู้ต้องหา", "ผู้เกี่ยวข้อง"]], ["status", "สถานะ", "select", ["ยังไม่สอบ", "นัดแล้ว", "ส่งหมายเรียกแล้ว", "สอบแล้ว"]], ["date", "วันที่", "date"], ["time", "เวลา", "time"], ["place", "สถานที่", "text"], ["officer", "พนักงานสอบสวน", "text"], ["summary", "สาระสำคัญ (สั้น)", "textarea"], ["text", "ข้อความคำให้การ (ถ้ามี)", "big"]] },
    assets: { label: "ทรัพย์สิน", pre: "g", cols: [["name", "ทรัพย์สิน"], ["owner", "ผู้ถือครอง", pname], ["value", "มูลค่า", (v) => fmtB(v)], ["status", "สถานะ"]], fields: () => [["type", "ประเภท", "text", 0, ["ทองคำ", "รถยนต์", "ที่ดิน", "บ้าน", "เงินฝาก", "อื่น ๆ"]], ["name", "รายการทรัพย์สิน", "text", 1], ["owner", "ผู้ถือครอง", "person"], ["value", "มูลค่า (บาท)", "number"], ["date", "วันที่ได้มา", "date"], ["status", "สถานะ", "text", 0, ["ตรวจพบ", "ยึดแล้ว", "อายัดแล้ว", "ติดตาม", "ส่ง ปปง. แล้ว"]], ["loc", "สถานที่เก็บ / พบ", "text"], ["detail", "รายละเอียด", "textarea"]] },
    search: { label: "ตรวจค้น", pre: "s", cols: [["date", "วันที่", dTh], ["place", "สถานที่"], ["target", "เป้าหมาย", pname], ["status", "สถานะ"]], fields: () => [["date", "วันที่", "date", 1], ["time", "เวลา", "time"], ["place", "สถานที่", "text", 1], ["target", "เป้าหมาย", "person"], ["warrant", "หมายค้นเลขที่", "text"], ["leader", "หัวหน้าชุด", "text"], ["status", "สถานะ", "select", ["วางแผน", "ดำเนินการแล้ว", "ยกเลิก"]], ["result", "ผลการตรวจค้น", "textarea"], ["items", "ของกลาง (บรรทัดละรายการ : ชื่อ | จำนวน | หมายเหตุ)", "items"]] },
    issues: { label: "ประเด็นนำสืบ", pre: "i", cols: [["title", "ประเด็น"], ["owner", "ผู้รับผิดชอบ"], ["status", "สถานะ"], ["due", "กำหนด", dTh]], fields: () => [["title", "ประเด็นที่ต้องพิสูจน์", "text", 1], ["charge", "ข้อหาที่เกี่ยวข้อง", "text", 0, uniq(DB.charges.map((c) => c.charge))], ["owner", "ผู้รับผิดชอบ", "text"], ["status", "สถานะ", "select", ["ยังไม่เริ่ม", "กำลังดำเนินการ", "ติดปัญหา", "เสร็จแล้ว"]], ["due", "กำหนดเสร็จ", "date"], ["note", "หมายเหตุ", "textarea"]] },
  };
  const isLoc = (col, id) => !!(CORE.C && CORE.C.col && CORE.C.col[col] && CORE.C.col[col][id]);

  function fieldHTML(f, v) {
    const [k, lab, t, o, dl] = f, req = o === 1 ? "required" : "", L = `<span class="${o === 1 ? "req" : ""}">${esc(lab)}</span>`;
    if (t === "select") { const opts = (Array.isArray(o) ? o : []).map((x) => (Array.isArray(x) ? x : [x, x])); return `<label>${L}<select name="${k}">${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(v ?? "") === String(a) ? "selected" : ""}>${esc(b)}</option>`).join("")}${v && !opts.some(([a]) => a === v) ? `<option selected>${esc(v)}</option>` : ""}</select></label>`; }
    if (t === "person") return `<label>${L}<select name="${k}" ${req}><option value="">—</option>${perOpts().map(([a, b]) => `<option value="${a}" ${a === v ? "selected" : ""}>${esc(b)}</option>`).join("")}</select></label>`;
    if (t === "check") return `<label class="ck w"><input type="checkbox" name="${k}" ${v ? "checked" : ""}> ${esc(lab)}</label>`;
    if (t === "textarea" || t === "big") return `<label class="w">${L}<textarea name="${k}" class="${t === "big" ? "big" : ""}" ${req}>${esc(v || "")}</textarea></label>`;
    if (t === "items") return `<label class="w">${L}<textarea name="${k}">${esc((v || []).map((x) => [x.name, x.qty, x.note].filter((y) => y != null).join(" | ")).join("\n"))}</textarea></label>`;
    if (t === "list") return `<label class="w">${L}<input name="${k}" value="${esc((v || []).join(", "))}"></label>`;
    const id = dl ? "dl_" + k : "";
    return `<label class="${t === "text" && /title|name|charge/.test(k) ? "w" : ""}">${L}<input name="${k}" type="${t === "number" ? "number" : t}" ${t === "number" ? 'step="any" min="0"' : ""} value="${esc(v ?? "")}" ${req} ${id ? `list="${id}"` : ""}>${dl ? `<datalist id="${id}">${dl.map((x) => `<option value="${esc(x)}">`).join("")}</datalist>` : ""}</label>`;
  }
  function readForm(F, fields) {
    const o = {};
    fields.forEach(([k, , t]) => {
      const el = F.elements[k]; if (!el) return;
      if (t === "check") o[k] = el.checked || null;
      else if (t === "number") o[k] = el.value === "" ? null : +el.value;
      else if (t === "list") { const a = el.value.split(",").map((x) => x.trim()).filter(Boolean); o[k] = a.length ? a : null; }
      else if (t === "items") { const a = el.value.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0]).map(([name, qty, note]) => ({ name, qty: qty || "", note: note || "" })); o[k] = a; }
      else o[k] = el.value.trim() || null;
    });
    return o;
  }
  function editForm(col, id, box) {
    const D = DEF[col], arr = DB[col], cur = id ? arr.find((x) => x.id === id) || {} : {}, fields = D.fields();
    openModal(`${id ? "แก้" : "เพิ่ม"}${D.label}`, `<form id="suF" class="su-f">${fields.map((f) => fieldHTML(f, cur[f[0]])).join("")}
      <div class="w" style="grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;margin-top:6px">${id ? `<button type="button" class="btn red" id="suDel">ลบ</button>` : "<span></span>"}<span><button type="button" class="btn" id="suX">ยกเลิก</button> <button type="submit" class="btn pri">บันทึก</button></span></div></form>`, "xl");
    const F = $("#suF");
    $("#suX").onclick = closeModal;
    F.onsubmit = async (e) => {
      e.preventDefault(); const o = readForm(F, fields);
      if (col === "accounts") { const d = String(o.no || "").replace(/\D/g, ""); const dup = DB.accounts.find((a) => a.id !== id && String(a.no).replace(/\D/g, "") === d); if (dup) return toast(`เลขบัญชีนี้มีแล้ว (${accName(dup)})`); }
      if (col === "wit" && !o.person && !o.name) return toast("ระบุบุคคลหรือชื่อผู้ให้ถ้อยคำ");
      const nid = id || newId(arr, D.pre);
      await CORE.set(col, nid, o); closeModal(); toast(`บันทึก${D.label}แล้ว — มีผลทุกเมนูทันที`); view(box);
    };
    if ($("#suDel")) $("#suDel").onclick = async () => {
      const used = col === "persons" ? [DB.accounts.some((a) => a.owner === id) && "เป็นเจ้าของบัญชี", DB.charges.some((c) => c.person === id) && "มีข้อหา", DB.wit.some((w) => w.person === id) && "มีคำให้การ"].filter(Boolean) : col === "accounts" ? [DB.tx.some((t) => t.acc === id) && `มีรายการเดินบัญชี ${fmt0(DB.tx.filter((t) => t.acc === id).length)} รายการ (จะถูกซ่อนจากทุกเมนู)`].filter(Boolean) : [];
      if (!confirm(`ลบ${D.label}นี้?${used.length ? "\n\nข้อควรระวัง : " + used.join(" · ") : ""}\n\nการลบมีผลเมื่อออกไฟล์ข้อมูลใหม่ ก่อนหน้านั้นยกเลิกได้ด้วยการล้างการแก้ไขในเครื่อง`)) return;
      await CORE.set(col, id, { _del: 1 }); closeModal(); toast("ลบแล้ว"); view(box);
    };
  }
  function listView(col, box) {
    const D = DEF[col], arr = DB[col] || [];
    box.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center"><span class="muted">${fmt0(arr.length)} รายการ</span><button type="button" class="btn pri" id="suAdd">+ เพิ่ม${D.label}</button></div>
      ${arr.length ? `<div class="scroll"><table class="tbl stack"><thead><tr>${D.cols.map((c) => `<th>${esc(c[1])}</th>`).join("")}<th></th></tr></thead><tbody>${arr.map((x) => `<tr>${D.cols.map(([k, , fn], i) => `<td>${i === 0 && col === "persons" ? perDot(x.id) : ""}${esc(fn ? fn(x[k], x) : x[k] ?? "")}${i === 0 && isLoc(col, x.id) ? '<span class="su-loc">แก้ในเครื่อง</span>' : ""}</td>`).join("")}<td><button type="button" class="btn" data-ed="${esc(x.id)}">แก้</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ยังไม่มี${D.label} — กด เพิ่ม${D.label}</div>`}
      ${col === "accounts" ? `<p class="muted" style="font-size:.85rem;margin:0">บัญชีที่ได้ statement มา นำเข้าที่เมนู <a href="#" data-go="intk">รับ-ส่งไฟล์</a> ได้เลย ระบบสร้างบัญชีให้อัตโนมัติ แล้วกลับมาใส่เจ้าของบัญชีที่นี่</p>` : ""}`;
    $("#suAdd", box).onclick = () => editForm(col, null, box);
    box.onclick = (e) => { const b = e.target.closest("[data-ed]"); if (b) editForm(col, b.dataset.ed, box); const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); go(g.dataset.go); } };
  }
  function caseView(box) {
    const B = DB.brief || {}, R = DB.rpt || {};
    const camp = (DB.camp || []).map((c) => `${c.name} | ${c.from} | ${c.to}`).join("\n");
    box.innerHTML = `<form id="suC" class="su-f">
      <label class="w"><span class="req">ชื่อคดี / เรื่อง</span><input name="case" value="${esc(DB.case || "")}" required></label>
      <label>คดีอาญาที่ / เลขรับแจ้ง<input name="caseNo" value="${esc(DB.caseNo || "")}"></label><label>หน่วยงาน / ชุดสืบสวน<input name="unit" value="${esc(DB.unit || "")}"></label>
      <label class="w">สรุปคดีหนึ่งบรรทัด (แสดงหน้าแรก)<input name="summary" value="${esc(DB.summary || "")}"></label>
      <label class="w">ข้อเท็จจริงโดยย่อ (ใช้ในสรุปทางการ รายงาน สไลด์)<textarea name="facts">${esc(B.facts || "")}</textarea></label>
      <label>เรียน (ผู้รับสรุปทางการ)<input name="to" value="${esc(B.to || "")}"></label><label>เรื่องของสรุปทางการ<input name="subject" value="${esc(B.subject || "")}"></label>
      <label class="w">สิ่งที่จะดำเนินการต่อ (บรรทัดละข้อ)<textarea name="next">${esc((B.next || []).join("\n"))}</textarea></label>
      <label>ผู้กล่าวหา (ในรายงาน)<input name="accuser" value="${esc(R.accuser || "")}"></label><label>วันที่รับคำร้องทุกข์<input type="date" name="received" value="${esc(R.received || "")}"></label>
      <label>สถานที่เกิดเหตุ<input name="place" value="${esc(R.place || "")}"></label><label>หน่วยงานในหัวรายงาน<input name="station" value="${esc(R.station || "")}"></label>
      <label>พนักงานสอบสวน / ผู้รายงาน<input name="invName" value="${esc(R.invName || "")}"></label><label>ตำแหน่ง<input name="invPos" value="${esc(R.invPos || "")}"></label>
      <label>เรียน (ผู้บังคับบัญชาในรายงาน)<input name="chiefPos" value="${esc(R.chiefPos || "")}"></label><label>เลขที่หนังสือ (ส่วนหน้า เช่น ตช 0000.000/)<input name="docNo" value="${esc(R.docNo || "")}"></label>
      <label class="w">รอบเปิดรับเงิน / ช่วงเกิดเหตุ (ถ้ามี · บรรทัดละรอบ : ชื่อรอบ | วันเริ่ม YYYY-MM-DD | วันสิ้นสุด)<textarea name="camp" placeholder="รอบที่ 1 | 2026-03-05 | 2026-04-20">${esc(camp)}</textarea></label>
      <div style="grid-column:1/-1;text-align:right"><button type="submit" class="btn pri">บันทึกข้อมูลคดี</button></div></form>`;
    $("#suC", box).onsubmit = async (e) => {
      e.preventDefault(); const f = e.target.elements, v = (k) => f[k].value.trim();
      const camp = v("camp").split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x[0] && /^\d{4}-\d\d-\d\d$/.test(x[1] || "") && /^\d{4}-\d\d-\d\d$/.test(x[2] || "")).map(([name, from, to]) => ({ name, from, to }));
      await CORE.meta({ case: v("case"), caseNo: v("caseNo"), unit: v("unit"), summary: v("summary"), brief: { facts: v("facts"), to: v("to"), subject: v("subject"), next: v("next").split("\n").map((x) => x.trim()).filter(Boolean) }, rpt: { accuser: v("accuser"), received: v("received"), place: v("place"), station: v("station"), invName: v("invName"), invPos: v("invPos"), chiefPos: v("chiefPos"), docNo: v("docNo") }, camp });
      toast("บันทึกข้อมูลคดีแล้ว"); page($("#main"));
    };
  }
  function view(box) {
    const b = $("#suV"); if (!b) return;
    ST.tab === "case" ? caseView(b) : listView(ST.tab, b);
    const bar = $("#suBar"); if (bar) bar.innerHTML = barHTML();
    $$("[data-st]").forEach((x) => { const k = x.dataset.st; const n = k === "case" ? "" : (DB[k] || []).length; const bb = x.querySelector("b"); if (bb) bb.textContent = n; });
  }
  const barHTML = () => { const n = CORE.count(); return n ? `<div class="edbar"><span>แก้ข้อมูลหลักในเครื่องนี้ <b>${n}</b> ชุด — มีผลในเครื่องนี้ทันที ทีมจะเห็นเมื่อผู้ดูแลออกไฟล์ข้อมูลใหม่</span><span style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn pri" id="suOut">ไปออกไฟล์ข้อมูลใหม่</button><button type="button" class="btn" id="suSend">คัดลอกส่งผู้ดูแล</button><button type="button" class="btn red" id="suClr">ล้างการแก้ไข</button></span></div>` : ""; };
  function page(el, opt) {
    if (opt && opt.tab) { ST.tab = opt.tab; save(); }
    const T = [["case", "ข้อมูลคดี"], ...Object.entries(DEF).map(([k, d]) => [k, d.label])];
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1>ตั้งค่าคดี</h1><p>กรอกและแก้ข้อมูลหลักของคดีในเว็บ — บุคคล บัญชี ข้อหา เหตุการณ์ คำให้การ ทรัพย์สิน ตรวจค้น ประเด็นนำสืบ · ทุกเมนูคำนวณจากข้อมูลชุดนี้</p></div>
      <div id="suBar">${barHTML()}</div>
      <section class="card" style="display:grid;gap:14px"><div class="su-tabs" role="tablist">${T.map(([k, l]) => `<button type="button" role="tab" data-st="${k}" aria-selected="${ST.tab === k}">${l}${k === "case" ? "" : `<b>${(DB[k] || []).length}</b>`}</button>`).join("")}</div><div id="suV"></div></section></div>`;
    $(".su-tabs", el).onclick = (e) => { const b = e.target.closest("[data-st]"); if (!b) return; ST.tab = b.dataset.st; save(); $$(".su-tabs button", el).forEach((x) => x.setAttribute("aria-selected", String(x === b))); view(el); };
    $("#suBar", el).onclick = async (e) => {
      if (e.target.id === "suOut") go("intk");
      if (e.target.id === "suSend") copyText(JSON.stringify({ kind: "core", changes: CORE.C, from: "", at: todayStr() }), "คัดลอกแล้ว — ส่งให้ผู้ดูแลทางช่องทางที่ปลอดภัย ผู้ดูแลวางที่ รับ-ส่งไฟล์ → รวมการแก้ไขจากทีม");
      if (e.target.id === "suClr" && confirm("ล้างข้อมูลหลักที่แก้ในเครื่องนี้ทั้งหมด แล้วกลับไปใช้ข้อมูลจากไฟล์?")) { await CORE.clear(); location.reload(); }
    };
    view(el);
  }
  reg("setup", { render: (el, opt) => page(el, opt) });
})();
