import React, { useEffect, useRef, useState, useCallback } from "react";
import Login from "./components/Login";
import MenuPrincipal from "./components/MenuPrincipal";
import GestionEgresos from "./components/GestionEgresos";
import CorteCaja from "./forms/CorteCaja";
import EgresoEditar from "./forms/EgresoEditar";
import EgresoUnificado from "./forms/EgresoUnificado";
import EgresosEfectivo from "./forms/EgresosEfectivo";
import EgresosBancos from "./forms/EgresosBancos";
import EgresosBanca from "./forms/EgresosBanca";
import Nomina from "./forms/Nomina";
import AprobacionesNomina from "./forms/AprobacionesNomina";
import HistorialNomina from "./forms/HistorialNomina";
import Empleados from "./forms/Empleados";
import Puestos from "./forms/Puestos";
import InversionesSocios from "./components/InversionesSocios";
import AnalisisFinanciero from "./components/AnalisisFinanciero";
import GestionCortes from "./components/cortes/GestionCortes";
import CambioDivisas from "./forms/CambioDivisas";
import BorderBrosShell from "./components/BorderBrosShell";
import ProveedorCatalogo from "./components/ProveedorCatalogo";
import SelectorNegocio from "./components/SelectorNegocio";
import {isSaving, notify, clearListMemory} from './utils/borderUX';
import "./BosseTheme.css";
import { BosseBorderBroProvider, BosseBorderBroGlobal, useBosseBorderBroActions } from './components/BosseBorderBroChat';

import { adminPath, financePath, parseRoute, canRoute, canFinance, captureRoute, periodFromSearch, periodSearch, linkClick } from './utils/borderNavigation';
import { getToken, clearSession, validateSession, SESSION_TOKEN, selectedBusiness } from './utils/borderSession';
import './BorderNavigation.css';

const currentURL=()=>window.location.pathname+window.location.search;
const routeFor=url=>{const u=new URL(url,window.location.origin);return parseRoute(u.pathname,u.search);};
function updateBusiness(url,user){
  const route=routeFor(url);
  const membership=user?.negocios?.find(b=>Number(b.negocio_id)===route.businessId);
  if(membership&&canRoute(route,membership.rol))sessionStorage.setItem(selectedBusiness,String(membership.negocio_id));
  else sessionStorage.removeItem(selectedBusiness);
}
const formParents={caja_nuevo:'caja',caja_editar:'caja',egresos_editar:'egresos',egresos_nuevo:'egresos',egresos_caja:'egresos',egresos_bancos:'egresos',egresos_banca:'egresos',aprobaciones_nomina:'nomina',historial_nomina:'nomina'};
const labels={inicio:'Administración',caja:'Cortes de caja',caja_nuevo:'Nuevo corte',caja_editar:'Editar corte',egresos:'Egresos',egresos_editar:'Editar egreso',egresos_nuevo:'Registrar egreso',egresos_caja:'Efectivo',egresos_bancos:'Banco',egresos_banca:'Banca',nomina:'Nómina',aprobaciones_nomina:'Aprobaciones de nómina',historial_nomina:'Historial de nómina',empleados:'Empleados',puestos:'Puestos',catalogo:'Catálogos',inversiones_socios:'Adelantos de socios',cambio_divisas:'Cambio de divisas',resumen:'Resumen',explorar:'Explorar movimientos',graficas:'Constructor',borderbro:'BorderBro'};
function AppContent() {
  const {syncApp,setPrivacy:setChatPrivacy}=useBosseBorderBroActions();
  const [url,setUrl]=useState(currentURL);
  const [user,setUser]=useState(null);
  const [restoring,setRestoring]=useState(true);
  const [avisoSesion,setAvisoSesion]=useState('');
  const [restoreFailed,setRestoreFailed]=useState(false);
  const [restoreAttempt,setRestoreAttempt]=useState(0);
  const userRef=useRef(null),urlRef=useRef(url),dirty=useRef(false),channelRef=useRef(null),restoreRequest=useRef(0),sessionTokenRef=useRef(null);
  const route=routeFor(url);
  const business=user?.negocios?.find(b=>Number(b.negocio_id)===route.businessId);
  const allowed=Boolean(business&&canRoute(route,business.rol));
  const negocioId=allowed?Number(business.negocio_id):null;
  const negocioNombre=business?.nombre||'BOSSE';
  const rol=business?.rol||user?.rol;
  const usuarioActivo=user?.nombre,usuarioId=user?.id;
  const formularioActivo=route.kind==='finance'?'analisis_financiero':route.kind==='admin'&&route.section!=='inicio'?route.section:null;
  const seccionFinanciera=route.kind==='finance'?route.section:'resumen';
  useEffect(()=>{
  const saved=()=>{dirty.current=false;};

  window.addEventListener('borderbros:form-saved',saved);

  return()=>window.removeEventListener(
    'borderbros:form-saved',saved
  );
},[]);

useEffect(()=>{
  if(!user)clearListMemory();
},[user]);

const confirmar=useCallback(()=>{
  if(isSaving()){
    notify(
      'Espera a que termine el guardado antes de salir.',
      'warning'
    );
    return false;
  }

  return !dirty.current ||
    window.confirm(
      'Hay cambios sin guardar. ¿Deseas salir y descartarlos?'
    );
},[]);
  const navigate=useCallback((target,{replace=false,force=false}={})=>{
    if(target===urlRef.current)return true;
    if(!force&&!confirmar())return false;
    dirty.current=false;
    updateBusiness(target,userRef.current);
    window.history[replace?'replaceState':'pushState']({borderbros:true},'',target);
    urlRef.current=target;setUrl(target);return true;
  },[confirmar]);
  const acceptUser=useCallback((data,token)=>{
    if(!token||!Array.isArray(data?.negocios))return;
    sessionStorage.setItem(SESSION_TOKEN,token);sessionTokenRef.current=token;
    userRef.current=data;setUser(data);setAvisoSesion('');setRestoreFailed(false);
    const target=routeFor(urlRef.current);
    if(target.kind==='login'||target.kind==='unknown')navigate('/negocios',{replace:true,force:true});
    else updateBusiness(urlRef.current,data);
  },[navigate]);
  const signOut=useCallback((message='',notify=true)=>{
    const token=sessionTokenRef.current||getToken();
    if(notify&&token)channelRef.current?.postMessage({type:'logout',token});
    restoreRequest.current++;sessionTokenRef.current=null;clearSession();userRef.current=null;setUser(null);setAvisoSesion(message);setRestoreFailed(false);setRestoring(false);
    navigate('/login',{replace:true,force:true});
  },[navigate]);
  useEffect(()=>{
    let alive=true;let timer;let repeat;const controller=new AbortController();
    const channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('borderbros-session-v1'):null;channelRef.current=channel;
    const restore=async token=>{
      const request=++restoreRequest.current;
      clearTimeout(timer);clearInterval(repeat);setRestoring(true);setRestoreFailed(false);
      // Retener el token solo en esta pestaña; siempre verificarlo antes de abrir datos.
      sessionStorage.setItem(SESSION_TOKEN,token);sessionTokenRef.current=token;
      try{
        const data=await validateSession(token,controller.signal);
        if(!alive||request!==restoreRequest.current)return;
        if(data)acceptUser(data,token);else signOut('Tu sesión terminó. Inicia sesión nuevamente.',false);
      }catch(e){if(alive&&request===restoreRequest.current){console.warn('BorderBros: verificación de sesión no disponible.',e.message);setRestoreFailed(true);}}
      finally{if(alive&&request===restoreRequest.current)setRestoring(false);}
    };
    if(channel)channel.onmessage=e=>{
      const msg=e.data||{};
      if(msg.type==='request'&&userRef.current&&getToken())channel.postMessage({type:'offer',requestId:msg.requestId,token:getToken()});
      if(msg.type==='offer'&&msg.requestId===requestId&&!userRef.current&&msg.token&&!getToken()&&waiting){waiting=false;restore(msg.token);}
      if(msg.type==='logout'&&msg.token&&(msg.token===sessionTokenRef.current||msg.token===getToken()))signOut('La sesión se cerró en otra pestaña.',false);
    };
    const requestId=window.crypto?.randomUUID?.()||String(Math.random());let waiting=false;
    const token=getToken();
    if(token)restore(token);
    else if(channel){
      waiting=true;const ask=()=>channel.postMessage({type:'request',requestId});
      ask();repeat=setInterval(ask,400);timer=setTimeout(()=>{waiting=false;clearInterval(repeat);if(alive)setRestoring(false);},1800);
    }
    else setRestoring(false);
    const expired=()=>signOut('Tu sesión terminó. Inicia sesión nuevamente para continuar.');
    window.addEventListener('bosse:sesion-expirada',expired);
    return ()=>{alive=false;clearTimeout(timer);clearInterval(repeat);controller.abort();channel?.close();channelRef.current=null;window.removeEventListener('bosse:sesion-expirada',expired);};
  },[acceptUser,signOut,restoreAttempt]);
  useEffect(()=>{
    const pop=()=>{
      const next=currentURL();if(next===urlRef.current)return;
      if(!confirmar()){window.history.pushState({borderbros:true},'',urlRef.current);return;}
      dirty.current=false;updateBusiness(next,userRef.current);urlRef.current=next;setUrl(next);
    };
    const changed=e=>{if(captureRoute(routeFor(urlRef.current))&&e.target?.closest?.('.bb-platform-content')&&e.target.matches('input,select,textarea'))dirty.current=true;};
    const leave=e=>{if(dirty.current||isSaving()){e.preventDefault();e.returnValue='';}};
    window.addEventListener('popstate',pop);window.addEventListener('beforeunload',leave);document.addEventListener('input',changed,true);document.addEventListener('change',changed,true);
    return()=>{window.removeEventListener('popstate',pop);window.removeEventListener('beforeunload',leave);document.removeEventListener('input',changed,true);document.removeEventListener('change',changed,true);};
  },[confirmar]);
  useEffect(()=>{syncApp({loggedIn:!!user,businessSelected:allowed,userId:usuarioId,businessId:negocioId,businessName:negocioNombre,role:rol,inBorderBro:route.kind==='finance'&&seccionFinanciera==='borderbro',view:route.kind==='finance'?`Análisis Financiero / ${seccionFinanciera}`:`Administración / ${formularioActivo||'inicio'}`});},[syncApp,user,allowed,usuarioId,negocioId,negocioNombre,rol,route.kind,seccionFinanciera,formularioActivo]);
  useEffect(()=>{if(route.kind!=='finance')setChatPrivacy(false);},[route.kind,setChatPrivacy]);
  useEffect(()=>{document.title=user&&allowed?`${negocioNombre} · ${labels[route.section]||'Administración'}`:user?'BorderBros · Mis negocios':'BorderBros · Acceso';},[user,allowed,negocioNombre,route.section]);
  const cerrarSesion=()=>{if(confirmar()&&window.confirm('¿Deseas cerrar sesión en tus pestañas de BorderBros?'))signOut();};
  const seleccionarFormulario=(tipo,corte)=>navigate(adminPath(negocioId,tipo,corte?.id));
  const volverAlMenu=()=>seleccionarFormulario(formParents[formularioActivo]||'inicio');
  const finHref=section=>financePath(negocioId,section,route.kind==='finance'?window.location.search:'');
  const finNav=section=>navigate(finHref(section));
  const adminHref=section=>adminPath(negocioId,section);
  const shellProps={usuarioActivo,rol,negocioNombre,negocioId,puedeVerAnalisis:canFinance(rol),adminSection:formularioActivo||'inicio',financeSection:seccionFinanciera,seccionActiva:route.kind==='finance'?'analisis':'administracion',onAdminSectionChange:seleccionarFormulario,onAdministracion:()=>seleccionarFormulario('inicio'),onAnalisis:()=>finNav('resumen'),onFinanceSectionChange:finNav,onMisNegocios:()=>navigate('/negocios'),onLogout:cerrarSesion,adminHref,financeHref:finHref,routeLabel:labels[route.section],parentSection:formParents[route.section],parentLabel:labels[formParents[route.section]],onNavigate:navigate};
  if(restoring)return <div className="bb-splash"><img src="/logo-principal.png" alt="Border Brothers" className="bb-splash-logo"/><p role="status">Verificando acceso…</p></div>;
  if(restoreFailed&&!user)return <div className="bb-route-error bb-session-retry" role="status"><img src="/logo-principal.png" alt="Border Brothers"/><h2>No pudimos verificar tu sesión</h2><p>Tu acceso aún no se ha confirmado. Comprueba la conexión y vuelve a intentarlo.</p><button type="button" onClick={()=>{setRestoring(true);setRestoreFailed(false);setRestoreAttempt(v=>v+1);}}>Reintentar</button><button type="button" onClick={()=>signOut('',false)}>Volver al inicio de sesión</button></div>;
  if(!user)return <Login onLogin={data=>acceptUser(data,getToken())} avisoSesion={avisoSesion}/>;
  if(route.kind==='portfolio'||route.kind==='login')return <SelectorNegocio usuarioActivo={usuarioActivo} rol={user.rol} onLogout={cerrarSesion} negocios={user.negocios} businessHref={b=>adminPath(b.negocio_id)} onSeleccionarBosse={b=>navigate(adminPath(b.negocio_id))}/>;
  if(!allowed)return <div className="bb-route-error" role="alert"><h2>{route.kind==='unknown'?'Página no encontrada':'Acceso restringido'}</h2><p>{route.kind==='unknown'?'Este enlace no corresponde a una pantalla disponible.':'No tienes permiso para consultar esta sección o negocio.'}</p><a href="/negocios" onClick={e=>linkClick(e,()=>navigate('/negocios'))}>Volver a mis negocios</a></div>;
  const common={usuarioActivo,usuarioId,negocioId,rol,onVolver:volverAlMenu};
  let content;
  switch(formularioActivo){
    case null: content=<MenuPrincipal {...common} onSeleccionarFormulario={seleccionarFormulario} onLogout={cerrarSesion} adminHref={adminHref}/>;break;
    case 'catalogo': content=<ProveedorCatalogo {...common}/>;break;
    case 'caja': content=<GestionCortes {...common} onSeleccionarTipo={seleccionarFormulario} onEditarCorte={corte=>seleccionarFormulario('caja_editar',corte)}/>;break;
    case 'caja_nuevo': content=<CorteCaja {...common}/>;break;
    case 'caja_editar': content=<CorteCaja {...common} corteEditando={{id:route.cutId}} modoEdicion={true}/>;break;
    case 'egresos': content=<GestionEgresos {...common} onSeleccionarTipo={seleccionarFormulario}/>;break;
    case 'egresos_editar': content=<EgresoEditar key={`${negocioId}:${route.expenseId}`} {...common} id={route.expenseId} onGuardado={()=>navigate(adminPath(negocioId,'egresos'),{replace:true,force:true})}/>;break;
    case 'egresos_nuevo': content=<EgresoUnificado {...common}/>;break;
    case 'egresos_caja': content=<EgresosEfectivo {...common}/>;break;
    case 'egresos_bancos': content=<EgresosBancos {...common}/>;break;
    case 'egresos_banca': content=<EgresosBanca {...common}/>;break;
    case 'nomina': content=<Nomina {...common}/>;break;
    case 'aprobaciones_nomina': content=<AprobacionesNomina {...common}/>;break;
    case 'historial_nomina': content=<HistorialNomina {...common}/>;break;
    case 'empleados': content=<Empleados {...common}/>;break;
    case 'puestos': content=<Puestos {...common}/>;break;
    case 'inversiones_socios': content=<InversionesSocios {...common}/>;break;
    case 'cambio_divisas': content=<CambioDivisas {...common}/>;break;
    case 'analisis_financiero': content=<AnalisisFinanciero {...common} negocioNombre={negocioNombre} financeSection={seccionFinanciera} onFinanceSectionChange={finNav} routePeriod={periodFromSearch(route.search)} onChangePeriod={(from,to,meta)=>navigate(financePath(negocioId,seccionFinanciera,periodSearch(window.location.search,from,to,meta)))} />;break;
    default:content=null;
  }
  return <BorderBrosShell key={negocioId} {...shellProps}><React.Fragment key={`${negocioId}:${formularioActivo||'inicio'}:${route.cutId||''}`}>{content}</React.Fragment></BorderBrosShell>;
}

function App(){return <BosseBorderBroProvider><AppContent/><BosseBorderBroGlobal/></BosseBorderBroProvider>;}
export default App;
