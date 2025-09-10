import { TrackingStorage } from '../../src/core/storage';

describe('TrackingStorage', () => {
  let storage: TrackingStorage;
  const mockStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn()
  };

  beforeEach(() => {
    jest.clearAllMocks();
    storage = TrackingStorage.getInstance(mockStorage, 30 * 60 * 1000); // 30 minutes
  });

  describe('generateSessionId', () => {
    it('should generate a unique session ID', () => {
      const sessionId = storage.generateSessionId();
      
      expect(sessionId).toMatch(/^\d+_[a-z0-9]{9}$/);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_session_id', sessionId);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_session_created', expect.any(String));
    });

    it('should generate different session IDs on subsequent calls', () => {
      const sessionId1 = storage.generateSessionId();
      const sessionId2 = storage.generateSessionId();
      
      expect(sessionId1).not.toBe(sessionId2);
    });
  });

  describe('getSessionId', () => {
    it('should return existing session ID if valid', () => {
      const existingSessionId = '1234567890_abc123456';
      const createdTime = Date.now().toString();
      
      mockStorage.getItem.mockImplementation((key) => {
        if (key === 'ht_session_id') return existingSessionId;
        if (key === 'ht_session_created') return createdTime;
        return null;
      });

      const sessionId = storage.getSessionId();
      
      expect(sessionId).toBe(existingSessionId);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_session_updated', expect.any(String));
    });

    it('should generate new session ID if expired', () => {
      const existingSessionId = '1234567890_abc123456';
      const expiredTime = (Date.now() - 31 * 60 * 1000).toString(); // 31 minutes ago
      
      mockStorage.getItem.mockImplementation((key) => {
        if (key === 'ht_session_id') return existingSessionId;
        if (key === 'ht_session_created') return expiredTime;
        return null;
      });

      const sessionId = storage.getSessionId();
      
      expect(sessionId).not.toBe(existingSessionId);
      expect(sessionId).toMatch(/^\d+_[a-z0-9]{9}$/);
    });

    it('should generate new session ID if none exists', () => {
      mockStorage.getItem.mockReturnValue(null);

      const sessionId = storage.getSessionId();
      
      expect(sessionId).toMatch(/^\d+_[a-z0-9]{9}$/);
    });
  });

  describe('user ID management', () => {
    it('should set and get user ID', () => {
      const userId = 'user123';
      
      storage.setUserId(userId);
      
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_user_id', userId);
      
      mockStorage.getItem.mockReturnValue(userId);
      const retrievedUserId = storage.getUserId();
      
      expect(retrievedUserId).toBe(userId);
    });

    it('should remove user ID when set to null', () => {
      storage.setUserId(null);
      
      expect(mockStorage.removeItem).toHaveBeenCalledWith('ht_user_id');
    });
  });

  describe('tracking source management', () => {
    it('should store and retrieve tracking source', () => {
      const source = {
        utm_source: 'facebook',
        utm_medium: 'social',
        utm_campaign: 'test',
        utm_term: null,
        utm_content: null,
        tracking_type: 'utm' as const,
        detection_method: 'utm_parameters'
      };

      storage.setTrackingSource(source);
      
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_tracking_source', JSON.stringify(source));

      mockStorage.getItem.mockReturnValue(JSON.stringify(source));
      const retrievedSource = storage.getTrackingSource();
      
      expect(retrievedSource).toEqual(source);
    });

    it('should return null for invalid JSON', () => {
      mockStorage.getItem.mockReturnValue('invalid json');
      
      const source = storage.getTrackingSource();
      
      expect(source).toBeNull();
    });
  });

  describe('page views management', () => {
    it('should increment page views', () => {
      mockStorage.getItem.mockReturnValue('5');
      
      const count = storage.incrementPageViews();
      
      expect(count).toBe(6);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_page_views', '6');
    });

    it('should start from 1 if no previous count', () => {
      mockStorage.getItem.mockReturnValue(null);
      
      const count = storage.incrementPageViews();
      
      expect(count).toBe(1);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_page_views', '1');
    });

    it('should get page views count', () => {
      mockStorage.getItem.mockReturnValue('10');
      
      const count = storage.getPageViews();
      
      expect(count).toBe(10);
    });
  });

  describe('last page view management', () => {
    it('should set and get last page view', () => {
      const page = '/about';
      const timestamp = Date.now();
      
      storage.setLastPageView(page, timestamp);
      
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_last_page', page);
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_last_page_time', timestamp.toString());

      mockStorage.getItem.mockImplementation((key) => {
        if (key === 'ht_last_page') return page;
        if (key === 'ht_last_page_time') return timestamp.toString();
        return null;
      });

      const lastPageView = storage.getLastPageView();
      
      expect(lastPageView).toEqual({ page, timestamp });
    });

    it('should return null if no last page view', () => {
      mockStorage.getItem.mockReturnValue(null);
      
      const lastPageView = storage.getLastPageView();
      
      expect(lastPageView).toBeNull();
    });
  });

  describe('conversions management', () => {
    it('should set and get conversions', () => {
      const existingConversions = [
        { type: 'signup', value: 0, timestamp: 1234567890 }
      ];
      
      mockStorage.getItem.mockReturnValue(JSON.stringify(existingConversions));
      
      storage.setConversion('purchase', 99.99);
      
      const expectedConversions = [
        ...existingConversions,
        { type: 'purchase', value: 99.99, timestamp: expect.any(Number) }
      ];
      
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_conversions', JSON.stringify(expectedConversions));
    });

    it('should get empty array if no conversions', () => {
      mockStorage.getItem.mockReturnValue(null);
      
      const conversions = storage.getConversions();
      
      expect(conversions).toEqual([]);
    });

    it('should handle invalid conversions JSON', () => {
      mockStorage.getItem.mockReturnValue('invalid json');
      
      const conversions = storage.getConversions();
      
      expect(conversions).toEqual([]);
    });
  });

  describe('first visit management', () => {
    it('should set first visit timestamp only once', () => {
      const timestamp = Date.now();
      
      // First call
      mockStorage.getItem.mockReturnValue(null);
      storage.setFirstVisit(timestamp);
      
      expect(mockStorage.setItem).toHaveBeenCalledWith('ht_first_visit', timestamp.toString());

      // Second call should not set again
      mockStorage.getItem.mockReturnValue(timestamp.toString());
      storage.setFirstVisit(timestamp + 1000);
      
      expect(mockStorage.setItem).toHaveBeenCalledTimes(1);
    });

    it('should get first visit timestamp', () => {
      const timestamp = 1234567890;
      mockStorage.getItem.mockReturnValue(timestamp.toString());
      
      const firstVisit = storage.getFirstVisit();
      
      expect(firstVisit).toBe(timestamp);
    });
  });

  describe('clearSession', () => {
    it('should remove session-related items', () => {
      storage.clearSession();
      
      const expectedKeys = [
        'ht_session_id',
        'ht_session_created',
        'ht_session_updated',
        'ht_user_id',
        'ht_tracking_source',
        'ht_last_page',
        'ht_last_page_time',
        'ht_page_views'
      ];
      
      expectedKeys.forEach(key => {
        expect(mockStorage.removeItem).toHaveBeenCalledWith(key);
      });
    });
  });

  describe('clearAll', () => {
    it('should clear all storage', () => {
      storage.clearAll();
      
      expect(mockStorage.clear).toHaveBeenCalled();
    });
  });
});