'use client';

import { createTheme } from '@mui/material/styles';

/**
 * Tema MUI com a identidade do protótipo aprovado ("Caixinha"):
 * verde-escuro como tinta e navegação, esmeralda = dinheiro guardado,
 * cada pessoa com sua cor, hachurado = falta guardar/receber.
 */
const brand = {
  ink: '#10241B',
  ink2: '#3F574B',
  muted: '#5C6F66',
  line: '#E4EBE7',
  line2: '#D5DED9',
  surface: '#F1F6F3',
  surface2: '#F7FAF8',
  em: '#00A86B',
  emInk: '#00734A',
  emDark: '#00603D',
  emSoft: '#DDF3E8',
  roseInk: '#A3204A',
  pendingBg: '#FBE1E8',
  pendingInk: '#8E1C40',
  partialBg: '#FFF1D6',
  partialInk: '#7A4A00',
  nav: '#10241B',
  navActive: '#1E3B2E',
  navText: '#B9CEC3',
  danger: '#B42318',
} as const;

declare module '@mui/material/styles' {
  interface Palette {
    brand: typeof brand;
  }
  interface PaletteOptions {
    brand?: typeof brand;
  }
}

export const theme = createTheme({
  // celular até 760px: mesmo ponto de quebra do protótipo
  breakpoints: { values: { xs: 0, sm: 600, md: 761, lg: 1200, xl: 1536 } },
  palette: {
    mode: 'light',
    primary: { main: brand.ink, contrastText: '#fff' },
    secondary: { main: brand.em, dark: brand.emInk, contrastText: '#06140E' },
    success: { main: brand.em, dark: brand.emDark, light: brand.emSoft, contrastText: '#fff' },
    error: { main: brand.danger },
    text: { primary: brand.ink, secondary: brand.muted },
    divider: brand.line,
    background: { default: '#fff', paper: '#fff' },
    brand,
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: "'Schibsted Grotesk', system-ui, -apple-system, 'Segoe UI', sans-serif",
    fontSize: 15,
    h1: { fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 800, lineHeight: 1.1, letterSpacing: '-0.02em', textWrap: 'balance' },
    h2: { fontSize: 20, fontWeight: 800, lineHeight: 1.15 },
    h3: { fontSize: 16, fontWeight: 800, lineHeight: 1.2 },
    body1: { fontSize: 16, lineHeight: 1.5 },
    body2: { fontSize: 14, lineHeight: 1.45 },
    caption: { fontSize: 13, lineHeight: 1.4 },
    button: { textTransform: 'none', fontWeight: 600, fontSize: 15 },
  },
  components: {
    MuiButtonBase: { defaultProps: { disableRipple: true } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { minHeight: 44, padding: '0 18px', borderRadius: 10, whiteSpace: 'nowrap' },
        sizeSmall: { minHeight: 38, padding: '0 14px', fontSize: 14 },
        outlined: { borderWidth: 1.5, borderColor: brand.line2, color: brand.ink, '&:hover': { borderWidth: 1.5, borderColor: brand.ink, background: '#fff' } },
        text: { color: brand.muted, '&:hover': { color: brand.ink, background: 'transparent' } },
      },
    },
    MuiIconButton: { styleOverrides: { root: { borderRadius: 10 } } },
    MuiInputBase: { styleOverrides: { input: { fontSize: 16 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          background: '#fff',
          '& .MuiOutlinedInput-notchedOutline': { borderWidth: 1.5, borderColor: brand.line2 },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: brand.ink2 },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: 1.5, borderColor: brand.ink },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: { root: { background: brand.surface, padding: 4, borderRadius: 12, flexWrap: 'wrap' } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 0,
          borderRadius: '9px !important',
          minHeight: 38,
          padding: '0 14px',
          fontSize: 14,
          fontWeight: 500,
          textTransform: 'none',
          color: brand.ink,
          '&.Mui-selected, &.Mui-selected:hover': { background: brand.ink, color: '#fff', fontWeight: 600 },
        },
      },
    },
    MuiChip: { styleOverrides: { root: { borderRadius: 999, fontSize: 14 }, label: { paddingInline: 12 } } },
    MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, fontSize: 14 } } },
    MuiAvatar: { styleOverrides: { root: { fontWeight: 800 } } },
    MuiCheckbox: { defaultProps: { color: 'primary' } },
    MuiLinearProgress: { styleOverrides: { root: { height: 10, borderRadius: 5 }, bar: { borderRadius: 5 } } },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
  },
});
