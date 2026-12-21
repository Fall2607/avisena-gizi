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

  console.log('--- ROLES ---');
  const roles = await client.query('SELECT id, nama_role FROM public.roles');
  console.log(roles.rows);

  console.log('--- MENUS matching lowongan ---');
  const menus = await client.query("SELECT id, title, path FROM public.menus WHERE path ILIKE '%lowongan%' OR path ILIKE '%job%'");
  console.log(menus.rows);

  console.log('--- ROLE_MENU_ACCESS for lowongan ---');
  const rma = await client.query(`
    SELECT r.nama_role, m.title, m.path, rma.can_view, rma.can_create, rma.can_edit, rma.can_delete
    FROM public.role_menu_access rma
    JOIN public.roles r ON rma.role_id = r.id
    JOIN public.menus m ON rma.menu_id = m.id
    WHERE m.path IN ('/admin/lowongan', '/admin/job-positions')
  `);
  console.log(rma.rows);

  client.release();
  await pool.end();
}

check();
