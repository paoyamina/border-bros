import React,{useEffect,useRef,useState} from 'react';
import {canRoute,linkClick} from '../utils/borderNavigation';
const items=[['admin','inicio','Inicio de Administración'],['admin','caja','Cortes de caja'],['admin','caja_nuevo','Registrar corte'],['admin','egresos','Gestión de egresos'],['admin','egresos_nuevo','Registrar egreso'],['admin','nomina','Nómina'],['admin','aprobaciones_nomina','Aprobaciones de nómina'],['admin','historial_nomina','Historial de nómina'],['admin','empleados','Empleados'],['admin','puestos','Puestos'],['admin','catalogo','Catálogos y autorizaciones'],['admin','inversiones_socios','Adelantos de socios'],['admin','cambio_divisas','Cambio de divisas'],['finance','resumen','Resumen financiero'],['finance','explorar','Explorar movimientos'],['finance','graficas','Constructor y gráficas'],['finance','borderbro','BorderBro']];
const normalize=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export default function BorderQuickNavigation({rol,adminHref,financeHref,onNavigate}){
  const dialog=useRef(null),input=useRef(null),[query,setQuery]=useState(''),[index,setIndex]=useState(0);
  const filtered=items.filter(([kind,section,label])=>canRoute({kind,section},rol)&&normalize(label).includes(normalize(query)));
  const open=()=>{setQuery('');setIndex(0);if(!dialog.current?.open)dialog.current?.showModal();input.current?.focus();};
  const close=()=>dialog.current?.close();
  useEffect(()=>{const key=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(dialog.current?.open)dialog.current.close();else open();}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);},[]);
  const href=item=>item[0]==='admin'?adminHref(item[1]):financeHref(item[1]);
  const go=item=>{if(item&&onNavigate(href(item)))close();};
  const keys=e=>{if(e.key==='ArrowDown'){e.preventDefault();setIndex(i=>Math.min(i+1,Math.max(0,filtered.length-1)));}else if(e.key==='ArrowUp'){e.preventDefault();setIndex(i=>Math.max(0,i-1));}else if(e.key==='Enter'&&document.activeElement===input.current){e.preventDefault();go(filtered[index]);}};
  return <><button type="button" className="bb-quick-trigger" onClick={open} title="Buscar módulo (Ctrl + K)"><span aria-hidden="true">⌕</span><span>Buscar módulo</span><kbd>Ctrl K</kbd></button>
    <dialog className="bb-quick-dialog" ref={dialog} onKeyDown={keys} aria-label="Accesos rápidos">
      <div className="bb-quick-header"><label htmlFor="bb-quick-search">¿Qué quieres hacer?</label><button type="button" onClick={close} aria-label="Cerrar">×</button></div>
      <input id="bb-quick-search" ref={input} placeholder="Buscar módulo o acción…" value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);}} autoComplete="off"/>
      <div className="bb-quick-results">{filtered.map((item,i)=><a key={item[0]+item[1]} href={href(item)} className={index===i?'is-selected':''} onMouseEnter={()=>setIndex(i)} onClick={e=>linkClick(e,()=>go(item))}>{item[2]}<small>{item[0]==='finance'?'Finanzas':'Administración'} ›</small></a>)}{!filtered.length&&<p role="status">No encontramos accesos con ese nombre.</p>}</div>
      <small className="bb-quick-help">↑ ↓ Navegar · Enter Abrir · Esc Cerrar</small>
    </dialog></>;
}
