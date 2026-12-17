/* เมนู ประเด็นนำสืบ (iss) และ บัตรเครดิต (cc)
   ประเด็นนำสืบ : DB.issues [{ id, title, charge, owner, status, due, ev:[{t: wit|acc|per|tx|cc|text, r}], note }]
     เปลี่ยนสถานะ / บันทึกความคืบหน้าในเว็บได้ เก็บในเครื่องนี้ (cib_iss_local) แล้ว "คัดลอกการแก้ไข" ส่งให้ผู้ดูแลรวมเข้าไฟล์ข้อมูล
   บัตรเครดิต : DB.cc = { cards:[{ id, owner, bank, issuer, no, limit }], tx:[{ id, card, dt, amt, merchant, cat }] }
     การชำระบัตรหาจากรายการเดินบัญชีที่ช่องทาง/รายละเอียดมีคำว่า "บัตรเครดิต" */
"use strict";
(() => {
  const CSS = `
.is-k{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:0;border-radius:var(--r);overflow:hidden;background:var(--navy);color:#fff}
.is-k>div{padding:20px 22px}
.is-k small{color:#B9C7D8}
.is-k .big{font-size:clamp(2rem,5vw,3rem);font-weight:800;line-height:1;color:#FFD403}
.is-k .bar{display:flex;height:16px;border-radius:8px;overflow:hidden;margin:12px 0 8px;background:#0A3A6B}
.is-k .bar i{display:block;height:100%}
.is-k .lg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.86rem}
.is-k .lg span{display:inline-flex;align-items:center;gap:6px}
.is-k .lg span::before{content:"";width:10px;height:10px;border-radius:3px;background:var(--c)}
.is-k .r{background:#0A3A6B;display:grid;gap:8px;align-content:center}
.is-k .r b{font-size:1.4rem;color:#fff}
@media (max-width:700px){.is-k{grid-template-columns:minmax(0,1fr)}}
.kb{display:grid;grid-template-columns:repeat(4,minmax(200px,1fr));gap:12px;overflow-x:auto;padding-bottom:6px;margin-top:12px}
.kb .col{background:var(--soft);border-radius:12px;padding:10px;display:grid;gap:8px;align-content:start;border-top:5px solid var(--c)}
.kb .col h3{margin:2px 4px 4px;font-size:.95rem;color:var(--c)}
.kc{display:grid;gap:6px;padding:12px;border-radius:10px;background:var(--card);border:1px solid var(--line);text-align:left;color:var(--ink);box-shadow:var(--shadow)}
.kc:hover{border-color:var(--acc)}
.kc b{line-height:1.35}
.kc small{color:var(--mut)}
.kc .meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.late{color:#B3261E;font-weight:700}
.loc{display:inline-block;padding:0 8px;border-radius:20px;background:#FFD403;color:#00264D;font-size:.72rem;font-weight:700}
.evl{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.evl li{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--soft)}
.evl .t{flex:none;font-size:.75rem;font-weight:700;color:var(--mut);width:5.5em}
.isf{display:grid;gap:10px;margin-top:14px}
.isf label{display:grid;gap:4px;font-size:.88rem;color:var(--mut)}
.isf select,.isf textarea{min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink);font-family:inherit}
.cc-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:12px}
.ccd{position:relative;padding:18px 20px;border-radius:16px;color:#fff;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 55%,#000));min-height:160px;display:grid;align-content:space-between;box-shadow:0 8px 24px rgba(0,0,0,.18);border:0;text-align:left}
.ccd[aria-pressed=true]{outline:4px solid #FFD403;outline-offset:2px}
.ccd .chip2{width:38px;height:28px;border-radius:6px;background:linear-gradient(135deg,#F3D27A,#B8892E)}
.ccd .no{font-size:1.15rem;letter-spacing:.12em;font-variant-numeric:tabular-nums}
.ccd small{opacity:.85}
.ccd .sp{position:absolute;right:18px;top:16px;text-align:right}
.ccd .sp b{display:block;font-size:1.3rem}
.ccm{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(44px,1fr);gap:6px;align-items:end;height:220px}
.ccm .c{display:grid;grid-template-rows:1fr auto auto;height:100%;gap:3px}
.ccm .st{display:flex;flex-direction:column-reverse;justify-content:flex-start;height:100%}
.ccm .st i{display:block;width:70%;margin:0 auto}
.ccm .c>span{text-align:center;font-size:.75rem;color:var(--mut);white-space:nowrap}
.ccm .c .dn{height:4px;width:70%;margin:0 auto;border-radius:2px;background:#1B7A4A}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

  /* =====================================================
     ประเด็นนำสืบ
     ===================================================== */
  const STS = [["ยังไม่เริ่ม", "#6B7A8F"], ["กำลังดำเนินการ", "#1565C0"], ["ติดปัญหา", "#B3261E"], ["เสร็จแล้ว", "#1B7A4A"]];
  const sc = (s) => (STS.find((x) => x[0] === s) || [, "#6B7A8F"])[1];
  const IS = Object.assign({ v: "tbl", ch: "", own: "", st: "" }, LS.get("cib_iss", {}));
  const isave = () => LS.set("cib_iss", IS);
  const LOC = () => LS.get("cib_iss_local", {}) || {};
  const issues = () => { const L = LOC(); return (DB.issues || []).map((x) => Object.assign({}, x, L[x.id] ? { status: L[x.id].status || x.status, note: L[x.id].note ?? x.note, _loc: L[x.id] } : {})); };
  const late = (x) => x.status !== "เสร็จแล้ว" && x.due && x.due < todayStr();
  const EVT = { wit: "คำให้การ", acc: "บัญชี", per: "บุคคล", tx: "รายการ", cc: "บัตรเครดิต", text: "เอกสาร" };
  function evHtml(e) {
    if (e.t === "acc") { const a = DB.A.get(e.r); return a ? `${a.owner ? perDot(a.owner) : ""}<a href="#" data-acc="${a.id}">${esc(accName(a))} · ${esc(a.bank)} ${esc(a.no)}</a>` : esc(e.r); }
    if (e.t === "per") { const p = DB.P.get(e.r); return p ? `${perDot(p.id)}<a href="#" data-per="${p.id}">${esc(p.name)}</a>` : esc(e.r); }
    if (e.t === "tx") return `<a href="#" data-txid="${esc(e.r)}">รายการ ${esc(e.r)}</a>`;
    if (e.t === "wit") { const w = (DB.wit || []).find((x) => x.id === e.r); const n = w ? (w.person && DB.P.get(w.person) ? DB.P.get(w.person).name : w.name) : e.r; return `<a href="#" data-wit="${esc(e.r)}">คำให้การ ${esc(n)}</a>${w ? ` <small class="muted">${esc(w.status)}</small>` : ""}`; }
    if (e.t === "cc") { const c = ((DB.cc || {}).cards || []).find((x) => x.id === e.r); return `<a href="#" data-tab="cc">บัตร ${esc(c ? c.no : e.r)}</a>`; }
    return esc(e.r);
  }
  function issPage(el) {
    const L = issues(), chs = [...new Set(L.map((x) => x.charge).filter(Boolean))], owns = [...new Set(L.map((x) => x.owner).filter(Boolean))];
    const V = L.filter((x) => (!IS.ch || x.charge === IS.ch) && (!IS.own || x.owner === IS.own) && (!IS.st || x.status === IS.st));
    const done = L.filter((x) => x.status === "เสร็จแล้ว").length, nl = L.filter(late).length, nloc = Object.keys(LOC()).length;
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ประเด็นนำสืบ</h1><p class="muted" style="margin:.35em 0 0">ประเด็นที่ต้องพิสูจน์ตามข้อหา ผู้รับผิดชอบ และพยานหลักฐานที่ผูกไว้</p></div>
      ${L.length ? `<div class="is-k"><div><small>ความคืบหน้า</small><div class="big num">${Math.round((done / L.length) * 100)}%</div><div class="bar">${STS.map(([s, c]) => { const n = L.filter((x) => x.status === s).length; return n ? `<i style="width:${(n / L.length) * 100}%;background:${c}" title="${s} ${n}"></i>` : ""; }).join("")}</div><div class="lg">${STS.map(([s, c]) => `<span style="--c:${c}">${s} ${L.filter((x) => x.status === s).length}</span>`).join("")}</div></div>
        <div class="r"><div><small>ทั้งหมด</small><br><b class="num">${fmt0(L.length)} ประเด็น</b></div><div><small>เลยกำหนด</small><br><b class="num" style="color:${nl ? "#FF8A80" : "#fff"}">${fmt0(nl)} ประเด็น</b></div>${nloc ? `<div><small>แก้ไขในเครื่องนี้</small><br><b class="num">${nloc} ประเด็น</b></div>` : ""}</div></div>` : ""}
      <section class="card"><div class="an-r"><select id="isCh" aria-label="ข้อหา"><option value="">ทุกข้อหา</option>${chs.map((c) => `<option ${IS.ch === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><select id="isOw" aria-label="ผู้รับผิดชอบ"><option value="">ทุกผู้รับผิดชอบ</option>${owns.map((c) => `<option ${IS.own === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><select id="isSt" aria-label="สถานะ"><option value="">ทุกสถานะ</option>${STS.map(([s]) => `<option ${IS.st === s ? "selected" : ""}>${s}</option>`).join("")}</select>
          ${nloc ? `<button type="button" class="btn" id="isExp">คัดลอกการแก้ไขส่งผู้ดูแล</button><button type="button" class="btn red" id="isClr">ล้างการแก้ไขในเครื่อง</button>` : ""}</div>
        <div class="vt mt" role="tablist">${[["tbl", "ตารางตามข้อหา"], ["kb", "กระดานตามสถานะ"]].map(([k, l]) => `<button type="button" role="tab" data-iv="${k}" aria-selected="${IS.v === k}">${l}</button>`).join("")}</div>
        <div id="isV">${!L.length ? `<div class="empty">ยังไม่มีประเด็นนำสืบในข้อมูล (หมวด issues)</div>` : IS.v === "kb" ? board(V) : table(V)}</div></section></div>`;
    const set = (k) => (e) => { IS[k] = e.target.value; isave(); issPage(el); };
    $("#isCh", el).onchange = set("ch"); $("#isOw", el).onchange = set("own"); $("#isSt", el).onchange = set("st");
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-iv]"); if (b) { IS.v = b.dataset.iv; isave(); issPage(el); } };
    if ($("#isExp", el)) $("#isExp", el).onclick = () => copyText(JSON.stringify({ issues_update: LOC(), from: guardDev(), at: todayStr() }, null, 1), "คัดลอกการแก้ไขแล้ว ส่งให้ผู้ดูแลระบบรวมเข้าไฟล์ข้อมูล");
    if ($("#isClr", el)) $("#isClr", el).onclick = () => { openModal("ล้างการแก้ไขในเครื่องนี้", `<p>สถานะและบันทึกที่แก้ในเครื่องนี้ ${Object.keys(LOC()).length} ประเด็นจะหายไป และกลับไปใช้ค่าจากไฟล์ข้อมูล ควรกด “คัดลอกการแก้ไขส่งผู้ดูแล” ก่อน</p><div class="pact"><button type="button" class="btn red" id="isClr2">ล้างการแก้ไข</button><button type="button" class="btn" data-close>ยกเลิก</button></div>`); $("#isClr2").onclick = () => { LS.del("cib_iss_local"); closeModal(); issPage(el); }; };
    el.onclick = (e) => { const r = e.target.closest("[data-is]"); if (r && !e.target.closest("a")) { e.preventDefault(); issDetail(r.dataset.is, el); } };
  }
  const meta = (x) => `<span class="sts" style="--c:${sc(x.status)}">${esc(x.status)}</span>${x.due ? `<small class="${late(x) ? "late" : "muted"}">${late(x) ? "เลยกำหนด " : "กำหนด "}${esc(dTh(x.due))}</small>` : ""}${x._loc ? `<span class="loc">แก้ในเครื่อง</span>` : ""}`;
  function table(V) {
    if (!V.length) return `<div class="empty">ไม่พบประเด็นตามตัวกรอง</div>`;
    const G = [...new Set(V.map((x) => x.charge || "ไม่ระบุข้อหา"))];
    return G.map((g) => `<h3 style="margin:18px 0 8px;font-size:1rem;color:var(--nv)">${esc(g)}</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>ประเด็น</th><th>ผู้รับผิดชอบ</th><th>สถานะ</th><th>พยานหลักฐาน</th></tr></thead><tbody>${V.filter((x) => (x.charge || "ไม่ระบุข้อหา") === g).map((x) => `<tr class="click" data-is="${esc(x.id)}"><td><b>${esc(x.title)}</b>${x.note ? `<br><small class="muted">${esc(x.note)}</small>` : ""}</td><td>${esc(x.owner || "-")}</td><td><div class="meta" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">${meta(x)}</div></td><td>${(x.ev || []).length ? (x.ev || []).slice(0, 3).map(evHtml).join("<br>") + ((x.ev || []).length > 3 ? `<br><small class="muted">อีก ${(x.ev || []).length - 3} รายการ</small>` : "") : '<span class="muted">ยังไม่มี</span>'}</td></tr>`).join("")}</tbody></table></div>`).join("");
  }
  function board(V) {
    return `<div class="kb">${STS.map(([s, c]) => { const X = V.filter((x) => x.status === s); return `<div class="col" style="--c:${c}"><h3>${s} (${X.length})</h3>${X.map((x) => `<button type="button" class="kc" data-is="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(x.charge || "")} · ${esc(x.owner || "")}</small><span class="meta">${meta(x)}</span><small>หลักฐาน ${(x.ev || []).length} รายการ</small></button>`).join("") || `<small class="muted" style="padding:6px">ไม่มี</small>`}</div>`; }).join("")}</div>`;
  }
  function issDetail(id, el) {
    const x = issues().find((i) => i.id === id); if (!x) return;
    openModal(x.title, `${kv([["ข้อหา", esc(x.charge || "-")], ["ผู้รับผิดชอบ", esc(x.owner || "-")], ["สถานะ", meta(x)], ["กำหนดเสร็จ", x.due ? esc(dTh(x.due)) : "-"]])}
      <h3 style="margin:16px 0 8px;font-size:1rem">พยานหลักฐานที่ผูกไว้</h3>${(x.ev || []).length ? `<ul class="evl">${x.ev.map((e) => `<li><span class="t">${EVT[e.t] || e.t}</span><span>${evHtml(e)}</span></li>`).join("")}</ul>` : `<p class="muted">ยังไม่มี</p>`}
      <div class="isf"><label>เปลี่ยนสถานะ (บันทึกในเครื่องนี้)<select id="isS">${STS.map(([s]) => `<option ${x.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></label>
        <label>บันทึกความคืบหน้า<textarea id="isN" rows="3">${esc(x.note || "")}</textarea></label>
        <div class="pact"><button type="button" class="btn pri" id="isSave">บันทึก</button>${(x.ev || []).some((e) => e.t === "per" || e.t === "wit") ? `<button type="button" class="btn" data-draft="${esc((() => { const e = x.ev.find((e) => e.t === "per") || x.ev.find((e) => e.t === "wit"); if (e.t === "per") return "p:" + e.r; const w = (DB.wit || []).find((w) => w.id === e.r); return w && w.person ? "p:" + w.person : "d:" + nameKey(w ? w.name : ""); })())}">ร่างคำให้การที่เกี่ยวข้อง</button>` : ""}</div></div>`);
    $("#isSave").onclick = () => { const L = LOC(); L[id] = { status: $("#isS").value, note: $("#isN").value, at: todayStr() }; LS.set("cib_iss_local", L); closeModal(); toast("บันทึกแล้ว (เฉพาะเครื่องนี้)"); issPage(el); };
  }

  /* =====================================================
     บัตรเครดิต
     ===================================================== */
  const CS = Object.assign({ card: "", cat: "", mo: "", q: "", pg: 0 }, LS.get("cib_cc", {}));
  const csave = () => LS.set("cib_cc", CS);
  const CATC = ["#9E7C00", "#1565C0", "#C62828", "#00838F", "#E65100", "#6A1B9A", "#2E7D32", "#5D4037", "#AD1457", "#455A64"];
  function ccPage(el) {
    const C = DB.cc || {}, cards = C.cards || [], T = C.tx || [];
    if (!cards.length) { el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;color:var(--nv)">บัตรเครดิต</h1></div><div class="card empty">ยังไม่มีข้อมูลบัตรเครดิต (หมวด cc ในไฟล์ข้อมูล)</div></div>`; return; }
    const cats = [...new Set(T.map((t) => t.cat || "อื่น ๆ"))].sort((a, b) => T.filter((t) => t.cat === b).reduce((s, t) => s + t.amt, 0) - T.filter((t) => t.cat === a).reduce((s, t) => s + t.amt, 0));
    const ccol = (c) => CATC[cats.indexOf(c) % CATC.length];
    const q = CS.q.trim().toLowerCase(), F = T.filter((t) => (!CS.card || t.card === CS.card) && (!CS.cat || t.cat === CS.cat) && (!CS.mo || t.dt.startsWith(CS.mo)) && (!q || (t.merchant + " " + t.cat).toLowerCase().includes(q)));
    const tot = F.reduce((s, t) => s + t.amt, 0);
    /* ชำระบัตรจากบัญชีธนาคาร */
    const pays = DB.tx.filter((t) => t.amt < 0 && /บัตรเครดิต/.test((t.ch || "") + " " + (t.desc || "") + " " + (t.cpName || "")));
    const payOf = (c) => pays.filter((t) => { const tail = String(c.no).replace(/\D/g, "").slice(-4); return tail && String((t.cpName || "") + (t.cpNo || "")).includes(tail); });
    /* รายเดือน : ยอดใช้จ่ายตามหมวด เทียบเงินที่ผู้เสียหายโอนเข้า (เส้นเขียวใต้แท่ง) */
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null, fin = new Map(); if (E) E.fraud.forEach((f) => { const m = f.dt.slice(0, 7); fin.set(m, (fin.get(m) || 0) + f.amt); });
    const months = [...new Set(T.filter((t) => !CS.card || t.card === CS.card).map((t) => t.dt.slice(0, 7)))].sort();
    const mo = new Map(months.map((m) => [m, new Map()])); T.forEach((t) => { if (CS.card && t.card !== CS.card) return; const m = mo.get(t.dt.slice(0, 7)); m.set(t.cat, (m.get(t.cat) || 0) + t.amt); });
    const mmax = Math.max(1, ...[...mo.values()].map((m) => [...m.values()].reduce((s, v) => s + v, 0))), fmax = Math.max(1, ...fin.values());
    const byCat = new Map(), byM = new Map(); F.forEach((t) => { byCat.set(t.cat, (byCat.get(t.cat) || 0) + t.amt); if (!byM.has(t.merchant)) byM.set(t.merchant, { v: 0, n: 0, c: t.cat }); const m = byM.get(t.merchant); m.v += t.amt; m.n++; });
    const CL = [...byCat].sort((a, b) => b[1] - a[1]), ML = [...byM].sort((a, b) => b[1].v - a[1].v);
    const PG = 50, np = Math.max(1, Math.ceil(F.length / PG)); CS.pg = Math.min(CS.pg, np - 1);
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">บัตรเครดิต</h1><p class="muted" style="margin:.35em 0 0">${fmt0(cards.length)} บัตร · ${fmt0(T.length)} รายการ · กดบัตรเพื่อกรอง</p></div>
      <div class="cc-cards">${cards.map((c) => { const L = T.filter((t) => t.card === c.id), v = L.reduce((s, t) => s + t.amt, 0), p = DB.P.get(c.owner), pv = payOf(c).reduce((s, t) => s - t.amt, 0); return `<button type="button" class="ccd" data-card="${esc(c.id)}" aria-pressed="${CS.card === c.id}" style="--c:${p ? p.color : "#455A64"}"><span class="chip2"></span><span class="sp"><small>ใช้จ่ายรวม</small><b class="num">${fmtB(v)}</b><small>${fmt0(L.length)} รายการ</small></span><span class="no">${esc(c.no)}</span><span><b>${esc(p ? p.name : c.owner || "-")}</b><br><small>${esc(c.issuer || bankName(c.bank))}${c.limit ? ` · วงเงิน ${fmt0(c.limit)}` : ""}${pv ? ` · ชำระจากบัญชีในคดี ${fmtK(pv)}` : ""}</small></span></button>`; }).join("")}</div>
      <section class="card"><h2>ยอดใช้จ่ายรายเดือนตามหมวด${CS.card ? "" : "<small>ทุกบัตร</small>"}</h2>
        <div class="leg" style="display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.84rem;margin-bottom:8px">${cats.map((c) => `<span class="tagc" style="--c:${ccol(c)}">${esc(c)}</span>`).join("")}${fin.size ? `<span class="tagc" style="--c:#1B7A4A">แถบเขียวใต้เดือน = เงินที่ผู้เสียหายโอนเข้า</span>` : ""}</div>
        <div class="scroll"><div class="ccm" style="min-width:${months.length * 54}px">${months.map((m) => { const M = mo.get(m), s = [...M.values()].reduce((a, b) => a + b, 0); return `<button type="button" class="c" data-mo="${m}" style="border:0;background:none;padding:0;cursor:pointer" title="${mTh(m)} ใช้จ่าย ${fmtB(s)}${fin.get(m) ? ` · เงินผู้เสียหายเข้า ${fmtB(fin.get(m))}` : ""}"><span class="st" style="${CS.mo === m ? "outline:2px solid var(--acc);border-radius:4px" : ""}">${cats.map((c) => M.get(c) ? `<i style="height:${(M.get(c) / mmax) * 100}%;background:${ccol(c)}"></i>` : "").join("")}</span><span class="dn" style="opacity:${fin.get(m) ? 0.25 + 0.75 * (fin.get(m) / fmax) : 0}"></span><span>${mTh(m)}</span></button>`; }).join("")}</div></div>
        <p class="hint">${(() => { if (!fin.size) return "กดแท่งเดือนเพื่อกรอง"; const hot = months.filter((m) => fin.get(m) > fmax * 0.3), cold = months.filter((m) => !hot.includes(m)), avg = (L) => L.length ? L.reduce((s, m) => s + [...mo.get(m).values()].reduce((a, b) => a + b, 0), 0) / L.length : 0; return `เดือนที่มีเงินผู้เสียหายเข้ามาก ใช้จ่ายเฉลี่ย ${fmtB(avg(hot))} บาท/เดือน เทียบกับเดือนอื่น ${fmtB(avg(cold))} บาท/เดือน · กดแท่งเดือนเพื่อกรอง`; })()}</p></section>
      <section class="card"><div class="an-r"><select id="ccCat" aria-label="หมวด"><option value="">ทุกหมวด</option>${cats.map((c) => `<option ${CS.cat === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select><input type="search" id="ccQ" value="${esc(CS.q)}" placeholder="ค้นร้านค้า" aria-label="ค้นร้านค้า">${CS.card || CS.cat || CS.mo || CS.q ? `<button type="button" class="btn" id="ccClr">ล้างตัวกรอง</button>` : ""}</div>
        <p class="hint" style="margin:10px 0">${fmt0(F.length)} รายการ · รวม <b class="num">${fmtB(tot)}</b> บาท${CS.mo ? ` · ${esc(mTh(CS.mo))}` : ""}</p>
        <div class="grid g2"><div><h3 style="margin:0 0 8px;font-size:1rem;color:var(--nv)">ตามหมวด</h3><div class="hm-rows" style="display:grid;gap:9px">${CL.map(([c, v]) => `<div class="cpr" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px"><span class="tagc" style="--c:${ccol(c)}">${esc(c)}</span><b class="num">${fmtB(v)}</b><span style="grid-column:1/-1;height:7px;border-radius:4px;background:var(--soft);overflow:hidden"><i style="display:block;height:100%;width:${(v / CL[0][1]) * 100}%;background:${ccol(c)}"></i></span></div>`).join("")}</div></div>
          <div><h3 style="margin:0 0 8px;font-size:1rem;color:var(--nv)">ร้านค้าที่ใช้จ่ายมากที่สุด</h3><table class="tbl"><tbody>${ML.slice(0, 8).map(([m, x]) => `<tr><td><i class="pdot" style="background:${ccol(x.c)}"></i>${esc(m)}<br><small class="muted">${fmt0(x.n)} รายการ</small></td><td class="r num">${fmtB(x.v)}</td></tr>`).join("")}</tbody></table></div></div>
        <h3 style="margin:18px 0 8px;font-size:1rem;color:var(--nv)">รายการ</h3>
        <div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th><th>บัตร</th><th>ร้านค้า</th><th>หมวด</th><th class="r">จำนวนเงิน</th></tr></thead><tbody>${[...F].reverse().slice(CS.pg * PG, CS.pg * PG + PG).map((t) => { const c = cards.find((x) => x.id === t.card) || {}; return `<tr><td class="num">${dtTh(t.dt)}</td><td>${c.owner ? perDot(c.owner) : ""}${esc(String(c.no || "").slice(-4))}</td><td>${esc(t.merchant)}</td><td><span class="tagc" style="--c:${ccol(t.cat)}">${esc(t.cat)}</span></td><td class="r num">${fmtB(t.amt)}</td></tr>`; }).join("")}</tbody></table></div>
        <div class="pager"><span>หน้า ${CS.pg + 1}/${np}</span><button type="button" class="btn" data-cpg="-1" ${CS.pg ? "" : "disabled"}>ก่อนหน้า</button><button type="button" class="btn" data-cpg="1" ${CS.pg < np - 1 ? "" : "disabled"}>ถัดไป</button><button type="button" class="btn" id="ccCp">คัดลอกตาราง</button></div></section>
      ${pays.length ? `<section class="card"><h2>การชำระบัตรจากบัญชีในคดี<small>${fmt0(pays.length)} รายการ · ${fmtB(pays.reduce((s, t) => s - t.amt, 0))} บาท</small></h2>${txTable([...pays].reverse(), true)}<p class="hint">หาจากรายการเดินบัญชีที่มีคำว่า “บัตรเครดิต” · ใช้ตอบว่าหนี้บัตรถูกชำระด้วยเงินจากบัญชีใด</p></section>` : ""}</div>`;
    el.onclick = async (e) => {
      const c = e.target.closest("[data-card]"); if (c) { CS.card = CS.card === c.dataset.card ? "" : c.dataset.card; CS.pg = 0; csave(); return ccPage(el); }
      const m = e.target.closest("[data-mo]"); if (m) { CS.mo = CS.mo === m.dataset.mo ? "" : m.dataset.mo; CS.pg = 0; csave(); return ccPage(el); }
      const p = e.target.closest("[data-cpg]"); if (p) { CS.pg += +p.dataset.cpg; csave(); return ccPage(el); }
      if (e.target.id === "ccClr") { Object.assign(CS, { card: "", cat: "", mo: "", q: "", pg: 0 }); csave(); return ccPage(el); }
      if (e.target.id === "ccCp") copyText([["วันที่", "เวลา", "บัตร", "ร้านค้า", "หมวด", "จำนวนเงิน"].join("\t"), ...F.map((t) => [t.dt.slice(0, 10), t.dt.slice(11, 16), (cards.find((x) => x.id === t.card) || {}).no, t.merchant, t.cat, t.amt].join("\t"))].join("\n"), `คัดลอก ${fmt0(F.length)} รายการแล้ว`);
    };
    $("#ccCat", el).onchange = (e) => { CS.cat = e.target.value; CS.pg = 0; csave(); ccPage(el); };
    let tm = 0; $("#ccQ", el).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { CS.q = e.target.value; CS.pg = 0; csave(); ccPage(el); const i = $("#ccQ", el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  }

  reg("iss", { render: (el) => issPage(el) });
  reg("cc", { render: (el) => ccPage(el) });
})();
