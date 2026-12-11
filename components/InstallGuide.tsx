'use client';
import {useEffect,useState} from 'react';
import {Download,Share,PlusSquare,Smartphone,CheckCircle2,ShieldCheck,ShoppingBasket} from 'lucide-react';

type InstallPromptEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
export default function InstallGuide({admin=false}:{admin?:boolean}){
 const [promptEvent,setPromptEvent]=useState<InstallPromptEvent|null>(null);
 const [ios,setIos]=useState(false);const [installed,setInstalled]=useState(false);const [busy,setBusy]=useState(false);
 useEffect(()=>{
  const ua=navigator.userAgent;
  setIos(/iphone|ipad|ipod/i.test(ua));
  setInstalled(window.matchMedia('(display-mode: standalone)').matches||(navigator as Navigator&{standalone?:boolean}).standalone===true);
  const onPrompt=(e:Event)=>{e.preventDefault();setPromptEvent(e as InstallPromptEvent)};
  const onInstalled=()=>{setInstalled(true);setPromptEvent(null)};
  window.addEventListener('beforeinstallprompt',onPrompt);window.addEventListener('appinstalled',onInstalled);
  return()=>{window.removeEventListener('beforeinstallprompt',onPrompt);window.removeEventListener('appinstalled',onInstalled)};
 },[]);
 async function install(){if(!promptEvent)return;setBusy(true);await promptEvent.prompt();await promptEvent.userChoice;setBusy(false);setPromptEvent(null)}
 const accent=admin?'#174d3a':'#236b4f';
 return <main style={{minHeight:'100vh',background:'#f7f8f3',padding:'28px 16px',color:'#20352b'}}>
  <section style={{maxWidth:620,margin:'0 auto'}}>
   <a href={admin?'/admin':'/'} style={{color:accent,fontWeight:700}}>← {admin?'กลับหน้าจัดการร้าน':'กลับหน้าร้าน'}</a>
   <div style={{background:'#fff',border:'1px solid #e4ebe4',borderRadius:24,padding:26,marginTop:18,boxShadow:'0 12px 35px #1b3e260d'}}>
    <div style={{width:84,height:84,borderRadius:22,overflow:'hidden',margin:'0 auto 14px'}}><img src={admin?'/icons/admin.svg':'/icons/customer.svg'} alt="" width="84" height="84"/></div>
    <div style={{textAlign:'center'}}>
     <div style={{fontSize:12,letterSpacing:1.5,color:accent,fontWeight:800}}>{admin?'ADMIN WEB APP':'CUSTOMER WEB APP'}</div>
     <h1 style={{fontSize:27,margin:'7px 0'}}>{admin?'แอปแอดมินร้านไข่ไก่อิรชาด':'แอปลูกค้าร้านไข่ไก่อิรชาด'}</h1>
     <p style={{color:'#718078',margin:'0 0 18px'}}>{admin?'จัดการร้าน กำหนดราคา ตรวจสอบคำสั่งซื้อ และตอบกลับลูกค้า':'เลือกซื้อไข่ไก่ สั่งซื้อ และติดตามสถานะคำสั่งซื้อ'}</p>
    </div>
    {installed?<div style={{padding:15,borderRadius:14,background:'#eaf4eb',color:'#246747',display:'flex',gap:9,alignItems:'center'}}><CheckCircle2/> ติดตั้งแอปนี้บนอุปกรณ์แล้ว</div>:promptEvent?<button onClick={install} disabled={busy} style={{width:'100%',padding:15,border:0,borderRadius:13,background:accent,color:'#fff',fontWeight:700,fontSize:16,cursor:'pointer',display:'flex',justifyContent:'center',gap:9,alignItems:'center'}}><Download size={19}/>{busy?'กำลังเปิดหน้าติดตั้ง...':'ติดตั้งแอปบนโทรศัพท์'}</button>:<div style={{padding:15,borderRadius:14,background:'#f2f6f1',textAlign:'center',color:'#45634d'}}>เปิดเมนูของเบราว์เซอร์แล้วเลือก “เพิ่มไปยังหน้าจอหลัก” หรือ “ติดตั้งแอป”</div>}
    <div style={{marginTop:24,borderTop:'1px solid #e4ebe4',paddingTop:18}}>
     <h2 style={{fontSize:18,margin:'0 0 12px'}}>วิธีติดตั้งบนโทรศัพท์</h2>
     {ios?<><Step icon={<Share size={19}/>} title="1. กดปุ่มแชร์" detail="ใน Safari กดปุ่มแชร์ (รูปสี่เหลี่ยมมีลูกศรชี้ขึ้น) ด้านล่างหน้าจอ"/><Step icon={<PlusSquare size={19}/>} title="2. เลือก เพิ่มไปยังหน้าจอโฮม" detail="เลื่อนเมนูลงมาแล้วแตะ “Add to Home Screen” หรือ “เพิ่มไปยังหน้าจอโฮม”"/><Step icon={<Smartphone size={19}/>} title="3. กด เพิ่ม" detail="ยืนยันชื่อแอป แล้วไอคอนจะปรากฏบนหน้าจอ iPhone"/></>:<><Step icon={<Download size={19}/>} title="1. เปิดด้วย Google Chrome" detail="ใช้ Chrome บน Android แล้วเปิดลิงก์หน้านี้"/><Step icon={<PlusSquare size={19}/>} title="2. เลือก ติดตั้งแอป" detail="กดปุ่มติดตั้งด้านบน หรือเมนู ⋮ แล้วเลือก “Install app” / “Add to Home screen”"/><Step icon={<Smartphone size={19}/>} title="3. ยืนยันติดตั้ง" detail="ไอคอนแอปจะปรากฏบนหน้าจอโทรศัพท์"/></>}
    </div>
    {admin&&<div style={{marginTop:17,padding:13,background:'#fff6df',borderRadius:12,color:'#765b20',fontSize:13,display:'flex',gap:9}}><ShieldCheck size={20} style={{flexShrink:0}}/> การติดตั้งไอคอนไม่ได้ให้สิทธิ์แอดมินโดยอัตโนมัติ ต้องเข้าสู่ระบบด้วยบัญชีที่ได้รับสิทธิ์ผู้ดูแลร้านเท่านั้น</div>}
    {!admin&&<div style={{marginTop:17,padding:13,background:'#f2f6f1',borderRadius:12,color:'#45634d',fontSize:13,display:'flex',gap:9}}><ShoppingBasket size={20} style={{flexShrink:0}}/> ลูกค้าสามารถใช้งานแอปเพื่อเลือกสินค้าและสั่งซื้อได้ โดยเข้าสู่ระบบด้วยบัญชีลูกค้าของตนเอง</div>}
   </div>
  </section>
 </main>
}
function Step({icon,title,detail}:{icon:React.ReactNode;title:string;detail:string}){
 return <div style={{display:'flex',gap:12,alignItems:'flex-start',padding:'12px 0',borderBottom:'1px solid #eef1eb'}}>
  <span style={{width:38,height:38,flexShrink:0,borderRadius:12,background:'#eaf2eb',color:'#286746',display:'grid',placeItems:'center'}}>{icon}</span>
  <span><b style={{display:'block'}}>{title}</b><small style={{color:'#718078',fontSize:13}}>{detail}</small></span>
 </div>
}
