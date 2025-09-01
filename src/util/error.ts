class AppError extends Error {
  statusCode: number;
  isOperational: boolean;
  data?: Record<string, unknown> | undefined;

  constructor(
    statusCode: number,
    message: string | undefined,
    data?: Record<string, unknown> | undefined,
    isOperational = true,
    stack = ""
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.data = data;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export { AppError };  
