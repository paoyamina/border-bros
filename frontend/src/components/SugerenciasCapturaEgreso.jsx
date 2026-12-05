import React,{useEffect,useState} from 'react';
import API_BASE_URL,{apiFetch} from '../config/api';
export default function SugerenciasCapturaEgreso({proveedores,categorias,proveedor,categoria,concepto,onProveedor,onCategoria,onConcepto}){
 const [rows,setRows]=useState([]),[error,setError]=useState('');
 const pid=proveedores.find(p=>p.nombre===proveedor)?.id||'',cid=categorias.find(c=>c.nombre===categoria)?.id||'';
 useEffect(()=>{let active=true;setRows([]);setError('');if(!pid&&!cid&&String(concepto||'').trim().length<2)return undefined;
  const timer=setTimeout(async()=>{try{const q=new URLSearchParams({proveedor_id:pid,categoria_id:cid,concepto:concepto||''});const r=await apiFetch(`${API_BASE_URL}/api/proveedores/sugerencias-captura?${q}`);const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error);if(active)setRows(d.sugerencias||[]);}catch(e){if(active)setError('No pudimos consultar las sugerencias. Puedes capturar el egreso manualmente.');}},250);
  return()=>{active=false;clearTimeout(timer);};
 },[pid,cid,concepto]);
 const group=(field,callback)=>{const unique=new Map();for(const r of rows){const val=r[field];if(!val)continue;if(!unique.has(val)||r.fuente==='APROBADA')unique.set(val,r);}return [...unique.values()].slice(0,5).map(r=><button type="button" key={r[field]} title={r.fuente==='APROBADA'?'Memoria aprobada':'Historial de gastos'} onClick={()=>callback(r[field])}>{r[field]} · {r.fuente==='APROBADA'?'Aprobado':'Historial'}</button>);};
 return <div aria-live="polite">{error&&<p role="alert">{error}</p>}{!error&&(rows.length?<>{[['proveedor','Proveedores',onProveedor],['categoria','Categorías',onCategoria],['concepto','Conceptos',onConcepto]].map(([field,label,callback])=><div key={field} className="eg2-ayuda-item"><span aria-hidden="true">✦</span><div><p>{label}</p><div className="bosse-supplier-suggestions">{group(field,callback)}</div></div></div>)}</>:<p>Selecciona un proveedor, una categoría o escribe un concepto. Las sugerencias se basan en historial y memoria aprobada. Puedes elegir cada campo por separado.</p>)}</div>;
}
