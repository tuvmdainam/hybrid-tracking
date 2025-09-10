import type { AppProps } from 'next/app';
import { TrackingProvider } from '@yourcompany/hybrid-tracking/react';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <TrackingProvider
      apiEndpoint="https://api.yoursite.com/api/tracking"
      debug={process.env.NODE_ENV === 'development'}
      userId={pageProps.user?.id}
      enableAutoTracking={true}
    >
      <Component {...pageProps} />
    </TrackingProvider>
  );
}