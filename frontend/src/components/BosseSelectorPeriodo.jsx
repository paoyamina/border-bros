import React, { useState, useEffect } from 'react';
import { financialMonthKey, financialMonthWeeks } from '../utils/financialWeek';
import { financialDate } from '../utils/financialDate';

const label = d => d ? d.split('-').reverse().join('/') : '';
const controlStyle = { width:'100%', minWidth:0, height:37, border:'1px solid var(--be-border)', background:'var(--be-card)', color:'var(--be-ink)', borderRadius:7, fontSize:12, padding:5 };
function selectionFor(inicio, fin) {
  const mes = financialMonthKey(inicio || financialDate());
  const weeks = financialMonthWeeks(mes);
  const week = weeks.find(w => w.inicio === inicio && w.fin === fin);
  const full = weeks[0]?.inicio === inicio && weeks[weeks.length - 1]?.fin === fin;
  return { mes, semana: week?.fin || 'todas', modo: full || week ? 'financiero' : 'personalizado' };
}
export default function BosseSelectorPeriodo({ fechaInicio, fechaFin, setFechaInicio, setFechaFin, onActualizar, cargando, onClearSelection, grouping = "semana", onApplyPeriod, onGroupingChange }) {
  const [draftGrouping, setDraftGrouping] = useState(grouping);
  const [modo, setModo] = useState(()=>selectionFor(fechaInicio,fechaFin).modo);
  const [mes, setMes] = useState(()=>selectionFor(fechaInicio,fechaFin).mes);
  const [semana, setSemana] = useState(()=>selectionFor(fechaInicio,fechaFin).semana);
  const [desde, setDesde] = useState(fechaInicio);
  const [hasta, setHasta] = useState(fechaFin);
  useEffect(()=>{
    setDesde(fechaInicio); setHasta(fechaFin);
    const next=selectionFor(fechaInicio,fechaFin);
    setMes(next.mes); setSemana(next.semana); setModo(next.modo);
  },[fechaInicio,fechaFin]);
  useEffect(()=>setDraftGrouping(grouping),[grouping]);
  const weeks=financialMonthWeeks(mes);
  const selected=weeks.find(w=>w.fin===semana);
  const range=modo==='personalizado' ? [desde,hasta] : semana==='todas' ? [weeks[0]?.inicio,weeks[weeks.length-1]?.fin] : [selected?.inicio,selected?.fin];
  const valid=Boolean(range[0] && range[1] && range[0]<=range[1]);
  const apply=e=>{
    if(!valid)return;
    onClearSelection();
    const popup=e.currentTarget.closest('details');
    if(popup)popup.open=false;
    if (onApplyPeriod) { onApplyPeriod(range[0], range[1], draftGrouping); return; }
    onGroupingChange?.(draftGrouping);
    if (range[0]===fechaInicio && range[1]===fechaFin) onActualizar();
    else { setFechaInicio(range[0]); setFechaFin(range[1]); }
  };
  return <div className="be-period-popup" aria-label="Cambiar periodo analizado">
    <label style={{gridColumn:'1/-1'}}>Consultar por
      <select style={controlStyle} value={modo} onChange={e=>setModo(e.target.value)}>
        <option value="financiero">Mes o semana financiera</option><option value="personalizado">Rango de fechas</option>
      </select>
    </label>
    {modo==='personalizado' ? <>
      <label>Desde <input aria-label="Desde" type="date" value={desde} onChange={e=>setDesde(e.target.value)}/></label>
      <label>Hasta <input aria-label="Hasta" type="date" value={hasta} onChange={e=>setHasta(e.target.value)}/></label>
    </> : <>
      <label style={{gridColumn:'1/-1'}}>Mes financiero<input type="month" value={mes} onChange={e=>{setMes(e.target.value);setSemana('todas');}}/></label>
      <label style={{gridColumn:'1/-1'}}>Periodo del mes
        <select value={semana} style={controlStyle} onChange={e=>setSemana(e.target.value)}>
          <option value="todas">Mes completo · Todas las semanas</option>
          {weeks.map((w,i)=><option key={w.fin} value={w.fin}>Semana {i+1} · {label(w.inicio)} — {label(w.fin)}</option>)}
        </select>
      </label>
      {valid && <small style={{gridColumn:'1/-1'}}>Periodo: {label(range[0])} — {label(range[1])}</small>}
    </>}
    <label style={{gridColumn:"1/-1"}}>Desglosar información por
      <select style={controlStyle} value={draftGrouping} onChange={e=>setDraftGrouping(e.target.value)}>
        <option value="total">Consolidado del periodo</option><option value="semana">Semanas financieras</option><option value="dia">Días financieros</option>
      </select>
    </label>
    <button type="button" className="be-unified-update" onClick={apply} disabled={cargando||!valid}>{cargando?'Actualizando…':'Aplicar periodo'}</button>
  </div>;
}
