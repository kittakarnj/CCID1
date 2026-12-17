/* เมนู ข้อต่อสู้ (defences) และ ข้อเสนอแนะ (recs)
   ข้อต่อสู้ : DB.defences [{ id, person, claim, counter, auto, status, ev:[{t,r}] }]
     auto = ตัวเลขหักล้างที่คำนวณสดจากข้อมูล : help (ช่วยเหลือจริง) · own (เงินส่วนตัว) · mule (บัญชีม้า) · assets (ทรัพย์สิน) · spouse (เงินจากคู่สมรส/ผู้ต้องหาอื่น) · cash (เงินสด)
     สถานะ/ข้อหักล้าง แก้ในเครื่องได้ (EDITS "def") · ส่งออกสรุปข้อต่อสู้และข้อหักล้าง (Word)
   ข้อเสนอแนะ : DB.recs [{ id, date, by, text, status, reason }] (EDITS "recs") + ข้อเสนอจากระบบที่คำนวณจากสภาพข้อมูล รับเป็นงาน/ข้อเสนอได้ */
"use strict";
(() => {
  const CSS = `
.df{display:grid;gap:16px}
.dfc{border:1px solid var(--line);border-radius:var(--r);background:var(--card);box-shadow:var(--shadow);overflow:hidden}
.dfc .q{position:relative;padding:18px 20px 16px 56px;background:var(--soft);border-left:6px solid var(--c)}
.dfc .q::before{content:"“";position:absolute;left:16px;top:2px;font-size:3.4rem;line-height:1;color:var(--c);font-family:Georgia,serif}
.dfc .q b{font-size:1.12rem;line-height:1.45}
.dfc .q small{display:block;margin-top:6px;color:var(--mut)}
.dfc .bd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;padding:16px 20px}
@media (max-width:800px){.dfc .bd{grid-template-columns:minmax(0,1fr)}}
.dfc h4{margin:0 0 6px;font-size:.85rem;color:var(--mut);font-weight:700}
.nb{border-radius:12px;padding:12px 14px;background:light-dark(#F1F6FF,#13213A);border:1px solid light-dark(#CFE0FF,#24406E)}
.nb .r{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px dashed var(--line);font-size:.93rem}
.nb .r:last-of-type{border:0}
.nb .r b{white-space:nowrap}
.nb .v{margin-top:8px;padding-top:8px;border-top:2px solid var(--acc);font-weight:700;color:var(--nv)}
.dfc .ft{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:10px 20px 16px}
.dfc textarea{width:100%;min-height:70px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font:inherit;font-size:16px;color:var(--ink)}
.sg{display:grid;gap:10px;margin-top:12px}
.sgi{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-left:5px solid var(--c);border-radius:12px;background:var(--card)}
.sgi .ic2{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:var(--c);color:#fff}
.sgi .ic2 svg{width:22px;height:22px}
.sgi small{color:var(--mut)}
.sgi .ac{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
@media (max-width:700px){.sgi{grid-template-columns:40px minmax(0,1fr)}.sgi .ac{grid-column:1/-1;justify-content:flex-start}}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const pct = (a, b) => (b ? ((a / b) * 100).toFixed(1) : "0.0") + "%";
  const E_ = () => (window.ACTS_ENGINE ? ACTS_ENGINE() : null);
  const own = (pid) => DB.accounts.filter((a) => a.owner === pid);
  const inCamp = (d) => (DB.camp || []).some((c) => d.slice(0, 10) >= c.from && d.slice(0, 10) <= c.to);
  const accA = (a) => `<a href="#" data-acc="${a.id}">${esc(short(accName(a), 22))} ${esc(a.bank)}</a>`;
  function evLink(e) {
    if (e.t === "acc") { const a = DB.A.get(e.r); return a ? `บัญชี ${accA(a)}` : esc(e.r); }
    if (e.t === "per") { const p = DB.P.get(e.r); return p ? `บุคคล ${perDot(p.id)}<a href="#" data-per="${p.id}">${esc(p.name)}</a>` : esc(e.r); }
    if (e.t === "wit") { const w = (DB.wit || []).find((x) => x.id === e.r); return `คำให้การ <a href="#" data-wit="${esc(e.r)}">${esc(w ? (w.person && DB.P.get(w.person) ? DB.P.get(w.person).name : w.name) : e.r)}</a>${w ? ` <small class="muted">${esc(w.status)}</small>` : ""}`; }
    if (e.t === "tx") return `<a href="#" data-txid="${esc(e.r)}">รายการ ${esc(e.r)}</a>`;
    return esc(e.r);
  }

  /* ---------- ตัวเลขหักล้างจากข้อมูล ---------- */
  const AUTO = {
    help(d) {
      const E = E_(); if (!E) return null;
      const tot = E.fraud.reduce((s, f) => s + f.amt, 0), help = E.skip.filter((x) => /กลุ่ม/.test(x.why)).reduce((s, x) => s - x.t.amt, 0);
      const cat = new Map(); E.acts.forEach((a) => a.endL.forEach((e) => { const k = window.FLOW_CAT ? FLOW_CAT(e.k) : e.k; cat.set(k, (cat.get(k) || 0) + e.v); }));
      const top = [...cat].sort((a, b) => b[1] - a[1]).slice(0, 4);
      return { rows: [["เงินบริจาคที่รับจริง", fmtB(tot)], ["ถึงการช่วยเหลือจริง", `${fmtB(help)} (${pct(help, tot)})`], ...top.map(([k, v]) => [`ไปที่ ${k}`, `${fmtB(v)} (${pct(v, tot)})`])], v: `เงินบริจาคถึงการช่วยเหลือจริงเพียง ${pct(help, tot)} ที่เหลือไปบัญชีส่วนตัว ทรัพย์สิน และเงินสด`, link: `<button type="button" class="btn" data-tab="over">ดูสถิติบัญชีรับบริจาค</button>` };
    },
    own(d) {
      const E = E_(), A = own(d.person).filter((a) => a.stm && !(E && E.C.src.includes(a.id))), S = new Set(A.map((a) => a.id)), SRC = new Set(E ? E.C.src : []); if (!A.length) return null;
      const by = new Map(); let tot = 0;
      DB.tx.forEach((t) => { if (!S.has(t.acc) || t.amt <= 0 || (t._cp && S.has(t._cp))) return; tot += t.amt; const k = t._cp && SRC.has(t._cp) ? "จากบัญชีรับบริจาค" : t._cp ? "จาก " + accName(DB.A.get(t._cp)) : "จากภายนอก (" + short(t.cpName || t.ch, 18) + ")"; by.set(k, (by.get(k) || 0) + t.amt); });
      const src = by.get("จากบัญชีรับบริจาค") || 0, L = [...by].sort((a, b) => b[1] - a[1]).slice(0, 4);
      return { rows: [["เงินเข้าบัญชีส่วนตัว (" + A.map((a) => a.bank).join(", ") + ")", fmtB(tot)], ...L.map(([k, v]) => [k, `${fmtB(v)} (${pct(v, tot)})`])], v: `เงินเข้าบัญชีส่วนตัว ${pct(src, tot)} มาจากบัญชีรับบริจาคโดยตรง`, link: A.map((a) => `<button type="button" class="btn" data-ana="${a.id}">วิเคราะห์ ${esc(a.bank)}</button>`).join("") };
    },
    mule(d) {
      const S = new Set(own(d.person).map((a) => a.id)), M = DB.accounts.filter((a) => /ม้า/.test(a.group || "")), MS = new Set(M.map((a) => a.id)); if (!M.length) return null;
      const L = DB.tx.filter((t) => S.has(t.acc) && t.amt < 0 && t._cp && MS.has(t._cp)), v = L.reduce((s, t) => s - t.amt, 0), wk = new Set(L.map((t) => Math.floor(Date.parse(t.dt.slice(0, 10)) / (7 * 864e5))));
      /* ห่วงโซ่ความสัมพันธ์ระหว่างผู้ต้องหากับผู้ถือบัญชีม้า */
      const adj = new Map(); DB.rel.forEach((r) => { [[r.a, r.b], [r.b, r.a]].forEach(([x, y]) => { if (!adj.has(x)) adj.set(x, []); adj.get(x).push([y, r.type, r.a === x]); }); });
      const chain = (to) => { const prev = new Map([[d.person, null]]), q = [d.person]; while (q.length) { const x = q.shift(); if (x === to) break; (adj.get(x) || []).forEach(([y, ty]) => { if (!prev.has(y)) { prev.set(y, [x, ty]); q.push(y); } }); } if (!prev.has(to)) return ""; const out = []; let c = to; while (prev.get(c)) { const [p, ty] = prev.get(c); out.unshift(`${DB.P.get(p).name.replace(TITLES, "")} —${ty}— ${DB.P.get(c).name.replace(TITLES, "")}`); c = p; } return out.join(" · "); };
      const ch = M.map((a) => a.owner && chain(a.owner)).filter(Boolean);
      return { rows: [["โอนจากบัญชีผู้ต้องหาเข้าบัญชีม้า", `${fmtB(v)} (${fmt0(L.length)} ครั้ง)`], ["จำนวนสัปดาห์ที่มีการโอน", `${fmt0(wk.size)} สัปดาห์`], ["ครั้งแรก – ครั้งล่าสุด", L.length ? `${dTh(L[0].dt)} – ${dTh(L[L.length - 1].dt)}` : "-"], ...ch.map((c) => ["ความสัมพันธ์", c])], v: L.length ? `โอนเข้าบัญชีม้าต่อเนื่อง ${fmt0(wk.size)} สัปดาห์ ขัดกับข้ออ้างว่าไม่รู้จัก` : "ไม่พบการโอนตรงเข้าบัญชีม้า ต้องหาหลักฐานทางอื่น", link: `<button type="button" class="btn" data-tab="ana">ค้นหา A ⇄ B ในวิเคราะห์เส้นเงิน</button>` };
    },
    assets(d) {
      const E = E_(), AS = (DB.assets || []).filter((a) => a.owner === d.person); if (!AS.length || !E) return null;
      const F = new Map(); E.acts.forEach((a) => a.steps.forEach((s) => { if (s.t) F.set(s.t.id, (F.get(s.t.id) || 0) + s.v); }));
      const first = E.fraud.length ? E.fraud[0].dt : "";
      return { rows: AS.map((a) => { const P = (a.pay || []).map((id) => DB.T.get(id)).filter(Boolean), paid = P.reduce((s, t) => s - t.amt, 0), dirty = P.reduce((s, t) => s + Math.min(-t.amt, F.get(t.id) || 0), 0), d0 = P.length ? P[0].dt : ""; return [short(a.name, 30), `${pct(dirty, paid)} จากเงินกรรม · ชำระ ${d0 ? dTh(d0) : "-"}${first && d0 ? ` (${Math.round((Date.parse(d0.slice(0, 10)) - Date.parse(first.slice(0, 10))) / 864e5)} วันหลังเงินบริจาคเข้าครั้งแรก)` : ""}`]; }),
        v: `ทรัพย์สินทุกรายการชำระเงินหลังเริ่มรับบริจาค และเงินที่ใช้ชำระส่วนใหญ่มาจากเงินบริจาค`, link: `<button type="button" class="btn" data-tab="asset">ดูทะเบียนทรัพย์สิน</button>` };
    },
    spouse(d) {
      const S = new Set(own(d.person).map((a) => a.id)), sus = new Set(DB.persons.filter((p) => p.role === "ผู้ต้องหา" && p.id !== d.person).map((p) => p.id));
      const L = DB.tx.filter((t) => { const a = DB.A.get(t.acc); return a.stm && a.owner && sus.has(a.owner) && t.amt < 0 && t._cp && S.has(t._cp); }); if (!L.length) return null;
      const v = L.reduce((s, t) => s - t.amt, 0), mo = new Map(); L.forEach((t) => { const m = t.dt.slice(0, 7); mo.set(m, (mo.get(m) || 0) - t.amt); });
      const ins = [...mo].filter(([m]) => (DB.camp || []).some((c) => m >= c.from.slice(0, 7) && m <= c.to.slice(0, 7))), outs = [...mo].filter((x) => !ins.includes(x)), avg = (X) => (X.length ? X.reduce((s, x) => s + x[1], 0) / X.length : 0);
      const fw = DB.tx.filter((t) => S.has(t.acc) && t.amt < 0).reduce((s, t) => s - t.amt, 0);
      return { rows: [["รับเงินจากผู้ต้องหาอื่น", `${fmtB(v)} (${fmt0(L.length)} ครั้ง)`], ["เฉลี่ย/เดือน ช่วงเปิดรับบริจาค", fmtB(avg(ins))], ["เฉลี่ย/เดือน ช่วงอื่น", fmtB(avg(outs))], ["โอนต่อ/ใช้จ่ายออกจากบัญชีของตน", fmtB(fw)]], v: avg(ins) > avg(outs) * 1.3 ? `ยอดที่รับสูงขึ้น ${(avg(ins) / (avg(outs) || 1)).toFixed(1)} เท่าในช่วงเปิดรับบริจาค` : "ยอดที่รับไม่ต่างกันมากระหว่างช่วง — ต้องหาหลักฐานการรับรู้ทางอื่น", link: `<button type="button" class="btn" data-open-per="${esc(d.person)}">หน้าบุคคล</button>` };
    },
    cash(d) {
      const S = new Set(own(d.person).map((a) => a.id)), L = DB.tx.filter((t) => S.has(t.acc) && t.amt < 0 && isCash(t)); if (!L.length) return null;
      const v = L.reduce((s, t) => s - t.amt, 0), loc = new Map(); L.forEach((t) => loc.set(t.loc || "ไม่ระบุ", (loc.get(t.loc || "ไม่ระบุ") || 0) - t.amt));
      const inc = DB.tx.filter((t) => S.has(t.acc) && t.amt > 0 && !(t._cp && S.has(t._cp))).reduce((s, t) => s + t.amt, 0), top = [...loc].sort((a, b) => b[1] - a[1])[0];
      return { rows: [["ถอนเงินสด", `${fmtB(v)} (${fmt0(L.length)} ครั้ง)`], ["เทียบเงินเข้าบัญชีทั้งหมด", pct(v, inc)], ["จุดที่ถอนมากที่สุด", `${short(top[0], 26)} ${fmtK(top[1])}`]], v: `ถอนเงินสด ${pct(v, inc)} ของเงินที่เข้า — ต้องพิสูจน์ผู้รับเงินสดปลายทาง`, link: `<button type="button" class="btn" data-ana="${[...S].filter((id) => DB.A.get(id).stm).join(",")}">ดูเส้นเงิน</button>` };
    }
  };
  const SC = { "พร้อม": "#1B7A4A", "ต้องหาเพิ่ม": "#B26A00", "อ่อน": "#B3261E" };
  const defs = () => EDITS.merge("def", DB.defences);
  function defPage(el) {
    const D = defs(), by = [...new Set(D.map((d) => d.person))];
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ข้อต่อสู้</h1><p class="muted" style="margin:.35em 0 0">ข้อต่อสู้ที่ผู้ต้องหาน่าจะยก กับพยานหลักฐานหักล้าง · ตัวเลขในกรอบสีฟ้าคำนวณสดจากข้อมูลทุกครั้งที่เปิด · พร้อม ${D.filter((d) => d.status === "พร้อม").length} / ${D.length}</p></div>
      ${EDITS.bar("def", "ข้อต่อสู้")}
      <div class="rp-tb" style="margin:0"><button type="button" class="btn pri" id="dfDoc">ดาวน์โหลดสรุปข้อต่อสู้และข้อหักล้าง (Word)</button></div>
      ${D.length ? by.map((pid) => `<h2 style="margin:8px 0 0;font-size:1.1rem;color:var(--nv)">${pid && DB.P.get(pid) ? perDot(pid) + esc(DB.P.get(pid).name) : "ไม่ระบุผู้ต้องหา"}</h2><div class="df">${D.filter((d) => d.person === pid).map(card).join("")}</div>`).join("") : `<div class="card empty">ยังไม่มีข้อต่อสู้ในข้อมูล (หมวด defences)</div>`}</div>`;
    el.onchange = (e) => { const s = e.target.closest("[data-dfs]"); if (s) { EDITS.put("def", s.dataset.dfs, { status: s.value }); toast("บันทึกแล้ว (ในเครื่องนี้)"); defPage(el); } };
    el.onclick = (e) => { const b = e.target.closest("[data-dfc]"); if (b) { const id = b.dataset.dfc, t = $(`[data-dft="${id}"]`, el); EDITS.put("def", id, { counter: t.value }); toast("บันทึกข้อหักล้างแล้ว (ในเครื่องนี้)"); defPage(el); } };
    $("#dfDoc", el).onclick = () => downloadDoc("สรุปข้อต่อสู้และข้อหักล้าง", doc(D));
  }
  function card(d) {
    const A = d.auto && AUTO[d.auto] ? AUTO[d.auto](d) : null, c = SC[d.status] || "#6B7A8F";
    return `<article class="dfc" style="--c:${c}"><div class="q"><b>${esc(d.claim)}</b><small>ข้อต่อสู้ที่คาดว่าจะยก${d._loc ? ' · <span class="locb">แก้ในเครื่อง</span>' : ""}</small></div>
      <div class="bd"><div><h4>ข้อหักล้าง</h4><textarea data-dft="${esc(d.id)}" aria-label="ข้อหักล้าง">${esc(d.counter || "")}</textarea><p style="margin:6px 0 0"><button type="button" class="btn" data-dfc="${esc(d.id)}">บันทึกข้อหักล้าง</button></p>
        ${(d.ev || []).length ? `<h4 style="margin-top:12px">พยานหลักฐาน</h4><ul class="evl">${d.ev.map((e) => `<li>${evLink(e)}</li>`).join("")}</ul>` : ""}</div>
        <div>${A ? `<h4>ตัวเลขจากข้อมูล</h4><div class="nb">${A.rows.map(([k, v]) => `<div class="r"><span>${esc(k)}</span><b class="num">${esc(v)}</b></div>`).join("")}<div class="v">${esc(A.v)}</div></div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${A.link || ""}</div>` : `<p class="muted">ไม่มีตัวเลขอัตโนมัติสำหรับข้อนี้</p>`}</div></div>
      <div class="ft"><label class="muted" for="dfs-${esc(d.id)}">ความพร้อม</label><select id="dfs-${esc(d.id)}" class="wk-sel" data-dfs="${esc(d.id)}" style="color:${c};font-weight:700">${Object.keys(SC).map((s) => `<option ${d.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></div></article>`;
  }
  function doc(D) {
    return `<h1>สรุปข้อต่อสู้และพยานหลักฐานหักล้าง</h1><p class="c">${esc(DB.case || "")}</p><p class="c note">${esc(DB.caseNo || "")} · จัดทำเมื่อ ${esc(thToday())}</p>
      ${D.map((d, i) => { const A = d.auto && AUTO[d.auto] ? AUTO[d.auto](d) : null, p = DB.P.get(d.person); return `<h2>${i + 1}. ${esc(p ? p.name : "")} : “${esc(d.claim)}”</h2><p><b>ข้อหักล้าง</b> ${esc(d.counter || "-")}</p>${A ? `<table>${A.rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="r">${esc(v)}</td></tr>`).join("")}</table><p><b>สรุป</b> ${esc(A.v)}</p>` : ""}${(d.ev || []).length ? `<p><b>พยานหลักฐาน</b> ${d.ev.map((e) => evLink(e).replace(/<[^>]+>/g, "")).join(" ; ")}</p>` : ""}<p class="note">ความพร้อม : ${esc(d.status || "-")}</p>`; }).join("")}
      <p class="note">ตัวเลขคำนวณจากข้อมูล statement ณ วันที่จัดทำ การไล่ตามสัดส่วนเป็นข้อสันนิษฐานตามลำดับเวลา ต้องตรวจทานกับเอกสารต้นฉบับก่อนอ้างอิง</p>`;
  }

  /* =====================================================
     ข้อเสนอแนะ
     ===================================================== */
  const RS = [["รอพิจารณา", "#B26A00"], ["อนุมัติ", "#1565C0"], ["ดำเนินการแล้ว", "#1B7A4A"], ["ไม่ดำเนินการ", "#6B7A8F"]];
  const rsc = (s) => (RS.find((x) => x[0] === s) || [, "#6B7A8F"])[1];
  function suggestions() {
    const out = [], T = todayStr(), plan = EDITS.merge("plan", DB.plan), recs = EDITS.merge("recs", DB.recs), known = (s) => [...plan.map((x) => x.task), ...recs.map((x) => x.text)].some((x) => x === s);
    const add = (icon, col, text, why, tab) => { if (!known(text)) out.push({ icon, col, text, why, tab }); };
    const sq = Object.assign({}, DB.stmreq || {}, EDITS.get("stmreq")), nost = DB.accounts.filter((a) => !a.stm && !/ช่วยเหลือ|กุศล|ใช้จ่าย|ทรัพย์/.test(a.group || "") && ((sq[a.bank + "|" + String(a.no).replace(/\D/g, "")] || {}).st || "ยังไม่ขอ") === "ยังไม่ขอ");
    if (nost.length) add("bank", "#E65100", `ขอ statement บัญชีในคดีที่ยังไม่มี ${nost.length} บัญชี`, nost.map((a) => `${a.bank} ${a.no} (${accName(a)})`).join(" · "), "work");
    const lateT = plan.filter((t) => t.status !== "เสร็จแล้ว" && t.due && t.due < T);
    if (lateT.length) add("list", "#B3261E", `เร่งรัดงานที่เลยกำหนด ${lateT.length} งาน`, lateT.map((t) => `${t.task} (${t.owner || "-"})`).join(" · "), "work");
    (DB.issues || []).filter((i) => i.status === "ติดปัญหา").forEach((i) => add("zoom", "#B3261E", `แก้ปัญหาประเด็น “${i.title}”`, i.note || "", "iss"));
    (DB.assets || []).filter((a) => a.status === "ติดตาม").forEach((a) => add("coin", "#9E7C00", `ติดตาม/ยึดอายัด ${a.name}`, `มูลค่า ${fmtB(+a.value || 0)} บาท · ${a.loc || ""}`, "asset"));
    DB.persons.filter((p) => p.role === "ผู้ต้องหา" && !(DB.wit || []).some((w) => w.person === p.id && /สอบแล้ว|นัดแล้ว|ส่งหมายเรียก/.test(w.status))).forEach((p) => add("doc", "#1565C0", `ออกหมายเรียกและสอบปากคำ ${p.name}`, "ยังไม่มีนัดหมายในทะเบียนการสอบปากคำ", "wit"));
    const cash = new Map(); DB.tx.forEach((t) => { if (t.amt < 0 && isCash(t) && t.loc) cash.set(t.loc, (cash.get(t.loc) || 0) - t.amt); });
    const tc = [...cash].sort((a, b) => b[1] - a[1])[0]; if (tc && !plan.some((t) => /กล้องวงจรปิด|CCTV/.test(t.task))) add("cash", "#C77700", `ขอภาพกล้องวงจรปิด ${tc[0]}`, `จุดที่ถอนเงินสดมากที่สุด ${fmtB(tc[1])} บาท`, "ana");
    defs().filter((d) => d.status !== "พร้อม").forEach((d) => add("shield", "#6A1B9A", `หาหลักฐานหักล้างข้อต่อสู้ “${short(d.claim, 60)}”`, d.counter || "", "defences"));
    return out;
  }
  function recPage(el) {
    const R = EDITS.merge("recs", DB.recs).sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1)), S = suggestions();
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">ข้อเสนอแนะ</h1><p class="muted" style="margin:.35em 0 0">${fmt0(R.length)} ข้อเสนอ · รอพิจารณา ${R.filter((r) => r.status === "รอพิจารณา").length} · ระบบเสนอเพิ่ม ${S.length} เรื่องจากสภาพข้อมูลตอนนี้</p></div>
      ${EDITS.bar("recs", "ข้อเสนอแนะ")}${EDITS.bar("plan", "งาน")}
      <section class="card"><h2>ระบบเสนอจากข้อมูล<small>คำนวณใหม่ทุกครั้งที่เปิด · เรื่องที่รับเป็นงานหรือข้อเสนอแล้วจะหายจากรายการนี้</small></h2>
        ${S.length ? `<div class="sg">${S.map((s, i) => `<div class="sgi" style="--c:${s.col}"><span class="ic2">${ic(s.icon, 22)}</span><div><b>${esc(s.text)}</b>${s.why ? `<br><small>${esc(short(s.why, 200))}</small>` : ""}</div><div class="ac"><button type="button" class="btn" data-tab="${s.tab}">ดู</button><button type="button" class="btn" data-sgr="${i}">บันทึกเป็นข้อเสนอ</button><button type="button" class="btn pri" data-sgp="${i}">รับเป็นงาน</button></div></div>`).join("")}</div>` : `<div class="empty">ไม่มีเรื่องที่ระบบเสนอเพิ่ม</div>`}</section>
      <section class="card"><h2>ข้อเสนอแนะที่บันทึกไว้</h2>
        <form class="wk-add" id="rcAdd" style="grid-template-columns:minmax(0,3fr) minmax(0,1fr) max-content"><label>ข้อเสนอแนะใหม่<input id="rcT" required></label><label>ผู้เสนอ<input id="rcB" value="${esc(LS.get("cib_me", ""))}"></label><button type="submit" class="btn pri">บันทึก</button></form>
        ${R.length ? `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>ข้อเสนอแนะ</th><th>ผู้เสนอ</th><th>วันที่</th><th>สถานะ</th></tr></thead><tbody>${R.map((r) => `<tr><td><b>${esc(r.text)}</b>${r._loc ? ' <span class="locb">ในเครื่อง</span>' : ""}${r.reason ? `<br><small class="muted">${esc(r.reason)}</small>` : ""}</td><td>${esc(r.by || "-")}</td><td class="num">${r.date ? esc(dTh(r.date)) : "-"}</td><td><select class="wk-sel" data-rcs="${esc(r.id)}" style="color:${rsc(r.status)};font-weight:700" aria-label="สถานะ">${RS.map(([s]) => `<option ${r.status === s ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ยังไม่มีข้อเสนอแนะ</div>`}</section></div>`;
    $("#rcAdd", el).onsubmit = (e) => { e.preventDefault(); const t = $("#rcT", el).value.trim(); if (!t) return; LS.set("cib_me", $("#rcB", el).value.trim()); EDITS.add("recs", { date: todayStr(), by: $("#rcB", el).value.trim(), text: t, status: "รอพิจารณา", reason: "" }); toast("บันทึกแล้ว (ในเครื่องนี้)"); recPage(el); };
    el.onchange = (e) => { const s = e.target.closest("[data-rcs]"); if (s) { EDITS.put("recs", s.dataset.rcs, { status: s.value }); toast("บันทึกแล้ว (ในเครื่องนี้)"); recPage(el); } };
    el.onclick = (e) => {
      const r = e.target.closest("[data-sgr]"); if (r) { const s = S[+r.dataset.sgr]; EDITS.add("recs", { date: todayStr(), by: LS.get("cib_me", "") || "ระบบเสนอ", text: s.text, status: "รอพิจารณา", reason: s.why }); toast("บันทึกเป็นข้อเสนอแล้ว"); return recPage(el); }
      const p = e.target.closest("[data-sgp]"); if (p) { const s = S[+p.dataset.sgp]; EDITS.add("plan", { date: todayStr(), task: s.text, owner: LS.get("cib_me", ""), due: "", status: "ยังไม่เริ่ม", note: short(s.why, 120) }); toast("เพิ่มเป็นงานแล้ว ดูได้ในเมนูงาน"); return recPage(el); }
    };
  }

  reg("defences", { render: (el) => defPage(el) });
  reg("recs", { render: (el) => recPage(el) });
})();
