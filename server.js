const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database('./DB/DBTEC.db');

// ── GET todos los trabajadores ──
app.get('/trabajadores', (req, res) => {
  const rows = db.prepare('SELECT * FROM trabajadores').all();
  res.json(rows);
});

// ── POST login ──
app.post('/login', (req, res) => {
  const { gmail, password, area } = req.body;

  const usuario = db.prepare(
    'SELECT * FROM trabajadores WHERE GMAIL = ? AND PASSWORD = ?'
  ).get(gmail, password);

  if (!usuario) {
    return res.status(401).json({ ok: false, mensaje: 'Gmail o contraseña incorrectos.' });
  }

  const mapaRol = {
    trabajador:    'usuario',
    administrador: 'admin',
    editor:        'editor'
  };

  const rolEsperado = mapaRol[area];

  if (!rolEsperado) {
    return res.status(400).json({ ok: false, mensaje: 'Área no válida.' });
  }

  if (usuario.ROL !== rolEsperado) {
    return res.status(403).json({ ok: false, mensaje: `Tu cuenta no tiene el rol de "${area}".` });
  }

  res.json({ ok: true, usuario: usuario });
});

// ── POST agregar trabajador ──
app.post('/trabajadores', (req, res) => {
  const { nombre, gmail, password, rol } = req.body;

  if (!nombre || !gmail || !password || !rol) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM trabajadores WHERE GMAIL = ?').get(gmail);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ya existe un usuario con ese gmail.' });
  }

  const result = db.prepare(
    'INSERT INTO trabajadores (NOMBRE, GMAIL, PASSWORD, ROL) VALUES (?, ?, ?, ?)'
  ).run(nombre, gmail, password, rol);

  res.json({ ok: true, id: result.lastInsertRowid });
});

// ── PUT editar trabajador ──
app.put('/trabajadores/:id', (req, res) => {
  const { id } = req.params;
  const { nombre, gmail, password, rol } = req.body;

  if (!nombre || !gmail || !password || !rol) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM trabajadores WHERE GMAIL = ? AND ID != ?').get(gmail, id);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ese gmail ya lo usa otro usuario.' });
  }

  db.prepare(
    'UPDATE trabajadores SET NOMBRE = ?, GMAIL = ?, PASSWORD = ?, ROL = ? WHERE ID = ?'
  ).run(nombre, gmail, password, rol, id);

  res.json({ ok: true });
});

// ── DELETE borrar trabajador ──
app.delete('/trabajadores/:id', (req, res) => {
  const { id } = req.params;

  const existe = db.prepare('SELECT ID FROM trabajadores WHERE ID = ?').get(id);
  if (!existe) {
    return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
  }

  db.prepare('DELETE FROM trabajadores WHERE ID = ?').run(id);
  res.json({ ok: true });
});

// ── GET dashboard stats ──
app.get('/dashboard-stats', (req, res) => {
  try {
    // Total clientes
    const totalClientes = db.prepare('SELECT COUNT(*) as total FROM clientes').get().total;

    // Total trabajadores
    const totalTrabajadores = db.prepare('SELECT COUNT(*) as total FROM trabajadores').get().total;

    // Solicitudes pendientes
    const solicitudesPendientes = db.prepare(
      "SELECT COUNT(*) as total FROM solicitudes_mantenimiento WHERE ESTADO = 'pendiente'"
    ).get().total;

    // Solicitudes prioridad alta sin atender
    const solicitudesAlta = db.prepare(
      "SELECT COUNT(*) as total FROM solicitudes_mantenimiento WHERE PRIORIDAD = 'alta' AND ESTADO = 'pendiente'"
    ).get().total;

    // Ventas del mes actual
    const mesActual = new Date().toISOString().slice(0, 7);
    const ventasMesRow = db.prepare(
      "SELECT SUM(TOTAL) as total FROM ventas WHERE FECHA LIKE ?"
    ).get(`${mesActual}%`);
    const ventasMes = ventasMesRow.total || 0;

    // Productos con stock bajo
    const stockBajo = db.prepare(
      'SELECT COUNT(*) as total FROM productos WHERE STOCK < 5'
    ).get().total;

    // Últimas 5 solicitudes
    const ultimasSolicitudes = db.prepare(`
      SELECT s.ID, c.NOMBRE as CLIENTE, s.TIPO_EQUIPO, s.PRIORIDAD, s.ESTADO
      FROM solicitudes_mantenimiento s
      LEFT JOIN clientes c ON s.CLIENTE_ID = c.ID
      ORDER BY s.ID DESC LIMIT 5
    `).all();

    // Últimas 5 ventas
    const ultimasVentas = db.prepare(`
      SELECT v.ID, c.NOMBRE as CLIENTE, v.TOTAL, v.FECHA, v.ESTADO
      FROM ventas v
      LEFT JOIN clientes c ON v.CLIENTE_ID = c.ID
      ORDER BY v.ID DESC LIMIT 5
    `).all();

    // Ventas por mes últimos 6 meses
    const ventasPorMes = db.prepare(`
      SELECT CAST(strftime('%m', FECHA) AS INTEGER) as mes, SUM(TOTAL) as total
      FROM ventas
      WHERE FECHA >= date('now', '-6 months')
      GROUP BY mes ORDER BY mes
    `).all();

    // Solicitudes por estado
    const estadosRaw = db.prepare(`
      SELECT ESTADO, COUNT(*) as total FROM solicitudes_mantenimiento GROUP BY ESTADO
    `).all();
    const solicitudesPorEstado = {};
    estadosRaw.forEach(e => {
      const est = (e.ESTADO || '').toLowerCase();
      if (est.includes('pend'))  solicitudesPorEstado.pendiente  = e.total;
      else if (est.includes('prog')) solicitudesPorEstado.progreso   = e.total;
      else if (est.includes('comp')) solicitudesPorEstado.completado = e.total;
    });

    res.json({
      totalClientes,
      totalTrabajadores,
      solicitudesPendientes,
      solicitudesAlta,
      ventasMes,
      stockBajo,
      ultimasSolicitudes,
      ultimasVentas,
      ventasPorMes,
      solicitudesPorEstado
    });

  } catch (err) {
    console.error('Error dashboard:', err);
    res.status(500).json({ error: err.message });
  }
});

//llamar la tabla clientes
app.get('/clientes', (req, res) => {
  const rows = db.prepare('SELECT * FROM clientes').all();
  res.json(rows);
});

//agregar cliente
app.post('/clientes', (req, res) => {
  const { nombre, dni, telefono, correo, fecha_nacimiento } = req.body;

  if (!nombre || !dni || !telefono || !correo || !fecha_nacimiento ) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM clientes WHERE CORREO = ?').get(correo);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ya existe un usuario con ese correo.' });
  }

  const result = db.prepare(
    'INSERT INTO clientes (NOMBRE, DNI, TELEFONO, CORREO, FECHA_NACIMIENTO) VALUES (?, ?, ?, ?, ?)'
  ).run(nombre, dni, telefono,correo,fecha_nacimiento);

  res.json({ ok: true, id: result.lastInsertRowid });
});

//editar cliente
app.put('/clientes/:id', (req, res) => {
  const { id } = req.params;
  const { nombre, dni, telefono, correo, fecha_nacimiento} = req.body;

  if (!nombre || !dni || !telefono || !correo || !fecha_nacimiento ) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM clientes WHERE CORREO = ? AND ID != ?').get(correo, id);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ese correo ya lo usa otro usuario.' });
  }

  db.prepare(
    'UPDATE clientes SET NOMBRE = ?, DNI = ?, TELEFONO = ?, CORREO = ?, FECHA_NACIMIENTO = ? WHERE ID = ?'
  ).run(nombre, dni, telefono, correo, fecha_nacimiento, id);

  res.json({ ok: true });
});

//Borrar cliente
app.delete('/clientes/:id', (req, res) => {
  const { id } = req.params;

  const existe = db.prepare('SELECT ID FROM clientes WHERE ID = ?').get(id);
  if (!existe) {
    return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
  }

  db.prepare('DELETE FROM clientes WHERE ID = ?').run(id);
  res.json({ ok: true });
});

//llamar Tabla Productos
app.get('/productos', (req, res) => {
  const rows = db.prepare('SELECT * FROM productos').all();
  res.json(rows);
});

//agregar productos
app.post('/productos', (req, res) => {
  const { nombre, categoria, precio, stock, descripcion } = req.body;

  if (!nombre || !categoria || !precio || !stock || !descripcion ) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM productos WHERE NOMBRE = ?').get(nombre);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ya existe un producto con ese nombre.' });
  }

  const result = db.prepare(
    'INSERT INTO productos (NOMBRE, CATEGORIA, PRECIO, STOCK, DESCRIPCION) VALUES (?, ?, ?, ?, ?)'
  ).run(nombre, categoria, precio,stock,descripcion);

  res.json({ ok: true, id: result.lastInsertRowid });
});

//editar cliente
app.put('/productos/:id', (req, res) => {
  const { id } = req.params;
  const { nombre, categoria, precio, stock, descripcion} = req.body;

  if (!nombre || !categoria || !precio || !stock || !descripcion ) {
    return res.status(400).json({ ok: false, mensaje: 'Todos los campos son obligatorios.' });
  }

  const existe = db.prepare('SELECT ID FROM productos WHERE NOMBRE = ? AND ID != ?').get(nombre, id);
  if (existe) {
    return res.status(409).json({ ok: false, mensaje: 'Ya existe un producto con ese nombre.' });
  }

  db.prepare(
    'UPDATE productos SET NOMBRE = ?, CATEGORIA = ?, PRECIO = ?, STOCK = ?, DESCRIPCION = ? WHERE ID = ?'
  ).run(nombre, categoria, precio, stock, descripcion, id);

  res.json({ ok: true });
});

//Borrar cliente
app.delete('/productos/:id', (req, res) => {
  const { id } = req.params;

  const existe = db.prepare('SELECT ID FROM productos WHERE ID = ?').get(id);
  if (!existe) {
    return res.status(404).json({ ok: false, mensaje: 'Producto no encontrado.' });
  }

  db.prepare('DELETE FROM productos WHERE ID = ?').run(id);
  res.json({ ok: true });
});

// ════════════════════════════════════════════════════════
//  SOLICITUDES DE MANTENIMIENTO
// ════════════════════════════════════════════════════════

app.get('/solicitudes-mantenimiento', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        s.ID,
        s.CLIENTE_ID,
        c.NOMBRE          AS CLIENTE,
        s.TIPO_EQUIPO,
        s.DESCRIPCION,
        s.PRIORIDAD,
        s.ESTADO,
        s.TRABAJADOR_ASIGNADO,
        t.NOMBRE          AS TRABAJADOR,
        s.FECHA_CREACION,
        s.FECHA_CIERRE
      FROM solicitudes_mantenimiento s
      LEFT JOIN clientes     c ON s.CLIENTE_ID          = c.ID
      LEFT JOIN trabajadores t ON s.TRABAJADOR_ASIGNADO = t.ID
      ORDER BY s.ID DESC
    `).all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

app.post('/solicitudes-mantenimiento', (req, res) => {
  const { cliente_id, tipo_equipo, descripcion, prioridad, trabajador_asignado } = req.body;

  if (!cliente_id || !tipo_equipo || !descripcion || !prioridad) {
    return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios.' });
  }

  try {
    const hoy    = new Date().toISOString().slice(0, 10);
    const result = db.prepare(`
      INSERT INTO solicitudes_mantenimiento
        (CLIENTE_ID, TIPO_EQUIPO, DESCRIPCION, PRIORIDAD, ESTADO, TRABAJADOR_ASIGNADO, FECHA_CREACION)
      VALUES (?, ?, ?, ?, 'pendiente', ?, ?)
    `).run(cliente_id, tipo_equipo, descripcion, prioridad, trabajador_asignado || null, hoy);

    res.json({ ok: true, id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

app.put('/solicitudes-mantenimiento/:id', (req, res) => {
  const { id } = req.params;
  const { cliente_id, tipo_equipo, descripcion, prioridad, trabajador_asignado } = req.body;

  if (!cliente_id || !tipo_equipo || !descripcion || !prioridad) {
    return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios.' });
  }

  try {
    const existe = db.prepare('SELECT ID FROM solicitudes_mantenimiento WHERE ID = ?').get(id);
    if (!existe) return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });

    db.prepare(`
      UPDATE solicitudes_mantenimiento
      SET CLIENTE_ID = ?, TIPO_EQUIPO = ?, DESCRIPCION = ?, PRIORIDAD = ?, TRABAJADOR_ASIGNADO = ?
      WHERE ID = ?
    `).run(cliente_id, tipo_equipo, descripcion, prioridad, trabajador_asignado || null, id);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// AUTOMÁTICO: si estado = 'completado' guarda FECHA_CIERRE con la fecha de hoy
app.put('/solicitudes-mantenimiento/:id/asignar', (req, res) => {
  const { id } = req.params;
  const { trabajador_asignado, estado } = req.body;

  try {
    const existe = db.prepare('SELECT ID FROM solicitudes_mantenimiento WHERE ID = ?').get(id);
    if (!existe) return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });

    const fechaCierre = estado === 'completado'
      ? new Date().toISOString().slice(0, 10)
      : null;

    db.prepare(`
      UPDATE solicitudes_mantenimiento
      SET TRABAJADOR_ASIGNADO = ?, ESTADO = ?, FECHA_CIERRE = ?
      WHERE ID = ?
    `).run(trabajador_asignado || null, estado, fechaCierre, id);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// Borra la solicitud y sus órdenes vinculadas
app.delete('/solicitudes-mantenimiento/:id', (req, res) => {
  const { id } = req.params;

  try {
    const existe = db.prepare('SELECT ID FROM solicitudes_mantenimiento WHERE ID = ?').get(id);
    if (!existe) return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });

    db.prepare('DELETE FROM ordenes_trabajo WHERE SOLICITUD_ID = ?').run(id);
    db.prepare('DELETE FROM solicitudes_mantenimiento WHERE ID = ?').run(id);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// ════════════════════════════════════════════════════════
//  ÓRDENES DE TRABAJO
// ════════════════════════════════════════════════════════

app.get('/ordenes-trabajo', (req, res) => {
  try {
    const rows = db.prepare(`
      SELECT
        o.ID,
        o.SOLICITUD_ID,
        o.TRABAJADOR_ID,
        t.NOMBRE      AS TRABAJADOR,
        o.DESCRIPCION,
        o.OBSERVACIONES,
        o.ESTADO,
        o.FECHA_INICIO,
        o.FECHA_FIN
      FROM ordenes_trabajo o
      LEFT JOIN trabajadores t ON o.TRABAJADOR_ID = t.ID
      ORDER BY o.ID DESC
    `).all();
    res.json(rows);
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// AUTOMÁTICO: guarda FECHA_INICIO = hoy; si estado = 'completado' también guarda FECHA_FIN
app.post('/ordenes-trabajo', (req, res) => {
  const { solicitud_id, trabajador_id, descripcion, observaciones, estado } = req.body;

  if (!solicitud_id || !trabajador_id || !descripcion) {
    return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios.' });
  }

  try {
    const hoy         = new Date().toISOString().slice(0, 10);
    const estadoFinal = estado || 'pendiente';
    const fechaFin    = estadoFinal === 'completado' ? hoy : null;

    const result = db.prepare(`
      INSERT INTO ordenes_trabajo
        (SOLICITUD_ID, TRABAJADOR_ID, DESCRIPCION, OBSERVACIONES, ESTADO, FECHA_INICIO, FECHA_FIN)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(solicitud_id, trabajador_id, descripcion, observaciones || null, estadoFinal, hoy, fechaFin);

    res.json({ ok: true, id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// AUTOMÁTICO: si el nuevo estado es 'completado' y no tenía FECHA_FIN, la asigna hoy
app.put('/ordenes-trabajo/:id', (req, res) => {
  const { id } = req.params;
  const { solicitud_id, trabajador_id, descripcion, observaciones, estado } = req.body;

  if (!solicitud_id || !trabajador_id || !descripcion) {
    return res.status(400).json({ ok: false, mensaje: 'Faltan campos obligatorios.' });
  }

  try {
    const existente = db.prepare('SELECT ID, FECHA_FIN FROM ordenes_trabajo WHERE ID = ?').get(id);
    if (!existente) return res.status(404).json({ ok: false, mensaje: 'Orden no encontrada.' });

    const fechaFin = (estado === 'completado' && !existente.FECHA_FIN)
      ? new Date().toISOString().slice(0, 10)
      : existente.FECHA_FIN;

    db.prepare(`
      UPDATE ordenes_trabajo
      SET SOLICITUD_ID = ?, TRABAJADOR_ID = ?, DESCRIPCION = ?,
          OBSERVACIONES = ?, ESTADO = ?, FECHA_FIN = ?
      WHERE ID = ?
    `).run(solicitud_id, trabajador_id, descripcion, observaciones || null, estado, fechaFin, id);

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

app.delete('/ordenes-trabajo/:id', (req, res) => {
  const { id } = req.params;

  try {
    const existe = db.prepare('SELECT ID FROM ordenes_trabajo WHERE ID = ?').get(id);
    if (!existe) return res.status(404).json({ ok: false, mensaje: 'Orden no encontrada.' });

    db.prepare('DELETE FROM ordenes_trabajo WHERE ID = ?').run(id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ ok: false, mensaje: err.message });
  }
});

// ══════════════════════════════════════
//  SOLICITUDES DE COMPRA
//  Agregar en server.js antes de app.listen
// ══════════════════════════════════════

app.get('/solicitudes-compra', (req, res) => {
  const rows = db.prepare(`
    SELECT sc.*, c.NOMBRE as CLIENTE, p.NOMBRE as PRODUCTO,
           (sc.CANTIDAD * p.PRECIO) as TOTAL
    FROM solicitudes_compra sc
    LEFT JOIN clientes c  ON sc.CLIENTE_ID  = c.ID
    LEFT JOIN productos p ON sc.PRODUCTO_ID = p.ID
    ORDER BY sc.ID DESC
  `).all();
  res.json(rows);
});

// Aprobar solicitud de compra → genera venta automáticamente
app.put('/solicitudes-compra/:id/aprobar', (req, res) => {
  const { id } = req.params;

  const sol = db.prepare(`
    SELECT sc.*, p.PRECIO, p.STOCK
    FROM solicitudes_compra sc
    LEFT JOIN productos p ON sc.PRODUCTO_ID = p.ID
    WHERE sc.ID = ?
  `).get(id);

  if (!sol) return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });
  if (sol.ESTADO !== 'pendiente') return res.status(400).json({ ok: false, mensaje: 'La solicitud ya fue procesada.' });
  if (sol.STOCK < sol.CANTIDAD) return res.status(400).json({ ok: false, mensaje: `Stock insuficiente. Stock disponible: ${sol.STOCK}` });

  const fecha = new Date().toISOString().slice(0, 10);
  const total = sol.CANTIDAD * sol.PRECIO;

  // Crear venta
  const venta = db.prepare(`
    INSERT INTO ventas (CLIENTE_ID, TRABAJADOR_ID, FECHA, TOTAL, ESTADO)
    VALUES (?, 1, ?, ?, 'completado')
  `).run(sol.CLIENTE_ID, fecha, total);

  // Crear detalle venta
  db.prepare(`
    INSERT INTO detalle_venta (VENTA_ID, PRODUCTO_ID, CANTIDAD, PRECIO_UNITARIO)
    VALUES (?, ?, ?, ?)
  `).run(venta.lastInsertRowid, sol.PRODUCTO_ID, sol.CANTIDAD, sol.PRECIO);

  // Descontar stock
  db.prepare('UPDATE productos SET STOCK = STOCK - ? WHERE ID = ?').run(sol.CANTIDAD, sol.PRODUCTO_ID);

  // Actualizar estado solicitud
  db.prepare("UPDATE solicitudes_compra SET ESTADO = 'aprobado' WHERE ID = ?").run(id);

  res.json({ ok: true, venta_id: venta.lastInsertRowid });
});

// Rechazar solicitud de compra
app.put('/solicitudes-compra/:id/rechazar', (req, res) => {
  const { id } = req.params;
  const sol = db.prepare('SELECT ID, ESTADO FROM solicitudes_compra WHERE ID = ?').get(id);
  if (!sol) return res.status(404).json({ ok: false, mensaje: 'Solicitud no encontrada.' });
  if (sol.ESTADO !== 'pendiente') return res.status(400).json({ ok: false, mensaje: 'La solicitud ya fue procesada.' });
  db.prepare("UPDATE solicitudes_compra SET ESTADO = 'rechazado' WHERE ID = ?").run(id);
  res.json({ ok: true });
});

// ══════════════════════════════════════
//  VENTAS
// ══════════════════════════════════════

app.get('/ventas', (req, res) => {
  const rows = db.prepare(`
    SELECT v.*, c.NOMBRE as CLIENTE, t.NOMBRE as TRABAJADOR
    FROM ventas v
    LEFT JOIN clientes c     ON v.CLIENTE_ID   = c.ID
    LEFT JOIN trabajadores t ON v.TRABAJADOR_ID = t.ID
    ORDER BY v.ID DESC
  `).all();
  res.json(rows);
});

// Detalle de una venta
app.get('/ventas/:id/detalle', (req, res) => {
  const { id } = req.params;
  const venta = db.prepare(`
    SELECT v.*, c.NOMBRE as CLIENTE, t.NOMBRE as TRABAJADOR
    FROM ventas v
    LEFT JOIN clientes c     ON v.CLIENTE_ID   = c.ID
    LEFT JOIN trabajadores t ON v.TRABAJADOR_ID = t.ID
    WHERE v.ID = ?
  `).get(id);

  const items = db.prepare(`
    SELECT dv.*, p.NOMBRE as PRODUCTO
    FROM detalle_venta dv
    LEFT JOIN productos p ON dv.PRODUCTO_ID = p.ID
    WHERE dv.VENTA_ID = ?
  `).all(id);

  res.json({ venta, items });
});

// Anular venta → restaura stock
app.put('/ventas/:id/anular', (req, res) => {
  const { id } = req.params;
  const venta = db.prepare('SELECT ID, ESTADO FROM ventas WHERE ID = ?').get(id);
  if (!venta) return res.status(404).json({ ok: false, mensaje: 'Venta no encontrada.' });
  if (venta.ESTADO === 'anulado') return res.status(400).json({ ok: false, mensaje: 'La venta ya está anulada.' });

  // Restaurar stock
  const items = db.prepare('SELECT * FROM detalle_venta WHERE VENTA_ID = ?').all(id);
  items.forEach(i => db.prepare('UPDATE productos SET STOCK = STOCK + ? WHERE ID = ?').run(i.CANTIDAD, i.PRODUCTO_ID));

  db.prepare("UPDATE ventas SET ESTADO = 'anulado' WHERE ID = ?").run(id);
  res.json({ ok: true });
});

// ══════════════════════════════════════
//  REPORTES STATS
// ══════════════════════════════════════

app.get('/reportes-stats', (req, res) => {
  try {
    const mes = new Date().toISOString().slice(0, 7);

    const ventasMes = db.prepare("SELECT SUM(TOTAL) as total FROM ventas WHERE FECHA LIKE ? AND ESTADO = 'completado'").get(`${mes}%`).total || 0;
    const solicitudesCompletadas = db.prepare("SELECT COUNT(*) as total FROM solicitudes_mantenimiento WHERE ESTADO = 'completado'").get().total;
    const stockBajo = db.prepare('SELECT COUNT(*) as total FROM productos WHERE STOCK < 5').get().total;
    const clientesNuevosMes = db.prepare("SELECT COUNT(*) as total FROM clientes WHERE FECHA_REGISTRO LIKE ?").get(`${mes}%`).total;

    const ventasPorMes = db.prepare(`
      SELECT CAST(strftime('%m', FECHA) AS INTEGER) as mes, SUM(TOTAL) as total
      FROM ventas WHERE FECHA >= date('now', '-6 months') AND ESTADO = 'completado'
      GROUP BY mes ORDER BY mes
    `).all();

    const estadosRaw = db.prepare('SELECT ESTADO, COUNT(*) as total FROM solicitudes_mantenimiento GROUP BY ESTADO').all();
    const solicitudesPorEstado = {};
    estadosRaw.forEach(e => {
      const est = (e.ESTADO || '').toLowerCase();
      if (est.includes('pend'))      solicitudesPorEstado.pendiente  = e.total;
      else if (est.includes('prog')) solicitudesPorEstado.progreso   = e.total;
      else if (est.includes('comp')) solicitudesPorEstado.completado = e.total;
    });

    const topProductos = db.prepare(`
      SELECT p.NOMBRE as PRODUCTO, SUM(dv.CANTIDAD) as TOTAL_CANTIDAD
      FROM detalle_venta dv
      LEFT JOIN productos p ON dv.PRODUCTO_ID = p.ID
      GROUP BY dv.PRODUCTO_ID ORDER BY TOTAL_CANTIDAD DESC LIMIT 5
    `).all();

    const mantPorMes = db.prepare(`
      SELECT CAST(strftime('%m', FECHA_CIERRE) AS INTEGER) as mes, COUNT(*) as total
      FROM solicitudes_mantenimiento
      WHERE ESTADO = 'completado' AND FECHA_CIERRE >= date('now', '-6 months')
      GROUP BY mes ORDER BY mes
    `).all();

    const ventasPorTrabajador = db.prepare(`
      SELECT t.NOMBRE as TRABAJADOR, SUM(v.TOTAL) as TOTAL
      FROM ventas v LEFT JOIN trabajadores t ON v.TRABAJADOR_ID = t.ID
      WHERE v.ESTADO = 'completado'
      GROUP BY v.TRABAJADOR_ID ORDER BY TOTAL DESC LIMIT 5
    `).all();

    const tiposEquipo = db.prepare(`
      SELECT TIPO_EQUIPO, COUNT(*) as TOTAL
      FROM solicitudes_mantenimiento
      GROUP BY TIPO_EQUIPO ORDER BY TOTAL DESC
    `).all();

    res.json({
      ventasMes, solicitudesCompletadas, stockBajo, clientesNuevosMes,
      ventasPorMes, solicitudesPorEstado, topProductos,
      mantPorMes, ventasPorTrabajador, tiposEquipo
    });

  } catch (err) {
    console.error('Error reportes:', err);
    res.status(500).json({ error: err.message });
  }
});

// Nueva ruta para que el trabajador vea sus órdenes asignadas
app.get('/mis-ordenes/:id', (req, res) => {
  const { id } = req.params;
  try {
    const rows = db.prepare(`
      SELECT o.ID, s.TIPO_EQUIPO as EQUIPO, c.NOMBRE as CLIENTE, s.PRIORIDAD, o.ESTADO
      FROM ordenes_trabajo o
      JOIN solicitudes_mantenimiento s ON o.SOLICITUD_ID = s.ID
      JOIN clientes c ON s.CLIENTE_ID = c.ID
      WHERE o.TRABAJADOR_ID = ?
    `).all(id);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(3000, () => console.log('Servidor corriendo en http://localhost:3000'));