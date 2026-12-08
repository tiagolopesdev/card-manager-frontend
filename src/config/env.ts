import 'server-only';

/** Variáveis de ambiente do servidor, validadas na primeira leitura. */
export const env = {
  get mongodbUri() {
    const v = process.env.MONGODB_URI;
    if (!v) throw new Error('Defina MONGODB_URI no arquivo .env.local');
    return v;
  },
  get appToken() {
    const v = process.env.APP_TOKEN;
    if (!v || v.length < 8) throw new Error('Defina APP_TOKEN (mínimo 8 caracteres) no arquivo .env.local');
    return v;
  },
  get isProduction() {
    return process.env.NODE_ENV === 'production';
  },
};
