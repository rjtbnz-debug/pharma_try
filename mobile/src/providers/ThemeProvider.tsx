import React, { ReactNode, createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeProvider as StyledThemeProvider } from 'styled-components/native';
import { DefaultTheme, Theme as NavigationTheme } from '@react-navigation/native';
import { darkTheme, lightTheme, AppTheme } from '@/theme/theme';

interface ThemeContextValue {
  theme: AppTheme;
  navigationTheme: NavigationTheme;
  colorScheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

interface AppThemeProviderProps {
  children: ReactNode;
}

export const AppThemeProvider = ({ children }: AppThemeProviderProps) => {
  const scheme = useColorScheme();
  const colorScheme = scheme === 'dark' ? 'dark' : 'light';
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;

  const navigationTheme = useMemo<NavigationTheme>(() => {
    return {
      ...DefaultTheme,
      dark: colorScheme === 'dark',
      colors: {
        ...DefaultTheme.colors,
        background: theme.colors.background,
        card: theme.colors.card,
        border: theme.colors.border,
        primary: theme.colors.primary,
        text: theme.colors.text
      }
    };
  }, [colorScheme, theme.colors.background, theme.colors.border, theme.colors.card, theme.colors.primary, theme.colors.text]);

  const value = useMemo(
    () => ({
      theme,
      navigationTheme,
      colorScheme
    }),
    [theme, navigationTheme, colorScheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      <StyledThemeProvider theme={theme}>{children}</StyledThemeProvider>
    </ThemeContext.Provider>
  );
};

export const useAppTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useAppTheme must be used within AppThemeProvider');
  }

  return context.theme;
};

export const useNavigationTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useNavigationTheme must be used within AppThemeProvider');
  }

  return context.navigationTheme;
};
