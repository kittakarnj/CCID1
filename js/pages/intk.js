/* เมนู รับ-ส่งไฟล์ (intk)
   1) นำเข้า statement จาก Excel (.xlsx/.xls ผ่าน SheetJS ที่โหลดเมื่อจำเป็น) หรือ CSV
      หาแถวหัวตาราง + เดาคอลัมน์จากชื่อ (ปรับเองได้) · วันที่ พ.ศ./ค.ศ./เลข Excel · ถอน/ฝากแยกหรือคอลัมน์เดียว
      ตรวจ : แถวที่อ่านไม่ได้ · ยอดคงเหลือต่อเนื่อง · รายการซ้ำกับที่มีในระบบ
      statement ที่รอรวม เก็บในเครื่องแบบเข้ารหัสด้วยกุญแจของคดี (cib_pend) — ไม่มีข้อมูลบัญชีแบบอ่านออกได้ในเครื่อง
   2) รวมการแก้ไขที่ทีมส่งมา (ข้อความจากปุ่ม "คัดลอกส่งผู้ดูแล") + การแก้ไขในเครื่องนี้
   3) ออก data.enc ใหม่ : ยืนยันรหัสผ่านปัจจุบัน (ตั้งรหัสใหม่ได้) → เข้ารหัส CIB1 → ดาวน์โหลด
      "ใช้ในเครื่องนี้ก่อน" = รวมเข้าข้อมูลที่เปิดอยู่ชั่วคราวเพื่อตรวจในทุกเมนูก่อนออกไฟล์ */
"use strict";
(() => {
  const CSS = `
.ik-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;border-radius:var(--r);overflow:hidden;background:var(--navy);color:#fff}
.ik-steps div{padding:16px 18px;border-right:1px solid #0A3A6B}
.ik-steps b{display:flex;align-items:center;gap:8px;color:#FFD403}
.ik-steps b i{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#FFD403;color:#00264D;font-style:normal;font-weight:800}
.ik-steps small{display:block;margin-top:4px;color:#B9C7D8}
@media (max-width:760px){.ik-steps{grid-template-columns:minmax(0,1fr)}.ik-steps div{border-right:0;border-bottom:1px solid #0A3A6B}}
.ik-f{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:10px}
.ik-f label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.ik-f label.w2{grid-column:span 2}
.ik-f input,.ik-f select,.ik-ta{min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink);font-family:inherit}
@media (max-width:760px){.ik-f{grid-template-columns:repeat(2,minmax(0,1fr))}}
.ik-drop{display:grid;place-items:center;gap:4px;padding:22px;margin-top:12px;border:2px dashed var(--line);border-radius:12px;text-align:center;color:var(--mut);cursor:pointer}
.ik-drop.on{border-color:var(--acc);background:var(--soft)}
.ik-drop input{display:none}
.ik-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px;margin-top:10px}
.ik-map label{display:grid;gap:3px;font-size:.82rem;color:var(--mut)}
.ik-map select{min-height:40px;padding:4px 8px;border-radius:8px;border:1px solid var(--line);background:var(--card);font-size:15px;color:var(--ink)}
.ik-chk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:8px;margin:12px 0}
.ik-chk div{padding:10px 12px;border-radius:10px;background:var(--soft)}
.ik-chk small{display:block;color:var(--mut);font-size:.8rem}
.ik-chk b{font-size:1.15rem}
.ik-ta{width:100%;min-height:110px;font-family:ui-monospace,monospace;font-size:14px}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

  /* ---------- เก็บแบบเข้ารหัสด้วยกุญแจของคดี ---------- */
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const gz = async (s) => new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer());
  async function seal(obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, KEY, await gz(JSON.stringify(obj)))); return b64(iv) + "." + b64(ct); }
  async function unseal(s) { const [a, b] = s.split("."); return gunzipJSON(await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(a) }, KEY, unb64(b))); }
  let PEND = null;
  async function pend() { if (PEND) return PEND; const s = LS.get("cib_pend", ""); try { PEND = s ? await unseal(s) : { stm: [], team: [] }; } catch (e) { PEND = { stm: [], team: [] }; } PEND.files = PEND.files || []; return PEND; }
  async function savePend() { try { LS.set("cib_pend", await seal(PEND)); } catch (e) { toast("บันทึกในเครื่องไม่ได้ (พื้นที่เต็ม) — ข้อมูลยังอยู่จนกว่าจะปิดหน้า"); } }

  /* ---------- อ่านไฟล์ ---------- */
  function parseCSV(text) {
    const rows = [], sep = (text.split("\n").slice(0, 10).join("").match(/\t/g) || []).length > (text.split("\n").slice(0, 10).join("").match(/,/g) || []).length ? "\t" : ",";
    let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) { const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; } else cell += c; }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function loadXLSX() { return window.XLSX ? Promise.resolve() : new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; s.onload = res; s.onerror = () => rej(new Error("โหลดตัวอ่าน Excel ไม่ได้ — เปิดไฟล์ใน Excel แล้วบันทึกเป็น CSV แทน")); document.head.appendChild(s); }); }
  async function readFile(f) {
    if (/\.(xlsx|xls|xlsm)$/i.test(f.name)) { await loadXLSX(); const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: "array", cellDates: false }); const ws = wb.Sheets[wb.SheetNames[0]]; return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" }); }
    let t = await f.text(); if (t.charCodeAt(0) === 0xfeff) t = t.slice(1); return parseCSV(t);
  }
  /* ---------- เดาหัวตาราง / คอลัมน์ ---------- */
  const FIELDS = [["date", "วันที่", /วันที่|^date|วัน\/เดือน|transaction date|posting/i], ["time", "เวลา", /เวลา|^time/i], ["out", "ถอน / เดบิต", /ถอน|withdraw|debit|เดบิต|จ่ายออก|เงินออก/i], ["in", "ฝาก / เครดิต", /ฝาก|deposit|credit|เครดิต|เงินเข้า/i],
    ["amt", "จำนวนเงิน (มีเครื่องหมาย)", /จำนวนเงิน|^amount/i], ["bal", "ยอดคงเหลือ", /คงเหลือ|balance|ยอดคง/i], ["ch", "รายการ / ช่องทาง", /^รายการ$|description|transaction|ประเภท|^code$/i], ["cpBank", "ธนาคารคู่โอน", /ธนาคาร.*(คู่|ผู้|ปลาย)|bank/i],
    ["cpNo", "บัญชีคู่โอน", /บัญชี.*(คู่|ผู้รับ|ผู้โอน|ปลายทาง|ต้นทาง)|account no|to acc|from acc|เลขที่บัญชี/i], ["cpName", "ชื่อคู่โอน", /ชื่อ|name/i], ["desc", "รายละเอียด", /รายละเอียด|detail|memo|หมายเหตุ|remark/i], ["loc", "สาขา / ATM", /สาขา|สถานที่|branch|terminal|atm|ช่องทาง/i]];
  function guess(rows) {
    let hr = 0, best = 0;
    rows.slice(0, 25).forEach((r, i) => { const n = FIELDS.filter(([, , re]) => r.some((c) => re.test(String(c).trim()))).length; if (n > best) { best = n; hr = i; } });
    const H = rows[hr].map((c) => String(c).trim()), map = {}, used = new Set();
    FIELDS.forEach(([k, , re]) => { const i = H.findIndex((h, j) => !used.has(j) && re.test(h)); if (i >= 0) { map[k] = i; used.add(i); } });
    return { hr, H, map };
  }
  const num = (v) => { if (typeof v === "number") return v; const s = String(v || "").replace(/[,\s฿]/g, "").replace(/^\((.*)\)$/, "-$1"); if (!s || s === "-") return NaN; return parseFloat(s); };
  function date(v, t) {
    let y, m, d, H = 0, M = 0;
    if (typeof v === "number" && v > 20000 && v < 80000) { const x = new Date(Math.round((v - 25569) * 864e5)); y = x.getUTCFullYear(); m = x.getUTCMonth() + 1; d = x.getUTCDate(); H = x.getUTCHours(); M = x.getUTCMinutes(); }
    else { const s = String(v || "").trim(); let r;
      if ((r = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(s))) { [y, m, d, H, M] = [+r[1], +r[2], +r[3], +(r[4] || 0), +(r[5] || 0)]; }
      else if ((r = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})(?:\s+(\d{1,2})[:.](\d{2}))?/.exec(s))) { [d, m, y, H, M] = [+r[1], +r[2], +r[3], +(r[4] || 0), +(r[5] || 0)]; if (y < 100) y += y > 50 ? 2500 : 2000; }
      else { const TM = TH_M.map((x) => x.replace(/\./g, "")); if ((r = /^(\d{1,2})\s*([ก-๙.]+)\s*(\d{2,4})/.exec(s))) { const k = TM.findIndex((x) => r[2].replace(/\./g, "").startsWith(x)); if (k >= 0) { d = +r[1]; m = k + 1; y = +r[3]; if (y < 100) y += 2500; } } } }
    if (!y) return "";
    if (y > 2400) y -= 543;
    if (t != null && t !== "") { if (typeof t === "number" && t < 1) { const mins = Math.round(t * 1440); H = Math.floor(mins / 60); M = mins % 60; } else { const r = /(\d{1,2})[:.](\d{2})/.exec(String(t)); if (r) { H = +r[1]; M = +r[2]; } } }
    if (m < 1 || m > 12 || d < 1 || d > 31) return "";
    return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")} ${String(H).padStart(2, "0")}:${String(M).padStart(2, "0")}`;
  }
  const BANKN = Object.entries(BANKS).map(([k, v]) => [k, v[0]]);
  const bankOf = (s) => { s = String(s || "").trim(); if (!s) return ""; const u = s.toUpperCase(); if (BANKS[u]) return u; const f = BANKN.find(([k, n]) => s.includes(n) || u.includes(k)); return f ? f[0] : u.slice(0, 8); };
  function convert(rows, g, accNo) {
    const out = [], bad = [], c = (r, k) => (g.map[k] != null ? r[g.map[k]] : "");
    rows.slice(g.hr + 1).forEach((r, i) => {
      if (!r.some((x) => String(x).trim())) return;
      const dt = date(c(r, "date"), c(r, "time")); let amt = NaN;
      if (g.map.amt != null) amt = num(c(r, "amt"));
      if (isNaN(amt) || amt === 0) { const o = num(c(r, "out")), n = num(c(r, "in")); amt = (!isNaN(n) && n ? n : 0) - (!isNaN(o) && o ? Math.abs(o) : 0); }
      if (!dt || !amt) { if (String(c(r, "date")).trim()) bad.push(g.hr + 2 + i); return; }
      const bal = num(c(r, "bal")), raw = String(c(r, "ch") || "").trim(), loc = String(c(r, "loc") || "").trim(), desc = String(c(r, "desc") || "").trim();
      const cash = /ถอนเงินสด|ATM|cash|withdraw/i.test(raw + " " + desc + " " + loc) && !c(r, "cpNo");
      const ch = cash && amt < 0 ? "ถอนเงินสด" : raw && !/^(TRF|TR|ATM|DR|CR)$/i.test(raw) ? raw : amt > 0 ? "รับโอน" : "โอนออก";
      const t = { dt, amt: Math.round(amt * 100) / 100, ch };
      if (!isNaN(bal)) t.bal = Math.round(bal * 100) / 100;
      const cpNo = String(c(r, "cpNo") || "").trim(), cpName = String(c(r, "cpName") || "").trim(), cpBank = bankOf(c(r, "cpBank"));
      if (cpNo && cpNo.replace(/\D/g, "") !== String(accNo).replace(/\D/g, "")) t.cpNo = cpNo; if (cpName) t.cpName = cpName; if (cpBank) t.cpBank = cpBank; if (desc) t.desc = desc; if (loc && (cash || !/^(MOBILE|INTERNET|ONLINE)$/i.test(loc))) t.loc = loc;
      out.push(t);
    });
    out.sort((a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
    return { tx: out, bad };
  }
  function check(acc, L) {
    const gaps = []; for (let i = 1; i < L.length; i++) if (L[i].bal != null && L[i - 1].bal != null && Math.abs(L[i].bal - (L[i - 1].bal + L[i].amt)) > 0.01) gaps.push(i);
    const ex = acc ? new Set(DB.tx.filter((t) => t.acc === acc).map((t) => t.dt + "|" + t.amt)) : new Set(), dup = L.filter((t) => ex.has(t.dt + "|" + t.amt)).length;
    return { n: L.length, in: L.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0), out: -L.filter((t) => t.amt < 0).reduce((s, t) => s + t.amt, 0), lo: L.length ? L[0].dt : "", hi: L.length ? L[L.length - 1].dt : "", gaps, dup, hasBal: L.some((t) => t.bal != null) };
  }

  /* ---------- หน้า ---------- */
  let CUR = null; // ไฟล์ที่กำลังนำเข้า { name, rows, g }
  async function page(el) {
    const P = await pend(), ne = ["plan", "recs", "def", "meet", "meetord", "stmreq"].reduce((s, k) => s + EDITS.count(k), 0) + Object.keys(LS.get("cib_iss_local", {}) || {}).length;
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">รับ-ส่งไฟล์</h1><p class="muted" style="margin:.35em 0 0">นำเข้า statement · รวมการแก้ไขจากทีม · ออกไฟล์ข้อมูลใหม่ — ทำในเบราว์เซอร์นี้ทั้งหมด ไม่มีข้อมูลถูกส่งออกไปที่ใด</p></div>
      <div class="ik-steps"><div><b><i>1</i>นำเข้า statement / ไฟล์</b><small>รอรวม ${fmt0(P.stm.length)} statement · ${fmt0(P.stm.reduce((s, x) => s + x.tx.length, 0))} รายการ · ภาพ/เอกสาร ${fmt0(P.files.length)}</small></div><div><b><i>2</i>รวมการแก้ไข</b><small>จากทีม ${fmt0(P.team.length)} ชุด · ในเครื่องนี้ ${fmt0(ne)} รายการ</small></div><div><b><i>3</i>ออก ${OUT_NAME} ใหม่</b><small>ยืนยันรหัสผ่าน แล้วอัปโหลดแทนไฟล์เดิม</small></div></div>
      <section class="card"><h2>1. นำเข้า statement จาก Excel / CSV</h2>
        <div class="ik-f"><label class="w2">บัญชี<select id="ikAcc"><option value="">— บัญชีใหม่ (กรอกด้านล่าง) —</option>${DB.accounts.map((a) => `<option value="${a.id}">${esc(a.bank)} ${esc(a.no)} · ${esc(short(accName(a), 24))}${a.stm ? "" : " (ยังไม่มี statement)"}</option>`).join("")}</select></label>
          <label>ธนาคาร<select id="ikBank">${Object.keys(BANKS).map((k) => `<option value="${k}">${esc(bankName(k))}</option>`).join("")}</select></label><label>เลขที่บัญชี<input id="ikNo" placeholder="000-0-00000-0"></label>
          <label class="w2">ชื่อบัญชี<input id="ikName"></label><label>เจ้าของ<select id="ikOwn"><option value="">ไม่ทราบ</option>${DB.persons.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></label><label>กลุ่ม<input id="ikGrp" list="ikGl" value="นำเข้าใหม่"><datalist id="ikGl">${[...new Set(DB.accounts.map((a) => a.group).filter(Boolean))].map((g) => `<option value="${esc(g)}">`).join("")}</datalist></label></div>
        <label class="ik-drop" id="ikDrop"><input type="file" id="ikFile" accept=".csv,.txt,.xlsx,.xls,.xlsm"><b>แตะเพื่อเลือก หรือลากไฟล์ statement (.xlsx .xls .csv) มาวาง</b><span id="ikFn">ไฟล์ PDF ให้แปลงเป็น Excel ก่อน</span></label>
        <div id="ikPrev"></div></section>
      <section class="card"><h2>statement ที่รอรวม<small>เก็บในเครื่องนี้แบบเข้ารหัส</small></h2><div id="ikPend"></div></section>
      <section class="card"><h2>2. รวมการแก้ไขจากทีม</h2><p class="hint" style="margin:0 0 8px">วางข้อความที่ได้จากปุ่ม “คัดลอกส่งผู้ดูแล” ของสมาชิกแต่ละคน (วางทีละชุด)</p>
        <textarea class="ik-ta" id="ikTeam" placeholder='{ "kind": "plan", "changes": { ... } }'></textarea><p style="margin:8px 0 0"><button type="button" class="btn" id="ikTeamAdd">เพิ่มชุดการแก้ไข</button></p><div id="ikTeamL"></div>
        <label class="lrem" style="color:var(--ink);margin-top:8px"><input type="checkbox" id="ikMine" checked> รวมการแก้ไขในเครื่องนี้ (${fmt0(ne)} รายการ) ด้วย</label></section>
      <section class="card"><h2>เพิ่มภาพ / เอกสาร<small>เข้ารหัสในเบราว์เซอร์ก่อนดาวน์โหลด</small></h2>
        <div class="ik-f"><label class="w2">หมวด<input id="ikFc" list="ikFcl" value="หลักฐาน"><datalist id="ikFcl">${[...new Set([...(DB.files || []).map((f) => f.cat), "หลักฐาน", "ของกลาง", "บุคคล", "หนังสือราชการ", "บันทึก"].filter(Boolean))].map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label>
          <label class="w2">เกี่ยวข้องกับบุคคล<select id="ikFp"><option value="">—</option>${DB.persons.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join("")}</select></label></div>
        <label class="ik-drop" id="ikFdrop"><input type="file" id="ikFf" multiple accept="image/*,.pdf,.txt,.doc,.docx,.xls,.xlsx"><b>เลือกภาพ / เอกสาร (เลือกได้หลายไฟล์)</b><span>ระบบเข้ารหัสแล้วดาวน์โหลดไฟล์ .enc ให้ทีละไฟล์ → นำไปวางในโฟลเดอร์ ${CFG.filesDir} ของเว็บ</span></label>
        <div id="ikFl"></div></section>
      <section class="card"><h2>3. ออกไฟล์ข้อมูลใหม่</h2>
        <div class="ik-f"><label class="w2">รหัสผ่านปัจจุบัน (ยืนยันสิทธิ์)<input id="ikPw" type="password" autocomplete="current-password"></label><label class="w2">รหัสผ่านใหม่ (เว้นว่าง = ใช้รหัสเดิม)<input id="ikPw2" type="password" autocomplete="new-password"></label></div>
        <div class="pact" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))"><button type="button" class="btn" id="ikTry">ใช้ในเครื่องนี้ก่อน (ตรวจทุกเมนู)</button><button type="button" class="btn pri" id="ikOut">สร้าง ${OUT_NAME} ใหม่และดาวน์โหลด</button></div>
        <p class="hint" id="ikRes">หลังได้ไฟล์ : อัปโหลด ${OUT_NAME} แทนไฟล์เดิมในเว็บของหน่วย → แจ้งทีมรีเฟรช → ทีมกด “ล้าง” การแก้ไขในเครื่องที่ส่งมาแล้ว</p></section></div>`;
    pendList(el); teamList(el); bindImport(el); bindFiles(el);
    $("#ikTeamAdd", el).onclick = async () => { const t = $("#ikTeam", el).value.trim(); if (!t) return; let o; try { o = JSON.parse(t); } catch (e) { return toast("ข้อความไม่ใช่ JSON ที่ถูกต้อง"); } (Array.isArray(o) ? o : [o]).forEach((x) => P.team.push(x)); await savePend(); $("#ikTeam", el).value = ""; toast("เพิ่มชุดการแก้ไขแล้ว"); page(el); };
    $("#ikTry", el).onclick = async () => { const d = await merged(el); if (!d) return; DB = d; prep(); toast("ใช้ข้อมูลที่รวมแล้วในเครื่องนี้ (จนกว่าจะรีเฟรช) — ตรวจได้ทุกเมนู"); page(el); };
    $("#ikOut", el).onclick = () => exportEnc(el);
  }
  function bindImport(el) {
    const sel = $("#ikAcc", el), f = $("#ikFile", el), drop = $("#ikDrop", el);
    const fill = () => { const a = DB.A.get(sel.value); ["ikBank", "ikNo", "ikName", "ikOwn", "ikGrp"].forEach((id) => ($("#" + id, el).disabled = !!a)); if (a) { $("#ikBank", el).value = a.bank; $("#ikNo", el).value = a.no; $("#ikName", el).value = accName(a); $("#ikOwn", el).value = a.owner || ""; $("#ikGrp", el).value = a.group || ""; } if (CUR) preview(el); };
    sel.onchange = fill; fill();
    const go1 = async (file) => { $("#ikFn", el).textContent = `${file.name} · ${fmt0(file.size / 1024)} KB · กำลังอ่าน…`;
      try { const rows = await readFile(file); if (!rows.length) throw new Error("ไฟล์ว่าง"); const g = guess(rows); CUR = { name: file.name, rows, g };
        const head = rows.slice(0, g.hr).map((r) => r.join(" ")).join(" "), m = /(\d{3}[-\s]?\d[-\s]?\d{5}[-\s]?\d)/.exec(head) || /(\d{10,12})/.exec(head);
        if (m && !sel.value) { const dg = m[1].replace(/\D/g, ""), a = DB.AN.get(dg); if (a) { sel.value = a.id; fill(); } else if (!$("#ikNo", el).value) $("#ikNo", el).value = m[1]; }
        const nm = /ชื่อบัญชี\s*[:：]?\s*([^\d,]{3,60})/.exec(head); if (nm && !sel.value && !$("#ikName", el).value) $("#ikName", el).value = nm[1].trim();
        if (!sel.value) { const bk = bankOf(rows.slice(0, g.hr).map((r) => r.join(" ")).join(" ").replace(/ธนาคาร/g, "")); if (BANKS[bk]) $("#ikBank", el).value = bk; }
        $("#ikFn", el).textContent = `${file.name} · ${fmt0(rows.length)} แถว · หัวตารางแถวที่ ${g.hr + 1}`; preview(el); }
      catch (e) { $("#ikFn", el).textContent = "อ่านไฟล์ไม่ได้ : " + e.message; } };
    f.onchange = () => f.files[0] && go1(f.files[0]);
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("on"); }); drop.addEventListener("dragleave", () => drop.classList.remove("on"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("on"); if (e.dataTransfer.files[0]) go1(e.dataTransfer.files[0]); });
  }
  function preview(el) {
    const box = $("#ikPrev", el), g = CUR.g, accId = $("#ikAcc", el).value, no = accId ? DB.A.get(accId).no : $("#ikNo", el).value;
    const R = convert(CUR.rows, g, no), C = check(accId, R.tx);
    box.innerHTML = `<h3 style="margin:16px 0 4px;font-size:1rem;color:var(--nv)">คอลัมน์ที่ใช้ <small class="muted" style="font-weight:400">ระบบเดาจากหัวตาราง · ปรับได้</small></h3>
      <div class="ik-map">${FIELDS.map(([k, l]) => `<label>${l}<select data-map="${k}"><option value="">—</option>${g.H.map((h, i) => `<option value="${i}" ${g.map[k] === i ? "selected" : ""}>${esc(h || "คอลัมน์ " + (i + 1))}</option>`).join("")}</select></label>`).join("")}</div>
      <div class="ik-chk"><div><small>อ่านได้</small><b class="num">${fmt0(C.n)} รายการ</b>${R.bad.length ? `<small style="color:#B3261E">อ่านไม่ได้ ${R.bad.length} แถว (แถวที่ ${R.bad.slice(0, 5).join(", ")}${R.bad.length > 5 ? "…" : ""})</small>` : ""}</div><div><small>ช่วงวันที่</small><b>${C.n ? esc(dTh(C.lo)) + " – " + esc(dTh(C.hi)) : "-"}</b></div><div><small>เงินเข้า / ออก</small><b class="num"><span class="in">${fmtK(C.in)}</span> / <span class="out">${fmtK(C.out)}</span></b></div>
        <div><small>ยอดคงเหลือ</small><b>${!C.hasBal ? '<span class="okc n">ไม่มีคอลัมน์</span>' : C.gaps.length ? `<span class="okc n">ไม่ต่อเนื่อง ${C.gaps.length} จุด</span>` : '<span class="okc y">ต่อเนื่องครบ</span>'}</b></div><div><small>ซ้ำกับที่มีในระบบ</small><b>${C.dup ? `<span class="okc n">${C.dup} รายการ (จะข้าม)</span>` : '<span class="okc y">ไม่ซ้ำ</span>'}</b></div></div>
      ${C.n ? txTable(R.tx.slice(0, 12).map((t, i) => Object.assign({ id: "prev" + i, acc: accId || "_new" }, t)), false, C.n > 12 ? `ตัวอย่าง 12 จาก ${fmt0(C.n)} รายการ` : "") : ""}
      <p style="margin:12px 0 0"><button type="button" class="btn pri" id="ikAdd" ${C.n ? "" : "disabled"}>เพิ่ม ${fmt0(C.n - C.dup)} รายการเข้ารอรวม</button></p>`;
    box.onchange = (e) => { const s = e.target.closest("[data-map]"); if (s) { if (s.value === "") delete g.map[s.dataset.map]; else g.map[s.dataset.map] = +s.value; preview(el); } };
    $("#ikAdd", box).onclick = async () => {
      const ex = accId ? new Set(DB.tx.filter((t) => t.acc === accId).map((t) => t.dt + "|" + t.amt)) : new Set(), L = R.tx.filter((t) => !ex.has(t.dt + "|" + t.amt));
      const acc = accId ? { id: accId } : { bank: $("#ikBank", el).value, no: $("#ikNo", el).value.trim(), name: $("#ikName", el).value.trim(), owner: $("#ikOwn", el).value, group: $("#ikGrp", el).value.trim() || "นำเข้าใหม่" };
      if (!accId && !acc.no) return toast("กรุณากรอกเลขที่บัญชี");
      if (!accId) { const a = DB.AN.get(acc.no.replace(/\D/g, "")); if (a) { acc.id = a.id; delete acc.bank; } }
      const P = await pend(); P.stm.push({ file: CUR.name, at: todayStr(), acc, tx: L }); await savePend(); CUR = null; toast(`เพิ่ม ${fmt0(L.length)} รายการเข้ารอรวมแล้ว`); page(el);
    };
  }
  async function pendList(el) {
    const P = await pend(), box = $("#ikPend", el);
    box.innerHTML = P.stm.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>ไฟล์</th><th>บัญชี</th><th class="r">รายการ</th><th>ช่วงวันที่</th><th></th></tr></thead><tbody>${P.stm.map((s, i) => { const a = s.acc.id && DB.A.get(s.acc.id); return `<tr><td>${esc(s.file)}<br><small class="muted">เพิ่มเมื่อ ${esc(dTh(s.at))}</small></td><td>${a ? `${bankChip(a.bank)} ${esc(a.no)}<br><small>${esc(accName(a))}</small>` : `${bankChip(s.acc.bank)} ${esc(s.acc.no)} <span class="locb">บัญชีใหม่</span><br><small>${esc(s.acc.name || "")}</small>`}</td><td class="r num">${fmt0(s.tx.length)}</td><td>${s.tx.length ? esc(dTh(s.tx[0].dt)) + " – " + esc(dTh(s.tx[s.tx.length - 1].dt)) : "-"}</td><td><button type="button" class="btn red" data-pdel="${i}">ลบ</button></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ยังไม่มี statement ที่รอรวม</div>`;
    box.onclick = async (e) => { const b = e.target.closest("[data-pdel]"); if (b) { P.stm.splice(+b.dataset.pdel, 1); await savePend(); page(el); } };
  }
  async function teamList(el) {
    const P = await pend(), box = $("#ikTeamL", el);
    const lab = (o) => o.issues_update ? `ประเด็นนำสืบ ${Object.keys(o.issues_update).length} รายการ` : `${({ plan: "งาน", recs: "ข้อเสนอแนะ", def: "ข้อต่อสู้", meet: "การประชุม", meetord: "สถานะคำสั่งการ", stmreq: "ตะกร้าขอ statement", links: "ลิงก์", reg: "ทะเบียนหนังสือ", core: "ข้อมูลหลักคดี" })[o.kind] || o.kind} ${Object.keys(o.changes || {}).length} รายการ`;
    box.innerHTML = P.team.length ? `<ul class="evl" style="margin-top:10px">${P.team.map((o, i) => `<li><span style="flex:1">${esc(lab(o))} <small class="muted">จากเครื่อง ${esc(o.from || "-")} · ${esc(o.at ? dTh(o.at) : "")}</small></span><button type="button" class="btn red" data-tdel="${i}" style="min-height:34px">ลบ</button></li>`).join("")}</ul>` : "";
    box.onclick = async (e) => { const b = e.target.closest("[data-tdel]"); if (b) { P.team.splice(+b.dataset.tdel, 1); await savePend(); page(el); } };
  }

  /* ---------- เพิ่มภาพ / เอกสาร : เข้ารหัสด้วยกุญแจไฟล์ (สร้างใหม่ถ้าคดียังไม่มี) ---------- */
  async function upKey(P) { if (DB.fkey) return fileKey(); if (!P.fkey) { P.fkey = b64(crypto.getRandomValues(new Uint8Array(32))); await savePend(); } return crypto.subtle.importKey("raw", unb64(P.fkey), "AES-GCM", false, ["encrypt", "decrypt"]); }
  async function thumbOf(file) { if (!/^image\//.test(file.type)) return ""; try { const bm = await createImageBitmap(file), k = Math.min(1, 360 / Math.max(bm.width, bm.height)), c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height); return c.toDataURL("image/jpeg", 0.7); } catch (e) { return ""; } }
  function bindFiles(el) {
    const inp = $("#ikFf", el), drop = $("#ikFdrop", el);
    const run = async (list) => {
      const P = await pend(), k = await upKey(P); let n = Math.max(0, ...[...(DB.files || []), ...P.files].map((f) => +String(f.id).replace(/\D/g, "") || 0));
      for (const file of list) {
        const id = "f" + ++n, data = new Uint8Array(await file.arrayBuffer()), iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, data));
        const out = new Uint8Array(32 + ct.length); out.set(new TextEncoder().encode("CIB1")); out.set(iv, 20); out.set(ct, 32);
        const u = URL.createObjectURL(new Blob([out])), a = document.createElement("a"); a.href = u; a.download = id + ".enc"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        const mime = file.type || "application/octet-stream";
        P.files.push({ id, kind: /^image\//.test(mime) ? "img" : "doc", cat: $("#ikFc", el).value.trim() || "อื่น ๆ", title: file.name.replace(/\.[^.]+$/, ""), date: todayStr(), mime, size: file.size, path: CFG.filesDir + id + ".enc", thumb: await thumbOf(file), person: $("#ikFp", el).value || undefined });
        FILE_CACHE.set(id, new Blob([data], { type: mime }));   /* เปิดดูได้ในเครื่องนี้ทันที ก่อนอัปโหลดไฟล์ขึ้นเว็บ */
      }
      await savePend(); toast(`เข้ารหัส ${list.length} ไฟล์แล้ว — นำไฟล์ .enc ไปวางในโฟลเดอร์ ${CFG.filesDir}`); page(el);
    };
    inp.onchange = () => inp.files.length && run([...inp.files]);
    drop.addEventListener("dragover", (e) => { e.preventDefault(); drop.classList.add("on"); }); drop.addEventListener("dragleave", () => drop.classList.remove("on"));
    drop.addEventListener("drop", (e) => { e.preventDefault(); drop.classList.remove("on"); if (e.dataTransfer.files.length) run([...e.dataTransfer.files]); });
    pend().then((P) => { $("#ikFl", el).innerHTML = P.files.length ? `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>ไฟล์</th><th>หมวด</th><th>ไฟล์ที่ต้องอัปโหลด</th><th></th></tr></thead><tbody>${P.files.map((f, i) => `<tr><td>${f.thumb ? `<img src="${f.thumb}" alt="" style="width:48px;height:36px;object-fit:cover;border-radius:4px;vertical-align:middle"> ` : ""}<b>${esc(f.title)}</b></td><td>${esc(f.cat)}</td><td><code>${esc(f.path)}</code></td><td><button type="button" class="btn red" data-fdel="${i}">ลบ</button></td></tr>`).join("")}</tbody></table></div>` : "";
      $("#ikFl", el).onclick = async (e) => { const b = e.target.closest("[data-fdel]"); if (b) { P.files.splice(+b.dataset.fdel, 1); await savePend(); page(el); } }; });
  }

  /* ---------- รวม ---------- */
  const DERIVED = new Set(["P", "A", "AN", "T", "NK", "lo", "hi"]);
  const clean = (d) => JSON.parse(JSON.stringify(d, function (k, v) { return (k && k[0] === "_") || (this === d && DERIVED.has(k)) ? undefined : v; }));
  function applySet(d, kind, ch) {
    const arr = { plan: "plan", recs: "recs", def: "defences", meet: "meet", links: "links", reg: "reg" }[kind];
    const strip = (x) => { const o = Object.assign({}, x); delete o._new; delete o._at; delete o._del; delete o._loc; return o; };
    if (arr) { d[arr] = d[arr] || []; Object.entries(ch).forEach(([id, x]) => { const i = d[arr].findIndex((y) => y.id === id); if (x._del) { if (i >= 0) d[arr].splice(i, 1); } else if (i >= 0) Object.assign(d[arr][i], strip(x)); else d[arr].push(Object.assign(strip(x), { id })); }); }
    else if (kind === "core") applyCore(d, ch);
    else if (kind === "meetord") Object.entries(ch).forEach(([id, x]) => (d.meet || []).forEach((m) => (m.orders || []).forEach((o) => { if (o.id === id && x.status) o.status = x.status; })));
    else if (kind === "stmreq") { d.stmreq = d.stmreq || {}; Object.entries(ch).forEach(([k, x]) => (d.stmreq[k] = { st: x.st })); }
    else if (kind === "iss") Object.entries(ch).forEach(([id, x]) => { const i = (d.issues || []).find((y) => y.id === id); if (i) { if (x.status) i.status = x.status; if (x.note != null) i.note = x.note; } });
  }
  async function merged(el) {
    const P = await pend(), d = clean(DB);
    let addN = 0, accN = 0;
    P.stm.forEach((s) => {
      let id = s.acc.id;
      if (!id) { const same = d.accounts.find((a) => String(a.no).replace(/\D/g, "") === String(s.acc.no).replace(/\D/g, "")); if (same) id = same.id; }   /* กันบัญชีซ้ำเมื่อกด "ใช้ในเครื่องนี้ก่อน" แล้วออกไฟล์ */
      if (!id) { const n = Math.max(0, ...d.accounts.map((a) => +String(a.id).replace(/\D/g, "") || 0)) + 1; id = "a" + n; d.accounts.push({ id, bank: s.acc.bank, no: s.acc.no, name: s.acc.name, owner: s.acc.owner || undefined, group: s.acc.group, stm: true, imported: s.at }); accN++; }
      else { const a = d.accounts.find((x) => x.id === id); a.stm = true; a.imported = s.at; }
      const ex = new Set(d.tx.filter((t) => t.acc === id).map((t) => t.dt + "|" + t.amt)); let n = Math.max(0, ...d.tx.map((t) => +String(t.id).replace(/\D/g, "") || 0));
      s.tx.forEach((t) => { if (ex.has(t.dt + "|" + t.amt)) return; d.tx.push(Object.assign({ id: "t" + ++n, acc: id }, t)); addN++; });
    });
    if (P.files.length) { if (!d.fkey && P.fkey) d.fkey = P.fkey; d.files = d.files || []; P.files.forEach((f) => { if (!d.files.some((x) => x.id === f.id)) d.files.push(JSON.parse(JSON.stringify(f))); }); }
    P.team.forEach((o) => { if (o.issues_update) applySet(d, "iss", o.issues_update); else if (o.kind && o.changes) applySet(d, o.kind, o.changes); });
    if (!el || $("#ikMine", el).checked) { ["plan", "recs", "def", "meet", "meetord", "stmreq", "links", "reg"].forEach((k) => applySet(d, k, EDITS.get(k))); applySet(d, "iss", LS.get("cib_iss_local", {}) || {}); }
    d.tx.sort((a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
    d.made = (() => { const x = new Date(); return `${todayStr()} ${String(x.getHours()).padStart(2, "0")}:${String(x.getMinutes()).padStart(2, "0")}`; })();
    if (el) $("#ikRes", el).innerHTML = `รวมแล้ว : เพิ่มรายการเดินบัญชี ${fmt0(addN)} รายการ · บัญชีใหม่ ${fmt0(accN)} บัญชี · ภาพ/เอกสาร ${fmt0(P.files.length)} ไฟล์ · ชุดแก้ไขจากทีม ${fmt0(P.team.length)} ชุด`;
    return d;
  }
  async function exportEnc(el) {
    const pw = $("#ikPw", el).value, pw2 = $("#ikPw2", el).value, res = $("#ikRes", el);
    if (!pw) return toast("กรุณาใส่รหัสผ่านปัจจุบัน");
    if (pw2 && pw2.length < 10) return toast("รหัสผ่านใหม่ควรยาวอย่างน้อย 10 ตัวอักษร");
    res.textContent = "กำลังตรวจรหัสผ่าน…";
    try { const f = await fetchEnc(CFG.dataFile); await decryptJSON(await deriveKey(pw, f.salt), f); } catch (e) { res.innerHTML = `<b style="color:#B3261E">รหัสผ่านปัจจุบันไม่ถูกต้อง</b>`; return; }
    const d = await merged(el); res.textContent = "กำลังเข้ารหัส…";
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await deriveKey(pw2 || pw, salt);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, await gz(JSON.stringify(d))));
    const out = new Uint8Array(32 + ct.length); out.set(new TextEncoder().encode("CIB1")); out.set(salt, 4); out.set(iv, 20); out.set(ct, 32);
    const u = URL.createObjectURL(new Blob([out], { type: "application/octet-stream" })), a = document.createElement("a"); a.href = u; a.download = OUT_NAME; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
    res.innerHTML = `${res.innerHTML}<br><b class="in">สร้าง ${OUT_NAME} แล้ว (${fmt0(out.length / 1024)} KB)</b>${pw2 ? " — ใช้รหัสผ่านใหม่ แจ้งทีมทางช่องทางที่ปลอดภัย" : ""} · ถ้าไฟล์ไม่ถูกดาวน์โหลด ให้เปิดจากเว็บของหน่วย<br><button type="button" class="btn" id="ikDone">ล้าง statement ที่รอรวมและการแก้ไขที่รวมแล้ว</button>`;
    $("#ikDone", el).onclick = async () => { PEND = { stm: [], team: [], files: [] }; await savePend(); await CORE.clear(); if ($("#ikMine", el).checked) { ["plan", "recs", "def", "meet", "meetord", "stmreq", "links", "reg"].forEach((k2) => EDITS.clear(k2)); LS.del("cib_iss_local"); } toast("ล้างแล้ว"); page(el); };
  }

  reg("intk", { render: (el) => { page(el); } });
})();
