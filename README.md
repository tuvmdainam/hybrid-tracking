# 🔍 Hybrid Tracking Library Project

## 📋 Project Overview

Create a comprehensive hybrid tracking library that automatically detects traffic sources from Facebook, Zalo, Google, and other platforms using a 5-level priority detection system. The library should be framework-agnostic with specific adapters for React, Vue, and Vanilla JavaScript.

## 🎯 Project Goals

1. **Build NPM Package**: Create a publishable TypeScript library with multiple framework adapters
2. **Hybrid Detection**: Implement 5-level priority system for maximum tracking accuracy  
3. **Multi-Framework Support**: React hooks/provider, Vue composables/plugin, Vanilla JS API
4. **Auto-Tracking**: Automatic page views, route changes, and user interactions
5. **Conversion Tracking**: Built-in conversion and revenue attribution system
6. **Production Ready**: Full TypeScript, tests, documentation, and CI/CD

## 🏗️ Technical Architecture

### Detection Priority System
```
Priority 1: UTM Parameters (utm_source, utm_medium, utm_campaign) - 100% accuracy
Priority 2: Platform Click IDs (fbclid, gclid, zarsrc, etc.) - 95% accuracy  
Priority 3: Browser User-Agent Detection (Zalo/Facebook in-app browsers) - 90% accuracy
Priority 4: Referrer Domain Detection (facebook.com, zalo.me, etc.) - 85% accuracy
Priority 5: Direct Traffic (fallback when nothing detected) - 80% accuracy
```

### Supported Platforms
- **Facebook**: UTM + fbclid + User-Agent (FB_IAB, FBAN, FBAV) + Referrer
- **Zalo**: UTM + zarsrc/zatype + User-Agent (ZaloPC, ZaloMobile) + Referrer  
- **Google**: UTM + gclid + Referrer detection
- **Instagram**: UTM + igshid + Referrer
- **TikTok**: UTM + ttclid + Referrer
- **Other platforms**: UTM + Referrer detection

## 📁 Project Structure

```
hybrid-tracking/
├── src/
│   ├── core/
│   │   ├── types.ts              # TypeScript interfaces & types
│   │   ├── detector.ts           # Core traffic source detection logic
│   │   ├── tracker.ts            # Main tracking class with API calls
│   │   └── storage.ts            # Session & localStorage management
│   ├── adapters/
│   │   ├── react/
│   │   │   ├── index.ts          # Main React exports
│   │   │   ├── hooks.ts          # useHybridTracking hook
│   │   │   └── provider.tsx      # TrackingProvider context
│   │   ├── vue/
│   │   │   ├── index.ts          # Main Vue exports
│   │   │   ├── composables.ts    # useHybridTracking composable
│   │   │   └── plugin.ts         # Vue plugin
│   │   └── vanilla/
│   │       └── index.ts          # Vanilla JS API with utilities
│   ├── utils/
│   │   ├── url.ts                # URL parsing utilities
│   │   ├── browser.ts            # Browser detection helpers
│   │   └── api.ts                # HTTP request utilities
│   └── index.ts                  # Main package export
├── dist/                         # Built files (generated)
├── examples/
│   ├── react-nextjs/            # Next.js integration example
│   ├── vue-nuxt/                # Nuxt.js integration example
│   ├── vanilla-html/            # Plain HTML/JS example
│   └── backend-nodejs/          # Node.js backend example
├── tests/
│   ├── core/                    # Core functionality tests
│   ├── adapters/                # Framework adapter tests
│   └── integration/             # End-to-end tests
├── docs/
│   ├── installation.md
│   ├── react-guide.md
│   ├── vue-guide.md
│   ├── vanilla-guide.md
│   └── api-reference.md
├── package.json                 # Package configuration
├── tsconfig.json               # TypeScript configuration
├── rollup.config.js            # Build configuration
├── jest.config.js              # Test configuration
├── .github/
│   └── workflows/
│       └── ci.yml              # GitHub Actions CI/CD
└── README.md                   # This file
```

## 🔧 Implementation Requirements

### Core Library (src/core/)

#### types.ts
```typescript
export interface TrackingConfig {
  apiEndpoint: string;
  debug?: boolean;
  sessionTimeout?: number;
  enableAutoTracking?: boolean;
  customHeaders?: Record<string, string>;
  retryAttempts?: number;
  retryDelay?: number;
}

export interface TrackingSource {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_term: string | null;
  utm_content: string | null;
  fbclid?: string | null;
  gclid?: string | null;
  zarsrc?: string | null;
  tracking_type: 'utm' | 'platform_detection' | 'browser_detection' | 'referrer_detection' | 'direct';
  detection_method: string;
  raw_referrer?: string;
  user_agent_snippet?: string;
}

export interface TrackingEvent {
  sessionId: string;
  userId?: string | null;
  page: string;
  eventType: string;
  eventData?: Record<string, any>;
  timestamp: string;
  url: string;
  user_agent: string;
}

export interface ConversionEvent {
  sessionId: string;
  conversionType: string;
  conversionValue?: number;
  page: string;
  eventData?: Record<string, any>;
  timestamp: string;
}
```

#### detector.ts
Must implement:
- `detectTrafficSource()`: Main detection logic with 5-level priority
- `detectZaloBrowser()`: Detect Zalo in-app browser via User-Agent
- `detectFacebookBrowser()`: Detect Facebook in-app browser via User-Agent
- `getDebugInfo()`: Return detailed detection information for debugging

Detection patterns:
- **Zalo**: /ZaloPC/i, /ZaloMobile/i, /Zalo/i, /ZaloBrowser/i
- **Facebook**: /FBAN/i, /FBAV/i, /FBSV/i, /FB_IAB/i, /FBBV/i, /FacebookApp/i

#### tracker.ts
Must implement:
- `HybridTracker` class with full functionality
- `trackEvent()`: Track custom events with retry logic
- `trackPageView()`: Auto and manual page view tracking
- `trackConversion()`: Conversion tracking with monetary value
- `setUserId()`: Associate tracking with user ID
- Auto-tracking initialization for page loads, route changes, focus events

#### storage.ts
Must implement:
- `TrackingStorage` class (singleton pattern)
- `generateSessionId()`: Unique session ID generation
- `getSessionId()`, `setUserId()`, `getUserId()`: Storage management
- `clearSession()`, `clearAll()`: Cleanup methods

### Framework Adapters

#### React Adapter (src/adapters/react/)
- `useHybridTracking()`: Main React hook with auto-tracking
- `usePlatformTracking()`: Platform-specific tracking hook
- `TrackingProvider`: Context provider for app-wide tracking
- `useTracking()`: Hook to consume tracking context
- Integration with Next.js router for route change tracking

#### Vue Adapter (src/adapters/vue/)  
- `useHybridTracking()`: Vue 3 composable with auto-tracking
- Vue plugin for global installation
- Integration with Vue Router for route change tracking
- Global properties: `$trackEvent`, `$trackConversion`, `$trackPageView`

#### Vanilla JS Adapter (src/adapters/vanilla/)
- `VanillaHybridTracker` class extending core tracker
- Auto-tracking via data attributes (`data-track`, `data-track-form`)
- Utility methods: `trackClick()`, `trackFormSubmit()`, `trackScroll()`
- Event delegation for dynamic content

## 🧪 Testing Requirements

### Unit Tests
- Core detection logic with various URL patterns
- Storage functionality
- API request handling with retry logic
- Framework adapters functionality

### Integration Tests  
- End-to-end tracking flows
- Multi-platform detection scenarios
- Framework integration testing
- Backend API integration

### Test Scenarios
```javascript
// URL test cases
const testCases = [
  {
    url: 'https://site.com/?utm_source=facebook&utm_campaign=test',
    expected: { source: 'facebook', method: 'utm_parameters' }
  },
  {
    url: 'https://site.com/?fbclid=IwY2xjawMs1_Bl...',
    expected: { source: 'facebook', method: 'fbclid_parameter' }
  },
  {
    userAgent: 'Mozilla/5.0... FB_IAB/FB4A...',
    expected: { source: 'facebook', method: 'facebook_user_agent' }
  },
  {
    referrer: 'https://www.facebook.com/',
    expected: { source: 'facebook', method: 'facebook_referrer' }
  },
  {
    userAgent: 'Mozilla/5.0... ZaloPC/1.0...',
    expected: { source: 'zalo', method: 'zalo_user_agent' }
  }
];
```

## 📦 Build & Package Configuration

### package.json
```json
{
  "name": "@yourcompany/hybrid-tracking",
  "version": "1.0.0",
  "main": "dist/index.js",
  "module": "dist/index.esm.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.esm.js",
      "require": "./dist/index.js",
      "types": "./dist/index.d.ts"
    },
    "./react": {
      "import": "./dist/react.esm.js",
      "require": "./dist/react.js",
      "types": "./dist/react.d.ts"
    },
    "./vue": {
      "import": "./dist/vue.esm.js", 
      "require": "./dist/vue.js",
      "types": "./dist/vue.d.ts"
    },
    "./vanilla": {
      "import": "./dist/vanilla.esm.js",
      "require": "./dist/vanilla.js", 
      "types": "./dist/vanilla.d.ts"
    }
  }
}
```

### Build Targets
- CommonJS for Node.js
- ESM for modern bundlers  
- UMD for browser CDN
- TypeScript declarations
- Separate builds for each adapter

## 🌐 Backend Integration

### API Endpoints Required

#### POST /api/tracking
```typescript
interface TrackingRequest {
  // UTM & Platform Detection
  utm_source: string;
  utm_medium: string; 
  utm_campaign: string;
  utm_term?: string;
  utm_content?: string;
  fbclid?: string;
  gclid?: string;
  zarsrc?: string;
  tracking_type: string;
  detection_method: string;
  raw_referrer?: string;
  
  // Event Data
  sessionId: string;
  userId?: string;
  page: string;
  eventType: string;
  eventData?: Record<string, any>;
  timestamp: string;
  url: string;
  user_agent: string;
}

interface TrackingResponse {
  success: boolean;
  trackingId?: string;
  detectionInfo?: {
    source: string;
    method: string;
    type: string;
  };
  error?: string;
}
```

#### POST /api/tracking/conversion
```typescript
interface ConversionRequest {
  sessionId: string;
  conversionType: string;
  conversionValue?: number;
  page: string;
  eventData?: Record<string, any>;
  timestamp: string;
}
```

### MongoDB Schema
```typescript
const trackingSchema = new mongoose.Schema({
  // UTM Parameters
  utm_source: { type: String, required: true },
  utm_medium: { type: String, required: true },
  utm_campaign: { type: String, required: true },
  utm_term: { type: String, default: null },
  utm_content: { type: String, default: null },
  
  // Platform-specific IDs
  fbclid: { type: String, default: null },
  gclid: { type: String, default: null },
  zarsrc: { type: String, default: null },
  zatype: { type: String, default: null },
  
  // Detection metadata
  tracking_type: { 
    type: String, 
    enum: ['utm', 'platform_detection', 'browser_detection', 'referrer_detection', 'direct'],
    required: true
  },
  detection_method: { type: String, required: true },
  
  // User & Session
  sessionId: { type: String, required: true },
  userId: { type: String, default: null },
  
  // Events
  events: [{
    type: { type: String, required: true },
    page: String,
    timestamp: { type: Date, default: Date.now },
    data: mongoose.Schema.Types.Mixed
  }],
  
  // Conversion
  converted: { type: Boolean, default: false },
  conversionType: String,
  conversionValue: { type: Number, default: 0 },
}, {
  timestamps: true,
  collection: 'user_tracking'
});
```

## 📖 Usage Examples

### React/Next.js
```jsx
// _app.js
import { TrackingProvider } from '@yourcompany/hybrid-tracking/react';

function MyApp({ Component, pageProps }) {
  return (
    <TrackingProvider 
      config={{ 
        apiEndpoint: 'https://api.yoursite.com/api/tracking',
        debug: process.env.NODE_ENV === 'development'
      }}
      userId={user?.id}
    >
      <Component {...pageProps} />
    </TrackingProvider>
  );
}

// Component
import { useTracking } from '@yourcompany/hybrid-tracking/react';

function Button() {
  const { trackEvent, trackConversion } = useTracking();
  
  const handleClick = () => {
    trackEvent('button_click', { location: 'hero' });
  };
  
  const handleComplete = () => {
    trackConversion('purchase', 299.99, { product: 'premium' });
  };
  
  return <button onClick={handleClick}>Track Me</button>;
}
```

### Vue.js
```javascript
// main.js
import { createApp } from 'vue';
import TrackingPlugin from '@yourcompany/hybrid-tracking/vue';

app.use(TrackingPlugin, {
  apiEndpoint: 'https://api.yoursite.com/api/tracking'
});
```

```vue
<!-- Component -->
<template>
  <button @click="handleClick">Track Me</button>
</template>

<script setup>
import { useHybridTracking } from '@yourcompany/hybrid-tracking/vue';

const { trackEvent } = useHybridTracking({
  apiEndpoint: 'https://api.yoursite.com/api/tracking'
});

const handleClick = () => trackEvent('button_click', { location: 'hero' });
</script>
```

### Vanilla JavaScript
```javascript
import HybridTracker from '@yourcompany/hybrid-tracking';

const tracker = new HybridTracker({
  apiEndpoint: 'https://api.yoursite.com/api/tracking',
  debug: true,
  enableAutoTracking: true
});

// Manual tracking
tracker.trackEvent('custom_event', { data: 'value' });

// Utility tracking
tracker.trackClick('.cta-button', 'cta_click');
tracker.trackScroll(75, 'scroll_depth');

// Auto-tracking with data attributes
// <button data-track='{"event":"click","location":"hero"}'>Click</button>
```

## 🚀 Deployment & Publishing

### NPM Publishing
```bash
# Build package
npm run build

# Run tests
npm test

# Lint code  
npm run lint

# Publish to NPM
npm publish --access=public
```

### CI/CD Pipeline (.github/workflows/ci.yml)
```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main ]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm test
      - run: npm run build
      
  publish:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
          registry-url: 'https://registry.npmjs.org'
      - run: npm ci
      - run: npm run build
      - run: npm publish --access=public
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
```

## 📊 Analytics Dashboard (Optional)

Create reporting endpoints:
- `GET /api/reports/sources` - Traffic sources performance
- `GET /api/reports/campaigns` - Campaign effectiveness  
- `GET /api/reports/detection-methods` - Detection accuracy analysis
- `GET /api/reports/platform-comparison` - Facebook vs Zalo performance
- `GET /api/reports/timeline` - Time-based analytics

## 🔍 Debug & Testing Tools

### Debug Mode Features
- Console logging with detailed detection info
- URL parameter analysis
- User-Agent parsing results
- Referrer detection results
- API request/response logging
- Detection confidence scores

### Testing Utilities  
- URL generation helpers for testing
- Mock detection scenarios
- Performance benchmarks
- Browser compatibility tests

## ✅ Success Criteria

1. **✅ Package Published**: Library available on NPM with proper versioning
2. **✅ Multi-Framework**: Working adapters for React, Vue, and Vanilla JS
3. **✅ Detection Accuracy**: 95%+ traffic source detection accuracy
4. **✅ Auto-Tracking**: Automatic page views and route changes
5. **✅ Type Safety**: Full TypeScript support with strict typing
6. **✅ Documentation**: Comprehensive guides and API reference
7. **✅ Testing**: 90%+ test coverage with integration tests
8. **✅ Performance**: <5kb gzipped bundle size for core library
9. **✅ Browser Support**: Works on all modern browsers (IE11+)
10. **✅ Production Ready**: Error handling, retry logic, GDPR compliance

## 🎯 Key Features Validation

- [ ] Facebook detection via fbclid, User-Agent (FB_IAB), and referrer
- [ ] Zalo detection via User-Agent (ZaloPC, ZaloMobile) and referrer  
- [ ] Google detection via gclid and referrer
- [ ] UTM parameter parsing and prioritization
- [ ] Session management and user identification
- [ ] Conversion tracking with monetary values
- [ ] Retry logic with exponential backoff
- [ ] TypeScript definitions for all APIs
- [ ] React hooks with Next.js router integration
- [ ] Vue composables with Vue Router integration
- [ ] Vanilla JS with auto-tracking via data attributes
- [ ] Comprehensive error handling and debugging
- [ ] NPM package with proper exports and tree-shaking
- [ ] Backend integration examples for Node.js/Express

## 📋 Implementation Checklist

### Phase 1: Core Library
- [ ] Setup project structure and build system
- [ ] Implement TypeScript interfaces and types
- [ ] Create traffic source detection logic (5-level priority)
- [ ] Build main HybridTracker class
- [ ] Add session and storage management
- [ ] Implement retry logic and error handling

### Phase 2: Framework Adapters
- [ ] React hooks and provider implementation
- [ ] Vue composables and plugin implementation  
- [ ] Vanilla JS API with utilities
- [ ] Auto-tracking for all adapters
- [ ] Route change detection integration

### Phase 3: Testing & Documentation
- [ ] Unit tests for core functionality
- [ ] Integration tests for adapters
- [ ] Example projects for each framework
- [ ] API documentation and guides
- [ ] Performance testing and optimization

### Phase 4: Publishing & CI/CD
- [ ] NPM package configuration
- [ ] GitHub Actions pipeline
- [ ] Semantic versioning setup
- [ ] Package publishing automation
- [ ] Documentation website (optional)

This comprehensive specification should provide everything needed to build a production-ready hybrid tracking library that automatically detects traffic from Facebook, Zalo, and other platforms with maximum accuracy.