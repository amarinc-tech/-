'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Product = {id:string;name:string;price_tray:number|null;price_half:number|null;available:boolean;updated_at:string};
type History = {id:string;product_id:string;price_tray:number|null;price_half:number|null;recorded_at:string};
export default function Home(){
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [date,setDate]=useState('');
 const [error,setError]=useState('');
 const [history,setHistory]=useState<History[]>([]);
 useEffect(()=>{load(); const t=setInterval(load,30000); return ()=>clearInterval(t)},[]);
 async function load(){
   setDate(new Intl.DateTimeFormat('th-TH',{dateStyle:'full',timeZone:'Asia/Bangkok'}).format(new Date()));
   const {data,error}=await supabase.from('products').select('*').order('sort_order');
   if(error)setError('เชื่อมต่อ Supabase ไม่สำเร็จ: '+error.message+' (รหัส '+error.code+')');
   else {setProducts(data||[]); const h=await supabase.from('price_history').select('id,product_id,price_tray,price_half,recorded_at').order('recorded_at',{ascending:false}).limit(20); if(!h.error)setHistory(h.data||[]);}
   setLoading(false);
 }
 return <><header className="top"><div className="wrap"><div className="brand">🥚 ร้านไข่ไก่อิรชาด</div><div>ราคาประจำวัน • สั่งซื้อออนไลน์</div></div></header>
 <main className="wrap"><div className="row space"><div><h2>ราคาวันนี้</h2><div className="muted">{date}</div></div><div className="row"><a className="btn secondary" href="/auth">เข้าสู่ระบบ / สมัครสมาชิก</a><a className="btn" href="/order">สั่งซื้อไข่</a><a className="btn secondary" href="/account">ประวัติคำสั่งซื้อ</a></div></div>
 <p className="muted">ราคาอัปเดตจากระบบร้านค้าโดยตรง • ลูกค้าสามารถตรวจสอบราคาและสั่งซื้อได้ทุกวันก่อน 15:00 น.</p>
 {error&&<div className="notice">{error}</div>}
 {loading?<p>กำลังโหลดราคา...</p>:<div className="grid">{products.map(p=><article className="card" key={p.id}><div className="row space"><h3>{p.name}</h3><span className="pill">{p.available?'มีสินค้า':'สินค้าหมด'}</span></div><div className="muted">1 แผง</div><div className="price">{p.price_tray==null?'ยังไม่กำหนด':p.price_tray.toLocaleString('th-TH')+' บาท'}</div><hr/><div className="muted">ครึ่งแผง</div><div className="price">{p.price_half==null?'ยังไม่กำหนด':p.price_half.toLocaleString('th-TH')+' บาท'}</div></article>)}</div>}
 {history.length>0&&<section className="card" style={{marginTop:18}}><h3>ประวัติการเปลี่ยนแปลงราคา</h3>{history.map(h=><p key={h.id} className="muted">{products.find(p=>p.id===h.product_id)?.name||'สินค้า'} • {new Date(h.recorded_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})} • แผง {h.price_tray??'-'} บาท / ครึ่งแผง {h.price_half??'-'} บาท</p>)}</section>}
 <section className="card" style={{marginTop:18}}><h3>ข้อมูลร้านค้า</h3><p>ร้านไข่ไก่อิรชาด</p><p>บ้านลูรงค์ติดกับสุเหร่า ม.6 ต.บาโงยซิแน อ.ยะหา จ.ยะลา</p><p>โทร. 098-088-9657</p><a className="btn secondary" href="https://www.google.com/maps/search/?api=1&query=ร้านไข่ไก่อิรชาด+บ้านลูรงค์+บาโงยซิแน+ยะลา" target="_blank">เปิดแผนที่ร้าน</a></section>
 <p className="muted">ปิดรับออเดอร์ทุกวัน 15:00 น. • เริ่มจัดส่ง 17:00 น. เป็นต้นไป (เวลาไทย)</p>
 </main></>;
}
