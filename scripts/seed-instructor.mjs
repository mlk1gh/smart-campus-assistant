import bcrypt from "../artifacts/api-server/node_modules/bcryptjs/index.js";
import pg from "../artifacts/api-server/node_modules/pg/lib/index.js";
const { Pool } = pg;

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const hash = await bcrypt.hash("instructor123", 10);

const instructors = [
  { username: "instructor", name: "Dr. Ahmed Al-Mutairi", email: "ahmed.almutairi@kfu.edu.sa", department: "Computer Science" },
  { username: "fatima",     name: "Dr. Fatima Al-Saleh",   email: "fatima.alsaleh@kfu.edu.sa",  department: "Mathematics" },
  { username: "khalid",     name: "Dr. Khalid Al-Dossari", email: "khalid.aldossari@kfu.edu.sa", department: "Engineering" },
];

for (const i of instructors) {
  try {
    await pool.query(
      `INSERT INTO instructor_accounts (username, password_hash, name, email, department, is_active)
       VALUES ($1, $2, $3, $4, $5, true)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name, email = EXCLUDED.email, department = EXCLUDED.department`,
      [i.username, hash, i.name, i.email, i.department]
    );
    console.log(`✓ ${i.username} (${i.name})`);
  } catch (e) {
    console.error(`✗ ${i.username}:`, e.message);
  }
}
console.log("\nLogin with username: instructor / fatima / khalid");
console.log("Password: instructor123");
await pool.end();
