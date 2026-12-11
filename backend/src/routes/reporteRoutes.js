// backend/src/routes/reporteRoutes.js
const express = require('express');
const router = express.Router();
const { verificarToken, verificarSuperAdmin } = require('../middleware/auth');
// ✅ Importamos la nueva función
const { exportarExcel, exportarPDF, obtenerHistorialGlobal } = require('../controllers/reporteController');

router.use(verificarToken);

router.get('/excel', verificarSuperAdmin, exportarExcel);
router.get('/pdf', verificarSuperAdmin, exportarPDF);

// ✅ Nueva ruta
router.get('/historial', verificarSuperAdmin, obtenerHistorialGlobal);

module.exports = router;