import { PoolClient } from 'pg';
import { pool } from '../database/connection';
import { Booking, Event } from '../types';

type ServiceError = Error & { status?: number };

const throwWithStatus = (message: string, status: number): never => {
  const error = new Error(message) as ServiceError;
  error.status = status;
  throw error;
};

const getEventOrFail = async (client: PoolClient, eventId: number): Promise<Event> => {
  const result = await client.query<Event>(
    'SELECT id, name, total_seats FROM events WHERE id = $1 FOR UPDATE',
    [eventId]
  );

  if (result.rows.length === 0) {
    throwWithStatus('Event not found', 404);
  }

  return result.rows[0];
};

const ensureNotAlreadyBooked = async (
  client: PoolClient,
  eventId: number,
  userId: string
): Promise<void> => {
  const existing = await client.query<{ id: number }>(
    'SELECT id FROM bookings WHERE event_id = $1 AND user_id = $2',
    [eventId, userId]
  );

  if (existing.rows.length > 0) {
    throwWithStatus('You already booked this event', 409);
  }
};

const ensureSeatsAvailable = async (client: PoolClient, event: Event): Promise<void> => {
  const { rows } = await client.query<{ count: string }>(
    'SELECT COUNT(*) AS count FROM bookings WHERE event_id = $1',
    [event.id]
  );

  const bookedSeats = parseInt(rows[0]?.count ?? '0', 10);

  if (bookedSeats >= event.total_seats) {
    throwWithStatus('Event is sold out', 409);
  }
};

export const reserveSeat = async (eventId: number, userId: string): Promise<Booking> => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const event = await getEventOrFail(client, eventId);
    await ensureNotAlreadyBooked(client, eventId, userId);
    await ensureSeatsAvailable(client, event);

    const booking = await client.query<Booking>(
      `INSERT INTO bookings (event_id, user_id, created_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       RETURNING id, event_id, user_id, created_at`,
      [eventId, userId]
    );

    await client.query('COMMIT');
    return booking.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

