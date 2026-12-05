import API_BASE_URL,{apiFetch} from '../config/api';
export const cutReference = value => /^CORTE-.+-(GASTO|REGLAMENTO)-\d+$/i.test(String(value||''));
export const expenseDate = value => String(value||'').slice(0,10);
export const sameName = (a,b) => String(a||'').trim().toLowerCase()===String(b||'').trim().toLowerCase();
export function initialCatalog(rows,record,idKey,nameKey){
  if(!record?.[idKey]||!record[nameKey]||rows.some(r=>String(r.id)===String(record[idKey])))return rows;
  return [...rows,{id:record[idKey],nombre:record[nameKey],historico:true}];
}
export async function saveExpenseEdit(record,fields,files){
  const payload={...fields,updated_at_original:record.updated_at??null};
  let options={method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)};
  if(files.length){const data=new FormData();data.append('datos',JSON.stringify(payload));files.forEach(file=>data.append('fotos',file));options={method:'PUT',body:data};}
  const response=await apiFetch(`${API_BASE_URL}/api/egresos/${record.id}`,options);
  const result=await response.json();if(!response.ok||!result.success)throw new Error(result.error||'No se pudo actualizar el egreso.');return result.egreso;
}
export function editCatalogIds(record,categories,providers,category,provider,requestId){
 const cat=categories.find(c=>String(c.id)===String(record.categoria_id)&&sameName(c.nombre,category))||categories.find(c=>sameName(c.nombre,category));const supplier=providers.find(p=>String(p.id)===String(record.proveedor_id)&&sameName(p.nombre,provider))||providers.find(p=>sameName(p.nombre,provider));
 if(!cat)throw new Error('Selecciona una categoría del catálogo.');
 if(!requestId&&!supplier)throw new Error('Selecciona un proveedor del catálogo o una solicitud.');
 return {categoria_id:cat.id,proveedor_id:requestId?null:supplier.id,solicitud_proveedor_id:requestId||null};
}
export function amountsForEdit(record,currency,rate,amount){
 const original=Number(amount),tc=currency==='MXN'?1:Number(rate);
 if(!Number.isFinite(original)||original<=0||!Number.isFinite(tc)||tc<=0)throw new Error('Revisa el importe y tipo de cambio.');
 const unchanged=String(record.divisa||'MXN').toUpperCase()===currency&&Number(record.monto_original)===original&&Number(record.tipo_cambio||1)===tc;
 const converted=unchanged?Number(record.monto_mxn):Math.round((original*tc+Number.EPSILON)*100)/100;
 if(!Number.isFinite(converted)||converted<=0)throw new Error('Revisa el importe en MXN.');
 return {divisa:currency,tipo_cambio:tc,monto_original:original,monto_mxn:converted};
}

export function duplicateKeyChanged(record,fecha,ids,mxn){
 return expenseDate(record.fecha)!==fecha||Number(record.categoria_id)!==Number(ids.categoria_id)||Number(record.proveedor_id||0)!==Number(ids.proveedor_id||0)||Number(record.solicitud_proveedor_id||0)!==Number(ids.solicitud_proveedor_id||0)||Math.round(Number(record.monto_mxn)*100)!==Math.round(mxn*100);
}
