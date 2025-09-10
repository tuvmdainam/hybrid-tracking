import { useState } from 'react';
import { 
  useTracking, 
  TrackEvent, 
  TrackConversion, 
  TrackingDebug 
} from '@yourcompany/hybrid-tracking/react';

export default function HomePage() {
  const { 
    trackEvent, 
    trackConversion, 
    getTrackingSource, 
    getPlatformInfo,
    setUserId 
  } = useTracking();
  
  const [userId, setUserIdState] = useState('');
  const trackingSource = getTrackingSource();
  const platformInfo = getPlatformInfo();

  const handleButtonClick = () => {
    trackEvent('hero_button_click', { 
      location: 'homepage',
      timestamp: new Date().toISOString()
    });
  };

  const handleConversion = () => {
    trackConversion('signup', 0, {
      plan: 'free',
      source: trackingSource.utm_source
    });
  };

  const handleSetUserId = () => {
    setUserId(userId);
    alert(`User ID set to: ${userId}`);
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      {/* Debug Panel */}
      <TrackingDebug />
      
      <h1>Hybrid Tracking React Example</h1>
      
      {/* Tracking Source Info */}
      <div style={{ background: '#f5f5f5', padding: '15px', marginBottom: '20px' }}>
        <h3>Current Tracking Source</h3>
        <p><strong>Source:</strong> {trackingSource.utm_source || 'Not detected'}</p>
        <p><strong>Medium:</strong> {trackingSource.utm_medium || 'Not detected'}</p>
        <p><strong>Campaign:</strong> {trackingSource.utm_campaign || 'Not detected'}</p>
        <p><strong>Detection Method:</strong> {trackingSource.detection_method}</p>
        
        {platformInfo && (
          <>
            <h4>Platform Info</h4>
            <p><strong>Is Facebook:</strong> {platformInfo.isFacebook ? 'Yes' : 'No'}</p>
            <p><strong>Is Zalo:</strong> {platformInfo.isZalo ? 'Yes' : 'No'}</p>
            <p><strong>Is Google:</strong> {platformInfo.isGoogle ? 'Yes' : 'No'}</p>
            <p><strong>Confidence:</strong> {platformInfo.confidence}%</p>
          </>
        )}
      </div>

      {/* Manual Tracking Examples */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Manual Tracking Examples</h3>
        <button onClick={handleButtonClick} style={{ marginRight: '10px' }}>
          Track Button Click
        </button>
        <button onClick={handleConversion} style={{ marginRight: '10px' }}>
          Track Conversion
        </button>
      </div>

      {/* Declarative Tracking Examples */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Declarative Tracking Examples</h3>
        
        <TrackEvent eventType="component_viewed" eventData={{ component: 'hero_section' }}>
          <div style={{ background: '#e3f2fd', padding: '10px', margin: '10px 0' }}>
            This component tracks a view event when mounted
          </div>
        </TrackEvent>

        <TrackEvent 
          eventType="cta_clicked" 
          eventData={{ location: 'hero' }}
          trigger="click"
        >
          <button style={{ background: '#4caf50', color: 'white', padding: '10px 20px', border: 'none' }}>
            Click to Track Event
          </button>
        </TrackEvent>

        <TrackConversion
          conversionType="newsletter_signup"
          value={5}
          eventData={{ source: 'homepage' }}
          trigger="click"
        >
          <button style={{ background: '#ff9800', color: 'white', padding: '10px 20px', border: 'none', marginLeft: '10px' }}>
            Click to Track Conversion
          </button>
        </TrackConversion>
      </div>

      {/* User ID Management */}
      <div style={{ marginBottom: '20px' }}>
        <h3>User ID Management</h3>
        <input
          type="text"
          value={userId}
          onChange={(e) => setUserIdState(e.target.value)}
          placeholder="Enter User ID"
          style={{ marginRight: '10px', padding: '5px' }}
        />
        <button onClick={handleSetUserId}>
          Set User ID
        </button>
      </div>

      {/* Test URLs */}
      <div style={{ marginBottom: '20px' }}>
        <h3>Test Detection URLs</h3>
        <p>Try these URLs to test different detection methods:</p>
        <ul>
          <li><a href="?utm_source=facebook&utm_campaign=test">UTM Facebook</a></li>
          <li><a href="?fbclid=IwAR123456789">Facebook Click ID</a></li>
          <li><a href="?utm_source=zalo&utm_medium=social">UTM Zalo</a></li>
          <li><a href="?zarsrc=zalo123">Zalo Source</a></li>
          <li><a href="?utm_source=google&utm_medium=cpc">UTM Google</a></li>
          <li><a href="?gclid=Cj0KCQ123456789">Google Click ID</a></li>
        </ul>
      </div>
    </div>
  );
}