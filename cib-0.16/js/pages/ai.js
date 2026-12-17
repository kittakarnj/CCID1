/* เมนู ผู้ช่วย AI (ai)
   1) ถามข้อมูล (ทำงานในเครื่องล้วน ไม่ส่งข้อมูลออก) : อ่านคำถามภาษาไทย หาเลขบัญชี ชื่อบุคคล จำนวนเงิน เดือน ทิศทาง แล้วตอบจากข้อมูลคดี
   2) ถาม AI (Claude) : เรียก Claude Messages API จากเบราว์เซอร์ด้วย API key ของผู้ใช้ ; เครื่องมือ (tools) ทำงานในเบราว์เซอร์ ตัวเลขทุกตัวคำนวณด้วยโค้ด
      - สิ่งที่ส่งออก = คำถาม + ผลลัพธ์ของเครื่องมือที่โมเดลเรียก (ไม่ส่งฐานข้อมูลทั้งก้อน) ; ค่าเริ่มต้น "ปิดชื่อและเลขบัญชี" แทนด้วยรหัสก่อนส่ง แล้วแปลงกลับเมื่อแสดงผล
      - ต้องติ๊กยอมรับทุกครั้งที่เข้าระบบ ; API key เก็บในหน่วยความจำ หรือเก็บในเครื่องแบบเข้ารหัสเมื่อเลือก "จำไว้"
   3) ห้องสอบปากคำ : ถาม-ตอบ พิมพ์หรือพูด (Web Speech API) + คำถามแนะนำจากข้อมูลเงิน + AI เสนอคำถามถัดไป / เรียบเรียงคำให้การ ; ส่งออก Word */
"use strict";
(() => {
  const CSS = `
.ai-ex{display:flex;flex-wrap:wrap;gap:6px}
.ai-ex button{border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:20px;padding:6px 12px;font:inherit;font-size:.88rem;cursor:pointer;min-height:36px}
.ai-ex button:hover{border-color:var(--nv)}
.ai-q{display:flex;gap:8px}
.ai-q input,.ai-q textarea{flex:1;min-height:48px;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.ai-q textarea{resize:vertical;min-height:52px;max-height:200px}
.ai-int{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:.85rem;color:var(--mut)}
.ai-int .chip{background:light-dark(#E8F0FB,#16263D);color:var(--nv)}
.ai-ans{display:grid;gap:12px}
.ai-ans h3{margin:0;color:var(--nv);font-size:1.1rem}
.ai-chat{display:grid;gap:12px}
.ai-m{max-width:92%;padding:12px 16px;border-radius:14px;line-height:1.6;overflow-wrap:anywhere}
.ai-m.u{justify-self:end;background:#00264D;color:#fff;border-bottom-right-radius:4px;white-space:pre-wrap}
.ai-m.a{justify-self:start;background:var(--card);border:1px solid var(--line);border-bottom-left-radius:4px}
.ai-m.a p{margin:.3em 0}.ai-m.a ul,.ai-m.a ol{margin:.3em 0 .3em 1.3em;padding:0}
.ai-m.a table{border-collapse:collapse;font-size:.9rem;margin:6px 0}.ai-m.a th,.ai-m.a td{border:1px solid var(--line);padding:3px 8px}
.ai-m.e{background:light-dark(#FFF4F4,#3A1616);border:1px solid light-dark(#F5C2C2,#6E2A2A);color:light-dark(#8E2A23,#FFB4AB)}
.ai-m details{margin-top:8px;font-size:.82rem;color:var(--mut)}
.ai-m details pre{white-space:pre-wrap;max-height:240px;overflow:auto;background:var(--soft);padding:8px;border-radius:8px;font-size:.78rem}
.ai-warn{padding:12px 16px;border-radius:12px;background:light-dark(#FFF8E1,#2E2610);border:1px solid light-dark(#FFE082,#5C4A12);line-height:1.6}
.ai-set{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;align-items:end}
.ai-set label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.ai-set input[type=password],.ai-set select,.iv-meta input,.iv-meta select{min-height:42px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.ai-set .ck{display:flex;gap:8px;align-items:center;color:var(--ink);font-size:.95rem;min-height:42px}
.ai-dots::after{content:"";animation:aid 1.2s steps(4) infinite}
@keyframes aid{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.iv{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:start}
@media (max-width:900px){.iv{grid-template-columns:minmax(0,1fr)}}
.iv-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:8px}
.iv-meta label{display:grid;gap:3px;font-size:.82rem;color:var(--mut)}
.iv-meta .w{grid-column:1/-1}
.iv-log{display:grid;gap:8px;max-height:56vh;overflow:auto;padding:4px}
.iv-e{display:grid;grid-template-columns:52px minmax(0,1fr) auto;gap:8px;align-items:start;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card)}
.iv-e.q{border-left:5px solid #00264D}.iv-e.a{border-left:5px solid #C77700}
.iv-e b{font-size:.9rem;color:var(--nv)}.iv-e.a b{color:#C77700}
.iv-e .tx{outline:none;line-height:1.55;min-height:1.5em;white-space:pre-wrap}
.iv-e .tx:focus{background:var(--soft);border-radius:6px}
.iv-e small{color:var(--mut);font-size:.75rem;display:block}
.iv-e button{border:0;background:none;color:var(--mut);cursor:pointer;min-width:32px;min-height:32px;border-radius:8px}
.iv-e button:hover{background:var(--soft);color:#C62828}
.iv-who{display:flex;gap:4px}
.iv-comp{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:8px;align-items:stretch}
.iv-comp textarea{min-height:52px;padding:10px 14px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px;resize:vertical}
@media (max-width:640px){.iv-comp{grid-template-columns:1fr auto auto}.iv-comp textarea{grid-column:1/-1;grid-row:1;min-height:90px}}
.iv-who button{min-height:44px}
.iv-mic{position:relative}
.iv-mic.on{background:#C62828!important;color:#fff!important;border-color:#C62828!important}
.iv-mic.on::after{content:"";position:absolute;inset:-4px;border-radius:inherit;border:2px solid #C62828;animation:ivp 1.2s infinite}
@keyframes ivp{from{opacity:1;transform:scale(1)}to{opacity:0;transform:scale(1.15)}}
.iv-int{min-height:1.4em;color:var(--mut);font-style:italic;font-size:.9rem}
.iv-sq{display:grid;gap:6px;max-height:60vh;overflow:auto}
.iv-sq button{display:block;width:100%;text-align:left;padding:8px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:.9rem;line-height:1.45;cursor:pointer}
.iv-sq button:hover{border-color:var(--nv);background:var(--soft)}
.iv-sq button.used{opacity:.5}
.iv-tm{font-variant-numeric:tabular-nums;font-weight:700;color:var(--nv)}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const ST = Object.assign({ tab: "ask" }, LS.get("cib_ai", {}));
  const save = () => LS.set("cib_ai", ST);
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const digits = (s) => String(s || "").replace(/\D/g, "");
  const E_ = () => (window.ACTS_ENGINE ? ACTS_ENGINE() : null);
  const nowHM = () => new Date().toTimeString().slice(0, 5);
  const MODELS = [["claude-opus-5-5", "Claude Opus 5.5 (ละเอียดที่สุด)"], ["claude-sonnet-5-5", "Claude Sonnet 5.5 (เร็ว ประหยัดกว่า)"], ["claude-haiku-5-5", "Claude Haiku 5.5 (เร็วที่สุด)"]];
  const API = "https://api.anthropic.com/v1/messages";

  /* =====================================================
     1) ถามข้อมูล (ในเครื่อง)
     ===================================================== */
  const MON = [["มกราคม", "ม.ค."], ["กุมภาพันธ์", "ก.พ."], ["มีนาคม", "มี.ค."], ["เมษายน", "เม.ย."], ["พฤษภาคม", "พ.ค."], ["มิถุนายน", "มิ.ย."], ["กรกฎาคม", "ก.ค."], ["สิงหาคม", "ส.ค."], ["กันยายน", "ก.ย."], ["ตุลาคม", "ต.ค."], ["พฤศจิกายน", "พ.ย."], ["ธันวาคม", "ธ.ค."]];
  function parse(raw) {
    let q = " " + String(raw || "").trim() + " ";
    const R = { acc: [], ext: [], per: [], min: null, max: null, from: "", to: "", dir: "", cash: false, intent: "", chips: [] };
    /* เลขบัญชี */
    (q.match(/\d[\d-]{5,}\d/g) || []).forEach((m) => { const d = digits(m); if (d.length < 6) return; const a = DB.accounts.find((x) => digits(x.no) === d || digits(x.no).endsWith(d)); if (a) { if (!R.acc.includes(a.id)) R.acc.push(a.id); } else R.ext.push(d); q = q.replace(m, " "); });
    /* ชื่อบุคคล (ชื่อเต็ม ชื่ออื่น หรือชื่อต้น) */
    const nq = nameKey(q);
    /* ชื่อต้นใช้จับได้เฉพาะคำที่ไม่ซ้ำกับชื่อ/นามสกุลของคนอื่น (กันนามสกุลเดียวกันจับผิดคน) */
    const TF = new Map(); DB.persons.forEach((p) => new Set(nameKey(p.name).split(" ")).forEach((w) => TF.set(w, (TF.get(w) || 0) + 1)));
    const full = DB.persons.filter((p) => [p.name, ...(p.alias || [])].map(nameKey).some((k) => k.length >= 3 && nq.includes(k)));
    const byFirst = DB.persons.filter((p) => { const f = nameKey(p.name).split(" ")[0]; return f.length >= 3 && TF.get(f) === 1 && nq.includes(f); });
    [...full, ...byFirst].forEach((p) => { if (!R.per.includes(p.id)) R.per.push(p.id); });
    /* เดือน / ปี */
    const yr = (y) => { y = +y; if (!y) return 0; if (y < 100) y += 2500; if (y > 2400) y -= 543; return y; };
    const mRe = new RegExp(`(${MON.flat().map((s) => s.replace(/\./g, "\\.")).join("|")})\\s*(\\d{2,4})?`, "g");
    const ms = [...q.matchAll(mRe)];
    if (ms.length) {
      const y0 = +String(DB.hi || todayStr()).slice(0, 4);
      const toYM = (m) => { const i = MON.findIndex((x) => x.includes(m[1])); const y = yr(m[2]) || y0; return [y, i + 1]; };
      const [y1, m1] = toYM(ms[0]), [y2, m2] = toYM(ms[ms.length - 1]);
      R.from = `${y1}-${String(m1).padStart(2, "0")}-01`; const last = new Date(y2, m2, 0).getDate(); R.to = `${y2}-${String(m2).padStart(2, "0")}-${last}`;
      ms.forEach((m) => (q = q.replace(m[0], " ")));
      R.chips.push(ms.length > 1 ? `ช่วง ${dTh(R.from)} – ${dTh(R.to)}` : `เดือน ${MON[m1 - 1][0]} ${y1 + 543}`);
    }
    /* จำนวนเงิน : ต้องมีคำบอกว่าเป็นเงิน หรือคำเปรียบเทียบ */
    const U = { พัน: 1e3, หมื่น: 1e4, แสน: 1e5, ล้าน: 1e6 };
    for (const m of q.matchAll(/(มากกว่า|เกิน|ตั้งแต่|อย่างน้อย|ขึ้นไป|ต่ำกว่า|น้อยกว่า|ไม่เกิน|ไม่ถึง)?\s*([\d,]+(?:\.\d+)?)\s*(พัน|หมื่น|แสน|ล้าน)?\s*(บาท)?\s*(ขึ้นไป)?/g)) {
      if (!m[2] || !/\d/.test(m[2]) || (!m[1] && !m[3] && !m[4] && !m[5])) continue;
      const v = parseFloat(m[2].replace(/,/g, "")) * (U[m[3]] || 1);
      if (/ต่ำกว่า|น้อยกว่า|ไม่เกิน|ไม่ถึง/.test(m[1] || "")) R.max = v; else R.min = v;
    }
    if (R.min != null) R.chips.push(`ตั้งแต่ ${fmt0(R.min)} บาท`); if (R.max != null) R.chips.push(`ไม่เกิน ${fmt0(R.max)} บาท`);
    if (/ถอน|เงินสด|ATM|เอทีเอ็ม/i.test(q)) { R.cash = true; R.chips.push("ถอนเงินสด"); }
    else if (/โอนให้|โอนไป|โอนออก|จ่าย|ส่งเงิน|เงินออก|ออกจาก|ไปที่|ไปให้|ปลายทาง/.test(q)) { R.dir = "out"; R.chips.push("เงินออก"); }
    else if (/โอนเข้า|เงินเข้า|รับเงิน|ได้รับ|รับจาก|เข้าบัญชี|ผู้โอน|บริจาค/.test(q)) { R.dir = "in"; R.chips.push("เงินเข้า"); }
    if (/กรรม/.test(q)) R.intent = "acts";
    else if (/ทรัพย์|ของกลาง|ทอง|รถ/.test(q) && !R.acc.length) R.intent = "assets";
    else if (/ข้อหา|มาตรา|ความผิด/.test(q)) R.intent = "charges";
    else if (/พยาน|คำให้การ|สอบปากคำ|นัดสอบ|นัดหมาย/.test(q)) R.intent = "wit";
    else if (/ประเด็น|นำสืบ/.test(q)) R.intent = "issues";
    else if (/หนังสือ|ทะเบียน|รอตอบ/.test(q)) R.intent = "reg";
    else if (/ใคร.*(มาก|สูง)|มากที่สุด|สูงสุด|อันดับ|top/i.test(q)) R.intent = "rank";
    else if (/สรุป|ภาพรวม|คดีนี้/.test(q) && !R.acc.length && !R.per.length) R.intent = "overview";
    if (/ระหว่าง/.test(q) && R.per.length === 2) R.intent = "between";
    return R;
  }
  const accsOf = (pid) => DB.accounts.filter((a) => a.owner === pid).map((a) => a.id);
  function txFilter(R, extra) {
    const A = new Set([...R.acc, ...R.per.flatMap(accsOf)]), keys = new Set(R.per.flatMap((id) => { const p = DB.P.get(id); return [p.name, ...(p.alias || [])].map(nameKey); }));
    return DB.tx.filter((t) => {
      const mine = A.has(t.acc), touch = mine || (t._cp && A.has(t._cp)) || (keys.size && t.cpName && keys.has(nameKey(t.cpName))) || (R.ext.length && R.ext.some((d) => digits(t.cpNo).endsWith(d)));
      if ((A.size || keys.size || R.ext.length) && !touch) return false;
      if (!A.size && !keys.size && !R.ext.length && !DB.A.get(t.acc).stm) return false;
      if (R.from && t.dt.slice(0, 10) < R.from) return false; if (R.to && t.dt.slice(0, 10) > R.to) return false;
      const amt = Math.abs(t.amt); if (R.min != null && amt < R.min) return false; if (R.max != null && amt > R.max) return false;
      const sgn = mine || !A.size ? t.amt : -t.amt;   /* มุมมองของบัญชีที่ถาม */
      if (R.cash && !isCash(t)) return false;
      if (R.dir === "in" && sgn <= 0) return false; if (R.dir === "out" && sgn >= 0) return false;
      return extra ? extra(t) : true;
    });
  }
  const sumLine = (L) => { const i = L.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0), o = L.filter((t) => t.amt < 0).reduce((s, t) => s - t.amt, 0); return `<div class="an-k"><div><small>จำนวนรายการ</small><b class="num">${fmt0(L.length)}</b></div><div><small>เงินเข้า</small><b class="num">${fmtB(i)}</b><em>บาท</em></div><div><small>เงินออก</small><b class="num">${fmtB(o)}</b><em>บาท</em></div>${L.length ? `<div><small>ช่วงเวลา</small><b style="font-size:1rem">${esc(dTh(L[0].dt))} – ${esc(dTh(L[L.length - 1].dt))}</b></div>` : ""}</div>`; };
  const perLink = (id) => `${perDot(id)}<a href="#" data-per="${id}">${esc(DB.P.get(id).name)}</a>`;
  function answer(raw) {
    const R = parse(raw), E = E_(), out = [], H = (t) => `<h3>${t}</h3>`;
    const chips = [...R.per.map((id) => "บุคคล: " + DB.P.get(id).name), ...R.acc.map((id) => "บัญชี: " + accLabel(DB.A.get(id))), ...R.ext.map((d) => "เลขบัญชีนอกคดี: " + d), ...R.chips];
    if (R.intent === "overview" || (!chips.length && !R.intent)) {
      const X = window.RPT_FACTS ? RPT_FACTS() : null;
      out.push(H("ภาพรวมคดี") + `<p>${esc(DB.brief.facts || DB.summary || "")}</p>` + (X ? `<div class="an-k"><div><small>เงินที่ผู้เสียหายโอนเข้า</small><b class="num">${fmtB(X.fs)}</b><em>${fmt0(X.F.length)} กรรม · ${fmt0(X.don.length)} ราย</em></div><div><small>เงินออกจากบัญชีต้นทาง</small><b class="num">${fmtB(X.ls)}</b><em>${fmt0(X.A.length)} รายการ</em></div><div><small>ใช้ช่วยเหลือจริง</small><b class="num">${fmtB(X.help)}</b></div><div><small>บัญชี / รายการ</small><b class="num">${fmt0(DB.accounts.length)} / ${fmt0(DB.tx.length)}</b></div></div>` : ""));
      if (!chips.length && !R.intent && raw.trim()) out.unshift(`<p class="muted">ยังจับคำสำคัญจากคำถามไม่ได้ ลองระบุชื่อบุคคล เลขบัญชี เดือน หรือจำนวนเงิน — หรือใช้แท็บ "ถาม AI" สำหรับคำถามซับซ้อน</p>`);
    } else if (R.intent === "acts" && E) {
      const P = R.per.length ? new Set(R.per) : null, A = P ? E.acts.filter((a) => (a.per && P.has(a.per)) || (a.acc && P.has(DB.A.get(a.acc).owner))) : E.acts;
      out.push(H("กรรมที่นับได้") + `<div class="an-k"><div><small>กรรมฉ้อโกง</small><b class="num">${fmt0(E.fraud.length)}</b><em>${fmtB(E.fraud.reduce((s, f) => s + f.amt, 0))} บาท</em></div><div><small>กรรมฟอกเงิน${P ? " (ไปยังบุคคลที่ถาม)" : ""}</small><b class="num">${fmt0(A.length)}</b><em>${fmtB(A.reduce((s, a) => s + a.amt, 0))} บาท</em></div><div><small>ไม่นับเป็นกรรม</small><b class="num">${fmt0(E.skip.length)}</b></div></div><p><a href="#" data-go="acts">เปิดหน้าไล่เงินเรียงกรรม</a></p>`);
    } else if (R.intent === "assets") {
      const L = DB.assets.filter((g) => !R.per.length || R.per.includes(g.owner));
      out.push(H(`ทรัพย์สิน ${L.length} รายการ`) + `<div class="scroll"><table class="tbl stack"><thead><tr><th>ทรัพย์สิน</th><th>ผู้ถือครอง</th><th class="r">มูลค่า</th><th>สถานะ</th></tr></thead><tbody>${L.map((g) => `<tr><td>${esc(g.name)}</td><td>${g.owner && DB.P.get(g.owner) ? perLink(g.owner) : "-"}</td><td class="r num">${fmtB(g.value)}</td><td>${esc(g.status || "")}</td></tr>`).join("")}</tbody></table></div><p>มูลค่ารวม <b>${fmtB(L.reduce((s, g) => s + (+g.value || 0), 0))}</b> บาท · <a href="#" data-go="assets">เปิดหน้าทรัพย์สิน</a></p>`);
    } else if (R.intent === "charges") {
      const L = DB.charges.filter((c) => !R.per.length || R.per.includes(c.person));
      out.push(H("ข้อหา") + `<div class="scroll"><table class="tbl stack"><thead><tr><th>ผู้ต้องหา</th><th>ข้อหา</th><th>บทกฎหมาย</th><th>สถานะ</th></tr></thead><tbody>${L.map((c) => `<tr><td>${perLink(c.person)}</td><td>${esc(c.charge)}</td><td>${esc(c.law)}</td><td>${esc(c.status || "")}</td></tr>`).join("")}</tbody></table></div>`);
    } else if (R.intent === "wit") {
      const L = DB.wit.filter((w) => !R.per.length || R.per.includes(w.person)).sort((a, b) => ((a.date || "9") < (b.date || "9") ? -1 : 1));
      out.push(H("คำให้การ / นัดหมาย") + `<div class="scroll"><table class="tbl stack"><thead><tr><th>บุคคล</th><th>ฐานะ</th><th>สถานะ</th><th>วันที่</th><th>สาระสำคัญ</th></tr></thead><tbody>${L.map((w) => `<tr><td>${DB.P.get(w.person) ? perLink(w.person) : esc(w.name || "")}</td><td>${esc(w.role)}</td><td>${esc(w.status)}</td><td>${esc(dTh(w.date))}${w.time ? " " + esc(w.time) : ""}</td><td>${esc(w.summary || "")}${w.text ? ` <a href="#" data-wit="${w.id}">อ่าน</a>` : ""}</td></tr>`).join("")}</tbody></table></div>`);
    } else if (R.intent === "issues") {
      out.push(H("ประเด็นนำสืบ") + `<div class="scroll"><table class="tbl stack"><thead><tr><th>ประเด็น</th><th>ผู้รับผิดชอบ</th><th>สถานะ</th><th>กำหนด</th></tr></thead><tbody>${DB.issues.map((i) => `<tr><td>${esc(i.title)}</td><td>${esc(i.owner || "")}</td><td>${esc(i.status)}</td><td>${esc(dTh(i.due))}</td></tr>`).join("")}</tbody></table></div>`);
    } else if (R.intent === "reg") {
      const L = EDITS.merge("reg", DB.reg).filter((r) => !/รอ/.test(raw) || /รอ/.test(r.status || ""));
      out.push(H("ทะเบียนหนังสือ") + `<div class="scroll"><table class="tbl stack"><thead><tr><th></th><th>เลขที่</th><th>ลงวันที่</th><th>ถึง / จาก</th><th>เรื่อง</th><th>สถานะ</th></tr></thead><tbody>${L.map((r) => `<tr><td>${esc(r.dir)}</td><td>${esc(r.no)}</td><td>${esc(dTh(r.date))}</td><td>${esc(r.party)}</td><td>${esc(r.subject)}</td><td>${esc(r.status || "")}</td></tr>`).join("")}</tbody></table></div>`);
    } else if (R.intent === "between") {
      const [a, b] = R.per, Aa = new Set(accsOf(a)), Ab = new Set(accsOf(b)), ka = new Set([DB.P.get(a).name, ...(DB.P.get(a).alias || [])].map(nameKey)), kb = new Set([DB.P.get(b).name, ...(DB.P.get(b).alias || [])].map(nameKey));
      const L = DB.tx.filter((t) => (Aa.has(t.acc) && ((t._cp && Ab.has(t._cp)) || kb.has(nameKey(t.cpName)))) || (Ab.has(t.acc) && ((t._cp && Aa.has(t._cp)) || ka.has(nameKey(t.cpName))))).filter((t) => !R.from || (t.dt.slice(0, 10) >= R.from && t.dt.slice(0, 10) <= R.to));
      const ab = L.filter((t) => (Aa.has(t.acc) && t.amt < 0) || (Ab.has(t.acc) && t.amt > 0 && !Aa.has(t.acc))), ba = L.filter((t) => !ab.includes(t));
      const seen = new Set(), uniq = (X) => X.filter((t) => { const k = t.dt + Math.abs(t.amt); if (seen.has(k)) return false; seen.add(k); return true; });
      const s1 = uniq(ab).reduce((s, t) => s + Math.abs(t.amt), 0), s2 = uniq(ba).reduce((s, t) => s + Math.abs(t.amt), 0);
      out.push(H(`เงินระหว่าง ${esc(DB.P.get(a).name)} กับ ${esc(DB.P.get(b).name)}`) + `<div class="an-k"><div><small>${esc(DB.P.get(a).name)} → ${esc(DB.P.get(b).name)}</small><b class="num">${fmtB(s1)}</b></div><div><small>${esc(DB.P.get(b).name)} → ${esc(DB.P.get(a).name)}</small><b class="num">${fmtB(s2)}</b></div></div>${txTable(L.slice(0, 200), true, L.length > 200 ? `แสดง 200 จาก ${fmt0(L.length)} รายการ` : "")}`);
    } else if (R.intent === "rank") {
      const L = txFilter(R), m = new Map();
      L.forEach((t) => { const cp = t._cp && DB.A.get(t._cp), k = cp ? accName(cp) + " " + cp.no : t.cpName || t.loc || t.ch; if (!m.has(k)) m.set(k, { n: 0, v: 0 }); const x = m.get(k); x.n++; x.v += Math.abs(t.amt); });
      const top = [...m].sort((a, b) => b[1].v - a[1].v).slice(0, 15);
      out.push(H(`อันดับคู่รายการ${R.dir === "in" ? " (เงินเข้า)" : R.dir === "out" ? " (เงินออก)" : R.cash ? " (ถอนเงินสด)" : ""}`) + `<div class="scroll"><table class="tbl stack"><thead><tr><th>#</th><th>คู่รายการ</th><th class="r">ครั้ง</th><th class="r">จำนวนเงิน</th></tr></thead><tbody>${top.map(([k, x], i) => `<tr><td>${i + 1}</td><td>${esc(k)}</td><td class="r num">${fmt0(x.n)}</td><td class="r num">${fmtB(x.v)}</td></tr>`).join("")}</tbody></table></div>`);
    } else {
      if (R.per.length === 1 && !R.acc.length && !R.from && R.min == null && R.max == null && !R.dir && !R.cash) {
        const p = DB.P.get(R.per[0]), A = accsOf(p.id).map((id) => DB.A.get(id)), ch = DB.charges.filter((c) => c.person === p.id), W = DB.wit.filter((w) => w.person === p.id);
        out.push(`<div style="display:flex;gap:12px;align-items:center">${faceHTML(p, "av", `width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:${perColor(p.id)};color:#fff;font-weight:800;font-size:1.4rem;flex:none`)}<div><h3>${esc(p.name)}</h3><span class="muted">${esc(p.role || "")}${p.note ? " · " + esc(p.note) : ""}</span></div></div>${p.facts ? `<p>${esc(p.facts)}</p>` : ""}
          ${A.length ? `<p>บัญชีในชื่อ : ${A.map((a) => `<a href="#" data-acc="${a.id}">${esc(accLabel(a))}</a>`).join(" · ")}</p>` : ""}${ch.length ? `<p>ข้อหา : ${ch.map((c) => esc(c.charge)).join(" · ")}</p>` : ""}${W.length ? `<p>คำให้การ : ${W.map((w) => `${esc(w.status)}${w.date ? " " + esc(dTh(w.date)) : ""}`).join(" · ")}</p>` : ""}<p><a href="#" data-open-per="${p.id}">เปิดหน้าบุคคล</a></p>`);
      }
      const L = txFilter(R);
      out.push(H("รายการที่ตรงกับคำถาม") + sumLine(L) + txTable(L.slice(0, 200), true, L.length > 200 ? `แสดง 200 จาก ${fmt0(L.length)} รายการ` : ""));
    }
    return `<div class="ai-int">ระบบตีความว่า : ${chips.length ? chips.map((c) => `<span class="chip">${esc(c)}</span>`).join("") : '<span class="chip">ทั้งคดี</span>'}${R.intent && !["overview"].includes(R.intent) ? `<span class="chip">${esc({ acts: "นับกรรม", assets: "ทรัพย์สิน", charges: "ข้อหา", wit: "คำให้การ", issues: "ประเด็นนำสืบ", reg: "ทะเบียนหนังสือ", between: "เงินระหว่างสองคน", rank: "จัดอันดับ" }[R.intent] || "")}</span>` : ""}</div>${out.join("")}`;
  }
  function askPage(box) {
    const cw = new Map(); DB.tx.forEach((t) => { const o = isCash(t) && DB.A.get(t.acc).owner; if (o) cw.set(o, (cw.get(o) || 0) + 1); }); const pc = DB.P.get([...cw].sort((a, b) => b[1] - a[1])[0]?.[0]);
    const p1 = DB.persons.find((p) => p.role === "ผู้ต้องหา"), p2 = DB.persons.filter((p) => p.role === "ผู้ต้องหา")[1], a1 = DB.accounts.find((a) => a.stm), m1 = DB.lo ? +DB.lo.slice(5, 7) : 3;
    const EX = ["สรุปคดีนี้", pc && `${pc.name.replace(TITLES, "").split(" ")[0]} ถอนเงินสดที่ไหนบ้าง`, a1 && `บัญชี ${a1.no} เงินเข้า ${MON[m1 - 1][1]}`, "โอนออกมากกว่า 50,000 บาท", p1 && p2 && `เงินระหว่าง ${p1.name} กับ ${p2.name}`, "ใครรับเงินมากที่สุด", "มีกี่กรรม", "ทรัพย์สินที่ยึด", "นัดสอบปากคำ", "หนังสือรอตอบ"].filter(Boolean);
    box.innerHTML = `<p class="muted" style="margin:0">ถามเป็นภาษาไทยธรรมดา ระบบค้นจากข้อมูลคดีในเครื่องนี้เท่านั้น <b>ไม่ส่งข้อมูลออกนอกเครื่อง</b> ใช้ได้แม้ไม่มีอินเทอร์เน็ต</p>
      <form class="ai-q" id="aqF"><input id="aqQ" type="search" placeholder="เช่น บัญชี 123-1-00451-7 โอนออกเกิน 10,000 บาท เดือนมีนาคม" aria-label="คำถาม" autocomplete="off" value="${esc(ST.lastQ || "")}"><button class="btn pri" type="submit">ถาม</button></form>
      <div class="ai-ex" aria-label="ตัวอย่างคำถาม">${EX.map((x) => `<button type="button" data-ex="${esc(x)}">${esc(x)}</button>`).join("")}</div><div class="ai-ans" id="aqA"></div>`;
    const run = (q) => { ST.lastQ = q; save(); $("#aqA", box).innerHTML = answer(q); };
    $("#aqF", box).onsubmit = (e) => { e.preventDefault(); run($("#aqQ", box).value); };
    box.onclick = (e) => { const b = e.target.closest("[data-ex]"); if (b) { $("#aqQ", box).value = b.dataset.ex; run(b.dataset.ex); } const g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); go(g.dataset.go); } };
    if (ST.lastQ) run(ST.lastQ);
  }

  /* =====================================================
     2) ถาม AI (Claude) + เครื่องมือในเบราว์เซอร์
     ===================================================== */
  let CONF = null, CHAT = [], BUSY = false;
  async function conf() { if (!CONF) CONF = Object.assign({ key: "", model: MODELS[0][0], mask: true, remember: false }, await SEAL.get("ai_cfg", {})); return CONF; }
  async function confSave() { if (CONF.remember) await SEAL.put("ai_cfg", CONF); else { await SEAL.put("ai_cfg", { model: CONF.model, mask: CONF.mask, remember: false }); } }
  /* ปิดชื่อ : ชื่อบุคคล ชื่ออื่น เลขบัญชี ชื่อคู่รายการ เลขบัญชีคู่รายการ → รหัส ; แปลงกลับตอนแสดงผล */
  let MASK = null;
  function maskTable() {
    if (MASK && MASK.db === DB) return MASK;
    const fw = new Map(), bw = new Map(); let nN = 0, nX = 0;
    const put = (s, tok) => { s = String(s || "").trim(); if (s.length < 3 || fw.has(s)) return; fw.set(s, tok); if (!bw.has(tok)) bw.set(tok, s); };
    DB.persons.forEach((p) => { const t = "บุคคล_" + p.id; bw.set(t, p.name); put(p.name, t); put(p.name.replace(TITLES, "").trim(), t); (p.alias || []).forEach((a) => put(a, t)); });
    DB.accounts.forEach((a) => { const t = "บัญชี_" + a.id; bw.set(t, a.no); put(a.no, t); put(digits(a.no), t); if (a.name && !DB.persons.some((p) => p.name === a.name)) put(a.name, "ชื่อบัญชี_" + a.id), bw.set("ชื่อบัญชี_" + a.id, a.name); });
    DB.tx.forEach((t) => { if (t.cpName && !fw.has(t.cpName)) { const m = matchPerson(t.cpName); put(t.cpName, m ? "บุคคล_" + m.id : "ชื่อ_" + ++nN); } if (t.cpNo && !fw.has(t.cpNo)) { const a = DB.accounts.find((x) => digits(x.no) === digits(t.cpNo)); put(t.cpNo, a ? "บัญชี_" + a.id : "เลข_" + ++nX); } });
    DB.wit.forEach((w) => { if (w.name) put(w.name, "ชื่อ_" + ++nN); });
    const keys = [...fw.keys()].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    MASK = { db: DB, fw, bw, re: keys.length ? new RegExp(keys.join("|"), "g") : null };
    return MASK;
  }
  const mask = (s) => { const M = maskTable(); return CONF && CONF.mask && M.re ? String(s).replace(M.re, (m) => M.fw.get(m) || m) : String(s); };
  const unmask = (s) => { const M = maskTable(); return String(s).replace(/(ชื่อบัญชี|บุคคล|บัญชี|ชื่อ|เลข)_([A-Za-z0-9]+)/g, (m) => M.bw.get(m) || m); };

  /* เครื่องมือ : ผลลัพธ์เป็นข้อมูลดิบที่คำนวณด้วยโค้ด */
  const R2 = (n) => Math.round(n * 100) / 100;
  const txOut = (t) => ({ id: t.id, dt: t.dt, acc: DB.A.get(t.acc).no, amount: t.amt, channel: t.ch, counterparty: t._cp ? `${accName(DB.A.get(t._cp))} ${DB.A.get(t._cp).no}` : [t.cpName, t.cpBank, t.cpNo].filter(Boolean).join(" ") || undefined, place: t.loc || undefined, note: t.desc || undefined });
  const resolveAcc = (x) => { if (!x) return null; const d = digits(x); return DB.A.get(x) || DB.accounts.find((a) => digits(a.no) === d || (d.length >= 6 && digits(a.no).endsWith(d))) || null; };
  const resolvePer = (x) => { if (!x) return null; return DB.P.get(x) || matchPerson(x) && DB.P.get(matchPerson(x).id) || DB.persons.find((p) => nameKey(p.name).includes(nameKey(x))) || null; };
  const TOOLS = [
    { name: "case_overview", description: "ภาพรวมคดี : ชื่อคดี ข้อเท็จจริงโดยย่อ จำนวนบัญชี/รายการ ยอดเงินเข้า-ออก กรรม ผู้ต้องหาและข้อหา", input_schema: { type: "object", properties: {} },
      run() { const X = RPT_FACTS(); return { case: DB.case, caseNo: DB.caseNo, facts: DB.brief.facts, accounts: DB.accounts.length, statements: X.stm.length, tx: DB.tx.length, period: [DB.lo, DB.hi], fraud_acts: X.F.length, fraud_total: R2(X.fs), donors: X.don.length, out_acts: X.A.length, out_total: R2(X.ls), help_total: R2(X.help), suspects: X.sus.map((id) => ({ id, name: DB.P.get(id).name, charges: DB.charges.filter((c) => c.person === id).map((c) => `${c.charge} (${c.law}) ${c.status || ""}`) })), ends_top: X.ends.slice(0, 8).map(([k, v]) => ({ end: k, amount: R2(v) })) }; } },
    { name: "find", description: "ค้นหาบุคคลหรือบัญชีจากชื่อ ชื่อบางส่วน หรือเลขบัญชี คืนรหัส (id) ไว้ใช้กับเครื่องมืออื่น", input_schema: { type: "object", properties: { query: { type: "string" } }, required: ["query"] },
      run({ query }) { const k = nameKey(query), d = digits(query); return { persons: DB.persons.filter((p) => [p.name, ...(p.alias || [])].some((n) => nameKey(n).includes(k))).map((p) => ({ id: p.id, name: p.name, role: p.role })), accounts: DB.accounts.filter((a) => (d.length >= 4 && digits(a.no).includes(d)) || nameKey(accName(a)).includes(k)).map((a) => ({ id: a.id, bank: a.bank, no: a.no, name: accName(a), has_statement: !!a.stm })) }; } },
    { name: "person", description: "รายละเอียดบุคคล : บทบาท ข้อเท็จจริง บัญชีในชื่อ ยอดเข้า-ออกรวม คู่โอนหลัก ข้อหา คำให้การ", input_schema: { type: "object", properties: { id: { type: "string", description: "รหัสบุคคล เช่น p1 หรือชื่อ" } }, required: ["id"] },
      run({ id }) { const p = resolvePer(id); if (!p) return { error: "ไม่พบบุคคล" }; const A = accsOf(p.id), S = new Set(A), cp = new Map(); let i = 0, o = 0, cash = 0;
        DB.tx.forEach((t) => { if (!S.has(t.acc)) return; t.amt > 0 ? (i += t.amt) : (o -= t.amt); if (isCash(t)) { cash -= t.amt; return; } const c = t._cp ? accName(DB.A.get(t._cp)) : t.cpName || t.cpNo; if (!c) return; if (!cp.has(c)) cp.set(c, { in: 0, out: 0, n: 0 }); const x = cp.get(c); x.n++; t.amt > 0 ? (x.in += t.amt) : (x.out -= t.amt); });
        return { id: p.id, name: p.name, role: p.role, note: p.note, facts: p.facts, alias: p.alias, accounts: A.map((x) => ({ id: x, no: DB.A.get(x).no, bank: DB.A.get(x).bank, has_statement: !!DB.A.get(x).stm })), total_in: R2(i), total_out: R2(o), cash_withdrawn: R2(cash), top_counterparties: [...cp].sort((a, b) => b[1].in + b[1].out - a[1].in - a[1].out).slice(0, 12).map(([k, x]) => ({ name: k, n: x.n, in: R2(x.in), out: R2(x.out) })), charges: DB.charges.filter((c) => c.person === p.id), statements_taken: DB.wit.filter((w) => w.person === p.id).map((w) => ({ id: w.id, status: w.status, date: w.date, summary: w.summary })), relations: DB.rel.filter((r) => r.a === p.id || r.b === p.id).map((r) => ({ other: DB.P.get(r.a === p.id ? r.b : r.a)?.name, rel: r.rel || r.t || r.label })) }; } },
    { name: "account", description: "รายละเอียดบัญชี : เจ้าของ ช่วง statement ยอดเข้า-ออก ถอนเงินสด คู่โอนหลัก", input_schema: { type: "object", properties: { id: { type: "string", description: "รหัสบัญชี เช่น a1 หรือเลขบัญชี" } }, required: ["id"] },
      run({ id }) { const a = resolveAcc(id); if (!a) return { error: "ไม่พบบัญชี" }; const T = DB.tx.filter((t) => t.acc === a.id), cp = new Map();
        T.forEach((t) => { if (isCash(t)) return; const c = t._cp ? `${accName(DB.A.get(t._cp))} ${DB.A.get(t._cp).no}` : t.cpName || t.cpNo; if (!c) return; if (!cp.has(c)) cp.set(c, { in: 0, out: 0, n: 0 }); const x = cp.get(c); x.n++; t.amt > 0 ? (x.in += t.amt) : (x.out -= t.amt); });
        const inc = DB.tx.filter((t) => t._cp === a.id && !a.stm);
        return { id: a.id, bank: a.bank, no: a.no, name: accName(a), owner: ownerOf(a)?.name, group: a.group, has_statement: !!a.stm, tx: T.length, period: T.length ? [T[0].dt, T[T.length - 1].dt] : null, total_in: R2(T.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0)), total_out: R2(T.filter((t) => t.amt < 0).reduce((s, t) => s - t.amt, 0)), cash_withdrawn: R2(T.filter(isCash).reduce((s, t) => s - t.amt, 0)), top_counterparties: [...cp].sort((x, y) => y[1].in + y[1].out - x[1].in - x[1].out).slice(0, 12).map(([k, x]) => ({ name: k, n: x.n, in: R2(x.in), out: R2(x.out) })), seen_from_other_statements: a.stm ? undefined : { n: inc.length, received: R2(inc.filter((t) => t.amt < 0).reduce((s, t) => s - t.amt, 0)), sent: R2(inc.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0)) } }; } },
    { name: "search_tx", description: "ค้นรายการเดินบัญชีตามเงื่อนไข คืนยอดรวมและรายการ (สูงสุด limit รายการ เรียงตามเวลา)", input_schema: { type: "object", properties: { account: { type: "string", description: "รหัสหรือเลขบัญชี" }, person: { type: "string", description: "รหัสหรือชื่อบุคคล (รวมทุกบัญชีในชื่อ และรายการที่คู่โอนเป็นบุคคลนี้)" }, from: { type: "string", description: "YYYY-MM-DD" }, to: { type: "string", description: "YYYY-MM-DD" }, min: { type: "number" }, max: { type: "number" }, direction: { type: "string", enum: ["in", "out", "cash"] }, text: { type: "string", description: "คำในช่องทาง ชื่อคู่รายการ สถานที่ หรือหมายเหตุ" }, limit: { type: "number" } } },
      run(o) { const R = { acc: [], ext: [], per: [], min: o.min ?? null, max: o.max ?? null, from: o.from || "", to: o.to || "", dir: o.direction === "cash" ? "" : o.direction || "", cash: o.direction === "cash" };
        if (o.account) { const a = resolveAcc(o.account); if (a) R.acc.push(a.id); else R.ext.push(digits(o.account)); } if (o.person) { const p = resolvePer(o.person); if (p) R.per.push(p.id); else return { error: "ไม่พบบุคคล" }; }
        const k = o.text ? String(o.text).toLowerCase() : "", L = txFilter(R, k ? (t) => [t.ch, t.cpName, t.cpNo, t.loc, t.desc].join(" ").toLowerCase().includes(k) : null), n = Math.min(+o.limit || 40, 80);
        return { count: L.length, total_in: R2(L.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0)), total_out: R2(L.filter((t) => t.amt < 0).reduce((s, t) => s - t.amt, 0)), period: L.length ? [L[0].dt, L[L.length - 1].dt] : null, shown: Math.min(n, L.length), rows: L.slice(0, n).map(txOut) }; } },
    { name: "acts", description: "สรุปการนับกรรม : กรรมฉ้อโกง (เงินผู้เสียหายเข้า) กรรมฟอกเงิน (โอน/ถอนออกจากบัญชีต้นทาง) แยกตามบัญชีต้นทาง ผู้รับหลัก ปลายทางสุดท้ายไล่ตามสัดส่วน", input_schema: { type: "object", properties: {} },
      run() { const X = RPT_FACTS(); return { criteria: X.E.C, fraud: { acts: X.F.length, total: R2(X.fs), by_month: X.mo.map(([k, m]) => ({ month: k, acts: m.n, amount: R2(m.v) })), top_donors: X.don.slice(0, 10).map((d) => ({ name: d.name, n: d.n, amount: R2(d.v) })) }, out: { acts: X.A.length, total: R2(X.ls), skipped: X.SK.length, help_total: R2(X.help), top_recipients: X.rcp.slice(0, 12).map(([k, r]) => ({ to: k, n: r.n, amount: R2(r.v) })), ends: X.ends.slice(0, 12).map(([k, v]) => ({ end: k, amount: R2(v) })) }, by_source: X.bySrc.map((b) => ({ account: b.a.no, owner: ownerOf(b.a)?.name, fraud_acts: b.fr.length, out_acts: b.ac.length })) }; } },
    { name: "act", description: "รายละเอียดกรรมฟอกเงินกรรมเดียว : รายการต้นเหตุ และเงินไหลต่อไปที่ใด (ไล่ตามสัดส่วน)", input_schema: { type: "object", properties: { no: { type: "number" } }, required: ["no"] },
      run({ no }) { const a = E_().acts[no - 1]; if (!a) return { error: "ไม่พบกรรม" }; return { no, tx: txOut(a.t), amount: a.amt, to: a.cash ? "ถอนเงินสด" : a.lab, steps: a.steps.slice(0, 30).map((s) => ({ dt: s.t && s.t.dt, from: DB.A.get(s.from).no, to: s.toLab, amount: R2(s.v), hop: s.hop })), ends: a.endL.map((e) => ({ end: e.lab, amount: R2(e.v) })) }; } },
    { name: "witnesses", description: "รายชื่อคำให้การ/นัดหมายทั้งหมด หรือ ถ้าระบุ id จะคืนข้อความคำให้การเต็ม", input_schema: { type: "object", properties: { id: { type: "string" } } },
      run({ id }) { if (id) { const w = DB.wit.find((x) => x.id === id); return w ? { id: w.id, name: DB.P.get(w.person)?.name || w.name, role: w.role, status: w.status, date: w.date, summary: w.summary, text: String(w.text || "").slice(0, 6000) } : { error: "ไม่พบ" }; } return DB.wit.map((w) => ({ id: w.id, name: DB.P.get(w.person)?.name || w.name, role: w.role, status: w.status, date: w.date, time: w.time, summary: w.summary })); } },
    { name: "case_records", description: "ข้อมูลอื่นของคดี : assets ทรัพย์สิน · search ตรวจค้น · issues ประเด็นนำสืบ · defences ข้อต่อสู้ · plan งาน · registry หนังสือรับ-ส่ง · events ลำดับเหตุการณ์ · charges ข้อหา", input_schema: { type: "object", properties: { kind: { type: "string", enum: ["assets", "search", "issues", "defences", "plan", "registry", "events", "charges"] } }, required: ["kind"] },
      run({ kind }) { const S = { assets: () => DB.assets.map(({ pay, ...g }) => Object.assign(g, { owner: DB.P.get(g.owner)?.name })), search: () => DB.search, issues: () => DB.issues.map(({ ev, ...i }) => i), defences: () => EDITS.merge("def", DB.defences).map((d) => ({ person: DB.P.get(d.person)?.name, claim: d.claim, counter: d.counter, status: d.status })), plan: () => EDITS.merge("plan", DB.plan), registry: () => EDITS.merge("reg", DB.reg), events: () => DB.events, charges: () => DB.charges.map((c) => Object.assign({}, c, { person: DB.P.get(c.person)?.name })) }[kind]; return S ? JSON.parse(JSON.stringify(S())).slice(0, 120) : { error: "ไม่รู้จัก" }; } },
  ];
  const SYS = () => `คุณคือผู้ช่วยวิเคราะห์ข้อมูลคดีของพนักงานสอบสวน/สืบสวนตำรวจไทย ตอบเป็นภาษาไทยสุภาพ กระชับ ชัดเจน
- ข้อมูลทุกอย่างต้องมาจากเครื่องมือ (tools) เท่านั้น ห้ามเดาตัวเลข ห้ามคำนวณเองถ้าเครื่องมือให้ผลได้ ; ถ้าข้อมูลไม่พอ ให้บอกตรง ๆ ว่าไม่พบ
- อ้างวันที่ เลขบัญชี และจำนวนเงินตามผลเครื่องมือ ใส่จำนวนเงินเป็นบาทพร้อมจุลภาค
- ห้ามสรุปว่าผู้ใดมีความผิดหรือมีเจตนา ห้ามเสนอให้สั่งฟ้อง/ไม่ฟ้อง — นำเสนอข้อเท็จจริงและข้อสังเกตให้พนักงานสอบสวนพิจารณาเอง
- ${CONF && CONF.mask ? "ชื่อบุคคลและเลขบัญชีถูกแทนด้วยรหัส เช่น บุคคล_p1 บัญชี_a3 ชื่อ_12 เลข_4 ให้คงรหัสนั้นไว้ในคำตอบตามเดิม ห้ามแปลหรือเดาชื่อจริง" : "ข้อมูลเป็นชื่อจริง ใช้ด้วยความระมัดระวัง"}
- ใช้หัวข้อย่อยหรือตารางแบบ markdown ได้เมื่อช่วยให้อ่านง่าย ; คดี: ${mask(DB.case || "")}`;
  function md(s) {
    const lines = esc(s).split("\n"), out = []; let list = null, tbl = null;
    const inl = (x) => x.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>");
    const flush = () => { if (list) { out.push(`<${list.t}>${list.i.map((x) => `<li>${inl(x)}</li>`).join("")}</${list.t}>`); list = null; } if (tbl) { out.push(`<div class="scroll"><table>${tbl.map((r, i) => `<tr>${r.map((c) => `<${i ? "td" : "th"}>${inl(c)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</table></div>`); tbl = null; } };
    for (const l of lines) {
      let m;
      if (/^\s*\|.*\|\s*$/.test(l)) { if (/^\s*\|[\s:-]+\|/.test(l) && /^[\s|:-]+$/.test(l)) continue; if (list) flush(); tbl = tbl || []; tbl.push(l.trim().slice(1, -1).split("|").map((c) => c.trim())); continue; }
      if ((m = /^\s*[-*•]\s+(.*)/.exec(l))) { if (tbl || (list && list.t !== "ul")) flush(); list = list || { t: "ul", i: [] }; list.i.push(m[1]); continue; }
      if ((m = /^\s*\d+[.)]\s+(.*)/.exec(l))) { if (tbl || (list && list.t !== "ol")) flush(); list = list || { t: "ol", i: [] }; list.i.push(m[1]); continue; }
      flush(); if ((m = /^#{1,4}\s+(.*)/.exec(l))) out.push(`<p><b>${inl(m[1])}</b></p>`); else if (l.trim()) out.push(`<p>${inl(l)}</p>`);
    }
    flush(); return out.join("");
  }
  async function callClaude(messages, opt = {}) {
    const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json", "x-api-key": CONF.key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" },
      body: JSON.stringify(Object.assign({ model: CONF.model, max_tokens: 3000, system: SYS(), messages }, opt.noTools ? {} : { tools: TOOLS.map(({ name, description, input_schema }) => ({ name, description, input_schema })) })) });
    if (!r.ok) { let m = ""; try { m = (await r.json()).error?.message || ""; } catch (e) { } throw new Error({ 401: "API key ไม่ถูกต้องหรือถูกยกเลิก", 403: "API key ไม่มีสิทธิ์ใช้งานโมเดลนี้", 429: "ใช้งานถี่เกินไปหรือเครดิตหมด ลองใหม่ภายหลัง", 529: "ระบบ AI ใช้งานหนาแน่น ลองใหม่ภายหลัง" }[r.status] || `เรียก AI ไม่สำเร็จ (${r.status}) ${m}`); }
    return r.json();
  }
  async function runChat(q, log) {
    const msgs = [...CHAT.filter((m) => m.api).flatMap((m) => m.api), { role: "user", content: mask(q) }], sent = [mask(q)];
    for (let turn = 0; turn < 8; turn++) {
      const res = await callClaude(msgs);
      msgs.push({ role: "assistant", content: res.content });
      const uses = res.content.filter((c) => c.type === "tool_use");
      if (res.stop_reason !== "tool_use" || !uses.length) { const text = res.content.filter((c) => c.type === "text").map((c) => c.text).join("\n"); return { text, msgs, sent }; }
      const results = uses.map((u) => { const T = TOOLS.find((t) => t.name === u.name); let out; try { out = T ? T.run(u.input || {}) : { error: "ไม่มีเครื่องมือนี้" }; } catch (e) { out = { error: String(e.message || e) }; } let s = mask(JSON.stringify(out)); if (s.length > 50000) s = s.slice(0, 50000) + "…(ตัดเหลือ 50,000 ตัวอักษร)"; sent.push(`[${u.name}] ${JSON.stringify(u.input)}\n${s}`); log(u.name); return { type: "tool_result", tool_use_id: u.id, content: s }; });
      msgs.push({ role: "user", content: results });
    }
    return { text: "ค้นข้อมูลหลายขั้นเกินกำหนด ลองถามให้แคบลง", msgs, sent };
  }
  async function claudePage(box) {
    await conf();
    const ok = SS.get("cib_ai_ok");
    const ready = ok && CONF.key;
    box.innerHTML = `<div class="ai-warn"><b>ก่อนใช้งาน :</b> แท็บนี้ส่ง<b>คำถาม และผลลัพธ์ที่เครื่องมือค้นได้</b>ไปประมวลผลที่ Anthropic (ผู้ให้บริการ Claude) ผ่านอินเทอร์เน็ต ด้วย API key ของท่านเอง — ระบบไม่ได้ส่งฐานข้อมูลทั้งก้อน และค่าเริ่มต้นจะ<b>แทนชื่อบุคคล ชื่อคู่รายการ และเลขบัญชีด้วยรหัส</b>ก่อนส่ง แล้วแปลงกลับเมื่อแสดงผลในเครื่องนี้ ใช้เมื่อระเบียบหน่วยงานอนุญาตเท่านั้น ถ้าไม่แน่ใจ ให้ใช้แท็บ "ถามข้อมูล" ซึ่งไม่ส่งข้อมูลออก
        <label class="ck" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" id="acOk" ${ok ? "checked" : ""}> รับทราบและได้รับอนุญาตให้ใช้ (ถามใหม่ทุกครั้งที่เข้าระบบ)</label></div>
      <details class="rpcfg" ${CONF.key ? "" : "open"}><summary>ตั้งค่า API key และโมเดล</summary><div class="ai-set" style="margin-top:10px">
        <label>Anthropic API key<input type="password" id="acKey" value="${esc(CONF.key)}" autocomplete="off" placeholder="sk-ant-..."></label>
        <label>โมเดล<select id="acModel">${MODELS.map(([v, l]) => `<option value="${v}" ${v === CONF.model ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <label class="ck"><input type="checkbox" id="acMask" ${CONF.mask ? "checked" : ""}> ปิดชื่อและเลขบัญชีก่อนส่ง (แนะนำ)</label>
        <label class="ck"><input type="checkbox" id="acRem" ${CONF.remember ? "checked" : ""}> จำ API key ในเครื่องนี้ (เข้ารหัส)</label></div>
        <p class="muted" style="font-size:.85rem;margin:.6em 0 0">API key ไม่อยู่ในไฟล์เว็บและไม่ถูกส่งไปที่อื่นนอกจาก api.anthropic.com · ถ้าไม่เลือกจำ จะหายเมื่อปิดหน้า</p></details>
      <div class="ai-chat" id="acLog" aria-live="polite">${CHAT.map((m) => m.html).join("") || `<p class="muted">ตัวอย่าง : "สรุปเส้นทางเงินของผู้ต้องหาที่ 1 แยกตามเดือน" · "บัญชีไหนรับเงินจากบัญชีรับบริจาคมากที่สุด และถอนเงินสดที่ไหน" · "ข้อต่อสู้เรื่องเงินช่วยเหลือ มีตัวเลขอะไรหักล้างได้บ้าง"</p>`}</div>
      <form class="ai-q" id="acF"><textarea id="acQ" rows="2" placeholder="${ready ? "พิมพ์คำถาม (Ctrl+Enter ส่ง)" : "ติ๊กยอมรับและใส่ API key ก่อน"}" aria-label="คำถามถึง AI" ${ready ? "" : "disabled"}></textarea><button class="btn pri" type="submit" ${ready ? "" : "disabled"}>ส่ง</button></form>
      ${CHAT.length ? `<p style="text-align:right;margin:0"><button type="button" class="btn" id="acClr">ล้างบทสนทนา</button></p>` : ""}`;
    const upd = async () => { CONF.key = $("#acKey", box).value.trim(); CONF.model = $("#acModel", box).value; CONF.mask = $("#acMask", box).checked; CONF.remember = $("#acRem", box).checked; await confSave(); claudePage(box); };
    ["acKey", "acModel", "acMask", "acRem"].forEach((id) => ($("#" + id, box).onchange = upd));
    $("#acOk", box).onchange = (e) => { e.target.checked ? SS.set("cib_ai_ok", 1) : SS.del("cib_ai_ok"); claudePage(box); };
    if ($("#acClr", box)) $("#acClr", box).onclick = () => { CHAT = []; claudePage(box); };
    const Q = $("#acQ", box);
    Q.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("#acF", box).requestSubmit(); } };
    $("#acF", box).onsubmit = async (e) => {
      e.preventDefault(); const q = Q.value.trim(); if (!q || BUSY) return; BUSY = true;
      const log = $("#acLog", box); if (!CHAT.length) log.innerHTML = "";
      const um = { html: `<div class="ai-m u">${esc(q)}</div>` }; CHAT.push(um); log.insertAdjacentHTML("beforeend", um.html);
      log.insertAdjacentHTML("beforeend", `<div class="ai-m a" id="acWait"><span class="ai-dots">กำลังค้นข้อมูล</span><small class="muted" id="acStep"></small></div>`); Q.value = ""; Q.disabled = true;
      const names = { case_overview: "ภาพรวมคดี", find: "ค้นชื่อ/บัญชี", person: "ข้อมูลบุคคล", account: "ข้อมูลบัญชี", search_tx: "ค้นรายการ", acts: "นับกรรม", act: "รายละเอียดกรรม", witnesses: "คำให้การ", case_records: "ข้อมูลคดี" };
      try {
        const r = await runChat(q, (n) => { const s = $("#acStep"); if (s) s.textContent = " · " + (names[n] || n); });
        const html = `<div class="ai-m a">${md(unmask(r.text))}<details><summary>ข้อมูลที่ส่งออกในคำถามนี้ (${r.sent.length} ส่วน${CONF.mask ? " · ปิดชื่อแล้ว" : ""})</summary><pre>${esc(r.sent.join("\n\n"))}</pre></details></div>`;
        CHAT.push({ html, api: [{ role: "user", content: mask(q) }, { role: "assistant", content: r.text }] });
        $("#acWait").outerHTML = html;
      } catch (err) { CHAT.pop(); $("#acWait").outerHTML = `<div class="ai-m e">${esc(err.message === "Failed to fetch" ? "เชื่อมต่อ api.anthropic.com ไม่ได้ — ตรวจอินเทอร์เน็ตหรือไฟร์วอลล์ของหน่วยงาน" : err.message)}</div>`; }
      BUSY = false; Q.disabled = false; Q.focus(); log.lastElementChild.scrollIntoView({ block: "nearest" });
    };
  }

  /* =====================================================
     3) ห้องสอบปากคำ
     ===================================================== */
  let IV = null, REC = null, TICK = 0;
  const ivSave = () => SEAL.put("ivr", IV);
  async function roomPage(box) {
    await conf();
    if (!IV) IV = await SEAL.get("ivr", null);
    const WQ = window.WIT_Q; if (!WQ) { box.innerHTML = `<p class="muted">ต้องมีเมนูคำให้การก่อน</p>`; return; }
    const SB = WQ.subjects(), all = [...SB.sus, ...SB.wit, ...SB.rel, ...SB.don];
    if (!IV) IV = { key: (SB.wit[0] || SB.sus[0] || all[0] || [""])[0], date: todayStr(), place: "", officer: "", items: [], start: "", used: [] };
    const S = WQ.subjectInfo(IV.key), QS = WQ.questions(S), og = (lab, L) => L.length ? `<optgroup label="${lab}">${L.map(([k, l]) => `<option value="${esc(k)}" ${k === IV.key ? "selected" : ""}>${esc(l)}</option>`).join("")}</optgroup>` : "";
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, aiOn = SS.get("cib_ai_ok") && CONF.key;
    box.innerHTML = `<div class="iv"><div style="display:grid;gap:12px">
      <div class="iv-meta"><label class="w">ผู้ให้ถ้อยคำ<select id="ivSub">${og("ผู้ต้องหา", SB.sus)}${og("ผู้เสียหาย / พยาน", SB.wit)}${og("ผู้เกี่ยวข้อง", SB.rel)}${og("ผู้โอนเงิน", SB.don)}</select></label>
        <label>วันที่<input type="date" data-iv="date" value="${esc(IV.date)}"></label><label>สถานที่<input data-iv="place" value="${esc(IV.place)}"></label><label>พนักงานสอบสวน<input data-iv="officer" value="${esc(IV.officer)}"></label>
        <label>เวลาสอบ<span class="iv-tm" id="ivTm" style="min-height:42px;display:flex;align-items:center">${IV.start ? "" : "ยังไม่เริ่ม"}</span></label></div>
      <div class="iv-log" id="ivLog" aria-live="polite">${IV.items.map((it, i) => ivItem(it, i)).join("") || `<p class="muted">เลือกจากคำถามแนะนำ หรือพิมพ์/พูดคำถามและคำตอบด้านล่าง</p>`}</div>
      <div class="iv-int" id="ivInt"></div>
      <div class="iv-comp"><div class="iv-who" role="group" aria-label="ผู้พูด"><button type="button" class="btn ${IV.who !== "a" ? "pri" : ""}" data-who="q">ถาม</button><button type="button" class="btn ${IV.who === "a" ? "pri" : ""}" data-who="a">ตอบ</button></div>
        <textarea id="ivT" rows="2" placeholder="${IV.who === "a" ? "คำตอบของผู้ให้ถ้อยคำ" : "คำถามของพนักงานสอบสวน"} (Ctrl+Enter เพิ่ม)" aria-label="ข้อความ"></textarea>
        ${SR ? `<button type="button" class="btn iv-mic" id="ivMic" aria-pressed="false" title="พูดเป็นข้อความ"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg> พูด</button>` : ""}<button type="button" class="btn pri" id="ivAdd">เพิ่ม</button></div>
      <div class="rp-tb" style="justify-content:space-between;margin:0"><div><button type="button" class="btn red" id="ivNew">เริ่มชุดใหม่</button></div><div style="display:flex;flex-wrap:wrap;gap:8px">${aiOn ? `<button type="button" class="btn" id="ivSum">AI เรียบเรียงเป็นคำให้การ</button>` : ""}<button type="button" class="btn" id="ivPr">พิมพ์</button><button type="button" class="btn pri" id="ivDoc">ดาวน์โหลด Word</button></div></div>
      ${SR ? "" : `<p class="muted" style="font-size:.85rem;margin:0">เบราว์เซอร์นี้พิมพ์ด้วยเสียงไม่ได้ (ใช้ Chrome หรือ Edge) — พิมพ์ด้วยแป้นพิมพ์ได้ตามปกติ</p>`}
      <p class="muted" style="font-size:.82rem;margin:0">บันทึกในเครื่องนี้แบบเข้ารหัสอัตโนมัติ · คลิกข้อความเพื่อแก้ไข</p></div>
      <aside class="card" style="display:grid;gap:10px;align-content:start"><h3 style="margin:0;color:var(--nv)">คำถามแนะนำ <small class="muted" style="font-weight:400">${S.sus ? "ผู้ต้องหา" : esc(S.role || "")}</small></h3>
        <div class="iv-sq" id="ivSq">${QS.map((x) => `<button type="button" data-sq="${esc(x.id)}" class="${(IV.used || []).includes(x.id) ? "used" : ""}">${esc(x.q)}</button>`).join("")}</div>
        ${aiOn ? `<button type="button" class="btn" id="ivAi">AI เสนอคำถามถัดไป</button><div id="ivAiL" class="iv-sq"></div>` : `<p class="muted" style="font-size:.82rem;margin:0">ตั้งค่าแท็บ "ถาม AI" เพื่อให้ AI ช่วยเสนอคำถามถัดไปจากคำตอบ</p>`}</aside></div>
      <div id="ivOut"></div>`;
    const log = $("#ivLog", box), T = $("#ivT", box);
    const tick = () => { const el = $("#ivTm"); if (!el || !IV.start) return; const s = Math.floor((Date.now() - IV.start) / 1000); el.textContent = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")} (เริ่ม ${new Date(IV.start).toTimeString().slice(0, 5)} น.)`; };
    clearInterval(TICK); if (IV.start) { tick(); TICK = setInterval(tick, 1000); }
    const add = (who, text) => { text = String(text || "").trim(); if (!text) return; if (!IV.start) { IV.start = Date.now(); clearInterval(TICK); TICK = setInterval(tick, 1000); tick(); } IV.items.push({ who, text, t: nowHM() }); ivSave(); if (log.querySelector("p.muted")) log.innerHTML = ""; log.insertAdjacentHTML("beforeend", ivItem(IV.items[IV.items.length - 1], IV.items.length - 1)); log.scrollTop = log.scrollHeight; };
    const setWho = (w) => { IV.who = w; ivSave(); $$("[data-who]", box).forEach((b) => b.classList.toggle("pri", b.dataset.who === w)); T.placeholder = (w === "a" ? "คำตอบของผู้ให้ถ้อยคำ" : "คำถามของพนักงานสอบสวน") + " (Ctrl+Enter เพิ่ม)"; };
    $("#ivSub", box).onchange = (e) => { if (IV.items.length && !confirm("เปลี่ยนผู้ให้ถ้อยคำ จะเริ่มชุดใหม่ (ชุดเดิมจะถูกล้าง) — ดาวน์โหลด Word เก็บไว้ก่อนแล้วหรือยัง?")) { e.target.value = IV.key; return; } IV = { key: e.target.value, date: IV.date, place: IV.place, officer: IV.officer, items: [], start: "", used: [] }; ivSave(); roomPage(box); };
    $$("[data-iv]", box).forEach((i) => (i.onchange = () => { IV[i.dataset.iv] = i.value; ivSave(); }));
    $("#ivAdd", box).onclick = () => { add(IV.who || "q", T.value); T.value = ""; setWho(IV.who === "a" ? "q" : "a"); T.focus(); };
    T.onkeydown = (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("#ivAdd", box).click(); } };
    box.onclick = async (e) => {
      const w = e.target.closest("[data-who]"); if (w) return setWho(w.dataset.who);
      const q = e.target.closest("[data-sq]"); if (q) { const x = QS.find((y) => y.id === q.dataset.sq); add("q", x.q); IV.used = [...new Set([...(IV.used || []), x.id])]; ivSave(); q.classList.add("used"); setWho("a"); T.focus(); return; }
      const qa = e.target.closest("[data-aq]"); if (qa) { add("q", qa.dataset.aq); qa.classList.add("used"); setWho("a"); T.focus(); return; }
      const d = e.target.closest("[data-ivdel]"); if (d) { IV.items.splice(+d.dataset.ivdel, 1); ivSave(); roomPage(box); }
    };
    log.oninput = (e) => { const x = e.target.closest("[data-ivx]"); if (x) { IV.items[+x.dataset.ivx].text = x.innerText; clearTimeout(log._t); log._t = setTimeout(ivSave, 500); } };
    $("#ivNew", box).onclick = () => { if (!confirm("ล้างบันทึกถาม-ตอบชุดนี้ แล้วเริ่มใหม่?")) return; IV = Object.assign({}, IV, { items: [], start: "", used: [] }); ivSave(); roomPage(box); };
    $("#ivDoc", box).onclick = () => downloadDoc(`บันทึกถามตอบ ${S.name}`, ivDoc(S));
    $("#ivPr", box).onclick = () => { $("#ivOut", box).innerHTML = `<div class="paper" style="margin-top:16px">${ivDoc(S)}</div>`; printPaper(); };
    /* พูดเป็นข้อความ */
    if (SR) $("#ivMic", box).onclick = () => {
      const b = $("#ivMic", box);
      if (REC) { REC.stop(); return; }
      if (!SS.get("cib_sr_ok") && !confirm("การพิมพ์ด้วยเสียงของเบราว์เซอร์ (Chrome / Edge) ส่งเสียงไปแปลงเป็นข้อความที่เซิร์ฟเวอร์ของผู้ผลิตเบราว์เซอร์ ใช้เมื่อระเบียบหน่วยงานอนุญาตเท่านั้น\n\nเริ่มใช้งาน?")) return;
      SS.set("cib_sr_ok", 1);
      REC = new SR(); REC.lang = "th-TH"; REC.continuous = true; REC.interimResults = true;
      const base = T.value ? T.value.replace(/\s*$/, " ") : "";
      let fin = "";
      REC.onresult = (ev) => { let it = ""; for (let i = ev.resultIndex; i < ev.results.length; i++) { const r = ev.results[i]; if (r.isFinal) fin += r[0].transcript + " "; else it += r[0].transcript; } T.value = (base + fin).trimStart(); $("#ivInt").textContent = it; };
      REC.onerror = (ev) => { toast({ "not-allowed": "ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน", "no-speech": "ไม่ได้ยินเสียง", network: "ต้องใช้อินเทอร์เน็ตสำหรับพิมพ์ด้วยเสียง" }[ev.error] || "พิมพ์ด้วยเสียงหยุดทำงาน : " + ev.error); };
      REC.onend = () => { REC = null; b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); const it = $("#ivInt"); if (it) it.textContent = ""; };
      try { REC.start(); b.classList.add("on"); b.setAttribute("aria-pressed", "true"); toast(`กำลังฟัง (${IV.who === "a" ? "คำตอบ" : "คำถาม"}) — กดอีกครั้งเพื่อหยุด`); } catch (e) { REC = null; }
    };
    /* AI ช่วย */
    const ctx = () => { const money = S.accs.length ? `บัญชีในชื่อ: ${S.accs.map((a) => `${a.bank} ${a.no}`).join(", ")}` : ""; return mask(`ผู้ให้ถ้อยคำ: ${S.name} (${S.sus ? "ผู้ต้องหา" : S.role}) ${S.p && S.p.facts ? "ข้อเท็จจริง: " + S.p.facts : ""} ${money} ${S.don.length ? `โอนเงินเข้าบัญชีต้นทาง ${S.don.length} ครั้ง รวม ${fmtB(S.don.reduce((s, f) => s + f.amt, 0))} บาท` : ""}\n\nบันทึกถาม-ตอบ:\n${IV.items.slice(-30).map((x) => (x.who === "q" ? "ถาม: " : "ตอบ: ") + x.text).join("\n")}`); };
    if ($("#ivAi", box)) $("#ivAi", box).onclick = async (e) => {
      const L = $("#ivAiL", box); L.innerHTML = `<p class="muted ai-dots">กำลังคิดคำถาม</p>`; e.target.disabled = true;
      try { const r = await callClaude([{ role: "user", content: ctx() + "\n\nเสนอคำถามถัดไป 4 ข้อ ที่ช่วยยืนยันหรือหักล้างคำตอบล่าสุด หรือปิดช่องว่างของข้อเท็จจริงด้านการเงิน เป็นภาษาไทยแบบพนักงานสอบสวนถาม ตอบเป็นรายการขึ้นต้นด้วย - เท่านั้น ไม่ต้องอธิบาย" }], { noTools: true });
        const qs = r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n").split("\n").map((s) => s.replace(/^\s*[-*•\d.)]+\s*/, "").trim()).filter((s) => s.length > 5).slice(0, 6).map(unmask);
        L.innerHTML = qs.map((q) => `<button type="button" data-aq="${esc(q)}">${esc(q)}</button>`).join("") || `<p class="muted">ไม่ได้คำถาม</p>`;
      } catch (err) { L.innerHTML = `<div class="ai-m e">${esc(err.message)}</div>`; }
      e.target.disabled = false;
    };
    if ($("#ivSum", box)) $("#ivSum", box).onclick = async (e) => {
      if (!IV.items.length) return toast("ยังไม่มีบันทึกถาม-ตอบ");
      const O = $("#ivOut", box); O.innerHTML = `<p class="muted ai-dots" style="margin-top:12px">กำลังเรียบเรียง</p>`; e.target.disabled = true;
      try { const r = await callClaude([{ role: "user", content: ctx() + "\n\nเรียบเรียงบันทึกถาม-ตอบข้างบนเป็นคำให้การแบบบรรยายบุรุษที่หนึ่ง ขึ้นต้นด้วย \"ข้าฯ\" ตามสำนวนบันทึกคำให้การของพนักงานสอบสวนไทย ใช้เฉพาะข้อเท็จจริงที่ผู้ให้ถ้อยคำตอบไว้ ห้ามเพิ่มข้อเท็จจริงเอง ถ้าตอนใดไม่ชัดให้ใส่ [[ตรวจสอบ]] ไม่ต้องมีหัวเรื่อง" }], { noTools: true });
        const t = unmask(r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n"));
        IV.narr = t; ivSave(); O.innerHTML = `<section class="card" style="margin-top:16px;display:grid;gap:8px"><h3 style="margin:0;color:var(--nv)">ร่างคำให้การ (AI เรียบเรียง — ต้องตรวจทานกับผู้ให้ถ้อยคำ)</h3><div style="white-space:pre-wrap;line-height:1.7">${esc(t)}</div><p class="muted" style="font-size:.85rem;margin:0">ร่างนี้จะรวมอยู่ในไฟล์ Word ต่อจากบันทึกถาม-ตอบ</p></section>`;
      } catch (err) { O.innerHTML = `<div class="ai-m e" style="margin-top:12px">${esc(err.message)}</div>`; }
      e.target.disabled = false;
    };
  }
  const ivItem = (it, i) => `<div class="iv-e ${it.who}"><div><b>${it.who === "q" ? "ถาม" : "ตอบ"}</b><small>${esc(it.t || "")}</small></div><div class="tx" contenteditable="true" data-ivx="${i}" aria-label="${it.who === "q" ? "คำถาม" : "คำตอบ"} ข้อ ${i + 1}">${esc(it.text)}</div><button type="button" data-ivdel="${i}" aria-label="ลบข้อ ${i + 1}">✕</button></div>`;
  function ivDoc(S) {
    return `<h1>บันทึกการสอบปากคำ (ถาม-ตอบ)</h1><p class="c">${esc(DB.case || "")}${DB.caseNo ? " · คดีอาญาที่ " + esc(DB.caseNo) : ""}</p>
      <div class="kv"><b>ผู้ให้ถ้อยคำ</b><span>${esc(S.name)} (${S.sus ? "ผู้ต้องหา" : esc(S.role || "")})</span><b>วันที่</b><span>${esc(dTh(IV.date))}${IV.start ? ` เริ่ม ${new Date(IV.start).toTimeString().slice(0, 5)} น.` : ""}</span><b>สถานที่</b><span>${esc(IV.place || "-")}</span><b>ผู้สอบ</b><span>${esc(IV.officer || "-")}</span></div>
      ${IV.items.map((x) => `<p><b>${x.who === "q" ? "ถาม" : "ตอบ"}</b> ${esc(x.text).replace(/\n/g, "<br>")}</p>`).join("")}
      ${IV.narr ? `<h2>ร่างคำให้การแบบบรรยาย (ต้องตรวจทาน)</h2><p style="white-space:pre-wrap">${esc(IV.narr)}</p>` : ""}
      <div class="sig">(ลงชื่อ) ........................................... ผู้ให้ถ้อยคำ<br><br>(ลงชื่อ) ........................................... พนักงานสอบสวน<br>(${esc(IV.officer || "...........................................")})</div>`;
  }

  function page(el, opt) {
    if (opt && opt.tab) { ST.tab = opt.tab; save(); }
    const T = [["ask", "ถามข้อมูล (ในเครื่อง)"], ["claude", "ถาม AI"], ["room", "ห้องสอบปากคำ"]];
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1>ผู้ช่วย AI</h1><p>ถามข้อมูลคดีเป็นภาษาไทย · ถาม AI ที่ค้นข้อมูลด้วยเครื่องมือในเครื่อง · ห้องสอบปากคำ พิมพ์หรือพูด พร้อมคำถามแนะนำ</p></div>
      <section class="card"><div class="vt" role="tablist">${T.map(([k, l]) => `<button type="button" role="tab" data-at="${k}" aria-selected="${ST.tab === k}">${l}</button>`).join("")}</div><div id="aiV" style="margin-top:14px;display:grid;gap:12px"></div></section></div>`;
    const v = () => { if (REC) REC.stop(); clearInterval(TICK); const b = $("#aiV", el); b.onclick = null; ({ ask: askPage, claude: claudePage, room: roomPage }[ST.tab] || askPage)(b); };
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-at]"); if (!b) return; ST.tab = b.dataset.at; save(); $$(".vt button", el).forEach((x) => x.setAttribute("aria-selected", String(x === b))); v(); };
    v();
  }
  window.addEventListener("cib-lock", () => { CHAT = []; CONF = null; IV = null; MASK = null; if (REC) REC.stop(); clearInterval(TICK); });
  window.AI_ASK = answer;
  reg("ai", { render: (el, opt) => page(el, opt) });
})();
