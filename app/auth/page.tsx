'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';

export default function Auth(){
 const router=useRouter();
 const [mode,setMode]=useState<'login'|'signup'>('signup');
 const [form,setForm]=useState({email:'',password:'',full_name:'',nickname:'',gender:'',phone:'',facebook_id:'',line_id:'',address:'',map_lat:'',map_lng:'',note:''});
 const [msg,setMsg]=useState('');
 const [busy,setBusy]=useState(false);
 const change=(key:string,value:string)=>setForm(old=>({...old,[key]:value}));
 async function submit(){
  setBusy(true);setMsg('');
  try{
   if(!form.email.trim()||!form.password){setMsg('กรุณากรอกอีเมลและรหัสผ่าน');return}
   if(form.password.length<6){setMsg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');return}
   if(mode==='signup'){
    if(!form.full_name.trim()){setMsg('กรุณากรอกชื่อ-นามสกุล');return}
    const {data,error}=await supabase.auth.signUp({email:form.email.trim(),password:form.password,options:{data:{
     full_name:form.full_name,nickname:form.nickname,gender:form.gender,phone:form.phone,
     facebook_id:form.facebook_id,line_id:form.line_id,address:form.address,map_lat:form.map_lat,map_lng:form.map_lng,note:form.note
    }}});
    if(error)throw error;
    setMsg(data.session?'สมัครสมาชิกสำเร็จ':'สมัครแล้ว กรุณาตรวจสอบอีเมลเพื่อยืนยันบัญชี');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:form.email.trim(),password:form.password});
    if(error)throw error;
    router.push('/account');router.refresh();
   }
  }catch(e){setMsg(e instanceof Error?e.message:'เกิดข้อผิดพลาด กรุณาลองใหม่')}
  finally{setBusy(false)}
 }
 const fields:[string,string,string][]=[
  ['nickname','ชื่อเล่น','text'],['phone','เบอร์โทรศัพท์','tel'],['facebook_id','Facebook ID','text'],['line_id','LINE ID','text'],['address','ที่อยู่จัดส่ง','text'],['map_lat','พิกัดละติจูด (Latitude)','number'],['map_lng','พิกัดลองจิจูด (Longitude)','number'],['note','หมายเหตุ','text']
 ];
 return <main className="wrap"><a href="/">← กลับหน้าร้าน</a><div className="card" style={{maxWidth:560,margin:'32px auto'}}>
 <h2>{mode==='signup'?'สมัครสมาชิก':'เข้าสู่ระบบ'}</h2>
 {mode==='signup'&&<><label>ชื่อ-นามสกุล *</label><input value={form.full_name} onChange={e=>change('full_name',e.target.value)} required/>
 <label>เพศ</label><select value={form.gender} onChange={e=>change('gender',e.target.value)}><option value="">ไม่ระบุ</option><option value="ชาย">ชาย</option><option value="หญิง">หญิง</option><option value="อื่นๆ">อื่นๆ</option></select>
 {fields.map(([key,label,type])=><div key={key}><label>{label}</label><input type={type} value={(form as any)[key]} onChange={e=>change(key,e.target.value)}/></div>)}</>}
 <label>อีเมล *</label><input type="email" value={form.email} onChange={e=>change('email',e.target.value)} required/>
 <label>รหัสผ่าน (อย่างน้อย 6 ตัว) *</label><input type="password" value={form.password} onChange={e=>change('password',e.target.value)} required/>
 <button className="btn" disabled={busy} onClick={submit}>{busy?'กำลังดำเนินการ...':mode==='signup'?'สมัครสมาชิก':'เข้าสู่ระบบ'}</button>
 {msg&&<p className="notice">{msg}</p>}
 <p><button className="btn secondary" onClick={()=>{setMode(mode==='signup'?'login':'signup');setMsg('')}}>{mode==='signup'?'มีบัญชีแล้ว? เข้าสู่ระบบ':'ยังไม่มีบัญชี? สมัครสมาชิก'}</button></p>
 </div></main>
}
