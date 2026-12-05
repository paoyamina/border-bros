import {useEffect,useRef,useState} from 'react';

let sequence=0;
const listeners=new Set();
const listMemory=new Map();
const saving=new Set();
export function notify(message,type='info'){
  const text=String(message||'No se pudo completar la operación.').replace(/^[✅🚨⚠️\s]+/u,'').trim();
  const safe=/Unexpected token|<!DOCTYPE|Failed to fetch|NetworkError|ERR_CONNECTION|SyntaxError|ECONN|\bSQLSTATE\b/i.test(text)
    ? 'No pudimos completar la solicitud. Comprueba la conexión e inténtalo nuevamente.' : text;
  listeners.forEach(fn=>fn({id:++sequence,text:safe,type}));
}
export function subscribeNotifications(fn){listeners.add(fn);return()=>listeners.delete(fn);}
export function isSaving(){return saving.size>0;}
export function markFormSaved(){window.dispatchEvent(new Event('borderbros:form-saved'));}
export function clearListMemory(){listMemory.clear();}
export function useSaveGuard(){
  const lock=useRef(null);const [busy,setBusy]=useState(false);
  const begin=()=>{if(lock.current||isSaving())return false;const id=Symbol();lock.current=id;saving.add(id);setBusy(true);return true;};
  const end=()=>{if(lock.current)saving.delete(lock.current);lock.current=null;setBusy(false);};
  useEffect(()=>()=>{if(lock.current)saving.delete(lock.current);lock.current=null;},[]);
  return {busy,begin,end};
}
// Memoria en RAM por usuario, negocio y módulo: no comparte filtros con otras pestañas.
export function useListMemory(key,defaults){
  const [draft,setDraft]=useState(()=>listMemory.get(key)?.draft||{...defaults});
  const [applied,setApplied]=useState(()=>listMemory.get(key)?.applied||{...defaults});
  const [sort,setSort]=useState(()=>listMemory.get(key)?.sort||'original');
  const restored=useRef(false);const initialY=useRef(listMemory.get(key)?.y||0);
  useEffect(()=>{listMemory.set(key,{...listMemory.get(key),draft,applied,sort});},[key,draft,applied,sort]);
  return {draft,setDraft,applied,setApplied,sort,setSort,restored,initialY,key};
}
export function useListScroll(memory,ready){
  const {key,restored,initialY}=memory;
  useEffect(()=>{
    if(!ready)return;
    let frame=0;
    const remember=()=>listMemory.set(key,{...listMemory.get(key),y:window.scrollY});
    if(!restored.current){frame=requestAnimationFrame(()=>{window.scrollTo(0,initialY.current);restored.current=true;window.addEventListener('scroll',remember,{passive:true});});}
    else window.addEventListener('scroll',remember,{passive:true});
    return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',remember);};
  },[key,ready,restored,initialY]);
}
export function orderRows(rows,sort,amount){
  if(sort==='original')return rows;
  return [...rows].sort((a,b)=>sort==='date-asc'?String(a.fecha||'').localeCompare(String(b.fecha||'')):sort==='date-desc'?String(b.fecha||'').localeCompare(String(a.fecha||'')):sort==='amount-asc'?Number(a[amount]||0)-Number(b[amount]||0):Number(b[amount]||0)-Number(a[amount]||0));
}
