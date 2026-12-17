/* เมนู ทรัพย์สิน (asset) และ ตรวจค้น (srch)
   ทรัพย์สิน : DB.assets [{ id, type, name, owner, value, date, detail, status, loc, pay:[รหัสรายการชำระเงิน], note }]
     แหล่งเงิน = ไล่ตามสัดส่วนของเมนูไล่เงินเรียงกรรม : รายการชำระแต่ละรายการมีเงินจากกรรมฟอกเงินกี่บาท (ACTS_ENGINE steps)
     รายการซื้อที่ยังไม่ผูก = เงินออกไปบัญชีกลุ่มใช้จ่าย/ทรัพย์สิน หรือรายละเอียดมีคำว่า ทอง รถ ที่ดิน บ้าน คอนโด ที่ยังไม่อยู่ใน pay ของทรัพย์ใด
   ตรวจค้น : DB.search [{ id, date, time, place, target, warrant, leader, status, result, items:[{ name, qty, note, asset }] }] */
"use strict";
(() => {
  const CSS = `
.as-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);border-radius:var(--r);overflow:hidden;background:#3E2F00;color:#fff}
.as-hero>div{padding:20px 22px}
.as-hero small{color:#E9DDB0}
.as-hero .big{font-size:clamp(2rem,5vw,3rem);font-weight:800;line-height:1;color:#FFD403}
.as-hero .st{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;background:#4A3A05}
.as-hero .st b{display:block;font-size:1.3rem}
@media (max-width:700px){.as-hero{grid-template-columns:minmax(0,1fr)}}
.asg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:14px}
.asc{display:grid;grid-template-rows:auto 1fr;border:1px solid var(--line);border-radius:var(--r);overflow:hidden;background:var(--card);box-shadow:var(--shadow)}
.asc .hd{display:grid;grid-template-columns:64px minmax(0,1fr);gap:14px;align-items:center;padding:16px 18px;background:var(--soft);border-bottom:4px solid var(--c)}
.asc .ic{width:64px;height:64px;border-radius:16px;display:grid;place-items:center;background:var(--c);color:#fff}
.asc .ic svg{width:34px;height:34px}
.asc h3{margin:0;font-size:1.08rem;line-height:1.3}
.asc .bd{padding:14px 18px;display:grid;gap:10px;align-content:start}
.asc .val{font-size:1.5rem;font-weight:800}
.fund{display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--soft)}
.fund i{display:block;height:100%}
.sr{display:grid;gap:14px}
.sro{display:grid;grid-template-columns:96px minmax(0,1fr);gap:0;border:1px solid var(--line);border-radius:var(--r);overflow:hidden;background:var(--card)}
.sro .d{background:var(--c);color:#fff;display:grid;align-content:center;justify-items:center;padding:12px 6px;text-align:center}
.sro .d b{font-size:1.8rem;line-height:1}
.sro .b{padding:14px 18px;display:grid;gap:8px}
.sro h3{margin:0;font-size:1.08rem}
@media (max-width:600px){.sro{grid-template-columns:minmax(0,1fr)}.sro .d{grid-auto-flow:column;gap:8px;justify-content:start;padding:8px 14px}}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const TIC = { "ทองคำ": ["coin", "#9E7C00"], "รถยนต์": ["car", "#1565C0"], "รถจักรยานยนต์": ["car", "#1565C0"], "ที่ดิน": ["home", "#2E7D32"], "บ้าน": ["home", "#2E7D32"], "คอนโด": ["home", "#00838F"], "เงินฝาก": ["bank", "#5D4037"] };
  const tic = (t) => TIC[t] || ["bag", "#6A1B9A"];
  const STC = { "ยึดแล้ว": "#1B7A4A", "อายัดแล้ว": "#1565C0", "ติดตาม": "#B26A00", "พบแล้ว": "#00838F" };
  const stc = (s) => STC[s] || "#6B7A8F";

  /* เงินจากกรรมในรายการชำระ : รวมส่วนของทุกกรรมที่ไหลผ่านรายการนั้น */
  function fundMap() {
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null, M = new Map(); if (!E) return M;
    E.acts.forEach((a) => a.steps.forEach((s) => { if (!s.t) return; if (!M.has(s.t.id)) M.set(s.t.id, { v: 0, acts: new Set() }); const m = M.get(s.t.id); m.v += s.v; m.acts.add(a.no); }));
    return M;
  }

  /* =====================================================
     ทรัพย์สิน
     ===================================================== */
  function assetPage(el) {
    const L = DB.assets || [], FM = fundMap(), used = new Set(L.flatMap((a) => a.pay || []));
    const R = L.map((a) => { const P = (a.pay || []).map((id) => DB.T.get(id)).filter(Boolean), paid = P.reduce((s, t) => s - t.amt, 0), dirty = P.reduce((s, t) => s + Math.min(-t.amt, (FM.get(t.id) || {}).v || 0), 0), acts = new Set(P.flatMap((t) => [...((FM.get(t.id) || {}).acts || [])])); return { a, P, paid, dirty, acts }; });
    const buys = DB.tx.filter((t) => t.amt < 0 && !used.has(t.id) && DB.A.get(t.acc).stm && ((t._cp && /ใช้จ่าย|ทรัพย์/.test(DB.A.get(t._cp).group || "")) || /ทอง|รถ|ที่ดิน|บ้าน|คอนโด/.test(t.desc || "")));
    const tv = L.reduce((s, a) => s + (+a.value || 0), 0), sts = [...new Set(L.map((a) => a.status))];
    const dirtyAll = R.reduce((s, r) => s + r.dirty, 0), paidAll = R.reduce((s, r) => s + r.paid, 0);
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ทรัพย์สิน</h1><p class="muted" style="margin:.35em 0 0">ทรัพย์สินที่เกี่ยวข้อง แหล่งเงินที่ใช้ซื้อ และสถานะการยึด/อายัด</p></div>
      ${L.length ? `<div class="as-hero"><div><small>มูลค่าทรัพย์สินรวม</small><div class="big num">${fmtB(tv)}</div><p style="margin:.5em 0 0">ซื้อด้วยเงินจากกรรมฟอกเงิน (ไล่ตามสัดส่วน) <b style="color:#FFD403">${fmtB(dirtyAll)}</b> บาท = ${paidAll ? ((dirtyAll / paidAll) * 100).toFixed(1) : 0}% ของเงินที่จ่ายซื้อ</p></div>
        <div class="st">${sts.map((s) => `<div><small>${esc(s)}</small><b class="num">${L.filter((a) => a.status === s).length} รายการ</b><small>${fmtK(L.filter((a) => a.status === s).reduce((x, a) => x + (+a.value || 0), 0))} บาท</small></div>`).join("")}</div></div>` : ""}
      ${L.length ? `<div class="asg">${R.map(({ a, P, paid, dirty, acts }) => { const [i, c] = tic(a.type), p = DB.P.get(a.owner); return `<article class="asc" style="--c:${c}"><div class="hd"><span class="ic">${ic(i, 34)}</span><div><h3>${esc(a.name)}</h3><p class="muted" style="margin:.2em 0 0">${esc(a.type)}${p ? ` · ${perDot(p.id)}<a href="#" data-per="${p.id}">${esc(p.name)}</a>` : ""}</p></div></div>
        <div class="bd"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center;flex-wrap:wrap"><span class="val num">${fmtB(+a.value || 0)}</span><span class="sts" style="--c:${stc(a.status)}">${esc(a.status || "-")}</span></div>
          ${a.detail ? `<p style="margin:0">${esc(a.detail)}</p>` : ""}<p class="muted" style="margin:0;font-size:.88rem">${a.date ? "ได้มาเมื่อ " + esc(dTh(a.date)) + " · " : ""}${esc(a.loc || "")}</p>
          ${P.length ? `<div><small class="muted">แหล่งเงินที่ใช้ซื้อ (${P.length} รายการชำระ ${fmtB(paid)} บาท)</small><div class="fund mt" style="margin-top:6px"><i style="width:${paid ? (dirty / paid) * 100 : 0}%;background:#C62828"></i><i style="width:${paid ? 100 - (dirty / paid) * 100 : 0}%;background:#9AA8BA"></i></div>
            <p style="margin:6px 0 0;font-size:.9rem"><b style="color:#C62828">${fmtB(dirty)}</b> บาท (${paid ? ((dirty / paid) * 100).toFixed(1) : 0}%) มาจากเงินของกรรมฟอกเงิน ${acts.size ? `ที่ ${[...acts].sort((x, y) => x - y).slice(0, 8).join(", ")}${acts.size > 8 ? " …" : ""}` : ""}</p></div>
            <details><summary style="cursor:pointer;min-height:40px;display:flex;align-items:center;color:var(--acc);font-weight:600">ดูรายการชำระ</summary>${txTable(P, true)}</details>` : `<p class="muted" style="margin:0">ยังไม่ได้ผูกรายการชำระเงิน</p>`}
          ${a.note ? `<p class="muted" style="margin:0;font-size:.88rem">หมายเหตุ : ${esc(a.note)}</p>` : ""}</div></article>`; }).join("")}</div>` : `<div class="card empty">ยังไม่มีทะเบียนทรัพย์สิน (หมวด assets ในไฟล์ข้อมูล)</div>`}
      <section class="card"><h2>รายการซื้อที่ยังไม่ผูกกับทรัพย์สิน<small>${fmt0(buys.length)} รายการ · ${fmtB(buys.reduce((s, t) => s - t.amt, 0))} บาท</small></h2>
        ${buys.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th><th>จากบัญชี</th><th>ไปยัง</th><th class="r">จำนวนเงิน</th><th class="r">เงินจากกรรม</th></tr></thead><tbody>${buys.map((t) => { const a = DB.A.get(t.acc), f = Math.min(-t.amt, (FM.get(t.id) || {}).v || 0); return `<tr class="click" data-txid="${esc(t.id)}"><td class="num">${dtTh(t.dt)}</td><td>${a.owner ? perDot(a.owner) : ""}${esc(short(accName(a), 22))}</td><td>${esc(t._cp ? accName(DB.A.get(t._cp)) : t.cpName || "")}${t.desc ? `<br><small class="muted">${esc(t.desc)}</small>` : ""}</td><td class="r num">${fmtB(-t.amt)}</td><td class="r num" style="color:#C62828">${f ? fmtB(f) : "—"}</td></tr>`; }).join("")}</tbody></table></div><p class="hint">ควรตรวจว่ารายการเหล่านี้ได้ทรัพย์สินอะไรมา แล้วเพิ่มในทะเบียนทรัพย์สิน (assets) พร้อมรหัสรายการใน pay</p>` : `<div class="empty">ผูกครบทุกรายการแล้ว</div>`}</section>
      <p class="hint">“เงินจากกรรม” คำนวณตามสัดส่วนเงินของกรรมฟอกเงินในบัญชี ณ เวลาที่ชำระ (เกณฑ์เดียวกับเมนูไล่เงินเรียงกรรม) เป็นข้อสันนิษฐานตามลำดับเวลา ใช้ประกอบการขอยึด/อายัด</p></div>`;
  }

  /* =====================================================
     ตรวจค้น
     ===================================================== */
  const SSC = { "ดำเนินการแล้ว": "#1B7A4A", "วางแผน": "#1565C0", "ยกเลิก": "#6B7A8F" };
  function itemsDoc(o) {
    const p = DB.P.get(o.target);
    return `<p class="frm">บัญชีของกลาง</p><h1>บัญชีทรัพย์ของกลาง</h1><p class="c">${esc(DB.case || "")}</p><p class="c note">${esc(DB.caseNo || "")}</p>
      <div class="kv"><b>สถานที่</b><span>${esc(o.place || "-")}</span><b>วันเวลา</b><span>${esc(o.date ? `${+o.date.slice(8)} ${TH_MF[o.date.slice(5, 7) - 1]} ${+o.date.slice(0, 4) + 543}` : "-")}${o.time ? " เวลา " + esc(o.time) + " น." : ""}</span><b>หมายค้น</b><span>${esc(o.warrant || "-")}</span><b>เจ้าของ/ผู้ครอบครอง</b><span>${esc(p ? p.name : o.target || "-")}</span></div>
      <table><tr><th>ที่</th><th>รายการ</th><th>จำนวน</th><th>หมายเหตุ</th></tr>${(o.items || []).map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td>${esc(x.qty || "")}</td><td>${esc(x.note || "")}</td></tr>`).join("")}</table>
      <div class="sig">(ลงชื่อ) ........................................ ผู้ตรวจค้น<br>(${esc(o.leader || "........................................")})<br><br>(ลงชื่อ) ........................................ เจ้าของ/ผู้ครอบครอง<br><br>(ลงชื่อ) ........................................ พยาน</div>`;
  }
  function srchPage(el) {
    const L = [...(DB.search || [])].sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1)), T = todayStr();
    const done = L.filter((o) => o.status === "ดำเนินการแล้ว"), items = done.reduce((s, o) => s + (o.items || []).length, 0);
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ตรวจค้น</h1><p class="muted" style="margin:.35em 0 0">${fmt0(L.length)} จุด · ดำเนินการแล้ว ${fmt0(done.length)} · ของกลาง ${fmt0(items)} รายการ · วางแผน ${fmt0(L.filter((o) => o.status === "วางแผน").length)}</p></div>
      ${L.length ? `<div class="sr">${L.map((o) => { const p = DB.P.get(o.target), c = SSC[o.status] || "#6B7A8F", soon = o.status === "วางแผน" && o.date >= T; return `<article class="sro" style="--c:${c}"><div class="d"><b class="num">${o.date ? +o.date.slice(8) : "—"}</b><span>${o.date ? esc(TH_M[o.date.slice(5, 7) - 1] + " " + String((+o.date.slice(0, 4) + 543) % 100)) : ""}</span><small>${esc(o.time || "")}</small></div>
        <div class="b"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3>${esc(o.place || "-")}</h3><span class="sts" style="--c:${c}">${esc(o.status)}${soon ? " · อีก " + Math.round((Date.parse(o.date) - Date.parse(T)) / 864e5) + " วัน" : ""}</span></div>
          <p class="muted" style="margin:0">${p ? `เป้าหมาย ${perDot(p.id)}<a href="#" data-per="${p.id}">${esc(p.name)}</a> · ` : ""}หมายค้น ${esc(o.warrant || "-")} · ${esc(o.leader || "")}</p>
          ${o.result ? `<p style="margin:0">${esc(o.result)}</p>` : ""}
          ${(o.items || []).length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>ของกลาง</th><th>จำนวน</th><th>หมายเหตุ</th></tr></thead><tbody>${o.items.map((x) => { const as = x.asset && (DB.assets || []).find((a) => a.id === x.asset); return `<tr><td><b>${esc(x.name)}</b>${as ? `<br><a href="#" data-tab="asset">ทะเบียนทรัพย์สิน · ${esc(as.status)}</a>` : ""}</td><td>${esc(x.qty || "")}</td><td>${esc(x.note || "")}</td></tr>`; }).join("")}</tbody></table></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn" data-sdoc="${esc(o.id)}">ดาวน์โหลดบัญชีของกลาง (Word)</button><button type="button" class="btn" data-scp="${esc(o.id)}">คัดลอกรายการ</button></div>` : o.status === "วางแผน" ? `<p class="hint" style="margin:0">ยังไม่ได้ตรวจค้น · ทรัพย์สินที่ควรค้นหา : ${(DB.assets || []).filter((a) => a.owner === o.target && a.status !== "ยึดแล้ว").map((a) => esc(a.name)).join(", ") || "-"}</p>` : ""}</div></article>`; }).join("")}</div>` : `<div class="card empty">ยังไม่มีข้อมูลการตรวจค้น (หมวด search ในไฟล์ข้อมูล)</div>`}</div>`;
    el.onclick = (e) => {
      const d = e.target.closest("[data-sdoc]"); if (d) { const o = L.find((x) => x.id === d.dataset.sdoc); return downloadDoc(`บัญชีของกลาง ${o.place}`, itemsDoc(o)); }
      const c = e.target.closest("[data-scp]"); if (c) { const o = L.find((x) => x.id === c.dataset.scp); copyText(["ที่\tรายการ\tจำนวน\tหมายเหตุ", ...(o.items || []).map((x, i) => [i + 1, x.name, x.qty || "", x.note || ""].join("\t"))].join("\n"), "คัดลอกรายการของกลางแล้ว"); }
    };
  }

  reg("asset", { render: (el) => assetPage(el) });
  reg("srch", { render: (el) => srchPage(el) });
})();
