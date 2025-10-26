export interface Typography {
  fontSizes: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
  };
  fontWeights: {
    regular: string;
    medium: string;
    bold: string;
  };
}

export interface Palette {
  background: string;
  card: string;
  surface: string;
  border: string;
  text: string;
  mutedText: string;
  primary: string;
  success: string;
  danger: string;
}

export interface AppTheme {
  colors: Palette;
  spacing: (value?: number) => number;
  typography: Typography;
}

const baseTypography: Typography = {
  fontSizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24
  },
  fontWeights: {
    regular: '400',
    medium: '500',
    bold: '700'
  }
};

const createSpacing = (base: number) => (value = 1) => base * value;

export const lightTheme: AppTheme = {
  colors: {
    background: '#f4f6fb',
    card: '#ffffff',
    surface: '#ffffff',
    border: '#e3e8ef',
    text: '#0f172a',
    mutedText: '#64748b',
    primary: '#2563eb',
    success: '#16a34a',
    danger: '#dc2626'
  },
  spacing: createSpacing(8),
  typography: baseTypography
};

export const darkTheme: AppTheme = {
  colors: {
    background: '#0f172a',
    card: '#1e293b',
    surface: '#111827',
    border: '#334155',
    text: '#f8fafc',
    mutedText: '#cbd5f5',
    primary: '#60a5fa',
    success: '#22c55e',
    danger: '#f87171'
  },
  spacing: createSpacing(8),
  typography: baseTypography
};
