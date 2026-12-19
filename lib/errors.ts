export class AppError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function errorResponse(error: unknown) {
  const message =
    error instanceof Error ? error.message : "An unexpected error occurred.";
  const status =
    error instanceof AppError
      ? error.status
      : error instanceof SyntaxError
        ? 400
        : 502;
  return Response.json({ error: message }, { status });
}
