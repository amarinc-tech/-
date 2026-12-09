'use client';
import {useEffect,useState} from 'react';
import {supabase} from '@/lib/supabase';
type P={id:string;name:string;price_tray:number|null;price_half:number|null;available:boolean};
type O={id:string;customer_id:string;status:string;total:number;delivery_address:string|null;note:string|null;created_at:string};
type M={id:string;order_id:string;sender_id:string;body:string;created_at:string};
const statuses=[['pending','รอยืนยัน'],['confirmed','ยืนยันแล้ว'],['preparing','กำลังเตรียม'],['delivering','กำลังจัดส่ง'],['completed','สำเร็จ'],['cancelled','ยกเลิก']];
export default function Admin(){
 const [products,setProducts]=useState<P[]>([]);const [orders,setOrders]=useState<O[]>([]);
 const [allowed,setAllowed]=useState(false);const [userId,setUserId]=useState('');const [messages,setMessages]=useState<Record<string,M[]>>({});const [drafts,setDrafts]=useState<Record<string,string>>({});
 const [msg,setMsg]=useState('กำลังตรวจสอบสิทธิ์...');
 useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){setMsg('กรุณาเข้าสู่ระบบก่อน');return}
 setUserId(user.id);
 const {data:profile,error}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();
 if(error){setMsg(error.message);return}
 if(profile?.role==='admin'){setAllowed(true);await refresh();setMsg('')}
 else setMsg('บัญชีนี้ยังไม่มีสิทธิ์ผู้ดูแลระบบ กรุณาคัดลอก UUID ด้านล่าง แล้วตั้ง role เป็น admin ใน Supabase SQL Editor.');
 })()},[]);
 async function refresh(){const [p,o]=await Promise.all([supabase.from('products').select('*').order('sort_order'),supabase.from('orders').select('*').order('created_at',{ascending:false}).limit(100)]);if(p.error)setMsg(p.error.message);else setProducts(p.data||[]);if(o.error)setMsg(o.error.message);else {setOrders(o.data||[]); if(o.data?.length){const m=await supabase.from('messages').select('*').in('order_id',o.data.map(x=>x.id)).order('created_at');if(!m.error){const grouped:Record<string,M[]>={};for(const x of m.data||[])(grouped[x.order_id]??=[]).push(x);setMessages(grouped)}}}}
 async function save(p:P){const {error}=await supabase.from('products').update({price_tray:p.price_tray,price_half:p.price_half,available:p.available,updated_at:new Date().toISOString()}).eq('id',p.id);setMsg(error?.message||'บันทึกราคาแล้ว และบันทึกประวัติราคาอัตโนมัติ');if(!error)await refresh()}
 async function sendReply(orderId:string){const body=(drafts[orderId]||'').trim();if(!body)return;const {error}=await supabase.from('messages').insert({order_id:orderId,sender_id:userId,body});if(error){setMsg(error.message);return}setDrafts(old=>({...old,[orderId]:''}));await refresh();}
 async function updateStatus(id:string,status:string){const {error}=await supabase.from('orders').update({status}).eq('id',id);setMsg(error?.message||'อัปเดตสถานะแล้ว');if(!error)await refresh()}
 return <main className="wrap"><a href="/">← หน้าร้าน</a><h1>จัดการร้านค้า • Admin</h1>{msg&&<div className="notice">{msg}</div>}
 {!allowed&&userId&&<section className="card"><h3>UUID บัญชีเจ้าของร้าน</h3><code style={{wordBreak:'break-all'}}>{userId}</code><p><button className="btn secondary" onClick={()=>navigator.clipboard.writeText(userId)}>คัดลอก UUID</button></p><p>หลังสมัครและยืนยันอีเมลแล้ว ให้รันคำสั่งนี้ใน Supabase SQL Editor โดยแทน UUID ด้วยค่าด้านบน:</p><pre style={{whiteSpace:'pre-wrap'}}>update public.profiles set role='admin' where id='{userId}';</pre></section>}
 {allowed&&<><div className="row space"><h2>กำหนดราคาสินค้า</h2><button className="btn secondary" onClick={refresh}>รีเฟรช</button></div>
 {products.map(p=><div className="card" key={p.id} style={{marginBottom:12}}><h3>{p.name}</h3><label>ราคา 1 แผง (บาท)</label><input type="number" min="0" value={p.price_tray??''} onChange={e=>setProducts(old=>old.map(x=>x.id===p.id?{...x,price_tray:e.target.value===''?null:Number(e.target.value)}:x))}/><label>ราคาครึ่งแผง (บาท)</label><input type="number" min="0" value={p.price_half??''} onChange={e=>setProducts(old=>old.map(x=>x.id===p.id?{...x,price_half:e.target.value===''?null:Number(e.target.value)}:x))}/><label><input style={{width:'auto'}} type="checkbox" checked={p.available} onChange={e=>setProducts(old=>old.map(x=>x.id===p.id?{...x,available:e.target.checked}:x))}/> มีสินค้าพร้อมขาย</label><br/><button className="btn" onClick={()=>save(p)}>บันทึกราคา</button></div>)}
 <h2>รายการคำสั่งซื้อ</h2>{orders.length===0?<p>ยังไม่มีคำสั่งซื้อ</p>:orders.map(o=><article className="card" key={o.id} style={{marginBottom:12}}><div className="row space"><b>#{o.id.slice(0,8)}</b><b>{Number(o.total).toLocaleString('th-TH')} บาท</b></div><p>{new Date(o.created_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p><p>ลูกค้า: {o.customer_id}</p><p>ที่อยู่: {o.delivery_address||'-'}</p>{o.note&&<p>หมายเหตุ: {o.note}</p>}<h4>ข้อความลูกค้า / ตอบกลับ</h4>{(messages[o.id]||[]).map(m=><p className="notice" key={m.id}><b>{m.sender_id===userId?'ร้านค้า':'ลูกค้า'}:</b> {m.body}</p>)}<textarea rows={2} placeholder="พิมพ์ตอบลูกค้า" value={drafts[o.id]||''} onChange={e=>setDrafts(old=>({...old,[o.id]:e.target.value}))}/><button className="btn secondary" onClick={()=>sendReply(o.id)}>ส่งข้อความ</button><label>สถานะคำสั่งซื้อ</label><select value={o.status} onChange={e=>updateStatus(o.id,e.target.value)}>{statuses.map(([v,l])=><option value={v} key={v}>{l}</option>)}</select></article>)}
 </>}</main>
}
