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
  const users = await client.query(`
    SELECT u.id, u.email, u.karyawan_id, r.nama_role
    FROM public.users u
    JOIN public.roles r ON u.role_id = r.id
    LIMIT 20
  `);
  console.log('Users sample:', users.rows);

  client.release();
  await pool.end();
}

check();
