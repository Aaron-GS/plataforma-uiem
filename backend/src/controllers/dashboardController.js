// backend/src/controllers/dashboardController.js
const { Tarea, TareaArea, Usuario, Area } = require('../models');
const { Op, Sequelize } = require('sequelize');

exports.obtenerEstadisticas = async (req, res) => {
    try {
        const usuario = req.usuario;
        const { rango } = req.query;

        if (usuario.rol !== 'superadmin') {
            return res.status(403).json({ success: false, message: 'No tienes permiso para ver las estadísticas' });
        }

        // ✅ LÓGICA DE FECHAS PARA EL FILTRO
        let filtroFecha = {};
        if (rango === '7d') {
            let hace7Dias = new Date(); hace7Dias.setDate(hace7Dias.getDate() - 7);
            filtroFecha = { creada_en: { [Op.gte]: hace7Dias } };
        } else if (rango === '30d') {
            let hace30Dias = new Date(); hace30Dias.setDate(hace30Dias.getDate() - 30);
            filtroFecha = { creada_en: { [Op.gte]: hace30Dias } };
        } else if (rango === '1y') {
            let hace1Anio = new Date(); hace1Anio.setFullYear(hace1Anio.getFullYear() - 1);
            filtroFecha = { creada_en: { [Op.gte]: hace1Anio } };
        }

        // ============================================
        // 1. TOTALES GENERALES
        // ============================================
        const totalTareas = await Tarea.count({ where: filtroFecha });

        const tareasPorEstado = await Tarea.findAll({
            where: filtroFecha,
            attributes: ['estado', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
            group: ['estado'],
            raw: true
        });

        const tareasPorPrioridad = await Tarea.findAll({
            where: filtroFecha,
            attributes: ['prioridad', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
            group: ['prioridad'],
            raw: true
        });

        // ============================================
        // 2. TAREAS VENCIDAS
        // ============================================
        const tareasVencidas = await Tarea.count({
            where: {
                ...filtroFecha,
                estado: { [Op.notIn]: ['completada', 'rechazada'] },
                fecha_limite: { [Op.lt]: new Date() }
            }
        });

        // ============================================
        // 3. TAREAS POR ÁREA (top 10)
        // ============================================
        const tareasPorArea = await Tarea.findAll({
            where: filtroFecha,
            attributes: ['area_destino_id', [Sequelize.fn('COUNT', Sequelize.col('Tarea.id')), 'count']],
            include: [{ model: Area, as: 'area_destino', attributes: ['nombre'] }],
            group: ['area_destino_id', 'area_destino.id', 'area_destino.nombre'],
            order: [[Sequelize.literal('count'), 'DESC']],
            limit: 10,
            raw: true,
            nest: true
        });

        // ============================================
        // 4. ACTIVIDAD RECIENTE
        // ============================================
        let diasActividad = 7;
        if (rango === '30d') diasActividad = 30;
        if (rango === '1y') diasActividad = 365;

        let fechaInicioActividad = new Date();
        fechaInicioActividad.setDate(fechaInicioActividad.getDate() - diasActividad);

        const tareasRecientes = await Tarea.findAll({
            attributes: [[Sequelize.fn('DATE', Sequelize.col('creada_en')), 'fecha'], [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
            where: { creada_en: { [Op.gte]: fechaInicioActividad } },
            group: [Sequelize.fn('DATE', Sequelize.col('creada_en'))],
            order: [[Sequelize.fn('DATE', Sequelize.col('creada_en')), 'ASC']],
            raw: true
        });

        // ============================================
        // 5. PROGRESO DE ÁREAS
        // ============================================
        const progresoAreas = await TareaArea.findAll({
            attributes: ['estado', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
            group: ['estado'],
            raw: true
        });

                // ============================================
        // 6. USUARIOS MÁS ACTIVOS (Top 5) - VERSIÓN DEBUG
        // ============================================
        const conteoUsuarios = await Tarea.findAll({
            where: { asignada_a: { [Op.not]: null } }, // Solo traemos los que tienen asignado_a
            attributes: ['asignada_a', [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']],
            group: ['asignada_a'],
            order: [[Sequelize.literal('count'), 'DESC']],
            limit: 5,
            raw: true
        });

        // 🔍 IMPRIMIMOS EN CONSOLA PARA VER QUÉ TRAE
        console.log('🔍 1. Conteo crudo de tareas por usuario:', conteoUsuarios);

        let usuariosMasActivos = [];
        if (conteoUsuarios.length > 0) {
            const ids = conteoUsuarios.map(u => u.asignada_a);
            const infoUsuarios = await Usuario.findAll({
                where: { id: { [Op.in]: ids } },
                attributes: ['id', 'nombre', 'apellidos'],
                raw: true
            });

            // 🔍 IMPRIMIMOS LOS NOMBRES
            console.log('🔍 2. Nombres de esos usuarios:', infoUsuarios);

            usuariosMasActivos = conteoUsuarios.map(c => {
                const u = infoUsuarios.find(user => user.id === c.asignada_a);
                return {
                    count: c.count,
                    asignado: u ? { nombre: u.nombre, apellidos: u.apellidos } : { nombre: 'Usuario Desconocido', apellidos: '' }
                };
            });
        }

        // 🔍 IMPRIMIMOS EL RESULTADO FINAL
        console.log('🔍 3. JSON final de usuariosMasActivos:', usuariosMasActivos);

              
        // ✅ NUEVA CONSULTA: 7. TAREAS POR VENCER (Próximos 7 días)
        const hoy = new Date();
        const en7Dias = new Date();
        en7Dias.setDate(hoy.getDate() + 7);

        const tareasPorVencer = await Tarea.count({
            where: {
                ...filtroFecha,
                estado: { [Op.notIn]: ['completada', 'rechazada'] },
                fecha_limite: { 
                    [Op.gte]: hoy,      // Mayor o igual a hoy
                    [Op.lte]: en7Dias   // Menor o igual a en 7 días
                }
            }
        });

        res.json({
            success: true,
            data: {
                totales: { total_tareas: totalTareas, tareas_vencidas: tareasVencidas, tareas_por_vencer: tareasPorVencer },
                por_estado: tareasPorEstado,
                por_prioridad: tareasPorPrioridad,
                por_area: tareasPorArea,
                actividad_reciente: tareasRecientes,
                progreso_areas: progresoAreas,
                usuarios_activos: usuariosMasActivos
            }
        });

    } catch (error) {
        console.error('Error al obtener estadísticas:', error);
        res.status(500).json({ success: false, message: 'Error al obtener las estadísticas', error: error.message });
    }
};