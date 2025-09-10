export default defineNuxtConfig({
  devtools: { enabled: true },
  plugins: ['~/plugins/hybrid-tracking.client.ts'],
  runtimeConfig: {
    public: {
      trackingApiEndpoint: process.env.TRACKING_API_ENDPOINT || 'https://api.yoursite.com/api/tracking'
    }
  }
});