import type { MetadataRoute } from 'next';

/** Permite instalar o app na tela inicial do celular (PWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Gerenciador do cartão',
    short_name: 'Cartão',
    description: 'Controle dos gastos do cartão e da caixinha',
    lang: 'pt-BR',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#00a86b',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
