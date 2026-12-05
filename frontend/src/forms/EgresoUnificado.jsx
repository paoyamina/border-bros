import React, { useState } from 'react';
import EgresosEfectivo from './EgresosEfectivo';
import EgresosBancos from './EgresosBancos';
import EgresosBanca from './EgresosBanca';
import '../components/EgresoCapturaUnificada.css';

const forms = { efectivo: EgresosEfectivo, banco: EgresosBancos, banca: EgresosBanca };
export default function EgresoUnificado({ onVolver, ...props }) {
  const [medio, setMedio] = useState('');
  const Form = forms[medio];
  const control = <div className="eg2-campo" style={{ marginBottom: 12 }}>
    <label htmlFor="eg2-medio">MEDIO DE PAGO *</label>
    <select id="eg2-medio" value={medio} onChange={e=>{
      if (medio && !window.confirm('¿Cambiar medio de pago? Se limpiará la captura que aún no has guardado.')) return;
      setMedio(e.target.value);
    }}>
      <option value="" disabled>Selecciona medio de pago</option>
      <option value="efectivo">Efectivo</option>
      <option value="banco">Banco</option>
      <option value="banca">Banca (Plataforma)</option>
    </select>
  </div>;
  if (Form) return <Form key={medio} {...props} onVolver={onVolver} medioPagoControl={control}/>;
  return <div className="eg2-pagina"><div className="eg2-tarjeta">
    <header className="eg2-encabezado">
      <button type="button" className="eg2-volver" onClick={onVolver}>← Volver a Gestión de egresos</button>
      <img src="/Logo_BOSSE.png" alt="BOSSE" className="eg2-logo"/>
      <h1>REGISTRAR EGRESO</h1><p>OPERADOR: {props.usuarioActivo}</p>
    </header>
    <section className="eg2-seccion"><div className="eg2-seccion-cuerpo">{control}</div></section>
  </div></div>;
}
