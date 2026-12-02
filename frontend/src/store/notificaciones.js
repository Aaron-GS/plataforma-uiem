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
            // Evitar duplicados por ID
            const existe = this.notificaciones.find(n => n.id === notificacion.id);
            if (!existe) {
                this.notificaciones.unshift({
                    ...notificacion,
                    leida: notificacion.leida || false
                });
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
                socket.off('nueva_notificacion'); 
                socket.on('nueva_notificacion', (notificacion) => {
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