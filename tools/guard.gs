/**
 * ระบบเฝ้าเว็บ (Google Apps Script) — บันทึกการเข้าระบบลง Google Sheet และส่งคำขอ "ลืมรหัสผ่าน" ทางอีเมลถึงผู้ดูแล
 * ติดตั้ง:
 *   1) สร้าง Google Sheet ใหม่ → ส่วนขยาย → Apps Script → วางโค้ดนี้
 *   2) แก้ ADMIN_EMAIL ด้านล่าง
 *   3) การทำให้ใช้งานได้ → รายการใหม่ → เว็บแอป · เรียกใช้ในฐานะ: ฉัน · ผู้มีสิทธิ์เข้าถึง: ทุกคน
 *   4) คัดลอก URL ที่ได้ ไปใส่ guardUrl ในไฟล์ config.js
 * หน้าเว็บไม่เคยส่งรหัสผ่านที่พิมพ์มาที่นี่ — ส่งเฉพาะผลว่า "เข้าสำเร็จ / รหัสผิด" และรหัสสุ่มประจำเครื่อง
 */
const ADMIN_EMAIL = "admin@example.com";   // ← อีเมลผู้ดูแลระบบ (อยู่ในสคริปต์ ไม่อยู่ในไฟล์หน้าเว็บ)
const BAD_ALERT = 5;                       // รหัสผิดจากเครื่องเดียวกันเกินกี่ครั้งใน 1 ชั่วโมง ให้ส่งเมลเตือน

function doPost(e) {
  const p = (e && e.parameter) || {};
  const sh = SpreadsheetApp.getActiveSpreadsheet();
  const log = sh.getSheetByName("log") || sh.insertSheet("log");
  if (log.getLastRow() === 0) log.appendRow(["เวลา", "เหตุการณ์", "รหัสเครื่อง", "เบราว์เซอร์", "รายละเอียด"]);
  const now = new Date(), dev = String(p.dev || "").slice(0, 20);

  if (p.action === "ping") {
    const t = p.t === "ok" ? "เข้าสำเร็จ" : "รหัสผิด";
    log.appendRow([now, t, dev, String(p.ua || "").slice(0, 160), ""]);
    if (p.t === "bad") {
      const rows = log.getDataRange().getValues(), hr = now.getTime() - 3600e3;
      const n = rows.filter((r) => r[1] === "รหัสผิด" && r[2] === dev && new Date(r[0]).getTime() > hr).length;
      if (n === BAD_ALERT) MailApp.sendEmail(ADMIN_EMAIL, "[ระบบข้อมูลคดี] รหัสผิดซ้ำหลายครั้ง", `เครื่อง ${dev} ใส่รหัสผิด ${n} ครั้งใน 1 ชั่วโมง\nเบราว์เซอร์: ${p.ua || "-"}`);
    }
  } else if (p.action === "forgot") {
    const name = String(p.name || "").slice(0, 80), contact = String(p.contact || "").slice(0, 80);
    log.appendRow([now, "ขอรหัสผ่าน", dev, "", name + " · " + contact]);
    MailApp.sendEmail(ADMIN_EMAIL, "[ระบบข้อมูลคดี] คำขอรหัสผ่าน", `ผู้ขอ: ${name}\nติดต่อกลับ: ${contact}\nเครื่อง: ${dev}\n\nโปรดยืนยันตัวตนก่อนแจ้งรหัสผ่าน และอย่าส่งรหัสผ่านทางอีเมล`);
  }
  return ContentService.createTextOutput("ok");
}
