// backend/src/routes/notificacionRoutes.js
const express = require('express');
const router = express.Router();
const notificacionController = require('../controllers/notificacionController');

// ✅ IMPORTAMOS EL NOMBRE EXACTO DE TU MIDDLEWARE
const { verificarToken } = require('../middleware/auth'); 

// Usamos verificarToken en lugar de auth
router.get('/', verificarToken, notificacionController.obtenerMisNotificaciones);
router.put('/leer-todas', verificarToken, notificacionController.marcarComoLeidas);

module.exports = router;