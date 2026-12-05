/** Semana operativa jueves–miércoles; el cálculo utiliza sólo fechas de calendario. */
export function financialWeek(dateString) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(dateString||'')))return null;
  const date=new Date(`${dateString}T12:00:00Z`);
  if(Number.isNaN(date.valueOf())||date.toISOString().slice(0,10)!==dateString)return null;
  date.setUTCDate(date.getUTCDate()-((date.getUTCDay()-4+7)%7));
  const inicio=date.toISOString().slice(0,10);
  date.setUTCDate(date.getUTCDate()+6);
  return {inicio,fin:date.toISOString().slice(0,10)};
}

export function firstThursday(year, monthZero) {
  const d = new Date(Date.UTC(year,monthZero,1,12));
  d.setUTCDate(d.getUTCDate() + ((4-d.getUTCDay()+7)%7));
  return d.toISOString().slice(0,10);
}
export function financialMonthKey(iso) {
  const [y,m]=String(iso).split('-').map(Number);
  const start=firstThursday(y,m-1);
  if(iso>=start)return start.slice(0,7);
  const prior=new Date(Date.UTC(y,m-2,1,12));
  return prior.toISOString().slice(0,7);
}

/** Semanas completas del mes financiero (primer jueves a primer jueves siguiente). */
export function financialMonthWeeks(key) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(key || ''))) return [];
  const [year, month] = key.split('-').map(Number);
  if (year < 1000) return [];
  const start = firstThursday(year, month - 1);
  const end = firstThursday(year, month);
  const weeks = [];
  let date = new Date(`${start}T12:00:00Z`);
  while (date.toISOString().slice(0,10) < end) {
    const week = financialWeek(date.toISOString().slice(0,10));
    weeks.push(week);
    date.setUTCDate(date.getUTCDate() + 7);
  }
  return weeks;
}
