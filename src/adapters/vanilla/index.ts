import { HybridTracker } from '../../core/tracker';
import type { TrackingConfig } from '../../core/types';

export interface VanillaTrackerOptions extends TrackingConfig {
  autoInit?: boolean;
  trackClicks?: boolean;
  trackForms?: boolean;
  trackScroll?: boolean;
}

export class VanillaHybridTracker extends HybridTracker {
  private options: VanillaTrackerOptions;
  private scrollDepths: Set<number> = new Set();
  private isAutoTrackingSetup = false;

  constructor(options: VanillaTrackerOptions) {
    const fullOptions = {
      autoInit: true,
      trackClicks: true,
      trackForms: true,
      trackScroll: true,
      enableAutoTracking: true,
      ...options
    };

    super(fullOptions);
    this.options = fullOptions;

    if (fullOptions.autoInit) {
      this.init();
    }
  }

  private init() {
    if (typeof document === 'undefined') return;

    // Wait for DOM ready
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.setupVanillaAutoTracking());
    } else {
      this.setupVanillaAutoTracking();
    }
  }

  private setupVanillaAutoTracking() {
    if (this.isAutoTrackingSetup) return;
    this.isAutoTrackingSetup = true;

    // Setup data attribute tracking
    this.setupDataAttributeTracking();

    // Setup click tracking
    if (this.options.trackClicks) {
      this.setupClickTracking();
    }

    // Setup form tracking
    if (this.options.trackForms) {
      this.setupFormTracking();
    }

    // Setup scroll tracking
    if (this.options.trackScroll) {
      this.setupScrollTracking();
    }

    if (this.options.debug) {
      console.log('[VanillaHybridTracker] Auto-tracking setup complete');
    }
  }

  private setupDataAttributeTracking() {
    // Track elements with data-track attributes
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const trackData = target.getAttribute('data-track');
      
      if (trackData) {
        try {
          const data = JSON.parse(trackData);
          this.trackEvent(data.event || 'click', {
            element: target.tagName.toLowerCase(),
            text: target.textContent?.slice(0, 100),
            ...data
          });
        } catch (error) {
          // Fallback: treat as simple event name
          this.trackEvent(trackData, {
            element: target.tagName.toLowerCase(),
            text: target.textContent?.slice(0, 100)
          });
        }
      }
    });

    // Track form elements with data-track-form
    document.addEventListener('submit', (event) => {
      const target = event.target as HTMLFormElement;
      const trackData = target.getAttribute('data-track-form');
      
      if (trackData) {
        const formData = new FormData(target);
        const formFields: Record<string, any> = {};
        
        formData.forEach((value, key) => {
          // Don't track sensitive fields
          if (!['password', 'token', 'csrf'].some(sensitive => key.toLowerCase().includes(sensitive))) {
            formFields[key] = value;
          }
        });

        try {
          const data = JSON.parse(trackData);
          this.trackEvent(data.event || 'form_submit', {
            form_id: target.id,
            form_action: target.action,
            form_method: target.method,
            fields: Object.keys(formFields),
            ...data
          });
        } catch (error) {
          this.trackEvent(trackData, {
            form_id: target.id,
            form_action: target.action,
            form_method: target.method,
            fields: Object.keys(formFields)
          });
        }
      }
    });
  }

  private setupClickTracking() {
    document.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      
      // Skip if already has data-track attribute
      if (target.hasAttribute('data-track')) return;

      // Track buttons and links
      if (target.tagName === 'BUTTON' || target.tagName === 'A') {
        this.trackEvent('auto_click', {
          element_type: target.tagName.toLowerCase(),
          element_id: target.id || null,
          element_class: target.className || null,
          element_text: target.textContent?.slice(0, 100) || null,
          href: target.tagName === 'A' ? (target as HTMLAnchorElement).href : null
        });
      }
    });
  }

  private setupFormTracking() {
    // Track form submissions
    document.addEventListener('submit', (event) => {
      const target = event.target as HTMLFormElement;
      
      // Skip if already has data-track-form
      if (target.hasAttribute('data-track-form')) return;

      this.trackEvent('auto_form_submit', {
        form_id: target.id || null,
        form_action: target.action || null,
        form_method: target.method || 'GET'
      });
    });

    // Track form field interactions
    document.addEventListener('focusout', (event) => {
      const target = event.target as HTMLElement;
      
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        const input = target as HTMLInputElement;
        
        // Skip sensitive fields
        if (['password', 'hidden'].includes(input.type)) return;
        
        this.trackEvent('form_field_interaction', {
          field_type: input.type || input.tagName.toLowerCase(),
          field_name: input.name || null,
          field_id: input.id || null,
          has_value: !!input.value
        });
      }
    });
  }

  private setupScrollTracking() {
    let ticking = false;

    const trackScrollDepth = () => {
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      );

      // Track scroll milestones
      const milestones = [25, 50, 75, 90];
      
      for (const milestone of milestones) {
        if (scrollPercent >= milestone && !this.scrollDepths.has(milestone)) {
          this.scrollDepths.add(milestone);
          this.trackEvent('scroll_depth', {
            depth_percent: milestone,
            page_height: document.documentElement.scrollHeight,
            window_height: window.innerHeight
          });
        }
      }

      ticking = false;
    };

    document.addEventListener('scroll', () => {
      if (!ticking) {
        requestAnimationFrame(trackScrollDepth);
        ticking = true;
      }
    });
  }

  // Utility methods for manual tracking
  public trackClick(selector: string, eventType?: string): void {
    const elements = document.querySelectorAll(selector);
    
    elements.forEach(element => {
      element.addEventListener('click', () => {
        this.trackEvent(eventType || 'manual_click', {
          selector,
          element_type: element.tagName.toLowerCase(),
          element_id: element.id || null,
          element_class: (element as HTMLElement).className || null
        });
      });
    });
  }

  public trackFormSubmit(selector: string, eventType?: string): void {
    const forms = document.querySelectorAll(selector) as NodeListOf<HTMLFormElement>;
    
    forms.forEach(form => {
      form.addEventListener('submit', () => {
        this.trackEvent(eventType || 'manual_form_submit', {
          selector,
          form_id: form.id || null,
          form_action: form.action || null,
          form_method: form.method || 'GET'
        });
      });
    });
  }

  public trackScroll(depthPercent: number, eventType?: string): void {
    let triggered = false;
    
    const checkScrollDepth = () => {
      if (triggered) return;
      
      const scrollPercent = Math.round(
        (window.scrollY / (document.documentElement.scrollHeight - window.innerHeight)) * 100
      );

      if (scrollPercent >= depthPercent) {
        triggered = true;
        this.trackEvent(eventType || 'manual_scroll_depth', {
          depth_percent: depthPercent,
          actual_percent: scrollPercent
        });
      }
    };

    document.addEventListener('scroll', checkScrollDepth);
  }

  // Static factory method
  public static create(options: VanillaTrackerOptions): VanillaHybridTracker {
    return new VanillaHybridTracker(options);
  }

  // Global initialization function
  public static init(options: VanillaTrackerOptions): VanillaHybridTracker {
    const tracker = new VanillaHybridTracker(options);
    
    // Make available globally
    (window as any).HybridTracker = tracker;
    
    return tracker;
  }
}

// Auto-initialization from window configuration
if (typeof window !== 'undefined') {
  const config = (window as any).HybridTrackingConfig;
  if (config && config.apiEndpoint) {
    VanillaHybridTracker.init(config);
  }
}

// Export everything
export default VanillaHybridTracker;

// Re-export core types for convenience
export type {
  TrackingConfig,
  TrackingSource,
  TrackingEvent,
  ConversionEvent,
  DetectionResult,
  DebugInfo
} from '../../core/types';