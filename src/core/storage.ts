import type { StorageInterface } from './types';

export class TrackingStorage {
  private static instance: TrackingStorage;
  private storage: StorageInterface;
  private sessionTimeout: number;
  private storagePrefix = 'ht_'; // hybrid-tracking prefix

  private constructor(storage?: StorageInterface, sessionTimeout = 30 * 60 * 1000) { // 30 minutes default
    this.storage = storage || this.getBrowserStorage();
    this.sessionTimeout = sessionTimeout;
  }

  static getInstance(storage?: StorageInterface, sessionTimeout?: number): TrackingStorage {
    if (!TrackingStorage.instance) {
      TrackingStorage.instance = new TrackingStorage(storage, sessionTimeout);
    }
    return TrackingStorage.instance;
  }

  generateSessionId(): string {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    const sessionId = `${timestamp}_${random}`;
    
    this.setItem('session_id', sessionId);
    this.setItem('session_created', timestamp.toString());
    
    return sessionId;
  }

  getSessionId(): string {
    const existingSessionId = this.getItem('session_id');
    const sessionCreated = this.getItem('session_created');
    
    if (existingSessionId && sessionCreated) {
      const createdTime = parseInt(sessionCreated, 10);
      const now = Date.now();
      
      // Check if session is still valid
      if (now - createdTime < this.sessionTimeout) {
        // Update session activity
        this.setItem('session_updated', now.toString());
        return existingSessionId;
      }
    }
    
    // Session expired or doesn't exist, create new one
    return this.generateSessionId();
  }

  setUserId(userId: string | null): void {
    if (userId) {
      this.setItem('user_id', userId);
    } else {
      this.removeItem('user_id');
    }
  }

  getUserId(): string | null {
    return this.getItem('user_id');
  }

  setTrackingSource(source: any): void {
    this.setItem('tracking_source', JSON.stringify(source));
  }

  getTrackingSource(): any {
    const source = this.getItem('tracking_source');
    if (source) {
      try {
        return JSON.parse(source);
      } catch (error) {
        console.warn('[HybridTracker] Failed to parse tracking source:', error);
        return null;
      }
    }
    return null;
  }

  setFirstVisit(timestamp: number): void {
    if (!this.getItem('first_visit')) {
      this.setItem('first_visit', timestamp.toString());
    }
  }

  getFirstVisit(): number | null {
    const firstVisit = this.getItem('first_visit');
    return firstVisit ? parseInt(firstVisit, 10) : null;
  }

  setLastPageView(page: string, timestamp: number): void {
    this.setItem('last_page', page);
    this.setItem('last_page_time', timestamp.toString());
  }

  getLastPageView(): { page: string; timestamp: number } | null {
    const page = this.getItem('last_page');
    const timestamp = this.getItem('last_page_time');
    
    if (page && timestamp) {
      return {
        page,
        timestamp: parseInt(timestamp, 10)
      };
    }
    
    return null;
  }

  incrementPageViews(): number {
    const current = parseInt(this.getItem('page_views') || '0', 10);
    const newCount = current + 1;
    this.setItem('page_views', newCount.toString());
    return newCount;
  }

  getPageViews(): number {
    return parseInt(this.getItem('page_views') || '0', 10);
  }

  setConversion(conversionType: string, value?: number): void {
    const conversions = this.getConversions();
    const conversion = {
      type: conversionType,
      value: value || 0,
      timestamp: Date.now()
    };
    
    conversions.push(conversion);
    this.setItem('conversions', JSON.stringify(conversions));
  }

  getConversions(): Array<{ type: string; value: number; timestamp: number }> {
    const conversions = this.getItem('conversions');
    if (conversions) {
      try {
        return JSON.parse(conversions);
      } catch (error) {
        console.warn('[HybridTracker] Failed to parse conversions:', error);
        return [];
      }
    }
    return [];
  }

  clearSession(): void {
    const keysToRemove = [
      'session_id',
      'session_created',
      'session_updated',
      'user_id',
      'tracking_source',
      'last_page',
      'last_page_time',
      'page_views'
    ];
    
    keysToRemove.forEach(key => this.removeItem(key));
  }

  clearAll(): void {
    if (this.storage.clear) {
      this.storage.clear();
    } else {
      // Fallback: remove all known keys
      const keys = [
        'session_id',
        'session_created',
        'session_updated',
        'user_id',
        'tracking_source',
        'first_visit',
        'last_page',
        'last_page_time',
        'page_views',
        'conversions'
      ];
      
      keys.forEach(key => this.removeItem(key));
    }
  }

  private setItem(key: string, value: string): void {
    try {
      this.storage.setItem(this.storagePrefix + key, value);
    } catch (error) {
      console.warn('[HybridTracker] Storage setItem failed:', error);
    }
  }

  private getItem(key: string): string | null {
    try {
      return this.storage.getItem(this.storagePrefix + key);
    } catch (error) {
      console.warn('[HybridTracker] Storage getItem failed:', error);
      return null;
    }
  }

  private removeItem(key: string): void {
    try {
      this.storage.removeItem(this.storagePrefix + key);
    } catch (error) {
      console.warn('[HybridTracker] Storage removeItem failed:', error);
    }
  }

  private getBrowserStorage(): StorageInterface {
    if (typeof window !== 'undefined') {
      try {
        // Test if localStorage is available
        const testKey = '__ht_test__';
        window.localStorage.setItem(testKey, 'test');
        window.localStorage.removeItem(testKey);
        return window.localStorage;
      } catch (error) {
        console.warn('[HybridTracker] localStorage not available, using memory storage');
      }
    }
    
    // Fallback to memory storage
    return new MemoryStorage();
  }
}

class MemoryStorage implements StorageInterface {
  private storage: Map<string, string> = new Map();

  getItem(key: string): string | null {
    return this.storage.get(key) || null;
  }

  setItem(key: string, value: string): void {
    this.storage.set(key, value);
  }

  removeItem(key: string): void {
    this.storage.delete(key);
  }

  clear(): void {
    this.storage.clear();
  }
}