'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';
type Product={id:string;name:string;price_tray:number|null;price_half:number|null;available:boolean;sort_order:number};
export default function OrderPage(){
 const router=useRouter();
 const [products,setProducts]=useState<Product[]>([]);
 const [userId,setUserId]=useState('');
 const [address,setAddress]=useState('');const [lat,setLat]=useState('');const [lng,setLng]=useState('');
 const [note,setNote]=useState('');
 const [items,setItems]=useState<Record<string,{tray:number;half:number}>>({});
 const [msg,setMsg]=useState('กำลังโหลด...');
 const [busy,setBusy]=useState(false);
 const [closed,setClosed]=useState(false);
 useEffect(()=>{(async()=>{
  const now=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Bangkok',hour:'2-digit',minute:'2-digit',hour12:false});
  setClosed(now>='15:00');
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setMsg('กรุณาเข้าสู่ระบบก่อนสั่งซื้อ');return}
  setUserId(user.id);
  const {data:profile}=await supabase.from('profiles').select('address,map_lat,map_lng').eq('id',user.id).maybeSingle();
  if(profile?.address)setAddress(profile.address);if(profile?.map_lat!=null)setLat(String(profile.map_lat));if(profile?.map_lng!=null)setLng(String(profile.map_lng));
  const {data,error}=await supabase.from('products').select('*').order('sort_order');
  if(error){setMsg('โหลดสินค้าไม่สำเร็จ: '+error.message);return}
  setProducts(data||[]);setMsg('');
 })()},[]);
 const total=useMemo(()=>products.reduce((sum,p)=>sum+(p.price_tray||0)*(items[p.id]?.tray||0)+(p.price_half||0)*(items[p.id]?.half||0),0),[products,items]);
 function change(id:string,pack:'tray'|'half',value:number){setItems(old=>({...old,[id]:{tray:old[id]?.tray||0,half:old[id]?.half||0,[pack]:Math.max(0,Math.min(100,value))}}))}
 async function submit(){
  if(!userId){router.push('/auth');return}
  if(closed){setMsg('ร้านปิดรับออเดอร์เวลา 15:00 น. กรุณาสั่งวันถัดไป');return}
  const chosen=products.flatMap(p=>[{product_id:p.id,pack_type:'tray',quantity:items[p.id]?.tray||0},{product_id:p.id,pack_type:'half',quantity:items[p.id]?.half||0}]).filter(x=>x.quantity>0);
  if(!chosen.length){setMsg('กรุณาเลือกสินค้าอย่างน้อย 1 รายการ');return}
  setBusy(true);setMsg('');
  const {data,error}=await supabase.rpc('place_order',{p_items:chosen,p_delivery_address:address,p_delivery_lat:lat===''?null:Number(lat),p_delivery_lng:lng===''?null:Number(lng),p_note:note});
  setBusy(false);
  if(error){setMsg(error.message);return}
  setMsg('ส่งคำสั่งซื้อแล้ว เลขที่: '+data);
  setTimeout(()=>router.push('/account'),1200);
 }
 return <main className="wrap"><a href="/">← กลับหน้าร้าน</a><h1>สั่งซื้อไข่ไก่</h1><p className="muted">รับออเดอร์ก่อน 15:00 น. เริ่มจัดส่งตั้งแต่ 17:00 น.</p>
 {msg&&<div className="notice">{msg}</div>}{closed&&<div className="notice">วันนี้ปิดรับออเดอร์แล้ว</div>}
 {products.map(p=><section className="card" key={p.id} style={{marginBottom:12}}><div className="row space"><h3>{p.name}</h3><span className="pill">{p.available?'มีสินค้า':'หมด'}</span></div>
 <div className="row"><div style={{flex:1}}><label>แผง • {p.price_tray??'ยังไม่กำหนด'} บาท</label><input type="number" min="0" max="100" disabled={!p.available||p.price_tray===null} value={items[p.id]?.tray||0} onChange={e=>change(p.id,'tray',Number(e.target.value))}/></div>
 <div style={{flex:1}}><label>ครึ่งแผง • {p.price_half??'ยังไม่กำหนด'} บาท</label><input type="number" min="0" max="100" disabled={!p.available||p.price_half===null} value={items[p.id]?.half||0} onChange={e=>change(p.id,'half',Number(e.target.value))}/></div></div></section>)}
 <section className="card"><h3>ข้อมูลจัดส่ง</h3><label>ที่อยู่จัดส่ง</label><textarea value={address} onChange={e=>setAddress(e.target.value)} rows={3}/><div className="row"><div style={{flex:1}}><label>พิกัด Latitude</label><input type="number" value={lat} onChange={e=>setLat(e.target.value)} placeholder="เช่น 6.4"/></div><div style={{flex:1}}><label>พิกัด Longitude</label><input type="number" value={lng} onChange={e=>setLng(e.target.value)} placeholder="เช่น 101.2"/></div></div><label>หมายเหตุ</label><textarea value={note} onChange={e=>setNote(e.target.value)} rows={2}/><h2>รวมโดยประมาณ {total.toLocaleString('th-TH')} บาท</h2><button className="btn" disabled={busy||closed||!userId} onClick={submit}>{busy?'กำลังส่งคำสั่งซื้อ...':'ยืนยันสั่งซื้อ'}</button></section>
 </main>
}
