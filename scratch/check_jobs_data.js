const { Pool } = require('d:/Naufal/Next/Alice/node_modules/pg');

const pool = new Pool({
  user: 'postgres',
  host: '182.253.37.109',
  database: 'hris',
  password: 'Ka92115046!',
  port: 5432
});

async function check() {
  const client = await pool.connect();
  const res = await client.query('SELECT * FROM public.job_openings LIMIT 10');
  console.log('job_openings rows:', res.rows);

  client.release();
  await pool.end();
}

check();
