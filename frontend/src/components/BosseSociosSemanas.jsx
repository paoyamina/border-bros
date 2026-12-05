import React, { useCallback, useEffect, useRef, useState } from 'react';
import API_BASE_URL,{apiFetch} from '../config/api';
import * as XLSX from 'xlsx';

const valid = x => (typeof x==='number'||(typeof x==='string'&&x.trim()!==''))&&Number.isFinite(Number(x));
const net = s => valid(s.pendiente_por_pagar) ? Number(s.pendiente_por_pagar) : [s.participacion_gm,s.adelantos,s.devoluciones].every(valid) ? Number((Number(s.participacion_gm)-Number(s.adelantos)+Number(s.devoluciones)).toFixed(2)) : null;
const label = v=>String(v||'').slice(0,10).split('-').reverse().join('/');
const money = v => valid(v)?Number(v).toLocaleString('es-MX',{style:'currency',currency:'MXN'}):'Sin dato';
const safe = v => typeof v==='string'&&/^[\s]*[=+\-@]/.test(v)?"'"+v:v;
const columns=[['Ganancia del GM','participacion_gm'],['Adelantos','adelantos'],['Devoluciones','devoluciones'],['Total a repartir','net']];

// Consulta cada semana con la misma API oficial; nunca prorratea una distribución mensual.
export default function BosseSociosSemanas({negocioId,from,to,weeks=[],socios=[],hide=false,autoLoad=false}){
  const [data,setData]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const controller=useRef(null);
  const load=useCallback(async()=>{
    if(hide||!negocioId||weeks.length<2||weeks.length>12)return;
    const ac=new AbortController();controller.current?.abort();controller.current=ac;setLoading(true);setError('');setData(null);
    try{
      const result=await Promise.all(weeks.map(async w=>{
        const params=new URLSearchParams({negocio_id:String(negocioId),fecha_inicio:w.desde,fecha_fin:w.hasta});
        const res=await apiFetch(`${API_BASE_URL}/api/analisis-financiero?${params}`,{signal:ac.signal});
        const body=await res.json();const range=body.filtros||body.periodo;
        if(!res.ok||!body.success||String(range?.fecha_inicio).slice(0,10)!==w.desde||String(range?.fecha_fin).slice(0,10)!==w.hasta||!Array.isArray(body.distribucion_socios))throw new Error('No fue posible obtener todas las distribuciones oficiales.');
        if(range.negocio_id!=null&&String(range.negocio_id)!==String(negocioId))throw new Error('La consulta pertenece a otro negocio.');
        return {...w,socios:body.distribucion_socios};
      }));
      if(!ac.signal.aborted)setData(result);
    }catch(e){if(!ac.signal.aborted)setError(e.message||'No se pudo consultar el comparativo.');}finally{if(!ac.signal.aborted)setLoading(false);}
  },[hide,negocioId,weeks]);
  useEffect(()=>{if(autoLoad)load();return ()=>controller.current?.abort();},[autoLoad,load]);
  if(weeks.length<2)return null;
  const id=s=>String(s.id??s.socio);
  const ids=new Map(socios.map(s=>[id(s),s.socio]));
  (data||[]).forEach(w=>w.socios.forEach(s=>ids.set(id(s),s.socio)));
  const value=(s,key)=>s?(key==='net'?net(s):s[key]):null;
  const find=(arr,key)=>arr.find(s=>id(s)===key);
  const exportExcel=()=>{
    if(hide||!data)return;
    const rows=[['BOSSE · Distribución semanal'],['Periodo',from,to],['Importes en MXN. Consulta, no registro de pago.'],[],['Socio','Concepto',...data.map(w=>`${label(w.desde)} — ${label(w.hasta)}`),'Total oficial del periodo']];
    for(const [key,name] of ids)for(const [title,field] of columns)rows.push([name,title,...data.map(w=>value(find(w.socios,key),field)),value(find(socios,key),field)]);
    const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet(rows.map(r=>r.map(safe))),'Distribución semanal');XLSX.writeFile(book,`BOSSE_Socios_${from}_${to}.xlsx`);
  };
  return <section className="be-card" style={{marginTop:12}}><div className="be-summary-detail-top"><div><h3>Distribución comparativa por semana</h3><p>Consulta de los importes oficiales de cada semana; no registra pagos ni descuenta adelantos nuevamente.</p></div>{!hide&&data&&<button type="button" className="be-plain-cta" onClick={exportExcel}>Excel comparativo</button>}</div>
    {weeks.length>12?<p className="be-note">Selecciona un intervalo de hasta 12 semanas para comparar socios.</p>:hide?<p className="be-note">Desactiva Privacidad para consultar este comparativo.</p>:<>
    <button type="button" className="be-plain-cta" onClick={load} disabled={loading}>{loading?'Consultando semanas…':data?'Actualizar comparativo':error?'Reintentar':'Consultar distribución de todas las semanas'}</button>
    {error&&<p role="alert" className="be-error">{error}</p>}
    {data&&<><div className="be-table-wrap"><table className="be-table"><thead><tr><th>Socio</th><th>Concepto</th>{data.map(w=><th key={w.key}>S{w.index} · {label(w.desde)} — {label(w.hasta)}</th>)}<th>Total oficial</th></tr></thead><tbody>{[...ids].flatMap(([key,name])=>columns.map(([title,field])=><tr key={key+'-'+field}><td data-label="Socio">{name}</td><td data-label="Concepto">{title}</td>{data.map(w=><td key={w.key} data-label={'Semana '+w.index}>{money(value(find(w.socios,key),field))}</td>)}<td data-label="Total oficial"><strong>{money(value(find(socios,key),field))}</strong></td></tr>))}</tbody></table></div><p className="be-note">El total oficial se obtiene de la consulta completa, no de sumar porcentajes ni recalcular adelantos. Puede haber diferencias de redondeo.</p></>}
    </>}
  </section>;
}
