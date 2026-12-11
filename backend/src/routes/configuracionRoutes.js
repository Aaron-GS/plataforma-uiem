// backend/src/routes/configuracionRoutes.js
const express = require('express');
const router = express.Router();
const { 
    obtenerConfiguraciones, 
    actualizarConfiguraciones,
    exportarRespaldo,    // ✅ Nuevo
    importarRespaldo     // ✅ Nuevo
} = require('../controllers/configuracionController');
const { verificarToken, verificarSuperAdmin } = require('../middleware/auth');

router.get('/', verificarToken, obtenerConfiguraciones);
router.put('/', verificarToken, verificarSuperAdmin, actualizarConfiguraciones);

// ✅ Rutas de respaldo
router.get('/respaldo', verificarToken, verificarSuperAdmin, exportarRespaldo);
router.post('/respaldo', verificarToken, verificarSuperAdmin, importarRespaldo);

module.exports = router;