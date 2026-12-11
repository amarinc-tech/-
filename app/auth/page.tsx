'use client';
import {useEffect,useMemo,useState} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowLeft,UserRound,MapPin,Navigation,CheckCircle2,Store,ShieldCheck} from 'lucide-react';
import {supabase} from '@/lib/supabase';
import MapPinPicker from '@/components/MapPinPicker';
type Area={id:number;name_th:string;province_id?:number;amphure_id?:number};
const STORAGE_KEY='irchad-customer-profile-v1';
export default function Auth(){
 const router=useRouter();const [mode,setMode]=useState<'login'|'signup'>('signup');
 const [form,setForm]=useState({email:'',password:'',full_name:'',nickname:'',gender:'',phone:'',facebook_id:'',line_id:'',address:'',province_id:'',amphure_id:'',tambon_id:'',province_name:'',amphure_name:'',tambon_name:'',map_lat:null as number|null,map_lng:null as number|null,note:''});
 const [remember,setRemember]=useState(true);const [provinces,setProvinces]=useState<Area[]>([]);const [amphures,setAmphures]=useState<Area[]>([]);const [tambons,setTambons]=useState<Area[]>([]);
 const [msg,setMsg]=useState('');const [busy,setBusy]=useState(false);const [otp,setOtp]=useState('');const [pendingPhone,setPendingPhone]=useState('');
 useEffect(()=>{try{const saved=localStorage.getItem(STORAGE_KEY);if(saved){const parsed=JSON.parse(saved);setForm(old=>({...old,...parsed,email:''}));}}catch{};Promise.all([fetch('https://raw.githubusercontent.com/kongvut/thai-province-data/master/api/v1/province.json').then(r=>{if(!r.ok)throw new Error('province');return r.json()}),fetch('https://raw.githubusercontent.com/kongvut/thai-province-data/master/api/v1/amphure.json').then(r=>{if(!r.ok)throw new Error('amphure');return r.json()}),fetch('https://raw.githubusercontent.com/kongvut/thai-province-data/master/api/v1/tambon.json').then(r=>{if(!r.ok)throw new Error('tambon');return r.json()})]).then(([p,a,t])=>{setProvinces(p);setAmphures(a);setTambons(t)}).catch(()=>setMsg('โหลดข้อมูลจังหวัด/อำเภอ/ตำบลไม่สำเร็จ กรุณาลองรีเฟรชหน้าเว็บ'))},[]);
 const filteredAmphures=useMemo(()=>amphures.filter(a=>String(a.province_id)===form.province_id),[amphures,form.province_id]);
 const filteredTambons=useMemo(()=>tambons.filter(t=>String(t.amphure_id)===form.amphure_id),[tambons,form.amphure_id]);
 const change=(key:string,value:string)=>setForm(old=>({...old,[key]:value}));
 function chooseProvince(id:string){const p=provinces.find(x=>String(x.id)===id);setForm(old=>({...old,province_id:id,province_name:p?.name_th||'',amphure_id:'',amphure_name:'',tambon_id:'',tambon_name:''}))}
 function chooseAmphure(id:string){const a=amphures.find(x=>String(x.id)===id);setForm(old=>({...old,amphure_id:id,amphure_name:a?.name_th||'',tambon_id:'',tambon_name:''}))}
 function chooseTambon(id:string){const t=tambons.find(x=>String(x.id)===id);setForm(old=>({...old,tambon_id:id,tambon_name:t?.name_th||''}))}
 async function submit(){setBusy(true);setMsg('');try{
 const identifier=form.email.trim();
 const isPhone=!identifier.includes('@')&&/^[0-9+()\s-]{9,20}$/.test(identifier);
 const digits=identifier.replace(/\D/g,'');
 const normalizedPhone=isPhone?(identifier.trim().startsWith('+')?'+'+digits:digits.startsWith('0')?'+66'+digits.slice(1):'+66'+digits):'';
 if(!identifier||!form.password){setMsg('กรุณากรอกอีเมลหรือเบอร์โทรศัพท์ และรหัสผ่าน');return}
 if(!isPhone&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)){setMsg('กรุณากรอกอีเมลให้ถูกต้อง หรือกรอกเบอร์โทรศัพท์');return}
 if(isPhone&&normalizedPhone.length<11){setMsg('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง');return}
 if(form.password.length<6){setMsg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');return}
 if(mode==='signup'){
  if(!form.full_name.trim()){setMsg('กรุณากรอกชื่อ-นามสกุล');return}
  if(!form.province_id||!form.amphure_id||!form.tambon_id){setMsg('กรุณาเลือกจังหวัด อำเภอ/เขต และตำบล/แขวงให้ครบ');return}
  if(form.map_lat===null||form.map_lng===null){setMsg('กรุณาปักหมุดตำแหน่งจัดส่งบนแผนที่');return}
  const fullAddress=[form.address,form.tambon_name,form.amphure_name,form.province_name].filter(Boolean).join(' ');
  const options={emailRedirectTo:'https://irchad-egg-shop-amarinc-7495.vercel.app/auth',data:{full_name:form.full_name,nickname:form.nickname,gender:form.gender,phone:form.phone||normalizedPhone,facebook_id:form.facebook_id,line_id:form.line_id,address:fullAddress,province:form.province_name,district:form.amphure_name,subdistrict:form.tambon_name,map_lat:form.map_lat,map_lng:form.map_lng,note:form.note}};
  const {data,error}=await supabase.auth.signUp(isPhone?{phone:normalizedPhone,password:form.password,options}:{email:identifier,password:form.password,options});
  if(error)throw error;
  if(data.session && data.user){
   const profileData={id:data.user.id,full_name:form.full_name,nickname:form.nickname,gender:form.gender,phone:form.phone||normalizedPhone,facebook_id:form.facebook_id,line_id:form.line_id,address:fullAddress,map_lat:form.map_lat,map_lng:form.map_lng,note:form.note};
   const {error:profileError}=await supabase.from('profiles').upsert(profileData,{onConflict:'id'});
   if(profileError) console.error('profile save:',profileError.message);
  }
  if(remember){const {email,password,...safe}=form;localStorage.setItem(STORAGE_KEY,JSON.stringify({...safe,address:form.address}))}else localStorage.removeItem(STORAGE_KEY);
  if(isPhone&&!data.session){setPendingPhone(normalizedPhone);setMsg('ส่งรหัสยืนยันทาง SMS แล้ว กรุณากรอกรหัส 6 หลักด้านล่าง');return}
  if(data.session){setMsg('สมัครสมาชิกสำเร็จ กำลังเข้าสู่หน้าร้าน...');router.replace('/');router.refresh();}
  else setMsg('สมัครแล้ว แต่ยังไม่มีเซสชันเข้าสู่ระบบ กรุณาตรวจสอบการตั้งค่า Email Confirmations ใน Supabase');
 }else{
  const {error}=await supabase.auth.signInWithPassword(isPhone?{phone:normalizedPhone,password:form.password}:{email:identifier,password:form.password});
  if(error)throw error;router.push('/');router.refresh()
 }
 }catch(e){setMsg(e instanceof Error?e.message:'เกิดข้อผิดพลาด กรุณาลองใหม่')}finally{setBusy(false)}}
 async function verifyPhone(){setBusy(true);setMsg('');try{const {error}=await supabase.auth.verifyOtp({phone:pendingPhone,token:otp.trim(),type:'sms'});if(error)throw error;setPendingPhone('');setMsg('ยืนยันเบอร์โทรศัพท์และสมัครสมาชิกสำเร็จ');router.push('/');router.refresh()}catch(e){setMsg(e instanceof Error?e.message:'ยืนยันรหัสไม่สำเร็จ กรุณาตรวจสอบรหัสอีกครั้ง')}finally{setBusy(false)}}
 return <main className="auth-shell"><a href="/" className="back-link"><ArrowLeft size={16}/> กลับหน้าร้าน</a><div className="auth-card"><div className="auth-heading"><div className="auth-logo"><Store size={26}/></div><span className="eyebrow">WELCOME TO IRCHAD EGG SHOP</span><h1>{mode==='signup'?'สมัครสมาชิก':'เข้าสู่ระบบ'}</h1><p className="muted">{mode==='signup'?'กรอกข้อมูลครั้งเดียว เพื่อสั่งซื้อและติดตามการจัดส่งได้สะดวก':'ยินดีต้อนรับกลับเข้าสู่ร้านไข่ไก่อิรชาด'}</p></div>
 {mode==='signup'&&<><div className="form-section-title"><UserRound size={17}/> ข้อมูลส่วนตัว</div><label>ชื่อ-นามสกุล *</label><input value={form.full_name} onChange={e=>change('full_name',e.target.value)} placeholder="ชื่อและนามสกุล" autoComplete="name"/><div className="form-two"><div><label>ชื่อเล่น</label><input value={form.nickname} onChange={e=>change('nickname',e.target.value)} placeholder="ชื่อเล่น"/></div><div><label>เพศ</label><select value={form.gender} onChange={e=>change('gender',e.target.value)}><option value="">ไม่ระบุ</option><option value="ชาย">ชาย</option><option value="หญิง">หญิง</option><option value="อื่นๆ">อื่นๆ</option></select></div></div><label>เบอร์โทรศัพท์</label><input type="tel" value={form.phone} onChange={e=>change('phone',e.target.value)} placeholder="08X-XXX-XXXX" autoComplete="tel"/><div className="form-two"><div><label>Facebook ID</label><input value={form.facebook_id} onChange={e=>change('facebook_id',e.target.value)} placeholder="Facebook ID"/></div><div><label>LINE ID</label><input value={form.line_id} onChange={e=>change('line_id',e.target.value)} placeholder="LINE ID"/></div></div>
 <div className="form-section-title"><MapPin size={17}/> ที่อยู่และตำแหน่งจัดส่ง</div><label>จังหวัด</label><select value={form.province_id} onChange={e=>chooseProvince(e.target.value)}><option value="">เลือกจังหวัด</option>{provinces.map(p=><option key={p.id} value={p.id}>{p.name_th}</option>)}</select><label>อำเภอ / เขต</label><select value={form.amphure_id} onChange={e=>chooseAmphure(e.target.value)} disabled={!form.province_id}><option value="">เลือกอำเภอ / เขต</option>{filteredAmphures.map(a=><option key={a.id} value={a.id}>{a.name_th}</option>)}</select><label>ตำบล / แขวง</label><select value={form.tambon_id} onChange={e=>chooseTambon(e.target.value)} disabled={!form.amphure_id}><option value="">เลือกตำบล / แขวง</option>{filteredTambons.map(t=><option key={t.id} value={t.id}>{t.name_th}</option>)}</select><label>บ้านเลขที่ / หมู่ / ซอย / จุดสังเกต</label><input value={form.address} onChange={e=>change('address',e.target.value)} placeholder="เช่น บ้านเลขที่ 12 หมู่ 3 ตำบล..." autoComplete="street-address"/><MapPinPicker value={{lat:form.map_lat,lng:form.map_lng}} onChange={v=>setForm(old=>({...old,map_lat:v.lat,map_lng:v.lng}))} title="ปักหมุดบ้านหรือจุดส่งสินค้า"/><label>หมายเหตุเพิ่มเติม</label><textarea rows={2} value={form.note} onChange={e=>change('note',e.target.value)} placeholder="รายละเอียดที่ช่วยให้จัดส่งได้ง่ายขึ้น"/><label className="remember-option"><input type="checkbox" checked={remember} onChange={e=>setRemember(e.target.checked)}/> จดจำข้อมูลที่อยู่และข้อมูลส่วนตัวบนอุปกรณ์นี้ เพื่อกรอกครั้งต่อไป</label></>}
 <div className="form-section-title"><ShieldCheck size={17}/> บัญชีผู้ใช้งาน</div><label>อีเมลหรือเบอร์โทรศัพท์ *</label><input type="text" inputMode="text" value={form.email} onChange={e=>change('email',e.target.value)} placeholder="อีเมล หรือ 08XXXXXXXX" autoComplete="username"/><label>รหัสผ่าน (อย่างน้อย 6 ตัว) *</label><input type="password" value={form.password} onChange={e=>change('password',e.target.value)} placeholder="รหัสผ่าน" autoComplete={mode==='signup'?'new-password':'current-password'}/><button className="btn auth-submit" disabled={busy} onClick={submit}>{busy?'กำลังดำเนินการ...':mode==='signup'?'สมัครสมาชิก':'เข้าสู่ระบบ'}</button>{msg&&<p className="notice">{msg}</p>}{pendingPhone&&<div className="phone-otp"><label>รหัสยืนยัน SMS (6 หลัก)</label><input inputMode="numeric" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,''))} placeholder="กรอกรหัส OTP"/><button className="btn auth-submit" disabled={busy||otp.length!==6} onClick={verifyPhone}>{busy?'กำลังตรวจสอบ...':'ยืนยันเบอร์โทรศัพท์'}</button></div>}<p className="auth-switch">{mode==='signup'?'มีบัญชีแล้ว?':'ยังไม่มีบัญชี?'} <button onClick={()=>{setMode(mode==='signup'?'login':'signup');setMsg('')}}>{mode==='signup'?'เข้าสู่ระบบ':'สมัครสมาชิก'}</button></p></div></main>;
}