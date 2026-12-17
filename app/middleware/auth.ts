export default defineNuxtRouteMiddleware((to) => requireLogin(to));
