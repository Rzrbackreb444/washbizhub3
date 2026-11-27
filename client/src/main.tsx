import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { initWebVitals } from "./lib/webVitals";
import { initCwvBeacon } from "./lib/cwv-beacon";
import { installGlobalErrorReporter, isChunkLoadError, handleChunkLoadError } from "./lib/error-reporter";

// Global handler for stale dynamic-import failures (version skew after a deploy).
// Reload guarded by sessionStorage cooldown so a truly broken build can't loop.
window.addEventListener('unhandledrejection', (event) => {
  if (isChunkLoadError(event.reason)) {
    event.preventDefault();
    handleChunkLoadError();
  }
});

installGlobalErrorReporter();
initWebVitals();
initCwvBeacon();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then((registration) => {
        console.log('SW registered:', registration.scope);
      })
      .catch((error) => {
        console.log('SW registration failed:', error);
      });
  });
}

createRoot(document.getElementById("root")!).render(<App />);
