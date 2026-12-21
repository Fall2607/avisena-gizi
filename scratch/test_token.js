const jwt = require('d:/Naufal/Next/Alice/node_modules/jsonwebtoken');
const { Pool } = require('d:/Naufal/Next/Alice/node_modules/pg');

const pool = new Pool({
  user: 'postgres',
  host: '182.253.37.109',
  database: 'hris',
  password: 'Ka92115046!',
  port: 5432
});

const secret = 'b1bd9b1cb6b31e320f835372c1767b21e44322751849d73feab0b95d7e64e968';

async function testToken() {
  const client = await pool.connect();

  // Ambil user HRD
  const hrdUser = await client.query(`
    SELECT u.id, u.email, u.karyawan_id, u.role_id, r.nama_role
    FROM public.users u
    JOIN public.roles r ON u.role_id = r.id
    WHERE r.nama_role IN ('HRD', 'Admin')
    LIMIT 1
  `);
  console.log('Admin user:', hrdUser.rows[0]);

  if (hrdUser.rows[0]) {
    const u = hrdUser.rows[0];
    const token = jwt.sign(
      {
        userId: u.id,
        karyawanId: u.karyawan_id,
        roleId: u.role_id,
        name: u.email,
        role: u.nama_role
      },
      secret,
      { expiresIn: '1d' }
    );
    console.log('Generated token length:', token.length);

    // Sekarang simulasikan query di verifyAdminRequest
    const permRes = await pool.query(
      `SELECT m.path, rma.can_view, rma.can_create, rma.can_edit, rma.can_delete
       FROM public.role_menu_access rma
       INNER JOIN public.menus m ON rma.menu_id = m.id
       WHERE rma.role_id = $1
         AND m.path IN ('/admin/lowongan', '/admin/job-positions')`,
      [u.role_id]
    );
    console.log('Perms for HRD/Admin:', permRes.rows);
  }

  // Ambil user Karyawan
  const karyUser = await client.query(`
    SELECT u.id, u.email, u.karyawan_id, u.role_id, r.nama_role
    FROM public.users u
    JOIN public.roles r ON u.role_id = r.id
    WHERE r.nama_role = 'Karyawan'
    LIMIT 1
  `);
  console.log('Karyawan user:', karyUser.rows[0]);

  if (karyUser.rows[0]) {
    const u = karyUser.rows[0];
    const permRes = await pool.query(
      `SELECT m.path, rma.can_view, rma.can_create, rma.can_edit, rma.can_delete
       FROM public.role_menu_access rma
       INNER JOIN public.menus m ON rma.menu_id = m.id
       WHERE rma.role_id = $1
         AND m.path IN ('/admin/lowongan', '/admin/job-positions')`,
      [u.role_id]
    );
    console.log('Perms for Karyawan:', permRes.rows);
  }

  client.release();
  await pool.end();
}

testToken();
