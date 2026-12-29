interface TelegramHapticFeedback {
  impactOccurred?: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
  notificationOccurred?: (type: 'error' | 'success' | 'warning') => void;
}

interface TelegramCloudStorage {
  setItem?: (key: string, value: string, cb?: (err: Error | null, stored?: boolean) => void) => void;
  getItem?: (key: string, cb: (err: Error | null, value?: string) => void) => void;
}

interface TelegramWebApp {
  initData?: string;
  colorScheme?: 'light' | 'dark';
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  HapticFeedback?: TelegramHapticFeedback;
  CloudStorage?: TelegramCloudStorage;
  isVersionAtLeast?: (version: string) => boolean;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

function getWebApp(): TelegramWebApp | null {
  if (typeof window === 'undefined') return null;
  const wa = window.Telegram?.WebApp;
  if (!wa) return null;
  // Detect actual Telegram environment (outside TG the script creates a shell with empty initData)
  if (!wa.initData && typeof wa.ready !== 'function') return null;
  return wa;
}

export function isTelegramMiniApp(): boolean {
  const wa = getWebApp();
  return Boolean(wa && wa.initData && wa.initData.length > 0);
}

export function initTelegramWebApp(): void {
  try {
    const wa = getWebApp();
    if (!wa) return;
    wa.ready?.();
    if (isTelegramMiniApp()) {
      wa.expand?.();
    }
  } catch {
    // Graceful no-op outside Telegram
  }
}

export function syncTelegramChromeColors(isDark: boolean): void {
  try {
    if (!isTelegramMiniApp()) return;
    const wa = getWebApp();
    const bg = isDark ? '#111413' : '#F8F7F4';
    wa?.setHeaderColor?.(bg);
    wa?.setBackgroundColor?.(bg);
  } catch {
    // Ignore on unsupported Telegram versions
  }
}

export function getTelegramColorScheme(): 'light' | 'dark' | null {
  try {
    if (!isTelegramMiniApp()) return null;
    const scheme = getWebApp()?.colorScheme;
    return scheme === 'dark' || scheme === 'light' ? scheme : null;
  } catch {
    return null;
  }
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    if (!isTelegramMiniApp()) return;
    getWebApp()?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    // Ignore
  }
}

export function hapticNotify(type: 'success' | 'warning' | 'error'): void {
  try {
    if (!isTelegramMiniApp()) return;
    getWebApp()?.HapticFeedback?.notificationOccurred?.(type);
  } catch {
    // Ignore
  }
}

export function syncCloudBackup(key: string, jsonPayload: string): void {
  try {
    if (!isTelegramMiniApp()) return;
    const wa = getWebApp();
    if (!wa?.CloudStorage?.setItem) return;
    if (jsonPayload.length > 4000) return; // Telegram CloudStorage item limit is 4096 bytes
    wa.CloudStorage.setItem(key, jsonPayload);
  } catch {
    // Ignore cloud backup failures silently
  }
}
