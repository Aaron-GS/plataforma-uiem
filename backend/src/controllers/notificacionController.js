// backend/src/controllers/notificacionController.js
const { Notificacion } = require('../models');

// Obtener las últimas 30 notificaciones del usuario logueado
exports.obtenerMisNotificaciones = async (req, res) => {
    try {
        const notificaciones = await Notificacion.findAll({
            where: { usuario_id: req.usuario.id },
            order: [['fecha_creacion', 'DESC']], // Asegúrate que este sea el nombre de tu campo de fecha
            limit: 30
        });
        res.json({ success: true, data: notificaciones });
    } catch (error) {
        console.error('Error al obtener notificaciones:', error);
        res.status(500).json({ success: false, message: 'Error al obtener notificaciones' });
    }
};

// Marcar todas las notificaciones del usuario como leídas
exports.marcarComoLeidas = async (req, res) => {
    try {
        await Notificacion.update(
            { leida: true },
            { where: { usuario_id: req.usuario.id, leida: false } }
        );
        res.json({ success: true, message: 'Notificaciones marcadas como leídas' });
    } catch (error) {
        console.error('Error al marcar notificaciones:', error);
        res.status(500).json({ success: false, message: 'Error al actualizar notificaciones' });
    }
};