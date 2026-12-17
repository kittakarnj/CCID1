/* เมนู บัญชี / บุคคล — ที่เดียวของเรื่องบัญชีและบุคคล
   มุมมอง : ทะเบียนบัญชี · ทะเบียนบุคคล · ชื่อที่อาจเป็นคนเดียวกัน
   หน้าเต็ม : หน้าบุคคลหน้าเดียว (go("acct", {per})) · หน้าบัญชี (go("acct", {acc})) */
"use strict";
(() => {
  const CSS = `
.ac-hd{display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end;justify-content:space-between}
.ac-hd h1{margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);line-height:1.1;color:var(--nv)}
.ac-hd p{margin:.3em 0 0;color:var(--mut)}
.seg{display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:12px;background:var(--soft)}
.seg button{min-height:40px;padding:6px 14px;border:0;border-radius:9px;background:none;color:var(--mut);font-weight:600}
.seg button[aria-pressed=true]{background:var(--card);color:var(--nv);box-shadow:var(--shadow)}
.ac-f{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ac-f input,.ac-f select{min-height:44px;padding:6px 12px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px}
.ac-f input{flex:1 1 220px}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips button{min-height:38px;padding:4px 12px;border-radius:20px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:.9rem}
.chips button[aria-pressed=true]{background:var(--navy);border-color:var(--navy);color:#fff}
.chips b{font-weight:600;opacity:.7;margin-left:4px}
.ac-sum{display:flex;flex-wrap:wrap;gap:6px 22px;margin:12px 0 4px;font-size:.92rem;color:var(--mut)}
.ac-sum b{color:var(--ink)}
.dim td{color:var(--mut)}
.ac-pp{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:12px}
.pc{display:grid;grid-template-columns:48px minmax(0,1fr);gap:4px 12px;padding:14px;border-radius:var(--r);border:1px solid var(--line);border-left:5px solid var(--c);background:var(--card);box-shadow:var(--shadow);text-align:left;color:var(--ink)}
.pc:hover{border-color:var(--acc);border-left-color:var(--c)}
.av{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;color:#fff;font-weight:800;font-size:1.2rem;background:var(--c)}
.pc .t{display:grid;line-height:1.35}
.pc .t small{color:var(--mut)}
.pc .ch{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.pc .io{grid-column:1/-1;display:flex;justify-content:space-between;font-size:.86rem;margin-top:4px}
.role-h{margin:18px 0 8px;font-size:1rem;color:var(--mut)}
.role-h:first-child{margin-top:0}
.back{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px 0 6px;margin-bottom:10px;border:0;border-radius:10px;background:none;color:var(--acc);font-weight:600}
.back svg{transform:scaleX(-1)}
.ph{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center;padding:22px;border-radius:var(--r);background:var(--navy);color:#fff;border-top:6px solid var(--c)}
.ph .av{width:76px;height:76px;font-size:2rem;box-shadow:0 0 0 4px rgba(255,255,255,.18)}
.ph h1{margin:0;font-size:clamp(1.5rem,3.6vw,2.3rem);line-height:1.1;color:#FFD403}
.ph p{margin:.35em 0 0;color:#C9D6E6}
.ph .ch{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ph .chip{background:#0A3A6B;color:#E6ECF5}
.ph .chip.sus{background:#B3261E;color:#fff}
.ph .chip{white-space:normal}
@media (max-width:600px){.ph{grid-template-columns:minmax(0,1fr);padding:18px}.ph .av{width:56px;height:56px;font-size:1.5rem}}
.kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px}
.kp div{padding:14px 16px;border-radius:var(--r);border:1px solid var(--line);background:var(--card)}
.kp small{display:block;color:var(--mut);font-size:.84rem}
.kp b{font-size:1.45rem;line-height:1.2}
.kp em{display:block;font-style:normal;color:var(--mut);font-size:.8rem}
.ac-mo{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(40px,1fr);gap:5px;align-items:end;height:170px}
.ac-mo .c{display:grid;grid-template-rows:1fr auto;height:100%;gap:4px}
.ac-mo .bars{display:flex;gap:3px;align-items:flex-end;justify-content:center;height:100%}
.ac-mo .bars i{display:block;width:min(16px,40%);border-radius:3px 3px 0 0;min-height:1px}
.ac-mo .c>span{text-align:center;font-size:.75rem;color:var(--mut);white-space:nowrap}
.cp{display:grid;gap:9px}
.cpr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;border:0;background:none;padding:0;text-align:left;color:var(--ink);font-size:.93rem}
.cpr .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cpr .v{font-weight:700}
.cpr .b{grid-column:1/-1;height:7px;border-radius:4px;background:var(--soft);overflow:hidden}
.cpr .b i{display:block;height:100%;border-radius:4px}
.cpr small{color:var(--mut)}
.leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:.84rem;margin-bottom:6px}
.leg span{display:inline-flex;align-items:center;gap:6px}
.leg span::before{content:"";width:10px;height:10px;border-radius:3px;background:var(--c)}
.net{width:100%;height:440px;display:block}
.net text{font-family:inherit}
.net .nd{cursor:pointer}
.net .nd:focus{outline:none}
.net .nd:focus circle{stroke:#FFD403;stroke-width:4}
.hint{margin:8px 0 0;font-size:.85rem;color:var(--mut)}
.pager{display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:12px;font-size:.9rem;color:var(--mut)}
.warn{padding:10px 14px;border-radius:10px;background:light-dark(#FFF6D6,#2D2608);color:light-dark(#5C4300,#F2D27A);font-size:.92rem}
.mt{margin-top:16px}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  let styled = false, CACHE = null;
  const ST = Object.assign({ v: "acc", g: "", bank: "", stm: "", q: "", sort: "in", role: "" }, LS.get("cib_acct", {}));
  const save = () => LS.set("cib_acct", ST);
  const avatar = (p, cls = "av") => faceHTML(p, cls, `--c:${p.color}`);
  const perLink = (id) => { const p = DB.P.get(id); return p ? `${perDot(id)}<a href="#" data-goper="${id}">${esc(p.name)}</a>` : ""; };
  const ROLE_ORD = ["ผู้ต้องหา", "ผู้เกี่ยวข้อง", "นิติบุคคล", "ผู้เสียหาย", "พยาน"];

  /* ---------- คำนวณครั้งเดียวต่อชุดข้อมูล ---------- */
  function calc() {
    if (CACHE && CACHE.db === DB) return CACHE;
    const seen = new Map(); // บัญชี -> เงินที่บัญชีในคดีโอนเข้า/รับจากบัญชีนี้ (มองจาก statement ฝั่งอื่น)
    DB.accounts.forEach((a) => seen.set(a.id, { i: 0, o: 0, n: 0 }));
    for (const t of DB.tx) { if (!t._cp || t._cp === t.acc) continue; const s = seen.get(t._cp); s.n++; if (t.amt < 0) s.i -= t.amt; else s.o += t.amt; }
    /* คู่โอนนอกคดีที่ชื่อตรงกับบุคคลในคดี */
    const hid = new Map();
    for (const t of DB.tx) {
      if (t._cp || !t.cpName || t.ch === "ถอนเงินสด") continue;
      const m = matchPerson(t.cpName); if (!m || !suspectish(m.id)) continue;
      const own = DB.accounts.some((a) => a.owner === m.id && String(a.no).replace(/\D/g, "") === String(t.cpNo || "").replace(/\D/g, ""));
      if (own) continue;
      const k = m.id + "|" + (t.cpNo || t.cpName);
      if (!hid.has(k)) hid.set(k, { per: m.id, how: m.how, no: t.cpNo || "", bank: t.cpBank || "", names: new Set(), from: new Set(), tin: 0, tout: 0, n: 0, lo: t.dt, hi: t.dt, ids: [] });
      const h = hid.get(k); h.names.add(t.cpName); h.from.add(t.acc); h.n++; h.ids.push(t.id); if (t.amt < 0) h.tin -= t.amt; else h.tout += t.amt; if (t.dt > h.hi) h.hi = t.dt;
    }
    /* บุคคลในทะเบียนที่ชื่อ/ชื่ออื่นซ้ำกัน */
    const dup = [], byKey = new Map();
    DB.persons.forEach((p) => [p.name, ...(p.alias || [])].forEach((n) => { const k = nameKey(n); if (!k) return; if (!byKey.has(k)) byKey.set(k, new Set()); byKey.get(k).add(p.id); }));
    byKey.forEach((s, k) => { if (s.size > 1) dup.push({ k, ids: [...s] }); });
    return (CACHE = { db: DB, seen, hid: [...hid.values()].sort((a, b) => b.tin - a.tin), dup });
  }

  /* รายการเงินของชุดบัญชี S : statement ของตัวเอง + รายการที่สะท้อนจาก statement บัญชีอื่น (สำหรับบัญชีที่ยังไม่มี statement) */
  function flows(S) {
    const out = [];
    for (const t of DB.tx) {
      if (S.has(t.acc)) out.push({ t, acc: t.acc, amt: t.amt, cp: t._cp || null, mir: false });
      else if (t._cp && S.has(t._cp) && !DB.A.get(t._cp).stm) out.push({ t, acc: t._cp, amt: -t.amt, cp: t.acc, mir: true });
    }
    return out;
  }
  function cpKey(f) {
    if (f.cp) { const a = DB.A.get(f.cp); return a.owner ? ["p:" + a.owner, perLink(a.owner)] : ["a:" + a.id, `${bankChip(a.bank)} <a href="#" data-acc="${a.id}">${esc(accName(a))}</a>`]; }
    const t = f.t;
    if (/ถอนเงินสด|ATM/.test(t.ch || "")) return ["cash", "ถอนเป็นเงินสด"];
    const m = t.cpName && matchPerson(t.cpName);
    if (m) return ["p:" + m.id, `${perLink(m.id)} <small>(บัญชีนอกคดี ${esc(t.cpBank || "")} ${esc(t.cpNo || "")})</small>`];
    const n = t.cpName || t.loc || t.ch || "ไม่ระบุ";
    return ["n:" + n, `${t.cpBank ? bankChip(t.cpBank) + " " : ""}${esc(n)}`];
  }
  function topCp(F, S, dir) {
    const M = new Map();
    for (const f of F) {
      if ((dir > 0) !== (f.amt > 0) || (f.cp && S.has(f.cp))) continue;
      const [k, lab] = cpKey(f); if (!M.has(k)) M.set(k, { lab, v: 0, n: 0 }); const m = M.get(k); m.v += Math.abs(f.amt); m.n++;
    }
    return [...M.values()].sort((a, b) => b.v - a.v);
  }
  const cpList = (L, col, max = 8) => {
    if (!L.length) return `<div class="empty">ไม่มีรายการ</div>`;
    const mx = L[0].v, rest = L.slice(max);
    return `<div class="cp">${L.slice(0, max).map((r) => `<div class="cpr"><span class="n">${r.lab}</span><span class="v num">${fmtK(r.v)}</span><span class="b"><i style="width:${(r.v / mx) * 100}%;background:${col}"></i></span><small>${fmt0(r.n)} รายการ</small></div>`).join("")}</div>${rest.length ? `<p class="hint">อีก ${fmt0(rest.length)} ราย รวม ${fmtB(rest.reduce((s, r) => s + r.v, 0))} บาท</p>` : ""}`;
  };
  function moBars(F) {
    const mo = new Map();
    F.forEach((f) => { const m = f.t.dt.slice(0, 7); if (!mo.has(m)) mo.set(m, { i: 0, o: 0 }); mo.get(m)[f.amt > 0 ? "i" : "o"] += Math.abs(f.amt); });
    const ks = [...mo.keys()].sort(); if (!ks.length) return `<div class="empty">ไม่มีรายการ</div>`;
    const mx = Math.max(1, ...[...mo.values()].flatMap((v) => [v.i, v.o]));
    return `<div class="leg"><span style="--c:var(--in)">เงินเข้า</span><span style="--c:var(--out)">เงินออก</span></div><div class="scroll"><div class="ac-mo" style="min-width:${ks.length * 46}px">${ks.map((m) => { const v = mo.get(m); return `<div class="c" title="${mTh(m)} · เข้า ${fmtB(v.i)} · ออก ${fmtB(v.o)}"><div class="bars"><i style="height:${(v.i / mx) * 100}%;background:var(--in)"></i><i style="height:${(v.o / mx) * 100}%;background:var(--out)"></i></div><span>${mTh(m)}</span></div>`; }).join("")}</div></div>`;
  }

  /* ---------- หน้าหลักของเมนู ---------- */
  function listPage(el) {
    const C = calc(), nHid = C.hid.length + C.dup.length;
    el.innerHTML = `<div class="grid">
      <div class="ac-hd"><div><h1>บัญชี / บุคคล</h1><p>${fmt0(DB.accounts.length)} บัญชี · ${fmt0(DB.persons.length)} บุคคล/นิติบุคคล · กดรายการเพื่อเปิดหน้าเต็ม</p></div>
        <div class="seg" role="group" aria-label="มุมมอง">${[["acc", `บัญชี (${DB.accounts.length})`], ["per", `บุคคล (${DB.persons.length})`], ["dup", `ชื่อที่อาจเป็นคนเดียวกัน (${nHid})`]].map(([k, l]) => `<button type="button" data-v="${k}" aria-pressed="${ST.v === k}">${l}</button>`).join("")}</div></div>
      <div id="acBody"></div></div>`;
    el.querySelector(".seg").onclick = (e) => { const b = e.target.closest("[data-v]"); if (!b) return; ST.v = b.dataset.v; save(); listPage(el); };
    const body = el.querySelector("#acBody");
    (ST.v === "per" ? perList : ST.v === "dup" ? dupList : accList)(body);
  }

  function accList(body) {
    const C = calc(), groups = [...new Set(DB.accounts.map((a) => a.group || "ไม่ระบุกลุ่ม"))], banks = [...new Set(DB.accounts.map((a) => a.bank))].sort();
    body.innerHTML = `<section class="card">
      <div class="chips" id="gch"></div>
      <div class="ac-f mt"><input id="acQ" type="search" placeholder="ค้นเลขบัญชี ชื่อบัญชี เจ้าของ" aria-label="ค้นหาบัญชี" value="${esc(ST.q)}">
        <select id="acBank" aria-label="ธนาคาร"><option value="">ทุกธนาคาร</option>${banks.map((b) => `<option value="${esc(b)}" ${ST.bank === b ? "selected" : ""}>${esc(bankName(b))}</option>`).join("")}</select>
        <select id="acStm" aria-label="statement"><option value="">statement ทั้งหมด</option><option value="1" ${ST.stm === "1" ? "selected" : ""}>มี statement</option><option value="0" ${ST.stm === "0" ? "selected" : ""}>ยังไม่มี statement</option></select>
        <select id="acSort" aria-label="เรียงตาม">${[["in", "เรียง: เงินเข้ามากสุด"], ["out", "เรียง: เงินออกมากสุด"], ["n", "เรียง: รายการมากสุด"], ["no", "เรียง: เลขบัญชี"], ["grp", "เรียง: กลุ่ม"]].map(([k, l]) => `<option value="${k}" ${ST.sort === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="ac-sum" id="acSum"></div><div id="acTbl"></div>
      <p class="hint">บัญชีที่ยังไม่มี statement แสดงยอดสีจาง = เงินที่บัญชีในคดีโอนให้ / รับจากบัญชีนั้น (มองจาก statement ฝั่งอื่น)</p></section>`;
    const draw = () => {
      const q = ST.q.trim().toLowerCase(), qd = q.replace(/\D/g, "");
      const L = DB.accounts.filter((a) => (!ST.g || (a.group || "ไม่ระบุกลุ่ม") === ST.g) && (!ST.bank || a.bank === ST.bank) && (ST.stm === "" || String(+!!a.stm) === ST.stm)
        && (!q || (qd.length >= 3 && String(a.no).replace(/\D/g, "").includes(qd)) || (accName(a) + " " + ((ownerOf(a) || {}).name || "") + " " + (a.note || "")).toLowerCase().includes(q)));
      const vin = (a) => (a.stm ? a._in : C.seen.get(a.id).i), vout = (a) => (a.stm ? a._out : C.seen.get(a.id).o), vn = (a) => (a.stm ? a._n : C.seen.get(a.id).n);
      const S = { in: (a, b) => vin(b) - vin(a), out: (a, b) => vout(b) - vout(a), n: (a, b) => vn(b) - vn(a), no: (a, b) => String(a.no).localeCompare(String(b.no)), grp: (a, b) => (a.group || "").localeCompare(b.group || "", "th") || vin(b) - vin(a) }[ST.sort];
      L.sort(S);
      $("#gch", body).innerHTML = [["", "ทั้งหมด", DB.accounts.length], ...groups.map((g) => [g, g, DB.accounts.filter((a) => (a.group || "ไม่ระบุกลุ่ม") === g).length])].map(([k, l, n]) => `<button type="button" data-g="${esc(k)}" aria-pressed="${ST.g === k}">${esc(l)}<b>${n}</b></button>`).join("");
      const st = L.filter((a) => a.stm);
      $("#acSum", body).innerHTML = `<span><b>${fmt0(L.length)}</b> บัญชี (มี statement ${fmt0(st.length)})</span><span>เงินเข้ารวม <b class="in num">${fmtB(st.reduce((s, a) => s + a._in, 0))}</b></span><span>เงินออกรวม <b class="out num">${fmtB(st.reduce((s, a) => s + a._out, 0))}</b></span>`;
      $("#acTbl", body).innerHTML = L.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th>ชื่อบัญชี / เจ้าของ</th><th>กลุ่ม</th><th>statement</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th><th class="r">รายการ</th></tr></thead><tbody>${L.map((a) => { const o = ownerOf(a), sn = C.seen.get(a.id);
        return `<tr class="click ${a.stm ? "" : "dim"}" data-goacc="${a.id}"><td>${bankChip(a.bank)} <span class="num">${esc(a.no)}</span>${a.imported ? ` <span class="locb" title="นำเข้าเมื่อ ${esc(dTh(a.imported))}">NEW</span>` : ""}</td><td>${o ? perDot(o.id) : ""}${esc(accName(a))}${o && o.name !== accName(a) ? `<br><small class="muted">เจ้าของ ${esc(o.name)}</small>` : ""}</td><td>${esc(a.group || "")}</td><td>${a.stm ? "มี" : "ยังไม่มี"}</td>
        <td class="r num ${a.stm ? "in" : ""}">${fmtB(a.stm ? a._in : sn.i)}</td><td class="r num ${a.stm ? "out" : ""}">${fmtB(a.stm ? a._out : sn.o)}</td><td class="r num">${fmt0(a.stm ? a._n : sn.n)}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ไม่พบบัญชีตามเงื่อนไข</div>`;
    };
    draw();
    $("#gch", body).onclick = (e) => { const b = e.target.closest("[data-g]"); if (!b) return; ST.g = b.dataset.g; save(); draw(); };
    $("#acQ", body).oninput = (e) => { ST.q = e.target.value; save(); draw(); };
    $("#acBank", body).onchange = (e) => { ST.bank = e.target.value; save(); draw(); };
    $("#acStm", body).onchange = (e) => { ST.stm = e.target.value; save(); draw(); };
    $("#acSort", body).onchange = (e) => { ST.sort = e.target.value; save(); draw(); };
  }

  function perList(body) {
    const roles = [...new Set(DB.persons.map((p) => p.role || "อื่น ๆ"))].sort((a, b) => (ROLE_ORD.indexOf(a) + 99) % 99 - (ROLE_ORD.indexOf(b) + 99) % 99);
    const card = (p) => {
      const acs = DB.accounts.filter((a) => a.owner === p.id), st = acs.filter((a) => a.stm), ch = DB.charges.filter((c) => c.person === p.id).length;
      const i = st.reduce((s, a) => s + a._in, 0), o = st.reduce((s, a) => s + a._out, 0);
      return `<button type="button" class="pc" data-goper="${p.id}" style="--c:${p.color}">${avatar(p)}<span class="t"><b>${esc(p.name)}</b><small>${esc(p.note || p.role || "")}</small>${(p.alias || []).length ? `<small>ชื่ออื่น: ${esc(p.alias.join(" · "))}</small>` : ""}</span>
        <span class="ch"><span class="chip">${acs.length} บัญชี</span>${ch ? `<span class="chip">${ch} ข้อหา</span>` : ""}</span>${st.length ? `<span class="io"><span>เข้า <b class="in num">${fmtK(i)}</b></span><span>ออก <b class="out num">${fmtK(o)}</b></span></span>` : ""}</button>`;
    };
    body.innerHTML = `<section class="card"><div class="chips">${[["", "ทุกบทบาท"], ...roles.map((r) => [r, r])].map(([k, l]) => `<button type="button" data-r="${esc(k)}" aria-pressed="${ST.role === k}">${esc(l)}<b>${k ? DB.persons.filter((p) => (p.role || "อื่น ๆ") === k).length : DB.persons.length}</b></button>`).join("")}</div>
      <div class="mt">${roles.filter((r) => !ST.role || r === ST.role).map((r) => `<h2 class="role-h">${esc(r)}</h2><div class="ac-pp">${DB.persons.filter((p) => (p.role || "อื่น ๆ") === r).map(card).join("")}</div>`).join("")}</div></section>`;
    body.querySelector(".chips").onclick = (e) => { const b = e.target.closest("[data-r]"); if (!b) return; ST.role = b.dataset.r; save(); perList(body); };
  }

  function dupList(body) {
    const C = calc();
    body.innerHTML = `<section class="card"><h2>บัญชีนอกคดีที่ชื่อเจ้าของตรงกับบุคคลในคดี<small>${fmt0(C.hid.length)} บัญชี</small></h2>
      <p class="hint" style="margin:0 0 10px">คู่โอนที่ยังไม่อยู่ในทะเบียนบัญชี แต่ชื่อ (ไทย/อังกฤษ/ชื่ออื่นที่บันทึกไว้) ตรงกับบุคคลในคดี — ควรพิจารณาขอ statement เพิ่ม</p>
      ${C.hid.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>น่าจะเป็นของ</th><th>บัญชีคู่โอน</th><th>ชื่อที่พบในรายการ</th><th>โอนมาจาก</th><th class="r">เงินเข้าบัญชีนี้</th><th class="r">รายการ</th></tr></thead><tbody>${C.hid.map((h) => `<tr><td>${perLink(h.per)}<br><small class="muted">${esc(h.how)}</small></td><td>${h.bank ? bankChip(h.bank) : ""} <span class="num">${esc(h.no || "ไม่ทราบเลข")}</span></td><td>${[...h.names].map(esc).join("<br>")}</td><td>${[...h.from].map((id) => { const a = DB.A.get(id); return `<a href="#" data-acc="${id}">${esc(accName(a))}</a>`; }).join("<br>")}</td><td class="r num">${fmtB(h.tin)}</td><td class="r num">${fmt0(h.n)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ไม่พบ</div>`}</section>
      <section class="card mt"><h2>บุคคลในทะเบียนที่ชื่อซ้ำกัน<small>${fmt0(C.dup.length)} คู่</small></h2>
      ${C.dup.length ? C.dup.map((d) => `<p>${d.ids.map(perLink).join(" ⇄ ")} <small class="muted">ชื่อเทียบ “${esc(d.k)}”</small></p>`).join("") : `<div class="empty">ไม่พบชื่อซ้ำในทะเบียนบุคคล</div>`}
      <p class="hint">การจับชื่อ : ตัดคำนำหน้า (นาย นาง น.ส. MR MRS MISS บริษัท ฯลฯ) ช่องว่างและจุด แล้วเทียบกับชื่อและ “ชื่ออื่น” (alias) ของบุคคล รวมถึงชื่อตรง + นามสกุลย่อ เช่น WEERAPOL S. · ชื่อภาษาอังกฤษต้องบันทึกเป็นชื่ออื่นของบุคคลไว้ก่อน</p></section>`;
  }

  /* ---------- หน้าบุคคลหน้าเดียว ---------- */
  function personPage(el, id) {
    const p = DB.P.get(id); if (!p) { toast("ไม่พบบุคคล"); return listPage(el); }
    const C = calc(), acs = DB.accounts.filter((a) => a.owner === id), S = new Set(acs.map((a) => a.id)), F = flows(S);
    const ch = DB.charges.filter((c) => c.person === id);
    const fin = F.filter((f) => f.amt > 0 && !(f.cp && S.has(f.cp))), fout = F.filter((f) => f.amt < 0 && !(f.cp && S.has(f.cp)));
    const cash = fout.filter((f) => /ถอนเงินสด|ATM/.test(f.t.ch || "")), self = F.filter((f) => f.amt < 0 && f.cp && S.has(f.cp));
    const sum = (L) => L.reduce((s, f) => s + Math.abs(f.amt), 0);
    const hid = C.hid.filter((h) => h.per === id);
    /* ความเชื่อมโยงกับบุคคลอื่น : ความสัมพันธ์ที่บันทึก + เงินระหว่างบัญชีของกันและกัน */
    /* rel {a, b, type} อ่านว่า "a เป็น type ของ b" เช่น {a: แม่, b: ลูก, type: "มารดา"} */
    const L = new Map(), link = (q) => { if (!L.has(q)) L.set(q, { rel: [], tag: [], to: 0, from: 0 }); return L.get(q); }, me = p.name.replace(TITLES, "");
    DB.rel.forEach((r) => { if (r.b === id && DB.P.get(r.a)) { const l = link(r.a); l.rel.push(r.type); l.tag.push(r.type); } else if (r.a === id && DB.P.get(r.b)) { const l = link(r.b); l.rel.push(`${me} เป็น${r.type}`); l.tag.push("เป็น" + r.type); } });
    F.forEach((f) => { const k = cpKey(f)[0]; if (!k.startsWith("p:")) return; const q = k.slice(2); if (q === id) return; const l = link(q); if (f.amt < 0) l.to -= f.amt; else l.from += f.amt; });
    const links = [...L].sort((a, b) => b[1].to + b[1].from - (a[1].to + a[1].from));
    const back = `<button type="button" class="back" data-back>${ic("arrow", 18)} บัญชี / บุคคล</button>`;
    el.innerHTML = `${back}<div class="grid">
      <section class="ph" style="--c:${p.color}">${avatar(p)}<div><h1>${esc(p.name)}</h1><p>${esc([p.role, p.note].filter(Boolean).join(" · "))}</p>
        <div class="ch">${(p.alias || []).map((a) => `<span class="chip">ชื่ออื่น ${esc(a)}</span>`).join("")}${ch.map((c) => `<span class="chip sus">${esc(c.charge)}</span>`).join("")}</div><p style="margin:12px 0 0;display:flex;flex-wrap:wrap;gap:8px">${acs.some((a) => a.stm) ? `<button type="button" class="btn" data-ana="${acs.filter((a) => a.stm).map((a) => a.id).join(",")}">วิเคราะห์เส้นเงินของบุคคลนี้</button>` : ""}<button type="button" class="btn" data-draft="p:${p.id}">ร่างคำให้การ</button></p></div></section>
      <div class="kp"><div><small>บัญชีในชื่อ</small><b class="num">${fmt0(acs.length)}</b><em>มี statement ${fmt0(acs.filter((a) => a.stm).length)}</em></div>
        <div><small>เงินเข้าจากผู้อื่น</small><b class="num in">${fmtK(sum(fin))}</b><em>${fmt0(fin.length)} รายการ</em></div>
        <div><small>เงินออกไปผู้อื่น</small><b class="num out">${fmtK(sum(fout))}</b><em>${fmt0(fout.length)} รายการ</em></div>
        <div><small>ถอนเงินสด</small><b class="num">${fmtK(sum(cash))}</b><em>${fmt0(cash.length)} ครั้ง</em></div>
        <div><small>โอนระหว่างบัญชีตัวเอง</small><b class="num">${fmtK(sum(self))}</b><em>${fmt0(self.length)} รายการ</em></div></div>
      ${hid.length ? `<div class="warn">พบบัญชีนอกคดี ${hid.length} บัญชีที่ชื่อเจ้าของตรงกับบุคคลนี้ : ${hid.map((h) => `${esc(h.bank)} ${esc(h.no)} (รับเงิน ${fmtB(h.tin)} บาท จาก ${h.n} รายการ)`).join(" · ")} — ควรพิจารณาขอ statement</div>` : ""}
      <section class="card"><h2>ความเชื่อมโยงกับบุคคลอื่น<small>ความสัมพันธ์ที่บันทึก และเงินที่โอนถึงกัน</small></h2>
        ${links.length ? `<svg class="net" id="net" role="img" aria-label="ผังความเชื่อมโยงของ ${esc(p.name)}"></svg><div class="leg"><span style="--c:#8A97A8">ความสัมพันธ์</span><span style="--c:var(--out)">เงินโอน (ลูกศรชี้ผู้รับ ความหนาตามยอดเงิน)</span></div>
        <div class="scroll mt"><table class="tbl stack"><thead><tr><th>บุคคล</th><th>ความสัมพันธ์</th><th class="r">โอนให้</th><th class="r">ได้รับจาก</th></tr></thead><tbody>${links.map(([q, l]) => `<tr><td>${perLink(q)}</td><td>${esc(l.rel.join(", ") || "—")}</td><td class="r num out">${l.to ? fmtB(l.to) : "—"}</td><td class="r num in">${l.from ? fmtB(l.from) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ยังไม่มีความสัมพันธ์หรือเงินโอนกับบุคคลอื่นในคดี</div>`}</section>
      <section class="card"><h2>บัญชีในชื่อ</h2>${acs.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th>กลุ่ม</th><th>statement</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th></tr></thead><tbody>${acs.map((a) => { const sn = C.seen.get(a.id); return `<tr class="click ${a.stm ? "" : "dim"}" data-goacc="${a.id}"><td>${bankChip(a.bank)} <span class="num">${esc(a.no)}</span></td><td>${esc(a.group || "")}</td><td>${a.stm ? "มี" : "ยังไม่มี (ยอดจาก statement ฝั่งอื่น)"}</td><td class="r num in">${fmtB(a.stm ? a._in : sn.i)}</td><td class="r num out">${fmtB(a.stm ? a._out : sn.o)}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ไม่มีบัญชีในชื่อบุคคลนี้</div>`}</section>
      ${F.length ? `<section class="card"><h2>เงินเข้า-ออกรายเดือน<small>ทุกบัญชีในชื่อ ไม่นับโอนระหว่างบัญชีตัวเอง</small></h2>${moBars(F.filter((f) => !(f.cp && S.has(f.cp))))}</section>
      <div class="grid g2"><section class="card"><h2>รับเงินจากใครมากที่สุด</h2>${cpList(topCp(F, S, 1), "var(--in)")}</section><section class="card"><h2>เงินออกไปที่ใดมากที่สุด</h2>${cpList(topCp(F, S, -1), "var(--out)")}</section></div>` : ""}
      ${ch.length ? `<section class="card"><h2>ข้อหา</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>ข้อหา</th><th>บทกฎหมาย</th><th>สถานะ</th></tr></thead><tbody>${ch.map((c) => `<tr><td>${esc(c.charge)}</td><td>${esc(c.law)}</td><td>${esc(c.status)}</td></tr>`).join("")}</tbody></table></div></section>` : ""}
    </div>`;
    const svg = $("#net", el); if (svg) drawNet(svg, p, links);
  }

  /* ผังความเชื่อมโยงรอบตัวบุคคล : วาดตามความกว้างจริง */
  function drawNet(svg, p, links) {
    const draw = () => {
      const W = svg.clientWidth || 600, H = svg.clientHeight || 440, cx = W / 2, cy = H / 2, RX = Math.min(W * 0.36, H * 0.55), RY = H * 0.38;
      const N = links.slice(0, 12), mx = Math.max(1, ...N.map(([, l]) => Math.max(l.to, l.from)));
      const pos = N.map((x, i) => { const a = -Math.PI / 2 + (i / N.length) * Math.PI * 2; return [cx + RX * Math.cos(a), cy + RY * Math.sin(a)]; });
      const w = (v) => 1.5 + 7 * Math.sqrt(v / mx), r0 = 30, r1 = 22, nm = (s) => { s = String(s).replace(TITLES, ""); return s.length > 16 ? s.slice(0, 15) + "…" : s; };
      let e = "", n = "";
      N.forEach(([q, l], i) => {
        const [x, y] = pos[i], dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, px = -uy * 7, py = ux * 7;
        if (l.rel.length) e += `<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#8A97A8" stroke-width="1.5" stroke-dasharray="5 5"/><text x="${cx + dx * 0.7 - px * 2.4}" y="${cy + dy * 0.7 - py * 2.4 + 4}" paint-order="stroke" stroke="var(--card)" stroke-width="4" text-anchor="middle" font-size="12" fill="var(--mut)">${esc(l.tag[0])}</text>`;
        const arrow = (x1, y1, x2, y2, v, col) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w(v)}" stroke-linecap="round" marker-end="url(#ah)" opacity=".85"/><text x="${x1 + (x2 - x1) * 0.45 + (x1 - cx > 0 || x2 - cx > 0 ? 0 : 0)}" y="${y1 + (y2 - y1) * 0.45 + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="${col}" paint-order="stroke" stroke="var(--card)" stroke-width="4">${fmtK(v)}</text>`;
        if (l.to) e += arrow(cx + ux * r0 + px, cy + uy * r0 + py, x - ux * (r1 + 8) + px, y - uy * (r1 + 8) + py, l.to, p.color);
        if (l.from) e += arrow(x - ux * r1 - px, y - uy * r1 - py, cx + ux * (r0 + 8) - px, cy + uy * (r0 + 8) - py, l.from, perColor(q));
        const P = DB.P.get(q);
        n += `<g class="nd" data-goper="${q}" tabindex="0" role="button" aria-label="${esc(P.name)}"><circle cx="${x}" cy="${y}" r="${r1}" fill="${P.color}" stroke="var(--card)" stroke-width="3"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">${esc(initial(P.name))}</text><text x="${x}" y="${y + r1 + 16}" text-anchor="middle" font-size="12.5" fill="var(--ink)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${esc(nm(P.name))}</text></g>`;
      });
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.innerHTML = `<defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>${e}${n}<circle cx="${cx}" cy="${cy}" r="${r0}" fill="${p.color}" stroke="#FFD403" stroke-width="4"/><text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">${esc(initial(p.name))}</text>`;
    };
    const ro = new ResizeObserver(draw); ro.observe(svg);
    svg.addEventListener("keydown", (e) => { const g = e.target.closest("[data-goper]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go("acct", { per: g.dataset.goper }); } });
  }

  /* ---------- หน้าบัญชี ---------- */
  function accPage(el, id) {
    const a = DB.A.get(id); if (!a) { toast("ไม่พบบัญชี"); return listPage(el); }
    const S = new Set([id]), F = flows(S), o = ownerOf(a), PG = 50;
    const fin = F.filter((f) => f.amt > 0), fout = F.filter((f) => f.amt < 0), cash = fout.filter((f) => /ถอนเงินสด|ATM/.test(f.t.ch || ""));
    const sum = (L) => L.reduce((s, f) => s + Math.abs(f.amt), 0);
    const st = { k: "all", q: "", pg: 0 };
    el.innerHTML = `<button type="button" class="back" data-back>${ic("arrow", 18)} บัญชี / บุคคล</button><div class="grid">
      <section class="ph" style="--c:${o ? o.color : "#5B6B7F"}"><span class="av" style="--c:${(BANKS[a.bank] || [])[1] || "#5B6B7F"};border-radius:16px;font-size:1rem">${esc(a.bank)}</span><div><h1 class="num">${esc(a.no)}</h1><p>${esc(bankName(a.bank))} · ${esc(accName(a))}${a.type ? " · " + esc(a.type) : ""}</p>
        <div class="ch"><span class="chip">${esc(a.group || "ไม่ระบุกลุ่ม")}</span><span class="chip">${a.stm ? "มี statement" : "ยังไม่มี statement"}</span>${o ? `<button type="button" class="chip" data-goper="${o.id}" style="border:0;min-height:30px">${perDot(o.id)}เจ้าของ ${esc(o.name)}</button>` : ""}</div>${a.stm ? `<p style="margin:12px 0 0"><button type="button" class="btn" data-ana="${a.id}">วิเคราะห์เส้นเงินบัญชีนี้</button></p>` : ""}</div></section>
      ${a.stm ? "" : `<div class="warn">บัญชีนี้ยังไม่มี statement — ตัวเลขและรายการด้านล่างมาจาก statement ของบัญชีอื่นในคดีที่โอนให้หรือรับเงินจากบัญชีนี้ จึงยังไม่ครบ</div>`}
      <div class="kp"><div><small>เงินเข้า</small><b class="num in">${fmtK(sum(fin))}</b><em>${fmt0(fin.length)} รายการ</em></div><div><small>เงินออก</small><b class="num out">${fmtK(sum(fout))}</b><em>${fmt0(fout.length)} รายการ</em></div>
        <div><small>ถอนเงินสด</small><b class="num">${fmtK(sum(cash))}</b><em>${fmt0(cash.length)} ครั้ง</em></div><div><small>ช่วงรายการ</small><b style="font-size:1.05rem">${F.length ? esc(dTh(F[0].t.dt)) + " – " + esc(dTh(F[F.length - 1].t.dt)) : "—"}</b></div></div>
      <section class="card"><h2>เงินเข้า-ออกรายเดือน</h2>${moBars(F)}</section>
      <div class="grid g2"><section class="card"><h2>รับเงินจาก</h2>${cpList(topCp(F, S, 1), "var(--in)")}</section><section class="card"><h2>เงินออกไปที่</h2>${cpList(topCp(F, S, -1), "var(--out)")}</section></div>
      <section class="card"><h2>รายการเดินบัญชี</h2><div class="ac-f"><div class="chips" id="txk">${[["all", "ทั้งหมด"], ["in", "เงินเข้า"], ["out", "เงินออก"], ["cash", "ถอนเงินสด"]].map(([k, l]) => `<button type="button" data-k="${k}" aria-pressed="${k === "all"}">${l}</button>`).join("")}</div><input id="txQ" type="search" placeholder="ค้นชื่อคู่โอน รายละเอียด ยอดเงิน" aria-label="ค้นหารายการ"></div><div id="txT" class="mt"></div></section></div>`;
    const draw = () => {
      const q = st.q.trim().toLowerCase(), qn = parseFloat(q.replace(/,/g, ""));
      const L = F.filter((f) => (st.k === "all" || (st.k === "in" && f.amt > 0) || (st.k === "out" && f.amt < 0) || (st.k === "cash" && /ถอนเงินสด|ATM/.test(f.t.ch || "")))
        && (!q || (!isNaN(qn) && /^[\d,.]+$/.test(q) && Math.abs(Math.abs(f.amt) - qn) < .005) || ((f.t.cpName || "") + " " + (f.t.desc || "") + " " + (f.t.loc || "") + " " + (f.t.cpNo || "") + " " + (f.cp ? accName(DB.A.get(f.cp)) : "")).toLowerCase().includes(q))).reverse();
      const n = Math.max(1, Math.ceil(L.length / PG)); st.pg = Math.min(st.pg, n - 1);
      const rows = L.slice(st.pg * PG, st.pg * PG + PG).map((f) => { const t = f.t, cpa = f.cp ? DB.A.get(f.cp) : null;
        return `<tr class="click" data-txid="${esc(t.id)}"><td class="num">${dtTh(t.dt)}</td><td>${f.mir ? (f.amt > 0 ? "รับโอน" : "โอนออก") + ' <small class="muted">(จาก statement ฝั่งอื่น)</small>' : esc(t.ch)}</td><td>${cpa ? `${cpa.owner ? perDot(cpa.owner) : ""}<a href="#" data-acc="${cpa.id}">${esc(accName(cpa))}</a>` : esc(t.cpName || t.loc || "")}${t.desc ? `<br><small class="muted">${esc(t.desc)}</small>` : ""}</td><td class="r num ${f.amt < 0 ? "out" : "in"}">${f.amt < 0 ? "−" : "+"}${fmtB(Math.abs(f.amt))}</td><td class="r num">${!f.mir && t.bal != null ? fmtB(t.bal) : ""}</td></tr>`; }).join("");
      $("#txT", el).innerHTML = L.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th><th>ช่องทาง</th><th>คู่รายการ</th><th class="r">จำนวนเงิน</th><th class="r">คงเหลือ</th></tr></thead><tbody>${rows}</tbody></table></div>
        <div class="pager"><span>${fmt0(L.length)} รายการ · หน้า ${st.pg + 1}/${n}</span><button type="button" class="btn" data-pg="-1" ${st.pg ? "" : "disabled"}>ก่อนหน้า</button><button type="button" class="btn" data-pg="1" ${st.pg < n - 1 ? "" : "disabled"}>ถัดไป</button></div>` : `<div class="empty">ไม่มีรายการ</div>`;
    };
    draw();
    $("#txk", el).onclick = (e) => { const b = e.target.closest("[data-k]"); if (!b) return; st.k = b.dataset.k; st.pg = 0; $$("#txk button", el).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); draw(); };
    $("#txQ", el).oninput = (e) => { st.q = e.target.value; st.pg = 0; draw(); };
    $("#txT", el).onclick = (e) => { const b = e.target.closest("[data-pg]"); if (!b) return; st.pg += +b.dataset.pg; draw(); $("#txT", el).scrollIntoView({ block: "start" }); };
  }

  reg("acct", {
    render(el, opt) {
      
      el.onclick = (e) => {
        const pp = e.target.closest("[data-goper]"); if (pp) { e.preventDefault(); e.stopPropagation(); go("acct", { per: pp.dataset.goper }); return; }
        const aa = e.target.closest("[data-goacc]"); if (aa && !e.target.closest("a,[data-acc],[data-per]")) { e.preventDefault(); go("acct", { acc: aa.dataset.goacc }); return; }
        if (e.target.closest("[data-back]")) { e.preventDefault(); history.length > 1 && history.state && history.state.o ? history.back() : go("acct"); }
      };
      if (opt.per) return personPage(el, opt.per);
      if (opt.acc) return accPage(el, opt.acc);
      listPage(el);
    }
  });
})();
