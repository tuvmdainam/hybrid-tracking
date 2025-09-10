import { HybridTrackingPlugin } from '@yourcompany/hybrid-tracking/vue';

export default defineNuxtPlugin((nuxtApp) => {
  const config = useRuntimeConfig();
  
  nuxtApp.vueApp.use(HybridTrackingPlugin, {
    apiEndpoint: config.public.trackingApiEndpoint,
    debug: process.dev,
    enableAutoTracking: true,
    installGlobalProperties: true
  });
});