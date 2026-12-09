'use client';
import {useEffect,useRef,useState} from 'react';

declare global { interface Window { L:any } }
type Props={value:{lat:number|null;lng:number|null};onChange:(v:{lat:number|null;lng:number|null})=>void};
export default function MapPinPicker({value,onChange}:Props){
 const mapRef=useRef<HTMLDivElement>(null);
 const mapObj=useRef<any>(null);
 const marker=useRef<any>(null);
 const [ready,setReady]=useState(false);
 const [locating,setLocating]=useState(false);
 useEffect(()=>{
  let cancelled=false;
  const cssId='leaflet-css';
  if(!document.getElementById(cssId)){const link=document.createElement('link');link.id=cssId;link.rel='stylesheet';link.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';document.head.appendChild(link)}
  const init=()=>{
   if(cancelled||!mapRef.current||mapObj.current||!window.L)return;
   const L=window.L;
   const map=L.map(mapRef.current,{scrollWheelZoom:false}).setView([6.46,101.14],13);
   L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
   map.on('click',(e:any)=>setPin(e.latlng.lat,e.latlng.lng));
   mapObj.current=map;
   if(value.lat!==null&&value.lng!==null){setPin(value.lat,value.lng);map.setView([value.lat,value.lng],16)}
   setReady(true);
   setTimeout(()=>map.invalidateSize(),250);
  };
  if(window.L)init();
  else{
   let script=document.querySelector<HTMLScriptElement>('script[data-leaflet="true"]');
   if(!script){script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.async=true;script.dataset.leaflet='true';document.body.appendChild(script)}
   script.addEventListener('load',init);
  }
  return()=>{cancelled=true;if(mapObj.current){mapObj.current.remove();mapObj.current=null;marker.current=null}};
 },[]);
 function setPin(lat:number,lng:number){
  if(!mapObj.current)return;
  const L=window.L;
  if(marker.current)marker.current.setLatLng([lat,lng]);
  else marker.current=L.marker([lat,lng],{draggable:true}).addTo(mapObj.current);
  marker.current.off('dragend');
  marker.current.on('dragend',()=>{const p=marker.current.getLatLng();onChange({lat:p.lat,lng:p.lng})});
  onChange({lat,lng});
 }
 function useMyLocation(){
  if(!navigator.geolocation){alert('เบราว์เซอร์นี้ไม่รองรับการระบุตำแหน่ง');return}
  setLocating(true);
  navigator.geolocation.getCurrentPosition(pos=>{const {latitude,longitude}=pos.coords;if(mapObj.current)mapObj.current.setView([latitude,longitude],17);setPin(latitude,longitude);setLocating(false)},()=>{alert('ไม่สามารถเข้าถึงตำแหน่งได้ กรุณาอนุญาต Location หรือแตะบนแผนที่เพื่อปักหมุด');setLocating(false)},{enableHighAccuracy:true,timeout:12000});
 }
 return <section className="map-picker">
  <div className="row space"><div><b>ตำแหน่งจัดส่งบนแผนที่</b><div className="muted small">แตะตำแหน่งบนแผนที่เพื่อปักหมุด หรือเลื่อนหมุดเพื่อปรับตำแหน่ง</div></div><button type="button" className="btn secondary" onClick={useMyLocation} disabled={locating}>{locating?'กำลังค้นหา...':'ใช้ตำแหน่งปัจจุบัน'}</button></div>
  <div ref={mapRef} className="pin-map" aria-label="แผนที่สำหรับปักหมุด"/>
  <div className="map-hint">{value.lat!==null&&value.lng!==null?'✓ ปักหมุดตำแหน่งแล้ว':'ยังไม่ได้ปักหมุด • กรุณาแตะตำแหน่งบนแผนที่'}</div>
  {!ready&&<div className="muted small">กำลังโหลดแผนที่...</div>}
 </section>
}
