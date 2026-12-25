import { createContext, useContext, useEffect, useState } from 'react';
import { STATE_THEMES } from '../themes/stateThemes';

const ThemeContext = createContext();

export function ThemeProvider({ children }) {
  const [activeState, setActiveState] = useState(() => localStorage.getItem('stt_theme') || 'all-india');
  const theme = STATE_THEMES[activeState] || STATE_THEMES['all-india'];

  useEffect(() => {
    localStorage.setItem('stt_theme', activeState);
    const root = document.documentElement;
    root.style.setProperty('--theme-primary', theme.colors.primary);
    root.style.setProperty('--theme-secondary', theme.colors.secondary);
    root.style.setProperty('--theme-accent', theme.colors.accent);
    root.style.setProperty('--theme-bg', theme.colors.bg);
    root.style.setProperty('--theme-surface', theme.colors.surface);
    root.style.setProperty('--theme-text', theme.colors.text);
    root.style.setProperty('--theme-muted', theme.colors.muted);
    root.style.setProperty('--theme-hero-gradient', theme.heroGradient);
    root.style.setProperty('--theme-font-heading', theme.fonts.heading);
    root.style.setProperty('--theme-font-body', theme.fonts.body);
    root.style.setProperty('--primary', theme.colors.primary);
    root.style.setProperty('--accent', theme.colors.accent);
    root.style.setProperty('--surface', theme.colors.surface);
    root.style.setProperty('--hero-font', theme.fonts.heading);
  }, [activeState, theme]);

  return (
    <ThemeContext.Provider value={{ activeState, setActiveState, theme, allThemes: STATE_THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
