import React,{useEffect,useState} from 'react';
import EgresosEfectivo from './EgresosEfectivo';
import EgresosBancos from './EgresosBancos';
import EgresosBanca from './EgresosBanca';
import API_BASE_URL,{apiFetch} from '../config/api';
const forms={efectivo:EgresosEfectivo,bancos:EgresosBancos,banco:EgresosBancos,banca:EgresosBanca};
export default function EgresoEditar({id,negocioId,onVolver,onGuardado,...props}){
 const [record,setRecord]=useState(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{window.scrollTo(0,0);const ctl=new AbortController();setRecord(null);setError('');(async()=>{try{
  const r=await apiFetch(`${API_BASE_URL}/api/egresos?negocio_id=${negocioId}&id=${id}`,{signal:ctl.signal});const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||'No se pudo consultar el egreso.');if(d.edicion_completa!==true)throw new Error('La actualización del servidor aún no está disponible. Vuelve a intentarlo cuando termine Render.');const item=(d.egresos||[]).find(x=>String(x.id)===String(id)&&String(x.negocio_id)===String(negocioId));if(!item)throw new Error('No se encontró el egreso en este negocio.');if(['CANCELADO','CANCELADA','ANULADO','ANULADA'].includes(String(item.estatus||'').toUpperCase()))throw new Error('El egreso está cancelado. Reactívalo antes de editar.');if(!forms[String(item.tipo_egreso||'').toLowerCase()])throw new Error('El medio de pago de este egreso no está disponible para edición.');if(!ctl.signal.aborted)setRecord(item);
 }catch(e){if(!ctl.signal.aborted)setError(e.message);}})();return()=>ctl.abort();},[id,negocioId,retry]);
 if(!record)return <div className="eg2-pagina"><div className="eg2-tarjeta"><button type="button" onClick={onVolver}>← Volver a Gestión de egresos</button><h1>Editar egreso #{id}</h1>{error?<><p role="alert">{error}</p><button type="button" onClick={()=>setRetry(x=>x+1)}>Reintentar</button></>:<p role="status">Cargando registro…</p>}</div></div>;
 const Form=forms[String(record.tipo_egreso).toLowerCase()];
 return <Form key={record.id} {...props} negocioId={negocioId} egresoEditando={record} onVolver={onVolver} onGuardado={onGuardado}/>;
}
