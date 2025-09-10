export function getUserAgent(): string {
  if (typeof navigator !== 'undefined') {
    return navigator.userAgent || '';
  }
  return '';
}

export function detectZaloBrowser(userAgent?: string): boolean {
  const ua = userAgent || getUserAgent();
  const zaloPatterns = [
    /ZaloPC/i,
    /ZaloMobile/i,
    /Zalo/i,
    /ZaloBrowser/i
  ];
  
  return zaloPatterns.some(pattern => pattern.test(ua));
}

export function detectFacebookBrowser(userAgent?: string): boolean {
  const ua = userAgent || getUserAgent();
  const facebookPatterns = [
    /FBAN/i,
    /FBAV/i,
    /FBSV/i,
    /FB_IAB/i,
    /FBBV/i,
    /FacebookApp/i
  ];
  
  return facebookPatterns.some(pattern => pattern.test(ua));
}

export function detectInstagramBrowser(userAgent?: string): boolean {
  const ua = userAgent || getUserAgent();
  const instagramPatterns = [
    /Instagram/i,
    /IGAB/i
  ];
  
  return instagramPatterns.some(pattern => pattern.test(ua));
}

export function detectTikTokBrowser(userAgent?: string): boolean {
  const ua = userAgent || getUserAgent();
  const tiktokPatterns = [
    /TikTok/i,
    /musical_ly/i,
    /BytedanceWebview/i
  ];
  
  return tiktokPatterns.some(pattern => pattern.test(ua));
}

export function detectMobileBrowser(userAgent?: string): boolean {
  const ua = userAgent || getUserAgent();
  return /Mobile|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
}

export function getBrowserInfo(userAgent?: string) {
  const ua = userAgent || getUserAgent();
  
  return {
    isZalo: detectZaloBrowser(ua),
    isFacebook: detectFacebookBrowser(ua),
    isInstagram: detectInstagramBrowser(ua),
    isTikTok: detectTikTokBrowser(ua),
    isMobile: detectMobileBrowser(ua),
    userAgent: ua
  };
}

export function extractUserAgentSnippet(userAgent?: string): string {
  const ua = userAgent || getUserAgent();
  
  // Extract relevant parts for tracking
  const patterns = [
    /ZaloPC[^\s]*/i,
    /ZaloMobile[^\s]*/i,
    /Zalo[^\s]*/i,
    /FBAN[^\s]*/i,
    /FBAV[^\s]*/i,
    /FB_IAB[^\s]*/i,
    /Instagram[^\s]*/i,
    /TikTok[^\s]*/i
  ];
  
  for (const pattern of patterns) {
    const match = ua.match(pattern);
    if (match) {
      return match[0];
    }
  }
  
  return '';
}