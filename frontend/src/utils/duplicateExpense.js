import API_BASE_URL,{apiFetch} from '../config/api';
export function confirmRows(rows){
 if(!rows.length)return Promise.resolve(true);
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Posible egreso duplicado');dialog.style.cssText='max-width:min(720px,90vw);max-height:80vh;border:1px solid #ccc;border-radius:10px;padding:20px;font-family:inherit;color:#111;background:#fff;';
  const el=(tag,text,parent=dialog)=>{const e=document.createElement(tag);e.textContent=text;parent.appendChild(e);return e;};
  el('h3','Posible egreso duplicado');el('p','Revisa todos los registros coincidentes. Confirma únicamente si es un gasto distinto.');
  const list=el('div','');list.style.cssText='max-height:45vh;overflow:auto;';
  rows.forEach(r=>{const block=el('div','',list);block.style.cssText='border-top:1px solid #ddd;padding:10px 0;';el('strong',`Registro #${r.id} · ${Number(r.monto_mxn||0).toLocaleString('es-MX',{style:'currency',currency:'MXN'})}`,block);
   for(const [k,v] of Object.entries({Fecha:String(r.fecha||'').slice(0,10),Proveedor:r.proveedor||`Solicitud ${r.solicitud_proveedor_id||'—'}`,Categoría:r.categoria,Concepto:r.concepto,Método:r.tipo_egreso,Referencia:r.referencia,Divisa:r.divisa,Monto_original:r.monto_original,Tipo_de_cambio:r.tipo_cambio,Operador:r.operador,Estado:r.estatus,Cuenta:r.cuenta_id})){el('div',`${k}: ${v??'—'}`,block);}
   if(/^https:\/\//i.test(r.drive_folder_url||'')){const link=el('a','Ver comprobante',block);link.href=r.drive_folder_url;link.target='_blank';link.rel='noopener noreferrer';}else el('div','Comprobante: no disponible',block);
  });
  const label=el('label','');const check=document.createElement('input');check.type='checkbox';label.appendChild(check);label.appendChild(document.createTextNode(' He comprobado que se trata de un gasto diferente.'));
  const actions=el('div','');actions.style.cssText='display:flex;gap:8px;justify-content:flex-end;margin-top:16px;';
  const no=el('button','Volver al formulario',actions),yes=el('button','Guardar de todas formas',actions);no.type=yes.type='button';yes.disabled=true;check.onchange=()=>{yes.disabled=!check.checked;};
  no.onclick=()=>dialog.close('no');yes.onclick=()=>dialog.close('yes');dialog.addEventListener('close',()=>{const approved=dialog.returnValue==='yes';dialog.remove();resolve(approved);},{once:true});
  document.body.appendChild(dialog);dialog.showModal();
 });
}
export async function confirmDuplicateExpense(datos){
  const res=await apiFetch(`${API_BASE_URL}/api/egresos/duplicados`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)});
  const data=await res.json();if(!res.ok||!data.success)throw new Error(data.error||'No se pudieron verificar duplicados.');
  const rows=data.duplicados||[];return (await confirmRows(rows))?rows.map(r=>r.id):null;
}
