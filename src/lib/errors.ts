/** Erro com status HTTP, lançado pelos services e convertido em resposta pelas rotas. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
