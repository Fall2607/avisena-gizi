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
  const res = await client.query("SELECT id, nama_menu, path FROM public.menus WHERE path ILIKE '%lowongan%' OR path ILIKE '%job%'");
  console.log('Menus matching lowongan or job:', res.rows);

  const rma = await client.query(`
    SELECT r.nama_role, m.nama_menu, m.path, rma.can_view, rma.can_create, rma.can_edit, rma.can_delete
    FROM public.role_menu_access rma
    JOIN public.roles r ON rma.role_id = r.id
    JOIN public.menus m ON rma.menu_id = m.id
    WHERE m.path ILIKE '%lowongan%'
  `);
  console.log('Role menu access for lowongan:', rma.rows);

  client.release();
  await pool.end();
}

check();
