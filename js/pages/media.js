/* เมนู ภาพ (img) · เอกสาร (docs) · แหล่งข้อมูล / ลิงก์ (db)
   ไฟล์ : DB.files [{ id, kind: img|doc, cat, title, date, mime, size, path, thumb, person, acc, asset }] เข้ารหัสด้วยกุญแจไฟล์ (core.loadFile)
   ลิงก์ : DB.links [{ id, cat, title, url, note }] + เพิ่มในเครื่อง (EDITS "links") — เปิดได้เฉพาะ http/https
   ตัวดูไฟล์กลาง : viewFile(id, รายการรอบข้าง) — ภาพซูมได้ · PDF ในกรอบ / แท็บใหม่ · ข้อความ · ดาวน์โหลดฉบับถอดรหัส */
"use strict";
(() => {
  const CSS = `
.md-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:14px;margin-top:12px}
.md-c{display:grid;grid-template-rows:auto 1fr;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:var(--card);text-align:left;color:var(--ink);padding:0;box-shadow:var(--shadow)}
.md-c:hover{border-color:var(--acc)}
.md-c .th{aspect-ratio:4/3;background:var(--soft);display:grid;place-items:center;overflow:hidden}
.md-c .th img{width:100%;height:100%;object-fit:cover}
.md-c .th.doc img{object-fit:contain;background:#fff}
.md-c .tx{padding:10px 12px;display:grid;gap:3px;align-content:start}
.md-c .tx b{line-height:1.35;font-size:.95rem}
.md-c .tx small{color:var(--mut);font-size:.8rem}
.vw{display:grid;gap:10px}
.vw .bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.vw .bar .sp{flex:1}
.vw .stage{height:min(70vh,760px);overflow:auto;background:#1c2330;border-radius:10px;display:grid;place-items:center}
.vw .stage img{display:block;max-width:none;transform-origin:0 0}
.vw .stage.fit img{max-width:100%;max-height:100%}
.vw .stage iframe{width:100%;height:100%;border:0;background:#fff}
.vw .stage pre{margin:0;width:100%;height:100%;overflow:auto;background:#fff;color:#16202E;padding:20px;white-space:pre-wrap;font:16px/1.7 "Sarabun",sans-serif}
.vw .meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:.88rem;color:var(--mut)}
.ft-ic{display:inline-grid;place-items:center;min-width:44px;height:26px;padding:0 6px;border-radius:6px;color:#fff;font-size:.72rem;font-weight:800}
.lk{display:grid;gap:8px}
.lk a.it{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px 14px;border:1px solid var(--line);border-left:6px solid var(--lc,var(--acc));border-radius:12px;background:var(--card);color:var(--ink);text-decoration:none}
.lk a.it:hover{border-color:var(--lc,var(--acc));box-shadow:0 0 0 3px color-mix(in srgb,var(--lc) 15%,transparent)}
.lk .ic3{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:color-mix(in srgb,var(--lc,var(--acc)) 14%,transparent);color:var(--lc,var(--acc))}
.lk-h{display:flex;align-items:center;gap:8px;margin:16px 0 8px;font-size:.95rem;font-weight:700;color:var(--lc)}
.lk-h::before{content:"";width:12px;height:12px;border-radius:4px;background:var(--lc)}
.lk-h span{font-weight:400;color:var(--mut);font-size:.85rem}
.lk small{color:var(--mut)}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const short = (s, n = 26) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const files = () => DB.files || [];
  const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
  const FT = (m) => /pdf/.test(m) ? ["PDF", "#C62828"] : /^image/.test(m) ? ["ภาพ", "#1565C0"] : /^text/.test(m) ? ["TXT", "#455A64"] : /word|document/.test(m) ? ["DOC", "#1E4598"] : /sheet|excel|csv/.test(m) ? ["XLS", "#138F2D"] : ["ไฟล์", "#6B7A8F"];
  const links = (f) => [f.person && DB.P.get(f.person) ? `${perDot(f.person)}<a href="#" data-per="${f.person}">${esc(DB.P.get(f.person).name)}</a>` : "", f.acc && DB.A.get(f.acc) ? `<a href="#" data-acc="${f.acc}">${esc(accName(DB.A.get(f.acc)))} ${esc(DB.A.get(f.acc).bank)}</a>` : "", f.asset && (DB.assets || []).find((a) => a.id === f.asset) ? `<a href="#" data-tab="asset">${esc((DB.assets || []).find((a) => a.id === f.asset).name)}</a>` : ""].filter(Boolean).join(" · ");
  const URLS = new Map();
  const urlOf = async (f) => { if (URLS.has(f.id)) return URLS.get(f.id); const u = URL.createObjectURL(await loadFile(f)); URLS.set(f.id, u); return u; };

  /* ---------- ตัวดูไฟล์ ---------- */
  async function viewFile(id, list) {
    const f = files().find((x) => x.id === id); if (!f) return toast("ไม่พบไฟล์");
    const L = list && list.length ? list : [id], i = L.indexOf(id);
    openModal(f.title || f.id, `<div class="vw"><div class="bar"><button type="button" class="btn" data-vn="${i - 1}" ${i > 0 ? "" : "disabled"}>‹ ก่อนหน้า</button><button type="button" class="btn" data-vn="${i + 1}" ${i < L.length - 1 ? "" : "disabled"}>ถัดไป ›</button><span class="sp"></span><span id="vwTools"></span></div>
      <div class="stage fit" id="vwStage"><span style="color:#B9C7D8">กำลังถอดรหัสไฟล์…</span></div>
      <div class="meta"><span>${esc(f.cat || "")}</span>${f.date ? `<span>${esc(dTh(f.date))}</span>` : ""}<span>${esc(FT(f.mime)[0])} · ${kb(f.size || 0)}</span>${links(f) ? `<span>${links(f)}</span>` : ""}${f.note ? `<span>${esc(f.note)}</span>` : ""}</div></div>`, "xl");
    const body = $("#mBody"), stage = $("#vwStage"), tools = $("#vwTools");
    body.onclick = (e) => { const b = e.target.closest("[data-vn]"); if (b && !b.disabled) viewFile(L[+b.dataset.vn], L); };
    try {
      const u = await urlOf(f), dl = `<a class="btn" href="${u}" download="${esc((f.title || f.id).replace(/[\\/:*?"<>|]/g, " "))}${/pdf/.test(f.mime) ? ".pdf" : /jpeg/.test(f.mime) ? ".jpg" : /png/.test(f.mime) ? ".png" : /text/.test(f.mime) ? ".txt" : ""}">ดาวน์โหลด</a>`;
      if (/^image\//.test(f.mime)) {
        stage.innerHTML = `<img src="${u}" alt="${esc(f.title || "")}">`; let z = 0; const img = $("img", stage);
        const set = () => { stage.classList.toggle("fit", z === 0); img.style.width = z ? img.naturalWidth * z + "px" : ""; $("#vwZ").textContent = z ? Math.round(z * 100) + "%" : "พอดีจอ"; };
        tools.innerHTML = `<span style="display:inline-flex;gap:6px;align-items:center"><button type="button" class="btn" id="vwM" aria-label="ย่อ">−</button><button type="button" class="btn" id="vwZ">พอดีจอ</button><button type="button" class="btn" id="vwP" aria-label="ขยาย">+</button>${dl}</span>`;
        $("#vwP").onclick = () => { z = Math.min(4, (z || Math.min(1, stage.clientWidth / img.naturalWidth)) * 1.4); set(); };
        $("#vwM").onclick = () => { z = z ? z / 1.4 : 0; if (z && z < 0.15) z = 0; set(); };
        $("#vwZ").onclick = () => { z = z ? 0 : 1; set(); };
      } else if (/pdf/.test(f.mime)) {
        stage.innerHTML = `<iframe src="${u}" title="${esc(f.title || "")}"></iframe>`;
        tools.innerHTML = `<span style="display:inline-flex;gap:6px"><a class="btn" href="${u}" target="_blank" rel="noopener">เปิดในแท็บใหม่</a>${dl}</span>`;
      } else if (/^text\//.test(f.mime)) { stage.innerHTML = `<pre></pre>`; $("pre", stage).textContent = await (await loadFile(f)).text(); tools.innerHTML = dl; }
      else { stage.innerHTML = `<span style="color:#DCE7F5">แสดงตัวอย่างไฟล์ชนิดนี้ไม่ได้ — ดาวน์โหลดเพื่อเปิดด้วยโปรแกรมในเครื่อง</span>`; tools.innerHTML = dl; }
    } catch (e) { stage.innerHTML = `<span style="color:#FFB4AB;padding:20px;text-align:center">เปิดไฟล์ไม่ได้ : ${esc(e.message)}<br><small>ตรวจว่าอัปโหลด ${esc(f.path)} ขึ้นเว็บแล้ว</small></span>`; }
  }
  window.viewFile = viewFile;

  /* ---------- ภาพ / เอกสาร ---------- */
  const S = { img: Object.assign({ cat: "", per: "", q: "" }, LS.get("cib_img", {})), doc: Object.assign({ cat: "", per: "", q: "" }, LS.get("cib_docs", {})) };
  function gallery(el, kind) {
    const st = S[kind], save = () => LS.set(kind === "img" ? "cib_img" : "cib_docs", st), all = files().filter((f) => f.kind === kind), q = st.q.trim().toLowerCase();
    const cats = [...new Set(all.map((f) => f.cat || "อื่น ๆ"))], pers = [...new Set(all.map((f) => f.person).filter((p) => p && DB.P.get(p)))];
    const V = all.filter((f) => (!st.cat || (f.cat || "อื่น ๆ") === st.cat) && (!st.per || f.person === st.per) && (!q || ((f.title || "") + " " + (f.note || "") + " " + (f.cat || "")).toLowerCase().includes(q)));
    const ids = V.map((f) => f.id), title = kind === "img" ? "ภาพ" : "เอกสาร";
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">${title}</h1><p class="muted" style="margin:.35em 0 0">${fmt0(all.length)} ไฟล์ · เข้ารหัสทุกไฟล์ ถอดรหัสในเครื่องเมื่อเปิดดู · เพิ่มไฟล์ได้ที่เมนู รับ-ส่งไฟล์</p></div>
      <section class="card"><div class="chips">${[["", "ทั้งหมด", all.length], ...cats.map((c) => [c, c, all.filter((f) => (f.cat || "อื่น ๆ") === c).length])].map(([k, l, n]) => `<button type="button" data-mc="${esc(k)}" aria-pressed="${st.cat === k}">${esc(l)}<b>${n}</b></button>`).join("")}</div>
        <div class="an-r mt">${pers.length ? `<select id="mdP" aria-label="บุคคล"><option value="">ทุกบุคคล</option>${pers.map((p) => `<option value="${p}" ${st.per === p ? "selected" : ""}>${esc(DB.P.get(p).name)}</option>`).join("")}</select>` : ""}<input type="search" id="mdQ" value="${esc(st.q)}" placeholder="ค้นชื่อ${title}" aria-label="ค้น${title}"></div>
        ${V.length ? (kind === "img" ? `<div class="md-g">${V.map((f) => `<button type="button" class="md-c" data-fv="${esc(f.id)}"><span class="th">${f.thumb ? `<img src="${f.thumb}" alt="" loading="lazy">` : ic("img", 40)}</span><span class="tx"><b>${esc(f.title || f.id)}</b><small>${esc(f.cat || "")}${f.date ? " · " + esc(dTh(f.date)) : ""}</small></span></button>`).join("")}</div>`
          : `<div class="scroll mt"><table class="tbl stack"><thead><tr><th>เอกสาร</th><th>หมวด</th><th>วันที่</th><th>เกี่ยวข้องกับ</th><th class="r">ขนาด</th></tr></thead><tbody>${V.map((f) => { const [t, c] = FT(f.mime); return `<tr class="click" data-fv="${esc(f.id)}"><td><span class="ft-ic" style="background:${c}">${t}</span> <b>${esc(f.title || f.id)}</b></td><td>${esc(f.cat || "")}</td><td class="num">${f.date ? esc(dTh(f.date)) : "—"}</td><td>${links(f) || "—"}</td><td class="r num">${kb(f.size || 0)}</td></tr>`; }).join("")}</tbody></table></div>`)
          : `<div class="empty">${all.length ? "ไม่พบตามตัวกรอง" : `ยังไม่มี${title}ในคดีนี้`}</div>`}</section></div>`;
    el.onclick = (e) => { const c = e.target.closest("[data-mc]"); if (c) { st.cat = c.dataset.mc; save(); return gallery(el, kind); } const v = e.target.closest("[data-fv]"); if (v && !e.target.closest("a")) viewFile(v.dataset.fv, ids); };
    if ($("#mdP", el)) $("#mdP", el).onchange = (e) => { st.per = e.target.value; save(); gallery(el, kind); };
    let tm = 0; $("#mdQ", el).oninput = (e) => { clearTimeout(tm); tm = setTimeout(() => { st.q = e.target.value; save(); gallery(el, kind); const i = $("#mdQ", el); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  }

  /* ---------- แหล่งข้อมูล / ลิงก์ ---------- */
  /* สีประจำหมวดลิงก์ : หมวดที่ใช้บ่อยมีสีตายตัว หมวดอื่นได้สีจากชื่อ (ชื่อเดิม = สีเดิมเสมอ) */
  const LK_FIX = { "ระบบงาน": "#1565C0", "แหล่งข้อมูล": "#2E7D32", "กฎหมาย / ระเบียบ": "#6A1B9A", "กฎหมาย": "#6A1B9A", "ธนาคาร": "#C77700", "หน่วยงาน": "#00838F", "อื่น ๆ": "#5B6B7F" };
  const LK_PAL = ["#AD1457", "#00838F", "#C77700", "#4E342E", "#283593", "#558B2F", "#D84315", "#00695C"];
  const lkColor = (c) => LK_FIX[c] || LK_PAL[[...String(c)].reduce((h, ch) => (h * 31 + ch.codePointAt(0)) >>> 0, 7) % LK_PAL.length];
  const safeUrl = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ""; } catch (e) { return ""; } };
  function dbPage(el) {
    const L = EDITS.merge("links", DB.links), cats = [...new Set(L.map((l) => l.cat || "อื่น ๆ"))], F = files();
    const stm = DB.accounts.filter((a) => a.stm).map((a) => { const T = DB.tx.filter((t) => t.acc === a.id); return { a, n: T.length, lo: T.length ? T[0].dt : "", hi: T.length ? T[T.length - 1].dt : "" }; });
    const counts = [["รายการเดินบัญชี", DB.tx.length, "ana"], ["บัญชี", DB.accounts.length, "acct"], ["บุคคล", DB.persons.length, "acct"], ["ภาพ", F.filter((f) => f.kind === "img").length, "img"], ["เอกสาร", F.filter((f) => f.kind === "doc").length, "docs"], ["คำให้การ", (DB.wit || []).length, "wit"], ["เหตุการณ์", DB.events.length, "case"], ["บัตรเครดิต (รายการ)", ((DB.cc || {}).tx || []).length, "cc"]];
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1 style="margin:0;font-size:clamp(1.5rem,3.4vw,2.2rem);color:var(--nv)">แหล่งข้อมูล / ลิงก์</h1><p class="muted" style="margin:.35em 0 0">ลิงก์ที่ทีมใช้ร่วมกัน และทะเบียนแหล่งข้อมูลทั้งหมดในระบบ · ข้อมูล ณ ${esc(dtTh(DB.made || ""))}</p></div>
      ${EDITS.bar("links", "ลิงก์")}
      <section class="card"><h2>ลิงก์</h2>${L.length ? cats.map((c) => `<h3 class="lk-h" style="--lc:${lkColor(c)}">${esc(c)} <span>${L.filter((l) => (l.cat || "อื่น ๆ") === c).length} ลิงก์</span></h3><div class="lk" style="--lc:${lkColor(c)}">${L.filter((l) => (l.cat || "อื่น ๆ") === c).map((l) => { const u = safeUrl(l.url); return u ? `<a class="it" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><span class="ic3">${ic("link", 22)}</span><span><b>${esc(l.title || u)}</b>${l._loc ? ' <span class="locb">ในเครื่อง</span>' : ""}<br><small>${esc(new URL(u).host)}${l.note ? " · " + esc(l.note) : ""}</small></span>${ic("arrow", 20)}</a>` : `<div class="it" style="display:block;padding:12px 14px;border:1px dashed var(--line);border-radius:12px"><b>${esc(l.title || "")}</b> <small class="muted">ลิงก์ไม่ถูกต้อง (เปิดได้เฉพาะ http / https)</small></div>`; }).join("")}</div>`).join("") : `<div class="empty">ยังไม่มีลิงก์</div>`}
        <form class="wk-add" id="lkAdd" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1.5fr) minmax(0,1fr) max-content"><label>ชื่อลิงก์<input id="lkT" required></label><label>ที่อยู่ (https://…)<input id="lkU" type="url" required placeholder="https://"></label><label>หมวด<input id="lkC" list="lkCl"><datalist id="lkCl">${cats.map((c) => `<option value="${esc(c)}">`).join("")}</datalist></label><button type="submit" class="btn pri">เพิ่มลิงก์</button></form>
        <p class="hint">ลิงก์ใช้ร่วมกับทีมได้เมื่อผู้ดูแลรวมเข้าไฟล์ · อย่าใส่ลิงก์ที่มีรหัสผ่านหรือโทเคนในที่อยู่</p></section>
      <section class="card"><h2>ทะเบียนแหล่งข้อมูลในระบบ</h2><div class="hm-kpi" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px">${counts.map(([l, n, t]) => `<button type="button" class="btn" data-tab="${t}" style="display:grid;justify-items:start;min-height:64px;text-align:left"><small class="muted" style="font-weight:400">${l}</small><b class="num" style="font-size:1.3rem">${fmt0(n)}</b></button>`).join("")}</div>
        <h3 style="margin:18px 0 8px;font-size:1rem;color:var(--nv)">statement ที่ได้รับแล้ว ${stm.length} บัญชี</h3><div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th>ช่วงวันที่</th><th class="r">รายการ</th><th>ที่มา</th></tr></thead><tbody>${stm.map((s) => `<tr class="click" data-acc="${s.a.id}"><td>${bankChip(s.a.bank)} <span class="num">${esc(s.a.no)}</span><br><small class="muted">${esc(accName(s.a))}</small></td><td class="num">${s.n ? esc(dTh(s.lo)) + " – " + esc(dTh(s.hi)) : "-"}</td><td class="r num">${fmt0(s.n)}</td><td>${s.a.imported ? `นำเข้าเมื่อ ${esc(dTh(s.a.imported))} <span class="locb">NEW</span>` : "ไฟล์ข้อมูลตั้งต้น"}</td></tr>`).join("")}</tbody></table></div></section></div>`;
    /* ลิงก์ตัวอย่าง (example.com) ไม่ได้ชี้ไปที่ใดจริง → บอกผู้ใช้แทนการเปิดหน้าว่าง */
    el.addEventListener("click", (e) => { const a = e.target.closest(".lk a[href]"); if (!a) return; let h = ""; try { h = new URL(a.href).hostname; } catch (x) { } if (/(^|\.)example\.(com|org|net)$/.test(h)) { e.preventDefault(); toast("นี่คือลิงก์ตัวอย่างของข้อมูลสมมติ ไม่ได้ชี้ไปที่ใดจริง — เพิ่มลิงก์จริงของทีมได้ที่ช่องด้านล่าง"); } });
    $("#lkAdd", el).onsubmit = (e) => { e.preventDefault(); const u = safeUrl($("#lkU", el).value.trim()); if (!u) return toast("ที่อยู่ต้องขึ้นต้นด้วย http:// หรือ https://"); if (/[?&](token|key|pass|pwd|sig)=/i.test(u)) return toast("ที่อยู่มีโทเคนหรือรหัส — ไม่ควรเก็บในระบบ"); EDITS.add("links", { cat: $("#lkC", el).value.trim() || "อื่น ๆ", title: $("#lkT", el).value.trim(), url: u, note: "" }); toast("เพิ่มลิงก์แล้ว (ในเครื่องนี้)"); dbPage(el); };
  }

  reg("img", { render: (el) => gallery(el, "img") });
  reg("docs", { render: (el) => gallery(el, "doc") });
  reg("db", { render: (el) => dbPage(el) });
})();
