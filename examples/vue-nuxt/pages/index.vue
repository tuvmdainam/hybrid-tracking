<template>
  <div style="padding: 20px; font-family: Arial, sans-serif;">
    <h1>Hybrid Tracking Vue/Nuxt Example</h1>
    
    <!-- Tracking Source Info -->
    <div style="background: #f5f5f5; padding: 15px; margin-bottom: 20px;">
      <h3>Current Tracking Source</h3>
      <p><strong>Source:</strong> {{ trackingSource.utm_source || 'Not detected' }}</p>
      <p><strong>Medium:</strong> {{ trackingSource.utm_medium || 'Not detected' }}</p>
      <p><strong>Campaign:</strong> {{ trackingSource.utm_campaign || 'Not detected' }}</p>
      <p><strong>Detection Method:</strong> {{ trackingSource.detection_method }}</p>
      
      <div v-if="platformInfo">
        <h4>Platform Info</h4>
        <p><strong>Is Facebook:</strong> {{ platformInfo.isFacebook ? 'Yes' : 'No' }}</p>
        <p><strong>Is Zalo:</strong> {{ platformInfo.isZalo ? 'Yes' : 'No' }}</p>
        <p><strong>Is Google:</strong> {{ platformInfo.isGoogle ? 'Yes' : 'No' }}</p>
        <p><strong>Confidence:</strong> {{ platformInfo.confidence }}%</p>
      </div>
    </div>

    <!-- Manual Tracking Examples -->
    <div style="margin-bottom: 20px;">
      <h3>Manual Tracking Examples</h3>
      <button @click="handleButtonClick" style="margin-right: 10px;">
        Track Button Click
      </button>
      <button @click="handleConversion" style="margin-right: 10px;">
        Track Conversion
      </button>
    </div>

    <!-- Composables Example -->
    <div style="margin-bottom: 20px;">
      <h3>Composables Example</h3>
      <button @click="trackWithComposable" style="margin-right: 10px;">
        Track with Composable
      </button>
      <button @click="trackPlatformSpecific" style="margin-right: 10px;">
        Track Platform Specific
      </button>
    </div>

    <!-- Global Properties Example -->
    <div style="margin-bottom: 20px;">
      <h3>Global Properties Example</h3>
      <button @click="trackWithGlobals" style="margin-right: 10px;">
        Track with Global Properties
      </button>
    </div>

    <!-- User ID Management -->
    <div style="margin-bottom: 20px;">
      <h3>User ID Management</h3>
      <input
        v-model="userIdInput"
        type="text"
        placeholder="Enter User ID"
        style="margin-right: 10px; padding: 5px;"
      />
      <button @click="setUserIdHandler">
        Set User ID
      </button>
      <p v-if="currentUserId">Current User ID: {{ currentUserId }}</p>
    </div>

    <!-- Test URLs -->
    <div style="margin-bottom: 20px;">
      <h3>Test Detection URLs</h3>
      <p>Try these URLs to test different detection methods:</p>
      <ul>
        <li><NuxtLink to="?utm_source=facebook&utm_campaign=test">UTM Facebook</NuxtLink></li>
        <li><NuxtLink to="?fbclid=IwAR123456789">Facebook Click ID</NuxtLink></li>
        <li><NuxtLink to="?utm_source=zalo&utm_medium=social">UTM Zalo</NuxtLink></li>
        <li><NuxtLink to="?zarsrc=zalo123">Zalo Source</NuxtLink></li>
        <li><NuxtLink to="?utm_source=google&utm_medium=cpc">UTM Google</NuxtLink></li>
        <li><NuxtLink to="?gclid=Cj0KCQ123456789">Google Click ID</NuxtLink></li>
      </ul>
    </div>

    <!-- Debug Info (Development Only) -->
    <div v-if="$config.public.dev" style="background: rgba(0,0,0,0.8); color: white; padding: 15px; position: fixed; top: 0; right: 0; max-width: 300px; font-size: 12px; z-index: 9999;">
      <h4>Debug Info</h4>
      <p><strong>Session:</strong> {{ sessionId }}</p>
      <p><strong>User:</strong> {{ currentUserId || 'Anonymous' }}</p>
      <pre v-if="debugInfo" style="font-size: 10px;">{{ JSON.stringify(debugInfo, null, 2) }}</pre>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useHybridTracking, usePlatformTracking } from '@yourcompany/hybrid-tracking/vue';

// Composables
const { trackEvent: trackEventComposable, trackConversion: trackConversionComposable } = useHybridTracking();
const { trackFacebookEvent, trackZaloEvent, trackGoogleEvent } = usePlatformTracking();

// Reactive data
const userIdInput = ref('');
const currentUserId = ref('');
const trackingSource = ref({});
const platformInfo = ref(null);
const sessionId = ref('');
const debugInfo = ref(null);

onMounted(() => {
  // Get initial data using global properties
  if (process.client) {
    trackingSource.value = $getTrackingSource();
    platformInfo.value = $getPlatformInfo();
    sessionId.value = $getSessionId();
    currentUserId.value = $getUserId();
    debugInfo.value = $getDebugInfo();
  }
});

// Manual tracking with global properties
const handleButtonClick = () => {
  $trackEvent('hero_button_click', { 
    location: 'homepage',
    timestamp: new Date().toISOString()
  });
};

const handleConversion = () => {
  $trackConversion('signup', 0, {
    plan: 'free',
    source: trackingSource.value.utm_source
  });
};

// Tracking with composables
const trackWithComposable = () => {
  trackEventComposable('composable_click', {
    method: 'composable',
    timestamp: new Date().toISOString()
  });
};

const trackPlatformSpecific = () => {
  trackFacebookEvent('platform_test');
  trackZaloEvent('platform_test');
  trackGoogleEvent('platform_test');
};

// Tracking with global properties
const trackWithGlobals = () => {
  $trackEvent('global_properties_click', {
    method: 'global_properties'
  });
};

// User ID management
const setUserIdHandler = () => {
  $setUserId(userIdInput.value);
  currentUserId.value = userIdInput.value;
  alert(`User ID set to: ${userIdInput.value}`);
};
</script>