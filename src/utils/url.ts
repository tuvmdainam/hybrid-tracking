export function parseUrlParams(url: string): Record<string, string> {
  try {
    const urlObj = new URL(url);
    const params: Record<string, string> = {};
    
    urlObj.searchParams.forEach((value, key) => {
      params[key.toLowerCase()] = value;
    });
    
    return params;
  } catch (error) {
    return {};
  }
}

export function getCurrentUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.href;
  }
  return '';
}

export function getReferrer(): string {
  if (typeof document !== 'undefined') {
    return document.referrer || '';
  }
  return '';
}

export function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.toLowerCase();
  } catch (error) {
    return '';
  }
}

export function cleanUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    // Remove tracking parameters but keep UTM parameters
    const paramsToRemove = ['fbclid', 'gclid', 'zarsrc', 'zatype', 'igshid', 'ttclid'];
    
    paramsToRemove.forEach(param => {
      urlObj.searchParams.delete(param);
    });
    
    return urlObj.toString();
  } catch (error) {
    return url;
  }
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch (error) {
    return false;
  }
}

export function normalizeUtmSource(source: string): string {
  const normalized = source.toLowerCase().trim();
  
  // Map common variations
  const sourceMap: Record<string, string> = {
    'fb': 'facebook',
    'meta': 'facebook',
    'ig': 'instagram',
    'tt': 'tiktok',
    'google': 'google',
    'gg': 'google',
    'youtube': 'youtube',
    'yt': 'youtube',
    'linkedin': 'linkedin',
    'li': 'linkedin',
    'twitter': 'twitter',
    'x': 'twitter'
  };
  
  return sourceMap[normalized] || normalized;
}