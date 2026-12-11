// backend/src/controllers/areaController.js
const { Area, TareaArea } = require('../models'); // ✅ Agregamos TareaArea

// Obtener todas las áreas
exports.obtenerAreas = async (req, res) => {
    try {
        const areas = await Area.findAll({
            where: { activo: true },
            order: [['nombre', 'ASC']]
        });

        res.json({
            success: true,
            data: areas
        });
    } catch (error) {
        console.error('Error al obtener áreas:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener las áreas',
            error: error.message
        });
    }
};

// Obtener una área por ID
exports.obtenerAreaPorId = async (req, res) => {
    try {
        const { id } = req.params;
        const area = await Area.findByPk(id);

        if (!area) {
            return res.status(404).json({
                success: false,
                message: 'Área no encontrada'
            });
        }

        res.json({
            success: true,
            data: area
        });
    } catch (error) {
        console.error('Error al obtener área:', error);
        res.status(500).json({
            success: false,
            message: 'Error al obtener el área',
            error: error.message
        });
    }
};

// Crear una nueva área (solo superadmin)
exports.crearArea = async (req, res) => {
    try {
        const { nombre, categoria } = req.body;

        // Verificar si ya existe
        const existe = await Area.findOne({ where: { nombre } });
        if (existe) {
            return res.status(400).json({
                success: false,
                message: 'Ya existe un área con ese nombre'
            });
        }

        const area = await Area.create({
            nombre,
            categoria: categoria || 'General'
        });

        res.status(201).json({
            success: true,
            data: area,
            message: 'Área creada exitosamente'
        });
    } catch (error) {
        console.error('Error al crear área:', error);
        res.status(500).json({
            success: false,
            message: 'Error al crear el área',
            error: error.message
        });
    }
};

// Actualizar área (solo superadmin)
exports.actualizarArea = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, categoria, activo } = req.body;

        const area = await Area.findByPk(id);
        if (!area) {
            return res.status(404).json({
                success: false,
                message: 'Área no encontrada'
            });
        }

        await area.update({ nombre, categoria, activo });

        res.json({
            success: true,
            data: area,
            message: 'Área actualizada exitosamente'
        });
    } catch (error) {
        console.error('Error al actualizar área:', error);
        res.status(500).json({
            success: false,
            message: 'Error al actualizar el área',
            error: error.message
        });
    }
};

// ✅ NUEVO: Eliminar (Desactivar) Área (solo superadmin)
exports.eliminarArea = async (req, res) => {
    try {
        const { id } = req.params;
        const area = await Area.findByPk(id);
        
        if (!area) {
            return res.status(404).json({ success: false, message: 'Área no encontrada' });
        }

        // Verificamos si hay tareas asignadas a esta área
        const tareasAsignadas = await TareaArea.count({ where: { area_id: id } });
        
        if (tareasAsignadas > 0) {
            return res.status(400).json({ 
                success: false, 
                message: 'No se puede eliminar el área porque tiene tareas asignadas. Primero elimina o reasigna esas tareas.' 
            });
        }

        // En lugar de borrar físicamente, la desactivamos (soft delete)
        await area.update({ activo: false });
        
        res.json({ success: true, message: 'Área eliminada correctamente' });
    } catch (error) {
        console.error('Error al eliminar área:', error);
        res.status(500).json({ success: false, message: 'Error al eliminar el área', error: error.message });
    }
};