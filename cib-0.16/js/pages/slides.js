/* เมนู สไลด์นำเสนอ (slides) : สไลด์ชี้แจงผู้บังคับบัญชาในเว็บ ตัวเลขดึงสดจากข้อมูลคดี (RPT_FACTS / ACTS_ENGINE)
   - ทีละแผ่น (ปุ่ม / ลูกศร / แป้นซ้าย-ขวา / ปัดบนมือถือ / เต็มจอ) หรือ เลื่อนดูทั้งหมด ; เลือกแผ่นที่จะแสดงได้ ; พิมพ์เป็น PDF แนวนอนแผ่นละหน้า
   - เพิ่มสไลด์ข้อความเองได้ (เก็บในเครื่องแบบเข้ารหัส) ; ภาพสไลด์ที่ทำจากโปรแกรมอื่น : อัปโหลดที่เมนู รับ-ส่งไฟล์ หมวด "สไลด์" แล้วเลือกชุด "สไลด์ที่อัปโหลด"
   - ขนาดตัวอักษรใช้หน่วย cqw (ตามความกว้างกรอบ) ภาพจึงเหมือนกันทุกขนาดจอ */
"use strict";
(() => {
  const CSS = `
.sl-tb{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}
.sl-tb .g{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.sl-tb select{min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.sl-stage{position:relative;display:grid;gap:10px}
.sl-stage:fullscreen{background:#0A1626;place-content:center;padding:0}
.sl-stage:fullscreen .sl-f{width:min(100vw,177.7vh);border-radius:0;box-shadow:none}
.sl-stage:fullscreen .sl-nav{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);opacity:.25;transition:opacity .2s}
.sl-stage:fullscreen .sl-nav:hover{opacity:1}
.sl-f{aspect-ratio:16/9;container-type:inline-size;background:#fff;color:#0E1B2C;border-radius:10px;overflow:hidden;position:relative;box-shadow:var(--shadow);border:1px solid var(--line);font-family:"Sarabun",sans-serif;width:100%;margin:0 auto;page:slide}
.sl-in{position:absolute;inset:0;display:flex;flex-direction:column;padding:3.6cqw 4.4cqw 4.6cqw}
.sl-h{display:flex;align-items:center;gap:1.4cqw;margin:0 0 2cqw}
.sl-h::before{content:"";width:.9cqw;height:4cqw;background:#FFD403;border-radius:.3cqw;flex:none}
.sl-h h2{margin:0;font-size:3.3cqw;line-height:1.15;color:#00264D;font-weight:800}
.sl-b{flex:1;min-height:0;font-size:1.75cqw;line-height:1.5;display:flex;flex-direction:column;gap:1.4cqw}
.sl-b p{margin:0}
.sl-ft{position:absolute;left:4.4cqw;right:4.4cqw;bottom:1.4cqw;display:flex;justify-content:space-between;font-size:1.05cqw;color:#6A7A90;border-top:.12cqw solid #E1E6EE;padding-top:.7cqw}
.sl-cls{position:absolute;top:1.3cqw;right:1.6cqw;font-size:1.2cqw;font-weight:800;color:#C62828;border:.15cqw solid #C62828;padding:.1cqw 1cqw;border-radius:.4cqw;background:#fff}
.sl-cover{background:linear-gradient(135deg,#00264D 0%,#003A73 60%,#00264D 100%);color:#fff}
.sl-cover .sl-in{justify-content:center;padding:6cqw 7cqw}
.sl-cover .k{font-size:1.6cqw;letter-spacing:.2em;color:#FFD403;font-weight:700}
.sl-cover h1{font-size:4.6cqw;line-height:1.2;margin:1.2cqw 0 1.6cqw;font-weight:800}
.sl-cover .m{font-size:1.9cqw;opacity:.92;line-height:1.6}
.sl-cover .bar{width:12cqw;height:.7cqw;background:#FFD403;border-radius:.3cqw;margin-top:2.6cqw}
.sl-cover .sl-ft{color:rgba(255,255,255,.7);border-color:rgba(255,255,255,.2)}
.sl-k{display:grid;grid-template-columns:repeat(3,1fr);gap:1.6cqw;flex:1;align-content:center}
.sl-k div{border-radius:1.2cqw;padding:1.8cqw 2cqw;background:#F3F6FA;border-left:.7cqw solid var(--c,#00264D)}
.sl-k small{display:block;font-size:1.45cqw;color:#5B6B7F}
.sl-k b{display:block;font-size:3.6cqw;line-height:1.15;color:#00264D;font-variant-numeric:tabular-nums}
.sl-k em{font-style:normal;font-size:1.3cqw;color:#5B6B7F}
.sl-two{display:grid;grid-template-columns:1.25fr 1fr;gap:2.4cqw;flex:1;min-height:0}
.sl-q{font-size:1.9cqw;line-height:1.6;color:#22324A;display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden}
.sl-mini{display:grid;gap:1.2cqw;align-content:center}
.sl-mini div{background:#00264D;color:#fff;border-radius:1cqw;padding:1.4cqw 1.8cqw}
.sl-mini small{display:block;font-size:1.3cqw;opacity:.8}
.sl-mini b{font-size:2.8cqw;color:#FFD403}
.sl-sus{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:1.6cqw;flex:1;align-content:start}
.sl-sus .c{border-radius:1.2cqw;overflow:hidden;border:.15cqw solid #E1E6EE;display:flex;flex-direction:column}
.sl-sus .t{background:var(--c);color:#fff;padding:1.4cqw;display:flex;gap:1.2cqw;align-items:center}
.sl-sus .av{width:6.4cqw;height:6.4cqw;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.2);font-size:2.6cqw;font-weight:800;flex:none}
.sl-sus .t b{font-size:1.7cqw;line-height:1.25}
.sl-sus .t small{display:block;font-size:1.15cqw;opacity:.9}
.sl-sus ul{margin:0;padding:1.2cqw 1.4cqw 1.2cqw 3cqw;font-size:1.35cqw;line-height:1.45}
.sl-bars{display:grid;gap:.8cqw;flex:1;align-content:center}
.sl-bars .r{display:grid;grid-template-columns:26cqw minmax(0,1fr) 15cqw;gap:1.4cqw;align-items:center;font-size:1.5cqw}
.sl-bars .r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-bars .r i{display:block;height:2.4cqw;border-radius:.5cqw;background:var(--c,#00264D);min-width:.4cqw}
.sl-bars .r b{text-align:right;font-variant-numeric:tabular-nums}
.sl-bars .r b small{display:block;font-weight:400;color:#5B6B7F;font-size:1.15cqw}
.sl-svg{width:100%;flex:1;min-height:0}
.sl-svg text{font-family:"Sarabun",sans-serif}
.sl-leg{display:flex;gap:2.4cqw;font-size:1.4cqw}
.sl-leg span::before{content:"";display:inline-block;width:1.4cqw;height:1.4cqw;border-radius:.3cqw;background:var(--c);margin-right:.6cqw;vertical-align:-.15cqw}
.sl-tbl{width:100%;border-collapse:collapse;font-size:1.5cqw}
.sl-tbl th{text-align:left;color:#5B6B7F;font-weight:700;border-bottom:.2cqw solid #00264D;padding:.6cqw .8cqw}
.sl-tbl td{border-bottom:.1cqw solid #E1E6EE;padding:.65cqw .8cqw}
.sl-tbl .r{text-align:right;font-variant-numeric:tabular-nums}
.sl-tl{position:relative;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:1cqw;flex:1;align-items:start;padding-top:4cqw}
.sl-tl::before{content:"";position:absolute;left:0;right:0;top:5.2cqw;height:.35cqw;background:#00264D;border-radius:.2cqw}
.sl-tl div{position:relative;padding-top:3.4cqw;font-size:1.3cqw;line-height:1.4}
.sl-tl div::before{content:"";position:absolute;top:.5cqw;left:0;width:1.8cqw;height:1.8cqw;border-radius:50%;background:#FFD403;border:.35cqw solid #00264D;box-sizing:border-box}
.sl-tl b{display:block;color:#00264D;font-size:1.4cqw}
.sl-tl small{display:block;color:#5B6B7F;font-size:1.15cqw;margin-top:.4cqw}
.sl-prog{display:flex;height:3.2cqw;border-radius:.8cqw;overflow:hidden}
.sl-prog i{display:grid;place-items:center;color:#fff;font-style:normal;font-size:1.3cqw;font-weight:700;background:var(--c)}
.sl-ul{margin:0;padding-left:2.6cqw;display:grid;gap:.7cqw}
.sl-ul li::marker{color:#C77700}
.sl-df{display:grid;gap:1.2cqw}
.sl-df div{display:grid;grid-template-columns:1fr 1fr;border-radius:1cqw;overflow:hidden;border:.15cqw solid #E1E6EE;font-size:1.4cqw;line-height:1.45}
.sl-df p{padding:1.1cqw 1.4cqw}
.sl-df p:first-child{background:#FFF4F4;border-right:.15cqw solid #E1E6EE}
.sl-df p:last-child{background:#F1F6FF}
.sl-df b{display:block;font-size:1.15cqw;color:#5B6B7F}
.sl-img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}
.sl-nav{display:flex;gap:8px;justify-content:center;align-items:center;flex-wrap:wrap}
.sl-nav .pg{min-width:5em;text-align:center;font-weight:700;color:var(--nv)}
.sl-th{display:grid;grid-auto-flow:column;grid-auto-columns:140px;gap:8px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:thin}
.sl-th button{padding:0;border:2px solid transparent;border-radius:8px;background:none;cursor:pointer;text-align:left}
.sl-th button[aria-current=true]{border-color:#FFD403}
.sl-th .sl-f{pointer-events:none;box-shadow:none;border-radius:6px}
.sl-th small{display:block;font-size:.72rem;color:var(--mut);padding:2px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sl-all{display:grid;gap:18px}
.sl-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:6px}
.sl-pick label{display:flex;gap:8px;align-items:center;min-height:40px;padding:4px 10px;border:1px solid var(--line);border-radius:10px}
.sl-my{display:grid;gap:8px}
.sl-my input,.sl-my textarea{width:100%;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font:inherit;font-size:16px}
.sl-my textarea{min-height:120px}
@page slide{size:297mm 167.06mm;margin:0}
@media print{body.sl-print #app>*:not(#col),body.sl-print #col>*:not(#main),body.sl-print .rp-hide{display:none!important}
  body.sl-print #main{padding:0;max-width:none}body.sl-print .card{border:0;box-shadow:none;padding:0}
  body.sl-print .sl-all{gap:0}body.sl-print .sl-f{break-after:page;border:0;border-radius:0;box-shadow:none;width:297mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}body.sl-print .sl-f:last-child{break-after:auto}}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const ST = Object.assign({ mode: innerWidth < 700 ? "all" : "one", k: 0, off: [], deck: "auto" }, LS.get("cib_sl", {}));
  const save = () => LS.set("cib_sl", ST);
  let MY = [], UP = [];
  const URLS = new Map();
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0.0");
  const short = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const dFull = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? `${+m[3]} ${TH_MF[m[2] - 1]} ${+m[1] + 543}` : ""; };
  const ENDC = (k) => /เงินสด/.test(k) ? "#C77700" : /ค้าง/.test(k) ? "#9AA8BA" : /นอกคดี|ภายนอก/.test(k) ? "#8E2A23" : "#00264D";

  /* ---------- สไลด์อัตโนมัติ ---------- */
  function build() {
    const X = window.RPT_FACTS ? RPT_FACTS() : null, B = DB.brief || {};
    const cashV = X ? ((X.ends.find((e) => e[0] === "ถอนเป็นเงินสด") || [0, 0])[1]) : 0;
    const seized = DB.assets.filter((g) => /ยึด|อายัด/.test(g.status || "")), seizedV = seized.reduce((s, g) => s + (+g.value || 0), 0);
    const S = [];
    S.push({ id: "cover", t: "ปก", cover: 1, h: `<div class="k">สรุปผลการสืบสวน</div><h1>${esc(DB.case || "คดี")}</h1><div class="m">${esc([DB.caseNo, DB.unit].filter(Boolean).join(" · "))}<br>ข้อมูล ณ วันที่ ${esc(dFull(todayStr()))}${DB.sample ? "<br>ข้อมูลสมมติเพื่อทดลองระบบ" : ""}</div><div class="bar"></div>` });
    if (X) {
      S.push({ id: "brief", t: "ภาพรวมคดี", h: `<div class="sl-two"><p class="sl-q">${esc(B.facts || DB.summary || "")}</p><div class="sl-mini"><div><small>เงินที่ผู้เสียหายโอนเข้า</small><b>${esc(fmtK(X.fs))} บาท</b></div><div><small>ผู้โอนเงิน</small><b>${fmt0(X.don.length)} ราย</b></div><div><small>ใช้ช่วยเหลือจริง</small><b>${pct(X.help, X.fs)}%</b></div></div></div>` });
      S.push({ id: "kpi", t: "ตัวเลขสำคัญ", h: `<div class="sl-k">
        <div style="--c:#1565C0"><small>เงินที่ผู้เสียหายโอนเข้า</small><b>${fmt0(X.fs)}</b><em>บาท · ${fmt0(X.F.length)} กรรมฉ้อโกง</em></div>
        <div style="--c:#6A1B9A"><small>ผู้โอนเงิน (ผู้เสียหาย)</small><b>${fmt0(X.don.length)}</b><em>ราย</em></div>
        <div style="--c:#C62828"><small>เงินที่ออกจากบัญชีต้นทาง</small><b>${fmt0(X.ls)}</b><em>บาท · ${fmt0(X.A.length)} รายการ</em></div>
        <div style="--c:#C77700"><small>ไล่แล้วไปจบเป็นเงินสด</small><b>${fmt0(cashV)}</b><em>บาท · ร้อยละ ${pct(cashV, X.ls)} ของเงินออก</em></div>
        <div style="--c:#2E7D32"><small>ใช้ช่วยเหลือ / คืนผู้บริจาคจริง</small><b>${fmt0(X.help)}</b><em>บาท · ร้อยละ ${pct(X.help, X.fs)}</em></div>
        <div style="--c:#00264D"><small>ทรัพย์สินที่ยึด / อายัด</small><b>${fmt0(seizedV)}</b><em>บาท · ${fmt0(seized.length)} รายการ</em></div></div>` });
    }
    const sus = [...new Set([...DB.persons.filter((p) => p.role === "ผู้ต้องหา").map((p) => p.id), ...DB.charges.map((c) => c.person)])].filter((id) => DB.P.get(id));
    if (sus.length) S.push({ id: "sus", t: "ผู้ต้องหาและข้อหา", h: `<div class="sl-sus" style="grid-template-columns:repeat(${Math.min(sus.length, 4)},minmax(0,1fr))">${sus.slice(0, 8).map((id, i) => { const p = DB.P.get(id); return `<div class="c" style="--c:${perColor(id)}"><div class="t">${faceHTML(p, "av")}<div><small>ผู้ต้องหาที่ ${i + 1}</small><b>${esc(p.name)}</b></div></div><ul>${DB.charges.filter((c) => c.person === id).map((c) => `<li>${esc(c.charge)} <span style="color:#5B6B7F">(${esc(c.status || "")})</span></li>`).join("") || "<li>อยู่ระหว่างพิจารณา</li>"}</ul></div>`; }).join("")}</div>` });
    if (X && X.ends.length) { const mx = X.ends[0][1]; S.push({ id: "ends", t: "เงินไปจบที่ไหน", h: `<p style="color:#5B6B7F">ไล่เงิน ${fmt0(X.ls)} บาทที่ออกจากบัญชีต้นทาง ตามสัดส่วนในแต่ละบัญชีตามลำดับเวลา</p><div class="sl-bars">${X.ends.slice(0, 7).map(([k, v]) => `<div class="r"><span title="${esc(k)}">${esc(short(k, 34))}</span><i style="width:${(v / mx) * 100}%;--c:${ENDC(k)}"></i><b>${fmtK(v)}<small>ร้อยละ ${pct(v, X.ls)}</small></b></div>`).join("")}</div>` }); }
    if (X && X.mo.length) {
      const out = new Map(); X.A.forEach((a) => { const k = a.t.dt.slice(0, 7); out.set(k, (out.get(k) || 0) + a.amt); });
      const ks = [...new Set([...X.mo.map((m) => m[0]), ...out.keys()])].sort(), mI = new Map(X.mo), mx = Math.max(1, ...ks.map((k) => Math.max((mI.get(k) || {}).v || 0, out.get(k) || 0)));
      const W = 1000, H = 400, L = 70, bw = (W - L - 10) / ks.length, h = (v) => (v / mx) * (H - 60);
      const grid = [0, .25, .5, .75, 1].map((f) => `<line x1="${L}" x2="${W}" y1="${H - 30 - f * (H - 60)}" y2="${H - 30 - f * (H - 60)}" stroke="#E1E6EE"/><text x="${L - 8}" y="${H - 26 - f * (H - 60)}" text-anchor="end" font-size="15" fill="#6A7A90">${esc(fmtK(mx * f))}</text>`).join("");
      const bars = ks.map((k, i) => { const x = L + i * bw, a = (mI.get(k) || {}).v || 0, b = out.get(k) || 0, w = Math.min(34, bw / 2 - 6); return `<rect x="${x + bw / 2 - w - 2}" y="${H - 30 - h(a)}" width="${w}" height="${h(a)}" rx="3" fill="#1565C0"><title>${esc(mTh(k))} เข้า ${fmtB(a)}</title></rect><rect x="${x + bw / 2 + 2}" y="${H - 30 - h(b)}" width="${w}" height="${h(b)}" rx="3" fill="#C62828"><title>${esc(mTh(k))} ออก ${fmtB(b)}</title></rect><text x="${x + bw / 2}" y="${H - 6}" text-anchor="middle" font-size="16" fill="#22324A">${esc(mTh(k))}</text>`; }).join("");
      S.push({ id: "month", t: "เงินเข้า-ออกรายเดือน", h: `<div class="sl-leg"><span style="--c:#1565C0">เงินที่ผู้เสียหายโอนเข้า</span><span style="--c:#C62828">เงินที่ออกจากบัญชีต้นทาง</span></div><svg class="sl-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="กราฟเงินเข้า-ออกรายเดือน">${grid}${bars}</svg>` });
    }
    if (X && X.rcp.length) S.push({ id: "rcp", t: "ผู้รับเงินหลักจากบัญชีต้นทาง", h: `<table class="sl-tbl"><tr><th>ผู้รับ / ช่องทาง</th><th class="r">รายการ</th><th class="r">จำนวนเงิน (บาท)</th><th class="r">ร้อยละ</th></tr>${X.rcp.slice(0, 9).map(([k, r]) => `<tr><td>${esc(short(k, 56))}</td><td class="r">${fmt0(r.n)}</td><td class="r">${fmtB(r.v)}</td><td class="r">${pct(r.v, X.ls)}</td></tr>`).join("")}</table>` });
    const ev = [...DB.events].sort((a, b) => (a.dt < b.dt ? -1 : 1)), pick = ev.length > 8 ? ev.filter((e, i) => i % Math.ceil(ev.length / 8) === 0 || i === ev.length - 1).slice(-8) : ev;
    if (pick.length) S.push({ id: "time", t: "ลำดับเหตุการณ์สำคัญ", h: `<div class="sl-tl">${pick.map((e) => `<div><b>${esc(dTh(e.dt))}</b>${esc(short(e.title, 70))}${e.tag ? `<small>${esc(e.tag)}</small>` : ""}</div>`).join("")}</div>` });
    if (DB.assets.length || DB.search.length) S.push({ id: "assets", t: "ทรัพย์สินและการตรวจค้น", h: `<table class="sl-tbl"><tr><th>ทรัพย์สิน</th><th>ผู้ถือครอง</th><th class="r">มูลค่า (บาท)</th><th>สถานะ</th></tr>${DB.assets.map((g) => `<tr><td>${esc(short(g.name, 44))}</td><td>${esc((DB.P.get(g.owner) || {}).name || "")}</td><td class="r">${fmtB(g.value)}</td><td>${esc(g.status || "")}</td></tr>`).join("")}</table>${DB.search.length ? `<p>ตรวจค้น ${fmt0(DB.search.length)} ครั้ง : ${DB.search.map((s) => `${esc(dTh(s.date))} ${esc(short(s.place, 30))} (${esc(s.status || "")})`).join(" · ")}</p>` : ""}` });
    if (DB.issues.length) { const C = { "เสร็จแล้ว": "#2E7D32", "กำลังดำเนินการ": "#1565C0", "ติดปัญหา": "#C62828", "ยังไม่เริ่ม": "#9AA8BA" }, cnt = new Map(); DB.issues.forEach((i) => cnt.set(i.status, (cnt.get(i.status) || 0) + 1));
      S.push({ id: "iss", t: "ความคืบหน้าประเด็นนำสืบ", h: `<div class="sl-prog">${[...cnt].map(([s, n]) => `<i style="flex:${n};--c:${C[s] || "#5B6B7F"}">${esc(s)} ${n}</i>`).join("")}</div><ul class="sl-ul">${DB.issues.filter((i) => i.status !== "เสร็จแล้ว").slice(0, 7).map((i) => `<li><b>${esc(i.title)}</b> <span style="color:${C[i.status] || "#5B6B7F"}">· ${esc(i.status)}</span>${i.due ? ` <span style="color:#5B6B7F">กำหนด ${esc(dTh(i.due))}</span>` : ""}</li>`).join("")}</ul>` }); }
    const D = EDITS.merge("def", DB.defences);
    if (D.length) S.push({ id: "def", t: "ข้อต่อสู้ที่คาดหมายและข้อหักล้าง", h: `<div class="sl-df">${D.slice(0, 4).map((d) => `<div><p><b>ข้อต่อสู้ · ${esc((DB.P.get(d.person) || {}).name || "")}</b>${esc(short(d.claim, 120))}</p><p><b>ข้อหักล้าง</b>${esc(short(d.counter || "อยู่ระหว่างรวบรวม", 150))}</p></div>`).join("")}</div>` });
    const up = DB.wit.filter((w) => w.date && w.date >= todayStr() && !/สอบแล้ว/.test(w.status)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const wait = EDITS.merge("reg", DB.reg).filter((r) => r.dir === "ออก" && /รอ/.test(r.status || ""));
    S.push({ id: "next", t: "สิ่งที่จะดำเนินการต่อ", h: `<div class="sl-two"><div><ul class="sl-ul">${(B.next || []).map((x) => `<li>${esc(x)}</li>`).join("") || "<li>-</li>"}</ul></div><div class="sl-mini">${up.slice(0, 3).map((w) => `<div><small>นัดสอบปากคำ ${esc(dTh(w.date))}${w.time ? " " + esc(w.time) + " น." : ""}</small><b style="font-size:1.9cqw">${esc((DB.P.get(w.person) || {}).name || w.name || "")}</b></div>`).join("")}${wait.length ? `<div><small>หนังสือรอตอบกลับ</small><b>${fmt0(wait.length)} ฉบับ</b></div>` : ""}</div></div>` });
    MY.forEach((m) => S.push({ id: m.id, t: m.title, my: 1, h: `<ul class="sl-ul" style="font-size:2cqw">${String(m.body || "").split(/\n+/).filter((x) => x.trim()).map((x) => `<li>${esc(x.replace(/^[-•*]\s*/, ""))}</li>`).join("")}</ul>` }));
    return S;
  }
  const slideHTML = (s, i, n) => s.img ? `<div class="sl-f"><img class="sl-img" src="${s.img}" alt="${esc(s.t)}"></div>`
    : `<div class="sl-f ${s.cover ? "sl-cover" : ""}" role="group" aria-roledescription="สไลด์" aria-label="${esc(s.t)}"><span class="sl-cls">ลับ</span><div class="sl-in">${s.cover ? "" : `<div class="sl-h"><h2>${esc(s.t)}</h2></div>`}<div class="sl-b">${s.h}</div></div><div class="sl-ft"><span>${esc(short(DB.case || "", 60))}</span><span>${i + 1} / ${n}</span></div></div>`;

  async function upDeck() {
    const L = DB.files.filter((f) => f.kind === "img" && /สไลด์/.test(f.cat || "")).sort((a, b) => (a.title < b.title ? -1 : 1));
    const out = [];
    for (const f of L) { if (!URLS.has(f.id)) { try { URLS.set(f.id, URL.createObjectURL(await loadFile(f))); } catch (e) { URLS.set(f.id, f.thumb || ""); } } out.push({ id: f.id, t: f.title, img: URLS.get(f.id) }); }
    return out;
  }

  async function page(el) {
    MY = await SEAL.get("slides_my", []);
    const hasUp = DB.files.some((f) => f.kind === "img" && /สไลด์/.test(f.cat || ""));
    if (!hasUp) ST.deck = "auto";
    const ALL = ST.deck === "up" ? (UP = await upDeck()) : build(), off = new Set(ST.deck === "auto" ? ST.off : []), S = ALL.filter((s) => !off.has(s.id));
    if (ST.k >= S.length) ST.k = Math.max(0, S.length - 1);
    el.innerHTML = `<div class="grid"><div class="an-hd rp-hide"><h1>สไลด์นำเสนอ</h1><p>สไลด์ชี้แจงผู้บังคับบัญชา ตัวเลขดึงจากข้อมูลล่าสุดทุกครั้งที่เปิด · นำเสนอเต็มจอได้ · พิมพ์เป็น PDF แผ่นละหน้า</p></div>
      <section class="card" style="display:grid;gap:12px"><div class="sl-tb rp-hide"><div class="g">
        ${hasUp ? `<select id="slDeck" aria-label="ชุดสไลด์"><option value="auto" ${ST.deck === "auto" ? "selected" : ""}>สไลด์จากข้อมูลคดี</option><option value="up" ${ST.deck === "up" ? "selected" : ""}>สไลด์ที่อัปโหลด (${DB.files.filter((f) => f.kind === "img" && /สไลด์/.test(f.cat || "")).length} แผ่น)</option></select>` : ""}
        <button type="button" class="btn ${ST.mode === "one" ? "pri" : ""}" data-sm="one">ทีละแผ่น</button><button type="button" class="btn ${ST.mode === "all" ? "pri" : ""}" data-sm="all">ดูทั้งหมด</button></div>
        <div class="g">${ST.deck === "auto" ? `<button type="button" class="btn" id="slPick">เลือกแผ่น (${S.length}/${ALL.length})</button><button type="button" class="btn" id="slMy">เพิ่มสไลด์ข้อความ</button>` : ""}<button type="button" class="btn" id="slFs">${ic("chart", 18)} นำเสนอเต็มจอ</button><button type="button" class="btn" id="slPr">พิมพ์ / PDF</button><button type="button" class="btn" id="slLk">คัดลอกลิงก์</button></div></div>
        <div id="slV"></div></section></div>`;
    const V = $("#slV", el);
    const one = () => {
      V.innerHTML = `<div class="sl-stage" id="slStage" tabindex="-1">${S.length ? slideHTML(S[ST.k], ST.k, S.length) : `<p class="muted">ไม่มีสไลด์ที่เลือกไว้</p>`}
        <div class="sl-nav"><button type="button" class="btn" id="slP" aria-label="แผ่นก่อนหน้า">‹ ก่อนหน้า</button><span class="pg" aria-live="polite">${ST.k + 1} / ${S.length}</span><button type="button" class="btn pri" id="slN" aria-label="แผ่นถัดไป">ถัดไป ›</button></div></div>
        <div class="sl-th rp-hide" role="list">${S.map((s, i) => `<button type="button" role="listitem" data-sk="${i}" aria-current="${i === ST.k}" aria-label="ไปแผ่นที่ ${i + 1} ${esc(s.t)}">${slideHTML(s, i, S.length)}<small>${i + 1}. ${esc(s.t)}</small></button>`).join("")}</div>`;
      $("#slP", V).onclick = () => step(-1); $("#slN", V).onclick = () => step(1);
      const cur = $(`[data-sk="${ST.k}"]`, V); if (cur) cur.scrollIntoView({ block: "nearest", inline: "center" });
      const st = $("#slStage", V); let x0 = null;
      st.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
      st.addEventListener("touchend", (e) => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1); });
    };
    const step = (d) => { const k = Math.min(S.length - 1, Math.max(0, ST.k + d)); if (k === ST.k) return; ST.k = k; save(); const fs = document.fullscreenElement; if (fs) { fs.querySelector(".sl-f").outerHTML = slideHTML(S[ST.k], ST.k, S.length); fs.querySelector(".pg").textContent = `${ST.k + 1} / ${S.length}`; $$("[data-sk]", V).forEach((b) => b.setAttribute("aria-current", String(+b.dataset.sk === ST.k))); } else one(); };
    const all = () => { V.innerHTML = `<div class="sl-all">${S.map((s, i) => slideHTML(s, i, S.length)).join("")}</div>`; };
    const show = () => (ST.mode === "one" ? one() : all());
    show();
    el.onclick = async (e) => {
      const m = e.target.closest("[data-sm]"); if (m) { ST.mode = m.dataset.sm; save(); return page(el); }
      const k = e.target.closest("[data-sk]"); if (k) { ST.k = +k.dataset.sk; save(); return one(); }
    };
    if ($("#slDeck", el)) $("#slDeck", el).onchange = (e) => { ST.deck = e.target.value; ST.k = 0; save(); page(el); };
    $("#slFs", el).onclick = async () => { if (ST.mode !== "one") { ST.mode = "one"; save(); await page(el); } const st = $("#slStage", el); try { await st.requestFullscreen(); st.focus(); } catch (e) { toast("เบราว์เซอร์นี้ไม่รองรับเต็มจอ"); } };
    $("#slPr", el).onclick = () => { if (ST.mode !== "all") all(); document.body.classList.add("sl-print"); setTimeout(() => { try { window.print(); } catch (e) { } setTimeout(() => { document.body.classList.remove("sl-print"); show(); }, 400); }, 120); };
    $("#slLk", el).onclick = () => copyText(location.href.split("#")[0] + "#slides", "คัดลอกลิงก์แล้ว (ผู้เปิดต้องเข้าระบบด้วยรหัสผ่านก่อน)");
    if ($("#slPick", el)) $("#slPick", el).onclick = () => {
      openModal("เลือกแผ่นที่จะแสดง", `<div class="sl-pick">${ALL.map((s, i) => `<label><input type="checkbox" data-so="${esc(s.id)}" ${off.has(s.id) ? "" : "checked"}> ${i + 1}. ${esc(s.t)}</label>`).join("")}</div><p style="text-align:right;margin:14px 0 0"><button type="button" class="btn pri" id="slOk">ตกลง</button></p>`, "sm");
      $("#slOk").onclick = () => { ST.off = $$("[data-so]").filter((c) => !c.checked).map((c) => c.dataset.so); ST.k = 0; save(); closeModal(); page(el); };
    };
    if ($("#slMy", el)) $("#slMy", el).onclick = () => myForm(el);
  }
  function myForm(el) {
    openModal("สไลด์ข้อความที่เพิ่มเอง", `<div class="sl-my">${MY.map((m, i) => `<div class="card" style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:10px 14px"><b>${esc(m.title)}</b><span><button type="button" class="btn" data-me="${i}">แก้</button> <button type="button" class="btn red" data-md="${i}">ลบ</button></span></div>`).join("")}
      <form id="myF" class="sl-my"><input type="hidden" name="i" value=""><label>หัวข้อ<input name="title" required maxlength="80"></label><label>ข้อความ (บรรทัดละหนึ่งหัวข้อย่อย)<textarea name="body" required></textarea></label>
      <p class="muted" style="margin:0;font-size:.85rem">เก็บในเครื่องนี้แบบเข้ารหัส แสดงต่อท้ายชุดสไลด์</p><div><button class="btn pri" type="submit">บันทึกสไลด์</button></div></form></div>`);
    const F = $("#myF");
    $("#mBody").onclick = async (e) => {
      const ed = e.target.closest("[data-me]"), dl = e.target.closest("[data-md]");
      if (ed) { const m = MY[+ed.dataset.me]; F.i.value = ed.dataset.me; F.title.value = m.title; F.body.value = m.body; F.title.focus(); }
      if (dl) { MY.splice(+dl.dataset.md, 1); await SEAL.put("slides_my", MY); myForm(el); page(el); }
    };
    F.onsubmit = async (e) => { e.preventDefault(); const o = { id: "my" + Date.now().toString(36), title: F.title.value.trim(), body: F.body.value }; if (F.i.value !== "") { o.id = MY[+F.i.value].id; MY[+F.i.value] = o; } else MY.push(o); await SEAL.put("slides_my", MY); closeModal(); toast("บันทึกสไลด์แล้ว"); page(el); };
  }
  /* แป้นพิมพ์ : ซ้าย-ขวา / PageUp-PageDown / Space เมื่ออยู่หน้าสไลด์ */
  document.addEventListener("keydown", (e) => {
    if (TAB !== "slides" || ST.mode !== "one" || e.target.closest("input,textarea,select,[contenteditable=true]") || !$("#modal").hidden) return;
    const d = { ArrowRight: 1, PageDown: 1, " ": 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); (d > 0 ? $("#slN") : $("#slP"))?.click();
  });
  reg("slides", { render: (el) => page(el) });
})();
