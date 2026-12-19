import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class StudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Unexpected studio error',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="login-page">
          <div className="login-card" style={{ textAlign: 'center' }}>
            <div style={{ fontWeight: 900, fontSize: 18, color: '#881d38', marginBottom: 6 }}>
              Samachar Banao Recovery
            </div>
            <p style={{ fontSize: 13, color: '#675c61', margin: '0 0 14px' }}>
              {this.state.message}
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ui-btn primary"
                onClick={() => window.location.reload()}
              >
                Reload Studio
              </button>
              <button
                type="button"
                className="ui-btn"
                onClick={() => {
                  try {
                    localStorage.removeItem('news-banno-remote-feed-v1');
                  } catch {
                    // ignore
                  }
                  window.location.reload();
                }}
              >
                Reset Cache & Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

try {
  const cleanUrl = new URL(window.location.href);
  if (cleanUrl.searchParams.has('ota')) {
    cleanUrl.searchParams.delete('ota');
    window.history.replaceState(window.history.state, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  }
} catch {
  // ignore URL cleanup error
}

const isCapacitorNative =
  Boolean((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';

if ('serviceWorker' in navigator && import.meta.env.PROD && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    if (isCapacitorNative) {
      // Unregister web service workers inside Capacitor APK WebView so local/OTA assets never get stuck
      void navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
    } else {
      void navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StudioErrorBoundary>
      <App />
    </StudioErrorBoundary>
  </React.StrictMode>
);
