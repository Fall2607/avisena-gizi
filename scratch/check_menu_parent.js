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
  const res = await client.query(`
    SELECT m.id, m.nama_menu, m.path, m.parent_id, m.is_active, p.nama_menu as parent_name, p.path as parent_path, p.is_active as parent_active
    FROM public.menus m
    LEFT JOIN public.menus p ON m.parent_id = p.id
    WHERE m.path = '/admin/lowongan'
  `);
  console.log('Menu /admin/lowongan:', res.rows);

  client.release();
  await pool.end();
}

check();
