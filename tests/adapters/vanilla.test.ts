import { VanillaHybridTracker } from '../../src/adapters/vanilla';

// Mock DOM methods
const mockAddEventListener = jest.fn();
const mockQuerySelectorAll = jest.fn();
const mockGetAttribute = jest.fn();

Object.defineProperty(document, 'addEventListener', {
  value: mockAddEventListener,
  writable: true
});

Object.defineProperty(document, 'querySelectorAll', {
  value: mockQuerySelectorAll,
  writable: true
});

Object.defineProperty(document, 'readyState', {
  value: 'complete',
  writable: true
});

// Mock fetch
global.fetch = jest.fn();

describe('VanillaHybridTracker', () => {
  let tracker: VanillaHybridTracker;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Mock successful API responses
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ success: true })
    });

    tracker = new VanillaHybridTracker({
      apiEndpoint: 'https://api.test.com/api/tracking',
      debug: true,
      autoInit: false // Disable auto-init for testing
    });
  });

  describe('initialization', () => {
    it('should setup auto-tracking when autoInit is true', () => {
      new VanillaHybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        autoInit: true,
        enableAutoTracking: true
      });

      // Should setup event listeners
      expect(mockAddEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(mockAddEventListener).toHaveBeenCalledWith('submit', expect.any(Function));
    });
  });

  describe('manual tracking methods', () => {
    describe('trackClick', () => {
      it('should add click listeners to matching elements', () => {
        const mockElements = [
          { tagName: 'BUTTON', id: 'btn1', className: 'primary', addEventListener: jest.fn() },
          { tagName: 'A', id: 'link1', className: 'nav-link', addEventListener: jest.fn() }
        ];

        mockQuerySelectorAll.mockReturnValue(mockElements);

        tracker.trackClick('.clickable', 'custom_click');

        expect(mockQuerySelectorAll).toHaveBeenCalledWith('.clickable');
        expect(mockElements[0].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
        expect(mockElements[1].addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      });
    });

    describe('trackFormSubmit', () => {
      it('should add submit listeners to matching forms', () => {
        const mockForms = [
          { id: 'form1', action: '/submit', method: 'POST', addEventListener: jest.fn() }
        ];

        mockQuerySelectorAll.mockReturnValue(mockForms);

        tracker.trackFormSubmit('form', 'form_submission');

        expect(mockQuerySelectorAll).toHaveBeenCalledWith('form');
        expect(mockForms[0].addEventListener).toHaveBeenCalledWith('submit', expect.any(Function));
      });
    });

    describe('trackScroll', () => {
      it('should add scroll listener for depth tracking', () => {
        tracker.trackScroll(50, 'half_scroll');

        expect(mockAddEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));
      });
    });
  });

  describe('data attribute tracking', () => {
    it('should parse JSON data attributes correctly', async () => {
      const trackSpy = jest.spyOn(tracker, 'trackEvent');
      
      // Simulate data attribute tracking setup
      tracker['setupDataAttributeTracking']();

      // Get the click handler that was registered
      const clickHandler = mockAddEventListener.mock.calls.find(
        call => call[0] === 'click'
      )?.[1];

      expect(clickHandler).toBeDefined();

      // Mock a click event with data-track attribute
      const mockElement = {
        getAttribute: jest.fn().mockReturnValue('{"event":"test_click","location":"header"}'),
        tagName: 'BUTTON',
        textContent: 'Click me'
      };

      const mockEvent = { target: mockElement };
      
      await clickHandler(mockEvent);

      expect(trackSpy).toHaveBeenCalledWith('test_click', {
        element: 'button',
        text: 'Click me',
        event: 'test_click',
        location: 'header'
      });
    });

    it('should handle simple string data attributes', async () => {
      const trackSpy = jest.spyOn(tracker, 'trackEvent');
      
      tracker['setupDataAttributeTracking']();

      const clickHandler = mockAddEventListener.mock.calls.find(
        call => call[0] === 'click'
      )?.[1];

      const mockElement = {
        getAttribute: jest.fn().mockReturnValue('simple_click'),
        tagName: 'BUTTON',
        textContent: 'Click me'
      };

      const mockEvent = { target: mockElement };
      
      await clickHandler(mockEvent);

      expect(trackSpy).toHaveBeenCalledWith('simple_click', {
        element: 'button',
        text: 'Click me'
      });
    });
  });

  describe('form tracking', () => {
    it('should track form submissions with form data', async () => {
      const trackSpy = jest.spyOn(tracker, 'trackEvent');
      
      tracker['setupDataAttributeTracking']();

      const submitHandler = mockAddEventListener.mock.calls.find(
        call => call[0] === 'submit'
      )?.[1];

      expect(submitHandler).toBeDefined();

      // Mock FormData
      const mockFormData = new Map();
      mockFormData.set('email', 'test@example.com');
      mockFormData.set('name', 'John Doe');

      global.FormData = jest.fn().mockImplementation(() => ({
        forEach: (callback: (value: string, key: string) => void) => {
          mockFormData.forEach((value, key) => callback(value, key));
        }
      }));

      const mockForm = {
        getAttribute: jest.fn().mockReturnValue('{"event":"newsletter_signup"}'),
        id: 'newsletter-form',
        action: '/subscribe',
        method: 'POST'
      };

      const mockEvent = { target: mockForm };
      
      await submitHandler(mockEvent);

      expect(trackSpy).toHaveBeenCalledWith('newsletter_signup', {
        form_id: 'newsletter-form',
        form_action: '/subscribe',
        form_method: 'POST',
        fields: ['email', 'name'],
        event: 'newsletter_signup'
      });
    });
  });

  describe('auto-tracking setup', () => {
    it('should setup all tracking types when enabled', () => {
      const setupTracker = new VanillaHybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        trackClicks: true,
        trackForms: true,
        trackScroll: true,
        autoInit: true
      });

      // Verify that event listeners were setup
      expect(mockAddEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(mockAddEventListener).toHaveBeenCalledWith('submit', expect.any(Function));
      expect(mockAddEventListener).toHaveBeenCalledWith('focusout', expect.any(Function));
      expect(mockAddEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));
    });

    it('should not setup tracking when disabled', () => {
      mockAddEventListener.mockClear();

      new VanillaHybridTracker({
        apiEndpoint: 'https://api.test.com/api/tracking',
        trackClicks: false,
        trackForms: false,
        trackScroll: false,
        autoInit: true
      });

      // Should only have basic event listeners (from parent class)
      const clickCalls = mockAddEventListener.mock.calls.filter(call => call[0] === 'click');
      const submitCalls = mockAddEventListener.mock.calls.filter(call => call[0] === 'submit');
      
      // Should have data-attribute tracking but not auto-tracking
      expect(clickCalls.length).toBe(1); // Only data-attribute tracking
      expect(submitCalls.length).toBe(1); // Only data-attribute tracking
    });
  });

  describe('static methods', () => {
    describe('create', () => {
      it('should create a new instance', () => {
        const instance = VanillaHybridTracker.create({
          apiEndpoint: 'https://api.example.com/api/tracking'
        });

        expect(instance).toBeInstanceOf(VanillaHybridTracker);
      });
    });

    describe('init', () => {
      it('should create instance and make it globally available', () => {
        const instance = VanillaHybridTracker.init({
          apiEndpoint: 'https://api.example.com/api/tracking'
        });

        expect(instance).toBeInstanceOf(VanillaHybridTracker);
        expect((window as any).HybridTracker).toBe(instance);
      });
    });
  });

  describe('scroll depth tracking', () => {
    it('should track scroll milestones', async () => {
      const trackSpy = jest.spyOn(tracker, 'trackEvent');

      // Mock scroll properties
      Object.defineProperty(window, 'scrollY', { value: 500, writable: true });
      Object.defineProperty(document.documentElement, 'scrollHeight', { value: 2000, writable: true });
      Object.defineProperty(window, 'innerHeight', { value: 1000, writable: true });

      tracker['setupScrollTracking']();

      // Get the scroll handler
      const scrollHandler = mockAddEventListener.mock.calls.find(
        call => call[0] === 'scroll'
      )?.[1];

      expect(scrollHandler).toBeDefined();

      // Trigger scroll event
      await new Promise(resolve => {
        requestAnimationFrame(() => {
          scrollHandler();
          resolve(undefined);
        });
      });

      // Should track 25% milestone (500 / (2000 - 1000) * 100 = 50%)
      expect(trackSpy).toHaveBeenCalledWith('scroll_depth', {
        depth_percent: 25,
        page_height: 2000,
        window_height: 1000
      });
    });

    it('should only track each milestone once', async () => {
      const trackSpy = jest.spyOn(tracker, 'trackEvent');

      tracker['setupScrollTracking']();

      const scrollHandler = mockAddEventListener.mock.calls.find(
        call => call[0] === 'scroll'
      )?.[1];

      // Trigger scroll event multiple times
      for (let i = 0; i < 3; i++) {
        await new Promise(resolve => {
          requestAnimationFrame(() => {
            scrollHandler();
            resolve(undefined);
          });
        });
      }

      // Should only track 25% milestone once
      const scrollCalls = trackSpy.mock.calls.filter(
        call => call[0] === 'scroll_depth' && call[1]?.depth_percent === 25
      );
      
      expect(scrollCalls).toHaveLength(1);
    });
  });
});