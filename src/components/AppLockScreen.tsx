import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Delete, Fingerprint } from 'lucide-react';
import { authenticateDevice, isDeviceSecure } from '../lib/appLock';
import { getV11Strings } from '../lib/v11Strings';
import type { Locale } from '../types/finance';
import { EconiqLogo } from './EconiqLogo';

interface AppLockScreenProps {
  locale: Locale;
  expectedPin: string;
  allowBiometric?: boolean;
  onUnlock: () => void;
}

export function AppLockScreen({
  locale,
  expectedPin,
  allowBiometric = false,
  onUnlock,
}: AppLockScreenProps) {
  const v = getV11Strings(locale);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [canBiometric, setCanBiometric] = useState(false);

  useEffect(() => {
    if (!allowBiometric || !Capacitor.isNativePlatform()) return;
    void isDeviceSecure().then((sec) => setCanBiometric(sec));
  }, [allowBiometric]);

  const handleDigit = (d: string) => {
    if (pin.length >= 4) return;
    const next = pin + d;
    setError('');
    setPin(next);
    if (next.length === 4) {
      if (next === expectedPin) {
        onUnlock();
      } else {
        setError(v.wrongPin);
        window.setTimeout(() => setPin(''), 300);
      }
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleBiometric = async () => {
    const ok = await authenticateDevice('SpendZ', v.appLockDesc);
    if (ok) onUnlock();
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      id="app-lock-screen"
      className="econiq-shell px-8 py-12 flex flex-col items-center justify-between min-h-dvh"
    >
      <div className="flex flex-col items-center text-center gap-4 pt-6">
        <EconiqLogo size={56} />
        <div className="space-y-1">
          <h1 className="font-display text-[22px] font-bold text-[var(--text)]">
            SpendZ
          </h1>
          <p className="text-[13px] text-[var(--text-secondary)]">{v.enterPin}</p>
        </div>

        {/* 4-dot PIN indicator */}
        <div className="flex items-center gap-4 pt-4">
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className="w-4 h-4 rounded-full border-2 transition-all"
              style={{
                borderColor: error ? 'var(--alert)' : 'var(--primary)',
                backgroundColor:
                  idx < pin.length
                    ? error
                      ? 'var(--alert)'
                      : 'var(--primary)'
                    : 'transparent',
              }}
            />
          ))}
        </div>

        {error && (
          <p
            id="app-lock-error"
            className="text-[12.5px] font-semibold text-[var(--alert)] pt-1"
          >
            {error}
          </p>
        )}
      </div>

      {/* Numeric keypad */}
      <div className="w-full max-w-[280px] space-y-4">
        <div className="grid grid-cols-3 gap-3.5">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              id={`pin-key-${k}`}
              onClick={() => handleDigit(k)}
              className="h-16 rounded-2xl border font-display text-[24px] font-semibold text-[var(--text)] active:scale-95 transition-transform cursor-pointer tabular-nums"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--outline)',
              }}
            >
              {k}
            </button>
          ))}

          <div className="flex items-center justify-center">
            {canBiometric && (
              <button
                type="button"
                id="pin-biometric-btn"
                onClick={() => void handleBiometric()}
                aria-label={v.unlockBiometric}
                className="w-full h-16 rounded-2xl border flex items-center justify-center text-[var(--primary)] active:scale-95 transition-transform cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  borderColor: 'var(--primary)',
                }}
              >
                <Fingerprint size={26} />
              </button>
            )}
          </div>

          <button
            type="button"
            id="pin-key-0"
            onClick={() => handleDigit('0')}
            className="h-16 rounded-2xl border font-display text-[24px] font-semibold text-[var(--text)] active:scale-95 transition-transform cursor-pointer tabular-nums"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
            }}
          >
            0
          </button>

          <button
            type="button"
            id="pin-key-back"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-16 rounded-2xl border flex items-center justify-center text-[var(--text-secondary)] active:scale-95 transition-transform cursor-pointer"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
            }}
          >
            <Delete size={22} />
          </button>
        </div>

        {canBiometric && (
          <button
            type="button"
            onClick={() => void handleBiometric()}
            className="w-full py-2.5 text-[12.5px] font-semibold text-[var(--primary)] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Fingerprint size={16} />
            <span>{v.unlockBiometric}</span>
          </button>
        )}
      </div>
    </div>
  );
}
