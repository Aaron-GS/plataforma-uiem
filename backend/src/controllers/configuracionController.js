// backend/src/controllers/configuracionController.js
const { Configuracion } = require('../models');

// Obtener todas las configuraciones
exports.obtenerConfiguraciones = async (req, res) => {
    try {
        const configs = await Configuracion.findAll();
        // Lo convertimos en un objeto { clave: valor } para fácil acceso
        const data = {};
        configs.forEach(c => data[c.clave] = c.valor);
        res.json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Error al obtener configuración' });
    }
};

// Actualizar o crear configuraciones
exports.actualizarConfiguraciones = async (req, res) => {
    try {
        if (req.usuario.rol !== 'superadmin') {
            return res.status(403).json({ success: false, message: 'Acceso denegado' });
        }

        const configuraciones = req.body; // { clave1: valor1, clave2: valor2 }

        for (const [clave, valor] of Object.entries(configuraciones)) {
            const [config, created] = await Configuracion.findOrCreate({
                where: { clave },
                defaults: { valor }
            });

            if (!created) {
                config.valor = valor;
                await config.save();
            }
        }

        res.json({ success: true, message: 'Configuración guardada correctamente' });
    } catch (error) {
        console.error('Error al guardar config:', error);
        res.status(500).json({ success: false, message: 'Error al guardar configuración' });
    }
};