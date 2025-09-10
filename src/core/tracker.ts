import type { 
  TrackingConfig, 
  TrackingSource, 
  TrackingEvent, 
  ConversionEvent, 
  HybridTrackerInterface, 
  DebugInfo,
  TrackingRequest,
  TrackingResponse,
  ConversionRequest
} from './types';
import { TrafficSourceDetector } from './detector';
import { TrackingStorage } from './storage';
import { ApiClient, buildTrackingPayload } from '../utils/api';
import { getCurrentUrl, getReferrer } from '../utils/url';
import { getUserAgent } from '../utils/browser';

export class HybridTracker implements HybridTrackerInterface {
  private config: TrackingConfig;
  private detector: TrafficSourceDetector;
  private storage: TrackingStorage;
  private apiClient: ApiClient;
  private trackingSource: TrackingSource | null = null;
  private isInitialized = false;

  constructor(config: TrackingConfig) {
    this.config = {
      sessionTimeout: 30 * 60 * 1000, // 30 minutes
      enableAutoTracking: true,
      retryAttempts: 3,
      retryDelay: 1000,
      debug: false,
      ...config
    };

    this.detector = new TrafficSourceDetector(this.config.debug);
    this.storage = TrackingStorage.getInstance(undefined, this.config.sessionTimeout);
    this.apiClient = new ApiClient(this.config);

    this.initialize();
  }

  private async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Detect traffic source
      const detectionResult = this.detector.detectTrafficSource();
      this.trackingSource = detectionResult.source;
      
      // Store tracking source
      this.storage.setTrackingSource(this.trackingSource);
      this.storage.setFirstVisit(Date.now());

      // Set user ID if provided in config
      if (this.config.userId) {
        this.setUserId(this.config.userId);
      }

      if (this.config.debug) {
        console.log('[HybridTracker] Initialized with tracking source:', this.trackingSource);
        console.log('[HybridTracker] Detection confidence:', detectionResult.confidence);
        if (detectionResult.debugInfo) {
          console.log('[HybridTracker] Debug info:', detectionResult.debugInfo);
        }
      }

      // Setup auto-tracking if enabled
      if (this.config.enableAutoTracking) {
        this.setupAutoTracking();
      }

      // Track initial page view
      await this.trackPageView();

      this.isInitialized = true;
    } catch (error) {
      console.error('[HybridTracker] Initialization failed:', error);
    }
  }

  async trackEvent(eventType: string, eventData?: Record<string, any>): Promise<boolean> {
    try {
      const sessionId = this.storage.getSessionId();
      const userId = this.storage.getUserId();
      const source = this.getTrackingSource();

      const event: TrackingEvent = {
        sessionId,
        userId,
        page: this.getCurrentPage(),
        eventType,
        eventData,
        timestamp: new Date().toISOString(),
        url: getCurrentUrl(),
        user_agent: getUserAgent()
      };

      const trackingRequest: TrackingRequest = {
        // UTM & Platform Detection
        utm_source: source.utm_source || 'direct',
        utm_medium: source.utm_medium || 'none',
        utm_campaign: source.utm_campaign || 'none',
        utm_term: source.utm_term || undefined,
        utm_content: source.utm_content || undefined,
        fbclid: source.fbclid || undefined,
        gclid: source.gclid || undefined,
        zarsrc: source.zarsrc || undefined,
        zatype: source.zatype || undefined,
        igshid: source.igshid || undefined,
        ttclid: source.ttclid || undefined,
        tracking_type: source.tracking_type,
        detection_method: source.detection_method,
        raw_referrer: source.raw_referrer,
        user_agent_snippet: source.user_agent_snippet,
        
        // Event Data
        sessionId: event.sessionId,
        userId: event.userId || undefined,
        page: event.page,
        eventType: event.eventType,
        eventData: event.eventData,
        timestamp: event.timestamp,
        url: event.url,
        user_agent: event.user_agent
      };

      const payload = buildTrackingPayload(trackingRequest);
      const response = await this.apiClient.post<TrackingResponse>('/api/tracking', payload);

      if (this.config.debug) {
        console.log('[HybridTracker] Event tracked successfully:', eventType, response);
      }

      return response.success;
    } catch (error) {
      console.error('[HybridTracker] Failed to track event:', error);
      return false;
    }
  }

  async trackPageView(page?: string): Promise<boolean> {
    const currentPage = page || this.getCurrentPage();
    const pageViews = this.storage.incrementPageViews();
    
    // Store last page view
    this.storage.setLastPageView(currentPage, Date.now());

    const eventData = {
      page_views: pageViews,
      is_first_visit: pageViews === 1,
      referrer: getReferrer()
    };

    return this.trackEvent('page_view', eventData);
  }

  async trackConversion(conversionType: string, value?: number, eventData?: Record<string, any>): Promise<boolean> {
    try {
      const sessionId = this.storage.getSessionId();
      
      // Store conversion locally
      this.storage.setConversion(conversionType, value);

      const conversionRequest: ConversionRequest = {
        sessionId,
        conversionType,
        conversionValue: value,
        page: this.getCurrentPage(),
        eventData,
        timestamp: new Date().toISOString()
      };

      const payload = buildTrackingPayload(conversionRequest);
      const response = await this.apiClient.post<TrackingResponse>('/api/tracking/conversion', payload);

      if (this.config.debug) {
        console.log('[HybridTracker] Conversion tracked successfully:', conversionType, response);
      }

      return response.success;
    } catch (error) {
      console.error('[HybridTracker] Failed to track conversion:', error);
      return false;
    }
  }

  setUserId(userId: string | null): void {
    this.storage.setUserId(userId);
    
    if (this.config.debug) {
      console.log('[HybridTracker] User ID set:', userId);
    }
  }

  getUserId(): string | null {
    return this.storage.getUserId();
  }

  getSessionId(): string {
    return this.storage.getSessionId();
  }

  clearSession(): void {
    this.storage.clearSession();
    
    if (this.config.debug) {
      console.log('[HybridTracker] Session cleared');
    }
  }

  getTrackingSource(): TrackingSource {
    if (!this.trackingSource) {
      this.trackingSource = this.storage.getTrackingSource();
    }
    
    if (!this.trackingSource) {
      // Fallback to direct traffic
      this.trackingSource = {
        utm_source: 'direct',
        utm_medium: 'none',
        utm_campaign: null,
        utm_term: null,
        utm_content: null,
        tracking_type: 'direct',
        detection_method: 'direct_traffic'
      };
    }
    
    return this.trackingSource;
  }

  getDebugInfo(): DebugInfo | null {
    return this.detector.getDebugInfo();
  }

  // Auto-tracking setup
  private setupAutoTracking(): void {
    if (typeof window === 'undefined') return;

    // Track page visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.trackEvent('page_focus');
      } else {
        this.trackEvent('page_blur');
      }
    });

    // Track window unload
    window.addEventListener('beforeunload', () => {
      // Use sendBeacon for more reliable tracking on page unload
      const sessionId = this.storage.getSessionId();
      const payload = JSON.stringify({
        sessionId,
        eventType: 'page_unload',
        timestamp: new Date().toISOString()
      });
      
      if (navigator.sendBeacon) {
        navigator.sendBeacon(`${this.config.apiEndpoint}/api/tracking`, payload);
      }
    });

    // Track hash changes (for SPA)
    window.addEventListener('hashchange', () => {
      this.trackPageView();
    });

    // Track popstate (for SPA)
    window.addEventListener('popstate', () => {
      setTimeout(() => {
        this.trackPageView();
      }, 100); // Small delay to ensure URL has changed
    });

    if (this.config.debug) {
      console.log('[HybridTracker] Auto-tracking enabled');
    }
  }

  // Route change tracking for SPAs
  public trackRouteChange(newRoute: string): void {
    this.trackPageView(newRoute);
  }

  // Utility methods
  private getCurrentPage(): string {
    if (typeof window !== 'undefined') {
      return window.location.pathname + window.location.search;
    }
    return '/';
  }

  // Static method for quick setup
  static create(config: TrackingConfig): HybridTracker {
    return new HybridTracker(config);
  }

  // Get platform-specific tracking info
  public getPlatformInfo() {
    const source = this.getTrackingSource();
    return {
      platform: source.utm_source,
      isFacebook: source.utm_source === 'facebook',
      isZalo: source.utm_source === 'zalo',
      isGoogle: source.utm_source === 'google',
      detectionMethod: source.detection_method,
      confidence: this.getDetectionConfidence()
    };
  }

  private getDetectionConfidence(): number {
    const source = this.getTrackingSource();
    const confidenceMap: Record<string, number> = {
      'utm': 100,
      'platform_detection': 95,
      'browser_detection': 90,
      'referrer_detection': 85,
      'direct': 80
    };
    
    return confidenceMap[source.tracking_type] || 50;
  }
}