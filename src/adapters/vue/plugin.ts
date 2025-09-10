import type { App, Plugin } from 'vue';
import { HybridTracker } from '../../core/tracker';
import type { TrackingConfig } from '../../core/types';
import { HybridTrackingKey } from './composables';

export interface HybridTrackingPluginOptions extends TrackingConfig {
  installGlobalProperties?: boolean;
}

export const HybridTrackingPlugin: Plugin = {
  install(app: App, options: HybridTrackingPluginOptions) {
    if (!options?.apiEndpoint) {
      throw new Error('HybridTrackingPlugin requires apiEndpoint option');
    }

    // Create tracker instance
    const tracker = new HybridTracker(options);

    // Provide tracker instance for composables
    app.provide(HybridTrackingKey, tracker);

    // Install global properties if requested
    if (options.installGlobalProperties !== false) {
      const globalProperties = app.config.globalProperties;

      globalProperties.$trackEvent = (eventType: string, eventData?: Record<string, any>) => {
        return tracker.trackEvent(eventType, eventData);
      };

      globalProperties.$trackPageView = (page?: string) => {
        return tracker.trackPageView(page);
      };

      globalProperties.$trackConversion = (conversionType: string, value?: number, eventData?: Record<string, any>) => {
        return tracker.trackConversion(conversionType, value, eventData);
      };

      globalProperties.$setUserId = (userId: string | null) => {
        tracker.setUserId(userId);
      };

      globalProperties.$getUserId = () => {
        return tracker.getUserId();
      };

      globalProperties.$getSessionId = () => {
        return tracker.getSessionId();
      };

      globalProperties.$getTrackingSource = () => {
        return tracker.getTrackingSource();
      };

      globalProperties.$getPlatformInfo = () => {
        return tracker.getPlatformInfo();
      };

      globalProperties.$clearSession = () => {
        tracker.clearSession();
      };

      globalProperties.$getDebugInfo = () => {
        return tracker.getDebugInfo();
      };
    }

    // Vue Router integration
    if (options.enableAutoTracking !== false) {
      app.mixin({
        mounted() {
          const router = this.$router;
          if (router) {
            // Track route changes
            const unwatch = router.afterEach((to: any) => {
              tracker.trackPageView(to.path);
            });

            // Cleanup on unmount
            this.$options.beforeUnmount = this.$options.beforeUnmount || [];
            this.$options.beforeUnmount.push(unwatch);
          }
        }
      });
    }

    // Store tracker instance on app for debugging
    app.config.globalProperties.$hybridTracker = tracker;
  }
};

// Vue 2 compatibility
export function createHybridTrackingPlugin(options: HybridTrackingPluginOptions) {
  return {
    install(Vue: any) {
      const tracker = new HybridTracker(options);

      // Vue 2 prototype installation
      Vue.prototype.$trackEvent = (eventType: string, eventData?: Record<string, any>) => {
        return tracker.trackEvent(eventType, eventData);
      };

      Vue.prototype.$trackPageView = (page?: string) => {
        return tracker.trackPageView(page);
      };

      Vue.prototype.$trackConversion = (conversionType: string, value?: number, eventData?: Record<string, any>) => {
        return tracker.trackConversion(conversionType, value, eventData);
      };

      Vue.prototype.$setUserId = (userId: string | null) => {
        tracker.setUserId(userId);
      };

      Vue.prototype.$getUserId = () => {
        return tracker.getUserId();
      };

      Vue.prototype.$getSessionId = () => {
        return tracker.getSessionId();
      };

      Vue.prototype.$getTrackingSource = () => {
        return tracker.getTrackingSource();
      };

      Vue.prototype.$getPlatformInfo = () => {
        return tracker.getPlatformInfo();
      };

      Vue.prototype.$clearSession = () => {
        tracker.clearSession();
      };

      Vue.prototype.$getDebugInfo = () => {
        return tracker.getDebugInfo();
      };

      Vue.prototype.$hybridTracker = tracker;

      // Vue Router integration for Vue 2
      Vue.mixin({
        mounted() {
          const router = this.$router;
          if (router && options.enableAutoTracking !== false) {
            router.afterEach((to: any) => {
              tracker.trackPageView(to.path);
            });
          }
        }
      });
    }
  };
}

// Type declarations for global properties
declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $trackEvent: (eventType: string, eventData?: Record<string, any>) => Promise<boolean>;
    $trackPageView: (page?: string) => Promise<boolean>;
    $trackConversion: (conversionType: string, value?: number, eventData?: Record<string, any>) => Promise<boolean>;
    $setUserId: (userId: string | null) => void;
    $getUserId: () => string | null;
    $getSessionId: () => string;
    $getTrackingSource: () => any;
    $getPlatformInfo: () => any;
    $clearSession: () => void;
    $getDebugInfo: () => any;
    $hybridTracker: HybridTracker;
  }
}

export default HybridTrackingPlugin;