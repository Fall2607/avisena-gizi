const { Pool } = require('d:/Naufal/Next/Alice/node_modules/pg');

const pool = new Pool({
  user: 'postgres',
  host: '182.253.37.109',
  database: 'hris',
  password: 'Ka92115046!',
  port: 5432
});

async function test() {
  const client = await pool.connect();
  console.log('Connected to PG');

  // Test 1: update auto close
  try {
    await client.query(`
      UPDATE job_openings
      SET status = 'Closed', updated_at = CURRENT_TIMESTAMP
      WHERE status = 'Published'
      AND closing_date IS NOT NULL
      AND closing_date < CURRENT_DATE
    `);
    console.log('Test 1 UPDATE job_openings: OK');
  } catch(e) {
    console.error('Test 1 FAILED:', e.message);
  }

  // Test 2: hcResult query
  try {
    const res = await client.query(`
      SELECT
        jo.id,
        jo.title,
        jo.status,
        jo.posted_date,
        jo.closing_date,
        jo.request_id,
        j.jenis_job AS category,
        j.nama_job AS position_name,
        req_k.nama_lengkap AS requester_name,
        lj.nama_level AS requester_level,
        d.nama_departemen AS requester_department,
        jeb.nama_bundle AS essay_bundle_name,
        (
          SELECT COUNT(*)::int
          FROM application_status
          WHERE job_opening_id = jo.id
        ) AS applicant_count
      FROM job_openings jo
      LEFT JOIN job j ON jo.job_id = j.id
      LEFT JOIN employee_requests er ON jo.request_id = er.id
      LEFT JOIN karyawan req_k ON er.requester_id = req_k.id
      LEFT JOIN jabatan req_j ON req_k.jabatan_id = req_j.id
      LEFT JOIN level_jabatan lj ON req_j.level_jabatan_id = lj.id
      LEFT JOIN departemen d ON req_j.departemen_id = d.id
      LEFT JOIN job_opening_essay_bundles joeb ON joeb.job_opening_id = jo.id
      LEFT JOIN job_essay_bundles jeb ON joeb.bundle_id = jeb.id AND jeb.is_active = true
      ORDER BY jo.posted_date DESC NULLS LAST, jo.created_at DESC
    `);
    console.log('Test 2 hcResult: OK, rows:', res.rows.length);
  } catch(e) {
    console.error('Test 2 FAILED:', e.message);
  }

  // Test 3: check tables exist
  const tables = ['job_openings', 'job', 'employee_requests', 'karyawan', 'jabatan', 'level_jabatan', 'departemen', 'job_opening_essay_bundles', 'job_essay_bundles', 'application_status', 'menus', 'role_menu_access', 'users', 'roles'];
  for (const t of tables) {
    try {
      await client.query(`SELECT 1 FROM public.${t} LIMIT 1`);
      console.log(`Table public.${t}: EXISTS`);
    } catch(e) {
      console.error(`Table public.${t}: ERROR ->`, e.message);
    }
  }

  client.release();
  await pool.end();
}

test();
