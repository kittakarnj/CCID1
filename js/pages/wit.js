/* เมนู คำให้การ — ทะเบียนการสอบปากคำ · อ่านคำให้การ · นัดหมาย · ร่างคำให้การ (ส ๕๖-๔ / ส ๕๖-๕)
   ข้อมูล DB.wit : [{ id, person | name, role, status, date, time, place, officer, summary, text, note }]
   ร่างคำให้การ : คำถามสร้างจากเส้นเงินของผู้ให้ถ้อยคำ (บัญชีในชื่อ คู่โอนหลัก เงินสด เงินที่โอนเข้าบัญชีต้นทาง)
   คำตอบ / หัวเอกสาร ที่พิมพ์ จำไว้ในเครื่องนี้ (cib_tdoc) ; ส่งออก Word / พิมพ์ / คัดลอก
   เปิดร่างของบุคคลจากหน้าอื่น : go("wit", { draft: "p:<รหัสบุคคล>" }) */
"use strict";
(() => {
  const CSS = `
.wt-st{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px}
.wt-st button{display:grid;gap:2px;text-align:left;padding:12px 14px;border-radius:var(--r);border:1px solid var(--line);border-top:5px solid var(--c);background:var(--card);color:var(--ink)}
.wt-st button[aria-pressed=true]{outline:3px solid var(--c);outline-offset:-1px}
.wt-st b{font-size:1.6rem;line-height:1.1}
.wt-st small{color:var(--mut)}
.sts{display:inline-flex;align-items:center;gap:6px;padding:1px 10px;border-radius:20px;background:color-mix(in srgb,var(--c) 14%,transparent);color:var(--c);font-weight:700;font-size:.82rem;white-space:nowrap}
.rd{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:16px;margin-top:12px}
.rd .ls{display:grid;gap:4px;align-content:start;max-height:70vh;overflow-y:auto}
.rd .ls button{display:grid;gap:2px;text-align:left;padding:10px 12px;border:1px solid transparent;border-radius:10px;background:none;color:var(--ink)}
.rd .ls button[aria-current=true]{background:var(--soft);border-color:var(--line)}
.rd .ls small{color:var(--mut)}
.rd .doc h2{margin:0;font-size:1.3rem;color:var(--nv)}
.rd .doc .sum{padding:12px 14px;border-left:4px solid var(--acc);background:var(--soft);border-radius:0 8px 8px 0;margin:12px 0}
.rd .doc .txt{white-space:pre-wrap;line-height:1.8;max-width:75ch}
.rd .nav{display:flex;gap:8px;justify-content:space-between;margin-top:16px}
@media (max-width:760px){.rd{grid-template-columns:minmax(0,1fr)}.rd .ls{max-height:none;grid-auto-flow:column;grid-auto-columns:minmax(200px,1fr);overflow-x:auto}}
.cal h3{display:flex;align-items:center;gap:8px;margin:18px 0 8px;font-size:1rem;color:var(--c)}
.cal h3::before{content:"";width:12px;height:12px;border-radius:50%;background:var(--c)}
.cal .it{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-left:5px solid var(--c);border-radius:10px;margin-bottom:8px;background:var(--card)}
.cal .it time{font-weight:700;font-variant-numeric:tabular-nums}
.cal .it small{color:var(--mut)}
@media (max-width:600px){.cal .it{grid-template-columns:minmax(0,1fr)}}
.dr{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:18px;margin-top:12px;align-items:start}
@media (max-width:1000px){.dr{grid-template-columns:minmax(0,1fr)}}
.dr .fm{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.dr .fm label{display:grid;gap:3px;font-size:.85rem;color:var(--mut)}
.dr .fm label.w{grid-column:1/-1}
.dr .fm input,.dr .fm select,.dr textarea{min-height:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink);font-family:inherit}
.dr .sbj{display:grid;gap:4px;margin-bottom:12px}
.dr .sbj select{min-height:48px;padding:8px 12px;border-radius:10px;border:2px solid var(--navy);background:var(--card);font-size:16px;font-weight:700;color:var(--ink)}
.qa{display:grid;gap:10px;margin-top:14px}
.qa .q{padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--card)}
.qa .q.off{opacity:.5}
.qa .q label.h{display:flex;gap:10px;align-items:flex-start;font-weight:600;line-height:1.45}
.qa .q input[type=checkbox]{width:20px;height:20px;flex:none;margin-top:2px;accent-color:var(--navy)}
.qa .q textarea{width:100%;margin-top:8px;min-height:64px;resize:vertical}
.qa .q .k{font-size:.75rem;color:var(--mut);font-weight:400}
.dr .pv{position:sticky;top:76px;max-height:calc(100vh - 96px);overflow:auto;border-radius:8px}
@media (max-width:1000px){.dr .pv{position:static;max-height:none}}
.paper .frm{text-align:right;margin:0;font-size:13px}
.paper .qn{margin:10px 0 0}
.paper .ans{margin:2px 0 0 1.5em}
.paper .ind{text-indent:2.5em;margin:6px 0}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const isCash = (t) => /ถอนเงินสด|ATM/.test(t.ch || "");
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const STC = { "สอบแล้ว": "#1B7A4A", "นัดแล้ว": "#1565C0", "ส่งหมายเรียกแล้ว": "#B26A00", "ยังไม่สอบ": "#6B7A8F", "ไม่มาตามนัด": "#B3261E" };
  const stc = (s) => STC[s] || "#6B7A8F";
  const WS = Object.assign({ v: "reg", st: "", role: "", q: "", rd: "" }, LS.get("cib_wit", {}));
  const wsave = () => LS.set("cib_wit", WS);
  const TD = Object.assign({ cur: "", meta: {}, per: {} }, LS.get("cib_tdoc", {}));
  const tsave = () => LS.set("cib_tdoc", TD);
  const W = () => (DB.wit || []).map((w) => Object.assign({ name: w.person && DB.P.get(w.person) ? DB.P.get(w.person).name : w.name || "-" }, w));
  const dFull = (d) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ""); return m ? `${+m[3]} ${TH_MF[m[2] - 1]} ${+m[1] + 543}` : ""; };

  /* ---------- หน้า ---------- */
  function page(el, opt) {
    if (opt && opt.draft) { WS.v = "draft"; TD.cur = opt.draft; tsave(); wsave(); }
    if (opt && opt.read) { WS.v = "read"; WS.rd = opt.read; wsave(); }
    const L = W(), done = L.filter((w) => w.status === "สอบแล้ว").length;
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">คำให้การ</h1><p class="muted" style="margin:.35em 0 0">${fmt0(L.length)} ปากคำในทะเบียน · สอบแล้ว ${fmt0(done)} · รอสอบ ${fmt0(L.length - done)}</p></div>
      <section class="card"><div class="vt" role="tablist">${[["reg", "ทะเบียนการสอบปากคำ"], ["read", "อ่านคำให้การ"], ["cal", "นัดหมาย"], ["draft", "ร่างคำให้การ"]].map(([k, l]) => `<button type="button" role="tab" data-wv="${k}" aria-selected="${WS.v === k}">${l}</button>`).join("")}</div><div id="wtV"></div></section></div>`;
    $(".vt", el).onclick = (e) => { const b = e.target.closest("[data-wv]"); if (!b) return; WS.v = b.dataset.wv; wsave(); page(el); };
    const box = $("#wtV", el);
    ({ reg: regView, read: readView, cal: calView, draft: draftView }[WS.v] || regView)(box, el);
  }
  const keyOf = (w) => (w.person ? "p:" + w.person : "d:" + nameKey(w.name));

  /* ---------- ทะเบียน ---------- */
  function regView(box, el) {
    const L = W(), sts = [...new Set(L.map((w) => w.status))], roles = [...new Set(L.map((w) => w.role))], q = WS.q.trim().toLowerCase();
    const V = L.filter((w) => (!WS.st || w.status === WS.st) && (!WS.role || w.role === WS.role) && (!q || [w.name, w.role, w.summary, w.text, w.note].join(" ").toLowerCase().includes(q)));
    const inReg = new Set(L.filter((w) => w.person).map((w) => w.person));
    const miss = DB.persons.filter((p) => !inReg.has(p.id) && /ผู้ต้องหา|ผู้เกี่ยวข้อง|พยาน|ผู้เสียหาย/.test(p.role || ""));
    box.innerHTML = `<div class="wt-st mt">${sts.map((s) => `<button type="button" data-st="${esc(s)}" aria-pressed="${WS.st === s}" style="--c:${stc(s)}"><small>${esc(s)}</small><b class="num">${L.filter((w) => w.status === s).length}</b></button>`).join("")}</div>
      <div class="an-r mt"><input type="search" id="wtQ" value="${esc(WS.q)}" placeholder="ค้นชื่อ ฐานะ หรือข้อความในคำให้การ" aria-label="ค้นคำให้การ"><select id="wtR" aria-label="ฐานะ"><option value="">ทุกฐานะ</option>${roles.map((r) => `<option ${WS.role === r ? "selected" : ""}>${esc(r)}</option>`).join("")}</select></div>
      ${V.length ? `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>ผู้ให้ถ้อยคำ</th><th>ฐานะ</th><th>สถานะ</th><th>วันที่</th><th>สรุปคำให้การ</th><th></th></tr></thead><tbody>${V.map((w) => `<tr class="click" data-rd="${esc(w.id)}"><td>${w.person ? perDot(w.person) : ""}<b>${esc(w.name)}</b></td><td>${esc(w.role)}</td><td><span class="sts" style="--c:${stc(w.status)}">${esc(w.status)}</span>${w.note ? `<br><small class="muted">${esc(w.note)}</small>` : ""}</td><td class="num">${w.date ? esc(dTh(w.date)) + (w.time ? " " + esc(w.time) + " น." : "") : "—"}</td><td>${esc(short(w.summary || "", 70)) || '<span class="muted">—</span>'}</td><td><button type="button" class="btn" data-dk="${esc(keyOf(w))}">ร่างคำให้การ</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ไม่พบตามเงื่อนไข</div>`}
      ${miss.length ? `<p class="warn mt">ยังไม่มีในทะเบียนการสอบปากคำ : ${miss.map((p) => `${perDot(p.id)}${esc(p.name)} <small>(${esc(p.role)})</small> <button type="button" class="btn" style="min-height:34px;padding:2px 10px" data-dk="p:${p.id}">ร่าง</button>`).join(" · ")}</p>` : ""}`;
    box.onclick = (e) => {
      const s = e.target.closest("[data-st]"); if (s) { WS.st = WS.st === s.dataset.st ? "" : s.dataset.st; wsave(); return regView(box, el); }
      const d = e.target.closest("[data-dk]"); if (d) { TD.cur = d.dataset.dk; tsave(); WS.v = "draft"; wsave(); return page(el); }
      const r = e.target.closest("[data-rd]"); if (r) { WS.rd = r.dataset.rd; WS.v = "read"; wsave(); return page(el); }
    };
    $("#wtR", box).onchange = (e) => { WS.role = e.target.value; wsave(); regView(box, el); };
    let tm = 0; $("#wtQ", box).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { WS.q = e.target.value; wsave(); regView(box, el); const i = $("#wtQ", box); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  }

  /* ---------- อ่านคำให้การ ---------- */
  function readView(box, el) {
    const L = W(), q = WS.q.trim(); if (!L.length) { box.innerHTML = `<div class="empty">ยังไม่มีทะเบียนการสอบปากคำในข้อมูล</div>`; return; }
    let i = Math.max(0, L.findIndex((w) => w.id === WS.rd)); const w = L[i];
    const hl = (s) => { s = esc(s); if (!q) return s; const k = esc(q).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); return s.replace(new RegExp(k, "gi"), (m) => `<mark>${m}</mark>`); };
    box.innerHTML = `<div class="rd"><nav class="ls" aria-label="รายชื่อผู้ให้ถ้อยคำ">${L.map((x, j) => `<button type="button" data-j="${j}" aria-current="${j === i}"><b>${x.person ? perDot(x.person) : ""}${esc(x.name)}</b><small>${esc(x.role)} · <span style="color:${stc(x.status)}">${esc(x.status)}</span></small></button>`).join("")}</nav>
      <article class="doc"><h2>${esc(w.name)}</h2><p class="muted" style="margin:.3em 0 0">${esc(w.role)} · <span class="sts" style="--c:${stc(w.status)}">${esc(w.status)}</span>${w.date ? ` · ${esc(dFull(w.date))}${w.time ? " เวลา " + esc(w.time) + " น." : ""}` : ""}${w.place ? " · " + esc(w.place) : ""}${w.officer ? " · " + esc(w.officer) : ""}</p>
        ${w.summary ? `<div class="sum"><b>สรุป</b><br>${hl(w.summary)}</div>` : ""}${w.text ? `<div class="txt">${hl(w.text)}</div>` : `<div class="empty">${w.status === "สอบแล้ว" ? "ยังไม่ได้บันทึกข้อความคำให้การฉบับเต็ม" : "ยังไม่ได้สอบปากคำ"}</div>`}
        <div class="nav"><button type="button" class="btn" data-j="${i - 1}" ${i ? "" : "disabled"}>‹ ก่อนหน้า</button><button type="button" class="btn pri" data-dk="${esc(keyOf(w))}">ร่างคำให้การของบุคคลนี้</button><button type="button" class="btn" data-j="${i + 1}" ${i < L.length - 1 ? "" : "disabled"}>ถัดไป ›</button></div></article></div>`;
    box.onclick = (e) => {
      const j = e.target.closest("[data-j]"); if (j && !j.disabled) { WS.rd = L[+j.dataset.j].id; wsave(); return readView(box, el); }
      const d = e.target.closest("[data-dk]"); if (d) { TD.cur = d.dataset.dk; tsave(); WS.v = "draft"; wsave(); page(el); }
    };
  }

  /* ---------- นัดหมาย ---------- */
  function calView(box, el) {
    const L = W(), T = todayStr(), add = (d, n) => { const [y, m, dd] = d.split("-").map(Number), x = new Date(y, m - 1, dd + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; }, T7 = add(T, 7);
    const G = [["เลยวันนัด / ไม่มาตามนัด", "#B3261E", (w) => w.status !== "สอบแล้ว" && w.date && w.date < T], ["วันนี้", "#B26A00", (w) => w.status !== "สอบแล้ว" && w.date === T], ["ภายใน 7 วัน", "#1565C0", (w) => w.status !== "สอบแล้ว" && w.date > T && w.date <= T7], ["ถัดไป", "#00838F", (w) => w.status !== "สอบแล้ว" && w.date > T7], ["ยังไม่กำหนดวัน", "#6B7A8F", (w) => w.status !== "สอบแล้ว" && !w.date], ["มาพบแล้ว", "#1B7A4A", (w) => w.status === "สอบแล้ว"]];
    box.innerHTML = `<p class="hint mt">วันนี้ ${esc(dFull(T))}</p><div class="cal">${G.map(([t, c, f]) => { const X = L.filter(f).sort((a, b) => ((a.date || "") + (a.time || "") < (b.date || "") + (b.time || "") ? -1 : 1)); return X.length ? `<h3 style="--c:${c}">${t} (${X.length})</h3>${X.map((w) => `<div class="it" style="--c:${c}"><time>${w.date ? esc(dTh(w.date)) : "—"}${w.time ? `<br><small>${esc(w.time)} น.</small>` : ""}</time><div><b>${w.person ? perDot(w.person) : ""}${esc(w.name)}</b><br><small>${esc(w.role)} · ${esc(w.status)}${w.place ? " · " + esc(w.place) : ""}${w.note ? " · " + esc(w.note) : ""}</small></div><button type="button" class="btn" data-dk="${esc(keyOf(w))}">${w.status === "สอบแล้ว" ? "ดูร่าง" : "เตรียมร่างคำให้การ"}</button></div>`).join("")}` : ""; }).join("")}</div>`;
    box.onclick = (e) => { const d = e.target.closest("[data-dk]"); if (d) { TD.cur = d.dataset.dk; tsave(); WS.v = "draft"; wsave(); page(el); } };
  }

  /* ---------- ร่างคำให้การ ---------- */
  function subjects() {
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null, out = { sus: [], rel: [], wit: [], don: [] }, seen = new Set();
    const isSus = (p) => p.role === "ผู้ต้องหา" || DB.charges.some((c) => c.person === p.id);
    DB.persons.forEach((p) => { const k = "p:" + p.id; seen.add(k); (isSus(p) ? out.sus : /พยาน|ผู้เสียหาย/.test(p.role || "") ? out.wit : out.rel).push([k, p.name + " (" + (p.role || "") + ")"]); });
    W().forEach((w) => { const k = keyOf(w); if (!seen.has(k)) { seen.add(k); out.wit.push([k, w.name + " (" + w.role + ")"]); } });
    if (E) { const D = new Map(); E.fraud.forEach((f) => { const k = "d:" + nameKey(f.name); if (seen.has(k) || f.name === "ไม่ระบุชื่อ") return; if (!D.has(k)) D.set(k, { n: f.name, v: 0, c: 0 }); const d = D.get(k); d.v += f.amt; d.c += f.n; });
      out.don = [...D].sort((a, b) => b[1].v - a[1].v).slice(0, 150).map(([k, d]) => [k, `${d.n} (โอน ${d.c} ครั้ง ${fmtB(d.v)} บาท)`]); }
    return out;
  }
  function subjectInfo(key) {
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null, [t, id] = [key.slice(0, 1), key.slice(2)];
    const p = t === "p" ? DB.P.get(id) : null, w = W().find((x) => keyOf(x) === key);
    const name = p ? p.name : w ? w.name : (E && (E.fraud.find((f) => nameKey(f.name) === id) || {}).name) || id;
    const nk = nameKey(name), keys = new Set([nk, ...((p && p.alias) || []).map(nameKey)]);
    const sus = !!p && (p.role === "ผู้ต้องหา" || DB.charges.some((c) => c.person === p.id));
    const accs = p ? DB.accounts.filter((a) => a.owner === p.id) : [];
    const don = E ? E.fraud.filter((f) => keys.has(nameKey(f.name))) : [];
    return { key, p, w, name, sus, accs, don, role: w ? w.role : p ? p.role : "ผู้เสียหาย" };
  }
  /* สรุปเงินของบัญชีในชื่อ : คู่โอนหลัก (ไม่นับระหว่างบัญชีของตนเอง) · เงินสด · เงินที่เข้าบัญชีต้นทาง */
  function money(S) {
    const own = new Set(S.accs.map((a) => a.id)), cp = new Map(), cash = { v: 0, n: 0, loc: new Map() }, per = new Map();
    const add = (k, lab, dir, v, dt) => { if (!cp.has(k)) cp.set(k, { lab, i: 0, o: 0, n: 0, lo: dt, hi: dt }); const c = cp.get(k); c[dir] += v; c.n++; if (dt < c.lo) c.lo = dt; if (dt > c.hi) c.hi = dt; };
    for (const t of DB.tx) {
      const mine = own.has(t.acc), other = t._cp && own.has(t._cp) && !own.has(t.acc) && !DB.A.get(t._cp).stm;
      if (!mine && !other) continue;
      const acc = mine ? t.acc : t._cp; if (!per.has(acc)) per.set(acc, { i: 0, o: 0, n: 0, lo: t.dt, hi: t.dt }); const pa = per.get(acc), amt = mine ? t.amt : -t.amt; pa.n++; pa[amt > 0 ? "i" : "o"] += Math.abs(amt); if (t.dt > pa.hi) pa.hi = t.dt;
      if (mine && isCash(t)) { cash.v -= t.amt; cash.n++; const l = t.loc || "ไม่ระบุ"; cash.loc.set(l, (cash.loc.get(l) || 0) - t.amt); continue; }
      const o = mine ? t._cp : t.acc; if (o && own.has(o)) continue;
      let k, lab; if (o) { const a = DB.A.get(o); k = a.owner ? "p:" + a.owner : "a:" + o; lab = a.owner ? DB.P.get(a.owner).name : accName(a); } else { k = "n:" + (t.cpNo || nameKey(t.cpName)); lab = t.cpName || t.cpNo || t.ch; }
      add(k, lab, amt > 0 ? "i" : "o", Math.abs(amt), t.dt);
    }
    return { cp: [...cp.values()].sort((a, b) => b.i + b.o - (a.i + a.o)), cash, per };
  }
  function questions(S) {
    const Q = [], q = (id, text, a0) => Q.push({ id, q: text, a0: a0 || "ข้าฯ ขอให้การว่า ........................................................." });
    const E = window.ACTS_ENGINE ? ACTS_ENGINE() : null, src = new Set(E ? E.C.src : []);
    if (S.sus) {
      const ch = DB.charges.filter((c) => c.person === S.p.id);
      q("plea", `พนักงานสอบสวนได้แจ้งข้อกล่าวหาว่า ${ch.map((c) => `${c.charge} (${c.law})`).join(" , ") || "........"} และแจ้งสิทธิของผู้ต้องหาตามประมวลกฎหมายวิธีพิจารณาความอาญาให้ทราบแล้ว ท่านจะให้การรับสารภาพหรือปฏิเสธ`, "ข้าฯ ขอให้การ (ปฏิเสธ / รับสารภาพ / ขอให้การในชั้นศาล) ........................................");
      if (S.p.facts) q("facts", `จากการสืบสวนพบพฤติการณ์ว่า ${S.p.facts} ท่านจะชี้แจงอย่างไร`);
    }
    if (S.accs.length) {
      const M = money(S), rg = (a) => { const x = M.per.get(a.id); return x ? `ระหว่างวันที่ ${dFull(x.lo || a.lo)} ถึง ${dFull(x.hi)}` : ""; };
      q("acc", `บัญชีธนาคารตามเอกสารแนบท้าย จำนวน ${S.accs.length} บัญชี ได้แก่ ${S.accs.map((a) => `ธนาคาร${bankName(a.bank)} เลขที่ ${a.no}`).join(" , ")} เป็นบัญชีของท่านหรือไม่ ท่านเป็นผู้เปิดบัญชีเองหรือไม่ และผู้ใดเป็นผู้ใช้บัญชีและแอปพลิเคชันธนาคาร`, "ข้าฯ ขอให้การว่า บัญชีดังกล่าว (เป็น / ไม่เป็น) บัญชีของข้าฯ ผู้ใช้บัญชีคือ ........................ ");
      S.accs.forEach((a) => { const x = M.per.get(a.id); if (!x) return;
        if (src.has(a.id)) q("src:" + a.id, `บัญชีธนาคาร${bankName(a.bank)} เลขที่ ${a.no} ถูกใช้รับเงินที่ประชาชนโอนมาตามที่มีการเชิญชวน มีเงินเข้า ${fmtB(x.i)} บาท ${rg(a)} ท่านทราบหรือไม่ ผู้ใดเป็นผู้ประกาศเลขบัญชี และนำเงินดังกล่าวไปใช้อย่างไร`);
        else q("use:" + a.id, `บัญชีธนาคาร${bankName(a.bank)} เลขที่ ${a.no} มีเงินเข้า ${fmtB(x.i)} บาท เงินออก ${fmtB(x.o)} บาท รวม ${fmt0(x.n)} รายการ ${rg(a)} ท่านใช้บัญชีนี้เพื่อการใด`); });
      if (S.accs.some((a) => /ม้า/.test(a.group || "")) || /ผู้เกี่ยวข้อง/.test((S.p || {}).role || "")) q("hire", "มีผู้ใดสั่ง ชักชวน หรือจ้างให้ท่านเปิดบัญชี หรือให้ผู้อื่นใช้บัญชีของท่านหรือไม่ ได้รับค่าตอบแทนเท่าใด ส่งมอบสมุดบัญชี บัตร ATM หรือรหัสให้ผู้ใด เมื่อใด");
      M.cp.slice(0, 6).forEach((c, i) => q("cp" + i, `ท่านรู้จัก ${c.lab} หรือไม่ เกี่ยวข้องกันอย่างไร ${c.i ? `ท่านได้รับเงินจากบุคคลดังกล่าว ${fmtB(c.i)} บาท ` : ""}${c.o ? `ท่านโอนเงินให้บุคคลดังกล่าว ${fmtB(c.o)} บาท ` : ""}(รวม ${fmt0(c.n)} รายการ ระหว่างวันที่ ${dFull(c.lo)} ถึง ${dFull(c.hi)}) เป็นเงินในเรื่องใด`, `ข้าฯ (รู้จัก / ไม่รู้จัก) โดยเกี่ยวข้องเป็น ........................ เงินดังกล่าวเป็นค่า ........................`));
      if (M.cash.n) { const top = [...M.cash.loc].sort((a, b) => b[1] - a[1])[0]; q("cash", `บัญชีของท่านมีการถอนเงินสด ${fmt0(M.cash.n)} ครั้ง รวม ${fmtB(M.cash.v)} บาท ส่วนใหญ่ที่ ${top[0]} ผู้ใดเป็นผู้ถอน และนำเงินสดไปใช้ทำอะไรหรือส่งมอบให้ผู้ใด`); }
    }
    if (S.don.length) {
      const n = S.don.reduce((s, f) => s + f.n, 0), v = S.don.reduce((s, f) => s + f.amt, 0), to = [...new Set(S.don.flatMap((f) => [...f.accs]))].map((id) => { const a = DB.A.get(id); return `${accName(a)} ธนาคาร${bankName(a.bank)} เลขที่ ${a.no}`; });
      q("news", "ท่านทราบข่าวการเปิดรับเงินหรือการชักชวนให้โอนเงินจากช่องทางใด เมื่อใด และข้อความชักชวนมีว่าอย่างไร");
      q("dtx", `ตามรายการในเอกสารแนบท้าย ท่านได้โอนเงิน ${fmt0(n)} ครั้ง รวมเป็นเงิน ${fmtB(v)} บาท เข้าบัญชี ${to.join(" และ ")} ถูกต้องหรือไม่`, "ข้าฯ ได้ตรวจดูรายการแล้ว (ถูกต้อง / ไม่ถูกต้อง) ........................");
      q("why", "ท่านโอนเงินเพราะเชื่อว่าเงินจะถูกนำไปใช้ตามที่ประกาศใช่หรือไม่ หากทราบว่าไม่เป็นความจริงท่านจะโอนเงินหรือไม่");
      q("reply", "หลังโอนเงิน ท่านได้รับการติดต่อ ใบเสร็จ หลักฐาน หรือข้อความตอบกลับจากผู้รับเงินหรือไม่ อย่างไร");
      q("wish", "ท่านประสงค์จะให้ดำเนินคดีกับผู้กระทำความผิดตามกฎหมายหรือไม่", "ข้าฯ ประสงค์ (ให้ / ไม่ให้) ดำเนินคดีกับผู้กระทำความผิดจนถึงที่สุด");
    }
    if (!Q.length) { q("gen1", "ท่านรู้จักผู้ต้องหาหรือบุคคลที่เกี่ยวข้องในคดีนี้หรือไม่ รู้จักตั้งแต่เมื่อใด และเกี่ยวข้องกันอย่างไร"); q("gen2", "ท่านทราบข้อเท็จจริงเกี่ยวกับเหตุการณ์ในคดีนี้อย่างไรบ้าง"); }
    q("more", "ท่านมีอะไรจะให้การเพิ่มเติมอีกหรือไม่", "ข้าฯ ไม่มีอะไรจะให้การเพิ่มเติม");
    return Q;
  }
  const thd = (s) => String(s).replace(/[0-9]/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[d]);
  function attachment(S) {
    let h = "";
    if (S.don.length) {
      const T = S.don.flatMap((f) => f.ids.map((id) => DB.T.get(id))).sort((a, b) => (a.dt < b.dt ? -1 : 1));
      h += `<h2>เอกสารแนบท้าย : รายการโอนเงินของ ${esc(S.name)}</h2><table><tr><th>ที่</th><th>วันเวลา</th><th>จากบัญชี</th><th>เข้าบัญชี</th><th class="r">จำนวนเงิน (บาท)</th></tr>${T.map((t, i) => { const a = DB.A.get(t.acc); return `<tr><td>${i + 1}</td><td>${esc(dtTh(t.dt))}</td><td>${esc([t.cpBank, t.cpNo].filter(Boolean).join(" ") || "-")}</td><td>${esc(`${accName(a)} ${a.bank} ${a.no}`)}</td><td class="r">${fmtB(t.amt)}</td></tr>`; }).join("")}<tr><td colspan="4"><b>รวม ${T.length} รายการ</b></td><td class="r"><b>${fmtB(T.reduce((s, t) => s + t.amt, 0))}</b></td></tr></table>`;
    }
    if (S.accs.length) {
      const M = money(S);
      h += `<h2>เอกสารแนบท้าย : บัญชีและคู่โอนของ ${esc(S.name)}</h2><table><tr><th>บัญชี</th><th class="r">เงินเข้า (บาท)</th><th class="r">เงินออก (บาท)</th><th class="r">รายการ</th><th>ช่วงเวลา</th></tr>${S.accs.map((a) => { const x = M.per.get(a.id); return `<tr><td>${esc(`${bankName(a.bank)} ${a.no}`)}${a.stm ? "" : " (จาก statement บัญชีอื่น)"}</td><td class="r">${x ? fmtB(x.i) : "-"}</td><td class="r">${x ? fmtB(x.o) : "-"}</td><td class="r">${x ? fmt0(x.n) : "-"}</td><td>${x ? esc(dTh(x.lo) + " – " + dTh(x.hi)) : "-"}</td></tr>`; }).join("")}</table>
        <table><tr><th>คู่โอน</th><th class="r">รับจาก (บาท)</th><th class="r">โอนให้ (บาท)</th><th class="r">รายการ</th><th>ช่วงเวลา</th></tr>${M.cp.slice(0, 15).map((c) => `<tr><td>${esc(c.lab)}</td><td class="r">${c.i ? fmtB(c.i) : "-"}</td><td class="r">${c.o ? fmtB(c.o) : "-"}</td><td class="r">${c.n}</td><td>${esc(dTh(c.lo) + " – " + dTh(c.hi))}</td></tr>`).join("")}${M.cash.n ? `<tr><td>ถอนเงินสด</td><td class="r">-</td><td class="r">${fmtB(M.cash.v)}</td><td class="r">${M.cash.n}</td><td>${esc([...M.cash.loc].sort((a, b) => b[1] - a[1]).slice(0, 2).map((x) => x[0]).join(", "))}</td></tr>` : ""}</table>`;
    }
    return h ? h + `<div class="sig">ข้าฯ ได้ตรวจดูรายการตามเอกสารแนบท้ายแล้ว<br>(ลงชื่อ) ........................................ ผู้ให้ถ้อยคำ<br>(ลงชื่อ) ........................................ พนักงานสอบสวน</div>` : "";
  }
  function docHtml(S, d, Q) {
    const f56 = d.form === "56-5", ttl = f56 ? "บันทึกคำให้การของผู้ต้องหา" : "บันทึกคำให้การของผู้กล่าวหา / พยาน";
    const on = Q.filter((x) => !(d.ex || []).includes(x.id));
    const blank = (v, n = 20) => esc(v) || ".".repeat(n);
    let h = `<p class="frm">(${f56 ? "ส ๕๖-๕" : "ส ๕๖-๔"})</p><h1>${ttl}</h1>
      <p class="c">สถานที่ ${blank(d.place, 30)}</p><p class="c">วันที่ ${d.date ? esc(dFull(d.date)) : "........................"} เวลา ${blank(d.time, 8)} น.</p>
      <p class="ind">ข้าฯ ${blank(d.name, 30)} อายุ ${blank(d.age, 5)} ปี สัญชาติ ${blank(d.nat, 8)} อาชีพ ${blank(d.job, 20)} ที่อยู่ ${blank(d.addr, 40)} โทรศัพท์ ${blank(d.tel, 12)}</p>
      <p class="ind">ขอให้ถ้อยคำในฐานะ${blank(d.roleAs, 10)} ในคดี ${esc(DB.case || "")}${DB.caseNo ? ` ${esc(DB.caseNo)}` : ""} ต่อหน้า ${blank(d.officer, 25)}${/พนักงานสอบสวน/.test(d.officer || "") ? "" : " พนักงานสอบสวน"}</p>
      <p class="ind">ข้าฯ ขอให้การว่า</p>`;
    on.forEach((x, i) => { const a = (d.ans || {})[x.id]; h += `<p class="qn">${i + 1}. ถาม ${esc(x.q)}</p><p class="ans">ตอบ ${a ? esc(a).replace(/\n/g, "<br>") : esc(x.a0)}</p>`; });
    h += `<p class="ind" style="margin-top:16px">${d.read === "self" ? "ข้าฯ ได้อ่านบันทึกนี้ด้วยตนเองแล้ว" : "พนักงานสอบสวนได้อ่านบันทึกนี้ให้ข้าฯ ฟังแล้ว"} รับว่าถูกต้อง จึงลงลายมือชื่อไว้เป็นหลักฐาน</p>
      <div class="sig">(ลงชื่อ) ........................................ ผู้ให้ถ้อยคำ<br>(${blank(d.name, 30)})<br><br>(ลงชื่อ) ........................................ พนักงานสอบสวน<br>(${blank(d.officer, 30)})<br><br>(ลงชื่อ) ........................................ พยาน / ผู้บันทึก</div>`;
    h += attachment(S);
    return d.thai ? h.replace(/>([^<]+)</g, (m, t) => ">" + thd(t) + "<") : h;
  }
  function draftView(box, el) {
    const SB = subjects(), all = [...SB.sus, ...SB.rel, ...SB.wit, ...SB.don];
    if (!TD.cur || !all.some(([k]) => k === TD.cur)) TD.cur = (SB.wit[0] || SB.sus[0] || all[0] || [""])[0];
    const S = subjectInfo(TD.cur), w = S.w || {};
    const d = Object.assign({ form: S.sus ? "56-5" : "56-4", place: w.place || TD.meta.place || "", date: w.date || todayStr(), time: w.time || "", name: S.name, age: "", nat: "ไทย", job: "", addr: "", tel: "", roleAs: S.sus ? "ผู้ต้องหา" : /ผู้เสียหาย/.test(S.role) ? "ผู้กล่าวหา (ผู้เสียหาย)" : "พยาน", officer: w.officer || TD.meta.officer || "", read: "officer", thai: false, ex: [], ans: {} }, TD.per[TD.cur] || {});
    const Q = questions(S), og = (lab, L) => L.length ? `<optgroup label="${lab}">${L.map(([k, l]) => `<option value="${esc(k)}" ${k === TD.cur ? "selected" : ""}>${esc(l)}</option>`).join("")}</optgroup>` : "";
    const inp = (f, lab, t = "text", w2) => `<label class="${w2 ? "w" : ""}">${lab}<input id="d_${f}" data-f="${f}" type="${t}" value="${esc(d[f] || "")}"></label>`;
    box.innerHTML = `<div class="dr"><div>
      <div class="sbj"><label for="dSub" style="font-weight:700;color:var(--nv)">ผู้ให้ถ้อยคำ</label><select id="dSub">${og("ผู้ต้องหา (ส ๕๖-๕)", SB.sus)}${og("ผู้เกี่ยวข้อง / ผู้ถือบัญชี", SB.rel)}${og("พยาน / ผู้เสียหาย", SB.wit)}${og("ผู้โอนเงิน (จากกรรมฉ้อโกง)", SB.don)}</select>
        <small class="muted">${S.accs.length ? `บัญชีในชื่อ ${S.accs.length} บัญชี · ` : ""}${S.don.length ? `โอนเงินเข้าบัญชีต้นทาง ${S.don.reduce((s, f) => s + f.n, 0)} ครั้ง · ` : ""}คำถาม ${Q.length} ข้อสร้างจากเส้นเงินของบุคคลนี้</small></div>
      <div class="fm"><label>แบบพิมพ์<select id="d_form" data-f="form"><option value="56-4" ${d.form === "56-4" ? "selected" : ""}>ส ๕๖-๔ ผู้กล่าวหา / พยาน</option><option value="56-5" ${d.form === "56-5" ? "selected" : ""}>ส ๕๖-๕ ผู้ต้องหา</option></select></label>${inp("roleAs", "ให้ถ้อยคำในฐานะ")}
        ${inp("place", "สถานที่", "text", 1)}${inp("date", "วันที่", "date")}${inp("time", "เวลา", "time")}${inp("name", "ชื่อผู้ให้ถ้อยคำ", "text", 1)}${inp("age", "อายุ (ปี)", "number")}${inp("nat", "สัญชาติ")}${inp("job", "อาชีพ")}${inp("tel", "โทรศัพท์", "tel")}${inp("addr", "ที่อยู่", "text", 1)}${inp("officer", "พนักงานสอบสวน", "text", 1)}
        <label>การอ่านทวน<select id="d_read" data-f="read"><option value="officer" ${d.read === "officer" ? "selected" : ""}>พนักงานสอบสวนอ่านให้ฟัง</option><option value="self" ${d.read === "self" ? "selected" : ""}>ผู้ให้ถ้อยคำอ่านเอง</option></select></label>
        <label>ตัวเลข<select id="d_thai" data-f="thai"><option value="">เลขอารบิก</option><option value="1" ${d.thai ? "selected" : ""}>เลขไทย</option></select></label></div>
      <div class="qa">${Q.map((x, i) => { const on = !(d.ex || []).includes(x.id); return `<div class="q ${on ? "" : "off"}"><label class="h"><input type="checkbox" data-qx="${esc(x.id)}" ${on ? "checked" : ""}><span>${i + 1}. ${esc(x.q)}</span></label><textarea data-qa="${esc(x.id)}" aria-label="คำตอบข้อ ${i + 1}" placeholder="${esc(x.a0)}">${esc((d.ans || {})[x.id] || "")}</textarea></div>`; }).join("")}</div>
      <p class="hint">คำถามและคำตอบที่พิมพ์จำไว้ในเครื่องนี้แยกรายบุคคล · ติ๊กออกเพื่อไม่ใส่ข้อนั้นในเอกสาร · เว้นคำตอบว่างไว้ = พิมพ์ช่องให้กรอกด้วยมือ</p></div>
      <div class="pv"><div class="rp-tb rp-hide" style="margin-top:0"><button type="button" class="btn pri" id="dDoc">ดาวน์โหลดเป็น Word</button><button type="button" class="btn" id="dPr">พิมพ์</button><button type="button" class="btn" id="dCp">คัดลอก</button></div><div class="paper" id="paper">${docHtml(S, d, Q)}</div></div></div>`;
    const commit = () => { TD.per[TD.cur] = d; TD.meta = { place: d.place, officer: d.officer }; tsave(); $("#paper", box).innerHTML = docHtml(S, d, Q); };
    $("#dSub", box).onchange = (e) => { TD.cur = e.target.value; tsave(); draftView(box, el); };
    box.oninput = (e) => { const f = e.target.dataset.f, a = e.target.dataset.qa; if (f) d[f] = f === "thai" ? !!e.target.value : e.target.value; else if (a) { d.ans = Object.assign({}, d.ans, { [a]: e.target.value }); } else return; clearTimeout(draftView.t); draftView.t = setTimeout(commit, 200); };
    box.onchange = (e) => { const x = e.target.dataset.qx; if (x) { const s = new Set(d.ex || []); e.target.checked ? s.delete(x) : s.add(x); d.ex = [...s]; e.target.closest(".q").classList.toggle("off", !e.target.checked); commit(); } else if (e.target.dataset.f) { d[e.target.dataset.f] = e.target.dataset.f === "thai" ? !!e.target.value : e.target.value; commit(); } };
    $("#dDoc", box).onclick = () => downloadDoc(`บันทึกคำให้การ ${S.name}`, $("#paper", box).innerHTML);
    $("#dPr", box).onclick = printPaper;
    $("#dCp", box).onclick = () => copyText($("#paper", box).innerText, "คัดลอกบันทึกคำให้การแล้ว");
  }

  window.WIT_Q = { subjects, subjectInfo, questions };
  reg("wit", { render: (el, opt) => page(el, opt) });
})();
