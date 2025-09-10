import { ref, onMounted, onUnmounted, computed, inject, type Ref } from 'vue';
import { HybridTracker } from '../../core/tracker';
import type { TrackingConfig, TrackingSource, DebugInfo } from '../../core/types';

export interface UseHybridTrackingOptions extends Omit<TrackingConfig, 'apiEndpoint'> {
  apiEndpoint: string;
  userId?: string | null;
}

export interface TrackingComposableReturn {
  trackEvent: (eventType: string, eventData?: Record<string, any>) => Promise<boolean>;
  trackPageView: (page?: string) => Promise<boolean>;
  trackConversion: (conversionType: string, value?: number, eventData?: Record<string, any>) => Promise<boolean>;
  setUserId: (userId: string | null) => void;
  getUserId: () => string | null;
  getSessionId: () => string;
  clearSession: () => void;
  getTrackingSource: () => TrackingSource;
  getDebugInfo: () => DebugInfo | null;
  getPlatformInfo: () => any;
  isInitialized: Readonly<Ref<boolean>>;
  trackingSource: Readonly<Ref<TrackingSource | null>>;
  sessionId: Readonly<Ref<string>>;
}

// Injection key for the plugin
export const HybridTrackingKey = Symbol('HybridTracking');

export function useHybridTracking(options?: UseHybridTrackingOptions): TrackingComposableReturn {
  const tracker = ref<HybridTracker | null>(null);
  const isInitialized = ref(false);
  const trackingSource = ref<TrackingSource | null>(null);
  const sessionId = ref('');

  // Try to get global instance from plugin first
  const pluginInstance = inject<HybridTracker | null>(HybridTrackingKey, null);
  
  onMounted(() => {
    if (pluginInstance) {
      tracker.value = pluginInstance;
    } else if (options) {
      tracker.value = new HybridTracker(options);
    } else {
      throw new Error('useHybridTracking requires options or HybridTracking plugin to be installed');
    }

    isInitialized.value = true;
    trackingSource.value = tracker.value.getTrackingSource();
    sessionId.value = tracker.value.getSessionId();
  });

  const trackEvent = async (eventType: string, eventData?: Record<string, any>) => {
    if (!tracker.value) return false;
    return tracker.value.trackEvent(eventType, eventData);
  };

  const trackPageView = async (page?: string) => {
    if (!tracker.value) return false;
    return tracker.value.trackPageView(page);
  };

  const trackConversion = async (conversionType: string, value?: number, eventData?: Record<string, any>) => {
    if (!tracker.value) return false;
    return tracker.value.trackConversion(conversionType, value, eventData);
  };

  const setUserId = (userId: string | null) => {
    if (!tracker.value) return;
    tracker.value.setUserId(userId);
  };

  const getUserId = () => {
    if (!tracker.value) return null;
    return tracker.value.getUserId();
  };

  const getSessionId = () => {
    if (!tracker.value) return '';
    return tracker.value.getSessionId();
  };

  const clearSession = () => {
    if (!tracker.value) return;
    tracker.value.clearSession();
    sessionId.value = tracker.value.getSessionId();
  };

  const getTrackingSource = () => {
    if (!tracker.value) {
      return {
        utm_source: 'direct',
        utm_medium: 'none',
        utm_campaign: null,
        utm_term: null,
        utm_content: null,
        tracking_type: 'direct' as const,
        detection_method: 'direct_traffic'
      };
    }
    return tracker.value.getTrackingSource();
  };

  const getDebugInfo = () => {
    if (!tracker.value) return null;
    return tracker.value.getDebugInfo();
  };

  const getPlatformInfo = () => {
    if (!tracker.value) return null;
    return tracker.value.getPlatformInfo();
  };

  return {
    trackEvent,
    trackPageView,
    trackConversion,
    setUserId,
    getUserId,
    getSessionId,
    clearSession,
    getTrackingSource,
    getDebugInfo,
    getPlatformInfo,
    isInitialized,
    trackingSource,
    sessionId
  };
}

// Platform-specific composable
export function usePlatformTracking(options?: UseHybridTrackingOptions) {
  const tracking = useHybridTracking(options);
  
  const platformInfo = computed(() => tracking.getPlatformInfo());

  const trackFacebookEvent = async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo.value?.isFacebook) {
      return tracking.trackEvent(`facebook_${eventType}`, eventData);
    }
    return false;
  };

  const trackZaloEvent = async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo.value?.isZalo) {
      return tracking.trackEvent(`zalo_${eventType}`, eventData);
    }
    return false;
  };

  const trackGoogleEvent = async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo.value?.isGoogle) {
      return tracking.trackEvent(`google_${eventType}`, eventData);
    }
    return false;
  };

  return {
    ...tracking,
    platformInfo,
    trackFacebookEvent,
    trackZaloEvent,
    trackGoogleEvent
  };
}

// Route tracking composable for Vue Router
export function useRouteTracking(options?: UseHybridTrackingOptions) {
  const tracking = useHybridTracking(options);
  let previousPath = '';

  onMounted(() => {
    // Track route changes
    if (typeof window !== 'undefined') {
      const currentPath = window.location.pathname;
      if (currentPath !== previousPath) {
        if (previousPath !== '') {
          tracking.trackPageView(currentPath);
        }
        previousPath = currentPath;
      }
    }
  });

  const trackRouteChange = (newRoute: string) => {
    if (newRoute !== previousPath) {
      tracking.trackPageView(newRoute);
      previousPath = newRoute;
    }
  };

  return {
    ...tracking,
    trackRouteChange
  };
}

// Event tracking composable for declarative usage
export function useTrackEvent(
  eventType: string, 
  eventData?: Record<string, any>, 
  trigger: 'mount' | 'unmount' | 'manual' = 'mount'
) {
  const { trackEvent } = useHybridTracking();

  const fireEvent = () => trackEvent(eventType, eventData);

  onMounted(() => {
    if (trigger === 'mount') {
      fireEvent();
    }
  });

  onUnmounted(() => {
    if (trigger === 'unmount') {
      trackEvent(`${eventType}_unmount`, eventData);
    }
  });

  return { fireEvent };
}

// Conversion tracking composable
export function useTrackConversion(
  conversionType: string, 
  value?: number, 
  eventData?: Record<string, any>, 
  trigger: 'mount' | 'unmount' | 'manual' = 'mount'
) {
  const { trackConversion } = useHybridTracking();

  const fireConversion = () => trackConversion(conversionType, value, eventData);

  onMounted(() => {
    if (trigger === 'mount') {
      fireConversion();
    }
  });

  onUnmounted(() => {
    if (trigger === 'unmount') {
      trackConversion(`${conversionType}_cancel`, value, eventData);
    }
  });

  return { fireConversion };
}