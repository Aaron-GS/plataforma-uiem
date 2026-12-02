// frontend/src/store/notificaciones.js
import { defineStore } from 'pinia';
import { getSocket } from '../services/socket';
import api from '../services/api';

export const useNotificacionesStore = defineStore('notificaciones', {
    state: () => ({
        notificaciones: []
    }),

    getters: {
        totalNoLeidas: (state) => state.notificaciones.filter(n => !n.leida).length
    },

    actions: {
        async cargarNotificaciones() {
            try {
                const res = await api.get('/notificaciones');
                this.notificaciones = res.data.data;
            } catch (error) {
                console.error('Error al cargar notificaciones', error);
            }
        },

        agregarNotificacion(notificacion) {
            // ✅ FORZAMOS LA REACTIVIDAD creando un nuevo array
            const nuevasNotificaciones = [
                { 
                    ...notificacion, 
                    // Si el socket no manda un ID (porque no se guardó en BD), le ponemos uno temporal
                    id: notificacion.id || Date.now(), 
                    leida: false 
                },
                ...this.notificaciones
            ];
            
            // Asignamos el nuevo array al estado
            this.notificaciones = nuevasNotificaciones;
        },

        async marcarTodasComoLeidas() {
            try {
                await api.put('/notificaciones/leer-todas');
                this.notificaciones.forEach(n => n.leida = true);
            } catch (error) {
                console.error('Error al marcar leídas', error);
            }
        },

        iniciarEscucha() {
            const socket = getSocket();
            if (socket) {
                // Removemos cualquier escucha previa para evitar duplicados
                socket.off('nueva_notificacion'); 
                
                socket.on('nueva_notificacion', (notificacion) => {
                    console.log('🔔 ¡Notificación recibida en tiempo real!', notificacion);
                    this.agregarNotificacion(notificacion);
                });
            }
        },

        limpiar() {
            this.notificaciones = [];
            const socket = getSocket();
            if (socket) socket.off('nueva_notificacion');
        }
    }
});