export interface TrackingConfig {
  apiEndpoint: string;
  debug?: boolean;
  sessionTimeout?: number;
  enableAutoTracking?: boolean;
  customHeaders?: Record<string, string>;
  retryAttempts?: number;
  retryDelay?: number;
  userId?: string | null;
}

export interface TrackingSource {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  fbclid?: string | null;
  gclid?: string | null;
  zarsrc?: string | null;
  zatype?: string | null;
  igshid?: string | null;
  ttclid?: string | null;
  tracking_type: 'utm' | 'platform_detection' | 'browser_detection' | 'referrer_detection' | 'direct';
  detection_method: string;
  raw_referrer?: string;
  user_agent_snippet?: string;
}

export interface TrackingEvent {
  sessionId: string;
  userId?: string | null;
  page: string;
  eventType: string;
  eventData?: Record<string, any>;
  timestamp: string;
  url: string;
  user_agent: string;
}

export interface ConversionEvent {
  sessionId: string;
  conversionType: string;
  conversionValue?: number;
  page: string;
  eventData?: Record<string, any>;
  timestamp: string;
}

export interface DetectionResult {
  source: TrackingSource;
  confidence: number;
  debugInfo?: DebugInfo;
}

export interface DebugInfo {
  url: string;
  parsedParams: Record<string, string>;
  userAgent: string;
  referrer: string;
  detectionSteps: DetectionStep[];
}

export interface DetectionStep {
  step: number;
  method: string;
  result: any;
  success: boolean;
  priority: number;
}

export interface TrackingRequest {
  // UTM & Platform Detection
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_term?: string;
  utm_content?: string;
  fbclid?: string;
  gclid?: string;
  zarsrc?: string;
  zatype?: string;
  igshid?: string;
  ttclid?: string;
  tracking_type: string;
  detection_method: string;
  raw_referrer?: string;
  user_agent_snippet?: string;
  
  // Event Data
  sessionId: string;
  userId?: string;
  page: string;
  eventType: string;
  eventData?: Record<string, any>;
  timestamp: string;
  url: string;
  user_agent: string;
}

export interface TrackingResponse {
  success: boolean;
  trackingId?: string;
  detectionInfo?: {
    source: string;
    method: string;
    type: string;
  };
  error?: string;
}

export interface ConversionRequest {
  sessionId: string;
  conversionType: string;
  conversionValue?: number;
  page: string;
  eventData?: Record<string, any>;
  timestamp: string;
}

export type PlatformType = 
  | 'facebook' 
  | 'zalo' 
  | 'google' 
  | 'instagram' 
  | 'tiktok' 
  | 'youtube'
  | 'linkedin'
  | 'twitter'
  | 'direct'
  | 'unknown';

export type DetectionMethod =
  | 'utm_parameters'
  | 'fbclid_parameter'
  | 'gclid_parameter'
  | 'zarsrc_parameter'
  | 'igshid_parameter'
  | 'ttclid_parameter'
  | 'facebook_user_agent'
  | 'zalo_user_agent'
  | 'facebook_referrer'
  | 'zalo_referrer'
  | 'google_referrer'
  | 'instagram_referrer'
  | 'tiktok_referrer'
  | 'youtube_referrer'
  | 'linkedin_referrer'
  | 'twitter_referrer'
  | 'direct_traffic'
  | 'unknown_referrer';

export interface StorageInterface {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  clear(): void;
}

export interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  exponentialFactor: number;
}

export interface ApiEndpointConfig {
  tracking: string;
  conversion: string;
  debug?: string;
}

export interface HybridTrackerInterface {
  trackEvent(eventType: string, eventData?: Record<string, any>): Promise<boolean>;
  trackPageView(page?: string): Promise<boolean>;
  trackConversion(conversionType: string, value?: number, eventData?: Record<string, any>): Promise<boolean>;
  setUserId(userId: string | null): void;
  getUserId(): string | null;
  getSessionId(): string;
  clearSession(): void;
  getTrackingSource(): TrackingSource;
  getDebugInfo(): DebugInfo | null;
}