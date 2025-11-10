import { Request, Response, NextFunction } from 'express';

type ExpressError = Error & { status?: number };

export const errorHandler = (
  err: ExpressError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const status = err.status ?? 500;
  const message = status === 500 ? 'Unexpected server error' : err.message;

  if (status === 500) {
    console.error('Unhandled error:', err);
  }

  res.status(status).json({
    ok: false,
    message,
  });
};

