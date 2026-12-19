'use client';

import { useEffect } from 'react';

/**
 * Registers the service worker and keeps the browser's install prompt for later
 * (it fires once, often before the settings screen is open).
 */
export default function PwaRegister() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {});
    }
    const keep = (event) => {
      event.preventDefault();
      window.__storyInstallPrompt = event;
      window.dispatchEvent(new Event('story:installable'));
    };
    const installed = () => {
      window.__storyInstallPrompt = null;
      window.dispatchEvent(new Event('story:installable'));
    };
    window.addEventListener('beforeinstallprompt', keep);
    window.addEventListener('appinstalled', installed);
    return () => {
      window.removeEventListener('beforeinstallprompt', keep);
      window.removeEventListener('appinstalled', installed);
    };
  }, []);
  return null;
}
