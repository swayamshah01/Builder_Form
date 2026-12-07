import { createTheme } from '@mui/material/styles';

/**
 * Centralized shadcn-inspired Zinc palette for the entire application.
 * All UI surfaces, borders, text, and interactive states derive from these tokens.
 */
export const SHADCN_PALETTE = {
  background: '#fafafa',
  surface: '#ffffff',
  muted: '#f4f4f5',
  mutedHover: '#e4e4e7',
  border: '#e4e4e7',
  borderStrong: '#d4d4d8',
  primary: '#18181b',
  primaryHover: '#27272a',
  primaryText: '#fafafa',
  textPrimary: '#09090b',
  textSecondary: '#71717a',
  danger: '#dc2626',
  dangerSoft: '#fef2f2',
  success: '#16a34a',
  successSoft: '#f0fdf4',
} as const;

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: SHADCN_PALETTE.primary,
      dark: SHADCN_PALETTE.primaryHover,
      contrastText: SHADCN_PALETTE.primaryText,
    },
    secondary: {
      main: SHADCN_PALETTE.muted,
      dark: SHADCN_PALETTE.mutedHover,
      contrastText: SHADCN_PALETTE.textPrimary,
    },
    error: {
      main: SHADCN_PALETTE.danger,
    },
    success: {
      main: SHADCN_PALETTE.success,
    },
    background: {
      default: SHADCN_PALETTE.background,
      paper: SHADCN_PALETTE.surface,
    },
    text: {
      primary: SHADCN_PALETTE.textPrimary,
      secondary: SHADCN_PALETTE.textSecondary,
    },
    divider: SHADCN_PALETTE.border,
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    h4: { fontWeight: 700, letterSpacing: '-0.025em' },
    h5: { fontWeight: 600, letterSpacing: '-0.02em' },
    h6: { fontWeight: 600, letterSpacing: '-0.015em' },
    subtitle1: { fontWeight: 500 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.55 },
    body2: { fontSize: '0.875rem', lineHeight: 1.5 },
    button: {
      textTransform: 'none',
      fontWeight: 500,
      letterSpacing: '-0.01em',
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: SHADCN_PALETTE.background,
          color: SHADCN_PALETTE.textPrimary,
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: `1px solid ${SHADCN_PALETTE.border}`,
          borderRadius: 12,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          border: `1px solid ${SHADCN_PALETTE.border}`,
          borderRadius: 12,
          boxShadow: '0 1px 2px 0 rgba(9, 9, 11, 0.04)',
          transition: 'border-color 150ms ease, box-shadow 150ms ease',
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
        disableRipple: false,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontSize: '0.875rem',
          padding: '7px 14px',
          transition: 'background-color 150ms ease, border-color 150ms ease, color 150ms ease',
        },
        containedPrimary: {
          backgroundColor: SHADCN_PALETTE.primary,
          color: SHADCN_PALETTE.primaryText,
          '&:hover': {
            backgroundColor: SHADCN_PALETTE.primaryHover,
          },
        },
        outlined: {
          borderColor: SHADCN_PALETTE.border,
          color: SHADCN_PALETTE.textPrimary,
          backgroundColor: SHADCN_PALETTE.surface,
          '&:hover': {
            backgroundColor: SHADCN_PALETTE.muted,
            borderColor: SHADCN_PALETTE.borderStrong,
          },
        },
        text: {
          color: SHADCN_PALETTE.textPrimary,
          '&:hover': {
            backgroundColor: SHADCN_PALETTE.muted,
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          color: SHADCN_PALETTE.textSecondary,
          '&:hover': {
            backgroundColor: SHADCN_PALETTE.muted,
            color: SHADCN_PALETTE.textPrimary,
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: SHADCN_PALETTE.surface,
          fontSize: '0.875rem',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: SHADCN_PALETTE.border,
            transition: 'border-color 150ms ease',
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: SHADCN_PALETTE.borderStrong,
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderColor: SHADCN_PALETTE.primary,
            borderWidth: 1,
          },
          '&.Mui-focused': {
            boxShadow: '0 0 0 3px rgba(24, 24, 27, 0.08)',
          },
        },
        input: {
          padding: '9px 12px',
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        select: {
          padding: '8px 12px',
          fontSize: '0.875rem',
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
          fontSize: '0.75rem',
          height: 24,
        },
        outlined: {
          borderColor: SHADCN_PALETTE.border,
          backgroundColor: SHADCN_PALETTE.muted,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: {
          width: 38,
          height: 22,
          padding: 0,
        },
        switchBase: {
          padding: 2,
          '&.Mui-checked': {
            transform: 'translateX(16px)',
            color: SHADCN_PALETTE.surface,
            '& + .MuiSwitch-track': {
              backgroundColor: SHADCN_PALETTE.primary,
              opacity: 1,
            },
          },
        },
        thumb: {
          width: 18,
          height: 18,
          boxShadow: '0 1px 2px rgba(9, 9, 11, 0.15)',
        },
        track: {
          borderRadius: 999,
          backgroundColor: SHADCN_PALETTE.borderStrong,
          opacity: 1,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 12,
          border: `1px solid ${SHADCN_PALETTE.border}`,
          boxShadow: '0 16px 32px -12px rgba(9, 9, 11, 0.16)',
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: SHADCN_PALETTE.primary,
          color: SHADCN_PALETTE.primaryText,
          fontSize: '0.75rem',
          borderRadius: 6,
          padding: '5px 9px',
        },
      },
    },
  },
});
