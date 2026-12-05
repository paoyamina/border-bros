import API_BASE_URL from '../config/api';
export const SESSION_TOKEN='bosse_catalog_token';
export const selectedBusiness='bosse_negocio';
export const getToken=()=>sessionStorage.getItem(SESSION_TOKEN);
export function clearSession(){sessionStorage.removeItem(SESSION_TOKEN);sessionStorage.removeItem(selectedBusiness);}
export async function validateSession(token,signal){
  const response=await fetch(`${API_BASE_URL}/api/sesion`,{headers:{Authorization:`Bearer ${token}`},signal});
  if(response.status===401||response.status===403)return null;
  if(!response.ok)throw new Error(`Verificación de sesión: HTTP ${response.status}`);
  const data=await response.json();
  if(!data.success||!Array.isArray(data.negocios)||!data.id)throw new Error('Respuesta de sesión inesperada.');
  return {...data,idCajero:data.usuario_login};
}
