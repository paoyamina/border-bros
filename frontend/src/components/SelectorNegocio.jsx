import React from "react";
import { linkClick } from "../utils/borderNavigation";

function SelectorNegocio({ usuarioActivo, rol, onSeleccionarBosse, negocios=[], onLogout, businessHref }) {
  return (
    <div className="bb-business-home">
      <header className="bb-business-home-header">
        <img src="/logo-principal.png" alt="Border Brothers" className="bb-home-brand" />
        <div className="bb-home-user">
          <div>
            <strong>{usuarioActivo || "Usuario"}</strong>
            <span>{rol || "Sin rol"}</span>
          </div>
          <button type="button" onClick={onLogout}>Cerrar sesión</button>
        </div>
      </header>

      <main className="bb-business-home-main">
        <div className="bb-home-eyebrow">PORTAFOLIO DE NEGOCIOS</div>
        <h1>¿Qué negocio quieres gestionar?</h1>
        <p className="bb-home-intro">
          Selecciona un negocio para entrar a su operación y análisis financiero.
        </p>

        <div className="bb-business-grid">
          {negocios.map(business=><a key={business.negocio_id} className="bb-business-card bb-real-link" href={businessHref(business)} onClick={e=>linkClick(e,()=>onSeleccionarBosse(business))}>
            <div className="bb-business-card-topline">
              <span className="bb-status-dot" />
              <span>Activo</span>
            </div>

            <div className="bb-business-card-logo">
              {String(business.nombre).trim().toUpperCase()==="BOSSE"?<img src="/Logo_BOSSE.png" alt="BOSSE Tijuana" />:business.logo_url?<img src={business.logo_url} alt={business.nombre}/>:<strong className="bb-business-text-logo">{business.nombre}</strong>}
            </div>

            <div className="bb-business-card-footer">
              <div>
                <strong>{business.nombre}</strong>
                <span>{business.rol} · Operación y finanzas</span>
              </div>
              <span className="bb-business-arrow">→</span>
            </div>
          </a>)}
          {!negocios.length&&<p>No tienes negocios asignados.</p>}
        </div>

        <div className="bb-home-footnote">
          <span className="bb-home-footnote-line" />
          <span>BorderBros · One platform, every business</span>
        </div>
      </main>
    </div>
  );
}

export default SelectorNegocio;
