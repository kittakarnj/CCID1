/* เมนู คู่มือการใช้งาน (help) + หน้าเริ่มต้นสำหรับคดีใหม่ที่ยังไม่มีข้อมูล (window.STARTER ใช้ในหน้าแรก)
   ลิงก์ในคู่มือสร้างจากที่อยู่เว็บจริงขณะเปิด จึงถูกต้องทุกหน่วยที่ติดตั้ง */
"use strict";
(() => {
  const CSS = `
.hp{display:grid;gap:12px}
.hp details{border:1px solid var(--line);border-radius:var(--r);background:var(--card);overflow:hidden}
.hp summary{cursor:pointer;padding:14px 18px;font-weight:700;color:var(--nv);font-size:1.05rem;min-height:52px;display:flex;align-items:center;gap:10px}
.hp summary::marker{color:#C77700}
.hp .bd{padding:0 18px 16px;line-height:1.7}
.hp .bd ol,.hp .bd ul{margin:6px 0;padding-left:1.4em}
.hp .bd li{margin:4px 0}
.hp code,.hp .url{background:var(--soft);padding:1px 6px;border-radius:6px;font-size:.92em;word-break:break-all}
.hp .url{display:inline-block;padding:4px 10px;font-weight:700;color:var(--nv)}
.hp .tip{padding:10px 14px;border-radius:10px;background:light-dark(#F1F6FF,#13213A);border:1px solid light-dark(#CFE0FF,#24406E);margin:8px 0}
.hp .warn{padding:10px 14px;border-radius:10px;background:light-dark(#FFF4F4,#3A1616);border:1px solid light-dark(#F5C2C2,#6E2A2A);margin:8px 0}
.hp table{border-collapse:collapse;width:100%;font-size:.92rem;margin:6px 0}
.hp th,.hp td{border:1px solid var(--line);padding:6px 8px;text-align:left;vertical-align:top}
.hp th{background:var(--soft)}
.hp-who{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}
.hp-who a{display:grid;gap:4px;padding:16px 18px;border-radius:var(--r);border:1px solid var(--line);background:var(--card);text-decoration:none;color:var(--ink)}
.hp-who a b{color:var(--nv);font-size:1.1rem}
.hp-who a:hover{border-color:var(--nv)}
`;
  { const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st); }
  const base = () => location.origin + location.pathname.replace(/[^/]*$/, "");
  const caseLink = (c) => base() + (c ? "?c=" + c : "");
  const U = (s) => `<span class="url">${esc(s)}</span>`;

  /* ---------- หน้าเริ่มต้นของคดีใหม่ ---------- */
  window.STARTER = (el) => {
    const has = { case: !!DB.case, per: DB.persons.length > 0, stm: DB.accounts.some((a) => a.stm), own: DB.accounts.some((a) => a.owner), ch: DB.charges.length > 0 };
    const S = [
      [has.case, "ตั้งชื่อคดีและข้อมูลคดี", "ชื่อคดี เลขคดี หน่วยงาน ข้อเท็จจริงโดยย่อ", "setup", { tab: "case" }],
      [has.per, "เพิ่มบุคคล", "ผู้ต้องหา ผู้เสียหาย พยาน ผู้เกี่ยวข้อง (ใส่ชื่ออื่น/ชื่อภาษาอังกฤษที่ปรากฏในสลิปด้วย)", "setup", { tab: "persons" }],
      [has.stm, "นำเข้า statement", "ไฟล์ Excel / CSV จากธนาคาร ระบบอ่านคอลัมน์และสร้างบัญชีให้เอง", "intk"],
      [has.own, "ใส่เจ้าของบัญชีและกลุ่มบัญชี", "ผูกบัญชีกับบุคคล กำหนดกลุ่ม เช่น บัญชีรับเงินผู้เสียหาย บัญชีม้า", "setup", { tab: "accounts" }],
      [has.ch, "ใส่ข้อหา", "ข้อหาและบทกฎหมายรายผู้ต้องหา", "setup", { tab: "charges" }],
      [false, "ออกไฟล์ข้อมูลแล้วอัปโหลดขึ้นเว็บ", `ยืนยันรหัสผ่าน → ได้ไฟล์ ${OUT_NAME} → อัปโหลดแทนไฟล์เดิม ทีมจึงเห็นข้อมูล`, "intk"],
    ];
    el.innerHTML = `<div class="grid"><div class="an-hd"><h1>เริ่มคดีใหม่</h1><p>คดีนี้ยังไม่มีข้อมูล ทำตามขั้นตอนด้านล่าง ทุกเมนูจะคำนวณให้เองเมื่อมีข้อมูล · ดูรายละเอียดได้ที่ <a href="#" data-g="help">คู่มือการใช้งาน</a></p></div>
      <section class="card"><ol class="su-start">${S.map(([ok, t, d, g, o], i) => `<li class="${ok ? "done" : ""}"><div><b>${esc(t)}</b><small>${esc(d)}</small></div><button type="button" class="btn ${ok ? "" : "pri"}" data-g="${g}" data-o='${o ? JSON.stringify(o) : ""}'>${ok ? "แก้ไข" : "เริ่ม"}</button></li>`).join("")}</ol></section></div>`;
    el.onclick = (e) => { const b = e.target.closest("[data-g]"); if (!b) return; e.preventDefault(); go(b.dataset.g, b.dataset.o ? JSON.parse(b.dataset.o) : null); };
  };

  function page(el) {
    const menus = MENUS.filter((m) => PAGES[m[0]]);
    el.innerHTML = `<div class="grid"><div class="an-hd rp-hide"><h1>คู่มือการใช้งาน</h1><p>ระบบนี้เป็นเว็บที่ทำงานในเบราว์เซอร์ทั้งหมด ข้อมูลคดีเก็บในไฟล์เข้ารหัส ถอดด้วยรหัสผ่านในเครื่องผู้ใช้เท่านั้น ไม่มีเซิร์ฟเวอร์เก็บข้อมูล</p></div>
      <div class="hp-who rp-hide"><a href="#hp-team" data-j="hp-team"><b>สำหรับทีม</b><span class="muted">เข้าระบบ ใช้งานเมนู ส่งการแก้ไข</span></a><a href="#hp-new" data-j="hp-new"><b>เริ่มคดีใหม่</b><span class="muted">ผู้ดูแลสร้างคดีและแจกลิงก์</span></a><a href="#hp-setup" data-j="hp-setup"><b>ติดตั้งครั้งแรก</b><span class="muted">วางเว็บบน GitHub Pages</span></a></div>
      <div class="rp-tb rp-hide"><button type="button" class="btn" id="hpOpen">เปิดทุกหัวข้อ</button><button type="button" class="btn" id="hpDoc">ดาวน์โหลดคู่มือ (Word)</button><button type="button" class="btn" id="hpPr">พิมพ์</button></div>
      <div class="hp" id="hpBody">

      <details open><summary>ลิงก์ของระบบนี้</summary><div class="bd">
        <p>ลิงก์คดีที่เปิดอยู่ตอนนี้ : ${U(caseLink(CASE))} <button type="button" class="btn" data-cp="${esc(caseLink(CASE))}">คัดลอก</button></p>
        <p>เครื่องมือผู้ดูแล (สร้างคดีใหม่ / เข้ารหัส / ตรวจไฟล์) : ${U(base() + "admin.html")}</p>
        <p>ไฟล์ข้อมูลของคดีนี้ : <code>${esc(CFG.dataFile)}</code> · โฟลเดอร์ภาพ/เอกสาร : <code>${esc(CFG.filesDir)}</code></p>
        <div class="tip">หลายคดีใช้เว็บเดียวกันได้ : คดีหลักใช้ลิงก์ปกติ (ไฟล์ <code>data.enc</code>) คดีอื่นต่อท้ายลิงก์ด้วย <code>?c=รหัสคดี</code> เช่น ${U(caseLink("fraud2570"))} → ใช้ไฟล์ <code>data-fraud2570.enc</code> และโฟลเดอร์ <code>files/fraud2570/</code> แต่ละคดีมีรหัสผ่านของตัวเอง และการตั้งค่าในเครื่องแยกกัน</div>
      </div></details>

      <details id="hp-team"><summary>สำหรับทีม : เข้าระบบและใช้งานประจำวัน</summary><div class="bd"><ol>
        <li>เปิดลิงก์คดีที่ผู้ดูแลส่งให้ (ใช้ได้ทั้งคอมพิวเตอร์และมือถือ แนะนำ Chrome หรือ Edge)</li>
        <li>ใส่รหัสผ่านของคดี → กด เข้าระบบ · เครื่องส่วนตัวติ๊ก <b>จดจำรหัสผ่านในเครื่องนี้</b> ได้ (จำ ${esc(CFG.rememberDays)} วัน) — <b>ห้ามติ๊กบนเครื่องสาธารณะ</b></li>
        <li>เมนูด้านซ้าย (มือถือกดปุ่ม ☰ หรือแถบล่าง) · ค้นหาบุคคล บัญชี รายการ ได้ทุกหน้าด้วยช่องค้นหาด้านบน หรือกด <code>Ctrl + K</code></li>
        <li>คลิกชื่อบุคคล เลขบัญชี หรือรายการใดก็ได้ จะเปิดรายละเอียดทันที</li>
        <li>ลุกจากเครื่อง กดรูปแม่กุญแจ (ล็อกหน้าจอ) · ไม่ได้ใช้งาน ${esc(PREF.idle || CFG.idleLockMin)} นาที ระบบล็อกเอง</li>
        <li>สิ่งที่แก้ในเว็บ (งาน สถานะประเด็น ข้อเสนอแนะ ข้อต่อสู้ ทะเบียนหนังสือ ข้อมูลหลัก) เก็บในเครื่องตัวเองก่อน → กด <b>คัดลอกส่งผู้ดูแล</b> ที่แถบสีเหลือง แล้วส่งให้ผู้ดูแลทางช่องทางที่ปลอดภัย</li>
        <li>เมื่อผู้ดูแลแจ้งว่าออกไฟล์ใหม่แล้ว ให้รีเฟรชหน้า แล้วกด <b>ล้าง</b> การแก้ไขในเครื่องที่รวมเข้าไปแล้ว</li></ol></div></details>

      <details id="hp-new"><summary>ผู้ดูแล : เริ่มคดีใหม่</summary><div class="bd"><ol>
        <li>เปิด ${U(base() + "admin.html")} → หัวข้อ <b>สร้างคดีใหม่</b></li>
        <li>กรอกชื่อคดี เลขคดี หน่วยงาน และ <b>รหัสคดีในลิงก์</b> (ภาษาอังกฤษตัวเล็ก/ตัวเลข เช่น <code>fraud2570</code> · เว้นว่าง = เป็นคดีหลักของเว็บ)</li>
        <li>ตั้งรหัสผ่าน 12 ตัวอักษรขึ้นไป → กด สร้าง → ได้ไฟล์ <code>data-รหัสคดี.enc</code> (หรือ <code>data.enc</code>)</li>
        <li>อัปโหลดไฟล์นั้นไปไว้ที่โฟลเดอร์หลักของเว็บ (ที่เดียวกับ index.html) — วิธีอัปโหลดอยู่ในหัวข้อ ติดตั้งครั้งแรก ข้อ 3</li>
        <li>รอ 1–2 นาที เปิดลิงก์คดี เข้าระบบ จะพบหน้า <b>เริ่มคดีใหม่</b> พาทำทีละขั้น : ข้อมูลคดี → บุคคล → นำเข้า statement → เจ้าของบัญชี → ข้อหา</li>
        <li>เมื่อกรอกเสร็จแต่ละรอบ ไปที่ <b>รับ-ส่งไฟล์</b> → ข้อ 3 ใส่รหัสผ่าน → <b>สร้างไฟล์ข้อมูล</b> → อัปโหลดแทนไฟล์เดิม → กด ล้างรายการที่รวมแล้ว</li>
        <li>ส่งลิงก์คดีให้ทีม และแจ้งรหัสผ่าน<b>แยกช่องทาง</b> (เช่น บอกด้วยวาจา) ห้ามส่งรหัสผ่านพร้อมลิงก์</li></ol>
        <div class="tip">ข้อมูลที่กรอกในเว็บ (ตั้งค่าคดี) และ statement ที่นำเข้า จะเห็นเฉพาะเครื่องที่กรอกจนกว่าจะออกไฟล์ข้อมูลใหม่และอัปโหลด</div></div></details>

      <details id="hp-setup"><summary>ผู้ดูแล : ติดตั้งครั้งแรกบน GitHub Pages (ฟรี)</summary><div class="bd"><ol>
        <li>สมัคร / เข้าสู่ระบบ <b>github.com</b> ด้วยบัญชีของหน่วยหรือผู้ดูแล</li>
        <li>กด <b>New repository</b> ตั้งชื่อ เช่น <code>case-system</code> เลือก <b>Public</b> (GitHub Pages ฟรีต้องเป็น Public — ข้อมูลคดีปลอดภัยเพราะเข้ารหัสทั้งหมด แต่ห้ามอัปโหลดไฟล์ .json ที่ยังไม่เข้ารหัส)</li>
        <li>แตกไฟล์ zip ของระบบ → ในหน้า repository กด <b>Add file → Upload files</b> → ลากไฟล์และโฟลเดอร์ทั้งหมดในโฟลเดอร์ระบบ (index.html, admin.html, config.js, css, js, files, ...) → กด <b>Commit changes</b></li>
        <li>ไปที่ <b>Settings → Pages</b> → Source เลือก <b>Deploy from a branch</b> → Branch <b>main</b> โฟลเดอร์ <b>/ (root)</b> → Save</li>
        <li>รอ 1–3 นาที ลิงก์เว็บจะขึ้นด้านบนหน้า Pages รูปแบบ ${U("https://ชื่อบัญชี.github.io/case-system/")}</li>
        <li>เปิด ${U("…/admin.html")} สร้างคดีแรก (หัวข้อ เริ่มคดีใหม่) แล้วอัปโหลดไฟล์ .enc ที่ได้ด้วยวิธีเดียวกับข้อ 3</li>
        <li>แก้ <code>config.js</code> ได้ตามต้องการ : ชื่อระบบ เวลาล็อกอัตโนมัติ จำนวนวันจดจำรหัส · <code>demoHint: false</code> (ไม่แสดงรหัสทดลอง)</li></ol>
        <div class="tip">ทดลองระบบด้วยข้อมูลสมมติ : ${U(caseLink("demo"))} รหัสผ่าน <code>demo1234</code> (ลบไฟล์ <code>data-demo.enc</code> และโฟลเดอร์ <code>files/demo</code> ทิ้งได้เมื่อไม่ใช้)</div></div></details>

      <details><summary>ผู้ดูแล : งานประจำ (เพิ่ม statement · ภาพ · รวมการแก้ไขจากทีม)</summary><div class="bd"><table>
        <tr><th>งาน</th><th>ทำที่</th><th>ได้ไฟล์ / ผล</th></tr>
        <tr><td>เพิ่ม statement ใหม่</td><td>รับ-ส่งไฟล์ → 1. นำเข้า statement (Excel / CSV)</td><td>รวมเข้าไฟล์ข้อมูลตอนออกไฟล์</td></tr>
        <tr><td>เพิ่มภาพ / เอกสาร / รูปบุคคล</td><td>รับ-ส่งไฟล์ → เพิ่มภาพ / เอกสาร</td><td>ไฟล์ <code>fN.enc</code> → อัปโหลดเข้าโฟลเดอร์ <code>${esc(CFG.filesDir)}</code></td></tr>
        <tr><td>กรอก/แก้ บุคคล บัญชี ข้อหา ฯลฯ</td><td>ตั้งค่าคดี</td><td>มีผลในเครื่องทันที → ออกไฟล์</td></tr>
        <tr><td>รวมการแก้ไขที่ทีมส่งมา</td><td>รับ-ส่งไฟล์ → 2. รวมการแก้ไขจากทีม (วางข้อความ)</td><td>รวมเข้าไฟล์ข้อมูลตอนออกไฟล์</td></tr>
        <tr><td>ออกไฟล์ข้อมูลใหม่ / เปลี่ยนรหัสผ่าน</td><td>รับ-ส่งไฟล์ → 3. ออกไฟล์ข้อมูลใหม่</td><td><code>${esc(OUT_NAME)}</code> → อัปโหลดแทนไฟล์เดิม</td></tr></table>
        <div class="tip">ก่อนออกไฟล์ กด <b>ใช้ในเครื่องนี้ก่อน</b> เพื่อตรวจทุกเมนูได้ · เปลี่ยนรหัสผ่านเมื่อมีสมาชิกออกจากทีม แล้วแจ้งรหัสใหม่แยกช่องทาง</div></div></details>

      <details><summary>แต่ละเมนูทำอะไร</summary><div class="bd"><table><tr><th>เมนู</th><th>ใช้ทำอะไร</th></tr>${menus.map((m) => `<tr><td><a href="#" data-g="${m[0]}">${esc(m[1])}</a></td><td>${m[5].map(esc).join(" · ")}</td></tr>`).join("")}</table></div></details>

      <details><summary>ความปลอดภัยของข้อมูล</summary><div class="bd"><ul>
        <li>ข้อมูลคดี ภาพ และเอกสารบนเว็บเป็นไฟล์เข้ารหัส AES-256 ทั้งหมด ผู้ที่ไม่มีรหัสผ่านเปิดอ่านไม่ได้</li>
        <li>รหัสผ่านไม่ถูกส่งไปที่ใด ระบบใช้ถอดรหัสในเบราว์เซอร์เท่านั้น — <b>ถ้าลืมรหัสผ่านและไม่มีไฟล์สำรอง จะกู้ข้อมูลไม่ได้</b> ผู้ดูแลควรเก็บรหัสผ่านไว้ในที่ปลอดภัย</li>
        <li>ห้ามอัปโหลดไฟล์ .json ที่ยังไม่เข้ารหัส หรือ statement ต้นฉบับ ขึ้นเว็บ</li>
        <li>เมนู ผู้ช่วย AI : แท็บ "ถามข้อมูล" ไม่ส่งข้อมูลออก · แท็บ "ถาม AI" ปุ่ม "พูด" และปุ่ม AI ในห้องสอบปากคำ ส่งข้อมูลบางส่วนออกนอกเครื่อง ใช้เมื่อระเบียบหน่วยอนุญาตเท่านั้น</li>
        <li>ใช้บนเครื่องของทางราชการหรือเครื่องส่วนตัวที่ล็อกหน้าจอได้ · ออกจากระบบ/ล็อกทุกครั้งที่ลุกจากเครื่อง</li></ul></div></details>

      <details><summary>ปัญหาที่พบบ่อย</summary><div class="bd"><table><tr><th>อาการ</th><th>วิธีแก้</th></tr>
        <tr><td>หน้าเข้าระบบขึ้นว่า ยังไม่มีไฟล์ข้อมูลคดีของลิงก์นี้</td><td>ยังไม่ได้อัปโหลดไฟล์ .enc หรือชื่อไฟล์ไม่ตรงกับรหัสคดีในลิงก์ (<code>?c=abc</code> ต้องใช้ <code>data-abc.enc</code>)</td></tr>
        <tr><td>รหัสผ่านไม่ถูกต้อง ทั้งที่ใส่ถูก</td><td>ผู้ดูแลอาจเปลี่ยนรหัสผ่านแล้ว · ตรวจแป้นภาษา / Caps Lock</td></tr>
        <tr><td>อัปโหลดไฟล์ใหม่แล้วยังเห็นข้อมูลเก่า</td><td>รอ 1–3 นาทีให้ GitHub Pages อัปเดต แล้วรีเฟรช (Ctrl + F5)</td></tr>
        <tr><td>ภาพ/เอกสารเปิดไม่ได้</td><td>ยังไม่ได้อัปโหลดไฟล์ <code>fN.enc</code> เข้าโฟลเดอร์ <code>${esc(CFG.filesDir)}</code></td></tr>
        <tr><td>นำเข้า statement แล้วคอลัมน์ผิด</td><td>ที่หน้านำเข้า เลือกคอลัมน์ให้ถูกเองได้ทุกช่องก่อนกดรวม</td></tr></table></div></details>
      </div></div>`;
    el.onclick = (e) => {
      const j = e.target.closest("[data-j]"); if (j) { e.preventDefault(); const d = $("#" + j.dataset.j, el); d.open = true; d.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
      const g = e.target.closest("[data-g]"); if (g) { e.preventDefault(); go(g.dataset.g); return; }
      const c = e.target.closest("[data-cp]"); if (c) copyText(c.dataset.cp, "คัดลอกลิงก์แล้ว");
    };
    $("#hpOpen", el).onclick = () => $$("#hpBody details", el).forEach((d) => (d.open = true));
    $("#hpDoc", el).onclick = () => downloadDoc("คู่มือการใช้งานระบบข้อมูลคดี", `<h1>คู่มือการใช้งานระบบข้อมูลคดี</h1>${$$("#hpBody details", el).map((d) => `<h2>${esc(d.querySelector("summary").textContent)}</h2>${d.querySelector(".bd").innerHTML.replace(/<button[^>]*>.*?<\/button>/g, "")}`).join("")}`);
    $("#hpPr", el).onclick = () => { $$("#hpBody details", el).forEach((d) => (d.open = true)); setTimeout(() => window.print(), 50); };
  }
  reg("help", { render: (el) => page(el) });
})();
