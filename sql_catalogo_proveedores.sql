-- BOSSE · Solicitudes de alta de proveedor (ejecutar sólo en entorno de pruebas antes de producción).
-- No cambia ni elimina movimientos, proveedores o categorías existentes.
CREATE TABLE IF NOT EXISTS solicitudes_proveedores_bosse (
  id BIGSERIAL PRIMARY KEY,
  negocio_id INTEGER NOT NULL,
  nombre_solicitado VARCHAR(250) NOT NULL,
  nombre_normalizado VARCHAR(250) NOT NULL,
  solicitante_id INTEGER NOT NULL,
  estatus VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK (estatus IN ('PENDIENTE','APROBADO','RECHAZADO')),
  proveedor_id INTEGER,
  motivo TEXT,
  revisor_id INTEGER,
  creada_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revisada_en TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_solicitudes_proveedores_bosse_estado
  ON solicitudes_proveedores_bosse (negocio_id, estatus, creada_en DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_solicitud_proveedor_pendiente
  ON solicitudes_proveedores_bosse(negocio_id,nombre_normalizado) WHERE estatus='PENDIENTE';

-- Desglose complementario: nunca se añade otra vez a ingresos ni cover.
CREATE TABLE IF NOT EXISTS corte_tpv_bosse (
 corte_id INTEGER PRIMARY KEY REFERENCES corte_caja(id),
 negocio_id INTEGER NOT NULL,
 bbva NUMERIC(18,2) NOT NULL CHECK(bbva>=0),
 plataforma NUMERIC(18,2) NOT NULL CHECK(plataforma>=0),
 actualizada_en TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS borderbro_conocimiento_bosse (
 id BIGSERIAL PRIMARY KEY,
 negocio_id INTEGER NOT NULL,
 tipo VARCHAR(20) NOT NULL CHECK(tipo IN ('MANUAL','CORRECCION')),
 titulo VARCHAR(150) NOT NULL,
 contenido TEXT NOT NULL,
 estatus VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE' CHECK(estatus IN ('PENDIENTE','APROBADO','RECHAZADO','RETIRADO')),
 creador_id INTEGER NOT NULL,
 revisor_id INTEGER,
 creada_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 revisada_en TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_borderbro_conocimiento_negocio ON borderbro_conocimiento_bosse(negocio_id,estatus);

-- Negocios adicionales autorizados. El negocio primario de usuarios sigue vigente.
CREATE TABLE IF NOT EXISTS usuarios_negocios_bosse (
 usuario_id INTEGER NOT NULL,
 negocio_id INTEGER NOT NULL,
 nombre VARCHAR(150) NOT NULL,
 rol VARCHAR(20) NOT NULL CHECK(rol IN ('socio','gobernador','contador','administrador','cajero')),
 activo BOOLEAN NOT NULL DEFAULT TRUE,
 PRIMARY KEY(usuario_id,negocio_id)
);
