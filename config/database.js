// config/database.js

const mysql = require('mysql2');
require('dotenv').config();

// Membuat 'connection pool' yang lebih efisien daripada koneksi tunggal
// Pool akan mengelola beberapa koneksi sekaligus
const pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Mengekspor koneksi yang sudah di-'promise'-kan agar bisa menggunakan async/await
module.exports = pool.promise();