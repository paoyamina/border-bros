import React,{useEffect,useState,useCallback} from 'react';
import {subscribeNotifications} from '../utils/borderUX';
import './BorderUX.css';
export function BorderNotifications(){
  const [items,setItems]=useState([]);
  useEffect(()=>subscribeNotifications(item=>setItems(old=>[...old.slice(-3),item])),[]);
  const remove=useCallback(id=>setItems(old=>old.filter(x=>x.id!==id)),[]);
  return <div className="bbux-toasts" aria-label="Notificaciones">{items.map(item=><Notice key={item.id} item={item} onClose={remove}/>)}</div>;
}
function Notice({item,onClose}){
  useEffect(()=>{if(item.type==='error'||item.type==='warning')return;const timer=setTimeout(()=>onClose(item.id),6500);return()=>clearTimeout(timer);},[item.id,item.type,onClose]);
  const titles={success:'Operación completada',warning:'Revisa la información',error:'No se pudo completar',info:'Información'};
  return <div className={`bbux-toast bbux-${item.type}`} role={item.type==='error'?'alert':'status'}><span className="bbux-symbol" aria-hidden="true">{item.type==='success'?'✓':item.type==='info'?'i':'!'}</span><div><strong>{titles[item.type]||titles.info}</strong><p>{item.text}</p></div><button type="button" aria-label="Cerrar notificación" onClick={()=>onClose(item.id)}>×</button></div>;
}
export function QueryState({loading,error,empty,onRetry,onClear,label='movimientos'}){
  if(!loading&&!error&&!empty)return null;
  return <div className="bbux-query" role={error?'alert':'status'} aria-busy={loading}>
    {loading?<><span className="bbux-spinner" aria-hidden="true"/><strong>Consultando {label}…</strong><p>Estamos recuperando la información.</p></>:error?<><strong>No pudimos cargar {label}</strong><p>Comprueba la conexión y vuelve a intentarlo. No se muestran importes ni registros incompletos.</p>{onRetry&&<button type="button" onClick={onRetry}>Reintentar</button>}</>:<><strong>No hay resultados</strong><p>{onClear?`No encontramos ${label} con los filtros seleccionados.`:`No hay ${label} registrados para esta consulta.`}</p>{onClear&&<button type="button" onClick={onClear}>Limpiar filtros</button>}</>}
  </div>;
}
export function ListOrder({value,onChange}){return <label className="bbux-order">Ordenar por <select value={value} onChange={e=>onChange(e.target.value)}><option value="original">Orden original</option><option value="date-desc">Fecha reciente</option><option value="date-asc">Fecha anterior</option><option value="amount-desc">Importe mayor</option><option value="amount-asc">Importe menor</option></select></label>;}
