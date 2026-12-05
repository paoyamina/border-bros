import React from "react";
import { linkClick } from "../utils/borderNavigation";
import BorderQuickNavigation from "./BorderQuickNavigation";
import "./BosseAdminSubnav.css";
import "./BosseSidebarWordmark.css";
import BosseFinanceIcon from "./BosseFinanceIcon";

function BorderBrosShell({
  children,
  usuarioActivo,
  rol,
  negocioNombre = "BOSSE",
  seccionActiva = "administracion",
  adminSection = "inicio",
  onAdminSectionChange = () => {},
  puedeVerAnalisis = false,
  financeSection = 'resumen',
  onFinanceSectionChange = () => {},
  onAdministracion,
  onAnalisis,
  onMisNegocios,
  onLogout,
  adminHref, financeHref, routeLabel, parentSection, parentLabel, onNavigate,
}) {
const [compact,setCompact]=React.useState(()=>localStorage.getItem("bb-sidebar-compact")==="1");
const toggleCompact=()=>setCompact(old=>{localStorage.setItem("bb-sidebar-compact",old?"0":"1");return !old;});
const isBosse=String(negocioNombre).trim().toUpperCase()==="BOSSE";
const inicial = String(usuarioActivo || "U").trim().charAt(0).toUpperCase();
const [adminNavOpen, setAdminNavOpen] = React.useState(seccionActiva === 'administracion' && adminSection === 'inicio');
const [financeNavOpen, setFinanceNavOpen] = React.useState(seccionActiva === 'analisis');
React.useEffect(() => {
  setFinanceNavOpen(seccionActiva === 'analisis');
}, [seccionActiva]);
React.useEffect(() => {
  // Al entrar a un formulario, recogemos el menú para despejar la pantalla.
  setAdminNavOpen(seccionActiva === 'administracion' && adminSection === 'inicio');
}, [seccionActiva, adminSection]);


return (
    <div
  className={`bb-platform-shell bb-theme-minimal bb-finance-premium ${compact?"bb-shell-compact":""}`}
>
      <aside className="bb-platform-sidebar">
        <div className="bb-brand-block">
  <span className="bb-bosse-wordmark" aria-label={negocioNombre}>
    <span className="bb-bosse-wordmark-full" aria-hidden="true">{negocioNombre}</span>
    <span className="bb-bosse-wordmark-short" aria-hidden="true">{String(negocioNombre).charAt(0)}</span>
  </span>
  <span className="bb-brand-caption">Business Operating Platform</span>
  <button type="button" className="bb-sidebar-toggle" title={compact?"Expandir menú":"Contraer menú"} aria-label={compact?"Expandir menú":"Contraer menú"} onClick={toggleCompact}>{compact?"›":"‹"}</button>
</div>

        <button type="button" className="bb-business-switcher" title="Cambiar negocio" aria-label="Cambiar negocio" onClick={onMisNegocios}>
          <span className="bb-business-logo-wrap">
            {isBosse?<img src="/Logo_BOSSE.png" alt={negocioNombre} />:<span>{String(negocioNombre).charAt(0)}</span>}
          </span>
          <span className="bb-business-switcher-copy">
            <small>Negocio actual</small>
            <strong>{negocioNombre}</strong>
          </span>
          <span className="bb-business-chevron">⌄</span>
        </button>

        <nav className="bb-platform-nav" aria-label="Navegación principal">
          <button
            type="button"
            className={`bb-nav-item ${seccionActiva === "administracion" ? "is-active" : ""}`}
            onClick={() => {
              if(compact&&window.innerWidth>1150){setCompact(false);localStorage.setItem("bb-sidebar-compact","0");setAdminNavOpen(true);if(seccionActiva!=="administracion")onAdministracion?.();return;}
              if (seccionActiva === 'administracion') setAdminNavOpen(v => !v);
              else { setAdminNavOpen(true); onAdministracion?.(); }
            }}
            title="Administración" aria-label="Administración"
            aria-expanded={seccionActiva === 'administracion' && adminNavOpen}
            aria-controls="bb-admin-navigation-items"
          >
            <span className="bb-nav-icon"><BosseFinanceIcon name="receipt" size={19}/></span>
            <span>Administración</span>
            <span className="bb-admin-collapse-caret" aria-hidden="true">{adminNavOpen ? "▴" : "▾"}</span>
          </button>
          {seccionActiva === 'administracion' && adminNavOpen && (
            <div id="bb-admin-navigation-items" className="bb-admin-subnav" aria-label="Secciones de Administración">
              {[
                { id: 'inicio', label: 'Inicio', icon: '⌂' },
                { id: 'caja', label: 'Cortes de caja', icon: '▤', roles: ['socio','contador','gobernador','cajero'] },
                { id: 'egresos', label: 'Egresos', icon: '▣', roles: ['socio','contador','gobernador','administrador','cajero'] },
                { id: 'nomina', label: 'Nómina', icon: '♙', roles: ['socio','contador','gobernador','administrador','cajero'] },
                { id: 'empleados', label: 'Empleados', icon: '♧', roles: ['socio','gobernador','administrador','cajero'] },
                { id: 'puestos', label: 'Puestos', icon: '♢', roles: ['socio','contador','gobernador','administrador','cajero'] },
                { id: 'catalogo', label: 'Catálogos', icon: '◇', roles: ['gobernador','contador'] },
                { id: 'inversiones_socios', label: 'Adelantos socios', icon: '◇', roles: ['socio','contador','gobernador'] },
                { id: 'cambio_divisas', label: 'Cambio de divisas', icon: '↔', roles: ['gobernador','administrador','cajero'] }
              ].filter(item => !item.roles || item.roles.includes(String(rol || '').trim().toLowerCase()))
                .map(item => {
                  const seleccionado = adminSection === item.id ||
                    (item.id === 'caja' && ['caja_nuevo','caja_editar'].includes(adminSection)) ||
                    (item.id === 'egresos' && ['egresos_caja','egresos_bancos','egresos_banca','egresos_nuevo','egresos_editar'].includes(adminSection)) ||
                    (item.id === 'nomina' && ['aprobaciones_nomina','historial_nomina'].includes(adminSection));
                  return (
                    <a key={item.id} href={adminHref(item.id)}
                      title={item.label}
                      aria-current={seleccionado ? 'page' : undefined}
                      className={seleccionado ? 'active' : ''}
                      onClick={e=>linkClick(e,()=>onAdminSectionChange(item.id))}>
                      <span className="bb-admin-subnav-icon" aria-hidden="true">{item.icon}</span>
                      {item.label}
                    </a>
                  );
                })}
            </div>
          )}


          {puedeVerAnalisis && (
            <button
              type="button"
              className={`bb-nav-item ${seccionActiva === "analisis" ? "is-active" : ""}`}
              onClick={() => {
                if(compact&&window.innerWidth>1150){setCompact(false);localStorage.setItem("bb-sidebar-compact","0");setFinanceNavOpen(true);if(seccionActiva!=="analisis")onAnalisis?.();return;}
                if (seccionActiva === 'analisis') setFinanceNavOpen(v => !v);
                else { setFinanceNavOpen(true); onAnalisis?.(); }
              }}
              title="Análisis Financiero" aria-label="Análisis Financiero"
              aria-expanded={seccionActiva === 'analisis' && financeNavOpen}
              aria-controls="bb-finance-navigation-items"
            >
              <span className="bb-nav-icon"><BosseFinanceIcon name="chart" size={19}/></span>
              <span className="bb-finance-nav-label">Análisis Financiero</span>
              <span className="bb-admin-collapse-caret" aria-hidden="true">{financeNavOpen ? "▴" : "▾"}</span>
            </button>
          )}
          {puedeVerAnalisis && seccionActiva === 'analisis' && financeNavOpen && (
            <div id="bb-finance-navigation-items" className="bb-finance-subnav" aria-label="Secciones de Análisis Financiero">
              {[
                ['resumen', 'file', 'Resumen'],
                ['explorar', 'search', 'Explorar movimientos'],
                ['graficas', 'chart', 'Gráficas'],
                ['borderbro', 'sparkles', 'BorderBro']
              ].map(([id, icon, name]) => (
                <a key={id} href={financeHref(id)}
                  title={name} className={financeSection === id ? 'active' : ''}
                  aria-current={financeSection === id ? 'page' : undefined}
                  onClick={e=>linkClick(e,()=>onFinanceSectionChange(id))}>
                  <span aria-hidden="true"><BosseFinanceIcon name={icon} size={19}/></span>{name}
                </a>
              ))}
            </div>
          )}
        </nav>

        <BorderQuickNavigation rol={rol} adminHref={adminHref} financeHref={financeHref} onNavigate={onNavigate}/>
        <div className="bb-sidebar-spacer" />

        <button type="button" className="bb-all-businesses" title="Mis negocios" aria-label="Mis negocios" onClick={onMisNegocios}>
          <span><BosseFinanceIcon name="home" size={18}/></span>
          <span>Mis negocios</span>
        </button>

        <div className="bb-user-card">
          <div className="bb-user-avatar">{inicial}</div>
          <div className="bb-user-copy">
            <strong>{usuarioActivo || "Usuario"}</strong>
            <span>{rol || "Sin rol"}</span>
          </div>
          <button type="button" onClick={onLogout} className="bb-logout-button" title="Cerrar sesión" aria-label="Cerrar sesión">
            <BosseFinanceIcon name="logout" size={17}/>
          </button>
        </div>
      </aside>

      <div className="bb-platform-mobilebar">
        <button type="button" onClick={onMisNegocios} className="bb-mobile-business">
          <span className="bb-mobile-mark">B</span>
          <span>{negocioNombre}</span>
          <span>⌄</span>
        </button>

        <div className="bb-mobile-nav">
          <button
            type="button"
            className={seccionActiva === "administracion" ? "is-active" : ""}
            onClick={onAdministracion}
          >
            Administración
          </button>
          {puedeVerAnalisis && (
            <button
              type="button"
              className={seccionActiva === "analisis" ? "is-active" : ""}
              onClick={onAnalisis}
            >
              Análisis
            </button>
          )}
        </div>
      </div>

      <div className="bb-platform-content">
        <nav className="bb-route-crumb" aria-label="Ruta actual">
          <a href="/negocios" onClick={e=>linkClick(e,onMisNegocios)}>Mis negocios</a><span>›</span>
          <a href={adminHref('inicio')} onClick={e=>linkClick(e,onAdministracion)}>{negocioNombre}</a><span>›</span>
          {seccionActiva==='analisis'?<a href={financeHref('resumen')} onClick={e=>linkClick(e,()=>onFinanceSectionChange('resumen'))}>Análisis financiero</a>:<a href={adminHref('inicio')} onClick={e=>linkClick(e,onAdministracion)}>Administración</a>}
          {parentSection&&<><span>›</span><a href={adminHref(parentSection)} onClick={e=>linkClick(e,()=>onAdminSectionChange(parentSection))}>{parentLabel}</a></>}
          {routeLabel&&routeLabel!=='Administración'&&<><span>›</span><span aria-current="page">{routeLabel}</span></>}
        </nav>{children}</div>
      <nav className="bb-bosse-mobile-dock" aria-label="Navegación móvil">
        <button type="button" className={seccionActiva==='administracion'?'active':''} onClick={onAdministracion}><span aria-hidden="true">▦</span>Administración</button>
        {puedeVerAnalisis && <button type="button" className={seccionActiva==='analisis'?'active':''} onClick={onAnalisis}><span aria-hidden="true">⌁</span>Análisis</button>}
        <button type="button" onClick={onMisNegocios}><span aria-hidden="true">▣</span>Negocios</button>
        <button type="button" onClick={onLogout}><span aria-hidden="true">◎</span>Salir</button>
      </nav>
    </div>
  );
}

export default BorderBrosShell;
