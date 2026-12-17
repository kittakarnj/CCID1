/* เมนู สถิติบัญชีรับบริจาค (over) และ กระทบยอด (recon)
   สถิติ : ใช้บัญชีต้นทางและเกณฑ์เงินจากผู้เสียหายชุดเดียวกับไล่เงินเรียงกรรม (ACTS_ENGINE) จึงตรงกันทุกหน้า
     รอบเปิดรับบริจาค = DB.camp [{ name, from, to }] ; ไม่มี = หาอัตโนมัติจากช่วงที่มีเงินเข้าถี่ (วันละ ≥ 3 รายการ ห่างกันไม่เกิน 7 วัน)
   กระทบยอด : ตรวจยอดยกมา + เข้า − ออก = ยอดยกไป · ยอดคงเหลือต่อเนื่องทุกบรรทัด (หาหน้า statement ที่ขาด)
     · จับคู่รายการโอนระหว่างบัญชีที่มี statement ทั้งสองฝั่ง · ผู้รับเงินที่ออกนอกเครือข่ายตามประเภท + ลำดับความสำคัญ */
"use strict";
(() => {
  const CSS = `
.ov-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);border-radius:var(--r);overflow:hidden;background:#1B5E3B;color:#fff}
.ov-hero>div{padding:20px 22px}
.ov-hero small{color:#CFE6D8}
.ov-hero .big{font-size:clamp(2rem,5vw,3.2rem);font-weight:800;line-height:1;color:#FFD403}
.ov-hero .g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;background:#174F32}
.ov-hero .g b{display:block;font-size:1.35rem}
@media (max-width:700px){.ov-hero{grid-template-columns:minmax(0,1fr)}}
.ovd{display:block;width:100%;height:210px}
.ovd text{font-family:inherit}
.cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px}
.cmp article{border:1px solid var(--line);border-radius:var(--r);padding:16px 18px;background:var(--card);display:grid;gap:10px}
.cmp h3{margin:0;font-size:1.1rem;color:var(--nv)}
.cmp .n4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.cmp .n4 small{display:block;color:var(--mut);font-size:.78rem}
.cmp .n4 b{font-size:1.1rem}
@media (max-width:600px){.cmp .n4{grid-template-columns:repeat(2,minmax(0,1fr))}}
.stk2{display:flex;height:22px;border-radius:6px;overflow:hidden;background:var(--soft)}
.stk2 i{display:block;height:100%}
.lg2{display:grid;gap:4px;font-size:.88rem}
.lg2 span{display:grid;grid-template-columns:12px minmax(0,1fr) auto auto;gap:8px;align-items:center}
.lg2 span::before{content:"";width:12px;height:12px;border-radius:3px;background:var(--c)}
.lg2 em{font-style:normal;color:var(--mut);min-width:3em;text-align:right}
.help{padding:10px 14px;border-radius:10px;background:light-dark(#E8F5EC,#13301F);color:light-dark(#14532D,#A7E3BC)}
.bins{display:grid;gap:8px}
.bins div{display:grid;grid-template-columns:9em minmax(0,1fr) 5em 8em;gap:10px;align-items:center;font-size:.9rem}
.bins i{display:block;height:14px;border-radius:4px;background:#1B7A4A}
@media (max-width:600px){.bins div{grid-template-columns:7em minmax(0,1fr) 3.5em}.bins div span:last-child{display:none}}
.okc{display:inline-flex;align-items:center;gap:6px;padding:1px 10px;border-radius:20px;font-weight:700;font-size:.82rem}
.okc.y{background:light-dark(#E8F5EC,#13301F);color:light-dark(#1B7A4A,#7BD69A)}
.okc.n{background:light-dark(#FDECEA,#3A1513);color:light-dark(#B3261E,#FF8A80)}
.prio{display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--c);color:#fff;font-weight:800}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const ms = (s) => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10));
  const addD = (d, n) => { const x = new Date(ms(d) + n * 864e5); return x.toISOString().slice(0, 10); };

  /* ประเภทปลายทางของเงิน (ใช้ร่วม 2 เมนู) + ลำดับความสำคัญในการสืบต่อ */
  const CATS = [
    ["บัญชีม้า", "#E65100", 1, "ขอ statement / สอบผู้ถือบัญชี / ตรวจการเปิดบัญชี"],
    ["บัญชีนอกคดีของบุคคลในคดี", "#6A1B9A", 1, "ขอ statement เพิ่ม (ชื่อตรงกับบุคคลในคดี)"],
    ["ซื้อทรัพย์สิน / ใช้จ่าย", "#9E7C00", 2, "ตรวจทรัพย์สิน เตรียมยึดอายัด"],
    ["ถอนเงินสด", "#C77700", 2, "ขอภาพกล้องวงจรปิด ตรวจผู้ถอน"],
    ["บัญชีผู้ต้องหา", "#C62828", 3, "ใช้เป็นพยานหลักฐานการรับประโยชน์"],
    ["เครือญาติ", "#00838F", 3, "สอบปากคำ ตรวจการรับประโยชน์"],
    ["นิติบุคคล", "#5D4037", 3, "ตรวจกรรมการ / ผู้รับประโยชน์ของนิติบุคคล"],
    ["ช่วยเหลือจริง / การกุศล", "#1B7A4A", 4, "ใช้หักล้างข้อต่อสู้ว่าได้นำเงินไปช่วยเหลือแล้ว"],
    ["ยังค้างในบัญชี", "#9AA8BA", 4, "อายัดบัญชีที่ยังมีเงินคงเหลือ"],
    ["ปลายทางภายนอกอื่น", "#8E2A23", 3, "ตรวจตัวตนผู้รับ"]
  ];
  const CC = Object.fromEntries(CATS.map((c) => [c[0], c]));
  function catOf(key) {
    if (key === "cash") return "ถอนเงินสด";
    if (key.startsWith("stay")) return "ยังค้างในบัญชี";
    if (key.startsWith("p:")) return "บัญชีนอกคดีของบุคคลในคดี";
    if (/^x:(CARD|.*บัตรเครดิต|.*ชำระบัตร)/i.test(key)) return "ซื้อทรัพย์สิน / ใช้จ่าย";
    if (key.startsWith("a:")) { const a = DB.A.get(key.slice(2)); if (!a) return "ปลายทางภายนอกอื่น"; const g = a.group || "", p = a.owner && DB.P.get(a.owner);
      if (/ช่วยเหลือ|กุศล/.test(g)) return "ช่วยเหลือจริง / การกุศล"; if (/ใช้จ่าย|ทรัพย์/.test(g)) return "ซื้อทรัพย์สิน / ใช้จ่าย"; if (/ม้า/.test(g)) return "บัญชีม้า"; if (/ญาติ/.test(g)) return "เครือญาติ"; if (/นิติ/.test(g) || (p && p.role === "นิติบุคคล")) return "นิติบุคคล"; if (p && p.role === "ผู้ต้องหา") return "บัญชีผู้ต้องหา"; return "ปลายทางภายนอกอื่น"; }
    return "ปลายทางภายนอกอื่น";
  }
  const stack = (M, tot) => { const L = [...M].filter(([, v]) => v > 0.5).sort((a, b) => b[1] - a[1]); return `<div class="stk2" role="img" aria-label="สัดส่วนปลายทาง">${L.map(([k, v]) => `<i style="width:${(v / tot) * 100}%;background:${CC[k][1]}" title="${esc(k)} ${fmtB(v)}"></i>`).join("")}</div><div class="lg2">${L.map(([k, v]) => `<span style="--c:${CC[k][1]}">${esc(k)}<b class="num">${fmtB(v)}</b><em>${((v / tot) * 100).toFixed(1)}%</em></span>`).join("")}</div>`; };

  /* =====================================================
     สถิติบัญชีรับบริจาค
     ===================================================== */
  function camps(D) {
    if ((DB.camp || []).length) return DB.camp.map((c) => ({ name: c.name, from: c.from, to: c.to }));
    const day = new Map(); D.forEach((t) => { const d = t.dt.slice(0, 10); day.set(d, (day.get(d) || 0) + 1); });
    const hot = [...day].filter(([, n]) => n >= 3).map(([d]) => d).sort(), out = [];
    hot.forEach((d) => { const l = out[out.length - 1]; if (l && ms(d) - ms(l.to) <= 7 * 864e5) l.to = d; else out.push({ from: d, to: d }); });
    return out.filter((c) => ms(c.to) - ms(c.from) >= 4 * 864e5).map((c, i) => Object.assign(c, { name: `รอบที่ ${i + 1} (หาอัตโนมัติ)` }));
  }
  function overPage(el) {
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null;
    if (!E || !E.C.src.length) { el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;color:var(--nv)">สถิติบัญชีรับบริจาค</h1></div><div class="card empty">ยังไม่ได้กำหนดบัญชีต้นทาง — ตั้งค่าในเมนู ไล่เงินเรียงกรรม › เลือกกรรม</div></div>`; return; }
    const D = E.fraud.flatMap((f) => f.ids.map((id) => DB.T.get(id))).sort((a, b) => (a.dt < b.dt ? -1 : 1));
    const tot = D.reduce((s, t) => s + t.amt, 0), donors = new Set(D.map((t) => String(t.cpNo || "").replace(/\D/g, "") || nameKey(t.cpName))), C = camps(D);
    const day = new Map(); D.forEach((t) => { const d = t.dt.slice(0, 10); if (!day.has(d)) day.set(d, { v: 0, n: 0 }); const x = day.get(d); x.v += t.amt; x.n++; });
    const top = [...day].sort((a, b) => b[1].v - a[1].v)[0], amts = D.map((t) => t.amt).sort((a, b) => a - b), med = amts.length ? amts[Math.floor(amts.length / 2)] : 0;
    /* แต่ละรอบ : เงินเข้า ผู้บริจาค + กรรมที่เกิดตั้งแต่เริ่มรอบจนก่อนรอบถัดไป ไปจบที่ใด + เงินที่ถึงการช่วยเหลือจริง */
    const CR = C.map((c, i) => {
      const end = C[i + 1] ? addD(C[i + 1].from, -1) : "9999-12-31", inW = (d) => d.slice(0, 10) >= c.from && d.slice(0, 10) <= end;
      const L = D.filter((t) => t.dt.slice(0, 10) >= c.from && t.dt.slice(0, 10) <= c.to), v = L.reduce((s, t) => s + t.amt, 0);
      const ends = new Map(), acts = E.acts.filter((a) => inW(a.t.dt)); acts.forEach((a) => a.endL.forEach((e) => { const k = catOf(e.k); ends.set(k, (ends.get(k) || 0) + e.v); }));
      const help = E.skip.filter((x) => inW(x.t.dt) && /กลุ่ม/.test(x.why)).reduce((s, x) => s - x.t.amt, 0); if (help) ends.set("ช่วยเหลือจริง / การกุศล", (ends.get("ช่วยเหลือจริง / การกุศล") || 0) + help);
      return { c, L, v, donors: new Set(L.map((t) => String(t.cpNo || "").replace(/\D/g, "") || nameKey(t.cpName))).size, ends, out: [...ends.values()].reduce((s, x) => s + x, 0), help, acts: acts.length, end };
    });
    const bins = [[0, 100], [100, 500], [500, 1000], [1000, 5000], [5000, 10000], [10000, Infinity]].map(([a, b]) => { const L = D.filter((t) => t.amt >= a && t.amt < b); return { lab: b === Infinity ? `${fmt0(a)} ขึ้นไป` : `${fmt0(a)}–${fmt0(b - 1)}`, n: L.length, v: L.reduce((s, t) => s + t.amt, 0) }; });
    const bm = Math.max(1, ...bins.map((b) => b.n));
    const FW = new Map(); E.fraud.forEach((f) => f.ids.forEach((id) => FW.set(id, f.wit)));
    const byDon = new Map(); D.forEach((t) => { const k = String(t.cpNo || "").replace(/\D/g, "") + "|" + nameKey(t.cpName); if (!byDon.has(k)) byDon.set(k, { name: t.cpName || t.cpNo, bank: t.cpBank, no: t.cpNo, v: 0, n: 0, wit: FW.get(t.id) }); const x = byDon.get(k); x.v += t.amt; x.n++; });
    const TD = [...byDon.values()].sort((a, b) => b.v - a.v).slice(0, 15);
    const helpAll = CR.reduce((s, r) => s + r.help, 0);
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">สถิติบัญชีรับบริจาค</h1><p class="muted" style="margin:.35em 0 0">${E.C.src.map((id) => esc(accName(DB.A.get(id)) + " " + DB.A.get(id).bank)).join(" · ")} · ${C.length ? `${C.length} รอบเปิดรับบริจาค${(DB.camp || []).length ? "" : " (หาอัตโนมัติจากช่วงที่มีเงินเข้าถี่)"}` : "ไม่พบรอบเปิดรับบริจาค"}</p></div>
      <div class="ov-hero"><div><small>เงินบริจาคเข้าจริงทั้งหมด</small><div class="big num">${fmtB(tot)}</div><p style="margin:.5em 0 0">ถึงการช่วยเหลือจริงเพียง <b style="color:#FFD403">${fmtB(helpAll)}</b> บาท (${tot ? ((helpAll / tot) * 100).toFixed(1) : 0}%)</p></div>
        <div class="g"><div><small>ผู้บริจาค (ไม่ซ้ำ)</small><b class="num">${fmt0(donors.size)} ราย</b></div><div><small>รายการโอน</small><b class="num">${fmt0(D.length)}</b></div><div><small>เฉลี่ย / ค่ากลางต่อรายการ</small><b class="num">${fmt0(tot / (D.length || 1))} / ${fmt0(med)}</b></div><div><small>วันที่รับมากที่สุด</small><b>${top ? esc(dTh(top[0])) : "-"}</b><small>${top ? fmtB(top[1].v) + " บาท · " + top[1].n + " รายการ" : ""}</small></div></div></div>
      <section class="card"><h2>เงินบริจาครายวัน<small>แถบพื้นหลัง = รอบเปิดรับบริจาค</small></h2><svg class="ovd" id="ovD" role="img" aria-label="เงินบริจาครายวัน"></svg></section>
      <section class="card"><h2>เงินแต่ละรอบไปจบที่ใด<small>ไล่ตามสัดส่วน ตั้งแต่เริ่มรอบจนก่อนรอบถัดไป</small></h2><div class="cmp">${CR.map((r) => `<article><h3>${esc(r.c.name)}</h3><p class="muted" style="margin:0">${esc(dTh(r.c.from))} – ${esc(dTh(r.c.to))}</p>
        <div class="n4"><div><small>เงินบริจาคเข้า</small><b class="num">${fmtK(r.v)}</b></div><div><small>ผู้บริจาค</small><b class="num">${fmt0(r.donors)}</b></div><div><small>รายการ</small><b class="num">${fmt0(r.L.length)}</b></div><div><small>กรรมฟอกเงิน</small><b class="num">${fmt0(r.acts)}</b></div></div>
        ${r.out ? stack(r.ends, r.out) : `<p class="muted">ไม่มีเงินออกในช่วงนี้</p>`}
        <p class="help">ถึงการช่วยเหลือจริง ${fmtB(r.help)} บาท = ${r.v ? ((r.help / r.v) * 100).toFixed(1) : 0}% ของเงินบริจาครอบนี้</p></article>`).join("") || `<div class="empty">ไม่พบรอบเปิดรับบริจาค — ใส่ช่วงวันที่ในหมวด camp ของไฟล์ข้อมูล</div>`}</div></section>
      <div class="grid g2"><section class="card"><h2>ขนาดเงินบริจาคต่อรายการ</h2><div class="bins">${bins.map((b) => `<div><span>${b.lab} บาท</span><span style="background:var(--soft);border-radius:4px"><i style="width:${(b.n / bm) * 100}%"></i></span><b class="num">${fmt0(b.n)}</b><span class="num muted">${fmtB(b.v)}</span></div>`).join("")}</div><p class="hint">ผู้บริจาครายย่อยจำนวนมาก = ผู้เสียหายเป็นประชาชนทั่วไปในวงกว้าง</p></section>
        <section class="card"><h2>รายเดือน</h2><div class="scroll"><table class="tbl"><thead><tr><th>เดือน</th><th class="r">รายการ</th><th class="r">ยอดเงิน</th></tr></thead><tbody>${[...new Set(D.map((t) => t.dt.slice(0, 7)))].map((m) => { const L = D.filter((t) => t.dt.startsWith(m)); return `<tr><td>${esc(TH_MF[m.slice(5) - 1])} ${+m.slice(0, 4) + 543}</td><td class="r num">${fmt0(L.length)}</td><td class="r num">${fmtB(L.reduce((s, t) => s + t.amt, 0))}</td></tr>`; }).join("")}</tbody></table></div></section></div>
      <section class="card"><h2>ผู้บริจาคยอดสูงสุด<small>15 ราย</small></h2><div class="scroll"><table class="tbl stack"><thead><tr><th>ผู้บริจาค</th><th>บัญชีผู้โอน</th><th class="r">ครั้ง</th><th class="r">รวม</th><th></th></tr></thead><tbody>${TD.map((d) => `<tr><td>${esc(d.name)}${d.wit ? `<span class="wit">${esc(DB.P.get(d.wit).role)}ในคดี</span>` : ""}</td><td><small>${esc([d.bank, d.no].filter(Boolean).join(" "))}</small></td><td class="r num">${d.n}</td><td class="r num in">${fmtB(d.v)}</td><td><button type="button" class="btn" data-draft="${esc(d.wit ? "p:" + d.wit : "d:" + nameKey(d.name))}">ร่างคำให้การ</button></td></tr>`).join("")}</tbody></table></div></section></div>`;
    const svg = $("#ovD", el), days = [...day.keys()].sort();
    const draw = () => { if (!days.length) return; const W = svg.clientWidth || 800, H = 210, a = ms(days[0]), b = ms(days[days.length - 1]) + 864e5, X = (d) => 36 + ((ms(d) - a) / (b - a)) * (W - 44), bw = Math.max(1, (W - 44) / ((b - a) / 864e5) - 1), vm = Math.max(1, ...[...day.values()].map((x) => x.v));
      let g = C.map((c) => `<rect x="${X(c.from)}" y="8" width="${Math.max(2, X(addD(c.to, 1)) - X(c.from))}" height="${H - 36}" fill="#FFD403" opacity=".16"/><text x="${X(c.from) + 4}" y="20" font-size="11.5" font-weight="700" fill="var(--mut)">${esc(short(c.name, 22))}</text>`).join("");
      g += [...day].map(([d, x]) => `<rect x="${X(d)}" y="${H - 28 - (x.v / vm) * (H - 50)}" width="${bw}" height="${(x.v / vm) * (H - 50)}" fill="#1B7A4A"><title>${esc(dTh(d))} · ${fmtB(x.v)} บาท · ${x.n} รายการ</title></rect>`).join("");
      g += `<line x1="36" x2="${W - 8}" y1="${H - 28}" y2="${H - 28}" stroke="var(--line)"/><text x="30" y="${H - 28 - (H - 50)}" text-anchor="end" font-size="10.5" fill="var(--mut)">${fmtK(vm)}</text>`;
      for (let d = days[0].slice(0, 8) + "01"; d <= days[days.length - 1]; d = addD(d, 32).slice(0, 8) + "01") if (ms(d) >= a) g += `<text x="${X(d)}" y="${H - 10}" font-size="11" fill="var(--mut)">${TH_M[+d.slice(5, 7) - 1]} ${String((+d.slice(0, 4) + 543) % 100)}</text>`;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g; };
    const ro = new ResizeObserver(draw); ro.observe(svg);
  }

  /* =====================================================
     กระทบยอด
     ===================================================== */
  function reconPage(el) {
    const A = DB.accounts.filter((a) => a.stm), by = new Map(A.map((a) => [a.id, []])); DB.tx.forEach((t) => { if (by.has(t.acc)) by.get(t.acc).push(t); });
    /* 1) ยอดยกมา + เข้า − ออก = ยอดยกไป และยอดคงเหลือต่อเนื่อง */
    const R = A.map((a) => { const L = by.get(a.id); if (!L.length) return { a, n: 0 };
      const hasBal = L.every((t) => t.bal != null), open = hasBal ? L[0].bal - L[0].amt : null, i = L.filter((t) => t.amt > 0).reduce((s, t) => s + t.amt, 0), o = -L.filter((t) => t.amt < 0).reduce((s, t) => s + t.amt, 0);
      const gaps = []; if (hasBal) for (let k = 1; k < L.length; k++) { const d = L[k].bal - (L[k - 1].bal + L[k].amt); if (Math.abs(d) > 0.01) gaps.push({ t: L[k], d }); }
      const close = hasBal ? L[L.length - 1].bal : null, calc = hasBal ? open + i - o : null;
      return { a, n: L.length, hasBal, open, i, o, close, calc, ok: hasBal && Math.abs(close - calc) < 0.01 && !gaps.length, gaps, lo: L[0].dt, hi: L[L.length - 1].dt }; });
    /* 2) จับคู่โอนระหว่างบัญชีที่มี statement ทั้งสองฝั่ง */
    const used = new Set(), mt = [], unOut = [];
    DB.tx.forEach((t) => { if (t.amt >= 0 || !t._cp || !DB.A.get(t._cp).stm || !by.has(t.acc)) return; const tm = Date.parse(t.dt.replace(" ", "T"));
      const r = by.get(t._cp).filter((x) => !used.has(x.id) && x.amt > 0 && Math.abs(x.amt + t.amt) < 0.01 && x._cp === t.acc && Math.abs(Date.parse(x.dt.replace(" ", "T")) - tm) <= 864e5).sort((x, y) => Math.abs(Date.parse(x.dt.replace(" ", "T")) - tm) - Math.abs(Date.parse(y.dt.replace(" ", "T")) - tm))[0];
      if (r) { used.add(r.id); mt.push([t, r]); } else unOut.push(t); });
    const unIn = DB.tx.filter((t) => t.amt > 0 && t._cp && DB.A.get(t._cp).stm && by.has(t.acc) && !used.has(t.id));
    /* 3) เงินที่ออกนอกเครือข่าย ตามประเภทผู้รับ */
    const G = new Map(); CATS.forEach((c) => G.set(c[0], { v: 0, n: 0, who: new Map() }));
    DB.tx.forEach((t) => { if (t.amt >= 0 || !by.has(t.acc)) return; const cp = t._cp && DB.A.get(t._cp); if (cp && cp.stm) return;
      let key; if (isCash(t)) key = "cash"; else if (cp) key = "a:" + cp.id; else { const m = t.cpName && matchPerson(t.cpName); key = m ? "p:" + m.id : "x:" + (/บัตรเครดิต/.test(t.ch || "") ? "CARD " : "") + (t.cpName || t.cpNo); }
      const c = G.get(catOf(key)), lab = isCash(t) ? t.loc || "ไม่ระบุสถานที่" : cp ? accName(cp) : t.cpName || t.cpNo || t.ch; c.v -= t.amt; c.n++; c.who.set(lab, (c.who.get(lab) || 0) - t.amt); });
    const GT = [...G].filter(([, x]) => x.n).sort((a, b) => CC[a[0]][2] - CC[b[0]][2] || b[1].v - a[1].v), gtot = GT.reduce((s, [, x]) => s + x.v, 0);
    const bad = R.filter((r) => r.n && !r.ok);
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">กระทบยอด</h1><p class="muted" style="margin:.35em 0 0">ตรวจความครบถ้วนของ statement · จับคู่การโอนระหว่างบัญชี · สรุปผู้รับเงินที่ออกนอกเครือข่าย</p></div>
      <div class="kp" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px">
        <div class="card"><small class="muted">statement ยอดคงเหลือต่อเนื่อง</small><br><b style="font-size:1.6rem" class="num">${fmt0(R.filter((r) => r.ok).length)} / ${fmt0(R.filter((r) => r.n).length)}</b><br>${bad.length ? `<span class="okc n">ต้องตรวจ ${bad.length} บัญชี</span>` : `<span class="okc y">ครบถ้วนทุกบัญชี</span>`}</div>
        <div class="card"><small class="muted">โอนระหว่างบัญชีในคดี จับคู่ได้</small><br><b style="font-size:1.6rem" class="num">${fmt0(mt.length)}</b><br><small class="muted">${fmtB(mt.reduce((s, [t]) => s - t.amt, 0))} บาท</small></div>
        <div class="card"><small class="muted">จับคู่ไม่ได้</small><br><b style="font-size:1.6rem" class="num">${fmt0(unOut.length + unIn.length)}</b><br>${unOut.length + unIn.length ? `<span class="okc n">ต้องตรวจ</span>` : `<span class="okc y">ไม่มี</span>`}</div>
        <div class="card"><small class="muted">เงินออกนอกเครือข่าย</small><br><b style="font-size:1.6rem" class="num">${fmtK(gtot)}</b><br><small class="muted">${fmt0(GT.reduce((s, [, x]) => s + x.n, 0))} รายการ</small></div></div>
      <section class="card"><h2>ตรวจยอดยกมา–ยกไป รายบัญชี<small>ยอดยกมา + เงินเข้า − เงินออก ต้องเท่ายอดยกไป และยอดคงเหลือทุกบรรทัดต้องต่อเนื่อง</small></h2>
        <div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th class="r">ยอดยกมา</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th><th class="r">ยอดยกไป (statement)</th><th>ผล</th></tr></thead><tbody>${R.filter((r) => r.n).map((r) => `<tr class="click" data-acc="${r.a.id}"><td>${r.a.owner ? perDot(r.a.owner) : ""}${esc(accName(r.a))}<br><small class="muted">${esc(r.a.bank)} ${esc(r.a.no)} · ${esc(dTh(r.lo))}–${esc(dTh(r.hi))} · ${fmt0(r.n)} รายการ</small></td><td class="r num">${r.hasBal ? fmtB(r.open) : "—"}</td><td class="r num in">${fmtB(r.i)}</td><td class="r num out">${fmtB(r.o)}</td><td class="r num">${r.hasBal ? fmtB(r.close) : "—"}</td><td>${!r.hasBal ? `<span class="okc n">ไม่มียอดคงเหลือ</span>` : r.ok ? `<span class="okc y">ถูกต้อง</span>` : `<span class="okc n">${r.gaps.length ? `ยอดไม่ต่อเนื่อง ${r.gaps.length} จุด` : `ต่างกัน ${fmtB(r.close - r.calc)}`}</span>${r.gaps.slice(0, 3).map((g) => `<br><small class="muted">${esc(dtTh(g.t.dt))} ขาด ${fmtB(g.d)}</small>`).join("")}`}</td></tr>`).join("")}</tbody></table></div>
        <p class="hint">ยอดไม่ต่อเนื่อง = อาจมีหน้า statement ขาด หรือรายการถูกพิมพ์ผิด ควรขอ statement ช่วงนั้นซ้ำก่อนอ้างอิงตัวเลข</p></section>
      <section class="card"><h2>เงินที่ออกนอกเครือข่าย ตามประเภทผู้รับ<small>เรียงตามลำดับความสำคัญในการสืบต่อ</small></h2>
        ${stack(new Map(GT.map(([k, x]) => [k, x.v])), gtot || 1)}
        <div class="scroll mt"><table class="tbl stack"><thead><tr><th>ลำดับ</th><th>ประเภท</th><th class="r">ยอดเงิน</th><th class="r">รายการ</th><th>ผู้รับหลัก</th><th>ควรทำต่อ</th></tr></thead><tbody>${GT.map(([k, x]) => `<tr><td><span class="prio" style="--c:${["", "#B3261E", "#E65100", "#1565C0", "#6B7A8F"][CC[k][2]]}">${CC[k][2]}</span></td><td><span class="tagc" style="--c:${CC[k][1]}"><b>${esc(k)}</b></span></td><td class="r num">${fmtB(x.v)}<br><small class="muted">${((x.v / (gtot || 1)) * 100).toFixed(1)}%</small></td><td class="r num">${fmt0(x.n)}</td><td>${[...x.who].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([w, v]) => `${esc(short(w, 26))} <small class="muted">${fmtK(v)}</small>`).join("<br>")}</td><td><small>${esc(CC[k][3])}</small></td></tr>`).join("")}</tbody></table></div></section>
      <section class="card"><h2>รายการโอนระหว่างบัญชีที่จับคู่ไม่ได้<small>ฝั่งหนึ่งมีรายการ แต่ statement อีกฝั่งไม่พบรายการรับ/โอนที่ยอดตรงกันภายใน 1 วัน</small></h2>
        ${unOut.length + unIn.length ? txTable([...unOut, ...unIn].sort((a, b) => (a.dt < b.dt ? 1 : -1)), true) : `<div class="empty">จับคู่ได้ครบทุกรายการ (${fmt0(mt.length)} คู่)</div>`}</section></div>`;
  }

  reg("over", { render: (el) => overPage(el) });
  reg("recon", { render: (el) => reconPage(el) });
  window.FLOW_CAT = catOf;
})();
