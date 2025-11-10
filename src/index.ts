import express from 'express';
import dotenv from 'dotenv';
import bookingRoutes from './routes/bookingRoutes';
import { errorHandler } from './middleware/errorHandler';
import { pool } from './database/connection';

dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.use('/api/bookings', bookingRoutes);


app.use(errorHandler);

const server = app.listen(port, async () => {
  console.log(`Server listening on port ${port}`);

  try {
    await pool.query('SELECT 1');
    console.log('Database connection established');
  } catch (error) {
    console.error('Database connection failed:', error);
  }
});

const shutdown = (signal: NodeJS.Signals) => {
  console.log(`${signal} received. Shutting down...`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

