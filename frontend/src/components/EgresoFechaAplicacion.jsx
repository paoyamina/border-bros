import React, { useState } from 'react';
import { financialDate } from '../utils/financialDate';
import { financialMonthKey, financialMonthWeeks } from '../utils/financialWeek';

const displayDate = date => date.split('-').reverse().join('/');

export default function EgresoFechaAplicacion({ value, onChange, disabled = false }) {
  const [modo, setModo] = useState('fecha');
  const [mes, setMes] = useState(() => financialMonthKey(value || financialDate()));
  const weeks = financialMonthWeeks(mes);
  const semana = weeks.find(w => w.fin === value);
  return <div className="eg2-campo eg2-periodo">
    <label htmlFor="eg2-modo-fecha">PERIODO DE APLICACIÓN *</label>
    <select id="eg2-modo-fecha" value={modo} disabled={disabled} onChange={e => {
      if (e.target.value === 'semana') {
        setMes(financialMonthKey(value || financialDate()));
        onChange('');
      }
      setModo(e.target.value);
    }}>
      <option value="fecha">Por fecha</option>
      <option value="semana">Por semana</option>
    </select>
    {modo === 'fecha' ? <>
      <label htmlFor="eg2-fecha">FECHA DEL GASTO *</label>
      <input id="eg2-fecha" type="date" value={value} disabled={disabled} onChange={e=>onChange(e.target.value)}/>
    </> : <>
      <label htmlFor="eg2-mes">MES FINANCIERO</label>
      <input id="eg2-mes" type="month" value={mes} disabled={disabled} onChange={e=>{setMes(e.target.value);onChange('');}}/>
      <label htmlFor="eg2-semana">SEMANA DEL MES *</label>
      <select id="eg2-semana" value={semana?.fin || ''} disabled={disabled} onChange={e=>onChange(e.target.value)}>
        <option value="">Selecciona semana</option>
        {weeks.map((w,i)=><option key={w.fin} value={w.fin}>Semana {i+1} · {displayDate(w.inicio)} — {displayDate(w.fin)}</option>)}
      </select>
      {semana && <small>Fecha de aplicación: {displayDate(semana.fin)} (cierre semanal)</small>}
    </>}
  </div>;
}
