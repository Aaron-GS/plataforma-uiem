// backend/src/controllers/configuracionController.js
const { Configuracion, Tarea, Usuario, Area, TareaArea, Evidencia, Comentario  } = require('../models');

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

exports.exportarRespaldo = async (req, res) => {
    try {
        if (req.usuario.rol !== 'superadmin') {
            return res.status(403).json({ success: false, message: 'Acceso denegado' });
        }

        // Consultamos todas las tablas importantes
        const areas = await Area.findAll({ raw: true });
        const usuarios = await Usuario.findAll({ raw: true });
        const tareas = await Tarea.findAll({ raw: true });
        const tareasAreas = await TareaArea.findAll({ raw: true });
        const configuraciones = await Configuracion.findAll({ raw: true });
        // Si tienes más tablas como Evidencias o Comentarios, agrégalas aquí

        const backupData = {
            fecha_respaldo: new Date().toISOString(),
            areas,
            usuarios,
            tareas,
            tareas_areas: tareasAreas,
            configuraciones
        };

        res.json({ success: true, data: backupData });
    } catch (error) {
        console.error('Error al exportar respaldo:', error);
        res.status(500).json({ success: false, message: 'Error al generar el respaldo' });
    }
};

// ✅ NUEVO: IMPORTAR RESPALDO
exports.importarRespaldo = async (req, res) => {
    try {
        if (req.usuario.rol !== 'superadmin') {
            return res.status(403).json({ success: false, message: 'Acceso denegado' });
        }

        const backupData = req.body;

        if (!backupData || !backupData.areas) {
            return res.status(400).json({ success: false, message: 'Archivo de respaldo inválido' });
        }

        // ⚠️ ADVERTENCIA: Esto sobreescribirá los datos actuales.
        // Lo ideal es hacerlo en una transacción para que si falla, no se borre nada.
        // Para simplificar, lo haremos secuencialmente.

        // 1. Restaurar Configuraciones
        if (backupData.configuraciones) {
            await Configuracion.destroy({ where: {}, truncate: true }); // Limpiar tabla
            await Configuracion.bulkCreate(backupData.configuraciones);
        }

        // 2. Restaurar Áreas (Cuidado con los IDs)
        if (backupData.areas) {
            await Area.destroy({ where: {}, truncate: true });
            await Area.bulkCreate(backupData.areas);
        }

        // 3. Restaurar Usuarios
        if (backupData.usuarios) {
            await Usuario.destroy({ where: {}, truncate: true });
            await Usuario.bulkCreate(backupData.usuarios);
        }

        // 4. Restaurar Tareas
        if (backupData.tareas) {
            await Tarea.destroy({ where: {}, truncate: true });
            await Tarea.bulkCreate(backupData.tareas);
        }

        // 5. Restaurar Tareas_Areas
        if (backupData.tareas_areas) {
            await TareaArea.destroy({ where: {}, truncate: true });
            await TareaArea.bulkCreate(backupData.tareas_areas);
        }

        res.json({ success: true, message: 'Respaldo restaurado correctamente' });

    } catch (error) {
        console.error('Error al importar respaldo:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error al restaurar el respaldo. Verifica que el archivo sea el correcto.',
            error: error.message
        });
    }
};