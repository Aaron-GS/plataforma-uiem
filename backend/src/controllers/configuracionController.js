// backend/src/controllers/configuracionController.js
const { Configuracion } = require('../models');
const sequelize = require('../config/database'); // Para hacer consultas crudas si es necesario

// Obtener todas las configuraciones
exports.obtenerConfiguraciones = async (req, res) => {
    try {
        const configs = await Configuracion.findAll();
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

        const configuraciones = req.body;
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

// ✅ EXPORTAR RESPALDO (Corregido y Dinámico)
exports.exportarRespaldo = async (req, res) => {
    try {
        if (req.usuario.rol !== 'superadmin') {
            return res.status(403).json({ success: false, message: 'Acceso denegado' });
        }

        // Importamos los modelos dinámicamente para evitar errores si alguno no existe
        const models = require('../models');
        const backupData = {};

        // Lista de tablas a respaldar (asegúrate de que los nombres coincidan con tus modelos)
        const tablas = ['Area', 'Usuario', 'Tarea', 'TareaArea', 'Configuracion'];

        for (const tabla of tablas) {
            if (models[tabla]) {
                try {
                    backupData[tabla.toLowerCase()] = await models[tabla].findAll({ raw: true });
                } catch (err) {
                    console.warn(`No se pudo respaldar la tabla ${tabla}:`, err.message);
                }
            }
        }

        backupData.fecha_respaldo = new Date().toISOString();

        res.json({ success: true, data: backupData });
    } catch (error) {
        console.error('Error al exportar respaldo:', error);
        res.status(500).json({ success: false, message: 'Error al generar el respaldo' });
    }
};

// ✅ IMPORTAR RESPALDO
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
        // Lo haremos tabla por tabla (de las hijas a las padres para evitar errores de FK)

        const models = require('../models');

        // 1. Tareas_Areas
        if (backupData.tareaarea && models.TareaArea) {
            await models.TareaArea.destroy({ where: {}, truncate: true });
            await models.TareaArea.bulkCreate(backupData.tareaarea);
        }

        // 2. Tareas
        if (backupData.tarea && models.Tarea) {
            await models.Tarea.destroy({ where: {}, truncate: true });
            await models.Tarea.bulkCreate(backupData.tarea);
        }

        // 3. Usuarios
        if (backupData.usuario && models.Usuario) {
            await models.Usuario.destroy({ where: {}, truncate: true });
            await models.Usuario.bulkCreate(backupData.usuario);
        }

        // 4. Áreas
        if (backupData.area && models.Area) {
            await models.Area.destroy({ where: {}, truncate: true });
            await models.Area.bulkCreate(backupData.area);
        }

        // 5. Configuraciones
        if (backupData.configuracion && models.Configuracion) {
            await models.Configuracion.destroy({ where: {}, truncate: true });
            await models.Configuracion.bulkCreate(backupData.configuracion);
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