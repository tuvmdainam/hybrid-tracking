import React, { createContext, useContext, useEffect, ReactNode } from 'react';
import { useHybridTracking, UseHybridTrackingOptions, TrackingHookReturn } from './hooks';

interface TrackingProviderProps extends UseHybridTrackingOptions {
  children: ReactNode;
}

const TrackingContext = createContext<TrackingHookReturn | null>(null);

export function TrackingProvider({ children, ...options }: TrackingProviderProps) {
  const tracking = useHybridTracking(options);

  // Track Next.js route changes
  useEffect(() => {
    if (typeof window !== 'undefined' && (window as any).next) {
      const router = (window as any).next.router;
      if (router) {
        const handleRouteChange = (url: string) => {
          tracking.trackPageView(url);
        };

        router.events.on('routeChangeComplete', handleRouteChange);
        return () => {
          router.events.off('routeChangeComplete', handleRouteChange);
        };
      }
    }
  }, [tracking]);

  return (
    <TrackingContext.Provider value={tracking}>
      {children}
    </TrackingContext.Provider>
  );
}

export function useTracking(): TrackingHookReturn {
  const context = useContext(TrackingContext);
  if (!context) {
    throw new Error('useTracking must be used within a TrackingProvider');
  }
  return context;
}

// HOC for tracking
export function withTracking<P extends object>(
  WrappedComponent: React.ComponentType<P>
) {
  return function WithTrackingComponent(props: P) {
    const tracking = useTracking();
    
    return <WrappedComponent {...props} tracking={tracking} />;
  };
}

// Component for declarative event tracking
interface TrackEventProps {
  eventType: string;
  eventData?: Record<string, any>;
  trigger?: 'mount' | 'unmount' | 'click';
  children?: ReactNode;
  onClick?: () => void;
}

export function TrackEvent({ 
  eventType, 
  eventData, 
  trigger = 'mount', 
  children, 
  onClick 
}: TrackEventProps) {
  const { trackEvent } = useTracking();

  useEffect(() => {
    if (trigger === 'mount') {
      trackEvent(eventType, eventData);
    }
    
    return () => {
      if (trigger === 'unmount') {
        trackEvent(`${eventType}_unmount`, eventData);
      }
    };
  }, [eventType, eventData, trigger, trackEvent]);

  const handleClick = () => {
    if (trigger === 'click') {
      trackEvent(eventType, eventData);
    }
    onClick?.();
  };

  if (trigger === 'click' && children) {
    return <div onClick={handleClick}>{children}</div>;
  }

  return children ? <>{children}</> : null;
}

// Component for conversion tracking
interface TrackConversionProps {
  conversionType: string;
  value?: number;
  eventData?: Record<string, any>;
  trigger?: 'mount' | 'unmount' | 'click';
  children?: ReactNode;
  onClick?: () => void;
}

export function TrackConversion({ 
  conversionType, 
  value, 
  eventData, 
  trigger = 'mount', 
  children, 
  onClick 
}: TrackConversionProps) {
  const { trackConversion } = useTracking();

  useEffect(() => {
    if (trigger === 'mount') {
      trackConversion(conversionType, value, eventData);
    }
    
    return () => {
      if (trigger === 'unmount') {
        trackConversion(`${conversionType}_cancel`, value, eventData);
      }
    };
  }, [conversionType, value, eventData, trigger, trackConversion]);

  const handleClick = () => {
    if (trigger === 'click') {
      trackConversion(conversionType, value, eventData);
    }
    onClick?.();
  };

  if (trigger === 'click' && children) {
    return <div onClick={handleClick}>{children}</div>;
  }

  return children ? <>{children}</> : null;
}

// Debug component
export function TrackingDebug() {
  const { getTrackingSource, getDebugInfo, getPlatformInfo, getSessionId, getUserId } = useTracking();
  
  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  const source = getTrackingSource();
  const debugInfo = getDebugInfo();
  const platformInfo = getPlatformInfo();
  const sessionId = getSessionId();
  const userId = getUserId();

  return (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      right: 0, 
      background: 'rgba(0,0,0,0.8)', 
      color: 'white', 
      padding: '10px',
      fontSize: '12px',
      zIndex: 9999,
      maxWidth: '300px'
    }}>
      <h4>Hybrid Tracking Debug</h4>
      <p><strong>Session:</strong> {sessionId}</p>
      <p><strong>User:</strong> {userId || 'Anonymous'}</p>
      <p><strong>Source:</strong> {source.utm_source}</p>
      <p><strong>Method:</strong> {source.detection_method}</p>
      <p><strong>Platform:</strong> {platformInfo?.platform}</p>
      {debugInfo && (
        <details>
          <summary>Debug Info</summary>
          <pre>{JSON.stringify(debugInfo, null, 2)}</pre>
        </details>
      )}
    </div>
  );
}