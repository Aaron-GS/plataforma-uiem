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
                // ✅ Normalizamos los datos que vienen de la BD
                this.notificaciones = res.data.data.map(n => ({
                    ...n,
                    leida: n.leida || false
                }));
            } catch (error) {
                console.error('Error al cargar notificaciones', error);
            }
        },

        agregarNotificacion(notificacion) {
            // Evitar duplicados
            const existe = this.notificaciones.find(n => n.id === notificacion.id);
            if (!existe) {
                // ✅ Normalizamos los datos que llegan por Socket
                const nuevaNoti = {
                    ...notificacion,
                    id: notificacion.id || Date.now(), // Si el socket no manda ID, generamos uno
                    leida: false
                };
                this.notificaciones.unshift(nuevaNoti);
            }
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
                socket.off('nueva_notificacion'); // Limpiar listeners previos
                socket.on('nueva_notificacion', (notificacion) => {
                    console.log('🔔 Notificación recibida en tiempo real:', notificacion);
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