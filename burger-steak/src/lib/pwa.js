/**
 * Instalación como app web (PWA), actualizaciones del service worker,
 * notificaciones del sistema y pantalla siempre encendida.
 *
 * Se importa en main.jsx ANTES de montar React para no perder el evento
 * `beforeinstallprompt`, que Chrome dispara una sola vez muy temprano.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { asset } from './base';

const isBrowser = typeof window !== 'undefined';
export const isNative = isBrowser && Boolean(window.Capacitor?.isNativePlatform?.());

let deferredPrompt = null;
let installedFlag = false;
let waitingWorker = null;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function isStandalone() {
  if (!isBrowser) return false;
  return isNative || window.matchMedia?.('(display-mode: standalone)').matches || window.matchMedia?.('(display-mode: fullscreen)').matches || window.navigator.standalone === true;
}

/** 'ios' | 'android' | 'desktop' — y si el navegador permite instalar con un botón. */
export function detectPlatform() {
  if (!isBrowser) return { os: 'desktop', browser: 'other' };
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const os = /iPhone|iPad|iPod/i.test(ua) || iPadOS ? 'ios' : /Android/i.test(ua) ? 'android' : 'desktop';
  const browser = /CriOS|FxiOS|EdgiOS/i.test(ua)
    ? 'ios-other'
    : /SamsungBrowser/i.test(ua)
      ? 'samsung'
      : /Edg\//i.test(ua)
        ? 'edge'
        : /Firefox/i.test(ua)
          ? 'firefox'
          : /Chrome|Chromium/i.test(ua)
            ? 'chrome'
            : /Safari/i.test(ua)
              ? 'safari'
              : 'other';
  const inApp = /FBAN|FBAV|Instagram|Line\/|WhatsApp|TikTok/i.test(ua);
  return { os, browser, inApp };
}

if (isBrowser && !isNative) {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installedFlag = true;
    emit();
  });
}

/** Registra el service worker y avisa cuando hay una versión nueva lista. */
export function registerServiceWorker() {
  if (!isBrowser || isNative || !('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(asset('/sw.js'));
      const track = (worker) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            waitingWorker = worker;
            emit();
          }
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorker = reg.waiting;
        emit();
      }
      reg.addEventListener('updatefound', () => track(reg.installing));
      // Revisa actualizaciones cada vez que la app vuelve al frente (útil en apps instaladas).
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && reg.update().catch(() => {}));
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      });
    } catch {
      /* sin service worker: la app funciona igual, solo sin caché offline */
    }
  });
}

export function applyUpdate() {
  waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
}

const snapshot = () => `${Boolean(deferredPrompt)}|${installedFlag}|${Boolean(waitingWorker)}`;

/** Estado de instalación para la UI. */
export function useInstall() {
  useSyncExternalStore(subscribe, snapshot, snapshot);
  const [standalone, setStandalone] = useState(isStandalone);
  useEffect(() => {
    const mq = window.matchMedia?.('(display-mode: standalone)');
    const on = () => setStandalone(isStandalone());
    mq?.addEventListener?.('change', on);
    return () => mq?.removeEventListener?.('change', on);
  }, []);
  const platform = detectPlatform();
  const installed = standalone || installedFlag;
  return {
    ...platform,
    installed,
    /** Chrome/Edge/Samsung: instalación con un clic. */
    canPrompt: Boolean(deferredPrompt) && !installed,
    /** Hay instrucciones manuales que mostrar (iOS, Firefox, navegadores dentro de apps). */
    needsManual: !installed && !deferredPrompt && !isNative,
    updateReady: Boolean(waitingWorker),
    async prompt() {
      if (!deferredPrompt) return 'unavailable';
      const ev = deferredPrompt;
      deferredPrompt = null;
      emit();
      await ev.prompt();
      const { outcome } = await ev.userChoice;
      if (outcome === 'accepted') installedFlag = true;
      emit();
      return outcome;
    },
  };
}

/* ───────────── Notificaciones del sistema ───────────── */

export const notificationsSupported = isBrowser && 'Notification' in window && !isNative;

export function notificationPermission() {
  return notificationsSupported ? Notification.permission : 'unsupported';
}

export async function requestNotifications() {
  if (!notificationsSupported) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/** Muestra una notificación del sistema (vía service worker cuando existe, para que funcione en apps instaladas). */
export async function showSystemNotification(title, { body, tag, url } = {}) {
  if (!notificationsSupported || Notification.permission !== 'granted') return false;
  const options = { body, tag, renotify: true, icon: asset('/icons/panel-192.png'), badge: asset('/icons/panel-192.png'), vibrate: [200, 100, 200], data: { url: url ?? window.location.pathname } };
  try {
    const reg = await navigator.serviceWorker?.getRegistration?.();
    if (reg) {
      await reg.showNotification(title, options);
      return true;
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

/* ───────────── Pantalla siempre encendida ───────────── */

export const wakeLockSupported = isBrowser && 'wakeLock' in navigator;

/** Mantiene la pantalla encendida mientras `enabled` sea true y la pestaña esté visible. */
export function useWakeLock(enabled) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!enabled || !wakeLockSupported) return undefined;
    let lock = null;
    let cancelled = false;
    const acquire = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (cancelled) {
          lock.release();
          return;
        }
        setActive(true);
        lock.addEventListener('release', () => setActive(false));
      } catch {
        setActive(false);
      }
    };
    const onVisible = () => document.visibilityState === 'visible' && acquire();
    acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      lock?.release().catch(() => {});
      setActive(false);
    };
  }, [enabled]);
  return active;
}

/* ───────────── Conexión ───────────── */

export function useOnline() {
  const [online, setOnline] = useState(() => (isBrowser ? navigator.onLine : true));
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => {
      window.removeEventListener('online', up);
      window.removeEventListener('offline', down);
    };
  }, []);
  return online;
}
