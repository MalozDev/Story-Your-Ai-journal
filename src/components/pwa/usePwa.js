'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { subscribeToPush, unsubscribeFromPush } from '@/server/actions/push';

const noop = () => () => {};
const onInstallable = (cb) => {
  window.addEventListener('story:installable', cb);
  return () => window.removeEventListener('story:installable', cb);
};

/** Reads a browser-only value without a hydration mismatch. */
const useClient = (read, serverValue, subscribe = noop) => useSyncExternalStore(subscribe, read, () => serverValue);

function urlBase64ToUint8Array(base64) {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(padded);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Install state: is the app installed, can we show the browser's install dialog, is this iOS. */
export function useInstall() {
  const standalone = useClient(
    () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true,
    false,
  );
  const ios = useClient(() => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), false);
  const canPrompt = useClient(() => Boolean(window.__storyInstallPrompt), false, onInstallable);

  const install = useCallback(async () => {
    const prompt = window.__storyInstallPrompt;
    if (!prompt) return false;
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    window.__storyInstallPrompt = null;
    window.dispatchEvent(new Event('story:installable'));
    return outcome === 'accepted';
  }, []);

  return { standalone, ios, canPrompt, install };
}

/**
 * Push state for this device.
 * status: 'unsupported' | 'needs-install' (iOS outside the home screen) | 'blocked' | 'off' | 'on' | 'loading'
 */
export function usePush() {
  const { standalone, ios } = useInstall();
  const supported = useClient(() => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, null);
  const [subscription, setSubscription] = useState(undefined); // undefined = still checking
  const [permission, setPermission] = useState('default');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supported) return;
    let active = true;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!active) return;
        setPermission(Notification.permission);
        setSubscription(sub);
      })
      .catch(() => active && setSubscription(null));
    return () => {
      active = false;
    };
  }, [supported]);

  const enable = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') return false;
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
        }));
      const saved = await subscribeToPush(sub.toJSON());
      if (!saved.ok) {
        setError(saved.error);
        return false;
      }
      setSubscription(sub);
      return true;
    } catch {
      setError('Could not turn on notifications in this browser.');
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      if (subscription) {
        await unsubscribeFromPush(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setSubscription(null);
    } finally {
      setBusy(false);
    }
  }, [subscription]);

  let status;
  if (supported === null || (supported && subscription === undefined)) status = 'loading';
  else if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) status = 'unsupported';
  else if (ios && !standalone && !supported) status = 'needs-install';
  else if (!supported) status = 'unsupported';
  else if (permission === 'denied') status = 'blocked';
  else status = subscription ? 'on' : 'off';

  return { status, busy, error, enable, disable };
}
