import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // mongoose roda só no servidor do Next; não deve ir para o bundle do navegador
  serverExternalPackages: ['mongoose'],
  poweredByHeader: false,
};

export default nextConfig;
