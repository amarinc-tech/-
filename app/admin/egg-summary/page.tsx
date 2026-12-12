'use client';
import {useEffect,useMemo,useState} from 'react';
import {supabase} from '@/lib/supabase';
import {BarChart3,RefreshCw,ClipboardList} from 'lucide-react';
type Order={id:string;customer_id:string;status:string};
type Item={order_id:string;product_id:string;pack_type:string;quantity:number};
type Product={id:string;name:string};
export default function EggSummary(){
 const [allowed,setAllowed]=useState(false);
 const [message,setMessage]=useState('กำลังตรวจสอบสิทธิ์...');
 const [ordersCount,setOrdersCount]=useState(0);
 const [items,setItems]=useState<Array<Item & {product_name:string}>>([]);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{(async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user){setMessage('กรุณาเข้าสู่ระบบก่อน');return}const {data:profile,error}=await supabase.from('profiles').select('role').eq('id',user.id).maybeSingle();if(error){setMessage(error.message);return}if(profile?.role!=='admin'){setMessage('บัญชีนี้ไม่มีสิทธิ์ผู้ดูแลระบบ');return}setAllowed(true);await refresh();setMessage('')})()},[]);
 useEffect(()=>{if(!allowed)return;
  const reload=()=>{if(document.visibilityState==='visible')void refresh()};
  const channel=supabase.channel('egg-summary-live').on('postgres_changes',{event:'*',schema:'public',table:'orders'},reload).on('postgres_changes',{event:'*',schema:'public',table:'order_items'},reload).subscribe();
  window.addEventListener('focus',reload);document.addEventListener('visibilitychange',reload);
  const timer=window.setInterval(reload,30000);
  return ()=>{window.clearInterval(timer);window.removeEventListener('focus',reload);document.removeEventListener('visibilitychange',reload);void supabase.removeChannel(channel)};
 },[allowed]);
 async function refresh(){
  setBusy(true);
  const {data:orderRows,error:orderError}=await supabase.from('orders').select('id,customer_id,status').neq('status','cancelled').order('created_at',{ascending:false});
  if(orderError){setMessage('โหลดคำสั่งซื้อไม่สำเร็จ: '+orderError.message);setBusy(false);return}
  const rows=(orderRows||[]) as Order[];setOrdersCount(rows.length);
  if(!rows.length){setItems([]);setMessage('');setBusy(false);return}
  const {data:itemRows,error:itemError}=await supabase.from('order_items').select('order_id,product_id,pack_type,quantity').in('order_id',rows.map(o=>o.id));
  if(itemError){setItems([]);setMessage('โหลดรายการสินค้าไม่สำเร็จ: '+itemError.message+' (ตรวจสอบตาราง order_items)');setBusy(false);return}
  const raw=(itemRows||[]) as Item[];const productIds=[...new Set(raw.map(x=>x.product_id).filter(Boolean))];
  const names:Record<string,string>={};
  if(productIds.length){const {data:products,error}=await supabase.from('products').select('id,name').in('id',productIds);if(error){setMessage('โหลดชื่อสินค้าไม่สำเร็จ: '+error.message);setBusy(false);return}for(const p of (products||[]) as Product[])names[p.id]=p.name}
  setItems(raw.map(x=>({...x,product_name:names[x.product_id]||'ไม่ทราบเบอร์ไข่'})));
  setMessage('');setBusy(false);
 }
 const totals=useMemo(()=>{const map:Record<string,{tray:number;half:number}>={};for(const item of items){const name=item.product_name;map[name]??={tray:0,half:0};const qty=Number(item.quantity)||0;if(item.pack_type==='half')map[name].half+=qty;else map[name].tray+=qty}return Object.entries(map).map(([name,v])=>({...v,name,totalEquivalent:v.tray+v.half/2})).sort((a,b)=>a.name.localeCompare(b.name,'th'))},[items]);
 const tray=totals.reduce((n,x)=>n+x.tray,0),half=totals.reduce((n,x)=>n+x.half,0);
 return <main className="wrap">
 <nav aria-label="เมนูแอดมิน" style={{display:'flex',gap:10,flexWrap:'wrap',alignItems:'center',padding:'14px 0',marginBottom:8,borderBottom:'1px solid #e5e7df'}}><a className="btn secondary" href="/">หน้าร้านลูกค้า</a><a className="btn secondary" href="/admin">จัดการร้าน / กำหนดราคา</a><a className="btn secondary" href="/admin/orders">รายการคำสั่งซื้อ</a><a className="btn" href="/admin/egg-summary" aria-current="page">รวมยอดตามขนาดไข่</a></nav>
 <div className="page-title-row"><div><span className="eyebrow">EGG ORDER SUMMARY</span><h1><BarChart3 size={25}/> รวมยอดตามขนาดไข่</h1></div><button className="btn secondary" onClick={refresh} disabled={busy}><RefreshCw size={16}/> รีเฟรช</button></div>
 {message&&<div className="notice">{message}</div>}
 {allowed&&<><section className="card" style={{marginBottom:14}}><h2><ClipboardList size={20}/> สรุปจาก {ordersCount.toLocaleString('th-TH')} ออเดอร์ (ไม่นับออเดอร์ที่ยกเลิก)</h2><div className="row" style={{gap:18,flexWrap:'wrap',marginTop:12}}><div><small>จำนวนแผงเต็ม</small><h2>{tray.toLocaleString('th-TH')} แผง</h2></div><div><small>จำนวนครึ่งแผง</small><h2>{half.toLocaleString('th-TH')} ครึ่งแผง</h2></div><div><small>รวมทั้งหมดเทียบแผงเต็ม</small><h2>{(tray+half/2).toLocaleString('th-TH')} แผง</h2></div></div><p className="muted">รวมรายการสินค้าจากทุกคำสั่งซื้อที่ยังไม่ถูกยกเลิก แยกตามเบอร์ไข่</p></section>
 {totals.length===0?<section className="card">ยังไม่มีรายการสินค้าในคำสั่งซื้อ</section>:totals.map(t=><section className="card" key={t.name} style={{marginBottom:10}}><h2 style={{fontSize:21,color:'#174d38'}}>{t.name}</h2><div className="row" style={{gap:18,flexWrap:'wrap'}}><b>แผงเต็ม: {t.tray.toLocaleString('th-TH')} แผง</b><b>ครึ่งแผง: {t.half.toLocaleString('th-TH')} ครึ่งแผง</b><b>รวม: {t.totalEquivalent.toLocaleString('th-TH')} แผงเทียบเท่า</b></div></section>)}</>}
 </main>;
}
