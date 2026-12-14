export default defineNuxtRouteMiddleware(() => {
  if (import.meta.server) return;
  return requireLogin();
});
