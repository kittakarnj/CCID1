/* วิเคราะห์เส้นเงิน (รอบ 2) — มุมมองเพิ่มในหน้า ana : ผังโหนด · ไล่ก้อนเงิน · ATM / สาขา · ค้นหา A ⇄ B
   ใช้ตัวกรองกลางและของกลางจาก ana.js (window.ANA) */
"use strict";
(() => {
  const CSS = `
.nv-wrap{position:relative;margin-top:12px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:light-dark(#FAFBFD,#0E1626);touch-action:none}
.nv{display:block;width:100%;height:560px;cursor:grab}
@media (max-width:600px){.nv{height:620px}}
.nv.drag{cursor:grabbing}
.nv text{font-family:inherit;pointer-events:none}
.nv .nd{cursor:pointer}
.nv .nd:hover circle{stroke:#FFD403;stroke-width:4}
.nv .ed{fill:none}
.nv .ed:hover{stroke-opacity:1}
.zb{position:absolute;right:10px;top:10px;display:grid;gap:6px}
.zb button{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:var(--ink);font-size:1.3rem;font-weight:700;box-shadow:var(--shadow)}
.zb button.fit{font-size:.75rem}
.x-h{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;margin:14px 0 6px}
.x-h h3{margin:0;font-size:1.05rem;color:var(--nv)}
.x-r{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.x-r select,.x-r label select{min-height:44px;padding:6px 10px;border-radius:10px;border:1px solid var(--line);background:var(--card);font-size:16px;color:var(--ink)}
.x-r label{display:inline-flex;align-items:center;gap:6px;font-size:.9rem;color:var(--mut)}
.lt-hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:16px;align-items:center;margin-top:12px;padding:16px;border-radius:12px;background:var(--navy);color:#fff}
.lt-hero small{color:#B9C7D8}
.lt-hero .big{font-size:clamp(1.6rem,4vw,2.4rem);font-weight:800;color:#FFD403;line-height:1.1}
.lt-hero p{margin:.3em 0 0;color:#DCE7F5;font-size:.92rem}
@media (max-width:700px){.lt-hero{grid-template-columns:minmax(0,1fr)}}
.stk{display:flex;height:20px;border-radius:6px;overflow:hidden;background:#0A3A6B}
.stk i{display:block;height:100%}
.stl{display:grid;gap:4px;margin-top:8px;font-size:.86rem}
.stl span{display:block}
.stl span::before{content:"";display:inline-block;width:10px;height:10px;border-radius:3px;background:var(--c);margin-right:6px}
.lt-svg{display:block}
.lt-svg text{font-family:inherit}
.tree{list-style:none;margin:0;padding:0;font-size:.92rem}
.tree li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 12px;padding:8px 0 8px calc(var(--d) * 22px);border-bottom:1px solid var(--line)}
.tree li .w{color:var(--mut);font-size:.84rem;grid-column:1/-1}
.tree li b.num{white-space:nowrap}
.hm{display:grid;grid-template-columns:40px repeat(24,minmax(14px,1fr));gap:2px;font-size:.72rem;color:var(--mut);min-width:520px}
.hm i{display:block;height:22px;border-radius:3px;background:var(--soft)}
.hm span{text-align:center}
.ab-pk{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:end;margin-top:12px}
.ab-pk label{display:grid;gap:4px;font-weight:700;color:var(--nv)}
.ab-pk select{min-height:46px;padding:6px 10px;border-radius:10px;border:2px solid var(--line);background:var(--card);font-size:16px;color:var(--ink)}
.ab-pk .sw{width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:1.2rem}
@media (max-width:600px){.ab-pk{grid-template-columns:minmax(0,1fr)}.ab-pk .sw{justify-self:center}}
.path{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:10px 0;border-bottom:1px solid var(--line)}
.path .hop{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:20px;background:var(--soft);font-size:.9rem}
.path .ar{display:inline-grid;justify-items:center;font-size:.75rem;color:var(--out);font-weight:700;line-height:1.1}
.path .ar::after{content:"→";font-size:1.1rem}
.path .tot{margin-left:auto;color:var(--mut);font-size:.85rem}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  let styled = false;
  const css = () => {  };
  const A_ = () => window.ANA;
  const short = (s, n = 22) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const min = (dt) => { const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)/.exec(dt); return m ? Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5]) / 60000 : 0; };

  /* =========================================================
     1) ผังโหนด : จัดวางแบบแรงดึง-ผลัก ซูม/เลื่อน/ลากโหนดได้
     ========================================================= */
  function netView(box, T) {
    if (!T.length) { box.innerHTML = `<div class="empty">ไม่มีรายการตามตัวกรอง</div>`; return; }
    const G = A_().build(T), N = G.N, E = G.E;
    const vmax = Math.max(1, ...N.map((n) => Math.max(n.vi, n.vo))), emax = Math.max(1, ...E.map((e) => e.v));
    N.forEach((n) => (n.r = 9 + 22 * Math.sqrt(Math.max(n.vi, n.vo) / vmax)));
    /* จัดวาง : เริ่มเป็นวงกลม (ผลเหมือนเดิมทุกครั้ง) แล้วจำลองแรง 400 รอบ */
    const W = Math.max(340, box.clientWidth || 900), H = box.clientWidth < 600 ? 620 : 560, K = Math.sqrt((W * H) / Math.max(1, N.length)) * 0.55;
    N.forEach((n, i) => { const a = (i / N.length) * Math.PI * 2; n.px = W / 2 + Math.cos(a) * W * 0.3; n.py = H / 2 + Math.sin(a) * H * 0.3; });
    for (let it = 0, t = W / 8; it < 400; it++, t *= 0.988) {
      N.forEach((n) => { n.dx = 0; n.dy = 0; });
      for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
        const a = N[i], b = N[j]; let dx = a.px - b.px, dy = a.py - b.py, d = Math.hypot(dx, dy) || 0.01; const f = (K * K) / d + (a.r + b.r) * 2 / d * K * 0.05;
        dx /= d; dy /= d; a.dx += dx * f; a.dy += dy * f; b.dx -= dx * f; b.dy -= dy * f;
      }
      E.forEach((e) => { const a = e.s, b = e.d; let dx = a.px - b.px, dy = a.py - b.py, d = Math.hypot(dx, dy) || 0.01; const f = (d * d) / K * (0.6 + 0.6 * Math.sqrt(e.v / emax)); dx /= d; dy /= d; a.dx -= dx * f; a.dy -= dy * f; b.dx += dx * f; b.dy += dy * f; });
      N.forEach((n) => { n.dx += (W / 2 - n.px) * 0.03; n.dy += (H / 2 - n.py) * 0.05; const d = Math.hypot(n.dx, n.dy) || 1; n.px += (n.dx / d) * Math.min(d, t); n.py += (n.dy / d) * Math.min(d, t); });
    }
    box.innerHTML = `<div class="nv-wrap"><svg class="nv" id="nv" role="img" aria-label="ผังโหนดเส้นเงิน"><defs><marker id="nvA" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs><g id="vp"></g></svg>
      <div class="zb"><button type="button" data-z="1.25" aria-label="ขยาย">+</button><button type="button" data-z="0.8" aria-label="ย่อ">−</button><button type="button" class="fit" data-z="fit">พอดี</button></div></div>
      <div class="fl-tb"><span>ลากพื้นหลังเพื่อเลื่อน · หมุนลูกกลิ้งหรือ +/− เพื่อซูม · ลากวงกลมเพื่อจัดตำแหน่ง · กดวงกลมดูบัญชี · กดเส้นดูรายการ</span></div>`;
    const svg = $("#nv", box), vp = $("#vp", svg);
    let tf = { x: 0, y: 0, k: 1 };
    const apply = () => vp.setAttribute("transform", `translate(${tf.x},${tf.y}) scale(${tf.k})`);
    const pair = new Set(E.map((e) => e.s.k + ">" + e.d.k));
    const draw = () => {
      const ed = E.map((e, i) => {
        const a = e.s, b = e.d, dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        const bend = pair.has(b.k + ">" + a.k) ? 0.18 : 0.06, mx = (a.px + b.px) / 2 - uy * d * bend, my = (a.py + b.py) / 2 + ux * d * bend;
        const sx = a.px + ux * a.r, sy = a.py + uy * a.r, tx = b.px - ux * (b.r + 4), ty = b.py - uy * (b.r + 4), w = 1.2 + 7 * Math.sqrt(e.v / emax), c = A_().color(a);
        return `<path class="ed" data-e="${i}" d="M${sx},${sy}Q${mx},${my} ${tx},${ty}" stroke="${c}" stroke-width="${w}" stroke-opacity=".55" marker-end="url(#nvA)"><title>${esc(a.lab)} → ${esc(b.lab)} : ${fmtB(e.v)} บาท (${e.ids.length} รายการ)</title></path>${e.v / emax > 0.12 ? `<text x="${mx}" y="${my}" text-anchor="middle" font-size="12" font-weight="700" fill="${c}" paint-order="stroke" stroke="var(--card)" stroke-width="4">${fmtK(e.v)}</text>` : ""}`;
      }).join("");
      const nd = N.map((n, i) => { const c = A_().color(n), a = n.kind.startsWith("acc") ? DB.A.get(n.ref) : null;
        return `<g class="nd" data-n="${i}" tabindex="0" role="button" aria-label="${esc(n.lab)}"><circle cx="${n.px}" cy="${n.py}" r="${n.r}" fill="${c}" stroke="var(--card)" stroke-width="3"${a && !a.stm ? ' stroke-dasharray="4 3"' : ""}/><text x="${n.px}" y="${n.py + n.r + 15}" text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--ink)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${esc(short(n.lab))}</text>${a ? `<text x="${n.px}" y="${n.py + n.r + 29}" text-anchor="middle" font-size="11" fill="var(--mut)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${esc(a.bank)} ${esc(a.no)}</text>` : `<text x="${n.px}" y="${n.py + n.r + 29}" text-anchor="middle" font-size="11" fill="var(--mut)" paint-order="stroke" stroke="var(--card)" stroke-width="4">${fmtK(Math.max(n.vi, n.vo))}</text>`}<title>${esc(n.lab)} · เข้า ${fmtB(n.vi)} · ออก ${fmtB(n.vo)}</title></g>`; }).join("");
      vp.innerHTML = ed + nd;
    };
    const fit = () => {
      const r = svg.getBoundingClientRect(), xs = N.map((n) => n.px), ys = N.map((n) => n.py);
      const x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 60, y0 = Math.min(...ys) - 40, y1 = Math.max(...ys) + 60;
      const k = Math.max(r.width < 600 ? 0.35 : 0.75, Math.min(r.width / (x1 - x0), r.height / (y1 - y0), 1.6)); tf = { k, x: (r.width - (x1 - x0) * k) / 2 - x0 * k, y: (r.height - (y1 - y0) * k) / 2 - y0 * k }; apply();
    };
    draw(); requestAnimationFrame(fit);
    const zoomAt = (f, cx, cy) => { const k = Math.max(0.2, Math.min(6, tf.k * f)); tf.x = cx - (cx - tf.x) * (k / tf.k); tf.y = cy - (cy - tf.y) * (k / tf.k); tf.k = k; apply(); };
    $(".zb", box).onclick = (e) => { const b = e.target.closest("[data-z]"); if (!b) return; if (b.dataset.z === "fit") return fit(); const r = svg.getBoundingClientRect(); zoomAt(+b.dataset.z, r.width / 2, r.height / 2); };
    svg.addEventListener("wheel", (e) => { e.preventDefault(); const r = svg.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.15 : 0.87, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    /* ลาก : พื้นหลัง = เลื่อนผัง ; วงกลม = ย้ายโหนด (ขยับน้อยกว่า 4px นับเป็นการกด) */
    let dr = null;
    svg.addEventListener("pointerdown", (e) => { const g = e.target.closest("[data-n]"); dr = { n: g ? N[+g.dataset.n] : null, x: e.clientX, y: e.clientY, tx: tf.x, ty: tf.y, moved: false, e: e.target.closest("[data-e]") }; svg.setPointerCapture(e.pointerId); svg.classList.add("drag"); });
    svg.addEventListener("pointermove", (e) => { if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; if (Math.abs(dx) + Math.abs(dy) > 4) dr.moved = true; if (!dr.moved) return;
      if (dr.n) { dr.n.px += (e.movementX || 0) / tf.k; dr.n.py += (e.movementY || 0) / tf.k; draw(); } else { tf.x = dr.tx + dx; tf.y = dr.ty + dy; apply(); } });
    svg.addEventListener("pointerup", () => { if (!dr) return; const d = dr; dr = null; svg.classList.remove("drag"); if (d.moved) return;
      if (d.n) return A_().nodeInfo(d.n, G);
      if (d.e) { const ed = E[+d.e.dataset.e]; openModal(`${ed.s.lab} → ${ed.d.lab}`, `<p class="muted" style="margin:0 0 10px">${fmt0(ed.ids.length)} รายการ · รวม <b class="num">${fmtB(ed.v)}</b> บาท</p>${txTable(ed.ids.map((id) => DB.T.get(id)).reverse().slice(0, 300), true)}`); } });
    svg.addEventListener("keydown", (e) => { const g = e.target.closest("[data-n]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); A_().nodeInfo(N[+g.dataset.n], G); } });
  }

  /* =========================================================
     2) ไล่ก้อนเงิน : ตามเงินก้อนหนึ่งจากบัญชีที่รับ ไปยังรายการเงินออกถัด ๆ ไป ทีละชั้น
        วิธี "ก้อนนี้ออกก่อน" = รายการเงินออกหลังรับเงิน ใช้เงินก้อนนี้ก่อน
        วิธี "เงินเดิมออกก่อน" = ใช้ยอดคงเหลือเดิมก่อนรับเงินให้หมดก่อน แล้วจึงเป็นเงินก้อนนี้ (FIFO)
     ========================================================= */
  let BYACC = null;
  const byAcc = () => { if (BYACC && BYACC.db === DB) return BYACC.m; const m = new Map(); DB.tx.forEach((t, i) => { if (!m.has(t.acc)) m.set(t.acc, []); m.get(t.acc).push(i); }); BYACC = { db: DB, m }; return m; };
  function trace(t0, mode, days, maxD) {
    const out = [], ends = new Map(), M = byAcc();
    const end = (k, lab, v) => { if (!ends.has(k)) ends.set(k, { lab, v: 0 }); ends.get(k).v += v; };
    const go1 = (accId, inTx, amount, depth, path) => {
      const list = M.get(accId) || [], i0 = DB.tx.indexOf(inTx), lim = min(inTx.dt) + days * 1440;
      let rem = amount, buf = mode === "fifo" && inTx.bal != null ? Math.max(0, inTx.bal - inTx.amt) : 0;
      for (const i of list) {
        if (i <= i0) continue; const o = DB.tx[i]; if (min(o.dt) > lim) break; if (o.amt >= 0) continue;
        let v = -o.amt; if (buf > 0) { const b = Math.min(buf, v); buf -= b; v -= b; } if (v <= 0) continue;
        const take = Math.min(rem, v); rem -= take;
        const step = { depth, from: accId, tx: o, v: take, kids: false };
        const cp = o._cp ? DB.A.get(o._cp) : null;
        if (A_().isCash(o)) { step.to = "cash"; step.lab = "ถอนเงินสด" + (o.loc ? " · " + o.loc : ""); end("cash", "ถอนเงินสด", take); }
        else if (cp && cp.stm && !path.has(cp.id) && depth < maxD) {
          step.to = "a:" + cp.id; step.lab = accName(cp) + " · " + cp.bank;
          const L2 = M.get(cp.id) || [], tm = min(o.dt);
          const r = L2.map((j) => DB.tx[j]).filter((x) => x.amt > 0 && Math.abs(x.amt + o.amt) < 0.01 && x._cp === accId && Math.abs(min(x.dt) - tm) <= 1440).sort((a, b) => Math.abs(min(a.dt) - tm) - Math.abs(min(b.dt) - tm))[0];
          if (r) { step.kids = true; out.push(step); go1(cp.id, r, take, depth + 1, new Set([...path, cp.id])); if (rem < 0.5) break; continue; }
          step.lab += " (ไม่พบรายการรับฝั่งปลายทาง)"; end("a:" + cp.id, accName(cp) + " · " + cp.bank, take);
        } else if (cp) { step.to = "a:" + cp.id; step.lab = accName(cp) + " · " + cp.bank + (cp.stm ? (path.has(cp.id) ? " (วนกลับ)" : " (เกินจำนวนชั้น)") : " (ยังไม่มี statement)"); end("a:" + cp.id, accName(cp) + " · " + cp.bank + (cp.stm ? "" : " · ไม่มี statement"), take); }
        else { const m = o.cpName && matchPerson(o.cpName); step.to = "x"; step.lab = (o.cpName || o.cpNo || o.ch) + (m ? " (น่าจะเป็น " + DB.P.get(m.id).name + ")" : ""); end("x:" + (o.cpName || o.cpNo), short(o.cpName || o.cpNo || "ปลายทางภายนอก", 28), take); }
        out.push(step);
        if (rem < 0.5) break;
      }
      if (rem >= 0.5) { out.push({ depth, from: accId, to: "stay", v: rem, lab: "ยังค้างในบัญชี / ไล่ต่อไม่ถึง (" + days + " วัน)" }); end("stay:" + accId, "ค้างใน " + short(accName(DB.A.get(accId)), 20) + " · " + DB.A.get(accId).bank, rem); }
    };
    go1(t0.acc, t0, t0.amt, 0, new Set([t0.acc]));
    return { steps: out, ends: [...ends.values()].sort((a, b) => b.v - a.v) };
  }
  const ENDC = (lab) => /^ถอนเงินสด/.test(lab) ? "#C77700" : /^ค้างใน/.test(lab) ? "#7A8BA3" : /ไม่มี statement/.test(lab) ? "#6A1B9A" : "#8E2A23";
  function lotView(box, T) {
    const F = A_().F, t0 = F.lot && DB.T.get(F.lot);
    const ext = T.filter((t) => t.amt > 0 && DB.A.get(t.acc).stm && !(t._cp && A_().selSet().has(t._cp))).sort((a, b) => b.amt - a.amt).slice(0, 30);
    const pickList = `<div class="x-h"><h3>เลือกก้อนเงินที่จะไล่</h3><span class="muted" style="font-size:.86rem">เงินเข้าจากนอกกลุ่ม 30 ก้อนใหญ่ตามตัวกรอง · หรือกดรายการใดก็ได้แล้วเลือก “ไล่ก้อนเงินนี้”</span></div>
      ${ext.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th><th>เข้าบัญชี</th><th>จาก</th><th class="r">จำนวนเงิน</th><th></th></tr></thead><tbody>${ext.map((t) => { const a = DB.A.get(t.acc); return `<tr><td class="num">${dtTh(t.dt)}</td><td>${a.owner ? perDot(a.owner) : ""}${esc(accName(a))}</td><td>${esc(t.cpName || (t._cp ? accName(DB.A.get(t._cp)) : "") || "-")}</td><td class="r num in">${fmtB(t.amt)}</td><td><button type="button" class="btn" data-pick="${esc(t.id)}">ไล่ก้อนนี้</button></td></tr>`; }).join("")}</tbody></table></div>` : `<div class="empty">ไม่มีเงินเข้าตามตัวกรอง</div>`}`;
    if (!t0) { box.innerHTML = pickList; box.onclick = pick; return; }
    const mode = F.lotMode || "lifo", days = F.lotDays || 30, maxD = 6;
    const R = trace(t0, mode, days, maxD), a0 = DB.A.get(t0.acc), tot = R.ends.reduce((s, e) => s + e.v, 0);
    box.innerHTML = `<div class="x-h"><div class="x-r"><button type="button" class="btn" data-repick>เลือกก้อนอื่น</button>
        <label>วิธีไล่ <select id="ltMode"><option value="lifo" ${mode === "lifo" ? "selected" : ""}>ก้อนนี้ออกก่อน</option><option value="fifo" ${mode === "fifo" ? "selected" : ""}>เงินเดิมในบัญชีออกก่อน (FIFO)</option></select></label>
        <label>ไล่ต่อไม่เกิน <select id="ltDays">${[3, 7, 30, 90, 365].map((d) => `<option value="${d}" ${d === days ? "selected" : ""}>${d} วัน</option>`).join("")}</select></label></div></div>
      <div class="lt-hero"><div><small>ก้อนเงินเริ่มต้น · ${esc(dtTh(t0.dt))}</small><div class="big num">${fmtB(t0.amt)}</div><p>เข้า ${esc(accName(a0))} (${esc(a0.bank)} ${esc(a0.no)})<br>จาก ${esc(t0.cpName || (t0._cp ? accName(DB.A.get(t0._cp)) : "-"))}</p></div>
        <div><small>ปลายทางของเงินก้อนนี้</small><div class="stk" role="img" aria-label="สัดส่วนปลายทาง">${R.ends.map((e) => `<i style="width:${(e.v / tot) * 100}%;background:${ENDC(e.lab)}" title="${esc(e.lab)} ${fmtB(e.v)}"></i>`).join("")}</div>
        <div class="stl">${R.ends.slice(0, 8).map((e) => `<span style="--c:${ENDC(e.lab)}">${esc(e.lab)} <b class="num">${fmtB(e.v)}</b> (${Math.round((e.v / tot) * 100)}%)</span>`).join("")}${R.ends.length > 8 ? `<span style="--c:#999">อื่น ๆ ${R.ends.length - 8} ปลายทาง</span>` : ""}</div></div></div>
      <div class="x-h"><h3>Timeline เส้นทางของเงินก้อนนี้</h3><span class="muted" style="font-size:.86rem">แนวนอน = เวลา · แต่ละแถว = บัญชี/ปลายทาง · กดจุดเพื่อดูรายการ</span></div>
      <div class="scroll"><svg class="lt-svg" id="ltS" role="img" aria-label="Timeline ไล่ก้อนเงิน"></svg></div>
      <div class="x-h"><h3>ลำดับการเคลื่อนไหว</h3><span class="muted" style="font-size:.86rem">${fmt0(R.steps.length)} ขั้น · ย่อหน้าตามชั้นของบัญชี</span></div>
      <ol class="tree">${R.steps.map((s) => `<li style="--d:${s.depth}"><span>${s.tx ? `<a href="#" data-txid="${esc(s.tx.id)}">${esc(dtTh(s.tx.dt))}</a> · ` : ""}${esc(short(accName(DB.A.get(s.from)), 24))} · ${esc(DB.A.get(s.from).bank)} → <b>${esc(s.lab)}</b></span><b class="num ${s.to === "stay" ? "" : "out"}">${fmtB(s.v)}</b>${s.tx && Math.abs(s.tx.amt) - s.v > 0.5 ? `<span class="w">จากรายการ ${fmtB(Math.abs(s.tx.amt))} บาท ส่วนที่เหลือเป็นเงินอื่นในบัญชี</span>` : ""}</li>`).join("")}</ol>
      <p class="hint">การไล่ก้อนเงินเป็นการประมาณตามหลักที่เลือก ไม่ใช่การพิสูจน์ว่าเงินแต่ละบาทไปที่ใด — ใช้ประกอบการสอบสวนและต้องตรวจทานกับ statement ก่อนอ้างอิง</p>`;
    drawLot($("#ltS", box), t0, R);
    $("#ltMode", box).onchange = (e) => { A_().set({ lotMode: e.target.value }); lotView(box, T); };
    $("#ltDays", box).onchange = (e) => { A_().set({ lotDays: +e.target.value }); lotView(box, T); };
    box.onclick = (e) => { if (e.target.closest("[data-repick]")) { A_().set({ lot: "" }); return lotView(box, T); } pick(e); const d = e.target.closest("[data-dot]"); if (d) showTx(d.dataset.dot); };
    function pick(e) { const b = e.target.closest("[data-pick]"); if (b) { A_().set({ lot: b.dataset.pick }); lotView(box, T); } }
  }
  function drawLot(svg, t0, R) {
    const lanes = [], li = new Map(), lane = (k, lab) => { if (!li.has(k)) { li.set(k, lanes.length); lanes.push(lab); } return li.get(k); };
    const al = (id) => { const a = DB.A.get(id); return short(accName(a), 14) + " · " + a.bank; };
    lane("a:" + t0.acc, al(t0.acc));
    R.steps.forEach((s) => { lane("a:" + s.from, al(s.from)); });
    R.steps.forEach((s) => { if (s.to && s.to.startsWith("a:")) lane(s.to, al(s.to.slice(2))); });
    const endL = { cash: lane("cash", "ถอนเงินสด"), x: lane("x", "ปลายทางภายนอก"), stay: lane("stay", "ค้างในบัญชี / ไล่ไม่ถึง") };
    const t1 = min(t0.dt), t2 = Math.max(t1 + 60, ...R.steps.filter((s) => s.tx).map((s) => min(s.tx.dt)));
    const LW = 190, rowH = 46, W = Math.max(720, Math.min(2400, 260 + R.steps.length * 26)), H = lanes.length * rowH + 50;
    const X = (m) => LW + 20 + ((m - t1) / (t2 - t1)) * (W - LW - 110), Y = (i) => 30 + i * rowH + rowH / 2;
    const vmax = Math.max(1, ...R.steps.map((s) => s.v));
    let g = lanes.map((l, i) => `<line x1="${LW}" x2="${W - 10}" y1="${Y(i)}" y2="${Y(i)}" stroke="var(--line)" stroke-width="1"/><text x="${LW - 10}" y="${Y(i) + 4}" text-anchor="end" font-size="12.5" fill="var(--ink)" font-weight="${i < li.size - 3 ? 700 : 400}">${esc(short(l, 26))}</text>`).join("");
    /* แกนเวลา : 5 จุด */
    for (let k = 0; k <= 4; k++) { const m = t1 + ((t2 - t1) * k) / 4, d = new Date(m * 60000); const s = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`; g += `<text x="${X(m)}" y="16" text-anchor="middle" font-size="11" fill="var(--mut)">${esc(dtTh(s).replace(" น.", ""))}</text><line x1="${X(m)}" x2="${X(m)}" y1="22" y2="${H - 10}" stroke="var(--line)" stroke-dasharray="2 4"/>`; }
    g += `<circle cx="${X(t1)}" cy="${Y(0)}" r="9" fill="#1B7A4A" stroke="var(--card)" stroke-width="3" data-dot="${esc(t0.id)}" style="cursor:pointer"><title>เริ่ม ${fmtB(t0.amt)} บาท</title></circle>`;
    R.steps.forEach((s) => {
      const y0 = Y(li.get("a:" + s.from)), ky = s.to && s.to.startsWith("a:") ? s.to : s.to === "cash" ? "cash" : s.to === "stay" ? "stay" : "x", y1 = Y(li.get(ky)), x = s.tx ? X(min(s.tx.dt)) : W - 30, w = 1.5 + 6 * Math.sqrt(s.v / vmax);
      const c = s.to === "cash" ? "#C77700" : s.to === "stay" ? "#7A8BA3" : s.to === "x" ? "#8E2A23" : A_().color({ kind: "acc", ref: s.to.slice(2) });
      g += `<path d="M${x},${y0}C${x + 18},${y0} ${x + 18},${y1} ${x + 24},${y1}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity=".75"/><circle cx="${x + 24}" cy="${y1}" r="${3 + w / 2}" fill="${c}" ${s.tx ? `data-dot="${esc(s.tx.id)}" style="cursor:pointer"` : ""}><title>${esc(s.lab)} ${fmtB(s.v)} บาท</title></circle>`;
      if (s.v / vmax > 0.15) g += `<text x="${x + 30}" y="${y1 - 8}" font-size="11.5" font-weight="700" fill="${c}" paint-order="stroke" stroke="var(--card)" stroke-width="4">${fmtK(s.v)}</text>`;
    });
    void endL;
    svg.setAttribute("width", W); svg.setAttribute("height", H); svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.innerHTML = g;
  }

  /* =========================================================
     3) ATM / สาขา : ถอนเงินสดที่ไหน เมื่อไร โดยบัญชีใด
     ========================================================= */
  function atmView(box, T) {
    const C = T.filter((t) => t.amt < 0 && A_().isCash(t));
    if (!C.length) { box.innerHTML = `<div class="empty">ไม่มีการถอนเงินสดตามตัวกรอง</div>`; return; }
    const by = new Map(); C.forEach((t) => { const k = t.loc || "ไม่ระบุสถานที่"; if (!by.has(k)) by.set(k, { v: 0, n: 0, acc: new Map(), lo: t.dt, hi: t.dt }); const m = by.get(k); m.v -= t.amt; m.n++; m.acc.set(t.acc, (m.acc.get(t.acc) || 0) - t.amt); if (t.dt > m.hi) m.hi = t.dt; });
    const L = [...by].sort((a, b) => b[1].v - a[1].v), mx = L[0][1].v, tot = C.reduce((s, t) => s - t.amt, 0);
    /* ช่วงวัน × ชั่วโมง */
    const DW = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"], hm = Array.from({ length: 7 }, () => Array(24).fill(0));
    C.forEach((t) => { const [y, m, d] = t.dt.slice(0, 10).split("-").map(Number); hm[new Date(Date.UTC(y, m - 1, d)).getUTCDay()][+t.dt.slice(11, 13)] -= t.amt; });
    const hmx = Math.max(1, ...hm.flat()), peak = hm.flatMap((r, d) => r.map((v, h) => [v, d, h])).sort((a, b) => b[0] - a[0])[0];
    const accs = [...new Set(C.map((t) => t.acc))];
    box.innerHTML = `<div class="lt-hero"><div><small>ถอนเงินสดตามตัวกรอง</small><div class="big num">${fmtB(tot)}</div><p>${fmt0(C.length)} ครั้ง · ${fmt0(L.length)} จุด · ${fmt0(accs.length)} บัญชี · เฉลี่ยครั้งละ ${fmtB(tot / C.length)} บาท</p></div>
        <div><small>ช่วงที่ถอนมากที่สุด</small><div class="big" style="font-size:1.5rem">วัน${({ อา: "อาทิตย์", จ: "จันทร์", อ: "อังคาร", พ: "พุธ", พฤ: "พฤหัสบดี", ศ: "ศุกร์", ส: "เสาร์" })[DW[peak[1]]]} ${String(peak[2]).padStart(2, "0")}:00–${String(peak[2] + 1).padStart(2, "0")}:00 น.</div><p>รวม ${fmtB(peak[0])} บาท · จุดที่ถอนมากที่สุด ${esc(L[0][0])} (${fmtB(mx)} บาท)</p></div></div>
      <div class="x-h"><h3>จุดที่ถอนเงินสด</h3></div>
      <div class="scroll"><table class="tbl stack"><thead><tr><th>ตู้ ATM / สาขา</th><th class="r">ครั้ง</th><th class="r">ยอดรวม</th><th>บัญชีที่ใช้</th><th>ช่วงเวลา</th></tr></thead><tbody>${L.map(([k, m]) => `<tr class="click" data-loc="${esc(k)}"><td><b>${esc(k)}</b><div style="height:7px;border-radius:4px;background:var(--soft);margin-top:5px;overflow:hidden"><i style="display:block;height:100%;width:${(m.v / mx) * 100}%;background:#C77700"></i></div></td><td class="r num">${fmt0(m.n)}</td><td class="r num">${fmtB(m.v)}</td><td>${[...m.acc].sort((a, b) => b[1] - a[1]).map(([id, v]) => { const a = DB.A.get(id); return `<span style="white-space:nowrap">${a.owner ? perDot(a.owner) : ""}${esc(short(accName(a), 18))} <small class="muted">${fmtK(v)}</small></span>`; }).join("<br>")}</td><td class="num">${esc(dTh(m.lo))} – ${esc(dTh(m.hi))}</td></tr>`).join("")}</tbody></table></div>
      <div class="x-h"><h3>ถอนวันไหน เวลาไหน</h3><span class="muted" style="font-size:.86rem">สีเข้ม = ยอดถอนมาก</span></div>
      <div class="scroll"><div class="hm"><span></span>${Array.from({ length: 24 }, (_, h) => `<span>${h % 3 ? "" : h}</span>`).join("")}${hm.map((r, d) => `<span style="text-align:left">${DW[d]}</span>${r.map((v, h) => `<i title="${DW[d]} ${h}:00 · ${fmtB(v)} บาท" style="${v ? `background:#C77700;opacity:${0.15 + 0.85 * (v / hmx)}` : ""}"></i>`).join("")}`).join("")}</div></div>
      <p class="hint">กดแถวเพื่อดูรายการถอนของจุดนั้น · ชื่อจุดถอนมาจากช่องสถานที่ (loc) ใน statement</p>`;
    box.onclick = (e) => { const r = e.target.closest("[data-loc]"); if (!r || e.target.closest("a")) return; const k = r.dataset.loc, L2 = C.filter((t) => (t.loc || "ไม่ระบุสถานที่") === k); openModal(k, `<p class="muted" style="margin:0 0 10px">${fmt0(L2.length)} ครั้ง · รวม <b class="num">${fmtB(L2.reduce((s, t) => s - t.amt, 0))}</b> บาท</p>${txTable([...L2].reverse(), true)}`); };
  }

  /* =========================================================
     4) ค้นหา A ⇄ B : เส้นทางเงินระหว่างสองฝั่ง (ไม่เกิน 4 ทอด) และคู่โอนที่ทั้งสองฝั่งเกี่ยวข้อง
     ========================================================= */
  function abView(box) {
    const F = A_().F, pers = DB.persons.filter((p) => DB.accounts.some((a) => a.owner === p.id)), groups = [...new Set(DB.accounts.map((a) => a.group).filter(Boolean))];
    const opts = (v) => `<optgroup label="บุคคล (ทุกบัญชีในชื่อ)">${pers.map((p) => `<option value="p:${p.id}" ${v === "p:" + p.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup><optgroup label="กลุ่มบัญชี">${groups.map((g) => `<option value="g:${esc(g)}" ${v === "g:" + g ? "selected" : ""}>${esc(g)}</option>`).join("")}</optgroup><optgroup label="บัญชี">${DB.accounts.map((a) => `<option value="a:${a.id}" ${v === "a:" + a.id ? "selected" : ""}>${esc(a.bank)} ${esc(a.no)} · ${esc(short(accName(a), 24))}</option>`).join("")}</optgroup>`;
    const g0 = groups.find((g) => /บริจาค/.test(g)), sus = DB.persons.filter((p) => p.role === "ผู้ต้องหา");
    const va = F.abA || (g0 ? "g:" + g0 : "a:" + DB.accounts[0].id), vb = F.abB || (sus.length ? "p:" + sus[sus.length - 1].id : "a:" + DB.accounts[1].id);
    box.innerHTML = `<div class="ab-pk"><label>ฝั่ง A<select id="abA">${opts(va)}</select></label><button type="button" class="sw" id="abSw" aria-label="สลับฝั่ง">⇄</button><label>ฝั่ง B<select id="abB">${opts(vb)}</select></label></div><div id="abR"></div>`;
    const run = () => {
      const a = $("#abA", box).value, b = $("#abB", box).value; A_().set({ abA: a, abB: b });
      $("#abR", box).innerHTML = abResult(a, b);
    };
    $("#abA", box).onchange = run; $("#abB", box).onchange = run;
    $("#abSw", box).onclick = () => { const x = $("#abA", box).value; $("#abA", box).value = $("#abB", box).value; $("#abB", box).value = x; run(); };
    box.onclick = (e) => { const s = e.target.closest("[data-abflow]"); if (s) { const ids = s.dataset.abflow.split(","); A_().set({ accs: ids, v: "flow", pg: 0 }); A_().rerender(); } };
    run();
  }
  function setOf(v) {
    const [k, x] = [v.slice(0, 1), v.slice(2)];
    if (k === "p") return DB.accounts.filter((a) => a.owner === x).map((a) => a.id);
    if (k === "g") return DB.accounts.filter((a) => a.group === x).map((a) => a.id);
    return [x];
  }
  function abResult(va, vb) {
    const F = A_().F, SA = new Set(setOf(va).map((id) => "a:" + id)), SB = new Set(setOf(vb).map((id) => "a:" + id));
    if (!SA.size || !SB.size) return `<div class="empty">ฝั่งที่เลือกไม่มีบัญชี</div>`;
    /* กราฟผู้จ่าย → ผู้รับ จากทุก statement ในช่วงวันที่ที่กรอง ; คู่โอนนอกคดีระบุด้วยเลขบัญชี (หรือชื่อ) */
    const ext = (t) => (t.cpNo ? "x:" + String(t.cpNo).replace(/\D/g, "") : t.cpName ? "n:" + nameKey(t.cpName) : null), lab = new Map(), G = new Map();
    const addE = (s, d, v, id) => { if (!G.has(s)) G.set(s, new Map()); const m = G.get(s); if (!m.has(d)) m.set(d, { v: 0, ids: [] }); const e = m.get(d); e.v += v; e.ids.push(id); };
    for (const t of DB.tx) {
      const d = t.dt.slice(0, 10); if ((F.from && d < F.from) || (F.to && d > F.to) || A_().isCash(t)) continue;
      const me = "a:" + t.acc, o = t._cp ? "a:" + t._cp : ext(t); if (!o || o === me) continue;
      if (!t._cp) lab.set(o, (t.cpBank ? t.cpBank + " " : "") + (t.cpNo || "") + (t.cpName ? " " + t.cpName : ""));
      if (t.amt < 0) addE(me, o, -t.amt, t.id); else if (!(t._cp && DB.A.get(t._cp).stm)) addE(o, me, t.amt, t.id);
    }
    const name = (k) => k.startsWith("a:") ? (() => { const a = DB.A.get(k.slice(2)); return `${a.owner ? perDot(a.owner) : ""}${esc(short(accName(a), 20))} <small class="muted">${esc(a.bank)}</small>`; })() : esc(short(lab.get(k) || k.slice(2), 30));
    const paths = (S, D) => {
      const res = [], st = [[...S].map((s) => [s])].flat();
      const dfs = (p) => { if (res.length >= 60) return; const last = p[p.length - 1]; const m = G.get(last); if (!m) return;
        for (const [n, e] of m) { if (p.includes(n)) continue; const q = [...p, n]; if (D.has(n)) { res.push(q); continue; } if (q.length <= 4 && !S.has(n)) dfs(q); } };
      st.forEach(dfs);
      return res.map((p) => { const hops = p.slice(1).map((n, i) => G.get(p[i]).get(n)); return { p, hops, neck: Math.min(...hops.map((h) => h.v)) }; }).sort((a, b) => a.p.length - b.p.length || b.neck - a.neck).slice(0, 30);
    };
    const PA = paths(SA, SB), PB = paths(SB, SA);
    /* คู่โอนร่วม : ติดต่อกับทั้ง A และ B (ทิศทางใดก็ได้) */
    const touch = (S) => { const m = new Map(); const add = (k, v) => m.set(k, (m.get(k) || 0) + v); S.forEach((s) => { (G.get(s) || new Map()).forEach((e, n) => add(n, e.v)); }); G.forEach((mm, s) => { S.forEach((x) => { const e = mm.get(x); if (e) add(s, e.v); }); }); return m; };
    const TA = touch(SA), TB = touch(SB), common = [...TA.keys()].filter((k) => TB.has(k) && !SA.has(k) && !SB.has(k)).map((k) => [k, TA.get(k), TB.get(k)]).sort((a, b) => b[1] + b[2] - (a[1] + a[2]));
    const pathHtml = (r) => `<div class="path">${r.p.map((n, i) => `${i ? `<span class="ar">${fmtK(r.hops[i - 1].v)}</span>` : ""}<span class="hop">${name(n)}</span>`).join("")}<span class="tot">${r.p.length - 1} ทอด · คอขวด ${fmtB(r.neck)}</span></div>`;
    const inCase = [...new Set([...SA, ...SB, ...PA.flatMap((r) => r.p), ...PB.flatMap((r) => r.p)])].filter((k) => k.startsWith("a:") && DB.A.get(k.slice(2)).stm).map((k) => k.slice(2));
    return `<div class="lt-hero"><div><small>ผลการค้นหา</small><div class="big" style="font-size:1.5rem">${PA.length + PB.length ? `พบ ${fmt0(PA.length + PB.length)} เส้นทาง` : "ไม่พบเส้นทางเงินตรง"}</div><p>A → B ${fmt0(PA.length)} เส้นทาง · B → A ${fmt0(PB.length)} เส้นทาง · คู่โอนร่วม ${fmt0(common.length)} ราย</p></div>
      <div><p>ค้นจากทุก statement ในคดี ไม่เกิน 4 ทอด ตามช่วงวันที่ในตัวกรอง (ไม่นับเงินสด) · “คอขวด” = ยอดของทอดที่น้อยที่สุดในเส้นทาง</p>${inCase.length ? `<p style="margin-top:10px"><button type="button" class="btn" data-abflow="${inCase.join(",")}">ดูบัญชีที่เกี่ยวข้องในผังเส้นเงิน</button></p>` : ""}</div></div>
      <div class="x-h"><h3>เงินจาก A ไป B</h3></div>${PA.length ? PA.map(pathHtml).join("") : `<div class="empty">ไม่พบ</div>`}
      <div class="x-h"><h3>เงินจาก B ไป A</h3></div>${PB.length ? PB.map(pathHtml).join("") : `<div class="empty">ไม่พบ</div>`}
      <div class="x-h"><h3>คู่โอนร่วม</h3><span class="muted" style="font-size:.86rem">บัญชีที่ทั้งฝั่ง A และ B เคยโอนให้หรือรับเงินจาก</span></div>
      ${common.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>คู่โอน</th><th class="r">ยอดกับฝั่ง A</th><th class="r">ยอดกับฝั่ง B</th></tr></thead><tbody>${common.slice(0, 50).map(([k, a, b]) => `<tr ${k.startsWith("a:") ? `class="click" data-acc="${k.slice(2)}"` : ""}><td>${name(k)}</td><td class="r num">${fmtB(a)}</td><td class="r num">${fmtB(b)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ไม่พบคู่โอนร่วม</div>`}`;
  }

  window.ANA_TRACE = trace;
  window.ANA_V = Object.assign(window.ANA_V || {}, {
    net: { label: "ผังโหนด", render(box, T) { css(); netView(box, T); } },
    lot: { label: "ไล่ก้อนเงิน", render(box, T) { css(); lotView(box, T); } },
    atm: { label: "ATM / สาขา", render(box, T) { css(); atmView(box, T); } },
    ab: { label: "ค้นหา A ⇄ B", render(box) { css(); abView(box); } }
  });
})();
