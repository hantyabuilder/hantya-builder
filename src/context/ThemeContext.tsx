import React, { createContext, useContext, useState, useEffect } from 'react';
import { WorkspaceTheme } from '../types';

interface ThemeContextType {
  currentTheme: WorkspaceTheme;
  setTheme: (theme: WorkspaceTheme) => void;
  themes: WorkspaceTheme[];
}

const DEFAULT_THEMES: WorkspaceTheme[] = [
  {
    id: 'deep-space',
    name: 'Deep Space',
    colors: {
      background: '#050505',
      foreground: '#e4e4e7',
      border: '#27272a',
      accent: '#6366f1',
      accentForeground: '#ffffff',
      terminalBg: '#030303',
      terminalFg: '#a5b4fc',
      terminalCursor: '#6366f1',
      artifactBg: '#09090b',
      artifactHeader: '#18181b'
    }
  },
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    colors: {
      background: '#0a0a0f',
      foreground: '#00ffcc',
      border: '#ff0055',
      accent: '#ff0055',
      accentForeground: '#ffffff',
      terminalBg: '#050508',
      terminalFg: '#00ffcc',
      terminalCursor: '#ff0055',
      artifactBg: '#0d0d14',
      artifactHeader: '#1a1a2e'
    }
  },
  {
    id: 'monochrome',
    name: 'Monochrome',
    colors: {
      background: '#ffffff',
      foreground: '#000000',
      border: '#e5e7eb',
      accent: '#000000',
      accentForeground: '#ffffff',
      terminalBg: '#f9fafb',
      terminalFg: '#111827',
      terminalCursor: '#000000',
      artifactBg: '#ffffff',
      artifactHeader: '#f3f4f6'
    }
  },
  {
    id: 'oceanic',
    name: 'Oceanic',
    colors: {
      background: '#0f172a',
      foreground: '#f1f5f9',
      border: '#1e293b',
      accent: '#38bdf8',
      accentForeground: '#0f172a',
      terminalBg: '#020617',
      terminalFg: '#7dd3fc',
      terminalCursor: '#38bdf8',
      artifactBg: '#1e293b',
      artifactHeader: '#334155'
    }
  }
];

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentTheme, setCurrentTheme] = useState<WorkspaceTheme>(() => {
    const saved = localStorage.getItem('antigravity_theme');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return DEFAULT_THEMES[0];
      }
    }
    return DEFAULT_THEMES[0];
  });

  useEffect(() => {
    localStorage.setItem('antigravity_theme', JSON.stringify(currentTheme));
    
    // Apply CSS variables to root
    const root = document.documentElement;
    Object.entries(currentTheme.colors).forEach(([key, value]) => {
      // Convert camelCase to kebab-case
      const cssVarName = `--theme-${key.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;
      root.style.setProperty(cssVarName, value);
    });
  }, [currentTheme]);

  return (
    <ThemeContext.Provider value={{ currentTheme, setTheme: setCurrentTheme, themes: DEFAULT_THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
