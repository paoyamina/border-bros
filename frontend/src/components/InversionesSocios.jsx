import OperationalTable from "./OperationalTable";
import {notify,useSaveGuard,markFormSaved} from '../utils/borderUX';
import {QueryState} from './BorderUX';
import {financialDate} from '../utils/financialDate';
import { apiFetch } from '../config/api';
import React, { useEffect, useState } from "react";
import estilos from "../styles/estilos";
import API_BASE_URL from "../config/api";

function InversionesSocios({ usuarioActivo, usuarioId, rol, onVolver }) {
  const [socios, setSocios] = useState([]);
  const [inversiones, setInversiones] = useState([]);
  const {busy:guardando,begin,end}=useSaveGuard();
  const [cargando,setCargando]=useState(true);
  const [errorConsulta,setErrorConsulta]=useState("");
  const [errorSocios,setErrorSocios]=useState("");
  const [editando,setEditando]=useState(null);
  const [historial,setHistorial]=useState(null);

  const [formulario, setFormulario] = useState({
    socio_id: "",
    fecha: financialDate(),
    tipo_movimiento: "Adelanto",
    metodo_pago: "Banco",
    cuenta_origen: "",
    monto: "",
    comentario: "",
  });

  const [comprobante, setComprobante] = useState(null);

  const formatoMoneda = (valor) => {
    return Number(valor || 0).toLocaleString("es-MX", {
      style: "currency",
      currency: "MXN",
      minimumFractionDigits: 2,
    });
  };

  const cargarSocios = async () => {
    setErrorSocios("");
    try {
      const respuesta = await apiFetch(`${API_BASE_URL}/api/socios`);
      const resultado = await respuesta.json();

      if (!respuesta.ok || !resultado.success) throw new Error(resultado.error||"No se pudieron cargar los socios.");
      setSocios(resultado.socios||[]);
    } catch (error) {
      setErrorSocios(error.message);
      setSocios([]);
    }
  };

  const cargarInversiones = async () => {
    setCargando(true);setErrorConsulta("");
    try {
      const respuesta = await apiFetch(`${API_BASE_URL}/api/inversiones-socios`);
      const resultado = await respuesta.json();

      if (!respuesta.ok || !resultado.success) throw new Error(resultado.error||"No se pudo cargar el historial.");
      setInversiones(resultado.inversiones||[]);
    } catch (error) {
      setErrorConsulta(error.message);setInversiones([]);
    } finally {setCargando(false);}
  };

  useEffect(() => {
    cargarSocios();
    cargarInversiones();
  }, []);

  const cambiarMovimiento=async(inv,cancelar)=>{
    const motivo=window.prompt(cancelar?'Motivo de cancelación:':'Motivo de edición:');if(!motivo?.trim())return false;
    const r=await apiFetch(`${API_BASE_URL}/api/inversiones-socios/${inv.id}${cancelar?'/cancelar':''}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({...formulario,motivo})});
    const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error||'No se pudo modificar.');await cargarInversiones();notify(cancelar?'Movimiento cancelado correctamente.':'Movimiento actualizado correctamente.','success');return true;
  };
  const verHistorial=async(inv)=>{try{const r=await apiFetch(`${API_BASE_URL}/api/inversiones-socios/${inv.id}/historial`);const d=await r.json();if(!r.ok||!d.success)throw new Error(d.error);setHistorial({inv,eventos:d.historial||[]});}catch(e){notify(e.message,'error');}};
  const iniciarEdicion=inv=>{setEditando(inv);setFormulario({socio_id:String(inv.socio_id),fecha:String(inv.fecha).slice(0,10),tipo_movimiento:inv.tipo_movimiento,metodo_pago:inv.metodo_pago||'Banco',cuenta_origen:inv.cuenta_origen||'',monto:String(inv.monto),comentario:inv.comentario||''});setComprobante(null);window.scrollTo(0,0);};
  const guardarInversion = async () => {
    if (!formulario.socio_id) {
      notify("Selecciona un socio.","warning");
      return;
    }

    if (!formulario.fecha) {
      notify("La fecha es obligatoria.","warning");
      return;
    }

    if (!formulario.monto || Number(formulario.monto) <= 0) {
      notify("El monto debe ser mayor a cero.","warning");
      return;
    }

    const confirmar = window.confirm(
      `¿Guardar ${formulario.tipo_movimiento.toLowerCase()} por ${formatoMoneda(
        formulario.monto
      )}?`
    );

    if (!confirmar || !begin()) return;

    try {

      if(editando){if(await cambiarMovimiento(editando,false)){setEditando(null);setFormulario(f=>({...f,monto:'',comentario:'',cuenta_origen:''}));markFormSaved();}return;}
      const formData = new FormData();

      formData.append("socio_id", formulario.socio_id);
      formData.append("fecha", formulario.fecha);
      formData.append("tipo_movimiento", formulario.tipo_movimiento);
      formData.append("metodo_pago", formulario.metodo_pago);
      formData.append("cuenta_origen", formulario.cuenta_origen);
      formData.append("monto", formulario.monto);
      formData.append("comentario", formulario.comentario);
      formData.append("usuario_crea_id", usuarioId || "");

      if (comprobante) {
        formData.append("comprobante", comprobante);
      }

      const respuesta = await apiFetch(`${API_BASE_URL}/api/inversiones-socios`, {
        method: "POST",
        body: formData,
      });

      const resultado = await respuesta.json();

      if (!resultado.success) {
        throw new Error(
          resultado.error || "Error al guardar adelanto/devolución."
        );
      }

      notify("Movimiento guardado correctamente.","success");markFormSaved();

      setFormulario({
        socio_id: "",
        fecha: financialDate(),
        tipo_movimiento: "Adelanto",
        metodo_pago: "Banco",
        cuenta_origen: "",
        monto: "",
        comentario: "",
      });

      setComprobante(null);

      const inputArchivo = document.getElementById("comprobante-inversion");
      if (inputArchivo) inputArchivo.value = "";

      cargarInversiones();
    } catch (error) {
      notify("No se pudo guardar el movimiento: " + error.message,"error");
    } finally {
      end();
    }
  };

  return (
    <div style={estilos.container}>
      <div style={{ ...estilos.card, maxWidth: "1100px", width: "95%" }}>
        <button onClick={onVolver}>← Volver</button>

        <h1>Adelantos Socios</h1>

        <p>Operador: {usuarioActivo}</p>

        {errorSocios&&<QueryState error={errorSocios} label="el catálogo de socios" onRetry={cargarSocios}/>}
        <fieldset className="bbux-fields" disabled={guardando || !!errorSocios}><div
          style={{
            border: "1px solid #ddd",
            padding: "20px",
            borderRadius: "10px",
            marginBottom: "25px",
            background: "#fafafa",
          }}
        >
          <h3>{editando?`Editar movimiento #${editando.id}`:"Nuevo movimiento"}</h3>

          <p
            style={{
              marginTop: "-5px",
              marginBottom: "18px",
              color: "#666",
              fontSize: "14px",
            }}
          >
            Registra adelantos entregados a socios o devoluciones realizadas por
            ellos.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "12px",
            }}
          >
            <select
              value={formulario.socio_id}
              disabled={Boolean(editando)}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  socio_id: e.target.value,
                })
              }
              style={estilos.input}
            >
              <option value="">Seleccionar socio</option>

              {socios.map((socio) => (
                <option key={socio.id} value={socio.id}>
                  {socio.nombre}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={formulario.fecha}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  fecha: e.target.value,
                })
              }
              style={estilos.input}
            />

            <select
              value={formulario.tipo_movimiento}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  tipo_movimiento: e.target.value,
                })
              }
              style={estilos.input}
            >
              <option value="Adelanto">Adelanto</option>
              <option value="Devolución">Devolución</option>
            </select>

            <select
              value={formulario.metodo_pago}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  metodo_pago: e.target.value,
                })
              }
              style={estilos.input}
            >
              <option value="Banco">Banco</option>
              <option value="Efectivo">Efectivo</option>
            </select>

            <input
              placeholder="Cuenta origen / referencia"
              value={formulario.cuenta_origen}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  cuenta_origen: e.target.value,
                })
              }
              style={estilos.input}
            />

            <input
              type="number"
              placeholder="Monto"
              value={formulario.monto}
              onChange={(e) =>
                setFormulario({
                  ...formulario,
                  monto: e.target.value,
                })
              }
              style={estilos.input}
            />

            <input
              id="comprobante-inversion" disabled={Boolean(editando)}
              type="file"
              accept="image/*,.pdf,.xlsx,.xls"
              onChange={(e) => setComprobante(e.target.files[0])}
              style={estilos.input}
            />
          </div>

          <textarea
            placeholder="Comentario"
            value={formulario.comentario}
            onChange={(e) =>
              setFormulario({
                ...formulario,
                comentario: e.target.value,
              })
            }
            style={{
              ...estilos.input,
              width: "100%",
              minHeight: "80px",
              marginTop: "12px",
              resize: "vertical",
            }}
          />

          <button
            onClick={guardarInversion}
            disabled={guardando}
            style={{
              marginTop: "15px",
              padding: "12px 25px",
              background: guardando ? "#999" : "#000",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              cursor: guardando ? "not-allowed" : "pointer",
            }}
          >
            {guardando ? "Guardando..." : editando ? "Guardar cambios" : "Guardar movimiento"}
          </button>
        </div>

        </fieldset>{editando&&<button disabled={guardando} type="button" onClick={()=>{setEditando(null);setFormulario(f=>({...f,monto:'',comentario:'',cuenta_origen:''}));}}>Cancelar edición</button>}
        <h3>Historial de adelantos y devoluciones</h3>
        {historial&&<div style={{padding:12,border:'1px solid #ddd'}}><button type="button" onClick={()=>setHistorial(null)}>Cerrar historial</button><h4>Movimiento #{historial.inv.id}</h4>{historial.eventos.length?historial.eventos.map(ev=><details key={ev.id}><summary>{ev.accion} · {ev.usuario} · {new Date(ev.fecha).toLocaleString('es-MX')} · {ev.motivo}</summary><pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify({antes:ev.antes,despues:ev.despues},null,2)}</pre></details>):<p>No hay ediciones o cancelaciones registradas.</p>}</div>}

        <QueryState loading={cargando} error={errorConsulta} empty={!inversiones.length} label="adelantos y devoluciones" onRetry={cargarInversiones}/>
        {!cargando&&!errorConsulta&&inversiones.length>0&&<OperationalTable label="adelantos de socios">
          <table
            border="1"
            cellPadding="8"
            style={{
              width: "100%",
              borderCollapse: "collapse",
              minWidth: "1000px",
            }}
          >
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>
                <th>Socio</th>
                <th>Tipo</th>
                <th>Método</th>
                <th>Cuenta / Ref.</th>
                <th>Monto</th>
                <th>Comentario</th>
                <th>Comprobante</th>
                <th>Capturó</th><th>Estado</th><th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {inversiones.length === 0 ? (
                <tr>
                  <td colSpan="12" style={{ textAlign: "center" }}>
                    No hay adelantos ni devoluciones registradas.
                  </td>
                </tr>
              ) : (
                inversiones.map((inv) => (
                  <tr key={inv.id}>
                    <td>{inv.id}</td>
                    <td>{inv.fecha?.split("T")[0]}</td>
                    <td>{inv.socio}</td>
                    <td>
                      <span
                        style={{
                          padding: "4px 9px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: "600",
                          background:
                            inv.tipo_movimiento === "Devolución"
                              ? "#f2fff4"
                              : "#fff7ed",
                          color:
                            inv.tipo_movimiento === "Devolución"
                              ? "#166534"
                              : "#9a3412",
                          border:
                            inv.tipo_movimiento === "Devolución"
                              ? "1px solid #bbf7d0"
                              : "1px solid #fed7aa",
                        }}
                      >
                        {inv.tipo_movimiento || "Adelanto"}
                      </span>
                    </td>
                    <td>{inv.metodo_pago}</td>
                    <td>{inv.cuenta_origen || "-"}</td>
                    <td>{formatoMoneda(inv.monto)}</td>
                    <td>{inv.comentario || "-"}</td>
                    <td>
                      {inv.comprobante_url ? (
                        <a
                          href={inv.comprobante_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Ver archivo
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td>{inv.usuario_crea || "-"}</td><td>{inv.bosse_cancelado?'Cancelado':'Vigente'}</td><td><button type="button" onClick={()=>verHistorial(inv)}>Historial</button>{!inv.bosse_cancelado&&['gobernador','contador'].includes(String(rol||'').toLowerCase())&&<><button type="button" disabled={guardando} onClick={()=>iniciarEdicion(inv)}>Editar</button><button type="button" disabled={guardando} onClick={async()=>{if(!begin())return;try{await cambiarMovimiento(inv,true);}catch(e){notify(e.message,'error');}finally{end();}}}>Cancelar</button></>}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </OperationalTable>}
      </div>
    </div>
  );
}

export default InversionesSocios;