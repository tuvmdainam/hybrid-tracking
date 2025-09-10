import type { 
  TrackingSource, 
  DetectionResult, 
  DebugInfo, 
  DetectionStep, 
  PlatformType, 
  DetectionMethod 
} from './types';
import { parseUrlParams, getReferrer, extractDomain, getCurrentUrl, normalizeUtmSource } from '../utils/url';
import { getUserAgent, getBrowserInfo, extractUserAgentSnippet } from '../utils/browser';

export class TrafficSourceDetector {
  private debugMode: boolean;
  private debugSteps: DetectionStep[] = [];

  constructor(debug = false) {
    this.debugMode = debug;
  }

  detectTrafficSource(url?: string, referrer?: string, userAgent?: string): DetectionResult {
    this.debugSteps = [];
    const currentUrl = url || getCurrentUrl();
    const currentReferrer = referrer || getReferrer();
    const currentUserAgent = userAgent || getUserAgent();

    if (this.debugMode) {
      console.log('[HybridTracker] Starting traffic source detection:', {
        url: currentUrl,
        referrer: currentReferrer,
        userAgent: currentUserAgent
      });
    }

    // Priority 1: UTM Parameters
    const utmResult = this.detectFromUtmParameters(currentUrl);
    if (utmResult.source.utm_source) {
      return this.buildResult(utmResult.source, 100, currentUrl, currentReferrer, currentUserAgent);
    }

    // Priority 2: Platform Click IDs
    const platformResult = this.detectFromPlatformIds(currentUrl);
    if (platformResult.source.tracking_type === 'platform_detection') {
      return this.buildResult(platformResult.source, 95, currentUrl, currentReferrer, currentUserAgent);
    }

    // Priority 3: Browser User-Agent Detection
    const browserResult = this.detectFromBrowser(currentUserAgent);
    if (browserResult.source.tracking_type === 'browser_detection') {
      return this.buildResult(browserResult.source, 90, currentUrl, currentReferrer, currentUserAgent);
    }

    // Priority 4: Referrer Domain Detection
    const referrerResult = this.detectFromReferrer(currentReferrer);
    if (referrerResult.source.tracking_type === 'referrer_detection') {
      return this.buildResult(referrerResult.source, 85, currentUrl, currentReferrer, currentUserAgent);
    }

    // Priority 5: Direct Traffic
    const directResult = this.detectDirectTraffic();
    return this.buildResult(directResult.source, 80, currentUrl, currentReferrer, currentUserAgent);
  }

  private detectFromUtmParameters(url: string): { source: TrackingSource } {
    this.addDebugStep(1, 'utm_parameters', 'Checking UTM parameters', true, 1);
    
    const params = parseUrlParams(url);
    const utmSource = params['utm_source'];
    
    if (utmSource) {
      const source: TrackingSource = {
        utm_source: normalizeUtmSource(utmSource),
        utm_medium: params['utm_medium'] || null,
        utm_campaign: params['utm_campaign'] || null,
        utm_term: params['utm_term'] || null,
        utm_content: params['utm_content'] || null,
        tracking_type: 'utm',
        detection_method: 'utm_parameters'
      };

      this.addDebugStep(1, 'utm_parameters', source, true, 1);
      return { source };
    }

    this.addDebugStep(1, 'utm_parameters', 'No UTM parameters found', false, 1);
    return { source: this.createEmptySource() };
  }

  private detectFromPlatformIds(url: string): { source: TrackingSource } {
    this.addDebugStep(2, 'platform_ids', 'Checking platform-specific IDs', true, 2);
    
    const params = parseUrlParams(url);
    
    // Facebook Click ID
    if (params['fbclid']) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'facebook',
        utm_medium: 'social',
        fbclid: params['fbclid'],
        tracking_type: 'platform_detection',
        detection_method: 'fbclid_parameter'
      };
      
      this.addDebugStep(2, 'fbclid_parameter', source, true, 2);
      return { source };
    }

    // Google Click ID  
    if (params['gclid']) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'google',
        utm_medium: 'cpc',
        gclid: params['gclid'],
        tracking_type: 'platform_detection',
        detection_method: 'gclid_parameter'
      };
      
      this.addDebugStep(2, 'gclid_parameter', source, true, 2);
      return { source };
    }

    // Zalo parameters
    if (params['zarsrc'] || params['zatype']) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'zalo',
        utm_medium: 'social',
        zarsrc: params['zarsrc'] || null,
        zatype: params['zatype'] || null,
        tracking_type: 'platform_detection',
        detection_method: 'zarsrc_parameter'
      };
      
      this.addDebugStep(2, 'zarsrc_parameter', source, true, 2);
      return { source };
    }

    // Instagram Share ID
    if (params['igshid']) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'instagram',
        utm_medium: 'social',
        igshid: params['igshid'],
        tracking_type: 'platform_detection',
        detection_method: 'igshid_parameter'
      };
      
      this.addDebugStep(2, 'igshid_parameter', source, true, 2);
      return { source };
    }

    // TikTok Click ID
    if (params['ttclid']) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'tiktok',
        utm_medium: 'social',
        ttclid: params['ttclid'],
        tracking_type: 'platform_detection',
        detection_method: 'ttclid_parameter'
      };
      
      this.addDebugStep(2, 'ttclid_parameter', source, true, 2);
      return { source };
    }

    this.addDebugStep(2, 'platform_ids', 'No platform IDs found', false, 2);
    return { source: this.createEmptySource() };
  }

  private detectFromBrowser(userAgent: string): { source: TrackingSource } {
    this.addDebugStep(3, 'browser_detection', 'Analyzing User-Agent', true, 3);
    
    const browserInfo = getBrowserInfo(userAgent);
    
    if (browserInfo.isFacebook) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'facebook',
        utm_medium: 'social',
        tracking_type: 'browser_detection',
        detection_method: 'facebook_user_agent',
        user_agent_snippet: extractUserAgentSnippet(userAgent)
      };
      
      this.addDebugStep(3, 'facebook_user_agent', source, true, 3);
      return { source };
    }

    if (browserInfo.isZalo) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'zalo',
        utm_medium: 'social',
        tracking_type: 'browser_detection',
        detection_method: 'zalo_user_agent',
        user_agent_snippet: extractUserAgentSnippet(userAgent)
      };
      
      this.addDebugStep(3, 'zalo_user_agent', source, true, 3);
      return { source };
    }

    if (browserInfo.isInstagram) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'instagram',
        utm_medium: 'social',
        tracking_type: 'browser_detection',
        detection_method: 'instagram_user_agent',
        user_agent_snippet: extractUserAgentSnippet(userAgent)
      };
      
      this.addDebugStep(3, 'instagram_user_agent', source, true, 3);
      return { source };
    }

    if (browserInfo.isTikTok) {
      const source: TrackingSource = {
        ...this.createEmptySource(),
        utm_source: 'tiktok',
        utm_medium: 'social',
        tracking_type: 'browser_detection',
        detection_method: 'tiktok_user_agent',
        user_agent_snippet: extractUserAgentSnippet(userAgent)
      };
      
      this.addDebugStep(3, 'tiktok_user_agent', source, true, 3);
      return { source };
    }

    this.addDebugStep(3, 'browser_detection', 'No browser patterns matched', false, 3);
    return { source: this.createEmptySource() };
  }

  private detectFromReferrer(referrer: string): { source: TrackingSource } {
    this.addDebugStep(4, 'referrer_detection', 'Analyzing referrer domain', true, 4);
    
    if (!referrer) {
      this.addDebugStep(4, 'referrer_detection', 'No referrer found', false, 4);
      return { source: this.createEmptySource() };
    }

    const domain = extractDomain(referrer);
    const platformMapping = this.getReferrerPlatformMapping();
    
    for (const [patterns, platform] of Object.entries(platformMapping)) {
      const patternList = patterns.split('|');
      if (patternList.some(pattern => domain.includes(pattern))) {
        const source: TrackingSource = {
          ...this.createEmptySource(),
          utm_source: platform,
          utm_medium: this.getPlatformMedium(platform),
          tracking_type: 'referrer_detection',
          detection_method: `${platform}_referrer`,
          raw_referrer: referrer
        };
        
        this.addDebugStep(4, `${platform}_referrer`, source, true, 4);
        return { source };
      }
    }

    this.addDebugStep(4, 'referrer_detection', 'Unknown referrer domain', false, 4);
    return { source: this.createEmptySource() };
  }

  private detectDirectTraffic(): { source: TrackingSource } {
    this.addDebugStep(5, 'direct_traffic', 'Falling back to direct traffic', true, 5);
    
    const source: TrackingSource = {
      ...this.createEmptySource(),
      utm_source: 'direct',
      utm_medium: 'none',
      tracking_type: 'direct',
      detection_method: 'direct_traffic'
    };
    
    this.addDebugStep(5, 'direct_traffic', source, true, 5);
    return { source };
  }

  private createEmptySource(): TrackingSource {
    return {
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      utm_term: null,
      utm_content: null,
      tracking_type: 'direct',
      detection_method: 'unknown'
    };
  }

  private getReferrerPlatformMapping(): Record<string, string> {
    return {
      'facebook.com|fb.com|m.facebook.com': 'facebook',
      'zalo.me|chat.zalo.me': 'zalo',
      'google.com|google.co|google.vn': 'google',
      'instagram.com': 'instagram',
      'tiktok.com|musical.ly': 'tiktok',
      'youtube.com|youtu.be': 'youtube',
      'linkedin.com': 'linkedin',
      'twitter.com|x.com': 'twitter'
    };
  }

  private getPlatformMedium(platform: string): string {
    const mediumMap: Record<string, string> = {
      'facebook': 'social',
      'zalo': 'social',
      'instagram': 'social',
      'tiktok': 'social',
      'linkedin': 'social',
      'twitter': 'social',
      'google': 'organic',
      'youtube': 'video'
    };
    
    return mediumMap[platform] || 'referral';
  }

  private buildResult(
    source: TrackingSource, 
    confidence: number, 
    url: string, 
    referrer: string, 
    userAgent: string
  ): DetectionResult {
    const debugInfo: DebugInfo = {
      url,
      parsedParams: parseUrlParams(url),
      userAgent,
      referrer,
      detectionSteps: this.debugSteps
    };

    return {
      source,
      confidence,
      debugInfo: this.debugMode ? debugInfo : undefined
    };
  }

  private addDebugStep(step: number, method: string, result: any, success: boolean, priority: number): void {
    if (this.debugMode) {
      this.debugSteps.push({
        step,
        method,
        result,
        success,
        priority
      });
    }
  }

  getDebugInfo(): DebugInfo | null {
    if (!this.debugMode || this.debugSteps.length === 0) {
      return null;
    }

    return {
      url: getCurrentUrl(),
      parsedParams: parseUrlParams(getCurrentUrl()),
      userAgent: getUserAgent(),
      referrer: getReferrer(),
      detectionSteps: this.debugSteps
    };
  }

  detectZaloBrowser(userAgent?: string): boolean {
    return getBrowserInfo(userAgent).isZalo;
  }

  detectFacebookBrowser(userAgent?: string): boolean {
    return getBrowserInfo(userAgent).isFacebook;
  }
}