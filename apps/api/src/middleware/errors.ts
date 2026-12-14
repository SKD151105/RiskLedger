import type { ErrorRequestHandler } from "express";

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    publicMessage: string,
  ) {
    super(publicMessage);
  }
}

export const handleError: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next,
) => {
  if (res.headersSent) {
    req.log.error({ method: req.method }, "Error after response started");
    // Let Express close the stream without passing its default logger the exception.
    return next("Internal server error");
  }
  let failure = error instanceof AppError ? error : undefined;
  if (error instanceof Error && "type" in error) {
    switch (error.type) {
      case "entity.parse.failed":
        failure = new AppError(400, "INVALID_JSON", "Malformed JSON");
        break;
      case "entity.too.large":
        failure = new AppError(413, "BODY_TOO_LARGE", "Request body too large");
        break;
      case "charset.unsupported":
      case "encoding.unsupported":
        failure = new AppError(
          415,
          "UNSUPPORTED_ENCODING",
          "Unsupported encoding",
        );
        break;
    }
  }
  if (!failure || failure.status >= 500) {
    const kind =
      error instanceof AppError
        ? "application"
        : error instanceof TypeError
          ? "type"
          : error instanceof Error
            ? "unexpected"
            : "non_error";
    req.log.error(
      { kind, status: 500, method: req.method },
      "Internal server error",
    );
    failure = new AppError(500, "INTERNAL_ERROR", "Internal server error");
  }
  res.status(failure.status).json({
    error: {
      code: failure.code,
      message: failure.message,
      requestId: req.id,
    },
  });
};
