import { Request, Response } from 'express';
import { reserveSeat } from '../services/bookingService';
import { ReserveBookingRequest } from '../types';

type ControllerError = Error & { status?: number };

const isPositiveNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0;

export const reserveBooking = async (
  req: Request<{}, any, ReserveBookingRequest>,
  res: Response
): Promise<void> => {
  const { event_id, user_id } = req.body || {};

  if (!isPositiveNumber(event_id)) {
    res.status(400).json({
      ok: false,
      message: 'event_id should be a positive number',
    });
    return;
  }

  if (typeof user_id !== 'string' || user_id.trim().length === 0) {
    res.status(400).json({
      ok: false,
      message: 'user_id should be a non-empty string',
    });
    return;
  }

  try {
    const booking = await reserveSeat(event_id, user_id.trim());

    res.status(201).json({
      ok: true,
      booking,
    });
  } catch (error) {
    console.error('reserveBooking failed:', error);

    const typedError = error as ControllerError;
    const status = typedError.status ?? 500;
    const message =
      status === 500
        ? 'Something went wrong on our side. Please try again later.'
        : typedError.message;

    res.status(status).json({
      ok: false,
      message,
    });
  }
};

