/* ระบบข้อมูลคดี — แกนกลาง : เข้ารหัส/ถอดรหัส · เข้าระบบ · โครงแอป · เมนู · ค้นหา · หน้าต่าง · ตั้งค่า
   ข้อมูลทั้งหมดอยู่ในไฟล์ .enc (AES-256-GCM) ถอดด้วยรหัสผ่านในเบราว์เซอร์เท่านั้น ไม่มีเซิร์ฟเวอร์เห็นข้อมูล
   หน้าเมนูแต่ละหน้าอยู่ใน js/pages/<id>.js และลงทะเบียนด้วย reg(id, { render(el, opt) }) */
"use strict";
const CFG = Object.assign({ appName: "ระบบข้อมูลคดี", dataFile: "data.enc", rememberDays: 7, idleLockMin: 30, guardUrl: "", demoHint: false }, window.CIB_CONFIG || {});
const APP_VER = "0.17 · ผังเส้นเงินแบบกล่อง · พื้นขาว";
/* หลายคดีในเว็บเดียว : ลิงก์ index.html?c=<รหัสคดี> → ไฟล์ data-<รหัสคดี>.enc + โฟลเดอร์ files/<รหัสคดี>/ ; ไม่มี ?c= = data.enc (คดีหลัก)
   ค่าที่จำในเครื่อง (localStorage / sessionStorage / จดจำรหัส) แยกตามรหัสคดี ไม่ปนกัน */
const CASE = (new URLSearchParams(location.search).get("c") || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40);
if (CASE) CFG.dataFile = `data-${CASE}.enc`;
CFG.filesDir = CASE ? `files/${CASE}/` : "files/";
const OUT_NAME = CASE ? `data-${CASE}.enc` : "data.enc";
const NS = CASE ? CASE + "|" : "";
let KEY = null, DB = null, TAB = "home";
const PAGES = {};

/* ---------- เครื่องมือย่อย ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt0 = (n) => Math.round(+n || 0).toLocaleString("th-TH");
const fmtB = (n) => (+n || 0).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtK = (n) => { n = Math.abs(+n || 0); return n >= 1e6 ? (n / 1e6).toLocaleString("th-TH", { maximumFractionDigits: 2 }) + " ล้าน" : n >= 1e4 ? (n / 1e3).toLocaleString("th-TH", { maximumFractionDigits: 0 }) + " พัน" : fmt0(n); };
const TH_M = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TH_MF = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
/* วันที่ในข้อมูลเป็นข้อความ "YYYY-MM-DD HH:MM" (เวลาไทย) — แยกเองไม่ผ่าน Date เพื่อไม่ให้เพี้ยนเขตเวลา */
const dTh = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ""); return m ? `${+m[3]} ${TH_M[m[2] - 1]} ${String((+m[1] + 543) % 100).padStart(2, "0")}` : ""; };
const dtTh = (s) => { const t = String(s || "").slice(11, 16); return dTh(s) + (t ? " " + t + " น." : ""); };
const mTh = (ym) => { const [y, m] = ym.split("-"); return `${TH_M[m - 1]} ${String((+y + 543) % 100).padStart(2, "0")}`; };
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem(NS + k); } catch (e) { } }
};
const SS = {
  get(k) { try { return sessionStorage.getItem(NS + k); } catch (e) { return null; } },
  set(k, v) { try { sessionStorage.setItem(NS + k, v); } catch (e) { } },
  del(k) { try { sessionStorage.removeItem(NS + k); } catch (e) { } }
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- ไอคอน (เส้น 24×24) ---------- */
const ICONS = {
  home: "M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6", book: "M4 4h11a3 3 0 013 3v13H7a3 3 0 01-3-3zM4 17a3 3 0 013-3h11",
  scale: "M12 3v18M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0zM8 21h8", cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  flow: "M4 5h5v5H4zM15 14h5v5h-5zM15 4h5v5h-5zM9 7h6M17.5 9v5M6.5 10v4a3 3 0 003 3h5.5", tline: "M3 12h18M7 7v10M12 5v14M17 8v8",
  bank: "M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18", card: "M3 6h18v12H3zM3 10h18M7 15h4",
  chart: "M4 20V11M10 20V5M16 20v-7M21 20H3", recon: "M4 8h14l-3-3M20 16H6l3 3", zoom: "M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5",
  doc: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7", bulb: "M9 18h6M10 21h4M12 3a6 6 0 00-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0012 3z",
  coin: "M12 3a9 9 0 100 18 9 9 0 000-18zM14.5 9c-.4-.9-1.3-1.4-2.5-1.4-1.6 0-2.6.8-2.6 1.9 0 2.6 5.2 1.4 5.2 4.1 0 1.1-1.1 1.9-2.6 1.9-1.3 0-2.3-.6-2.6-1.5M12 6v1.6M12 16.4V18",
  list: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1", users: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M17 3.5a4 4 0 010 7.5M22 21a7 7 0 00-4-6.3",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", bag: "M5 8h14l-1 12H6zM9 8V6a3 3 0 016 0v2",
  img: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 8.5h.01", upload: "M12 16V4M7 9l5-5 5 5M4 20h16",
  link: "M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1", file: "M6 3h9l4 4v14H6zM14 3v5h5",
  rpt: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3", slides: "M3 4h18v12H3zM12 16v4M8 20h8",
  ai: "M12 3l1.8 4.6L18 9l-4.2 1.6L12 15l-1.8-4.4L6 9l4.2-1.4zM18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5", menu: "M4 6h16M4 12h16M4 18h16",
  gear: "M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 15H3a2 2 0 010-4h.1A1.7 1.7 0 004.6 9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 0010 5V3a2 2 0 014 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1A1.7 1.7 0 0021 9h.1a2 2 0 010 4H21a1.7 1.7 0 00-1.6 2z",
  lock: "M6 11h12v10H6zM8 11V8a4 4 0 018 0v3", car: "M3 17v-4l2.2-5.2A2 2 0 017 6.5h10a2 2 0 011.8 1.3L21 13v4H3zM3 13h18M6.5 17v2M17.5 17v2M7 14.8h.01M17 14.8h.01", x: "M6 6l12 12M18 6L6 18", grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0", arrow: "M5 12h14M13 6l6 6-6 6", cash: "M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5zM6 10v4M18 10v4"
};
const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ICONS.file}"/></svg>`;

/* ---------- ธนาคาร (ชื่อย่อ + สีประจำธนาคาร) ---------- */
const BANKS = {
  KBANK: ["กสิกรไทย", "#138F2D"], SCB: ["ไทยพาณิชย์", "#4E2E7F"], BBL: ["กรุงเทพ", "#1E4598"], KTB: ["กรุงไทย", "#1BA5E1"],
  BAY: ["กรุงศรีฯ", "#FEC43B", "#3B2A00"], TTB: ["ทีทีบี", "#0050F0"], GSB: ["ออมสิน", "#EB198D"], BAAC: ["ธ.ก.ส.", "#4B9B37"],
  UOB: ["ยูโอบี", "#0B3979"], CIMB: ["ซีไอเอ็มบี", "#7E2F36"], KKP: ["เกียรตินาคินภัทร", "#635F98"], LHB: ["แลนด์ แอนด์ เฮ้าส์", "#6D6E71"], TISCO: ["ทิสโก้", "#12549F"], GHB: ["อาคารสงเคราะห์", "#F57D23"], PROMPTPAY: ["พร้อมเพย์", "#003D6A"]
};
const bankName = (c) => (BANKS[c] || [c || "-"])[0];
const bankChip = (c) => { const b = BANKS[c] || [c || "?", "#5B6B7F"]; return `<span class="bank" style="background:${b[1]};color:${b[2] || "#fff"}" title="${esc(b[0])}">${esc(c || "?")}</span>`; };

/* ---------- เข้ารหัส / ถอดรหัส (รูปแบบ CIB1 = "CIB1" + salt16 + iv12 + AES-GCM(gzip(JSON))) ---------- */
const ITER = 600000;
async function deriveKey(pass, salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}
async function fetchEnc(url) {
  const r = await fetch(url + (url.includes("?") ? "&" : "?") + "t=" + Date.now(), { cache: "no-store" });
  if (!r.ok) throw new Error("โหลดไฟล์ข้อมูลไม่ได้ (" + r.status + ")");
  return parseEnc(new Uint8Array(await r.arrayBuffer()));
}
function parseEnc(b) {
  /* รองรับไฟล์เดียวกันที่แปลงเป็นข้อความ base64 (ขึ้นต้น "Q0lC" = "CIB") สำหรับโฮสต์ที่ไม่รับไฟล์ไบนารี */
  if (String.fromCharCode(...b.slice(0, 4)) === "Q0lC") { const s = atob(new TextDecoder().decode(b).replace(/\s+/g, "")); b = Uint8Array.from(s, (c) => c.charCodeAt(0)); }
  if (String.fromCharCode(...b.slice(0, 4)) !== "CIB1") throw new Error("รูปแบบไฟล์ข้อมูลไม่ถูกต้อง");
  return { salt: b.slice(4, 20), iv: b.slice(20, 32), ct: b.slice(32) };
}
async function gunzipJSON(buf) { return JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text()); }
async function decryptJSON(key, f) { return gunzipJSON(await crypto.subtle.decrypt({ name: "AES-GCM", iv: f.iv }, key, f.ct)); }
/* ไฟล์เข้ารหัสอื่นของคดี (ภาพ เอกสาร) ใช้กุญแจเดียวกัน : loadEnc("img/001.enc") -> ArrayBuffer */
async function loadEnc(url) { if (!KEY) throw new Error("ยังไม่ได้เข้าระบบ"); const f = await fetchEnc(url); return crypto.subtle.decrypt({ name: "AES-GCM", iv: f.iv }, KEY, f.ct); }

async function unlock(pass, keyObj) {
  const f = await fetchEnc(CFG.dataFile);
  const k = keyObj || await deriveKey(pass, f.salt);
  DB = await decryptJSON(k, f);          // รหัสผิด = AES-GCM โยน error ตรงนี้
  KEY = k;
  if (!keyObj) { try { SS.set("cib_k", btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("raw", k))))); } catch (e) { } }
}
async function keyFromRaw(raw) { return crypto.subtle.importKey("raw", raw, "AES-GCM", true, ["encrypt", "decrypt"]); }

/* จดจำในเครื่อง = เก็บกุญแจ (ไม่ใช่รหัสผ่าน) ใน IndexedDB แบบดึงค่าออกไม่ได้ พร้อมวันหมดอายุ */
const REM = {
  op(mode, fn) { return new Promise((res) => { try { const q = indexedDB.open("cib_rem", 1); q.onupgradeneeded = () => q.result.createObjectStore("k"); q.onerror = () => res(null); q.onsuccess = () => { const db = q.result; const tx = db.transaction("k", mode); const r = fn(tx.objectStore("k")); tx.oncomplete = () => { db.close(); res(r && "result" in r ? r.result : null); }; tx.onerror = () => { db.close(); res(null); }; }; } catch (e) { res(null); } }); },
  async save(raw) { const k = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]); await this.op("readwrite", (s) => s.put({ k, exp: Date.now() + CFG.rememberDays * 864e5 }, "key" + NS)); LS.set("cib_rem_until", Date.now() + CFG.rememberDays * 864e5); },
  async load() { const v = await this.op("readonly", (s) => s.get("key" + NS)); if (!v) return null; if (v.exp < Date.now()) { await this.clear(); return null; } return v.k; },
  async clear() { await this.op("readwrite", (s) => s.delete("key" + NS)); LS.del("cib_rem_until"); }
};

/* ระบบเฝ้าเว็บ : แจ้ง "รหัสผิด / เข้าสำเร็จ" ไปที่ Apps Script (config.guardUrl) — ไม่ส่งรหัสที่พิมพ์ ; อุปกรณ์ = รหัสสุ่มประจำเบราว์เซอร์ */
function guardDev() { let d = LS.get("cib_dev"); if (!d) { d = Math.random().toString(36).slice(2, 12); LS.set("cib_dev", d); } return d; }
function guardPing(t) {
  if (!CFG.guardUrl || !navigator.sendBeacon) return;
  try { const f = new FormData(); f.append("action", "ping"); f.append("t", t); f.append("dev", guardDev()); f.append("ua", navigator.userAgent.slice(0, 160)); navigator.sendBeacon(CFG.guardUrl, f); } catch (e) { }
}

/* ---------- เตรียมข้อมูลหลังถอดรหัส ---------- */
function prep() {
  const d = DB;
  ["persons", "accounts", "tx", "events", "charges", "rel", "wit", "issues", "plan", "meet", "defences", "recs", "files", "links", "reg", "assets", "search"].forEach((k) => { if (!Array.isArray(d[k])) d[k] = []; });
  d.rpt = d.rpt || {};
  d.content = d.content || {}; d.brief = d.brief || {};
  d.P = new Map(d.persons.map((p) => [p.id, p]));
  d.A = new Map(d.accounts.map((a) => [a.id, a]));
  d.AN = new Map(d.accounts.map((a) => [String(a.no || "").replace(/\D/g, ""), a]));
  d.tx.sort((a, b) => (a.dt < b.dt ? -1 : a.dt > b.dt ? 1 : 0));
  d.T = new Map(d.tx.map((t) => [t.id, t]));
  d.tx.forEach((t) => { delete t._cp; });
  /* สีประจำตัวรายคน : ผู้ต้องหาได้สีเข้มชุดแรกก่อน ใช้ทุกหน้า ทุกชาร์ต (เก็บใน p.color ได้ถ้าต้องการกำหนดเอง) */
  const ord = [...d.persons].sort((a, b) => (a.role === "ผู้ต้องหา" ? 0 : 1) - (b.role === "ผู้ต้องหา" ? 0 : 1));
  ord.forEach((p, i) => { if (!p.color) p.color = PER_COLORS[i % PER_COLORS.length]; });
  d.NK = new Map(); d.persons.forEach((p) => [p.name, ...(p.alias || [])].forEach((n) => { const k = nameKey(n); if (k) d.NK.set(k, p.id); }));
  d.lo = d.tx.length ? d.tx[0].dt.slice(0, 10) : ""; d.hi = d.tx.length ? d.tx[d.tx.length - 1].dt.slice(0, 10) : "";
  d.accounts.forEach((a) => { a._in = 0; a._out = 0; a._n = 0; a._ni = 0; a._no = 0; });
  for (const t of d.tx) {
    const a = d.A.get(t.acc); if (!a) continue;
    a._n++; if (t.amt >= 0) { a._in += t.amt; a._ni++; } else { a._out -= t.amt; a._no++; }
    const c = t.cpNo ? d.AN.get(String(t.cpNo).replace(/\D/g, "")) : null; if (c) t._cp = c.id;   // คู่โอนที่เป็นบัญชีในคดี
  }
}
/* อักษรย่อชื่อ : ตัดคำนำหน้าและสระหน้า */
const initial = (n) => (String(n || "").replace(/^(นาย|นางสาว|นาง|น\.ส\.|บริษัท|ห้างหุ้นส่วน)\s*/, "").replace(/^[เแโใไ]/, "")[0]) || "?";
const PER_COLORS = ["#C62828", "#1565C0", "#6A1B9A", "#E65100", "#00838F", "#AD1457", "#2E7D32", "#4E342E", "#283593", "#9E7C00", "#5D4037", "#00695C"];
const perColor = (id) => ((DB && DB.P.get(id)) || {}).color || "#5B6B7F";
const perDot = (id) => `<i class="pdot" style="background:${perColor(id)}"></i>`;
/* ชื่อเทียบได้ : ตัดคำนำหน้า (ไทย/อังกฤษ) ช่องว่าง จุด แล้วเป็นตัวพิมพ์เล็ก */
const TITLES = /^(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|เด็กชาย|เด็กหญิง|บริษัท|บจก\.|หจก\.|ห้างหุ้นส่วนจำกัด|mr\.?|mrs\.?|ms\.?|miss|mstr\.?)\s*/i;
function nameKey(n) { n = String(n || "").trim().toLowerCase(); let o; do { o = n; n = n.replace(TITLES, ""); } while (n !== o); return n.replace(/จำกัด|\(มหาชน\)|co\.?,?\s*ltd\.?/g, "").replace(/[\s.,'"()\-]+/g, " ").trim(); }
/* ชื่อคู่โอนนี้น่าจะเป็นบุคคลใดในคดี : ตรงทั้งชื่อ หรือชื่อตรง + นามสกุลย่อ (WEERAPOL S.) */
function matchPerson(name) {
  const k = nameKey(name); if (!k || !DB) return null; if (DB.NK.has(k)) return { id: DB.NK.get(k), how: "ชื่อตรงกัน" };
  const [f, l] = k.split(" "); if (!f || f.length < 3) return null;
  for (const [kk, id] of DB.NK) { const [f2, l2] = kk.split(" "); if (f2 === f && l && l2 && (l2.startsWith(l) || l.startsWith(l2))) return { id, how: "ชื่อตรง นามสกุลย่อ" }; }
  return null;
}
/* บุคคลที่อาจมีบัญชีซ่อน (ไม่นับพยาน / ผู้เสียหาย ซึ่งโอนเงินเข้ามาในฐานะผู้บริจาค) */
const suspectish = (id) => { const p = DB && DB.P.get(id); return !!p && !/พยาน|ผู้เสียหาย/.test(p.role || ""); };
const accLabel = (a) => a ? `${bankName(a.bank)} ${a.no}` : "-";
const ownerOf = (a) => (a && a.owner && DB.P.get(a.owner)) || null;
const accName = (a) => a ? (a.name || (ownerOf(a) || {}).name || "") : "";

/* ---------- ลงทะเบียนหน้า / เปลี่ยนหน้า ---------- */
function reg(id, page) { PAGES[id] = page; }
const menuOf = (id) => MENUS.find((m) => m[0] === id);
function go(id, opt, noPush) {
  document.body.classList.remove("bx-fs"); if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { } }
  if (!menuOf(id)) id = "home";
  TAB = id; const m = menuOf(id);
  $("#pageTitle").textContent = m[1]; document.title = m[1] + " · " + (DB && DB.case ? DB.case : CFG.appName);
  $$("[data-tab]").forEach((b) => (b.dataset.tab === id ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  /* เก็บสถานะหน้าย่อย (เช่น หน้าบุคคล) ใน history ให้ปุ่มย้อนกลับของเบราว์เซอร์ทำงาน ; URL มีแค่ #ชื่อเมนู */
  const o = opt && Object.keys(opt).length ? opt : null;
  if (!noPush && (location.hash.slice(1) !== id || o || (history.state && history.state.o))) history.pushState({ t: id, o }, "", "#" + id);
  $$(".ov").forEach((o) => (o.hidden = true));
  const el = $("#main"); el.innerHTML = ""; el.onclick = null;
  try { (PAGES[id] || { render: soonPage }).render(el, opt || {}, m); }
  catch (e) { console.error(e); el.innerHTML = `<div class="card empty">หน้านี้แสดงผลไม่ได้ : ${esc(e.message)}</div>`; }
  $("#app").classList.remove("nav-open"); $("#scrim").hidden = true;
  scrollTo(0, 0); el.focus({ preventScroll: true });
}
function soonPage(el, opt, m) {
  const done = MENUS.filter((x) => PAGES[x[0]]).length;
  el.innerHTML = `<div class="grid">
    <div class="soonhd"><div class="sic">${ic(m[2], 34)}</div><div><h1>${esc(m[1])}</h1><p>เมนูนี้อยู่ในแผนสร้างลำดับที่ ${m[4]} จาก ${MENUS.length - 1} · สร้างแล้ว ${done} เมนู</p></div></div>
    <div class="card"><h2>ความสามารถที่จะมีในเมนูนี้</h2><ul class="feat">${m[5].map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>
  </div>`;
}

/* ---------- โครงแอป ---------- */
function shellInit() {
  $("#menuBtn").innerHTML = ic("menu"); $("#lockBtn").innerHTML = ic("lock"); $("#prefBtn").innerHTML = ic("gear");
  $$(".ic-s").forEach((e) => (e.innerHTML = ic("search", 18))); $$(".xbtn").forEach((e) => (e.innerHTML = ic("x")));
  $("#tabs").innerHTML = GROUPS.map(([g, ids]) => `<div class="ng">${g ? `<span>${esc(g)}</span>` : ""}${ids.map((id) => { const m = menuOf(id); return `<button type="button" class="nt${PAGES[id] ? "" : " dim"}" data-tab="${id}" title="${PAGES[id] ? "" : "อยู่ในแผนสร้าง"}">${ic(m[2], 20)}<span>${esc(m[1])}</span>${PAGES[id] ? "" : `<span class="soon" aria-label="อยู่ในแผนสร้าง"></span>`}</button>`; }).join("")}</div>`).join("");
  $("#bnav").innerHTML = [["home", "หน้าแรก", "home"], ["ana", "เส้นเงิน", "flow"], ["acct", "บัญชี/บุคคล", "bank"], ["iss", "ประเด็น", "zoom"], ["_menu", "เมนูทั้งหมด", "grid"]]
    .map(([id, l, i]) => `<button type="button" ${id === "_menu" ? 'id="bMenu"' : `data-tab="${id}"`}>${ic(i)}<span>${l}</span></button>`).join("");
  document.addEventListener("click", (e) => {
    const ex = e.target.closest("[data-edexp]"); if (ex) { e.preventDefault(); const k = ex.dataset.edexp; copyText(JSON.stringify({ kind: k, changes: EDITS.get(k), from: guardDev(), at: todayStr() }, null, 1), "คัดลอกการแก้ไขแล้ว ส่งให้ผู้ดูแลระบบรวมเข้าไฟล์ข้อมูล"); return; }
    const cl = e.target.closest("[data-edclr]"); if (cl) { e.preventDefault(); const k = cl.dataset.edclr; openModal("ล้างการแก้ไขในเครื่องนี้", `<p>การแก้ไข ${EDITS.count(k)} รายการในเครื่องนี้จะหายไป และกลับไปใช้ค่าจากไฟล์ข้อมูล ควรกด “คัดลอกส่งผู้ดูแล” ก่อน</p><div class="pact"><button type="button" class="btn red" id="edClr2">ล้างการแก้ไข</button><button type="button" class="btn" data-close>ยกเลิก</button></div>`); $("#edClr2").onclick = () => { EDITS.clear(k); closeModal(); go(TAB, (history.state && history.state.o) || null, true); toast("ล้างแล้ว"); }; return; }
    const wi = e.target.closest("[data-wit]"); if (wi) { e.preventDefault(); e.stopPropagation(); closeModal(); go("wit", { read: wi.dataset.wit }); return; }
    const dr = e.target.closest("[data-draft]"); if (dr) { e.preventDefault(); e.stopPropagation(); closeModal(); go("wit", { draft: dr.dataset.draft }); return; }
    const lt = e.target.closest("[data-lot]"); if (lt) { e.preventDefault(); closeModal(); go("ana", { lot: lt.dataset.lot }); return; }
    const an = e.target.closest("[data-ana]"); if (an) { e.preventDefault(); closeModal(); go("ana", { accs: an.dataset.ana.split(",") }); return; }
    const op = e.target.closest("[data-open-per],[data-open-acc]"); if (op) { e.preventDefault(); closeModal(); go("acct", op.dataset.openPer ? { per: op.dataset.openPer } : { acc: op.dataset.openAcc }); return; }
    const t = e.target.closest("[data-tab]"); if (t) { e.preventDefault(); go(t.dataset.tab); return; }
    const a = e.target.closest("[data-acc]"); if (a) { e.preventDefault(); showAccount(a.dataset.acc); return; }
    const p = e.target.closest("[data-per]"); if (p) { e.preventDefault(); showPerson(p.dataset.per); return; }
    const x = e.target.closest("[data-txid]"); if (x) { e.preventDefault(); showTx(x.dataset.txid); return; }
    if (e.target.closest("[data-close]") || e.target.classList.contains("ov")) closeOv(e.target.closest(".ov"));
  });
  const openNav = () => { $("#app").classList.add("nav-open"); $("#scrim").hidden = false; };
  $("#menuBtn").onclick = openNav; $("#bMenu").onclick = openNav;
  $("#scrim").onclick = () => { $("#app").classList.remove("nav-open"); $("#scrim").hidden = true; };
  $("#searchBtn").onclick = openSearch; $("#prefBtn").onclick = openPrefs; $("#lockBtn").onclick = () => lock();
  addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    else if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && $("#login").hidden) { e.preventDefault(); openSearch(); }
    else if (e.key === "Escape") { const o = $$(".ov").find((x) => !x.hidden); if (o) closeOv(o); }
  });
  addEventListener("popstate", (e) => { if (DB) go(location.hash.slice(1) || "home", (e.state && e.state.o) || null, true); });
  addEventListener("hashchange", () => { if (DB && location.hash.slice(1) !== TAB) go(location.hash.slice(1) || "home", null, true); });
}

/* ---------- หน้าต่าง / แจ้งเตือน ---------- */
let lastFocus = null;
function openOv(el) { lastFocus = document.activeElement; el.hidden = false; }
function closeOv(el) { if (!el) return; el.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
function openModal(title, html, cls) { $("#modal .mbox").className = "mbox" + (cls ? " " + cls : ""); $("#mTitle").textContent = title; $("#mBody").innerHTML = html; openOv($("#modal")); $("#modal .xbtn").focus(); }
const closeModal = () => closeOv($("#modal"));
let toastT = 0;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600); }

/* ---------- ดูเร็ว : บัญชี / บุคคล / รายการ (ทุกหน้าเรียกใช้ได้ด้วย data-acc / data-per / data-txid) ---------- */
function txRow(t, showAcc) {
  const a = DB.A.get(t.acc), cp = t._cp ? DB.A.get(t._cp) : null;
  const who = cp ? `<a href="#" data-acc="${cp.id}">${esc(accName(cp))}</a>` : esc(t.cpName || (t.loc ? t.loc : ""));
  return `<tr class="click" data-txid="${esc(t.id)}"><td class="num">${dtTh(t.dt)}</td>${showAcc ? `<td>${bankChip(a && a.bank)} ${esc(accName(a))}</td>` : ""}<td>${esc(t.ch)}</td><td>${who}${t.desc ? `<br><small class="muted">${esc(t.desc)}</small>` : ""}</td><td class="r num ${t.amt < 0 ? "out" : "in"}">${t.amt < 0 ? "−" : "+"}${fmtB(Math.abs(t.amt))}</td></tr>`;
}
function txTable(list, showAcc, more) {
  if (!list.length) return `<div class="empty">ไม่มีรายการ</div>`;
  return `<div class="scroll"><table class="tbl stack"><thead><tr><th>วันเวลา</th>${showAcc ? "<th>บัญชี</th>" : ""}<th>ช่องทาง</th><th>คู่รายการ</th><th class="r">จำนวนเงิน</th></tr></thead><tbody>${list.map((t) => txRow(t, showAcc)).join("")}</tbody></table></div>${more ? `<p class="muted" style="margin:10px 0 0;font-size:.85rem">${esc(more)}</p>` : ""}`;
}
function kv(rows) { return `<table class="tbl"><tbody>${rows.filter((r) => r[1] !== "" && r[1] != null).map(([k, v]) => `<tr><th style="width:34%">${esc(k)}</th><td>${v}</td></tr>`).join("")}</tbody></table>`; }
function showAccount(id) {
  const a = DB.A.get(id); if (!a) return toast("ไม่พบบัญชี");
  const o = ownerOf(a), L = DB.tx.filter((t) => t.acc === id), M = DB.tx.filter((t) => t._cp === id && t.acc !== id);
  openModal(`${bankName(a.bank)} ${a.no}`, `<p style="margin:0 0 12px;display:flex;flex-wrap:wrap;gap:8px"><button type="button" class="btn pri" data-open-acc="${a.id}">เปิดหน้าบัญชี</button>${a.stm ? `<button type="button" class="btn" data-ana="${a.id}">วิเคราะห์เส้นเงินบัญชีนี้</button>` : ""}</p>${kv([["ชื่อบัญชี", esc(accName(a))], ["เจ้าของ", o ? `${perDot(o.id)}<a href="#" data-per="${o.id}">${esc(o.name)}</a>` : "ไม่ทราบ / นอกคดี"], ["ธนาคาร", `${bankChip(a.bank)} ${esc(bankName(a.bank))}`], ["กลุ่ม", esc(a.group || "")], ["statement", a.stm ? "มีแล้ว" : "ยังไม่มี"],
    ["เงินเข้า", a.stm ? `<b class="in num">${fmtB(a._in)}</b> · ${fmt0(a._ni)} รายการ` : ""], ["เงินออก", a.stm ? `<b class="out num">${fmtB(a._out)}</b> · ${fmt0(a._no)} รายการ` : ""],
    ["ปรากฏใน statement บัญชีอื่น", M.length ? `${fmt0(M.length)} รายการ` : ""], ["หมายเหตุ", esc(a.note || "")]])}
    <h3 style="margin:18px 0 8px;font-size:1rem">${L.length ? "รายการล่าสุด" : "รายการที่บัญชีอื่นโอนมา / รับจากบัญชีนี้"}</h3>${txTable((L.length ? L : M).slice(-15).reverse(), !L.length, (L.length || M.length) > 15 ? `แสดง 15 จาก ${fmt0(L.length || M.length)} รายการ — ดูทั้งหมดในเมนูวิเคราะห์เส้นเงิน` : "")}`);
}
function showPerson(id) {
  const p = DB.P.get(id); if (!p) return toast("ไม่พบบุคคล");
  const acs = DB.accounts.filter((a) => a.owner === id), ch = DB.charges.filter((c) => c.person === id);
  openModal(p.name, `<p style="margin:0 0 12px"><button type="button" class="btn pri" data-open-per="${p.id}">เปิดหน้าบุคคล</button></p>${kv([["บทบาท", esc(p.role || "")], ["รายละเอียด", esc(p.note || "")], ["ข้อหา", ch.map((c) => `${esc(c.charge)} <small class="muted">(${esc(c.law)} · ${esc(c.status)})</small>`).join("<br>")]])}
    <h3 style="margin:18px 0 8px;font-size:1rem">บัญชีในชื่อ ${fmt0(acs.length)} บัญชี</h3>
    ${acs.length ? `<div class="scroll"><table class="tbl stack"><thead><tr><th>บัญชี</th><th>กลุ่ม</th><th class="r">เงินเข้า</th><th class="r">เงินออก</th></tr></thead><tbody>${acs.map((a) => `<tr class="click" data-acc="${a.id}"><td>${bankChip(a.bank)} ${esc(a.no)}</td><td>${esc(a.group || "")}</td><td class="r num in">${a.stm ? fmtB(a._in) : "—"}</td><td class="r num out">${a.stm ? fmtB(a._out) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">ไม่มีบัญชีในชื่อบุคคลนี้</div>`}`);
}
function showTx(id) {
  const t = DB.T.get(id); if (!t) return;
  const a = DB.A.get(t.acc), cp = t._cp ? DB.A.get(t._cp) : null;
  openModal("รายการเดินบัญชี", (t.amt > 0 && a.stm ? `<p style="margin:0 0 12px"><button type="button" class="btn pri" data-lot="${esc(t.id)}">ไล่ก้อนเงินนี้ว่าไปที่ไหนต่อ</button></p>` : "") + kv([["วันเวลา", dtTh(t.dt)], ["บัญชี", `<a href="#" data-acc="${a.id}">${bankChip(a.bank)} ${esc(a.no)} ${esc(accName(a))}</a>`], ["ช่องทาง", esc(t.ch)],
    ["จำนวนเงิน", `<b class="num ${t.amt < 0 ? "out" : "in"}">${t.amt < 0 ? "−" : "+"}${fmtB(Math.abs(t.amt))} บาท</b>`], ["ยอดคงเหลือ", t.bal != null ? fmtB(t.bal) : ""],
    ["คู่รายการ", cp ? `<a href="#" data-acc="${cp.id}">${bankChip(cp.bank)} ${esc(cp.no)} ${esc(accName(cp))}</a>` : [t.cpBank ? bankChip(t.cpBank) : "", esc(t.cpNo || ""), esc(t.cpName || "")].filter(Boolean).join(" ")],
    ["สถานที่", esc(t.loc || "")], ["รายละเอียด", esc(t.desc || "")], ["รหัสรายการ", esc(t.id)]]));
}

/* ---------- ค้นหา (Ctrl K) ---------- */
let QI = [], QSel = 0;
function openSearch() { if (!DB) return; openOv($("#searchPane")); const q = $("#q"); q.value = ""; renderQ(""); q.focus(); }
function searchInit() {
  const q = $("#q");
  q.addEventListener("input", () => renderQ(q.value));
  q.addEventListener("keydown", (e) => {
    const it = $$("#qres .qi"); if (!it.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); QSel = (QSel + (e.key === "ArrowDown" ? 1 : -1) + it.length) % it.length; it.forEach((x, i) => x.classList.toggle("sel", i === QSel)); it[QSel].scrollIntoView({ block: "nearest" }); }
    else if (e.key === "Enter") { e.preventDefault(); it[QSel].click(); }
  });
  $("#qres").addEventListener("click", (e) => { const b = e.target.closest(".qi"); if (!b) return; closeOv($("#searchPane")); const [k, v] = b.dataset.go.split(":"); if (k === "tab") go(v); else if (k === "acc") showAccount(v); else if (k === "per") showPerson(v); else if (k === "tx") showTx(v); });
}
function hl(s, q) { s = String(s || ""); if (!q) return esc(s); const i = s.toLowerCase().indexOf(q); return i < 0 ? esc(s) : esc(s.slice(0, i)) + "<mark>" + esc(s.slice(i, i + q.length)) + "</mark>" + esc(s.slice(i + q.length)); }
function renderQ(raw) {
  const q = raw.trim().toLowerCase(), dg = q.replace(/[^\d]/g, ""), num = /^[\d,.\s]+$/.test(q) ? parseFloat(q.replace(/[,\s]/g, "")) : NaN;
  const out = [], item = (go, icon, main, sub, amt) => `<button type="button" class="qi" data-go="${go}">${ic(icon, 20)}<span class="qm"><span>${main}</span>${sub ? `<small>${sub}</small>` : ""}</span>${amt || ""}</button>`;
  const M = MENUS.filter((m) => !q || m[1].toLowerCase().includes(q) || m[5].some((f) => f.toLowerCase().includes(q))).slice(0, q ? 6 : 8);
  if (M.length) out.push(`<div class="qg">เมนู</div>` + M.map((m) => item("tab:" + m[0], m[2], hl(m[1], q), PAGES[m[0]] ? "" : "อยู่ในแผนสร้าง")).join(""));
  if (q) {
    const P = DB.persons.filter((p) => (p.name + " " + (p.role || "") + " " + (p.note || "")).toLowerCase().includes(q)).slice(0, 6);
    if (P.length) out.push(`<div class="qg">บุคคล</div>` + P.map((p) => item("per:" + p.id, "user", hl(p.name, q), esc(p.role || ""))).join(""));
    const A = DB.accounts.filter((a) => (dg.length >= 3 && String(a.no).replace(/\D/g, "").includes(dg)) || (accName(a) + " " + a.bank + " " + bankName(a.bank) + " " + (a.group || "")).toLowerCase().includes(q)).slice(0, 8);
    if (A.length) out.push(`<div class="qg">บัญชี</div>` + A.map((a) => item("acc:" + a.id, "bank", `${hl(a.no, dg.length >= 3 ? "" : q)} · ${hl(accName(a), q)}`, `${esc(bankName(a.bank))} · ${esc(a.group || "")}`)).join(""));
    const T = DB.tx.filter((t) => (!isNaN(num) && num >= 100 && Math.abs(Math.abs(t.amt) - num) < .005) || (q.length >= 2 && ((t.cpName || "") + " " + (t.desc || "") + " " + (t.loc || "")).toLowerCase().includes(q)) || (dg.length >= 4 && String(t.cpNo || "").replace(/\D/g, "").includes(dg)));
    if (T.length) out.push(`<div class="qg">รายการเดินบัญชี ${T.length > 12 ? `(แสดง 12 จาก ${fmt0(T.length)})` : ""}</div>` + T.slice(-12).reverse().map((t) => { const a = DB.A.get(t.acc); return item("tx:" + t.id, "cash", `${hl(t.cpName || t.loc || t.ch, q)}`, `${dtTh(t.dt)} · ${esc(accLabel(a))}`, `<span class="qa num ${t.amt < 0 ? "out" : "in"}">${t.amt < 0 ? "−" : "+"}${fmtB(Math.abs(t.amt))}</span>`); }).join(""));
  }
  $("#qres").innerHTML = out.join("") || `<div class="empty">ไม่พบ “${esc(raw)}”</div>`;
  QSel = 0; const f = $("#qres .qi"); if (f) f.classList.add("sel");
}

/* ---------- ตั้งค่า · ล็อก · ออกจากระบบ ---------- */
const PREF = Object.assign({ font: 16, idle: CFG.idleLockMin, theme: "light" }, LS.get("cib_prefs", {}));
function applyTheme() { const r = document.documentElement; if (PREF.theme === "auto") delete r.dataset.theme; else r.dataset.theme = PREF.theme || "light"; }
applyTheme();
function applyPrefs() { document.documentElement.style.setProperty("--fs", PREF.font + "px"); applyTheme(); idleArm(); }
function openPrefs() {
  $("#pfFont").value = String(PREF.font); $("#pfTheme").value = PREF.theme || "light"; $("#pfIdle").value = String(PREF.idle);
  const u = LS.get("cib_rem_until"); $("#pfRem").textContent = u && u > Date.now() ? "จดจำรหัสถึง " + new Date(u).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit" }) : "ไม่ได้จดจำรหัส";
  $("#pfVer").textContent = `รุ่นระบบ ${APP_VER} · ข้อมูล ณ ${dtTh(DB.made || "")}`;
  openOv($("#prefs"));
}
function prefsInit() {
  $("#pfTheme").onchange = (e) => { PREF.theme = e.target.value; LS.set("cib_prefs", PREF); applyTheme(); };
  $("#pfFont").onchange = (e) => { PREF.font = +e.target.value; LS.set("cib_prefs", PREF); applyPrefs(); };
  $("#pfIdle").onchange = (e) => { PREF.idle = +e.target.value; LS.set("cib_prefs", PREF); applyPrefs(); toast("บันทึกแล้ว"); };
  $("#pfLock").onclick = () => { closeOv($("#prefs")); lock(); };
  $("#pfOut").onclick = async () => { closeOv($("#prefs")); await REM.clear(); lock("ออกจากระบบแล้ว และลบรหัสที่จดจำในเครื่องนี้"); };
}
let idleT = 0;
function idleArm() { clearTimeout(idleT); if (DB && PREF.idle > 0) idleT = setTimeout(() => lock("ล็อกอัตโนมัติเพราะไม่ได้ใช้งาน " + PREF.idle + " นาที"), PREF.idle * 60000); }
["pointerdown", "keydown", "scroll", "touchstart"].forEach((e) => addEventListener(e, () => { if (DB) idleArm(); }, { passive: true }));
/* ล็อก = ล้างข้อมูลและกุญแจออกจากหน่วยความจำ ; ต้องพิมพ์รหัสใหม่ (แม้เครื่องจะจดจำรหัสไว้) จนกว่าจะปิดแท็บ */
function lock(msg) {
  KEY = null; DB = null; clearTimeout(idleT); SS.del("cib_k"); SS.del("cib_ai_ok"); SS.set("cib_locked", "1"); window.dispatchEvent(new Event("cib-lock"));
  $$(".ov").forEach((o) => (o.hidden = true)); $("#main").innerHTML = ""; $("#app").hidden = true; $("#login").hidden = false;
  const m = $("#loginMsg"); m.textContent = msg || "ล็อกหน้าจอแล้ว"; m.className = "lmsg ok"; $("#pw").value = ""; $("#pw").focus();
}

/* ตารางแบบซ้อนบนมือถือ : ใส่ชื่อคอลัมน์ให้แต่ละช่องอัตโนมัติ */
new MutationObserver(() => { for (const c of document.querySelectorAll(".stack td:not([data-l])")) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; const h = c.closest("table").tHead; c.dataset.l = (h && h.rows[0].cells[i] && h.rows[0].cells[i].textContent) || ""; } }).observe(document.documentElement, { childList: true, subtree: true });

/* ---------- เอกสาร : ดาวน์โหลดเป็น Word (.doc ที่ Word เปิดได้) / พิมพ์เฉพาะกระดาษ / วันที่ไทยวันนี้ ---------- */
const thToday = () => { const d = new Date(); return `${d.getDate()} ${TH_MF[d.getMonth()]} ${d.getFullYear() + 543}`; };
function downloadDoc(name, inner) {
  const css = `body{font-family:"TH Sarabun New","Sarabun",serif;font-size:16pt;line-height:1.35}h1{font-size:20pt;text-align:center;margin:0}h2{font-size:17pt;margin:14pt 0 4pt}p.c{text-align:center;margin:0}table{border-collapse:collapse;width:100%}th,td{border:1px solid #000;padding:2pt 4pt;font-size:14pt;vertical-align:top;text-align:left}td.r,th.r{text-align:right}.note{font-size:14pt}.sig{text-align:right;margin-top:30pt}`;
  const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${css}</style></head><body>${inner}</body></html>`;
  const u = URL.createObjectURL(new Blob(["\ufeff" + html], { type: "application/msword" })), a = document.createElement("a");
  a.href = u; a.download = `${name} ${todayStr()}.doc`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("ดาวน์โหลดเอกสารแล้ว (ถ้าไม่ขึ้น ให้เปิดจากเว็บของหน่วยงาน)");
}
function printPaper() { document.body.classList.add("rp-print"); try { window.print(); } catch (e) { } setTimeout(() => document.body.classList.remove("rp-print"), 800); }
async function copyText(t, msg) { try { await navigator.clipboard.writeText(t); toast(msg || "คัดลอกแล้ว"); } catch (e) { toast("คัดลอกไม่ได้ในเบราว์เซอร์นี้"); } }

/* ---------- แก้ไขในเครื่อง : ทีมแก้/เพิ่มข้อมูลในเว็บได้ เก็บใน localStorage แยกตามหมวด แล้วคัดลอกส่งผู้ดูแลรวมเข้าไฟล์กลาง ----------
   EDITS.merge(หมวด, รายการจากไฟล์) = รายการที่รวมการแก้ไขแล้ว (มี _loc = แก้ในเครื่อง) */
const EDITS = {
  get(k) { return LS.get("cib_ed_" + k, {}) || {}; },
  put(k, id, v) { const m = this.get(k); m[id] = Object.assign({}, m[id], v, { _at: todayStr() }); LS.set("cib_ed_" + k, m); },
  add(k, obj) { const m = this.get(k), id = "loc" + Date.now().toString(36); m[id] = Object.assign({ id, _new: 1, _at: todayStr() }, obj); LS.set("cib_ed_" + k, m); return id; },
  clear(k) { LS.del("cib_ed_" + k); },
  count(k) { return Object.keys(this.get(k)).length; },
  merge(k, base) { const m = this.get(k), out = (base || []).map((x) => (m[x.id] ? Object.assign({}, x, m[x.id], { _loc: 1 }) : x)); Object.values(m).forEach((x) => { if (x._new && !out.some((b) => b.id === x.id)) out.push(Object.assign({}, x, { _loc: 1 })); }); return out.filter((x) => !x._del); },
  bar(k, what) { const n = this.count(k); return n ? `<div class="edbar"><span>แก้ไข${esc(what || "")}ในเครื่องนี้ <b>${n}</b> รายการ — ทีมอื่นยังไม่เห็นจนกว่าผู้ดูแลจะรวมเข้าไฟล์</span><button type="button" class="btn" data-edexp="${k}">คัดลอกส่งผู้ดูแล</button><button type="button" class="btn red" data-edclr="${k}">ล้าง</button></div>` : ""; }
};

/* ---------- ไฟล์เข้ารหัส (ภาพ เอกสาร) : กุญแจไฟล์ DB.fkey แยกจากรหัสผ่าน · รูปแบบ CIB1 + 16 ไบต์ + iv + AES-GCM ----------
   loadFile(f) -> Blob ; ไฟล์ .enc ที่โหลดไม่ได้ จะลองไฟล์ .txt (base64) ชื่อเดียวกัน (ใช้กับโฮสต์ที่ไม่รับไฟล์ไบนารี) */
let FKEY = null, FKEY_SRC = "";
async function fileKey() { if (!DB.fkey) throw new Error("ข้อมูลนี้ยังไม่มีกุญแจไฟล์"); if (FKEY && FKEY_SRC === DB.fkey) return FKEY; FKEY = await crypto.subtle.importKey("raw", Uint8Array.from(atob(DB.fkey), (c) => c.charCodeAt(0)), "AES-GCM", false, ["encrypt", "decrypt"]); FKEY_SRC = DB.fkey; return FKEY; }
const FILE_CACHE = new Map();
async function loadFile(f) {
  if (FILE_CACHE.has(f.id)) return FILE_CACHE.get(f.id);
  let e; try { e = await fetchEnc(f.path); } catch (er) { if (/\.enc$/.test(f.path)) e = await fetchEnc(f.path.replace(/\.enc$/, ".txt")); else throw er; }
  const b = new Blob([await crypto.subtle.decrypt({ name: "AES-GCM", iv: e.iv }, await fileKey(), e.ct)], { type: f.mime || "application/octet-stream" });
  if (FILE_CACHE.size > 30) FILE_CACHE.delete(FILE_CACHE.keys().next().value);
  FILE_CACHE.set(f.id, b); return b;
}
/* รูปบุคคล : ภาพย่อจาก DB.files (p.photo) ไม่มีก็ใช้อักษรย่อ */
function photoOf(p) { if (!p || !p.photo || !DB.files) return ""; const f = DB.files.find((x) => x.id === p.photo); return f && /^data:image\//.test(f.thumb || "") ? f.thumb : ""; }
function faceHTML(p, cls, style) { const u = photoOf(p); return u ? `<span class="${cls} hasph" style="${style || ""}"><img src="${u}" alt="" loading="lazy"></span>` : `<span class="${cls}" style="${style || ""}">${esc(initial(p.name))}</span>`; }

/* ---------- เก็บร่างงานในเครื่องแบบเข้ารหัส (กุญแจเดียวกับข้อมูลคดี) : รายงานที่แก้เอง สไลด์เพิ่มเอง ห้องสอบปากคำ API key ---------- */
const u8b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode(...u8.subarray(i, i + 32768)); return btoa(s); };
const b64u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const SEAL = {
  async put(k, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, KEY, new TextEncoder().encode(JSON.stringify(obj)))); LS.set("cib_s_" + k, u8b64(iv) + "." + u8b64(ct)); },
  async get(k, def) { const v = LS.get("cib_s_" + k); if (!v) return def; try { const [a, b] = v.split("."); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64u8(a) }, KEY, b64u8(b)))); } catch (e) { return def; } },
  del(k) { LS.del("cib_s_" + k); },
};
/* ตัวเลขไทย */
const thNum = (s) => String(s).replace(/[0-9]/g, (d) => "๐๑๒๓๔๕๖๗๘๙"[d]);

/* ---------- ข้อมูลหลักที่แก้ในเว็บ (เมนู ตั้งค่าคดี) : เก็บในเครื่องแบบเข้ารหัส ใส่ทับข้อมูลจากไฟล์ทุกครั้งที่เปิด จนกว่าจะออกไฟล์ข้อมูลใหม่
   C = { meta: { case, caseNo, unit, summary, brief:{}, rpt:{}, camp:[] }, col: { persons: { id: obj | {_del:1} }, accounts, charges, events, wit, assets, search, issues, rel } } */
const CORE_COLS = ["persons", "accounts", "charges", "events", "wit", "assets", "search", "issues", "rel"];
function ensureIds(d) { [["charges", "c"], ["events", "e"], ["rel", "r"]].forEach(([k, p]) => (d[k] || []).forEach((x, i) => { if (!x.id) x.id = p + (i + 1); })); }
function applyCore(d, C) {
  if (!C) return d; ensureIds(d);
  const M = C.meta || {};
  ["case", "caseNo", "unit", "summary"].forEach((k) => { if (M[k] != null) d[k] = M[k]; });
  if (M.brief) d.brief = Object.assign({}, d.brief, M.brief);
  if (M.rpt) d.rpt = Object.assign({}, d.rpt, M.rpt);
  if (M.camp) d.camp = M.camp;
  Object.entries(C.col || {}).forEach(([k, m]) => { if (!CORE_COLS.includes(k)) return; d[k] = d[k] || []; Object.entries(m).forEach(([id, x]) => { const i = d[k].findIndex((y) => y.id === id); if (x._del) { if (i >= 0) d[k].splice(i, 1); return; } const o = Object.assign({}, x, { id }); delete o._at; const n = i >= 0 ? Object.assign({}, d[k][i], o) : o; Object.keys(n).forEach((f) => { if (n[f] === null || n[f] === undefined) delete n[f]; }); if (i >= 0) d[k][i] = n; else d[k].push(n); }); });
  if (d.sample && C.meta && C.meta.case) delete d.sample;
  return d;
}
const CORE = {
  C: null,
  async load() { this.C = await SEAL.get("core", null); return this.C; },
  count() { const C = this.C || {}; return Object.values(C.col || {}).reduce((s, m) => s + Object.keys(m).length, 0) + (C.meta && Object.keys(C.meta).length ? 1 : 0); },
  async save() { await SEAL.put("core", this.C); },
  async clear() { this.C = null; SEAL.del("core"); },
  async set(col, id, obj) { this.C = this.C || { meta: {}, col: {} }; this.C.col[col] = this.C.col[col] || {}; this.C.col[col][id] = Object.assign({}, obj, { _at: todayStr() }); await this.save(); applyCore(DB, { col: { [col]: { [id]: obj } } }); reprep(); },
  async meta(o) { this.C = this.C || { meta: {}, col: {} }; this.C.meta = Object.assign({}, this.C.meta, o); await this.save(); applyCore(DB, { meta: o }); reprep(); },
};
/* คำนวณข้อมูลอนุพันธ์ใหม่ (แผนที่ ยอดบัญชี การนับกรรม) หลังแก้ข้อมูลหลัก */
function reprep() { DB = Object.assign({}, DB); prep(); const s = $("#sideCase"); if (s) { s.textContent = DB.case || "ข้อมูลคดี"; $("#sideUnit").textContent = DB.unit || ""; $("#caseTitle").textContent = (DB.case || "") + (DB.caseNo ? " · " + DB.caseNo : ""); $("#sampleBar").hidden = !DB.sample; } }
const newId = (arr, p) => p + (Math.max(0, ...(arr || []).map((x) => +String(x.id || "").replace(/\D/g, "") || 0)) + 1);
