import {notify,useListMemory,useListScroll,orderRows} from '../../utils/borderUX';
import {QueryState,ListOrder} from '../BorderUX';
import {financialDate} from '../../utils/financialDate';
import {financialWeek,financialMonthKey,firstThursday} from '../../utils/financialWeek';
import { apiFetch } from '../../config/api';
import React, { useCallback, useEffect, useRef, useState } from "react";
import API_BASE_URL from "../../config/api";
import TablaCortes from "./TablaCortes";
import ModalDetalleCorte from "./ModalDetalleCorte";

function GestionCortes({
  usuarioActivo,
  usuarioId,
  rol,
  negocioId,
  onSeleccionarTipo,
  onVolver,
  onEditarCorte,
}) {
  const [cortes, setCortes] = useState([]);
  const [operadores, setOperadores] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const filtrosIniciales = {
  fecha_inicio: "",
  fecha_fin: "",
  folio: "",
  operador: "",
  estatus: "",
  diferencia_min: "",
  diferencia_max: "",
  venta_min: "",
  venta_max: "",
  cuadre: "",
  metodo: "",
};

const memory=useListMemory(`${usuarioId}:${negocioId}:${rol}:cortes`,filtrosIniciales);
const {draft:filtros,setDraft:setFiltros,applied:filtrosAplicados,setApplied:setFiltrosAplicados,sort,setSort}=memory;
const [consultado,setConsultado]=useState(false);
const requestSequence=useRef(0);
useEffect(()=>()=>{requestSequence.current++;},[]);
const ordenados=orderRows(cortes,sort,'venta_ticket');

  const [detalleAbierto, setDetalleAbierto] = useState(false);
const [corteSeleccionado, setCorteSeleccionado] = useState(null);

  const estiloBotonPrincipal = {
    padding: "14px 22px",
    background: "#111",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  };

  const estiloBotonTipo = {
    width: "100%",
    padding: "18px",
    background: "#fff",
    color: "#111",
    border: "1px solid #dcdcdc",
    borderRadius: "10px",
    fontSize: "15px",
    fontWeight: "600",
    cursor: "pointer",
    textAlign: "left",
  };

  const verDetalle = (corte) => {
  setCorteSeleccionado(corte);
  setDetalleAbierto(true);
};

const cancelarCorte = async (corte) => {
  const confirmar = window.confirm(
    `¿Cancelar el corte ${corte.folio}?`
  );

  if (!confirmar) return;

  try {
    const respuesta = await apiFetch(
      `${API_BASE_URL}/api/cortes/${corte.id}/cancelar`,
      {
        method: "PUT",
      }
    );

    const resultado = await respuesta.json();

    if (!resultado.success) {
      throw new Error(resultado.error);
    }

    await cargarCortes();

    notify("✅ Corte cancelado.", 'success');
  } catch (error) {
    notify(error.message, 'error');
  }
};

const reactivarCorte = async (corte) => {
  const confirmar = window.confirm(
    `¿Reactivar el corte ${corte.folio}?`
  );

  if (!confirmar) return;

  try {
    const respuesta = await apiFetch(
      `${API_BASE_URL}/api/cortes/${corte.id}/reactivar`,
      {
        method: "PUT",
      }
    );

    const resultado = await respuesta.json();

    if (!resultado.success) {
      throw new Error(resultado.error);
    }

    await cargarCortes();

    notify("✅ Corte reactivado.", 'success');
  } catch (error) {
    notify(error.message, 'error');
  }
};

const cargarCortes = useCallback(async () => {
  const request=++requestSequence.current;
  if (!negocioId) return;

  try {
    setCargando(true);
    setError("");

    const parametros = new URLSearchParams({
      negocio_id: String(negocioId),
    });

    if (filtrosAplicados.fecha_inicio) {
      parametros.append(
        "fecha_inicio",
        filtrosAplicados.fecha_inicio
      );
    }

    if (filtrosAplicados.fecha_fin) {
      parametros.append(
        "fecha_fin",
        filtrosAplicados.fecha_fin
      );
    }

    if (filtrosAplicados.folio.trim()) {
      parametros.append(
        "folio",
        filtrosAplicados.folio.trim()
      );
    }

    const respuesta = await apiFetch(
      `${API_BASE_URL}/api/cortes?${parametros.toString()}`
    );

    const resultado = await respuesta.json();

    if (!respuesta.ok || !resultado.success) {
      throw new Error(
        resultado.error ||
          "No se pudieron cargar los cortes."
      );
    }

    if(request!==requestSequence.current)return;
    let cortesFiltrados = resultado.cortes || [];
    setOperadores(prev=>[...new Set([...prev,...cortesFiltrados.map(c=>c.usuario_nombre).filter(Boolean)])].sort());
    if(filtrosAplicados.cuadre)cortesFiltrados=cortesFiltrados.filter(c=>{
      const d=Number(c.diferencia||0);
      return filtrosAplicados.cuadre==='cuadrado'?Math.abs(d)<0.005:filtrosAplicados.cuadre==='faltante'?d>=0.005:d<=-0.005;
    });
    if(filtrosAplicados.metodo)cortesFiltrados=cortesFiltrados.filter(c=>{
      const m=filtrosAplicados.metodo;
      return m==='MXN'?Number(c.total_efectivo_mxn||0)>0:m==='USD'?Number(c.total_efectivo_usd||0)>0:Number(c.total_tarjetas||0)>0;
    });

    if (filtrosAplicados.operador.trim()) {
      const operadorBuscado =
        filtrosAplicados.operador.trim().toLowerCase();

      cortesFiltrados = cortesFiltrados.filter((corte) =>
        String(corte.usuario_nombre || "")
          .toLowerCase()
          .includes(operadorBuscado)
      );
    }

    if (filtrosAplicados.estatus) {
      cortesFiltrados = cortesFiltrados.filter(
        (corte) =>
          (corte.estatus || "REGISTRADO") ===
          filtrosAplicados.estatus
      );
    }

    if (filtrosAplicados.diferencia_min !== "") {
      cortesFiltrados = cortesFiltrados.filter(
        (corte) =>
          Number(corte.diferencia || 0) >=
          Number(filtrosAplicados.diferencia_min)
      );
    }

    if (filtrosAplicados.diferencia_max !== "") {
      cortesFiltrados = cortesFiltrados.filter(
        (corte) =>
          Number(corte.diferencia || 0) <=
          Number(filtrosAplicados.diferencia_max)
      );
    }

    if (filtrosAplicados.venta_min !== "") {
      cortesFiltrados = cortesFiltrados.filter(
        (corte) =>
          Number(corte.venta_ticket || 0) >=
          Number(filtrosAplicados.venta_min)
      );
    }

    if (filtrosAplicados.venta_max !== "") {
      cortesFiltrados = cortesFiltrados.filter(
        (corte) =>
          Number(corte.venta_ticket || 0) <=
          Number(filtrosAplicados.venta_max)
      );
    }

    setCortes(cortesFiltrados);
    setConsultado(true);
  } catch (error) {
    if(request!==requestSequence.current)return;
    console.error(error);
    setError(error.message);
    setCortes([]);
  } finally {
    if(request===requestSequence.current)setCargando(false);
  }
}, [negocioId, filtrosAplicados]);

const buscarCortes = () => {
  if(filtros.fecha_inicio&&filtros.fecha_fin&&filtros.fecha_inicio>filtros.fecha_fin){notify('La fecha inicial debe ser anterior a la final.', 'warning');return;}
  for(const [a,b] of [['diferencia_min','diferencia_max'],['venta_min','venta_max']])if(filtros[a]!==''&&filtros[b]!==''&&Number(filtros[a])>Number(filtros[b])){notify('El importe mínimo no puede superar el máximo.', 'warning');return;}
  setFiltrosAplicados({ ...filtros });
};

const limpiarFiltros = () => {
  setFiltros({ ...filtrosIniciales });
  setFiltrosAplicados({ ...filtrosIniciales });
};

useEffect(() => {
  cargarCortes();
}, [cargarCortes]);

    useListScroll(memory,consultado && !cargando && !error);
    return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f7f7f5",
        fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
        padding: "28px",
      }}
    >
      <div
        style={{
          maxWidth: "1180px",
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "16px",
            marginBottom: "24px",
            flexWrap: "wrap",
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: "30px",
                fontWeight: "600",
                color: "#111",
              }}
            >
              Gestión de cortes de caja
            </h1>

            <p
              style={{
                margin: "8px 0 0",
                color: "#666",
                fontSize: "15px",
              }}
            >
              Usuario: {usuarioActivo || "Sin usuario"} | Rol:{" "}
              {rol || "Sin rol"}
            </p>
          </div>

          <button
            type="button"
            onClick={onVolver}
            style={{
              ...estiloBotonPrincipal,
              background: "#fff",
              color: "#111",
              border: "1px solid #111",
            }}
          >
            ← Volver al menú
          </button>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #e5e5e5",
            borderRadius: "14px",
            padding: "24px",
            marginBottom: "24px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.05)",
          }}
        >
          <h2>Registrar nuevo corte</h2>

          <button
            style={estiloBotonTipo}
            onClick={() => onSeleccionarTipo("caja_nuevo")}
          >
            Nuevo corte de caja
          </button>
        </div>

        <div
          style={{
            background: "#fff",
            border: "1px solid #e5e5e5",
            borderRadius: "14px",
            padding: "24px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.05)",
          }}
        >
          <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
    marginBottom: "16px",
    flexWrap: "wrap",
  }}
>
  <div>
    <h2 style={{ margin: 0 }}>
      Historial de cortes
    </h2>

    <p
      style={{
        margin: "6px 0 0",
        color: "#666",
        fontSize: "14px",
      }}
    >
      Consulta los cortes registrados para el negocio activo.
    </p>
  </div>

  <div
    style={{
      padding: "7px 12px",
      background: "#f2f2f0",
      borderRadius: "999px",
      fontSize: "13px",
      fontWeight: "700",
      whiteSpace: "nowrap",
    }}
  >
    {cargando ? "Consultando…" : error ? "Sin datos disponibles" : `${cortes.length} ${cortes.length===1?"corte":"cortes"}`}
  </div>
</div>

          <div
  style={{
    marginBottom: "20px",
    padding: "16px",
    background: "#fafafa",
    border: "1px solid #e5e5e5",
    borderRadius: "10px",
  }}
>
  <div
    style={{
      display: "grid",
      gridTemplateColumns:
        "repeat(auto-fit, minmax(145px, 1fr))",
      gap: "12px",
    }}
  >
    <div><label style={estiloEtiquetaFiltro}>Periodo</label><select style={estiloInputFiltro} value="" onChange={e=>{
      const v=e.target.value,hoy=financialDate();let desde='',hasta='';
      if(v==='hoy')desde=hasta=hoy;
      if(v==='ayer'){const d=new Date(hoy+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);desde=hasta=d.toISOString().slice(0,10);}
      if(v==='semana'){const w=financialWeek(hoy);desde=w.inicio;hasta=w.fin;}
      if(v==='mes'){const [y,m]=financialMonthKey(hoy).split('-').map(Number);desde=firstThursday(y,m-1);const d=new Date(firstThursday(y,m)+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-1);hasta=d.toISOString().slice(0,10);}
      setFiltros(f=>({...f,fecha_inicio:desde,fecha_fin:hasta}));
    }}><option value="" disabled>Selecciona periodo</option><option value="todos">Todos</option><option value="hoy">Hoy</option><option value="ayer">Ayer</option><option value="semana">Semana financiera</option><option value="mes">Mes financiero</option></select></div>
    <div><label style={estiloEtiquetaFiltro}>Cuadre</label><select style={estiloInputFiltro} value={filtros.cuadre} onChange={e=>setFiltros({...filtros,cuadre:e.target.value})}><option value="">Todos</option><option value="cuadrado">Cuadrados</option><option value="faltante">Faltantes</option><option value="sobrante">Sobrantes</option></select></div>
    <div><label style={estiloEtiquetaFiltro}>Método de ingreso</label><select style={estiloInputFiltro} value={filtros.metodo} onChange={e=>setFiltros({...filtros,metodo:e.target.value})}><option value="">Todos</option><option value="MXN">Efectivo MXN</option><option value="USD">Efectivo USD</option><option value="tarjetas">Tarjetas (incluye plataforma)</option></select></div>
    <div>
      <label style={estiloEtiquetaFiltro}>Fecha inicial</label>
      <input
        type="date"
        value={filtros.fecha_inicio}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            fecha_inicio: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Fecha final</label>
      <input
        type="date"
        value={filtros.fecha_fin}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            fecha_fin: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Folio</label>
      <input
        type="text"
        placeholder="Buscar folio"
        value={filtros.folio}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            folio: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Operador</label>
      <input
        type="text"
        placeholder="Buscar operador" list="bosse-operadores-corte"
        value={filtros.operador}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            operador: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
      <datalist id="bosse-operadores-corte">{operadores.map(o=><option key={o} value={o}/>)}</datalist>
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Estatus</label>
      <select
        value={filtros.estatus}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            estatus: e.target.value,
          })
        }
        style={estiloInputFiltro}
      >
        <option value="">Todos</option>
        <option value="REGISTRADO">Registrado</option>
        <option value="CANCELADO">Cancelado</option>
      </select>
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Diferencia mínima</label>
      <input
        type="number"
        placeholder="0.00"
        value={filtros.diferencia_min}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            diferencia_min: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Diferencia máxima</label>
      <input
        type="number"
        placeholder="0.00"
        value={filtros.diferencia_max}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            diferencia_max: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Venta mínima</label>
      <input
        type="number"
        placeholder="0.00"
        value={filtros.venta_min}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            venta_min: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>

    <div>
      <label style={estiloEtiquetaFiltro}>Venta máxima</label>
      <input
        type="number"
        placeholder="0.00"
        value={filtros.venta_max}
        onChange={(e) =>
          setFiltros({
            ...filtros,
            venta_max: e.target.value,
          })
        }
        style={estiloInputFiltro}
      />
    </div>
  </div>

  <div
    style={{
      display: "flex",
      justifyContent: "flex-end",
      gap: "10px",
      marginTop: "14px",
    }}
  >
    <button
      type="button"
      onClick={limpiarFiltros}
      style={{
        minHeight: "42px",
        padding: "0 22px",
        background: "#fff",
        border: "1px solid #bbb",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "600",
      }}
    >
      Limpiar filtros
    </button>

    <button
      type="button"
      onClick={buscarCortes}
      style={{
        minHeight: "42px",
        padding: "0 26px",
        background: "#111",
        color: "#fff",
        border: "1px solid #111",
        borderRadius: "8px",
        cursor: "pointer",
        fontWeight: "600",
      }}
    >
      Buscar
    </button>
  </div>
</div>

          <QueryState loading={cargando} error={error} empty={consultado && !cortes.length} label="cortes" onRetry={cargarCortes} onClear={limpiarFiltros}/>
          {!cargando && !error && cortes.length>0 && <><ListOrder value={sort} onChange={setSort}/>
          <TablaCortes
  cortes={ordenados}
  cargando={cargando}
  onVer={verDetalle}
  onEditar={onEditarCorte}
  onCancelar={cancelarCorte}
  onReactivar={reactivarCorte}
/></>}
        </div>
      </div>

          <ModalDetalleCorte
    abierto={detalleAbierto}
    corte={corteSeleccionado}
    onCerrar={() => {
        setDetalleAbierto(false);
        setCorteSeleccionado(null);
    }}
/>

    </div>
  );
}

const estiloEtiquetaFiltro = {
  display: "block",
  marginBottom: "6px",
  fontSize: "12px",
  fontWeight: "700",
  textTransform: "uppercase",
  color: "#555",
};

const estiloInputFiltro = {
  width: "100%",
  boxSizing: "border-box",
  minHeight: "42px",
  padding: "10px 12px",
  border: "1px solid #d7d7d7",
  borderRadius: "8px",
  background: "#fff",
  fontSize: "14px",
};

export default GestionCortes;

