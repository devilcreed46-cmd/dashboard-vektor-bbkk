// ===================================================
//  SETUP
// ===================================================
const express = require('express');
const router = express.Router();
const db = require('../config/database');

const multer = require('multer');
const XLSX = require('xlsx');
const upload = multer({ dest: 'uploads/' });

// ===================================================
//  UTILITY
// ===================================================
const getWilkers = async () => {
    try {
        const [wilkers] = await db.query(`
            SELECT DISTINCT TRIM(UPPER(WILKER)) as WILKER FROM pengamatan_dbd
            UNION
            SELECT DISTINCT TRIM(UPPER(wilker)) as WILKER FROM pengawasan_tikus
            UNION
            SELECT DISTINCT TRIM(UPPER(wilker)) as WILKER FROM survey_lalat
            UNION
            SELECT DISTINCT TRIM(UPPER(WILKER)) as WILKER FROM survey_kecoa
            UNION
            SELECT DISTINCT TRIM(UPPER(WILKER)) as WILKER FROM survey_malaria
            ORDER BY WILKER ASC
        `);
        return wilkers;
    } catch (err) {
        console.error("Gagal mengambil daftar Wilker:", err);
        return [];
    }
};

function getTableName(vektor) {
    switch (vektor) {
        case 'lalat': return 'survey_lalat';
        case 'kecoa': return 'survey_kecoa';
        case 'tikus-pengawasan': return 'pengawasan_tikus';
        case 'tikus-kondisi': return 'kondisi_tikus';
        case 'dbd-pengamatan': return 'pengamatan_dbd';
        case 'dbd-pengendalian': return 'pengendalian_dbd';
        case 'malaria': return 'survey_malaria';
        default: return null;
    }
}

// ===================================================
//  MENU INPUT & EDIT
// ===================================================
router.get('/', (req, res) => {
    res.render('input-hub', { title: 'Input Data Baru', mode: 'input' });
});

router.get('/edit', (req, res) => {
    res.render('input-hub', { title: 'Edit / Update Data', mode: 'edit' });
});

// ===================================================
//  EDIT LALAT
// ===================================================
router.get('/edit/lalat', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT id, tanggal, wilker, lokasi, kepadatan_ekor, suhu
            FROM survey_lalat
            ORDER BY tanggal DESC
        `);

        res.render("edit-lalat-list", { 
            title: "Pilih Data Lalat untuk Diedit",
            data: rows 
        });

    } catch (err) {
        console.error("Gagal mengambil list lalat:", err);
        res.status(500).send("Error server.");
    }
});

// ===================================================
//  EDIT DETAIL VEKTOR
// ===================================================
router.get('/edit/:vektor/:id', async (req, res) => {
    const { vektor, id } = req.params;
    const tableName = getTableName(vektor);

    if (!tableName) return res.status(404).send("Vektor tidak ditemukan.");

    try {
        const [rows] = await db.query(`SELECT * FROM ${tableName} WHERE id = ?`, [id]);
        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan.");

        res.render(`input-${vektor}`, { 
            title: `Edit Data ${vektor}`,
            dataToEdit: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data edit:", err);
        res.status(500).send("Error server.");
    }
});

// ===================================================
//  UPDATE LALAT
// ===================================================
router.post('/update/lalat', async (req, res) => {
    try {
        const { id, tanggal, wilker, lokasi, kepadatan_ekor, suhu, kelembapan, kecepatan_angin, pencahayaan } = req.body;

        const sql = `
            UPDATE survey_lalat 
            SET tanggal=?, wilker=?, lokasi=?, kepadatan_ekor=?, suhu=?, 
                kelembapan=?, kecepatan_angin=?, pencahayaan=?
            WHERE id=?
        `;

        await db.query(sql, [
            tanggal, wilker, lokasi,
            parseFloat(kepadatan_ekor)||0,
            parseFloat(suhu)||0,
            parseFloat(kelembapan)||0,
            parseFloat(kecepatan_angin)||0,
            parseInt(pencahayaan)||0,
            id
        ]);

        res.redirect('/dashboard');

    } catch (err) {
        console.error("Gagal update lalat:", err);
        res.status(500).send("Error server.");
    }
});

// ===================================================
// 5. INPUT DATA BARU (SEMUA VEKTOR)
// ===================================================

// -------- LALAT --------
router.get('/lalat', async (req, res) => {
    const wilkers = await getWilkers();
    res.render('input-lalat', { 
        title: 'Input Data Survei Lalat',
        wilkers 
    });
});

router.post('/lalat', async (req, res) => {
    try {
        const { tanggal, wilker, lokasi, kepadatan_ekor, suhu, kelembapan, kecepatan_angin, pencahayaan } = req.body;

        const sql = `
            INSERT INTO survey_lalat 
            (tanggal, wilker, lokasi, kepadatan_ekor, suhu, kelembapan, kecepatan_angin, pencahayaan)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await db.query(sql, [
            tanggal, wilker, lokasi,
            parseFloat(kepadatan_ekor)||0,
            parseFloat(suhu)||0,
            parseFloat(kelembapan)||0,
            parseFloat(kecepatan_angin)||0,
            parseInt(pencahayaan)||0
        ]);

        res.redirect('/input');

    } catch (err) {
        console.error("Gagal input lalat:", err);
        res.status(500).send("Error server.");
    }
});

// -------- KECOA --------
router.get('/kecoa', (req, res) => {
    res.render('input-kecoa', { title: 'Input Data Survei Kecoa' });
});

router.post('/kecoa', async (req, res) => {
    try {
        const { 
            TANGGAL, 
            WILKER, 
            LOKASI_PENGAMATAN, 
            JUMLAH_PERANGKAP, 
            JUMLAH_TERTANGKAP, 
            P_AMERICANA, 
            P_BRANCA,
            B_GERMANICA,
            B_ORIENTALIS,
            ANOTHER_SPECIES
        } = req.body;

        const sql = `
            INSERT INTO survey_kecoa 
            (TANGGAL, WILKER, LOKASI_PENGAMATAN, 
             JUMLAH_PERANGKAP, JUMLAH_TERTANGKAP, 
             P_AMERICANA, P_BRANCA, B_GERMANICA, B_ORIENTALIS, ANOTHER_SPECIES)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        await db.query(sql, [
            TANGGAL,
            WILKER,
            LOKASI_PENGAMATAN,
            parseInt(JUMLAH_PERANGKAP) || 0,
            parseInt(JUMLAH_TERTANGKAP) || 0,
            parseInt(P_AMERICANA) || 0,
            parseInt(P_BRANCA) || 0,
            parseInt(B_GERMANICA) || 0,
            parseInt(B_ORIENTALIS) || 0,
            parseInt(ANOTHER_SPECIES) || 0
        ]);

        res.redirect('/input');

    } catch (err) {
        console.error("Gagal input kecoa:", err);
        res.status(500).send("Error server.");
    }
});



// ===================================================
// 3. INPUT TIKUS (PENGAWASAN TRAP)
// ===================================================
router.get('/tikus-pengawasan', async (req, res) => {
    const wilkers = await getWilkers();
    res.render('input-tikus-pengawasan', { title: 'Input Pengawasan Tikus', wilkers: wilkers });
});

router.post('/tikus-pengawasan', async (req, res) => {
    try {
        const { tanggal, wilker, lokasi_pemasangan_trap, jumlah_pemasangan_trap, jumlah_trap_terdapat_tikus, jenis_tikus, jumlah_tikus } = req.body;

        if (!tanggal || !wilker) return res.status(400).send("Wajib diisi.");

        const sql = `INSERT INTO pengawasan_tikus (tanggal, wilker, lokasi_pemasangan_trap, jumlah_pemasangan_trap, jumlah_trap_terdapat_tikus, jenis_tikus, jumlah_tikus) VALUES (?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [
            tanggal, wilker, lokasi_pemasangan_trap, 
            parseInt(jumlah_pemasangan_trap) || 0, 
            parseInt(jumlah_trap_terdapat_tikus) || 0, 
            jenis_tikus, 
            parseInt(jumlah_tikus) || 0
        ]);
        res.redirect('/input');
    } catch (err) { console.error("Gagal tikus pengawasan:", err); res.status(500).send("Error server."); }
});

// ===================================================
// 4. INPUT TIKUS (KONDISI LINGKUNGAN)
// ===================================================
router.get('/tikus-kondisi', (req, res) => res.render('input-tikus-kondisi', { title: 'Input Kondisi Lingkungan Tikus' }));

router.post('/tikus-kondisi', async (req, res) => {
    try {
        const { TANGGAL, WILKER, LOKASI, KOTORAN, BAU_AIR_SENI, BEKAS_GIGITAN, GENANGAN_AIR, KEBERADAAN_SAMPAH, KONDISI_TPS, KONDISI_SELOKAN, RIWAYAT_BANJIR } = req.body;
        
        if (!TANGGAL || !WILKER) return res.status(400).send("Wajib diisi.");

        const sql = `INSERT INTO kondisi_tikus (tanggal, wilker, lokasi, kotoran, bau_air_seni, bekas_gigitan, genangan_air, keberadaan_sampah, kondisi_tps, kondisi_selokan, riwayat_banjir) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [TANGGAL, WILKER, LOKASI, KOTORAN, BAU_AIR_SENI, BEKAS_GIGITAN, GENANGAN_AIR, KEBERADAAN_SAMPAH, KONDISI_TPS, KONDISI_SELOKAN, RIWAYAT_BANJIR]);
        res.redirect('/input');
    } catch (err) { console.error("Gagal tikus kondisi:", err); res.status(500).send("Error server."); }
});

// ===================================================
// 5. INPUT DBD (PENGAMATAN JENTIK)
// ===================================================
router.get('/dbd-pengamatan', (req, res) => res.render('input-dbd-pengamatan', { title: 'Input Pengamatan Jentik DBD' }));

router.post('/dbd-pengamatan', async (req, res) => {
    try {
        const { BULAN, WILKER, AREA, LOKASI, RUMAH_DIPERIKSA, RUMAH_POSITIF, KONTAINER_DIPERIKSA, KONTAINER_POSITIF } = req.body;

        if (!BULAN || !WILKER) return res.status(400).send("Wajib diisi.");

        const sql = `INSERT INTO pengamatan_dbd (BULAN, WILKER, AREA, LOKASI, RUMAH_DIPERIKSA, RUMAH_POSITIF, KONTAINER_DIPERIKSA, KONTAINER_POSITIF) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [
            BULAN, WILKER, AREA, LOKASI, 
            parseInt(RUMAH_DIPERIKSA) || 0, 
            parseInt(RUMAH_POSITIF) || 0, 
            parseInt(KONTAINER_DIPERIKSA) || 0, 
            parseInt(KONTAINER_POSITIF) || 0
        ]);
        res.redirect('/input');
    } catch (err) { console.error("Gagal DBD Pengamatan:", err); res.status(500).send("Error server."); }
});

// ===================================================
// 6. INPUT DBD (PENGENDALIAN / FOGGING)
// ===================================================
router.get('/dbd-pengendalian', (req, res) => res.render('input-dbd-pengendalian', { title: 'Input Pengendalian DBD (Fogging)' }));

router.post('/dbd-pengendalian', async (req, res) => {
    try {
        const { TANGGAL, WILKER, AREA, LOKASI, LUAS_M2, JUMLAH_RUMAH, MERK_DAGANG, JUMLAH_L, CAMPURAN_SOLAR } = req.body;
        
        if (!TANGGAL || !WILKER) return res.status(400).send("Wajib diisi.");

        const sql = `INSERT INTO pengendalian_dbd (TANGGAL, WILKER, AREA, LOKASI, LUAS_M2, JUMLAH_RUMAH, MERK_DAGANG, JUMLAH_L, CAMPURAN_SOLAR) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
        await db.query(sql, [
            TANGGAL, WILKER, AREA, LOKASI, 
            parseFloat(LUAS_M2) || 0, 
            parseInt(JUMLAH_RUMAH) || 0, 
            MERK_DAGANG, 
            parseFloat(JUMLAH_L) || 0, 
            parseInt(CAMPURAN_SOLAR) || 0
        ]);
        res.redirect('/input');
    } catch (err) { console.error("Gagal DBD Fogging:", err); res.status(500).send("Error server."); }
});

// ===================================================
// 7. INPUT MALARIA (TABEL TUNGGAL: survey_malaria)
// ===================================================

router.get('/malaria', (req, res) => {
    // Pastikan file EJS yang dirender adalah 'input-malaria'
    res.render('input-malaria', {
        title: 'Input Data Malaria'
    });
});

router.post('/malaria', async (req, res) => {
    try {
        // Ambil SEMUA field dengan CASING HURUF KECIL dari EJS
        const { 
            tanggal, wilker, tipe, lokasi, jam_mulai, jam_selesai, 
            jumlah_uod, jumlah_uol, jumlah_dd, jumlah_kd,
            temperatur, kelembapan, kecepatan_angin, umpan_orang,
            mbr_anopheles_subpictus, mbr_anopheles_sundaicus, mbr_anopheles_other,
            mhd_anopheles_subpictus, mhd_anopheles_sundaicus, mhd_anopheles_other
        } = req.body;

        if (!tanggal || !wilker || !lokasi) {
            return res.status(400).send("Error: Tanggal, Wilker, dan Lokasi wajib diisi.");
        }

        // Tentukan nama kolom target (Huruf Besar sesuai DB survey_malaria)
        const columns = [
            'TANGGAL', 'WILKER', 'TIPE', 'LOKASI', 'JAM_MULAI', 'JAM_SELESAI', 
            'JUMLAH_UOD', 'JUMLAH_UOL', 'JUMLAH_DD', 'JUMLAH_KD',
            'TEMPERATUR', 'KELEMBAPAN', 'KECEPATAN_ANGIN', 'UMPAN_ORANG',
            'MBR_ANOPHELES_SUBPICTUS', 'MBR_ANOPHELES_SUNDAICUS', 'MBR_ANOPHELES_OTHER',
            'MHD_ANOPHELES_SUBPICTUS', 'MHD_ANOPHELES_SUNDAICUS', 'MHD_ANOPHELES_OTHER'
        ];
        
        // Siapkan array values dengan konversi tipe data yang aman
        const values = [
            tanggal, wilker, tipe, lokasi, jam_mulai, jam_selesai, 
            parseInt(jumlah_uod)||0, parseInt(jumlah_uol)||0, parseInt(jumlah_dd)||0, parseInt(jumlah_kd)||0,
            parseFloat(temperatur)||0, parseFloat(kelembapan)||0, parseFloat(kecepatan_angin)||0, parseInt(umpan_orang)||0,
            parseInt(mbr_anopheles_subpictus)||0, parseInt(mbr_anopheles_sundaicus)||0, parseInt(mbr_anopheles_other)||0,
            parseInt(mhd_anopheles_subpictus)||0, parseInt(mhd_anopheles_sundaicus)||0, parseInt(mhd_anopheles_other)||0
        ];
        
        // Eksekusi Query INSERT TUNGGAL
        const placeholders = columns.map(() => '?').join(', ');
        const sql = `INSERT INTO survey_malaria (${columns.join(', ')}) VALUES (${placeholders})`;

        await db.query(sql, values);
        res.redirect('/input');

    } catch (err) {
        console.error("Gagal menyimpan data malaria:", err);
        res.status(500).send("Error server: " + err.message);
    }
    // UPLOAD Excel Larva
        const multer = require('multer');
        const XLSX = require('xlsx');

        const upload = multer({ dest: 'uploads/' });

        router.get('/larva', (req, res) => {
            res.render('input-larva', { title: "Input Larva" });
        });
    

});
// ===================================================
// 8. UPLOAD EXCEL LARVA — FIXED & CLEAN
// ===================================================

// FORM UPLOAD LARVA
router.get('/larva-upload', (req, res) => {
    res.render('input-larva', { 
        title: "Upload Data Larva (Excel)" 
    });
});

// PROSES UPLOAD LARVA
router.post('/larva-upload', upload.single('excelFile'), async (req, res) => {
    try {
        const filePath = req.file.path;
        const workbook = XLSX.readFile(filePath);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);

        for (const row of rows) {

            await db.query(`INSERT INTO larva SET ?`, {
                start: row['start'] || null,
                end: row['end'] || null,
                start_geopoint: row['start-geopoint'] || null,
                start_geopoint_latitude: row['_start-geopoint_latitude'] || null,
                start_geopoint_longitude: row['_start-geopoint_longitude'] || null,
                start_geopoint_altitude: row['_start-geopoint_altitude'] || null,
                start_geopoint_precision: row['_start-geopoint_precision'] || null,

                TANGGAL_PEMERIKSAAN: row['TANGGAL PEMERIKSAAN : '] || null,
                TITIK_LOKASI_ANDA: row['TITIK LOKASI ANDA'] || null,
                TITIK_LOKASI_ANDA_latitude: row['_TITIK LOKASI ANDA_latitude'] || null,
                TITIK_LOKASI_ANDA_longitude: row['_TITIK LOKASI ANDA_longitude'] || null,
                TITIK_LOKASI_ANDA_altitude: row['_TITIK LOKASI ANDA_altitude'] || null,
                TITIK_LOKASI_ANDA_precision: row['_TITIK LOKASI ANDA_precision'] || null,

                RT: row['RT :'] || null,
                RW: row['RW :'] || null,
                KELURAHAN: row['KELURAHAN :'] || null,
                KECAMATAN: row['KECAMATAN :'] || null,
                KABUPATEN_KOTA: row['KABUPATEN/KOTA :'] || null,
                PEMERIKSA: row['PEMERIKSA :'] || null,

                NOMOR_RUMAH_BANGUNAN: row['NOMOR RUMAH/BANGUNAN'] || null,
                NAMA_KK_ATAU_BANGUNAN: row['NAMA KK ATAU BANGUNAN'] || null,

                DRUM_LUAR_RUMAH_BANGUNAN: row['DRUM (LUAR RUMAH/BANGUNAN)'] || null,
                BM_WC_LUAR_RUMAH_BANGUNAN: row['BM/WC (LUAR RUMAH/BANGUNAN)'] || null,
                TEMPAYAN_LUAR_RUMAH_BANGUNAN: row['TEMPAYAN (LUAR RUMAH/BANGUNAN)'] || null,
                LAIN_LAIN_LUAR_RUMAH_BANGUNAN: row['LAIN-LAIN (LUAR RUMAH/BANGUNAN)'] || null,

                DRUM_DALAM_RUMAH_BANGUNAN: row['DRUM (DALAM RUMAH/BANGUNAN)'] || null,
                BM_WC_DALAM_RUMAH_BANGUNAN: row['BM/WC (DALAM RUMAH/BANGUNAN)'] || null,
                TEMPAYAN_DALAM_RUMAH_BANGUNAN: row['TEMPAYAN (DALAM RUMAH/BANGUNAN)'] || null,
                LAIN_LAIN_DALAM_RUMAH_BANGUNAN: row['LAIN-LAIN (DALAM RUMAH/BANGUNAN)'] || null,

                Jumlah_kontainer: row['Jumlah seluruh kontainer yang diperiksa (di dalam dan di luar rumah/bangunan)'] || null,

                id: row['_id'] || null,
                uuid: row['_uuid'] || null,
                submission_time: row['_submission_time'] || null,
                validation_status: row['_validation_status'] || null,
                notes: row['_notes'] || null,
                status: row['_status'] || null,
                submitted_by: row['_submitted_by'] || null,
                version: row['__version__'] || null,
                tags: row['_tags'] || null,
                index: row['_index'] || null
            });
        }

        res.send(`<h2>Upload berhasil ✔</h2><a href="/input">Kembali</a>`);

    } catch (err) {
        console.error(err);
        res.status(500).send("Gagal mengupload file.");
    }
});


module.exports = router;