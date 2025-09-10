import type { RetryConfig, TrackingConfig } from '../core/types';

export class ApiClient {
  private config: TrackingConfig;
  private retryConfig: RetryConfig;

  constructor(config: TrackingConfig) {
    this.config = config;
    this.retryConfig = {
      maxAttempts: config.retryAttempts || 3,
      baseDelay: config.retryDelay || 1000,
      maxDelay: 10000,
      exponentialFactor: 2
    };
  }

  async post<T = any>(endpoint: string, data: any): Promise<T> {
    return this.makeRequest(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.config.customHeaders
      },
      body: JSON.stringify(data)
    });
  }

  async get<T = any>(endpoint: string): Promise<T> {
    return this.makeRequest(endpoint, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.config.customHeaders
      }
    });
  }

  private async makeRequest<T>(endpoint: string, options: RequestInit): Promise<T> {
    const url = this.buildUrl(endpoint);
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.retryConfig.maxAttempts; attempt++) {
      try {
        if (this.config.debug) {
          console.log(`[HybridTracker] API Request (attempt ${attempt}):`, { url, options });
        }

        const response = await fetch(url, options);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (this.config.debug) {
          console.log('[HybridTracker] API Response:', result);
        }

        return result;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        if (this.config.debug) {
          console.warn(`[HybridTracker] API Request failed (attempt ${attempt}):`, lastError);
        }

        if (attempt < this.retryConfig.maxAttempts) {
          const delay = this.calculateRetryDelay(attempt);
          await this.sleep(delay);
        }
      }
    }

    throw lastError || new Error('API request failed');
  }

  private buildUrl(endpoint: string): string {
    const baseUrl = this.config.apiEndpoint.replace(/\/$/, '');
    const cleanEndpoint = endpoint.replace(/^\//, '');
    return `${baseUrl}/${cleanEndpoint}`;
  }

  private calculateRetryDelay(attempt: number): number {
    const delay = this.retryConfig.baseDelay * Math.pow(this.retryConfig.exponentialFactor, attempt - 1);
    return Math.min(delay, this.retryConfig.maxDelay);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export function validateApiEndpoint(endpoint: string): boolean {
  try {
    new URL(endpoint);
    return true;
  } catch {
    return false;
  }
}

export function buildTrackingPayload(data: any): any {
  const timestamp = new Date().toISOString();
  
  return {
    timestamp,
    ...data,
    _version: '1.0.0',
    _sdk: 'hybrid-tracking'
  };
}