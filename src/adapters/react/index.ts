// Hook exports
export { 
  useHybridTracking, 
  usePlatformTracking, 
  useRouteTracking 
} from './hooks';
export type { 
  UseHybridTrackingOptions, 
  TrackingHookReturn 
} from './hooks';

// Provider exports
export { 
  TrackingProvider, 
  useTracking, 
  withTracking, 
  TrackEvent, 
  TrackConversion, 
  TrackingDebug 
} from './provider';

// Re-export core types for convenience
export type {
  TrackingConfig,
  TrackingSource,
  TrackingEvent,
  ConversionEvent,
  DetectionResult,
  DebugInfo
} from '../../core/types';