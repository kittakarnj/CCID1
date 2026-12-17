/* หน้าแรก : ภาพรวมคดี — ตัวเลขสำคัญ เงินเข้า/ออกนอกเครือข่ายรายเดือน บัญชีหลัก ปลายทางเงิน ผู้ต้องหา เหตุการณ์ล่าสุด แผนสร้างระบบ */
"use strict";
(() => {
  const CSS = `
.hm-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:0;background:var(--navy);color:#fff;border-radius:var(--r);overflow:hidden}
.hm-hero .l{padding:24px clamp(18px,3vw,32px)}
.hm-hero h1{margin:0;font-size:clamp(1.6rem,3.6vw,2.6rem);line-height:1.08;color:#FFD403}
.hm-hero .no{margin:.5em 0 0;color:#B9C7D8;font-size:.92rem}
.hm-hero .sum{margin:.9em 0 0;color:#E6ECF5;max-width:62ch}
.hm-hero .per{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
.hm-hero .per span{padding:3px 10px;border-radius:20px;background:#0A3A6B;color:#DCE7F5;font-size:.85rem}
.hm-hero .r{background:#FFD403;color:#00264D;padding:22px clamp(18px,3vw,28px);display:grid;align-content:center;gap:4px}
.hm-hero .r small{font-weight:600}
.hm-hero .big{font-size:clamp(2.2rem,5.4vw,3.6rem);font-weight:800;line-height:1}
.hm-hero .big u{text-decoration:none;font-size:.4em;font-weight:700;margin-left:6px}
.hm-hero .r p{margin:.4em 0 0;font-size:.92rem}
.hm-flow{display:flex;height:12px;border-radius:6px;overflow:hidden;margin-top:12px;background:#E6B800}
.hm-flow i{display:block;height:100%}
.hm-leg{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:8px;font-size:.84rem}
.hm-leg span{display:inline-flex;align-items:center;gap:6px}
.hm-leg span::before{content:"";width:10px;height:10px;border-radius:3px;background:var(--c)}
@media (max-width:760px){.hm-hero{grid-template-columns:minmax(0,1fr)}}
.hm-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:12px}
.hm-kpi button{display:grid;gap:2px;text-align:left;padding:14px 16px;border-radius:var(--r);border:1px solid var(--line);background:var(--card);box-shadow:var(--shadow);color:var(--ink)}
.hm-kpi button:hover{border-color:var(--acc)}
.hm-kpi small{color:var(--mut);font-size:.84rem}
.hm-kpi b{font-size:1.6rem;line-height:1.15;color:var(--nv)}
.hm-kpi em{font-style:normal;color:var(--mut);font-size:.82rem}
.hm-mo{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(44px,1fr);gap:6px;align-items:end;height:220px;padding-top:8px}
.hm-mo .c{display:grid;grid-template-rows:1fr auto;height:100%;gap:6px}
.hm-mo .bars{display:flex;gap:3px;align-items:flex-end;justify-content:center;height:100%}
.hm-mo .bars i{display:block;width:min(18px,40%);border-radius:4px 4px 0 0;min-height:2px}
.hm-mo .c>span{text-align:center;font-size:.78rem;color:var(--mut);white-space:nowrap}
.hm-rows{display:grid;gap:10px}
.hm-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;border:0;background:none;padding:0;text-align:left;color:var(--ink)}
.hm-row .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hm-row .v{font-weight:700}
.hm-row .b{grid-column:1/-1;height:8px;border-radius:4px;background:var(--soft);overflow:hidden}
.hm-row .b i{display:block;height:100%;border-radius:4px;background:var(--c,var(--acc))}
.hm-ev{list-style:none;margin:0;padding:0}
.hm-ev li{display:grid;grid-template-columns:76px minmax(0,1fr);gap:12px;padding:10px 0;border-bottom:1px solid var(--line)}
.hm-ev li:last-child{border:0}
.hm-ev time{font-size:.85rem;color:var(--mut);font-variant-numeric:tabular-nums}
.hm-ev b{display:block;line-height:1.35}
.hm-ev small{color:var(--mut)}
.hm-sus{display:grid;gap:8px}
.hm-sus button{display:flex;gap:12px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);text-align:left;color:var(--ink);min-height:56px}
.hm-sus button:hover{border-color:var(--acc)}
.hm-sus .av{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--navy);color:#FFD403;font-weight:700}
.hm-sus .t{flex:1;display:grid;line-height:1.3}
.hm-sus small{color:var(--mut)}
.hm-plan{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px}
.hm-plan h3{margin:0 0 6px;font-size:.9rem;color:var(--mut)}
.hm-plan .ch{display:flex;flex-wrap:wrap;gap:6px}
.hm-plan .ch button{border:1px solid var(--line);background:var(--card);border-radius:20px;padding:4px 11px;font-size:.85rem;color:var(--mut);min-height:34px}
.hm-plan .ch button.ok{background:var(--navy);border-color:var(--navy);color:#fff}
.hm-prog{height:10px;border-radius:5px;background:var(--soft);overflow:hidden;margin:4px 0 14px}
.hm-prog i{display:block;height:100%;background:#FFD403}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  let styled = false;
  const sum = (L) => L.reduce((s, t) => s + Math.abs(t.amt), 0);

  reg("home", {
    render(el) {
      if (!DB.persons.length && !DB.accounts.length && !DB.tx.length && window.STARTER) return STARTER(el);
      const d = DB, stmAcc = d.accounts.filter((a) => a.stm);
      /* แยกเงินตามทิศทางเทียบกับ "เครือข่าย" = บัญชีที่มี statement ในคดี */
      const isNet = (id) => { const a = id && d.A.get(id); return !!(a && a.stm); };
      const extIn = d.tx.filter((t) => t.amt > 0 && !isNet(t._cp));
      const cash = d.tx.filter((t) => t.amt < 0 && /ถอนเงินสด|ATM/.test(t.ch || ""));
      const outX = d.tx.filter((t) => t.amt < 0 && !/ถอนเงินสด|ATM/.test(t.ch || "") && !isNet(t._cp));
      const inner = d.tx.filter((t) => t.amt < 0 && isNet(t._cp));
      const IN = sum(extIn), CASH = sum(cash), OUTX = sum(outX);
      const sus = d.persons.filter((p) => p.role === "ผู้ต้องหา");

      /* รายเดือน */
      const mo = new Map();
      const put = (t, k) => { const m = t.dt.slice(0, 7); if (!mo.has(m)) mo.set(m, { i: 0, o: 0 }); mo.get(m)[k] += Math.abs(t.amt); };
      extIn.forEach((t) => put(t, "i")); cash.forEach((t) => put(t, "o")); outX.forEach((t) => put(t, "o"));
      const months = [...mo.keys()].sort(), mx = Math.max(1, ...[...mo.values()].flatMap((v) => [v.i, v.o]));

      /* บัญชีรับเงินจากภายนอกสูงสุด */
      const byAcc = new Map(); extIn.forEach((t) => byAcc.set(t.acc, (byAcc.get(t.acc) || 0) + t.amt));
      const topIn = [...byAcc].sort((a, b) => b[1] - a[1]).slice(0, 6), mIn = topIn.length ? topIn[0][1] : 1;
      /* ปลายทางเงินออกนอกเครือข่าย */
      const dest = new Map();
      outX.forEach((t) => { const k = t._cp ? "a:" + t._cp : "n:" + (t.cpName || t.cpNo || "ไม่ระบุ"); dest.set(k, (dest.get(k) || 0) - t.amt); });
      if (CASH) dest.set("cash", CASH);
      const topOut = [...dest].sort((a, b) => b[1] - a[1]).slice(0, 6), mOut = topOut.length ? topOut[0][1] : 1;
      const destRow = ([k, v]) => {
        if (k === "cash") return `<button type="button" class="hm-row" data-tab="ana" style="--c:var(--amber)"><span class="n">ถอนเป็นเงินสด (${fmt0(cash.length)} ครั้ง)</span><span class="v num">${fmtK(v)}</span><span class="b"><i style="width:${(v / mOut) * 100}%"></i></span></button>`;
        const a = k[0] === "a" ? d.A.get(k.slice(2)) : null;
        return `<button type="button" class="hm-row" ${a ? `data-acc="${a.id}"` : 'data-tab="ana"'} style="--c:var(--out)"><span class="n">${a ? `${bankChip(a.bank)} ${esc(accName(a))}` : esc(k.slice(2))}</span><span class="v num">${fmtK(v)}</span><span class="b"><i style="width:${(v / mOut) * 100}%"></i></span></button>`;
      };

      const built = MENUS.filter((m) => PAGES[m[0]]).length;
      const tot = IN || 1, pc = (v) => Math.max(0, Math.min(100, (v / tot) * 100));
      const ev = [...d.events].sort((a, b) => (a.dt < b.dt ? 1 : -1)).slice(0, 6);

      el.innerHTML = `<div class="grid">
<section class="hm-hero">
  <div class="l">
    <h1>${esc(d.case || "ข้อมูลคดี")}</h1>
    <p class="no">${esc([d.caseNo, d.unit].filter(Boolean).join(" · "))}</p>
    ${d.summary ? `<p class="sum">${esc(d.summary)}</p>` : ""}
    <div class="per"><span>statement ${esc(dTh(d.lo))} – ${esc(dTh(d.hi))}</span><span>ข้อมูล ณ ${esc(dtTh(d.made))}</span>${d.sample ? "<span>ข้อมูลสมมติ</span>" : ""}</div>
  </div>
  <div class="r">
    <small>เงินเข้าจากภายนอก (ไม่นับโอนระหว่างบัญชีในคดี)</small>
    <div class="big num">${fmtK(IN)}<u>บาท</u></div>
    <p>${fmt0(extIn.length)} รายการ · ออกนอกเครือข่าย ${fmtK(CASH + OUTX)} บาท</p>
    <div class="hm-flow" role="img" aria-label="สัดส่วนเงินออก"><i style="width:${pc(CASH)}%;background:#B3261E"></i><i style="width:${pc(OUTX)}%;background:#00264D"></i></div>
    <div class="hm-leg"><span style="--c:#B3261E">ถอนเงินสด ${fmtK(CASH)}</span><span style="--c:#00264D">โอนออกนอกเครือข่าย ${fmtK(OUTX)}</span></div>
  </div>
</section>

<div class="hm-kpi">
  <button type="button" data-tab="acct"><small>บัญชีในคดี</small><b class="num">${fmt0(d.accounts.length)}</b><em>มี statement ${fmt0(stmAcc.length)} บัญชี</em></button>
  <button type="button" data-tab="ana"><small>รายการเดินบัญชี</small><b class="num">${fmt0(d.tx.length)}</b><em>โอนกันเองในคดี ${fmt0(inner.length)} รายการ</em></button>
  <button type="button" data-tab="ana"><small>ถอนเงินสด</small><b class="num">${fmt0(cash.length)}</b><em>${fmtB(CASH)} บาท</em></button>
  <button type="button" data-tab="acct"><small>บุคคล / นิติบุคคล</small><b class="num">${fmt0(d.persons.length)}</b><em>ผู้ต้องหา ${fmt0(sus.length)} ราย</em></button>
  <button type="button" data-tab="charges"><small>ข้อหา</small><b class="num">${fmt0(d.charges.length)}</b><em>${fmt0(new Set(d.charges.map((c) => c.person)).size)} คน</em></button>
</div>

<section class="card">
  <h2>เงินเข้าจากภายนอก เทียบเงินออกนอกเครือข่าย รายเดือน<small>บาท</small></h2>
  <div class="hm-leg" style="margin:0 0 6px"><span style="--c:var(--in)">เงินเข้าจากภายนอก</span><span style="--c:var(--out)">ออกนอกเครือข่าย (เงินสด + โอนไปบัญชีที่ยังไม่มี statement)</span></div>
  <div class="scroll"><div class="hm-mo" style="min-width:${months.length * 52}px">${months.map((m) => { const v = mo.get(m); return `<div class="c" title="${mTh(m)} · เข้า ${fmtB(v.i)} · ออก ${fmtB(v.o)}"><div class="bars"><i style="height:${(v.i / mx) * 100}%;background:var(--in)"></i><i style="height:${(v.o / mx) * 100}%;background:var(--out)"></i></div><span>${mTh(m)}</span></div>`; }).join("") || `<div class="empty">ยังไม่มีรายการเดินบัญชี</div>`}</div></div>
</section>

<div class="grid g2">
  <section class="card"><h2>บัญชีที่รับเงินจากภายนอกมากที่สุด</h2><div class="hm-rows">${topIn.map(([id, v]) => { const a = d.A.get(id); return `<button type="button" class="hm-row" data-acc="${id}" style="--c:var(--in)"><span class="n">${bankChip(a.bank)} ${esc(accName(a))} <small class="muted">${esc(a.no)}</small></span><span class="v num">${fmtK(v)}</span><span class="b"><i style="width:${(v / mIn) * 100}%"></i></span></button>`; }).join("") || `<div class="empty">ไม่มีข้อมูล</div>`}</div></section>
  <section class="card"><h2>ปลายทางของเงินที่ออกนอกเครือข่าย</h2><div class="hm-rows">${topOut.map(destRow).join("") || `<div class="empty">ไม่มีข้อมูล</div>`}</div></section>
</div>

<div class="grid g2">
  <section class="card"><h2>ผู้ต้องหา<small>${fmt0(sus.length)} ราย</small></h2><div class="hm-sus">${sus.map((p) => { const n = d.charges.filter((c) => c.person === p.id).length, ac = d.accounts.filter((a) => a.owner === p.id).length; return `<button type="button" data-per="${p.id}">${faceHTML(p, "av", `background:${p.color};color:#fff`)}<span class="t"><b>${esc(p.name)}</b><small>${esc(p.note || "")}</small></span><span class="chip">${n} ข้อหา · ${ac} บัญชี</span></button>`; }).join("") || `<div class="empty">ยังไม่ระบุผู้ต้องหา</div>`}</div></section>
  <section class="card"><h2>เหตุการณ์ล่าสุด</h2><ul class="hm-ev">${ev.map((e) => `<li><time>${esc(dTh(e.dt))}</time><div><b>${esc(e.title)}</b>${e.detail ? `<small>${esc(e.detail)}</small>` : ""}</div></li>`).join("") || `<li class="empty">ยังไม่มีเหตุการณ์</li>`}</ul></section>
</div>

<section class="card">
  <h2>แผนสร้างระบบ<small>สร้างแล้ว ${built} จาก ${MENUS.length} เมนู</small></h2>
  <div class="hm-prog"><i style="width:${(built / MENUS.length) * 100}%"></i></div>
  <div class="hm-plan">${GROUPS.map(([g, ids]) => `<div><h3>${esc(g || "ทั่วไป")}</h3><div class="ch">${ids.map((id) => { const m = menuOf(id); return `<button type="button" data-tab="${id}" class="${PAGES[id] ? "ok" : ""}">${esc(m[1])}</button>`; }).join("")}</div></div>`).join("")}</div>
</section>
</div>`;
    }
  });
})();
