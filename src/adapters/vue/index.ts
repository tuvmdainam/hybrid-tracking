// Composables exports
export {
  useHybridTracking,
  usePlatformTracking,
  useRouteTracking,
  useTrackEvent,
  useTrackConversion,
  HybridTrackingKey
} from './composables';
export type {
  UseHybridTrackingOptions,
  TrackingComposableReturn
} from './composables';

// Plugin exports
export {
  HybridTrackingPlugin,
  createHybridTrackingPlugin
} from './plugin';
export type {
  HybridTrackingPluginOptions
} from './plugin';

// Default export for convenience
import { HybridTrackingPlugin } from './plugin';
export default HybridTrackingPlugin;

// Re-export core types for convenience
export type {
  TrackingConfig,
  TrackingSource,
  TrackingEvent,
  ConversionEvent,
  DetectionResult,
  DebugInfo
} from '../../core/types';