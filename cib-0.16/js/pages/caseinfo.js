/* เมนูคดี 3 เมนู : ลำดับเหตุการณ์ (case) · ผู้ต้องหา / ข้อหา (charges) · สรุปทางการ (brief)
   ตัวเลขทุกตัวคำนวณจากข้อมูลเดียวกับเมนูวิเคราะห์ (ไล่เงินเรียงกรรมใช้ ACTS_ENGINE) จึงตรงกันทุกหน้า */
"use strict";
(() => {
  const CSS = `
.cs-ov{display:block;width:100%;height:96px;margin-top:8px}
.cs-ov text{font-family:inherit}
.tagc{display:inline-flex;align-items:center;gap:6px}
.tagc::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--c)}
.tl{list-style:none;margin:0;padding:0;position:relative}
.tl::before{content:"";position:absolute;left:95px;top:0;bottom:0;width:2px;background:var(--line)}
.tl .mh{position:relative;margin:18px 0 6px;padding-left:112px;font-weight:800;color:var(--nv)}
.tl .ev{position:relative;display:grid;grid-template-columns:84px minmax(0,1fr) auto;gap:4px 24px;padding:10px 0;align-items:start}
.tl .ev::after{content:"";position:absolute;left:89px;top:16px;width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 0 3px var(--card)}
.tl .ev time{font-size:.85rem;color:var(--mut);text-align:right;font-variant-numeric:tabular-nums;padding-top:2px}
.tl .ev b{display:block;line-height:1.35}
.tl .ev small{color:var(--mut)}
.tl .ev .am{font-weight:700;white-space:nowrap}
.tl .ev.auto b{font-weight:600}
.tl .ev.click{cursor:pointer;border-radius:10px}
.tl .ev.click:hover{background:var(--soft)}
@media (max-width:600px){.tl::before{left:15px}.tl .mh{padding-left:34px}.tl .ev{grid-template-columns:minmax(0,1fr) auto;padding-left:34px}.tl .ev::after{left:9px}.tl .ev time{grid-column:1/-1;text-align:left}}
.ln{display:block}
.ln text{font-family:inherit}
.mx th,.mx td{text-align:center}
.mx th:first-child,.mx td:first-child{text-align:left}
.mx .y{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;background:#B3261E;color:#fff;font-weight:800;font-size:.8rem}
.sc{display:grid;grid-template-columns:120px minmax(0,1fr);border-radius:var(--r);overflow:hidden;border:1px solid var(--line);background:var(--card);box-shadow:var(--shadow)}
.sc .l{background:var(--c);color:#fff;display:grid;align-content:start;justify-items:center;gap:8px;padding:20px 10px;text-align:center}
.sc .l .av{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);font-size:2rem;font-weight:800}
.sc .l small{font-size:.8rem;opacity:.9}
.sc .r{padding:18px 20px;display:grid;gap:12px}
.sc h2{margin:0;font-size:1.25rem;color:var(--nv)}
.sc .facts{margin:0;padding:10px 14px;border-left:4px solid var(--c);background:var(--soft);border-radius:0 8px 8px 0}
.sc .ev4{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:8px}
.sc .ev4 div{padding:10px 12px;border-radius:10px;background:var(--soft)}
.sc .ev4 small{display:block;color:var(--mut);font-size:.8rem}
.sc .ev4 b{font-size:1.15rem}
.sc .acts2{display:flex;flex-wrap:wrap;gap:8px}
@media (max-width:600px){.sc{grid-template-columns:minmax(0,1fr)}.sc .l{grid-auto-flow:column;justify-content:start;padding:14px}.sc .l .av{width:52px;height:52px;font-size:1.4rem}}
.paper ol,.paper ul{margin:4px 0 4px 22px;padding:0}
.paper .sig{text-align:right;margin-top:36px;line-height:2}
.paper .kv{display:grid;grid-template-columns:5em minmax(0,1fr);gap:2px 8px;margin:14px 0}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const TAGC = { "เหตุการณ์": "#6A1B9A", "คดี": "#B3261E", "สืบสวน": "#1565C0", "สอบสวน": "#00838F", "ประชุม": "#5D4037", "เส้นเงิน": "#2E7D32", "เงินเข้า": "#1B7A4A", "ฟอกเงิน": "#C62828", "เงินสด": "#C77700", "ซื้อทรัพย์สิน": "#9E7C00" };
  const tagc = (t) => TAGC[t] || "#5B6B7F";
  const E_ = () => window.ACTS_ENGINE ? window.ACTS_ENGINE() : null;

  /* =====================================================
     ลำดับเหตุการณ์
     ===================================================== */
  const CS = Object.assign({ v: "tl", auto: true, off: [], q: "", mo: "" }, LS.get("cib_case", {}));
  const csave = () => LS.set("cib_case", CS);
  function autoEvents() {
    const out = [], E = E_();
    if (E) {
      E.C.src.forEach((id) => { const a = DB.A.get(id), L = DB.tx.filter((t) => t.acc === id && t.amt > 0 && !(t._cp && DB.A.get(t._cp).stm)); if (!L.length) return;
        out.push({ dt: L[0].dt, title: `เงินจากผู้เสียหายเข้า ${accName(a)} ครั้งแรก`, detail: `${a.bank} ${a.no} · ${L[0].cpName || ""}`, tag: "เงินเข้า", amt: L[0].amt, tx: L[0].id, auto: 1 });
        out.push({ dt: L[L.length - 1].dt, title: `เงินจากผู้เสียหายเข้า ${accName(a)} ครั้งสุดท้าย`, detail: `รวม ${fmt0(L.length)} รายการ ${fmtB(L.reduce((s, t) => s + t.amt, 0))} บาท`, tag: "เงินเข้า", amt: L[L.length - 1].amt, tx: L[L.length - 1].id, auto: 1 }); });
      [...E.acts].sort((a, b) => b.amt - a.amt).slice(0, 8).forEach((a) => out.push({ dt: a.t.dt, title: `กรรมฟอกเงินที่ ${a.no} : โอนเข้า ${a.lab}`, detail: `ไปจบที่ ${a.endL.slice(0, 2).map((e) => `${e.lab} ${Math.round((e.v / a.amt) * 100)}%`).join(" · ")}`, tag: "ฟอกเงิน", amt: a.amt, act: a.no, auto: 1 }));
    }
    const C = DB.tx.filter((t) => t.amt < 0 && isCash(t) && DB.A.get(t.acc).stm).sort((a, b) => a.amt - b.amt).slice(0, 6);
    C.forEach((t) => out.push({ dt: t.dt, title: `ถอนเงินสด ${accName(DB.A.get(t.acc))}`, detail: t.loc || "", tag: "เงินสด", amt: -t.amt, tx: t.id, auto: 1 }));
    DB.tx.filter((t) => t.amt < 0 && ((t._cp && /ใช้จ่าย|ทรัพย์สิน/.test(DB.A.get(t._cp).group || "")) || /ทอง|รถ|ที่ดิน|บ้าน|คอนโด/.test(t.desc || ""))).sort((a, b) => a.amt - b.amt).slice(0, 8)
      .forEach((t) => out.push({ dt: t.dt, title: `${t.desc || "ชำระเงิน"} : ${t._cp ? accName(DB.A.get(t._cp)) : t.cpName || ""}`, detail: `จาก ${accName(DB.A.get(t.acc))}`, tag: "ซื้อทรัพย์สิน", amt: -t.amt, tx: t.id, auto: 1 }));
    return out;
  }
  function allEvents() {
    const L = DB.events.map((e, i) => ({ dt: e.dt.length <= 10 ? e.dt + " 00:00" : e.dt, title: e.title, detail: e.detail || "", tag: e.tag || "เหตุการณ์", i }));
    return (CS.auto ? L.concat(autoEvents()) : L).sort((a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
  }
  function casePage(el) {
    const ALL = allEvents(), tags = [...new Set(ALL.map((e) => e.tag))], off = new Set(CS.off), q = CS.q.trim().toLowerCase();
    const L = ALL.filter((e) => !off.has(e.tag) && (!q || (e.title + " " + e.detail).toLowerCase().includes(q)));
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ลำดับเหตุการณ์</h1><p class="muted" style="margin:.35em 0 0">${fmt0(DB.events.length)} เหตุการณ์ที่บันทึก${CS.auto ? ` + ${fmt0(ALL.length - DB.events.length)} เหตุการณ์ทางการเงินที่ระบบหาให้` : ""} · ${esc(dTh(ALL.length ? ALL[0].dt : ""))} – ${esc(dTh(ALL.length ? ALL[ALL.length - 1].dt : ""))}</p></div>
      <section class="card"><div class="an-r"><input type="search" id="csQ" value="${esc(CS.q)}" placeholder="ค้นเหตุการณ์" aria-label="ค้นเหตุการณ์"><label class="lrem" style="color:var(--ink)"><input type="checkbox" id="csAuto" ${CS.auto ? "checked" : ""}> รวมเหตุการณ์ทางการเงินอัตโนมัติ</label></div>
        <div class="chips mt" id="csT">${tags.map((t) => `<button type="button" data-tg="${esc(t)}" aria-pressed="${!off.has(t)}"><span class="tagc" style="--c:${tagc(t)}">${esc(t)}</span><b>${ALL.filter((e) => e.tag === t).length}</b></button>`).join("")}</div>
        <svg class="cs-ov" id="csOv" role="img" aria-label="ภาพรวมเหตุการณ์ตามเวลา"></svg></section>
      <section class="card"><div class="vt" role="tablist">${[["tl", "เส้นเวลา"], ["ln", "เลนรายบัญชี"]].map(([k, l]) => `<button type="button" role="tab" data-cv="${k}" aria-selected="${CS.v === k}">${l}</button>`).join("")}</div><div id="csV"></div></section></div>`;
    drawOverview($("#csOv", el), L);
    const V = $("#csV", el); CS.v === "ln" ? lanes(V, L) : timeline(V, L);
    $("#csQ", el).oninput = (e) => { clearTimeout(casePage.t); casePage.t = setTimeout(() => { CS.q = e.target.value; csave(); casePage(el); const i = $("#csQ", el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    $("#csAuto", el).onchange = (e) => { CS.auto = e.target.checked; csave(); casePage(el); };
    $("#csT", el).onclick = (e) => { const b = e.target.closest("[data-tg]"); if (!b) return; const s = new Set(CS.off); s.has(b.dataset.tg) ? s.delete(b.dataset.tg) : s.add(b.dataset.tg); CS.off = [...s]; csave(); casePage(el); };
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-cv]"); if (!b) return; CS.v = b.dataset.cv; csave(); casePage(el); };
    el.onclick = (e) => { const r = e.target.closest("[data-ev]"); if (!r || e.target.closest("a")) return; const ev = L[+r.dataset.ev]; if (ev.tx) showTx(ev.tx); else if (ev.act && window.ACT_DETAIL) ACT_DETAIL(ev.act); else openModal(ev.title, kv([["วันที่", esc(dTh(ev.dt))], ["ประเภท", esc(ev.tag)], ["รายละเอียด", esc(ev.detail || "-")]])); };
  }
  const ms = (s) => Date.UTC(+s.slice(0, 4), s.slice(5, 7) - 1, +s.slice(8, 10), +s.slice(11, 13) || 0, +s.slice(14, 16) || 0);
  function drawOverview(svg, L) {
    if (!L.length) { svg.innerHTML = ""; return; }
    const draw = () => {
      const W = svg.clientWidth || 800, H = 96, lo = [L[0].dt, DB.lo + " 00:00"].sort()[0], hi = [L[L.length - 1].dt, DB.hi + " 23:59"].sort()[1], a = ms(lo), b = Math.max(ms(hi), a + 864e5), X = (s) => 8 + ((ms(s) - a) / (b - a)) * (W - 16);
      /* พื้นหลัง : เงินเข้าจากภายนอกรายสัปดาห์ */
      const wk = new Map(); DB.tx.forEach((t) => { if (t.amt > 0 && DB.A.get(t.acc).stm && !(t._cp && DB.A.get(t._cp).stm)) { const k = Math.floor((ms(t.dt) - a) / (7 * 864e5)); wk.set(k, (wk.get(k) || 0) + t.amt); } });
      const wm = Math.max(1, ...wk.values()), bw = ((7 * 864e5) / (b - a)) * (W - 16);
      let g = [...wk].map(([k, v]) => `<rect x="${8 + k * bw}" y="${60 - (v / wm) * 44}" width="${Math.max(1, bw - 1)}" height="${(v / wm) * 44}" fill="#1B7A4A" opacity=".18"/>`).join("");
      g += `<line x1="8" x2="${W - 8}" y1="62" y2="62" stroke="var(--line)" stroke-width="2"/>`;
      g += L.map((e, i) => `<circle cx="${X(e.dt)}" cy="62" r="${e.auto ? 4 : 6}" fill="${tagc(e.tag)}" stroke="var(--card)" stroke-width="1.5"><title>${esc(dTh(e.dt))} · ${esc(e.title)}</title></circle>`).join("");
      for (let d = new Date(a), n = 0; d.getTime() <= b && n < 40; d.setUTCMonth(d.getUTCMonth() + 1), d.setUTCDate(1), n++) { const s = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-01 00:00`; if (ms(s) < a) continue; g += `<text x="${X(s)}" y="84" font-size="11" fill="var(--mut)">${TH_M[d.getUTCMonth()]} ${String((d.getUTCFullYear() + 543) % 100)}</text>`; }
      g += `<text x="8" y="12" font-size="11" fill="var(--mut)">แท่งสีเขียวจาง = เงินเข้าจากผู้เสียหายรายสัปดาห์</text>`;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
    };
    const ro = new ResizeObserver(draw); ro.observe(svg);
  }
  function timeline(box, L) {
    if (!L.length) { box.innerHTML = `<div class="empty">ไม่มีเหตุการณ์ตามตัวกรอง</div>`; return; }
    let m0 = "", h = "";
    L.forEach((e, i) => {
      const m = e.dt.slice(0, 7); if (m !== m0) { h += `<li class="mh">${TH_MF[m.slice(5) - 1]} ${+m.slice(0, 4) + 543}</li>`; m0 = m; }
      h += `<li class="ev ${e.auto ? "auto" : ""} click" data-ev="${i}" style="--c:${tagc(e.tag)}"><time>${esc(dTh(e.dt))}${e.auto && e.dt.slice(11) !== "00:00" ? "<br>" + esc(e.dt.slice(11, 16)) + " น." : ""}</time><span><b>${esc(e.title)}</b>${e.detail ? `<small>${esc(e.detail)}</small><br>` : ""}<small class="tagc" style="--c:${tagc(e.tag)}">${esc(e.tag)}${e.auto ? " · ระบบหาจากรายการเดินบัญชี" : ""}</small></span>${e.amt ? `<span class="am num">${fmtB(e.amt)}</span>` : "<span></span>"}</li>`;
    });
    box.innerHTML = `<ol class="tl mt">${h}</ol>`;
  }
  /* เลนรายบัญชี : แต่ละแถว = บัญชีที่มี statement ; จุดเหนือเส้น = เงินเข้า ใต้เส้น = เงินออก ; เส้นตั้งประ = เหตุการณ์ที่บันทึก */
  function lanes(box, L) {
    const months = [...new Set(DB.tx.map((t) => t.dt.slice(0, 7)))].sort();
    box.innerHTML = `<div class="an-r mt"><select id="lnMo" aria-label="ช่วงเวลา"><option value="">ทั้งช่วง</option>${months.map((m) => `<option value="${m}" ${CS.mo === m ? "selected" : ""}>${TH_MF[m.slice(5) - 1]} ${+m.slice(0, 4) + 543}</option>`).join("")}</select><span class="hint" style="margin:0">จุดเหนือเส้น = เงินเข้า (เขียว) · ใต้เส้น = เงินออก (แดง) · ส้ม = ถอนเงินสด · เส้นประ = เหตุการณ์ · กดจุดดูรายการ</span></div><div class="scroll mt"><svg class="ln" id="lnS" role="img" aria-label="เลนรายบัญชี"></svg></div>`;
    $("#lnMo", box).onchange = (e) => { CS.mo = e.target.value; csave(); lanes(box, L); };
    const svg = $("#lnS", box), A = DB.accounts.filter((a) => a.stm).sort((a, b) => b._in + b._out - (a._in + a._out));
    const T = DB.tx.filter((t) => !CS.mo || t.dt.startsWith(CS.mo)), EV = L.filter((e) => !e.auto && (!CS.mo || e.dt.startsWith(CS.mo)) && T.length && e.dt >= T[0].dt.slice(0, 10) && e.dt <= T[T.length - 1].dt);
    if (!T.length) { svg.outerHTML = `<div class="empty">ไม่มีรายการ</div>`; return; }
    const W = Math.max(760, box.clientWidth), LW = 170, rh = 56, H = 30 + A.length * rh + 10, a = ms(T[0].dt), b = Math.max(ms(T[T.length - 1].dt), a + 3600e3), X = (s) => LW + 8 + ((ms(s) - a) / (b - a)) * (W - LW - 20);
    const vm = Math.max(1, ...T.map((t) => Math.abs(t.amt))), R = (v) => 1.8 + 7 * Math.sqrt(v / vm);
    let g = EV.map((e) => `<line x1="${X(e.dt)}" x2="${X(e.dt)}" y1="22" y2="${H - 6}" stroke="${tagc(e.tag)}" stroke-dasharray="4 4" opacity=".7"><title>${esc(dTh(e.dt))} · ${esc(e.title)}</title></line>`).join("");
    const days = (b - a) / 864e5, step = days > 120 ? "m" : days > 20 ? "w" : "d";
    for (let d = new Date(a), n = 0; d.getTime() <= b && n < 60; n++) { const s = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")} 00:00`; if (ms(s) >= a) g += `<text x="${X(s)}" y="14" font-size="11" fill="var(--mut)">${d.getUTCDate()} ${TH_M[d.getUTCMonth()]}</text>`; if (step === "m") { d.setUTCMonth(d.getUTCMonth() + 1); d.setUTCDate(1); } else d.setUTCDate(d.getUTCDate() + (step === "w" ? 7 : 1)); }
    A.forEach((ac, i) => {
      const y = 30 + i * rh + rh / 2;
      g += `<line x1="${LW}" x2="${W - 8}" y1="${y}" y2="${y}" stroke="var(--line)"/><circle cx="12" cy="${y}" r="5" fill="${ac.owner ? perColor(ac.owner) : "#5B6B7F"}"/><text x="22" y="${y - 2}" font-size="12.5" font-weight="700" fill="var(--ink)">${esc(short(accName(ac), 19))}</text><text x="22" y="${y + 13}" font-size="11" fill="var(--mut)">${esc(ac.bank)} ${esc(ac.no)}</text>`;
      g += T.filter((t) => t.acc === ac.id).map((t) => { const c = t.amt > 0 ? "#1B7A4A" : isCash(t) ? "#C77700" : "#C62828", r = R(Math.abs(t.amt)); return `<circle cx="${X(t.dt)}" cy="${y + (t.amt > 0 ? -1 : 1) * (r + 2)}" r="${r}" fill="${c}" fill-opacity=".55" data-tid="${esc(t.id)}" style="cursor:pointer"><title>${esc(dtTh(t.dt))} · ${esc(t.ch)} ${fmtB(Math.abs(t.amt))}</title></circle>`; }).join("");
    });
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
    svg.onclick = (e) => { const c = e.target.closest("[data-tid]"); if (c) { e.stopPropagation(); showTx(c.dataset.tid); } };
  }

  /* =====================================================
     ผู้ต้องหา / ข้อหา
     ===================================================== */
  function evidence(pid) {
    const E = E_(), own = new Set(DB.accounts.filter((a) => a.owner === pid).map((a) => a.id));
    const r = { acc: own.size, stm: DB.accounts.filter((a) => own.has(a.id) && a.stm).length, actN: 0, actV: 0, flowV: 0, cash: 0, cashN: 0 };
    if (E) E.acts.forEach((a) => { if ((a.acc && own.has(a.acc)) || (!a.acc && a.per === pid)) { r.actN++; r.actV += a.amt; } a.steps.forEach((s) => { if (s.toK.startsWith("a:") && own.has(s.toK.slice(2)) && !own.has(s.from)) r.flowV += s.v; else if (s.toK === "p:" + pid) r.flowV += s.v; }); });
    DB.tx.forEach((t) => { if (own.has(t.acc) && t.amt < 0 && isCash(t)) { r.cash -= t.amt; r.cashN++; } });
    return r;
  }
  function chargesPage(el) {
    const ids = [...new Set([...DB.persons.filter((p) => p.role === "ผู้ต้องหา").map((p) => p.id), ...DB.charges.map((c) => c.person)])].filter((id) => DB.P.get(id));
    const names = [...new Set(DB.charges.map((c) => c.charge))], st = new Map(); DB.charges.forEach((c) => st.set(c.status, (st.get(c.status) || 0) + 1));
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ผู้ต้องหา / ข้อหา</h1><p class="muted" style="margin:.35em 0 0">${fmt0(ids.length)} ราย · ${fmt0(DB.charges.length)} ข้อหา · ${[...st].map(([k, v]) => `${esc(k)} ${v}`).join(" · ")}</p></div>
      <section class="card"><h2>ตารางข้อหา</h2>${names.length ? `<div class="scroll"><table class="tbl mx"><thead><tr><th>ผู้ต้องหา</th>${names.map((n) => `<th>${esc(n)}</th>`).join("")}</tr></thead><tbody>${ids.map((id) => `<tr><td>${perDot(id)}<a href="#" data-cper="${id}">${esc(DB.P.get(id).name)}</a></td>${names.map((n) => { const c = DB.charges.find((x) => x.person === id && x.charge === n); return `<td>${c ? `<span class="y" title="${esc(c.law)} · ${esc(c.status)}">✓</span>` : ""}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div>` : `<div class="empty">ยังไม่มีข้อหาในข้อมูล</div>`}</section>
      ${ids.map((id, i) => { const p = DB.P.get(id), ch = DB.charges.filter((c) => c.person === id), ev = evidence(id);
        return `<article class="sc" id="sc-${esc(id)}" style="--c:${p.color}"><div class="l">${faceHTML(p, "av")}<b>ผู้ต้องหาที่ ${i + 1}</b><small>${esc(p.role || "")}</small></div><div class="r">
          <div><h2>${esc(p.name)}</h2><p class="muted" style="margin:.2em 0 0">${esc(p.note || "")}${(p.alias || []).length ? " · ชื่ออื่น " + esc(p.alias.join(", ")) : ""}</p></div>
          ${p.facts ? `<p class="facts"><b>พฤติการณ์</b><br>${esc(p.facts)}</p>` : ""}
          <div class="ev4"><div><small>บัญชีในชื่อ</small><b class="num">${ev.acc}</b> <small>มี statement ${ev.stm}</small></div><div><small>กรรมฟอกเงินเข้าบัญชีโดยตรง</small><b class="num">${fmt0(ev.actN)} กรรม</b><small>${fmtB(ev.actV)} บาท</small></div><div><small>เงินจากกรรมที่ไหลเข้าบัญชี (ตามสัดส่วน ทุกทอด)</small><b class="num">${fmtK(ev.flowV)}</b><small>${fmtB(ev.flowV)} บาท</small></div><div><small>ถอนเงินสดจากบัญชีในชื่อ</small><b class="num">${fmtK(ev.cash)}</b><small>${fmt0(ev.cashN)} ครั้ง</small></div></div>
          ${ch.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>ข้อหา</th><th>บทกฎหมาย</th><th>สถานะ</th></tr></thead><tbody>${ch.map((c) => `<tr><td><b>${esc(c.charge)}</b></td><td>${esc(c.law)}</td><td>${esc(c.status)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">ยังไม่มีข้อหา</p>`}
          <div class="acts2"><button type="button" class="btn" data-cper="${id}">หน้าบุคคล</button><button type="button" class="btn" data-draft="p:${id}">ร่างคำให้การ ส ๕๖-๕</button>${DB.accounts.some((a) => a.owner === id && a.stm) ? `<button type="button" class="btn" data-ana="${DB.accounts.filter((a) => a.owner === id && a.stm).map((a) => a.id).join(",")}">วิเคราะห์เส้นเงิน</button>` : ""}</div></div></article>`; }).join("")}
      <p class="hint">ตัวเลขกรรมฟอกเงินใช้เกณฑ์เดียวกับเมนูไล่เงินเรียงกรรม · “ไหลเข้าบัญชี” นับเฉพาะเงินที่มาจากบัญชีของผู้อื่น ไม่นับการโอนระหว่างบัญชีของตนเอง</p></div>`;
    el.onclick = (e) => { const b = e.target.closest("[data-cper]"); if (b) { e.preventDefault(); e.stopPropagation(); go("acct", { per: b.dataset.cper }); } };
  }

  /* =====================================================
     สรุปทางการ
     ===================================================== */
  function briefDoc() {
    const B = DB.brief || {}, E = E_(), sus = [...new Set([...DB.persons.filter((p) => p.role === "ผู้ต้องหา").map((p) => p.id), ...DB.charges.map((c) => c.person)])].filter((id) => DB.P.get(id));
    const stm = DB.accounts.filter((a) => a.stm), cash = DB.tx.filter((t) => t.amt < 0 && isCash(t) && DB.A.get(t.acc).stm).reduce((s, t) => s - t.amt, 0);
    const fr = E ? E.fraud : [], ac = E ? E.acts : [], fs = fr.reduce((s, f) => s + f.amt, 0), ls = ac.reduce((s, a) => s + a.amt, 0);
    const endT = new Map(); ac.forEach((a) => a.endL.forEach((e) => { const k = e.k === "cash" ? "ถอนเป็นเงินสด" : e.k.startsWith("stay") ? "ยังค้างอยู่ในบัญชี" : e.lab.replace(/ · [A-Z]+.*$/, "").replace(/ \(.*\)$/, ""); endT.set(k, (endT.get(k) || 0) + e.v); }));
    const ends = [...endT].sort((a, b) => b[1] - a[1]);
    const hid = new Set(); DB.tx.forEach((t) => { if (!t._cp && t.cpName && !isCash(t)) { const m = matchPerson(t.cpName); if (m && suspectish(m.id) && !DB.accounts.some((a) => a.owner === m.id && String(a.no).replace(/\D/g, "") === String(t.cpNo || "").replace(/\D/g, ""))) hid.add(t.cpNo || t.cpName); } });
    const prog = DB.events.filter((e) => /คดี|สืบสวน|สอบสวน|ประชุม/.test(e.tag || "")).sort((a, b) => (a.dt < b.dt ? -1 : 1)).slice(-8);
    const wit = fr.filter((f) => f.wit).length;
    let n = 0; const H = (t) => `<h2>${++n}. ${t}</h2>`;
    return `<div class="paper" id="paper">
      <h1>${esc(B.subject || "สรุปข้อเท็จจริงคดี")}</h1><p class="c">${esc(DB.case || "")}</p><p class="c note">${esc([DB.caseNo, DB.unit].filter(Boolean).join(" · "))}</p>
      <div class="kv"><b>เรียน</b><span>${esc(B.to || "ผู้บังคับบัญชา")}</span><b>วันที่</b><span>${esc(thToday())}</span>${DB.sample ? "<b>หมายเหตุ</b><span>ข้อมูลสมมติเพื่อทดลองระบบ</span>" : ""}</div>
      ${H("ข้อเท็จจริงโดยย่อ")}<p>${esc(B.facts || DB.summary || "-")}</p>
      ${H("ผู้ต้องหาและข้อหา")}${sus.length ? `<table><tr><th>ที่</th><th>ผู้ต้องหา</th><th>ข้อหา</th><th>สถานะ</th></tr>${sus.map((id, i) => { const ch = DB.charges.filter((c) => c.person === id); return `<tr><td>${i + 1}</td><td>${esc(DB.P.get(id).name)}${DB.P.get(id).note ? `<br><span class="note">${esc(DB.P.get(id).note)}</span>` : ""}</td><td>${ch.map((c) => `${esc(c.charge)} (${esc(c.law)})`).join("<br>") || "-"}</td><td>${[...new Set(ch.map((c) => c.status))].map(esc).join("<br>") || "-"}</td></tr>`; }).join("")}</table>` : "<p>-</p>"}
      ${H("ผลการวิเคราะห์เส้นทางการเงิน")}<table>
        <tr><td>บัญชีที่เกี่ยวข้อง</td><td class="r">${fmt0(DB.accounts.length)} บัญชี (ได้รับ statement แล้ว ${fmt0(stm.length)} บัญชี)</td></tr>
        <tr><td>ช่วงเวลาของ statement</td><td class="r">${esc(dTh(DB.lo))} – ${esc(dTh(DB.hi))} (${fmt0(DB.tx.length)} รายการ)</td></tr>
        ${E ? `<tr><td>เงินที่ผู้เสียหายโอนเข้าบัญชีต้นทาง</td><td class="r">${fmtB(fs)} บาท (${fmt0(fr.length)} กรรมฉ้อโกง)</td></tr>
        <tr><td>เงินที่ออกจากบัญชีต้นทางไปยังบุคคลอื่น</td><td class="r">${fmtB(ls)} บาท (${fmt0(ac.length)} กรรมฟอกเงิน)</td></tr>
        <tr><td>รายการที่ไม่นับเป็นกรรม</td><td class="r">${fmtB(E.skip.reduce((s, x) => s - x.t.amt, 0))} บาท (${fmt0(E.skip.length)} รายการ)</td></tr>` : ""}
        <tr><td>ถอนเป็นเงินสดจากบัญชีในคดีทั้งหมด</td><td class="r">${fmtB(cash)} บาท</td></tr></table>
      ${ends.length ? `<p>เงินจากกรรมฟอกเงินไล่ตามสัดส่วนแล้วไปจบที่ ${ends.slice(0, 5).map(([k, v]) => `${esc(k)} ${fmtB(v)} บาท (ร้อยละ ${((v / (ls || 1)) * 100).toFixed(1)})`).join(" ")}${ends.length > 5 ? ` และอื่น ๆ อีก ${ends.length - 5} ปลายทาง` : ""}</p>` : ""}
      ${H("ความคืบหน้า")}${prog.length ? `<table><tr><th>วันที่</th><th>การดำเนินการ</th></tr>${prog.map((e) => `<tr><td>${esc(dTh(e.dt))}</td><td>${esc(e.title)}${e.detail ? ` — ${esc(e.detail)}` : ""}</td></tr>`).join("")}</table>` : "<p>-</p>"}
      ${H("ข้อสังเกต")}<ol>${hid.size ? `<li>พบบัญชีนอกคดี ${fmt0(hid.size)} บัญชีที่ชื่อเจ้าของตรงกับบุคคลในคดี ควรขอ statement เพิ่มเติม</li>` : ""}${wit ? `<li>ผู้โอนเงินที่เป็นพยานหรือผู้เสียหายในคดี ${fmt0(wit)} กรรม สามารถใช้ยืนยันการโอนเงินได้</li>` : ""}<li>การไล่ทอดถัดไปเป็นการไล่ตามสัดส่วนตามลำดับเวลา เป็นข้อสันนิษฐาน ไม่ใช่การระบุตัวเงิน</li><li>ตัวเลขจาก statement ต้องตรวจทานกับเอกสารต้นฉบับก่อนอ้างอิง</li></ol>
      ${H("สิ่งที่จะดำเนินการต่อ")}${(B.next || []).length ? `<ol>${B.next.map((x) => `<li>${esc(x)}</li>`).join("")}</ol>` : "<p>-</p>"}
      <p>จึงเรียนมาเพื่อโปรดทราบ</p>
      <div class="sig">(ลงชื่อ) ...........................................<br>(...........................................)<br>${esc(DB.unit || "")}</div></div>`;
  }
  function briefPage(el) {
    el.innerHTML = `<div class="grid"><div class="an-hd rp-hide"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">สรุปทางการ</h1><p class="muted" style="margin:.35em 0 0">เอกสารสรุปสำหรับผู้บังคับบัญชา ตัวเลขดึงจากข้อมูลในระบบทุกครั้งที่เปิด · ข้อความเรียน/ข้อเท็จจริง/สิ่งที่จะทำต่อ มาจาก “brief” ในไฟล์ข้อมูล</p></div>
      <div class="rp-tb rp-hide"><button type="button" class="btn pri" id="bfDoc">ดาวน์โหลดเป็น Word (.doc)</button><button type="button" class="btn" id="bfPr">พิมพ์</button><button type="button" class="btn" id="bfCp">คัดลอกข้อความ</button></div>
      ${briefDoc()}</div>`;
    $("#bfDoc", el).onclick = () => downloadDoc("สรุปทางการ", $("#paper", el).innerHTML);
    $("#bfPr", el).onclick = printPaper;
    $("#bfCp", el).onclick = () => copyText($("#paper", el).innerText, "คัดลอกข้อความสรุปแล้ว");
  }

  reg("case", { render: (el) => casePage(el) });
  reg("charges", { render: (el) => chargesPage(el) });
  reg("brief", { render: (el) => briefPage(el) });
})();
