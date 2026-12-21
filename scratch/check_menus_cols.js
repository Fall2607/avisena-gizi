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

  const cols = await client.query(`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'menus'
  `);
  console.log('Columns in menus:', cols.rows);

  const menus = await client.query('SELECT * FROM public.menus LIMIT 10');
  console.log('Sample menus:', menus.rows);

  client.release();
  await pool.end();
}

check();
