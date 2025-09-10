import { HybridTracker } from '../../src/core/tracker';
import { TrafficSourceDetector } from '../../src/core/detector';
import { TrackingStorage } from '../../src/core/storage';

// Mock fetch
const mockFetch = jest.fn();
global.fetch = mockFetch;

// Mock dependencies
jest.mock('../../src/core/detector');
jest.mock('../../src/core/storage');

const MockedDetector = TrafficSourceDetector as jest.MockedClass<typeof TrafficSourceDetector>;
const MockedStorage = TrackingStorage as jest.MockedClass<typeof TrackingStorage>;

describe('HybridTracker', () => {
  let tracker: HybridTracker;
  let mockDetector: jest.Mocked<TrafficSourceDetector>;
  let mockStorage: jest.Mocked<TrackingStorage>;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup detector mock
    mockDetector = {
      detectTrafficSource: jest.fn(),
      getDebugInfo: jest.fn(),
      detectZaloBrowser: jest.fn(),
      detectFacebookBrowser: jest.fn()
    } as any;

    MockedDetector.mockImplementation(() => mockDetector);

    // Setup storage mock
    mockStorage = {
      generateSessionId: jest.fn(),
      getSessionId: jest.fn(),
      setUserId: jest.fn(),
      getUserId: jest.fn(),
      setTrackingSource: jest.fn(),
      getTrackingSource: jest.fn(),
      setFirstVisit: jest.fn(),
      incrementPageViews: jest.fn(),
      setLastPageView: jest.fn(),
      setConversion: jest.fn(),
      clearSession: jest.fn()
    } as any;

    MockedStorage.getInstance = jest.fn(() => mockStorage);

    // Mock detection result
    mockDetector.detectTrafficSource.mockReturnValue({
      source: {
        utm_source: 'facebook',
        utm_medium: 'social',
        utm_campaign: 'test',
        utm_term: null,
        utm_content: null,
        tracking_type: 'utm',
        detection_method: 'utm_parameters'
      },
      confidence: 100
    });

    mockStorage.getSessionId.mockReturnValue('test_session_123');
    mockStorage.getUserId.mockReturnValue(null);
    mockStorage.incrementPageViews.mockReturnValue(1);

    // Mock successful API responses
    mockFetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ success: true, trackingId: 'track_123' })
    });

    tracker = new HybridTracker({
      apiEndpoint: 'https://api.test.com/api/tracking',
      debug: true
    });
  });

  describe('initialization', () => {
    it('should detect traffic source on initialization', async () => {
      // Wait for async initialization
      await new Promise(resolve => setTimeout(resolve, 150));

      expect(mockDetector.detectTrafficSource).toHaveBeenCalled();
      expect(mockStorage.setTrackingSource).toHaveBeenCalled();
      expect(mockStorage.setFirstVisit).toHaveBeenCalled();
    });
  });

  describe('trackEvent', () => {
    it('should track an event successfully', async () => {
      await new Promise(resolve => setTimeout(resolve, 150)); // Wait for initialization

      const result = await tracker.trackEvent('button_click', { location: 'header' });

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/api/tracking',
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Content-Type': 'application/json'
          }),
          body: expect.stringContaining('button_click')
        })
      );
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'));
      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('error_test');

      expect(result).toBe(false);
    });
  });

  describe('trackPageView', () => {
    it('should track page view with incremented count', async () => {
      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackPageView('/about');

      expect(result).toBe(true);
      expect(mockStorage.incrementPageViews).toHaveBeenCalled();
      expect(mockStorage.setLastPageView).toHaveBeenCalledWith('/about', expect.any(Number));
    });

    it('should use current page if none provided', async () => {
      // Mock window.location
      Object.defineProperty(window, 'location', {
        value: {
          pathname: '/current',
          search: '?param=value'
        },
        writable: true
      });

      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackPageView();

      expect(result).toBe(true);
      expect(mockStorage.setLastPageView).toHaveBeenCalledWith('/current?param=value', expect.any(Number));
    });
  });

  describe('trackConversion', () => {
    it('should track conversion successfully', async () => {
      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackConversion('purchase', 99.99, { product: 'premium' });

      expect(result).toBe(true);
      expect(mockStorage.setConversion).toHaveBeenCalledWith('purchase', 99.99);
      expect(mockFetch).toHaveBeenCalledWith(
        'https://api.test.com/api/tracking/conversion',
        expect.objectContaining({
          method: 'POST',
          body: expect.stringContaining('purchase')
        })
      );
    });
  });

  describe('user ID management', () => {
    it('should set user ID', () => {
      tracker.setUserId('user_123');
      
      expect(mockStorage.setUserId).toHaveBeenCalledWith('user_123');
    });

    it('should get user ID', () => {
      mockStorage.getUserId.mockReturnValue('user_456');
      
      const userId = tracker.getUserId();
      
      expect(userId).toBe('user_456');
    });

    it('should clear user ID', () => {
      tracker.setUserId(null);
      
      expect(mockStorage.setUserId).toHaveBeenCalledWith(null);
    });
  });

  describe('getSessionId', () => {
    it('should return session ID from storage', () => {
      mockStorage.getSessionId.mockReturnValue('session_789');
      
      const sessionId = tracker.getSessionId();
      
      expect(sessionId).toBe('session_789');
    });
  });

  describe('clearSession', () => {
    it('should clear session in storage', () => {
      tracker.clearSession();
      
      expect(mockStorage.clearSession).toHaveBeenCalled();
    });
  });

  describe('getTrackingSource', () => {
    it('should return tracking source from storage', () => {
      const expectedSource = {
        utm_source: 'google',
        utm_medium: 'organic',
        utm_campaign: null,
        utm_term: null,
        utm_content: null,
        tracking_type: 'referrer_detection' as const,
        detection_method: 'google_referrer'
      };

      mockStorage.getTrackingSource.mockReturnValue(expectedSource);
      
      const source = tracker.getTrackingSource();
      
      expect(source).toEqual(expectedSource);
    });

    it('should return fallback source if none in storage', () => {
      mockStorage.getTrackingSource.mockReturnValue(null);
      
      const source = tracker.getTrackingSource();
      
      expect(source.utm_source).toBe('direct');
      expect(source.utm_medium).toBe('none');
      expect(source.tracking_type).toBe('direct');
    });
  });

  describe('getDebugInfo', () => {
    it('should return debug info from detector', () => {
      const expectedDebugInfo = {
        url: 'https://test.com',
        parsedParams: {},
        userAgent: 'test-agent',
        referrer: '',
        detectionSteps: []
      };

      mockDetector.getDebugInfo.mockReturnValue(expectedDebugInfo);
      
      const debugInfo = tracker.getDebugInfo();
      
      expect(debugInfo).toEqual(expectedDebugInfo);
    });
  });

  describe('getPlatformInfo', () => {
    it('should return platform-specific information', () => {
      mockStorage.getTrackingSource.mockReturnValue({
        utm_source: 'facebook',
        utm_medium: 'social',
        utm_campaign: null,
        utm_term: null,
        utm_content: null,
        tracking_type: 'utm',
        detection_method: 'utm_parameters'
      });

      const platformInfo = tracker.getPlatformInfo();

      expect(platformInfo.platform).toBe('facebook');
      expect(platformInfo.isFacebook).toBe(true);
      expect(platformInfo.isZalo).toBe(false);
      expect(platformInfo.isGoogle).toBe(false);
      expect(platformInfo.confidence).toBe(100);
    });
  });

  describe('static create method', () => {
    it('should create a new tracker instance', () => {
      const newTracker = HybridTracker.create({
        apiEndpoint: 'https://api.example.com',
        debug: false
      });

      expect(newTracker).toBeInstanceOf(HybridTracker);
    });
  });

  describe('API request retry logic', () => {
    it('should retry failed requests', async () => {
      // First two calls fail, third succeeds
      mockFetch
        .mockRejectedValueOnce(new Error('Network error'))
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce({
          ok: true,
          json: jest.fn().mockResolvedValue({ success: true })
        });

      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('retry_test');

      expect(result).toBe(true);
      expect(mockFetch).toHaveBeenCalledTimes(3); // Original + 2 retries
    });

    it('should fail after max retries exceeded', async () => {
      mockFetch.mockRejectedValue(new Error('Persistent network error'));
      await new Promise(resolve => setTimeout(resolve, 150));

      const result = await tracker.trackEvent('fail_test');

      expect(result).toBe(false);
      expect(mockFetch).toHaveBeenCalledTimes(3); // Original + 2 retries (default)
    });
  });
});