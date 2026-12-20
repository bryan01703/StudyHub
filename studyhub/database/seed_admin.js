require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function seedAdmin() {
  try {
    const [existing] = await db.query('SELECT user_id FROM users WHERE username = ?', ['admin1']);
    if (existing.length === 0) {
      const hash = await bcrypt.hash('Pass123!', 12);
      await db.query(
        'INSERT INTO users (username, password_hash, full_name, role_type, class_codes, bio) VALUES (?, ?, ?, ?, ?, ?)',
        ['admin1', hash, 'Admin One', 'Admin', '', 'System administrator']
      );
      console.log('Admin account seeded');
    } else {
      console.log('Admin account already exists');
    }
  } catch (err) {
    console.error('Admin seed failed:', err.message);
  }
}

module.exports = seedAdmin;

if (require.main === module) {
  seedAdmin().then(() => process.exit(0));
}