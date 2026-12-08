# ร้านไข่ไก่อิรชาด

โครงงาน Next.js + Supabase สำหรับ deploy บน Vercel

## สิ่งที่มีใน starter นี้
- หน้าร้านแสดงราคา 1 แผง/ครึ่งแผงและสถานะสินค้า (ดึงข้อมูล Supabase)
- สมัครสมาชิก/เข้าสู่ระบบด้วยอีเมล
- หน้า Admin เบื้องต้นสำหรับแก้ราคาและเปิด/ปิดสินค้า (จำกัดด้วย role=admin)
- โครงสร้างฐานข้อมูลสมาชิก สินค้า ประวัติราคา ออเดอร์ รายการออเดอร์ และข้อความ
- ข้อมูลร้านค้าและลิงก์ค้นหาแผนที่

## ขั้นตอนเปิดใช้งาน
1. สร้างโปรเจกต์ Supabase ที่ https://supabase.com/
2. ไปที่ SQL Editor แล้วรันไฟล์ `supabase/schema.sql`
3. เปิด Authentication > Providers > Email และตั้งค่าอีเมลยืนยันตามต้องการ
4. ตั้งค่าให้มีแถวใน `profiles` เมื่อสมัครสมาชิก (แนะนำใช้ Database trigger ที่ตรวจสอบแล้ว) หรือสร้างผ่าน backend ที่เชื่อถือได้
5. สมัครบัญชีเจ้าของร้าน แล้วนำ UUID จาก Authentication > Users ไปกำหนด role เป็น admin ด้วยคำสั่งท้ายไฟล์ schema.sql
6. คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ Supabase Project URL และ anon key
7. ติดตั้งและรัน: `npm install` แล้ว `npm run dev`
8. Push โค้ดขึ้น GitHub แล้ว Import repository ที่ https://vercel.com/new
9. ตั้ง Environment Variables ใน Vercel ให้ตรงกับ `.env.example` แล้ว Deploy

## ข้อควรทราบ
นี่คือ starter project ที่เตรียมโครงสร้างและหน้าหลักไว้ ไม่ใช่ระบบ production ที่ deploy แล้ว
ส่วนที่ยังต้องพัฒนา/ทดสอบก่อนเปิดใช้จริง ได้แก่ ฟอร์มข้อมูลสมาชิกและพิกัด, สร้างออเดอร์/ตะกร้า, แชต, ตารางประวัติราคาอัตโนมัติ, การปิดรับออเดอร์ฝั่ง server ตามเวลา Asia/Bangkok, การแจ้งเตือน และการตรวจสอบความปลอดภัย RLS/trigger ทั้งหมด
ห้ามนำ service_role key ไปใส่ในโค้ดฝั่ง browser หรือ NEXT_PUBLIC_*
