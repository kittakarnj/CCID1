#!/usr/bin/env python3
"""เข้ารหัสไฟล์ข้อมูลคดี (JSON) เป็น data.enc รูปแบบ CIB1 — ใช้กับหน้าเว็บระบบข้อมูลคดี

รูปแบบไฟล์: b"CIB1" + salt(16) + iv(12) + AES-256-GCM( gzip(JSON) )
กุญแจ: PBKDF2-HMAC-SHA256 600,000 รอบ จากรหัสผ่าน (ตรงกับ js/core.js)

ใช้งาน:
  เข้ารหัส : python3 make_enc.py encrypt data.json data.enc
  ตรวจสอบ : python3 make_enc.py decrypt data.enc ตรวจ.json
รหัสผ่านจะถูกถามตอนรัน (ไม่แสดงบนจอ) หรือส่งทางตัวแปร CIB_PASS
ต้องมีแพ็กเกจ cryptography :  pip install cryptography
"""
import getpass, gzip, json, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes

MAGIC, ITER = b"CIB1", 600_000


def key_of(pw: str, salt: bytes) -> bytes:
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=ITER).derive(pw.encode("utf-8"))


def ask_pass(confirm: bool) -> str:
    pw = os.environ.get("CIB_PASS")
    if pw:
        return pw
    pw = getpass.getpass("รหัสผ่าน: ")
    if confirm and pw != getpass.getpass("ยืนยันรหัสผ่าน: "):
        sys.exit("รหัสผ่านไม่ตรงกัน")
    if confirm and len(pw) < 10:
        print("คำเตือน: รหัสผ่านสั้นกว่า 10 ตัวอักษร ควรใช้รหัสที่ยาวและเดายาก", file=sys.stderr)
    return pw


def encrypt(src: str, dst: str, pw: str) -> None:
    with open(src, encoding="utf-8") as f:
        db = json.load(f)                      # ตรวจว่าเป็น JSON ถูกต้องก่อน
    raw = gzip.compress(json.dumps(db, ensure_ascii=False, separators=(",", ":")).encode("utf-8"), 9)
    salt, iv = os.urandom(16), os.urandom(12)
    ct = AESGCM(key_of(pw, salt)).encrypt(iv, raw, None)
    with open(dst, "wb") as f:
        f.write(MAGIC + salt + iv + ct)
    print(f"สร้าง {dst} แล้ว ({len(ct) + 32:,} ไบต์)")


def decrypt(src: str, dst: str, pw: str) -> None:
    b = open(src, "rb").read()
    if b[:4] != MAGIC:
        sys.exit("ไม่ใช่ไฟล์รูปแบบ CIB1")
    salt, iv, ct = b[4:20], b[20:32], b[32:]
    try:
        raw = AESGCM(key_of(pw, salt)).decrypt(iv, ct, None)
    except Exception:
        sys.exit("ถอดรหัสไม่ได้ — รหัสผ่านไม่ถูกต้องหรือไฟล์เสีย")
    db = json.loads(gzip.decompress(raw))
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(db, f, ensure_ascii=False, indent=1)
    print(f"ถอดรหัสถูกต้อง → {dst}  (บัญชี {len(db.get('accounts', []))} · รายการ {len(db.get('tx', []))})")


if __name__ == "__main__":
    if len(sys.argv) != 4 or sys.argv[1] not in ("encrypt", "decrypt"):
        sys.exit(__doc__)
    mode, a, b = sys.argv[1:]
    (encrypt if mode == "encrypt" else decrypt)(a, b, ask_pass(mode == "encrypt"))
