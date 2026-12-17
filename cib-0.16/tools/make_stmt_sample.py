#!/usr/bin/env python3
"""สร้างไฟล์ statement ตัวอย่าง (สมมติ) สำหรับทดลองเมนู รับ-ส่งไฟล์
เลียนรูปแบบ statement ธนาคารทั่วไป : หัวรายงานหลายบรรทัด · วันที่ พ.ศ. · คอลัมน์ ถอน / ฝาก แยกกัน · ยอดคงเหลือ
เป็นบัญชีนอกคดี UOB 889-2-30451-7 (MR. WEERAPOL SOMMUT) ที่รับเงินจากบัญชีม้าในข้อมูลตัวอย่าง
ใช้: python3 make_stmt_sample.py ../data/sample.json  -> ได้ไฟล์ .csv และ .xlsx (ถ้ามี openpyxl)"""
import csv, json, random, sys
from datetime import datetime, timedelta

R = random.Random(11)
db = json.load(open(sys.argv[1] if len(sys.argv) > 1 else "../data/sample.json", encoding="utf-8"))
NO = "889-2-30451-7"
A = {a["id"]: a for a in db["accounts"]}
rows, bal = [], 3250.00
# เงินเข้าจากบัญชีในคดี (ตรงกับรายการโอนออกใน statement ฝั่งผู้โอน)
ins = [t for t in db["tx"] if t.get("cpNo") == NO and t["amt"] < 0]
ev = [(datetime.strptime(t["dt"], "%Y-%m-%d %H:%M") + timedelta(minutes=1), -t["amt"], "รับโอน", A[t["acc"]]["no"], A[t["acc"]]["name"], A[t["acc"]]["bank"]) for t in ins]
for e in list(ev):                                     # หลังรับเงิน 1-2 วัน ถอนเงินสด / โอนต่อ
    d = e[0] + timedelta(days=R.randint(1, 2), hours=R.randint(1, 5))
    ev.append((d, -round(e[1] * R.choice([0.5, 0.8, 1.0]), -2), "ถอนเงินสด", "", "", ""))
ev.append((datetime(2026, 6, 1, 9, 5), 1500.0, "รับโอน", "xxx-x-x5521-x", "นายสมชาย ตัวอย่าง", "KBANK"))
for i in range(18):                                    # รายการทั่วไปของบัญชี (ค่าโทรศัพท์ ค่าอาหาร เงินเข้าเล็กน้อย)
    d = datetime(2026, 3, 3) + timedelta(days=R.randint(0, 200), hours=R.randint(8, 20), minutes=R.randint(0, 59))
    if R.random() < .4:
        ev.append((d, float(R.choice([500, 800, 1200, 2000])), "รับโอน", f"xxx-x-x{R.randint(1000, 9999)}-x", R.choice(["นางมาลี ตัวอย่าง", "นายวิชัย สมมติ"]), R.choice(["SCB", "KBANK"])))
    else:
        ev.append((d, -float(R.choice([299, 450, 599, 1200, 1500])), R.choice(["ชำระบิล", "ชำระสินค้า"]), "", R.choice(["ค่าโทรศัพท์มือถือ", "ร้านสะดวกซื้อตัวอย่าง", "ร้านอาหารสมมุติ"]), ""))
ev.sort(key=lambda x: x[0])
for d, amt, ch, cpno, cpn, cpb in ev:
    if amt < 0 and bal + amt < 0:
        amt = -round(bal * 0.9, -2)
        if amt == 0:
            continue
    bal = round(bal + amt, 2)
    be = f"{d.day:02d}/{d.month:02d}/{d.year + 543}"
    rows.append([be, d.strftime("%H:%M"), "ATM" if ch == "ถอนเงินสด" else "TRF", f"{-amt:,.2f}" if amt < 0 else "", f"{amt:,.2f}" if amt > 0 else "",
                 f"{bal:,.2f}", ch, cpb, cpno, cpn, R.choice(["ATM ห้างตัวอย่างพลาซ่า", "ATM สาขาหน้าอำเภอ"]) if ch == "ถอนเงินสด" else "MOBILE"])
head = [["ธนาคารยูโอบี (ตัวอย่าง)"], ["รายการเคลื่อนไหวบัญชี (Statement) — ข้อมูลสมมติ"], [f"เลขที่บัญชี {NO}  ชื่อบัญชี MR. WEERAPOL SOMMUT"], [],
        ["วันที่", "เวลา", "รหัส", "ถอน", "ฝาก", "ยอดคงเหลือ", "รายการ", "ธนาคารคู่โอน", "บัญชีคู่โอน", "ชื่อคู่โอน", "ช่องทาง/สาขา"]]
out = "../data/ตัวอย่าง statement UOB 889-2-30451-7"
with open(out + ".csv", "w", encoding="utf-8-sig", newline="") as f:
    csv.writer(f).writerows(head + rows)
try:
    from openpyxl import Workbook
    wb = Workbook(); ws = wb.active; ws.title = "Statement"
    for r in head + rows:
        ws.append(r)
    wb.save(out + ".xlsx")
    print(f"{out}.csv / .xlsx : {len(rows)} รายการ")
except ImportError:
    print(f"{out}.csv : {len(rows)} รายการ (ไม่มี openpyxl จึงไม่ได้ทำ .xlsx)")
