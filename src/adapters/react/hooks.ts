import { useEffect, useCallback, useRef, useState } from 'react';
import { HybridTracker } from '../../core/tracker';
import type { TrackingConfig, TrackingSource, DebugInfo } from '../../core/types';

export interface UseHybridTrackingOptions extends Omit<TrackingConfig, 'apiEndpoint'> {
  apiEndpoint: string;
  userId?: string | null;
}

export interface TrackingHookReturn {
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
  isInitialized: boolean;
}

export function useHybridTracking(options: UseHybridTrackingOptions): TrackingHookReturn {
  const trackerRef = useRef<HybridTracker | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize tracker
  useEffect(() => {
    if (!trackerRef.current) {
      trackerRef.current = new HybridTracker(options);
      setIsInitialized(true);
    }
  }, []);

  // Update userId when it changes
  useEffect(() => {
    if (trackerRef.current && options.userId !== undefined) {
      trackerRef.current.setUserId(options.userId);
    }
  }, [options.userId]);

  const trackEvent = useCallback(async (eventType: string, eventData?: Record<string, any>) => {
    if (!trackerRef.current) return false;
    return trackerRef.current.trackEvent(eventType, eventData);
  }, []);

  const trackPageView = useCallback(async (page?: string) => {
    if (!trackerRef.current) return false;
    return trackerRef.current.trackPageView(page);
  }, []);

  const trackConversion = useCallback(async (conversionType: string, value?: number, eventData?: Record<string, any>) => {
    if (!trackerRef.current) return false;
    return trackerRef.current.trackConversion(conversionType, value, eventData);
  }, []);

  const setUserId = useCallback((userId: string | null) => {
    if (!trackerRef.current) return;
    trackerRef.current.setUserId(userId);
  }, []);

  const getUserId = useCallback(() => {
    if (!trackerRef.current) return null;
    return trackerRef.current.getUserId();
  }, []);

  const getSessionId = useCallback(() => {
    if (!trackerRef.current) return '';
    return trackerRef.current.getSessionId();
  }, []);

  const clearSession = useCallback(() => {
    if (!trackerRef.current) return;
    trackerRef.current.clearSession();
  }, []);

  const getTrackingSource = useCallback(() => {
    if (!trackerRef.current) {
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
    return trackerRef.current.getTrackingSource();
  }, []);

  const getDebugInfo = useCallback(() => {
    if (!trackerRef.current) return null;
    return trackerRef.current.getDebugInfo();
  }, []);

  const getPlatformInfo = useCallback(() => {
    if (!trackerRef.current) return null;
    return trackerRef.current.getPlatformInfo();
  }, []);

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
    isInitialized
  };
}

// Hook for platform-specific tracking
export function usePlatformTracking(options: UseHybridTrackingOptions) {
  const tracking = useHybridTracking(options);
  const platformInfo = tracking.getPlatformInfo();

  const trackFacebookEvent = useCallback(async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo?.isFacebook) {
      return tracking.trackEvent(`facebook_${eventType}`, eventData);
    }
    return false;
  }, [tracking, platformInfo]);

  const trackZaloEvent = useCallback(async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo?.isZalo) {
      return tracking.trackEvent(`zalo_${eventType}`, eventData);
    }
    return false;
  }, [tracking, platformInfo]);

  const trackGoogleEvent = useCallback(async (eventType: string, eventData?: Record<string, any>) => {
    if (platformInfo?.isGoogle) {
      return tracking.trackEvent(`google_${eventType}`, eventData);
    }
    return false;
  }, [tracking, platformInfo]);

  return {
    ...tracking,
    platformInfo,
    trackFacebookEvent,
    trackZaloEvent,
    trackGoogleEvent
  };
}

// Route tracking hook for Next.js router
export function useRouteTracking(options: UseHybridTrackingOptions) {
  const tracking = useHybridTracking(options);
  const previousPathRef = useRef<string>('');

  useEffect(() => {
    const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
    
    if (currentPath !== previousPathRef.current) {
      if (previousPathRef.current !== '') {
        // Not the initial load, track route change
        tracking.trackPageView(currentPath);
      }
      previousPathRef.current = currentPath;
    }
  });

  const trackRouteChange = useCallback((newRoute: string) => {
    if (newRoute !== previousPathRef.current) {
      tracking.trackPageView(newRoute);
      previousPathRef.current = newRoute;
    }
  }, [tracking]);

  return {
    ...tracking,
    trackRouteChange
  };
}