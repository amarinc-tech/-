'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';
type Order={id:string;status:string;total:number;created_at:string;delivery_address:string|null;note:string|null};
export default function Account(){
 const router=useRouter();const [profile,setProfile]=useState<any>(null);const [orders,setOrders]=useState<Order[]>([]);const [msg,setMsg]=useState('กำลังโหลด...');
 useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){router.replace('/auth');return}
 const [p,o]=await Promise.all([supabase.from('profiles').select('*').eq('id',user.id).maybeSingle(),supabase.from('orders').select('*').eq('customer_id',user.id).order('created_at',{ascending:false})]);
 setProfile(p.data);setOrders(o.data||[]);setMsg(p.error?.message||o.error?.message||'');
 })()},[router]);
 async function logout(){await supabase.auth.signOut();router.push('/');router.refresh()}
 const labels:Record<string,string>={pending:'รอยืนยัน',confirmed:'ยืนยันแล้ว',preparing:'กำลังเตรียม',delivering:'กำลังจัดส่ง',completed:'สำเร็จ',cancelled:'ยกเลิก'};
 return <main className="wrap"><a href="/">← หน้าร้าน</a><h1>บัญชีลูกค้า</h1>{msg&&<div className="notice">{msg}</div>}
 {profile&&<section className="card"><h2>{profile.full_name||'ลูกค้า'}</h2><p>ชื่อเล่น: {profile.nickname||'-'}</p><p>เบอร์โทร: {profile.phone||'-'}</p><p>LINE: {profile.line_id||'-'}</p><p>ที่อยู่: {profile.address||'-'}</p><button className="btn secondary" onClick={logout}>ออกจากระบบ</button></section>}
 <div className="row space"><h2>ประวัติคำสั่งซื้อ</h2><a className="btn" href="/order">สั่งซื้อสินค้า</a></div>
 {orders.length===0?<p>ยังไม่มีประวัติการสั่งซื้อ</p>:orders.map(o=><article className="card" key={o.id} style={{marginBottom:12}}><div className="row space"><b>#{o.id.slice(0,8)}</b><span className="pill">{labels[o.status]||o.status}</span></div><p>{new Date(o.created_at).toLocaleString('th-TH',{timeZone:'Asia/Bangkok'})}</p><h3>{Number(o.total).toLocaleString('th-TH')} บาท</h3><p>{o.delivery_address||''}</p>{o.note&&<p>หมายเหตุ: {o.note}</p>}</article>)}
 </main>
}
