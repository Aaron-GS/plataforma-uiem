// backend/src/routes/configuracionRoutes.js
const express = require('express');
const router = express.Router();
const { obtenerConfiguraciones, actualizarConfiguraciones } = require('../controllers/configuracionController');
const { verificarToken, verificarSuperAdmin } = require('../middleware/auth');

router.get('/', verificarToken, obtenerConfiguraciones);
router.put('/', verificarToken, verificarSuperAdmin, actualizarConfiguraciones);

module.exports = router;