import { apiFetch } from '../config/api';
import React, { useState, useRef } from "react";
import { API_ENDPOINTS } from "../config/api";
import { validarLogin } from "../utils/validaciones";

function Login({ onLogin, avisoSesion }) {
  const [userCredentials, setUserCredentials] = useState({
    idCajero: "",
    password: "",
  });

  const [error, setError] = useState('');
  const [loading,setLoading] = useState(false);
  const [visible,setVisible] = useState(false);
  const [caps,setCaps] = useState(false);
  const busy=useRef(false);
  const manejarLogin = async (e) => {
    e.preventDefault();
    if(busy.current)return;
    const errorValidacion = validarLogin(userCredentials);
    if(errorValidacion){setError(errorValidacion);return;}
    busy.current=true;setLoading(true);setError('');
    try {
      const respuesta=await apiFetch(API_ENDPOINTS.login,{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({idCajero:userCredentials.idCajero,password:userCredentials.password})
      });
      const datos=await respuesta.json().catch(()=>null);
      if(respuesta.status===401 || respuesta.status===403){setError('El ID de usuario o la contraseña son incorrectos.');return;}
      if(respuesta.status===429){setError('Demasiados intentos. Intenta nuevamente más tarde.');return;}
      if(!respuesta.ok || !datos?.success || !datos.catalog_token){setError('No pudimos iniciar sesión en BorderBros. Intenta nuevamente.');return;}
      sessionStorage.removeItem('bosse_negocio');
      sessionStorage.setItem('bosse_catalog_token',datos.catalog_token);
      onLogin({id:datos.id,nombre:datos.nombre,rol:datos.rol,negocio_id:datos.negocio_id,negocios:datos.negocios||[{negocio_id:datos.negocio_id,nombre:'BOSSE',rol:datos.rol}],idCajero:userCredentials.idCajero});
    }catch(error){setError('No pudimos conectar con BorderBros. Comprueba tu conexión e inténtalo nuevamente.');}
    finally{busy.current=false;setLoading(false);}
  };

  return (
    <div className="bb-login-page">
      <div className="bb-login-aurora bb-login-aurora-one" />
      <div className="bb-login-aurora bb-login-aurora-two" />

      <div className="bb-login-brand-panel">
        <div className="bb-login-brand-copy">
          <img src="/logo-principal.png" alt="Border Brothers" className="bb-login-brand-logo" />
          <div className="bb-login-kicker">BUSINESS OPERATING PLATFORM</div>
          <h1>Todos tus negocios.<br />Una sola plataforma.</h1>
          <p>Operación, finanzas e inteligencia para tomar mejores decisiones.</p>
        </div>

        <div className="bb-login-brand-footer">
          <span className="bb-status-dot" />
          Plataforma segura · Acceso autorizado
        </div>
      </div>

      <div className="bb-login-form-panel">
        <div className="bb-login-card">
          <div className="bb-login-mobile-brand">
            <img src="/logo-principal.png" alt="Border Brothers" />
          </div>

          <div className="bb-login-overline">ACCESO A BORDERBROS</div>
          <h2>Bienvenido</h2>
          <p className="bb-login-subtitle">Ingresa con tus credenciales para continuar.</p>
          {avisoSesion && <p role="status" style={{background:'#fbf3e8',color:'#775733',border:'1px solid #e5d1b5',padding:'12px',borderRadius:'8px',fontSize:'13px'}}>{avisoSesion}</p>}

          <form onSubmit={manejarLogin} aria-busy={loading}>
            <label className="bb-field-label" htmlFor="bb-user-id">ID de usuario</label>
            <input
              id="bb-user-id"
              className="bb-login-input"
              type="text"
              autoComplete="username"
              disabled={loading}
              placeholder="Tu ID de usuario"
              value={userCredentials.idCajero}
              onChange={(e) =>
                setUserCredentials({
                  ...userCredentials,
                  idCajero: e.target.value.toUpperCase(),
                })
              }
            />

            <label className="bb-field-label" htmlFor="bb-password">Contraseña</label>
            <div className="bb-password-wrap"><input
              id="bb-password"
              className="bb-login-input"
              type={visible?"text":"password"}
              autoComplete="current-password" disabled={loading}
              aria-invalid={!!error}
              onKeyDown={e=>setCaps(e.getModifierState("CapsLock"))}
              onKeyUp={e=>setCaps(e.getModifierState("CapsLock"))}
              onBlur={()=>setCaps(false)}
              placeholder="Tu contraseña"
              value={userCredentials.password}
              onChange={(e) =>
                setUserCredentials({
                  ...userCredentials,
                  password: e.target.value,
                })
              }
            />

            <button type="button" className="bb-password-toggle" aria-label={visible?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setVisible(v=>!v)}>{visible?'Ocultar':'Mostrar'}</button></div>
            {caps&&<small className="bb-login-caps" role="status">Bloq Mayús activado</small>}
            {error&&<p className="bb-login-error" role="alert">{error}</p>}
            <button type="submit" className="bb-login-submit" disabled={loading}>
              {loading?'Ingresando…':'Entrar a BorderBros'} <span>→</span>
            </button>
          </form>

          <p className="bb-login-location">Tijuana, B.C. · México</p>
        </div>
      </div>
    </div>
  );
}

export default Login;