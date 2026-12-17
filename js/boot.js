/* เริ่มระบบ : หน้าเข้าระบบ → ถอดรหัส → เปิดแอป (โหลดหลังไฟล์หน้าเมนูทั้งหมด) */
"use strict";
(() => {
  /* หน้าก่อนเข้าระบบเป็นไฟล์สาธารณะ จึงไม่มีชื่อคดีในไฟล์ — จำชื่อเรื่องจากการเข้าสำเร็จครั้งก่อนในเครื่องนี้ */
  function loginTitle(t) { t = String(t || "").trim(); $("#loginTitle").textContent = t || CFG.appName; $("#loginSub").hidden = !t; document.title = (t || CFG.appName); }
  loginTitle(LS.get("cib_title", ""));
  $("#demoHint").hidden = !CFG.demoHint;
  if (CASE) { const c = document.createElement("p"); c.className = "ldemo"; c.textContent = "ชุดข้อมูล : " + CASE; $("#loginMsg").after(c); }
  /* ยังไม่มีไฟล์ข้อมูลของลิงก์นี้ → บอกวิธีเริ่มคดีใหม่ */
  fetch(CFG.dataFile, { method: "HEAD", cache: "no-store" }).then((r) => { if (r.status === 404) { const m = $("#loginMsg"); m.className = "lmsg"; m.innerHTML = `ยังไม่มีไฟล์ข้อมูลคดีของลิงก์นี้ (<b>${esc(CFG.dataFile)}</b>)<br>ผู้ดูแลสร้างคดีใหม่ได้ที่ <a href="admin.html${CASE ? "?c=" + encodeURIComponent(CASE) : ""}">เครื่องมือผู้ดูแล (admin.html)</a> แล้วอัปโหลดไฟล์ที่ได้ขึ้นเว็บ`; } }).catch(() => { });

  async function start() {
    ensureIds(DB); if (await CORE.load()) applyCore(DB, CORE.C);
    prep();
    LS.set("cib_title", DB.case || ""); SS.del("cib_locked");
    $("#login").hidden = true; $("#app").hidden = false; $("#loginMsg").textContent = "";
    $("#sideCase").textContent = DB.case || "ข้อมูลคดี"; $("#sideUnit").textContent = DB.unit || "";
    $("#caseTitle").textContent = (DB.case || "") + (DB.caseNo ? " · " + DB.caseNo : "");
    $("#madeAt").textContent = "ข้อมูล ณ " + dtTh(DB.made || ""); $("#buildNo").textContent = "รุ่นระบบ " + APP_VER;
    $("#sampleBar").hidden = !DB.sample;
    if (!started) { shellInit(); searchInit(); prefsInit(); started = true; }
    applyPrefs();
    go(location.hash.slice(1) || "home", null, true);
  }
  let started = false;

  const eye = $("#pwEye"), pw = $("#pw");
  eye.onclick = () => { const on = pw.type === "password"; pw.type = on ? "text" : "password"; eye.setAttribute("aria-pressed", String(on)); pw.focus(); };
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("#loginMsg"), btn = $("#loginBtn"); if (!pw.value) { msg.className = "lmsg"; msg.textContent = "กรุณาใส่รหัสผ่าน"; return; }
    btn.disabled = true; msg.className = "lmsg ok"; msg.textContent = "กำลังถอดรหัสข้อมูล…";
    if (pw.type !== "password") eye.click();
    try {
      await unlock(pw.value);
      guardPing("ok");
      if ($("#pwRem").checked) { try { await REM.save(await crypto.subtle.exportKey("raw", KEY)); } catch (e2) { } } else await REM.clear();
      pw.value = ""; start();
    } catch (err) {
      msg.className = "lmsg"; msg.textContent = /โหลด|รูปแบบ/.test(err.message) ? err.message : "รหัสผ่านไม่ถูกต้อง";
      if (!/โหลด|รูปแบบ/.test(err.message)) guardPing("bad");
      pw.select();
    } finally { btn.disabled = false; }
  });

  /* ลืมรหัสผ่าน → คำขอไป Apps Script (ส่งเมลถึงผู้ดูแล) ; ไม่ได้ตั้ง guardUrl = บอกให้ติดต่อผู้ดูแลโดยตรง */
  const fg = $("#forgotForm");
  $("#forgotBtn").onclick = () => { fg.hidden = false; $("#fgName").focus(); };
  $("#fgCancel").onclick = () => { fg.hidden = true; };
  fg.addEventListener("submit", async (e) => {
    e.preventDefault(); const m = $("#fgMsg"), n = $("#fgName").value.trim(), c = $("#fgContact").value.trim();
    if (!n || !c) { m.className = "lmsg"; m.textContent = "กรุณากรอกชื่อและช่องทางติดต่อกลับ"; return; }
    if (!CFG.guardUrl) { m.className = "lmsg"; m.textContent = "ระบบนี้ยังไม่ได้เปิดช่องทางส่งคำขอ กรุณาติดต่อผู้ดูแลระบบโดยตรง"; return; }
    $("#fgSend").disabled = true;
    try { const f = new FormData(); f.append("action", "forgot"); f.append("name", n); f.append("contact", c); f.append("dev", guardDev()); await fetch(CFG.guardUrl, { method: "POST", body: f, mode: "no-cors" }); m.className = "lmsg ok"; m.textContent = "ส่งคำขอแล้ว ผู้ดูแลระบบจะติดต่อกลับ"; fg.reset(); }
    catch (er) { m.className = "lmsg"; m.textContent = "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง"; }
    finally { $("#fgSend").disabled = false; }
  });

  /* เข้าอัตโนมัติ : กุญแจในแท็บนี้ (sessionStorage) ก่อน แล้วจึงกุญแจที่จดจำในเครื่อง — ข้ามถ้าเพิ่งล็อกหน้าจอ */
  (async () => {
    const k = SS.get("cib_k");
    if (k) { try { await unlock(null, await keyFromRaw(Uint8Array.from(atob(k), (c) => c.charCodeAt(0)))); return start(); } catch (e) { SS.del("cib_k"); } }
    if (SS.get("cib_locked")) { pw.focus(); return; }
    const rk = await REM.load();
    if (rk) { const m = $("#loginMsg"); m.className = "lmsg ok"; m.textContent = "กำลังเปิดด้วยรหัสที่จดจำไว้…"; try { await unlock(null, rk); return start(); } catch (e) { await REM.clear(); m.textContent = ""; } }
    pw.focus();
  })();
})();
