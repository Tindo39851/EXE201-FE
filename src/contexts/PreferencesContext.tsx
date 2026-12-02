'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';
export type FontScale = 'sm' | 'md' | 'lg';

export interface UserPreferences {
  theme: ThemeMode;
  fontSize: FontScale;
  reducedMotion: boolean;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'dark',
  fontSize: 'md',
  reducedMotion: false,
};

const STORAGE_KEY = 'gametrust_user_preferences';

interface PreferencesContextType {
  preferences: UserPreferences;
  setTheme: (theme: ThemeMode) => void;
  setFontSize: (fontSize: FontScale) => void;
  setReducedMotion: (reducedMotion: boolean) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextType>({
  preferences: DEFAULT_PREFERENCES,
  setTheme: () => {},
  setFontSize: () => {},
  setReducedMotion: () => {},
  resetPreferences: () => {},
});

function parseStoredPreferences(raw: string | null): UserPreferences {
  if (!raw) return DEFAULT_PREFERENCES;
  try {
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      fontSize: parsed.fontSize === 'sm' || parsed.fontSize === 'lg' ? parsed.fontSize : 'md',
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function applyPreferencesToDom(prefs: UserPreferences) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = prefs.theme;
  root.dataset.fontSize = prefs.fontSize;
  root.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
  root.style.colorScheme = prefs.theme;
}

export const PreferencesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [preferences, setPreferences] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const stored = parseStoredPreferences(window.localStorage.getItem(STORAGE_KEY));
      applyPreferencesToDom(stored);
      setPreferences(stored);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    applyPreferencesToDom(preferences);
  }, [preferences]);

  const updateAndSave = useCallback((updater: (prev: UserPreferences) => UserPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      applyPreferencesToDom(next);
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: ThemeMode) => updateAndSave((prev) => ({ ...prev, theme })),
    [updateAndSave]
  );

  const setFontSize = useCallback(
    (fontSize: FontScale) => updateAndSave((prev) => ({ ...prev, fontSize })),
    [updateAndSave]
  );

  const setReducedMotion = useCallback(
    (reducedMotion: boolean) => updateAndSave((prev) => ({ ...prev, reducedMotion })),
    [updateAndSave]
  );

  const resetPreferences = useCallback(
    () => updateAndSave(() => DEFAULT_PREFERENCES),
    [updateAndSave]
  );

  return (
    <PreferencesContext.Provider
      value={{
        preferences,
        setTheme,
        setFontSize,
        setReducedMotion,
        resetPreferences,
      }}
    >
      {children}
    </PreferencesContext.Provider>
  );
};

export const usePreferences = () => useContext(PreferencesContext);
