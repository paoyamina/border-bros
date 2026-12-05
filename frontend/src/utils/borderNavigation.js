// Rutas por negocio. El identificador estable evita colisiones entre nombres.
export const ADMIN_ROUTES = {
  inicio:'', caja:'cortes', caja_nuevo:'cortes/nuevo', caja_editar:'cortes/editar',
  egresos:'egresos', egresos_editar:'egresos/editar', egresos_nuevo:'egresos/nuevo', egresos_caja:'egresos/efectivo',
  egresos_bancos:'egresos/bancos', egresos_banca:'egresos/banca', nomina:'nomina',
  aprobaciones_nomina:'nomina/aprobaciones', historial_nomina:'nomina/historial',
  empleados:'empleados', puestos:'puestos', catalogo:'catalogos',
  inversiones_socios:'adelantos', cambio_divisas:'divisas'
};
const FINANCE_ROUTES = {resumen:'resumen',explorar:'movimientos',graficas:'graficas',borderbro:'borderbro'};
const all=['socio','contador','gobernador','administrador','cajero'];
const cuts=['socio','contador','gobernador','cajero'];
const permissions={inicio:all,caja:cuts,caja_nuevo:cuts,caja_editar:cuts,egresos:all,egresos_editar:all,egresos_nuevo:all,egresos_caja:all,egresos_bancos:all,egresos_banca:all,nomina:all,aprobaciones_nomina:all,historial_nomina:all,empleados:['socio','gobernador','administrador','cajero'],puestos:all,catalogo:['gobernador','contador'],inversiones_socios:['socio','contador','gobernador'],cambio_divisas:['gobernador','administrador','cajero']};
export const canFinance=role=>['socio','contador','gobernador','administrador'].includes(String(role||'').trim().toLowerCase());
export const canRoute=(route,role)=>route.kind==='finance'?canFinance(role):route.kind==='admin'&&Boolean(permissions[route.section]?.includes(String(role||'').trim().toLowerCase()));
export const captureRoute=route=>route.kind==='admin'&&['caja_nuevo','caja_editar','egresos_editar','egresos_nuevo','egresos_caja','egresos_bancos','egresos_banca','nomina','empleados','puestos','inversiones_socios','cambio_divisas','catalogo'].includes(route.section);
export function parseRoute(pathname, search=''){
  const path=pathname.replace(/\/+$/,'')||'/';
  if(path==='/login'||path==='/') return {kind:'login',search};
  if(path==='/negocios') return {kind:'portfolio',search};
  const match=path.match(/^\/negocios\/(\d+)\/(administracion|finanzas)(?:\/(.*))?$/);
  if(!match||Number(match[1])<=0)return {kind:'unknown',search};
  const [,id,area,tail='']=match; const businessId=Number(id);
  if(area==='finanzas'){
    const section=Object.keys(FINANCE_ROUTES).find(k=>FINANCE_ROUTES[k]===(tail||'resumen'));
    return section?{kind:'finance',businessId,section,search}:{kind:'unknown',search};
  }
  const edit=tail.match(/^cortes\/editar\/(\d+)$/);
  if(edit&&Number(edit[1])>0)return {kind:'admin',businessId,section:'caja_editar',cutId:Number(edit[1]),search};
  const expense=tail.match(/^egresos\/editar\/(\d+)$/);
  if(expense&&Number.isSafeInteger(Number(expense[1]))&&Number(expense[1])>0)return {kind:'admin',businessId,section:'egresos_editar',expenseId:Number(expense[1]),search};
  const section=Object.keys(ADMIN_ROUTES).find(k=>!['caja_editar','egresos_editar'].includes(k)&&ADMIN_ROUTES[k]===tail);
  return section?{kind:'admin',businessId,section,search}:{kind:'unknown',search};
}
export function adminPath(id,section='inicio',cutId){
  const key=section||'inicio'; const path=`/negocios/${id}/administracion`;
  if(key==='caja_editar')return cutId?`${path}/cortes/editar/${cutId}`:`${path}/cortes`;
  if(key==='egresos_editar')return cutId?`${path}/egresos/editar/${cutId}`:`${path}/egresos`;
  const tail=ADMIN_ROUTES[key];return tail?`${path}/${tail}`:path;
}
export const financePath=(id,section='resumen',search='')=>`/negocios/${id}/finanzas/${FINANCE_ROUTES[section]||'resumen'}${search}`;
export const locationRoute=()=>parseRoute(window.location.pathname,window.location.search);
export const isPlainClick=e=>e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!e.defaultPrevented;
export function linkClick(e, action){if(isPlainClick(e)){e.preventDefault();action();}}
export function validDate(value){if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return false;const d=new Date(`${value}T12:00:00Z`);return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===value;}
export function periodFromSearch(search){
  const p=new URLSearchParams(search);const from=p.get('desde'),to=p.get('hasta');if(!validDate(from)||!validDate(to)||from>to)return null;
  const baseFrom=p.get('generalDesde'),baseTo=p.get('generalHasta');const hasBase=validDate(baseFrom)&&validDate(baseTo)&&baseFrom<=from&&baseTo>=to;
  const grouping=['total','semana','dia'].includes(p.get('desglose'))?p.get('desglose'):'semana';
  return {from,to,baseFrom:hasBase?baseFrom:from,baseTo:hasBase?baseTo:to,grouping};
}
export function periodSearch(search,from,to,meta={}){const p=new URLSearchParams(search);p.set('desde',from);p.set('hasta',to);
  p.set('generalDesde',meta.baseFrom||from);p.set('generalHasta',meta.baseTo||to);p.set('desglose',meta.grouping||p.get('desglose')||'semana');return `?${p.toString()}`;}
