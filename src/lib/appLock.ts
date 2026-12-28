import { Capacitor, registerPlugin } from '@capacitor/core';

interface AppLockPlugin {
  isDeviceSecure(): Promise<{ secure: boolean }>;
  authenticateDevice(opts: {
    title: string;
    description: string;
  }): Promise<{ authenticated: boolean; unavailable?: boolean }>;
}

const AppLock = registerPlugin<AppLockPlugin>('AppLock');

export async function isDeviceSecure(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await AppLock.isDeviceSecure();
    return Boolean(res?.secure);
  } catch {
    return false;
  }
}

export async function authenticateDevice(
  title: string,
  description: string
): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  try {
    const res = await AppLock.authenticateDevice({ title, description });
    return Boolean(res?.authenticated);
  } catch {
    return false;
  }
}
