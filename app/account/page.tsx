'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';
type Order={id:string;status:string;total:number;created_at:string;delivery_address:string|null;note:string|null;payment_method?:string;payment_status?:string};
type Message={id:string;order_id:string;sender_id:string;body:string;created_at:string};
export default function Account(){
 const router=useRouter();const [profile,setProfile]=useState<any>(null);const [orders,setOrders]=useState<Order[]>([]);
 const [messages,setMessages]=useState<Record<string,Message[]>>({});const [drafts,setDrafts]=useState<Record<string,string>>({});
 const [userId,setUserId]=useState('');const [msg,setMsg]=useState('กำลังโหลด...');
 useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace('/auth');return}
 setUserId(user.id);
 const [p,o]=await Promise.all([supabase.from('profiles').select('*').eq('id',user.id).maybeSingle(),supabase.from('orders').select('*').eq('customer_id',user.id).order('created_at',{ascending:false})]);
 setProfile(p.data);setOrders(o.data||[]);
 if(o.data?.length){const m=await supabase.from('messages').select('*').in('order_id',o.data.map(x=>x.id)).order('created_at');if(!m.error){const grouped:Record<string,Message[]>={};for(const x of m.data||[])(grouped[x.order_id]??=[]).push(x);setMessages(grouped)}}
 setMsg(p.error?.message||o.error?.message||'');
 })()},[router]);
 async function send(orderId:string){const body=(drafts[orderId]||'').trim();if(!body)return;
 const {error}=await supabase.from('messages').insert({order_id:orderId,sender_id:userId,body});
 if(error){setMsg(error.message);return}
 setDrafts(old=>({...old,[orderId]:''}));
 const {data}=await supabase.from('messages').select('*').eq('order_id',orderId).order('created_at');
 setMessages(old=>({...old,[orderId]:data||[]}));
 }
 async function logout(){await supabase.auth.signOut();router.push('/');router.refresh()}
 const labels:Record<string,string>={pending:'รอยืนยัน',confirmed:'ยืนยันแล้ว',preparing:'กำลังเตรียม',delivering:'กำลังจัดส่ง',completed:'สำเร็จ',cancelled:'ยกเลิก'};
 return <main className="wrap"><a href="/">← หน้าร้าน</a><h1>บัญชีลูกค้า</h1>{msg&&<div className="notice">{msg}</div>}
 {profile&&<section className="card"><h2>{profile.full_name||'ลูกค้า'}</h2><p>ชื่อเล่น: {profile.nickname||'-'}</p><p>เบอร์โทร: {profile.phone||'-'}</p><p>LINE: {profile.line_id||'-'}</p><p>ที่อยู่: {profile.address||'-'}</p><button className="btn secondary" onClick={logout}>ออกจากระบบ</button></section>}
 <div className="row space"><h2>ประวัติคำสั่งซื้อ</h2><a className="btn" href="/order">สั่งซื้อสินค้า</a></div>
 {orders.length===0?<p>ยังไม่มีประวัติการสั่งซื้อ</p>:orders.map(o=><article className="card" key={o.id} style={{marginBottom:12}}><div className="row space"><b>#{o.id.slice(0,8)}</b><span className="pill">{labels[o.status]||o.status}</span></div><p>{new Date(o.created_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p><h3>{Number(o.total).toLocaleString('th-TH')} บาท</h3><p>วิธีชำระเงิน: {o.payment_method==='promptpay'?'สแกน QR พร้อมเพย์':'ชำระเงินปลายทาง'} • สถานะ: {o.payment_status==='paid'?'ชำระแล้ว':'รอชำระเงิน'}</p><p>{o.delivery_address||''}</p>{o.note&&<p>หมายเหตุ: {o.note}</p>}
 <h4>ข้อความถึงร้านค้า</h4>{(messages[o.id]||[]).map(m=><p key={m.id} className="notice"><b>{m.sender_id===userId?'คุณ':'ร้านค้า'}:</b> {m.body}</p>)}
 <textarea rows={2} placeholder="พิมพ์ข้อความถึงร้านค้า" value={drafts[o.id]||''} onChange={e=>setDrafts(old=>({...old,[o.id]:e.target.value}))}/><button className="btn secondary" onClick={()=>send(o.id)}>ส่งข้อความ</button>
 </article>)}
 </main>
}
