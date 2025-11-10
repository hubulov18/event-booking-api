import { pool } from './connection';

async function seed() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    await client.query(`
      INSERT INTO events (name, total_seats) 
      VALUES 
        ('Concert in Central Park', 100),
        ('Tech Conference 2024', 200),
        ('Art Exhibition Opening', 50)
      ON CONFLICT DO NOTHING
    `);

    await client.query('COMMIT');
    console.log('Seed data inserted successfully');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seed failed:', error);
    throw error;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seed()
    .then(() => {
      console.log('Database seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding error:', error);
      process.exit(1);
    });
}

export { seed };

