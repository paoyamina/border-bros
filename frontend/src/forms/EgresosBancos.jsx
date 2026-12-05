import {expenseDate,initialCatalog,editCatalogIds,amountsForEdit,saveExpenseEdit,cutReference,duplicateKeyChanged} from '../utils/expenseEdit';
import {notify,useSaveGuard,markFormSaved} from '../utils/borderUX';
import EgresoFechaAplicacion from '../components/EgresoFechaAplicacion';
import SugerenciasCapturaEgreso from '../components/SugerenciasCapturaEgreso';
import {confirmDuplicateExpense} from '../utils/duplicateExpense';
import {financialWeek} from '../utils/financialWeek';
import { apiFetch } from '../config/api';
import React, { useEffect, useState } from "react";
import estilos from "../styles/estilos";
import EgresoCapturaUnificada from "../components/EgresoCapturaUnificada";
import { validarEgreso } from "../utils/validaciones";
import ProveedorSelector from "../components/ProveedorAutocompleteEfectivo";
import ConceptoSelector from "../components/ConceptoSugerenciasEfectivo";
import API_BASE_URL, { API_ENDPOINTS } from "../config/api";

function EgresosBancos({
  usuarioActivo,
  usuarioId,
  negocioId,
  rol,
  onVolver, medioPagoControl, egresoEditando=null, onGuardado
}) {

  const [fechaEgreso, setFechaEgreso] = useState(expenseDate(egresoEditando?.fecha));
  const {busy:guardando,begin,end}=useSaveGuard();

  const [montoEgreso, setMontoEgreso] = useState(String(egresoEditando?.monto_original ?? egresoEditando?.monto_mxn ?? ""));
  const [categoriaEgreso, setCategoriaEgreso] = useState(egresoEditando?.categoria || "");
  const [conceptoEgreso, setConceptoEgreso] = useState(egresoEditando?.concepto || "");
  const [beneficiarioEgreso, setBeneficiarioEgreso] = useState(egresoEditando?.proveedor || "");
  const [solicitudProveedorId,setSolicitudProveedorId] = useState(egresoEditando?.solicitud_proveedor_id || null);
  const [conceptosAprobados, setConceptosAprobados] = useState([]);
  const [selectorVersion, setSelectorVersion] = useState(0);
  const semanaAplicacion=financialWeek(fechaEgreso);
  const [bancoOrigen, setBancoOrigen] = useState("BBVA");
  const [referencia, setReferencia] = useState(egresoEditando?.referencia || "");
  const [divisaEgreso,setDivisaEgreso]=useState(String(egresoEditando?.divisa || "MXN").toUpperCase());
  const [tcEgreso,setTcEgreso]=useState(Number(egresoEditando?.tipo_cambio || 1));
  const [fotosEgreso, setFotosEgreso] = useState([]);

const [proveedoresExistentes, setProveedoresExistentes] = useState([]);
const [categoriasExistentes, setCategoriasExistentes] = useState([]);
const puedeAgregarCategoria = ["contador", "gobernador"].includes(
  String(rol || "").trim().toLowerCase()
);


useEffect(() => {

  const cargarProveedores = async () => {

    try {

      const respuesta = await apiFetch(
        `${API_BASE_URL}/api/proveedores?negocio_id=${negocioId}`
      );

      const resultado = await respuesta.json();

      if (resultado.success) {
        setProveedoresExistentes(initialCatalog(resultado.proveedores||[],egresoEditando,"proveedor_id","proveedor"));
      }

    } catch (error) {
      console.error("Error cargando proveedores:", error);
    }
  };

  const cargarCategorias = async () => {

    try {

      const respuesta = await apiFetch(
        `${API_BASE_URL}/api/categorias?negocio_id=${negocioId}`
      );

      const resultado = await respuesta.json();

      if (resultado.success) {
        setCategoriasExistentes(initialCatalog(resultado.categorias||[],egresoEditando,"categoria_id","categoria"));
      }

    } catch (error) {
      console.error("Error cargando categorías:", error);
    }
  };

  cargarProveedores();
  cargarCategorias();


}, [negocioId,egresoEditando]);

const agregarCategoria = async () => {
  const nueva = prompt("Nombre de la nueva categoría:");

  if (!nueva?.trim()) return;

  try {
    const respuesta = await apiFetch(
      `${API_BASE_URL}/api/categorias/catalogo`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json", Authorization: `Bearer ${sessionStorage.getItem('bosse_catalog_token')||''}`,
        },
        body: JSON.stringify({
  nombre: nueva.trim(),
  negocio_id: negocioId,
}),
      }
    );

    const resultado = await respuesta.json();

    if (!resultado.success) {
      throw new Error(
        resultado.error || "No se pudo guardar la categoría."
      );
    }

    const categoriaGuardada = resultado.categoria;

    setCategoriasExistentes((prev) => {
      const yaExiste = prev.some(
        (categoria) => categoria.id === categoriaGuardada.id
      );

      if (yaExiste) return prev;

      return [...prev, categoriaGuardada].sort((a, b) =>
        a.nombre.localeCompare(b.nombre, "es")
      );
    });

    setCategoriaEgreso(categoriaGuardada.nombre);

    notify("✅ Categoría agregada correctamente.", 'success');
  } catch (error) {
    notify("🚨 Error al agregar categoría: " + error.message, 'error');
  }
};

const limpiarFormulario = () => {
  setFechaEgreso("");
  setMontoEgreso("");
  setCategoriaEgreso("");
  setConceptoEgreso("");
  setBeneficiarioEgreso("");
  setSolicitudProveedorId(null);
  setConceptosAprobados([]);
  setSelectorVersion(v => v + 1);
  setBancoOrigen("BBVA");
  setReferencia("");
  setFotosEgreso([]);
};
  const registrarEgreso = async () => {
  if (guardando) return;

  if (!semanaAplicacion) {
    notify('Selecciona la fecha a la que corresponde el gasto antes de guardar.', 'warning');
    return;
  }
  if (!solicitudProveedorId && !proveedoresExistentes.some(p => String(p.nombre).trim().toLowerCase() === beneficiarioEgreso.trim().toLowerCase())) {
    notify('Selecciona un proveedor del catálogo o registra primero su solicitud.', 'warning');
    return;
  }
  const errorValidacion = validarEgreso({
    categoria: categoriaEgreso,
    concepto: conceptoEgreso,
    proveedor: beneficiarioEgreso,
    monto: montoEgreso,
  });

  if (errorValidacion) {
    notify(`⚠️ ${errorValidacion}`, 'warning');
    return;
  }

  

  if (egresoEditando) {
    if (!window.confirm(`¿Guardar los cambios del egreso #${egresoEditando.id}?`)) return;
    if (!begin()) return;
    try {
      const ids=editCatalogIds(egresoEditando,categoriasExistentes,proveedoresExistentes,categoriaEgreso,beneficiarioEgreso,solicitudProveedorId);
      const amounts=amountsForEdit(egresoEditando,divisaEgreso,tcEgreso,montoEgreso);
      const duplicados_confirmados=duplicateKeyChanged(egresoEditando,fechaEgreso,ids,amounts.monto_mxn)?await confirmDuplicateExpense({negocio_id:negocioId,fecha:fechaEgreso,...ids,monto_mxn:amounts.monto_mxn,excluir_id:egresoEditando.id}):[];
      if(duplicados_confirmados===null)return;
      await saveExpenseEdit(egresoEditando,{...ids,...amounts,fecha:fechaEgreso,concepto:conceptoEgreso,referencia:cutReference(egresoEditando.referencia)?egresoEditando.referencia:referencia.trim()||null,duplicados_confirmados},fotosEgreso);
      markFormSaved();
      notify('Egreso actualizado correctamente.','success');
      onGuardado?.();
    }catch(error){notify('No se pudo actualizar: '+error.message,'error');}finally{end();}
    return;
  }

    const confirmar = window.confirm(`
¿REGISTRAR ESTE EGRESO BANCARIO?

Banco: ${bancoOrigen}
Fecha de aplicación: ${fechaEgreso} · Semana ${semanaAplicacion.inicio} al ${semanaAplicacion.fin}\nProveedor: ${beneficiarioEgreso}
Monto: $${parseFloat(montoEgreso).toLocaleString()}
`);

    if (!confirmar || !begin()) return;
    try {

  let proveedorId=null;
  if (!solicitudProveedorId) {
  const respuestaProveedor = await apiFetch(`${API_BASE_URL}/api/proveedores/buscar-o-crear`, {
  method: "POST",
  headers: {
          Authorization: `Bearer ${sessionStorage.getItem("bosse_catalog_token") || ""}`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
  nombre: beneficiarioEgreso,
  usuario_id: usuarioId,
  negocio_id: negocioId,
}),
});

const resultadoProveedor = await respuestaProveedor.json();

if (!resultadoProveedor.success) {
  throw new Error(resultadoProveedor.error || "Error al guardar proveedor.");
}

proveedorId = resultadoProveedor.proveedor.id;
  }


const respuestaCategoria = await apiFetch(`${API_BASE_URL}/api/categorias/buscar-o-crear`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
  nombre: categoriaEgreso,
  negocio_id: negocioId,
}),
});

const resultadoCategoria = await respuestaCategoria.json();

if (!resultadoCategoria.success) {
  throw new Error(resultadoCategoria.error || "Error al guardar categoría.");
}

const categoriaId = resultadoCategoria.categoria.id;
  const duplicadosConfirmados=await confirmDuplicateExpense({negocio_id:negocioId,fecha:fechaEgreso,categoria_id:categoriaId,proveedor_id:proveedorId,solicitud_proveedor_id:solicitudProveedorId,monto_mxn:parseFloat(montoEgreso)||0});
  if(duplicadosConfirmados===null)return;

  const formData = new FormData();

  formData.append(
    "nombreCarpeta",
    `EGRESO_BANCOS_${fechaEgreso}_${beneficiarioEgreso}`
  );

  formData.append("usuario", usuarioActivo);

  formData.append(
    "detalles",
    JSON.stringify({
      negocio_id: negocioId,
      tipo: "EGRESO_BANCOS",
      fecha: fechaEgreso,
      banco: bancoOrigen,
      referencia,
      categoria: categoriaEgreso,
      concepto: conceptoEgreso,
      proveedor: beneficiarioEgreso,
      solicitud_proveedor_id: solicitudProveedorId,
      monto: parseFloat(montoEgreso) || 0,
    })
  );

  fotosEgreso.forEach((file) => {
    formData.append("fotos", file);
  });

  const resultado = fotosEgreso.length > 0
    ? await apiFetch(API_ENDPOINTS.guardarReporte, {
        method: "POST",
        body: formData,
      }).then(r => r.json())
    : { success: true, folderId: null, folderUrl: null };

  if (!resultado.success) {
    throw new Error(resultado.error || "Error desconocido.");
  }



const montoNumerico = parseFloat(montoEgreso) || 0;

const respuestaBD = await apiFetch(`${API_BASE_URL}/api/egresos`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
  },
  body: JSON.stringify({
    tipo_egreso: "bancos",
    fecha: fechaEgreso,
    divisa: "MXN",
    tipo_cambio: 1,
    monto_original: montoNumerico,
    monto_mxn: montoNumerico,
    negocio_id: negocioId,
    categoria_id: categoriaId,
    duplicados_confirmados: duplicadosConfirmados,
    proveedor_id: proveedorId,
    solicitud_proveedor_id: solicitudProveedorId,
    concepto: conceptoEgreso,
    referencia: referencia || null,
    usuario_crea_id: usuarioId,
    drive_folder_id: resultado.folderId,
    drive_folder_url: resultado.folderUrl,
    estatus: "REGISTRADO",
  }),
});

const resultadoBD = await respuestaBD.json();

if (!resultadoBD.success) {
  throw new Error(
    resultadoBD.error || "Error al guardar en base de datos."
  );
}

notify("✅ Egreso banco registrado correctamente.", 'success');
limpiarFormulario();
markFormSaved();

window.dispatchEvent(new Event("egresoActualizado"));

} catch (error) {

  console.error("Error egreso bancos:", error);

  notify("🚨 Error al registrar egreso bancario: " + error.message, 'error');
} finally { end(); }
  };

  const formularioIncompleto =
    !categoriaEgreso ||
    !conceptoEgreso.trim() ||
    !beneficiarioEgreso.trim() ||
    !montoEgreso ||
    Number(montoEgreso) <= 0;

  return (
    <EgresoCapturaUnificada guardando={guardando} egresoEditando={egresoEditando}
      tipo="Bancos" usuario={usuarioActivo} onVolver={onVolver} medioPagoControl={medioPagoControl}
      basicos={(<>
      <div className="eg2-grid-basicos">
        <EgresoFechaAplicacion value={fechaEgreso} onChange={setFechaEgreso}/>
        <div className="eg2-campo">
              <label htmlFor="eg2-origen">BANCO DE ORIGEN</label>
              <select id="eg2-origen" value={bancoOrigen} onChange={e => setBancoOrigen(e.target.value)}
                style={{...estilos.input,width:'100%'}}>
                <option value="BBVA">BBVA</option>
              </select>
            </div>
        <div className="eg2-campo eg2-categoria">
          <label htmlFor="eg2-categoria">CATEGORÍA *</label>
          <div className="eg2-categoria-fila">
            <select id="eg2-categoria" value={categoriaEgreso}
              onChange={e=>setCategoriaEgreso(e.target.value)}
              style={{...estilos.input,width:'100%'}}>
              <option value="">Selecciona una categoría</option>
              {categoriasExistentes.map(c=><option value={c.nombre} key={c.id}>{c.nombre}</option>)}
            </select>
            {puedeAgregarCategoria && <button type="button" className="eg2-categoria-agregar"
              title="Agregar categoría" aria-label="Agregar categoría" onClick={agregarCategoria}>+</button>}
          </div>
        </div>
      </div>
      <p className="eg2-semana">{semanaAplicacion ?
        `Semana financiera: ${semanaAplicacion.inicio} al ${semanaAplicacion.fin} (jueves a miércoles)` :
        'Selecciona la fecha de aplicación del gasto.'}</p>

      {categoriasExistentes.length>0 && <div className="eg2-atajos">
        <span>Accesos a categorías:</span>
        {categoriasExistentes.slice(0,4).map(c=><button type="button" key={c.id}
          aria-pressed={c.nombre===categoriaEgreso} onClick={()=>setCategoriaEgreso(c.nombre)}>{c.nombre}</button>)}
      </div>}
    </>)}
      detalle={(<>
      <div className="eg2-detalles-campo"><div className="eg2-campo">
        <label>PROVEEDOR *</label>
        <ProveedorSelector key={`proveedor-${selectorVersion}`}
              negocioId={negocioId} proveedores={proveedoresExistentes}
              value={beneficiarioEgreso} solicitudId={solicitudProveedorId}
              inputStyle={estilos.input}
              onChange={nombre => {
                setBeneficiarioEgreso(nombre);
                setSolicitudProveedorId(null);
                setConceptosAprobados([]);
                if (beneficiarioEgreso && nombre !== beneficiarioEgreso &&
                  proveedoresExistentes.some(p => p.nombre === beneficiarioEgreso)) {
                  // La categoría y el concepto se conservan al cambiar de proveedor.
                }
              }}
              onSolicitar={setSolicitudProveedorId}
              onMemoria={combinaciones => setConceptosAprobados(combinaciones.map(x => x.concepto))}
              onSugerir={item => {
                if(item.categoria)setCategoriaEgreso(item.categoria);
                if(item.concepto)setConceptoEgreso(item.concepto);
                
              }}/>

      </div></div>
      <div className="eg2-detalles-campo"><div className="eg2-campo">
        <label>CONCEPTO DEL EGRESO *</label>
        <ConceptoSelector key={`concepto-${selectorVersion}`}
              value={conceptoEgreso} onChange={setConceptoEgreso}
              aprobados={conceptosAprobados} inputStyle={estilos.input} />
      </div></div>
      <div className="eg2-detalles-campo">
        <div className="eg2-campo">
          <label htmlFor="eg2-referencia">REFERENCIA / FOLIO BANCARIO (OPCIONAL)</label>
          <input id="eg2-referencia" type="text" maxLength={250}
            placeholder="Escribe la referencia de la operación"
            value={referencia} readOnly={cutReference(egresoEditando?.referencia)} onChange={e=>setReferencia(e.target.value)}
            style={{...estilos.input,width:'100%'}} />
        </div>
      </div>
    </>)}
      ayuda={(<>
      <div className="eg2-ayuda-item"><span aria-hidden="true">⌕</span><p>
        {solicitudProveedorId
          ? 'Proveedor pendiente de aprobación: podrás guardar el gasto con su solicitud.'
          : 'Busca el proveedor por nombre. Si no aparece, puedes solicitar el alta aquí mismo.'}
      </p></div>
      <div className="eg2-ayuda-item"><span aria-hidden="true">✦</span><p>
        {conceptosAprobados.length>0
          ? `${conceptosAprobados.length} concepto(s) sugerido(s) de historial o memoria para este proveedor. Escribir otro está permitido.`
          : 'El concepto es libre. Las sugerencias se mostrarán si existen registros históricos o combinaciones aprobadas.'}
      </p></div>
    <SugerenciasCapturaEgreso proveedores={proveedoresExistentes} categorias={categoriasExistentes} proveedor={beneficiarioEgreso} categoria={categoriaEgreso} concepto={conceptoEgreso}
      onProveedor={nombre=>{setBeneficiarioEgreso(nombre);setSolicitudProveedorId(null);setConceptosAprobados([]);}} onCategoria={setCategoriaEgreso} onConcepto={setConceptoEgreso}/>
      </>)}
      monto={(<>
      <label htmlFor="eg2-monto">MONTO TOTAL PAGADO *</label>
      <div className="eg2-monto-fila"><span>$</span>
        <input id="eg2-monto" type="number" min="0" step="0.01" inputMode="decimal"
          placeholder="0.00" value={montoEgreso} onChange={e=>setMontoEgreso(e.target.value)}
          onWheel={e=>e.currentTarget.blur()}
          style={{...estilos.input,width:'100%',border:0,background:'transparent'}} />
      </div>
      {egresoEditando?<div className="eg2-campo"><label htmlFor="eg2-divisa-edicion">DIVISA</label><select id="eg2-divisa-edicion" value={divisaEgreso} onChange={e=>setDivisaEgreso(e.target.value)}><option value="MXN">MXN</option><option value="USD">USD</option></select>{divisaEgreso==='USD'&&<><label htmlFor="eg2-tc-edicion">TIPO DE CAMBIO</label><input id="eg2-tc-edicion" type="number" min="0.01" step="0.01" value={tcEgreso} onChange={e=>setTcEgreso(e.target.value)}/><small>Equivalente: {(Number(montoEgreso||0)*Number(tcEgreso||0)).toLocaleString('es-MX')} MXN</small></>}</div>:<small>MXN · Pesos mexicanos</small>}
    </>)}
      comprobante={(<>
    <div className="eg2-ux-comprobante-titulo">FOTO O PDF DEL COMPROBANTE (OPCIONAL)</div>
    <p>{egresoEditando?'Adjunta evidencia adicional si la necesitas. Los archivos anteriores se conservan.':'Adjunta una foto o PDF del pago.'}</p>
    {egresoEditando && /^https:\/\//i.test(egresoEditando.drive_folder_url||'') && <p><a href={egresoEditando.drive_folder_url} target="_blank" rel="noopener noreferrer">Abrir comprobantes existentes</a></p>}
    <div className="eg2-ux-adjunto">
      <input type="file" id="eg2-ux-archivo" className="eg2-ux-file-input"
        accept="image/*,application/pdf" onClick={e => {e.currentTarget.value = '';}}
        onChange={e => setFotosEgreso(Array.from(e.target.files || []))} />
      <label htmlFor="eg2-ux-archivo" className="eg2-ux-file-boton">
        ▤ {fotosEgreso.length ? 'Cambiar selección' : egresoEditando ? 'Añadir comprobante' : 'Adjuntar comprobante'}
      </label>
      {fotosEgreso.length > 0 && <div className="eg2-ux-file-seleccion">
        <span title={fotosEgreso[0].name}>✓ {fotosEgreso[0].name}</span>
        <button type="button" onClick={() => setFotosEgreso([])}>Quitar</button>
      </div>}
    </div>
  </>)}
  validacion={[
   {nombre:'Fecha',listo:Boolean(fechaEgreso)},
   {nombre:'Categoría',listo:Boolean(categoriaEgreso)},
   {nombre:'Proveedor',listo:Boolean(solicitudProveedorId || (beneficiarioEgreso && proveedoresExistentes.some(p => p && p.nombre && String(p.nombre).trim().toLowerCase() === String(beneficiarioEgreso).trim().toLowerCase())))},
   {nombre:'Concepto',listo:Boolean(String(conceptoEgreso || '').trim())},
   {nombre:'Monto',listo:Number(montoEgreso) > 0},
   {nombre:'Origen',listo:Boolean(bancoOrigen)}
 ]}
 ayudaActiva={Boolean(solicitudProveedorId || categoriaEgreso || beneficiarioEgreso || conceptoEgreso)}
 accion={(<button type="button" className="eg2-guardar" onClick={registrarEgreso}
        disabled={guardando || formularioIncompleto || !semanaAplicacion}>{guardando ? "Guardando…" : egresoEditando ? "Guardar cambios" : "Guardar egreso bancario"}</button>)}
    />
  );
}

export default EgresosBancos;
