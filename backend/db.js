const { Pool } = require('pg');
require('dotenv').config();

// Use Supabase Postgres connection string
const connectionString = process.env.DATABASE_URL;

const pool = new Pool({
    connectionString,
});

pool.connect((err, client, release) => {
    if (err) {
        console.error('Koneksi database gagal:', err.stack);
    } else {
        console.log('Database terhubung ke Supabase PostgreSQL');
        release();
    }
});

module.exports = pool;