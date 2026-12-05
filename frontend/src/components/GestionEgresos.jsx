import {notify,useListMemory,useListScroll,orderRows} from '../utils/borderUX';
import {QueryState,ListOrder} from './BorderUX';
import { apiFetch } from '../config/api';
import React, { useEffect, useRef, useState } from "react";
import API_BASE_URL from "../config/api";
import FiltrosEgresos from "./egresos/FiltrosEgresos";
import TablaEgresos from "./egresos/TablaEgresos";
import {
  obtenerEgresos,
  editarEgreso,
  cancelarEgreso,
  reactivarEgreso,
} from "../services/egresosService.js";
import ModalDetalleEgreso from "./egresos/ModalDetalleEgreso";
import ModalEditarEgreso from "./egresos/ModalEditarEgreso";
import { exportarExcelEgresos } from "../utils/exportExcel";

const filtrosIniciales = {
  fecha_inicio: "",
  fecha_fin: "",
  tipo_egreso: "",
  categoria_id: "",
  proveedor_id: "",
  concepto: "",
  referencia: "",
  estatus: "",

  monto_min: "",
  monto_max: "",
  divisa: "",
  usuario_nombre: "",
};

function GestionEgresos({
  usuarioActivo,
  usuarioId,
  rol,
  negocioId,
  onSeleccionarTipo,
  onVolver,
}) {

    console.log("DATOS GESTION EGRESOS:", {
  negocioId,
  usuarioId,
  usuarioActivo,
  rol,
});

  const [egresos, setEgresos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const usuariosUnicos = Array.from(
  new Map(
    usuarios
      .filter((usuario) => usuario.nombre)
      .map((usuario) => [usuario.nombre.trim(), usuario])
  ).values()
);
  const memory=useListMemory(`${usuarioId}:${negocioId}:${rol}:egresos`,filtrosIniciales);
const {draft:filtros,setDraft:setFiltros,applied:filtrosAplicados,setApplied:setFiltrosAplicados,sort,setSort}=memory;
const [consultado,setConsultado]=useState(false);
const requestSequence=useRef(0);
useEffect(()=>()=>{requestSequence.current++;},[]);
const ordenados=orderRows(egresos,sort,'monto_mxn');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [detalleAbierto, setDetalleAbierto] = useState(false);
const [egresoSeleccionado, setEgresoSeleccionado] = useState(null);
const [edicionAbierta, setEdicionAbierta] = useState(false);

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

  const cargarCatalogos = async () => {
  if (!negocioId) return;

  // Cargar categorías
  try {
    const respuestaCategorias = await apiFetch(
      `${API_BASE_URL}/api/categorias?negocio_id=${negocioId}&incluir_historicas=true`
    );

    if (!respuestaCategorias.ok) {
      throw new Error(
        `Error ${respuestaCategorias.status} cargando categorías`
      );
    }

    const resultadoCategorias =
      await respuestaCategorias.json();

    if (resultadoCategorias.success) {
      setCategorias(resultadoCategorias.categorias || []);
    } else {
      setCategorias([]);
    }
  } catch (errorCategorias) {
    console.error(
      "Error cargando categorías:",
      errorCategorias
    );
    setCategorias([]);
  }

  // Cargar proveedores
  try {
    const respuestaProveedores = await apiFetch(
      `${API_BASE_URL}/api/proveedores?negocio_id=${negocioId}`
    );

    if (!respuestaProveedores.ok) {
      throw new Error(
        `Error ${respuestaProveedores.status} cargando proveedores`
      );
    }

    const resultadoProveedores =
      await respuestaProveedores.json();

    if (resultadoProveedores.success) {
      setProveedores(resultadoProveedores.proveedores || []);
    } else {
      setProveedores([]);
    }
  } catch (errorProveedores) {
    console.error(
      "Error cargando proveedores:",
      errorProveedores
    );
    setProveedores([]);
  }

    // Cargar usuarios
  try {
    const respuestaUsuarios = await apiFetch(
      `${API_BASE_URL}/api/usuarios?negocio_id=${negocioId}`
    );

    if (!respuestaUsuarios.ok) {
      throw new Error(
        `Error ${respuestaUsuarios.status} cargando usuarios`
      );
    }

    const resultadoUsuarios = await respuestaUsuarios.json();

    if (resultadoUsuarios.success) {
      setUsuarios(resultadoUsuarios.usuarios || []);
    } else {
      setUsuarios([]);
    }
  } catch (error) {
    console.error("Error cargando usuarios:", error);
    setUsuarios([]);
  }
};

  const cargarEgresos = async (filtrosConsulta = filtrosAplicados) => {
    const request=++requestSequence.current;
    if (!negocioId) {
      setError("No se encontró el negocio activo.");
      return;
    }

    setCargando(true);
    setError("");

    try {
      const movimientos = await obtenerEgresos(
        negocioId,
        filtrosConsulta
      );

      if(request!==requestSequence.current)return;
      setEgresos(movimientos);
      setConsultado(true);
    } catch (errorCarga) {
      if(request!==requestSequence.current)return;
      console.error("Error cargando egresos:", errorCarga);
      setError(errorCarga.message);
      setEgresos([]);
    } finally {
      if(request===requestSequence.current)setCargando(false);
    }
  };

  useEffect(() => {
    if (!negocioId) return;

    cargarCatalogos();
    cargarEgresos(filtrosAplicados);

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [negocioId]);

  useEffect(() => {
  const actualizarTabla = () => {
    cargarEgresos();
  };

  window.addEventListener("egresoActualizado", actualizarTabla);

  return () => {
    window.removeEventListener(
      "egresoActualizado",
      actualizarTabla
    );
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [negocioId, filtrosAplicados]);

  const cambiarFiltro = (evento) => {
    const { name, value } = evento.target;

    setFiltros((anteriores) => ({
      ...anteriores,
      [name]: value,
    }));
  };

  const buscar = () => {
    setFiltrosAplicados({...filtros});
    cargarEgresos(filtros);
  };

  const limpiarFiltros = () => {
    setFiltros(filtrosIniciales);
    setFiltrosAplicados({...filtrosIniciales});
    cargarEgresos(filtrosIniciales);
  };

  useListScroll(memory,consultado && !cargando && !error);
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f7f7f5",
        fontFamily:
          '"Helvetica Neue", Helvetica, Arial, sans-serif',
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
              Gestión de egresos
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
          <div style={{ marginBottom: "20px" }}>
            <h2
              style={{
                margin: 0,
                fontSize: "20px",
                color: "#111",
              }}
            >
              Registrar nuevo egreso
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#777",
                fontSize: "14px",
              }}
            >
              Selecciona el medio de pago dentro del formulario de captura.
            </p>
          </div>

          <button type="button" onClick={() => onSeleccionarTipo("egresos_nuevo")} style={estiloBotonTipo}>
            Registrar egreso →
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
              alignItems: "flex-start",
              gap: "12px",
              marginBottom: "18px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2
                style={{
                  margin: "0 0 8px",
                  fontSize: "20px",
                  color: "#111",
                }}
              >
                Movimientos registrados
              </h2>

              <p
                style={{
                  margin: 0,
                  color: "#777",
                  fontSize: "14px",
                }}
              >
                Consulta los egresos registrados para el negocio
                activo.
              </p>
            </div>

            <div
  style={{
    display: "flex",
    alignItems: "center",
    gap: "10px",
    flexWrap: "wrap",
  }}
>
  <div
    style={{
      padding: "7px 11px",
      background: "#f3f3f1",
      borderRadius: "999px",
      fontSize: "13px",
      fontWeight: "600",
      color: "#444",
    }}
  >
    {cargando ? "Consultando…" : error ? "Sin datos disponibles" : `${egresos.length} movimiento${egresos.length===1?"":"s"}`}
  </div>

  <button
    type="button"
    onClick={() =>
      exportarExcelEgresos({
        egresos:ordenados,
        filtros:filtrosAplicados,
        usuarioActivo,
      })
    }
    disabled={cargando || !!error || egresos.length === 0}
    style={{
      padding: "9px 14px",
      background:
        cargando || !!error || egresos.length === 0
          ? "#d5d5d5"
          : "#111",
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "13px",
      fontWeight: "600",
      cursor:
        cargando || !!error || egresos.length === 0
          ? "not-allowed"
          : "pointer",
    }}
  >
    Exportar Excel
  </button>
</div>
          </div>

         <FiltrosEgresos
                filtros={filtros}
                categorias={categorias}
                proveedores={proveedores}
                usuarios={usuariosUnicos}
                cargando={cargando}
                onCambiar={cambiarFiltro}
                onBuscar={buscar}
                onLimpiar={limpiarFiltros}
                />

          <QueryState loading={cargando} error={error} empty={consultado && !egresos.length} label="egresos" onRetry={()=>cargarEgresos(filtrosAplicados)} onClear={limpiarFiltros}/>
          {!cargando && !error && egresos.length>0 && <><ListOrder value={sort} onChange={setSort}/>
         <TablaEgresos
            egresos={ordenados}
            cargando={cargando}
            onVer={(egreso) => {
                setEgresoSeleccionado(egreso);
                setDetalleAbierto(true);
            }}
            onEditar={(egreso) => {
                setEgresoSeleccionado(egreso);
                setEdicionAbierta(true);
            }}
            onCancelar={async (egreso) => {
                const confirmado = window.confirm(
                `¿Deseas cancelar el egreso #${egreso.id}?\n\n` +
                "Esta acción no eliminará el registro. " +
                "Únicamente cambiará su estatus a CANCELADO."
                );

                if (!confirmado) return;

                try {
                setCargando(true);
                setError("");

                await cancelarEgreso(
                    egreso.id,
                    usuarioId || null
                    );

                await cargarEgresos(filtrosAplicados);

                notify("El egreso fue cancelado correctamente.", 'success');
                } catch (errorCancelacion) {
                console.error(
                    "Error cancelando egreso:",
                    errorCancelacion
                );

                setError(
                    errorCancelacion.message ||
                    "No fue posible cancelar el egreso."
                );
                } finally {
                setCargando(false);
                }
            }}
                onReactivar={async (egreso) => {
                    const confirmado = window.confirm(
                        `¿Deseas reactivar el egreso #${egreso.id}?\n\n` +
                        "El registro volverá al estatus REGISTRADO y podrá editarse nuevamente."
                    );

                    if (!confirmado) return;

                    try {
                        setCargando(true);
                        setError("");

                        await reactivarEgreso(
                        egreso.id,
                        usuarioId || null
                        );

                        await cargarEgresos(filtrosAplicados);

                        notify("El egreso fue reactivado correctamente.", 'success');
                    } catch (errorReactivacion) {
                        console.error(
                        "Error reactivando egreso:",
                        errorReactivacion
                        );

                        setError(
                        errorReactivacion.message ||
                        "No fue posible reactivar el egreso."
                        );
                    } finally {
                        setCargando(false);
                    }
                    }}

            /></>}
        </div>
      </div>

      <ModalDetalleEgreso
  abierto={detalleAbierto}
  egreso={egresoSeleccionado}
  onCerrar={() => {
    setDetalleAbierto(false);
    setEgresoSeleccionado(null);
  }}
/>

<ModalEditarEgreso
  abierto={edicionAbierta}
  egreso={egresoSeleccionado}
  categorias={categorias}
  proveedores={proveedores}
  onCerrar={() => {
    setEdicionAbierta(false);
    setEgresoSeleccionado(null);
  }}
  onGuardar={async (datosActualizados) => {
    if (!egresoSeleccionado?.id) {
      throw new Error("No se encontró el egreso seleccionado.");
    }

    await editarEgreso(
      egresoSeleccionado.id,
      datosActualizados
    );
    notify("Egreso actualizado correctamente.","success");

    setEdicionAbierta(false);
    setEgresoSeleccionado(null);

    await cargarEgresos(filtrosAplicados);
  }}
/>
    </div>
  );
}

export default GestionEgresos;