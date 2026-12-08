import mongoose from 'mongoose';

/**
 * Conexão única com o MongoDB, reaproveitada entre requisições.
 * Em desenvolvimento o Next recarrega módulos a cada alteração, então a
 * conexão fica em globalThis para não abrir uma nova a cada reload.
 * Os índices declarados nos models são criados pelo Mongoose (autoIndex).
 */
type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const g = globalThis as typeof globalThis & { __mongoose?: Cache };
const cache: Cache = (g.__mongoose ??= { conn: null, promise: null });

export async function connectDb(uri = process.env.MONGODB_URI) {
  if (cache.conn) return cache.conn;
  if (!uri) throw new Error('Defina MONGODB_URI no arquivo .env.local');
  cache.promise ??= mongoose.connect(uri, { bufferCommands: false, autoIndex: true });
  try {
    cache.conn = await cache.promise;
  } catch (e) {
    cache.promise = null;
    throw e;
  }
  return cache.conn;
}
