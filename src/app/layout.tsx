import { AppRouterCacheProvider } from '@mui/material-nextjs/v16-appRouter';
import type { Metadata, Viewport } from 'next';
import '@fontsource/schibsted-grotesk/latin-400.css';
import '@fontsource/schibsted-grotesk/latin-500.css';
import '@fontsource/schibsted-grotesk/latin-600.css';
import '@fontsource/schibsted-grotesk/latin-800.css';
import './globals.css';
import { AppProvider } from './provider';

export const metadata: Metadata = {
  title: 'Meu cartão',
  description: 'Gastos do cartão, caixinha e quem deve o quê',
  appleWebApp: { capable: true, title: 'Cartão', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#10241B',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        {/* injeta o CSS do MUI (Emotion) na renderização do servidor */}
        <AppRouterCacheProvider options={{ key: 'css' }}>
          <AppProvider>{children}</AppProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
