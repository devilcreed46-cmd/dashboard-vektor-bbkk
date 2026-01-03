// routes/index.js (FINALIZED CONTEXT)
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// 1. Rute Root: Redirect otomatis ke dashboard
router.get('/', (req, res) => {
    res.redirect('/dashboard');
});

// 2. Rute Dashboard: Menampilkan halaman utama
router.get('/dashboard', async (req, res) => {
    try {
        const [wilkers] = await db.query(`
            SELECT DISTINCT TRIM(UPPER(WILKER)) as WILKER FROM pengamatan_dbd
            UNION
            SELECT DISTINCT TRIM(UPPER(wilker)) as WILKER FROM pengawasan_tikus
            UNION
            SELECT DISTINCT TRIM(UPPER(wilker)) as WILKER FROM survey_lalat
            UNION
            SELECT DISTINCT TRIM(UPPER(WILKER)) as WILKER FROM survey_malaria
            ORDER BY WILKER ASC
        `);

        res.render('dashboard', {
            wilkers: wilkers,
            title: 'Dashboard Vektor' // Tetapkan title yang jelas
        });
    } catch (err) {
        console.error("Gagal memuat daftar Wilker:", err);
        res.render('dashboard', { wilkers: [], title: 'Dashboard Vektor (Offline)' });
    }
});

module.exports = router;