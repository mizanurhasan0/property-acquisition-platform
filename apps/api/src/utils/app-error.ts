export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(code: string, message: string, details?: Record<string, string[]>): AppError {
    return new AppError(400, code, message, details);
  }
  static unauthorized(message = "Authentication required"): AppError {
    return new AppError(401, "UNAUTHORIZED", message);
  }
  static forbidden(code = "FORBIDDEN", message = "Forbidden"): AppError {
    return new AppError(403, code, message);
  }
  static notFound(message = "Resource not found"): AppError {
    return new AppError(404, "NOT_FOUND", message);
  }
  static conflict(code: string, message: string): AppError {
    return new AppError(409, code, message);
  }
}
