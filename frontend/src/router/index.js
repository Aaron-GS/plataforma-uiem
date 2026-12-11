// frontend/src/router/index.js
import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../store/auth';

// Importar vistas
import Login from '../views/Login.vue';
import Dashboard from '../views/Dashboard.vue';
import Tareas from '../views/Tareas.vue';
import MisTareas from '../views/MisTareas.vue';
import DetalleTarea from '../views/DetalleTarea.vue';
import Calendario from '../views/Calendario.vue';
import TareasCompletadas from '../views/TareasCompletadas.vue';
import AdminUsuarios from '../views/AdminUsuarios.vue';
import AdminAreas from '../views/AdminAreas.vue'; // ✅ NUEVO IMPORT
import AdminConfiguracion from '../views/AdminConfiguracion.vue';
import AdminHistorial from '../views/AdminHistorial.vue'; // ✅ NUEVO IMPORT

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: Login,
    meta: { public: true }
  },
  {
    path: '/',
    redirect: '/mis-tareas'
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: Dashboard,
    meta: { requiresAuth: true }
  },
  {
    path: '/tareas',
    name: 'Tareas',
    component: Tareas,
    meta: { requiresAuth: true }
  },
  {
    path: '/mis-tareas',
    name: 'MisTareas',
    component: MisTareas,
    meta: { requiresAuth: true }
  },
  {
    path: '/tareas/:id',
    name: 'DetalleTarea',
    component: DetalleTarea,
    meta: { requiresAuth: true }
  },
  {
    path: '/calendario',
    name: 'Calendario',
    component: Calendario,
    meta: { requiresAuth: true, requiresSuperAdmin: true }
  },
  {
    path: '/completadas',
    name: 'TareasCompletadas',
    component: TareasCompletadas,
    meta: { requiresAuth: true }
  },
  {
    path: '/admin/usuarios',
    name: 'AdminUsuarios',
    component: AdminUsuarios,
    meta: { requiresAuth: true, requiresSuperAdmin: true }
  },
  // ✅ NUEVA RUTA
  {
    path: '/admin/areas',
    name: 'AdminAreas',
    component: AdminAreas,
    meta: { requiresAuth: true, requiresSuperAdmin: true }
  },
  {
  path: '/admin/configuracion',
  name: 'AdminConfiguracion',
  component: AdminConfiguracion,
  meta: { requiresAuth: true, requiresSuperAdmin: true }
},
{
  path: '/admin/historial',
  name: 'AdminHistorial',
  component: AdminHistorial,
  meta: { requiresAuth: true, requiresSuperAdmin: true }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

router.beforeEach((to, from, next) => {
  const authStore = useAuthStore();
  
  if (to.meta.public) {
    if (authStore.isAuthenticated && to.path === '/login') {
      next('/mis-tareas');
    } else {
      next();
    }
    return;
  }

  if (!authStore.isAuthenticated) {
    next('/login');
    return;
  }

  if (to.meta.requiresSuperAdmin && !authStore.isSuperAdmin) {
    next('/mis-tareas');
    return;
  }

  next();
});

export default router;