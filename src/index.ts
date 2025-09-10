// Core exports
export { HybridTracker } from './core/tracker';
export { TrafficSourceDetector } from './core/detector';
export { TrackingStorage } from './core/storage';

// Type exports
export type {
  TrackingConfig,
  TrackingSource,
  TrackingEvent,
  ConversionEvent,
  DetectionResult,
  DebugInfo,
  DetectionStep,
  TrackingRequest,
  TrackingResponse,
  ConversionRequest,
  PlatformType,
  DetectionMethod,
  StorageInterface,
  RetryConfig,
  ApiEndpointConfig,
  HybridTrackerInterface
} from './core/types';

// Utility exports
export * from './utils/url';
export * from './utils/browser';
export * from './utils/api';

// Default export
import { HybridTracker } from './core/tracker';
export default HybridTracker;