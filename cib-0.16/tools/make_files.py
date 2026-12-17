#!/usr/bin/env python3
"""สร้างภาพ/เอกสารตัวอย่าง (สมมติทั้งหมด ไม่มีภาพบุคคลจริง) แล้วเข้ารหัสเป็น files/<id>.enc ด้วย "กุญแจไฟล์"
กุญแจไฟล์ (fkey) เป็นกุญแจสุ่มแยกจากรหัสผ่าน เก็บใน data.enc (ช่อง fkey) — เปลี่ยนรหัสผ่านได้โดยไฟล์ไม่เสีย
รูปแบบไฟล์ : b"CIB1" + 16 ไบต์ (สงวนไว้) + iv(12) + AES-256-GCM(fkey, ข้อมูลไฟล์)
ใช้ : python3 make_files.py ../data/sample.json ../files      (เพิ่ม files, fkey, รูปบุคคล ลงใน sample.json)
     python3 make_files.py add <ไฟล์ข้อมูล.json> <โฟลเดอร์ files> <ไฟล์ภาพ/เอกสาร> "<ชื่อเรื่อง>" <img|doc> "<หมวด>"   (เพิ่มไฟล์จริงจากคอมพิวเตอร์)"""
PREFIX = __import__("os").environ.get("FILES_PREFIX", "files/")  # โฟลเดอร์ไฟล์บนเว็บ เช่น files/demo/
import base64, io, json, mimetypes, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT = "/usr/share/fonts/opentype/tlwg/Loma.otf"
FONTB = "/usr/share/fonts/opentype/tlwg/Loma-Bold.otf"
f = lambda s, b=False: ImageFont.truetype(FONTB if b else FONT, s)


def seal(fkey: bytes, data: bytes) -> bytes:
    iv = os.urandom(12)
    return b"CIB1" + bytes(16) + iv + AESGCM(fkey).encrypt(iv, data, None)


def thumb(img: Image.Image) -> str:
    t = img.convert("RGB"); t.thumbnail((360, 360))
    b = io.BytesIO(); t.save(b, "JPEG", quality=70)
    return "data:image/jpeg;base64," + base64.b64encode(b.getvalue()).decode()


def jpg(img):
    b = io.BytesIO(); img.convert("RGB").save(b, "JPEG", quality=86); return b.getvalue()


def stamp(d, w, h):
    d.text((w - 16, h - 14), "ภาพสมมติเพื่อทดลองระบบ", font=f(18), fill=(150, 150, 150), anchor="rd")


# ---------- ภาพตัวอย่าง ----------
def post():
    W, H = 900, 1100; im = Image.new("RGB", (W, H), (240, 242, 245)); d = ImageDraw.Draw(im)
    d.rounded_rectangle((40, 40, W - 40, H - 60), 18, fill="white")
    d.ellipse((70, 70, 150, 150), fill=(46, 125, 50)); d.text((110, 110), "ม", font=f(44, True), fill="white", anchor="mm")
    d.text((170, 82), "มูลนิธิตัวอย่างเพื่อผู้ประสบภัย", font=f(32, True), fill=(20, 20, 20)); d.text((170, 124), "5 มีนาคม 2569 · สาธารณะ", font=f(22), fill=(120, 120, 120))
    y = 190
    for line, sz, col in [("ด่วน! ช่วยผู้ประสบภัยน้ำท่วม", 40, (198, 40, 40)), ("ชาวบ้านกว่า 300 ครอบครัวขาดอาหารและน้ำดื่ม", 30, (30, 30, 30)), ("ร่วมบริจาคได้ที่", 30, (30, 30, 30)),
                          ("กสิกรไทย 123-1-00451-7", 36, (19, 143, 45)), ("ชื่อบัญชี มูลนิธิตัวอย่างเพื่อผู้ประสบภัย", 28, (30, 30, 30)), ("หรือ กสิกรไทย 123-1-00982-3 (ผู้ประสานงาน)", 28, (30, 30, 30)),
                          ("ทุกบาทถึงมือผู้ประสบภัย 100% โปร่งใสตรวจสอบได้", 30, (21, 101, 192))]:
        d.text((80, y), line, font=f(sz, sz >= 36), fill=col); y += sz + 26
    d.rounded_rectangle((80, y + 10, W - 80, y + 380), 12, fill=(120, 160, 200))
    for i in range(7): d.polygon([(80 + i * 110, y + 380), (135 + i * 110, y + 250 - (i % 3) * 30), (190 + i * 110, y + 380)], fill=(70, 110, 150))
    d.rectangle((80, y + 300, W - 80, y + 380), fill=(90, 130, 170)); d.text((W // 2, y + 190), "ภาพประกอบ", font=f(28), fill="white", anchor="mm")
    d.text((80, H - 120), "👍 2.4 พัน   💬 318 ความคิดเห็น   ↗ 1.1 พัน แชร์".replace("👍", "").replace("💬", "").replace("↗", ""), font=f(24), fill=(110, 110, 110))
    stamp(d, W, H); return im


def receipt():
    W, H = 900, 1150; im = Image.new("RGB", (W, H), (252, 250, 240)); d = ImageDraw.Draw(im)
    d.rectangle((40, 40, W - 40, H - 60), outline=(60, 60, 60), width=3)
    d.text((W // 2, 100), "ใบอนุโมทนาบัตร / ใบรับเงินบริจาค", font=f(38, True), fill=(30, 30, 30), anchor="mm")
    d.text((W // 2, 150), "มูลนิธิตัวอย่างเพื่อผู้ประสบภัย", font=f(28), fill=(60, 60, 60), anchor="mm")
    rows = [("เลขที่", "0417"), ("วันที่", "12 มีนาคม 2569"), ("ได้รับเงินจาก", "นางสาวอรุณี ทดสอบ"), ("จำนวนเงิน", "2,000.00 บาท"), ("วัตถุประสงค์", "ช่วยเหลือผู้ประสบภัยน้ำท่วม")]
    y = 240
    for k, v in rows:
        d.text((100, y), k, font=f(30), fill=(90, 90, 90)); d.text((340, y), v, font=f(32, True), fill=(20, 20, 20)); d.line((330, y + 46, W - 100, y + 46), fill=(170, 170, 170), width=2); y += 90
    d.text((W - 120, y + 120), "(ลงชื่อ) ...........................", font=f(28), fill=(40, 40, 40), anchor="rm")
    d.text((W - 160, y + 170), "ผู้รับเงิน", font=f(28), fill=(40, 40, 40), anchor="rm")
    d.ellipse((140, y + 60, 340, y + 260), outline=(180, 40, 40), width=6); d.text((240, y + 160), "มูลนิธิ", font=f(34, True), fill=(180, 40, 40), anchor="mm")
    d.text((W // 2, H - 130), "หมายเหตุ : ไม่พบเลขทะเบียนมูลนิธินี้ในฐานข้อมูลทางราชการ (บันทึกของพนักงานสอบสวน)", font=f(22), fill=(160, 40, 40), anchor="mm")
    stamp(d, W, H); return im


def cctv():
    W, H = 1280, 720; im = Image.new("RGB", (W, H), (58, 62, 66)); d = ImageDraw.Draw(im)
    d.rectangle((760, 120, 1080, 700), fill=(90, 96, 100)); d.rectangle((800, 180, 1040, 330), fill=(40, 70, 90)); d.rectangle((830, 380, 1010, 420), fill=(30, 30, 30))
    d.rectangle((0, 600, W, H), fill=(70, 72, 74))
    d.ellipse((470, 150, 590, 270), fill=(32, 32, 34)); d.rounded_rectangle((420, 260, 640, 620), 50, fill=(28, 28, 30)); d.rectangle((450, 600, 610, 720), fill=(28, 28, 30))
    d.polygon([(600, 330), (780, 360), (780, 390), (600, 380)], fill=(28, 28, 30))
    im = im.filter(ImageFilter.GaussianBlur(2.2)); d = ImageDraw.Draw(im)
    d.text((30, 26), "CAM 02  ATM ห้างตัวอย่างพลาซ่า", font=f(30, True), fill=(240, 240, 240))
    d.text((W - 30, 26), "2026-05-12  13:41:07", font=f(30, True), fill=(240, 240, 240), anchor="ra")
    d.rectangle((410, 130, 660, 640), outline=(255, 210, 0), width=4); d.text((415, 96), "บุคคลต้องสงสัย (ยังไม่ระบุตัว)", font=f(26, True), fill=(255, 210, 0))
    stamp(d, W, H); return im


def gold():
    W, H = 1100, 760; im = Image.new("RGB", (W, H), (236, 233, 226)); d = ImageDraw.Draw(im)
    d.rectangle((0, 520, W, H), fill=(200, 196, 188))
    for i, (x, y) in enumerate([(260, 330), (520, 330), (390, 200)]):
        d.polygon([(x, y + 150), (x + 260, y + 150), (x + 220, y), (x + 40, y)], fill=(222, 170, 40)); d.polygon([(x + 40, y), (x + 220, y), (x + 200, y + 30), (x + 60, y + 30)], fill=(250, 214, 100))
        d.text((x + 130, y + 95), "96.5%", font=f(30, True), fill=(140, 96, 10), anchor="mm")
    d.rectangle((60, 600, 520, 700), fill="white", outline=(40, 40, 40), width=2)
    d.text((80, 615), "ของกลางลำดับที่ 2", font=f(28, True), fill=(30, 30, 30)); d.text((80, 655), "ตรวจค้น 28 พ.ย. 69 · บ้านพักผู้ต้องหาที่ 1", font=f(24), fill=(60, 60, 60))
    stamp(d, W, H); return im


def avatar(bg, hair, shirt, label):
    W = H = 600; im = Image.new("RGB", (W, H), bg); d = ImageDraw.Draw(im)
    d.rounded_rectangle((120, 380, 480, 760), 140, fill=shirt); d.rectangle((260, 330, 340, 410), fill=(214, 170, 140))
    d.ellipse((190, 130, 410, 380), fill=(226, 184, 152)); d.chord((180, 100, 420, 300), 180, 360, fill=hair)
    for x in (255, 345): d.ellipse((x - 10, 240, x + 10, 260), fill=(50, 40, 40))
    d.arc((260, 290, 340, 330), 20, 160, fill=(150, 80, 70), width=5)
    d.rectangle((0, 520, W, H), fill=(0, 0, 0)); d.text((W // 2, 560), label, font=f(30, True), fill="white", anchor="mm")
    return im


def letter_pdf():
    pages = []
    for pno, body in enumerate([[("ธนาคารกสิกรไทย (ตัวอย่าง)", 34, True), ("ที่ ตย.000/2569", 26, False), ("วันที่ 24 ตุลาคม 2569", 26, False), ("เรื่อง ส่งข้อมูลรายการเดินบัญชีเงินฝาก", 28, True),
                                  ("เรียน หัวหน้าทีมสืบสวน (ตัวอย่าง)", 28, False), ("", 20, False), ("ตามหนังสือที่อ้างถึง ขอข้อมูลบัญชีเงินฝากเลขที่ 123-1-00451-7", 26, False),
                                  ("และ 123-1-00982-3 ธนาคารขอส่งข้อมูลดังนี้", 26, False), ("1. ข้อมูลผู้เปิดบัญชีและภาพบัตรประจำตัว", 26, False), ("2. รายการเดินบัญชี 1 มี.ค. 69 – 30 ก.ย. 69", 26, False),
                                  ("3. ข้อมูลการเข้าใช้งานแอปพลิเคชัน (IP Address)", 26, False), ("", 20, False), ("จึงเรียนมาเพื่อโปรดทราบ", 26, False), ("", 60, False), ("(ลงชื่อ) ...........................", 26, False), ("ผู้จัดการ (ตัวอย่าง)", 26, False)],
                               [("เอกสารแนบ : ข้อมูลผู้เปิดบัญชี", 32, True), ("", 20, False), ("บัญชี 123-1-00451-7  ชื่อ มูลนิธิตัวอย่างเพื่อผู้ประสบภัย", 26, False), ("ผู้มีอำนาจลงนาม : นายวีระพล สมมุติ", 26, False), ("เปิดบัญชี 2 มี.ค. 2569 สาขาตัวอย่าง", 26, False), ("", 20, False),
                                ("บัญชี 123-1-00982-3  ชื่อ นายวีระพล สมมุติ", 26, False), ("เปิดบัญชี 4 มี.ค. 2569 ผ่านแอปพลิเคชัน", 26, False), ("", 20, False), ("IP ที่เข้าใช้งานบ่อยที่สุด : 203.0.113.x (สงวนไว้สำหรับตัวอย่าง)", 24, False)]]):
        W, H = 1240, 1754; im = Image.new("RGB", (W, H), "white"); d = ImageDraw.Draw(im); y = 140
        for t, s, b in body:
            d.text((140, y), t, font=f(s, b), fill=(20, 20, 20)); y += s + 34
        d.text((W - 120, H - 80), f"หน้า {pno + 1}/2 · เอกสารสมมติ", font=f(22), fill=(140, 140, 140), anchor="rm"); pages.append(im)
    b = io.BytesIO(); pages[0].save(b, "PDF", save_all=True, append_images=pages[1:], resolution=150); return b.getvalue(), pages[0]


def main(db_path, out_dir):
    db = json.load(open(db_path, encoding="utf-8")); os.makedirs(out_dir, exist_ok=True)
    fkey = os.urandom(32); files = []

    def put(fid, data, mime, kind, cat, title, date, thumb_img, **kw):
        enc = seal(fkey, data)
        open(os.path.join(out_dir, fid + ".enc"), "wb").write(enc)
        open(os.path.join(out_dir, fid + ".txt"), "w").write(base64.encodebytes(enc).decode())   # สำหรับโฮสต์ที่ไม่รับไฟล์ไบนารี
        files.append(dict(id=fid, kind=kind, cat=cat, title=title, date=date, mime=mime, size=len(data), path=f"{PREFIX}{fid}.enc", thumb=thumb(thumb_img), **kw))

    for fid, fn, cat, title, date, kw in [("f1", post, "หลักฐาน", "ภาพหน้าจอโพสต์เชิญชวนบริจาค", "2026-03-05", dict(person="p6")),
                                         ("f2", receipt, "หลักฐาน", "ใบรับเงินบริจาคที่ผู้ต้องหาทำขึ้น", "2026-03-12", dict(person="p8")),
                                         ("f3", cctv, "หลักฐาน", "ภาพกล้องวงจรปิด ATM ห้างตัวอย่างพลาซ่า", "2026-05-12", dict(acc="a5")),
                                         ("f4", gold, "ของกลาง", "ทองคำแท่ง 10 บาท (ของกลาง)", "2026-11-28", dict(asset="g1", person="p1"))]:
        im = fn(); put(fid, jpg(im), "image/jpeg", "img", cat, title, date, im, **kw)
    for fid, pid, bg, hair, shirt in [("f5", "p1", (198, 40, 40), (40, 30, 30), (30, 60, 110)), ("f6", "p2", (21, 101, 192), (60, 40, 30), (170, 60, 110)), ("f7", "p9", (106, 27, 154), (20, 20, 20), (80, 80, 80))]:
        im = avatar(bg, hair, shirt, "ภาพสมมติ"); put(fid, jpg(im), "image/jpeg", "img", "บุคคล", "ภาพบุคคล " + next(p["name"] for p in db["persons"] if p["id"] == pid), "", im, person=pid)
        next(p for p in db["persons"] if p["id"] == pid)["photo"] = fid
    pdf, first = letter_pdf(); put("f8", pdf, "application/pdf", "doc", "หนังสือราชการ", "หนังสือตอบจากธนาคาร ส่ง statement", "2026-10-24", first, acc="a1")
    note = "บันทึกการโทรศัพท์ (ตัวอย่าง)\n\nวันที่ 15 ธ.ค. 2569 เวลา 10.20 น.\nโทรสอบถามองค์การบริหารส่วนตำบลในพื้นที่ประสบภัย (สมมติ)\nเจ้าหน้าที่แจ้งว่ายังไม่เคยได้รับสิ่งของจากมูลนิธิตัวอย่างฯ\nจะทำหนังสือยืนยันส่งให้ภายในสัปดาห์นี้\n\nผู้บันทึก ร.ต.อ.สมมติ หนึ่ง\n".encode()
    tim = Image.new("RGB", (600, 400), "white"); td = ImageDraw.Draw(tim); [td.text((30, 30 + i * 40), l, font=f(22), fill=(30, 30, 30)) for i, l in enumerate(note.decode().split("\n")[:8])]
    put("f9", note, "text/plain", "doc", "บันทึก", "บันทึกการโทรศัพท์ถึงพื้นที่ประสบภัย", "2026-12-15", tim)
    db["fkey"] = base64.b64encode(fkey).decode(); db["files"] = files
    db["links"] = [dict(id="l1", cat="ระบบงาน", title="แฟ้มคดีในไดรฟ์กลางของหน่วย (ตัวอย่าง)", url="https://example.com/drive/case-folder", note="เอกสารต้นฉบับทั้งหมด"),
                   dict(id="l2", cat="แหล่งข้อมูล", title="ภาพบันทึกหน้าเพจที่ใช้เชิญชวน (ตัวอย่าง)", url="https://example.com/archive/page-capture", note="บันทึกไว้ 6 มี.ค. 69 ก่อนเพจถูกลบ"),
                   dict(id="l3", cat="ระบบงาน", title="ตารางนัดหมายสอบปากคำของทีม (ตัวอย่าง)", url="https://example.com/sheets/schedule", note=""),
                   dict(id="l4", cat="กฎหมาย / ระเบียบ", title="ประมวลกฎหมายอาญา มาตรา 343 (ตัวอย่างลิงก์)", url="https://example.com/law/343", note="")]
    json.dump(db, open(db_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"ไฟล์ {len(files)} ไฟล์ → {out_dir} · เพิ่ม fkey, files, links, รูปบุคคล ใน {db_path}")


def add(db_path, out_dir, src, title, kind, cat):
    db = json.load(open(db_path, encoding="utf-8")); os.makedirs(out_dir, exist_ok=True)
    if "fkey" not in db: db["fkey"] = base64.b64encode(os.urandom(32)).decode()
    fkey = base64.b64decode(db["fkey"]); data = open(src, "rb").read(); mime = mimetypes.guess_type(src)[0] or "application/octet-stream"
    fid = "f" + str(1 + max([int(x["id"][1:]) for x in db.get("files", []) if x["id"][1:].isdigit()] or [0]))
    open(os.path.join(out_dir, fid + ".enc"), "wb").write(seal(fkey, data))
    th = ""
    try: th = thumb(Image.open(io.BytesIO(data)))
    except Exception: pass
    db.setdefault("files", []).append(dict(id=fid, kind=kind, cat=cat, title=title, date="", mime=mime, size=len(data), path=f"{PREFIX}{fid}.enc", thumb=th))
    json.dump(db, open(db_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"เพิ่ม {fid} ({mime}) → {out_dir}/{fid}.enc · อย่าลืมเข้ารหัส {db_path} ใหม่เป็น data.enc")


if __name__ == "__main__":
    if len(sys.argv) == 8 and sys.argv[1] == "add": add(*sys.argv[2:])
    elif len(sys.argv) == 3: main(*sys.argv[1:])
    else: sys.exit(__doc__)
