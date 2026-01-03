// routes/edit.js

const express = require('express');
const router = express.Router();
const db = require('../config/database');


router.get('/', (req, res) => {
    res.render('edit-hub', { title: "Edit / Update Data" });
});


// ============== LIST DATA LALAT ==============
router.get('/lalat', async (req, res) => {
    try {
        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
                tanggal,
                wilker,
                lokasi,
                kepadatan_ekor,
                suhu,
                kelembapan,
                kecepatan_angin,
                pencahayaan
            FROM survey_lalat
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE tanggal BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY tanggal ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-lalat-list", { 
            title: "Pilih Data Lalat untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list lalat:", err);
        res.status(500).send("Error server.");
    }
});


// ============== FORM EDIT LALAT ==============
router.get('/lalat/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(`SELECT * FROM survey_lalat WHERE id = ?`, [id]);

        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan");

        res.render('edit-lalat', {
            title: "Edit Data Lalat",
            data: rows[0]
        });

    } catch (err) {
        console.error("Gagal ambil data lalat untuk edit:", err);
        res.status(500).send("Server error");
    }
});

// ============== UPDATE DATA LALAT ==============
router.post('/lalat/update', async (req, res) => {
    const { id, tanggal, wilker, lokasi, kepadatan_ekor, suhu, kelembapan, kecepatan_angin, pencahayaan } = req.body;

    try {
        await db.query(`
            UPDATE survey_lalat SET
                tanggal = ?,
                wilker = ?,
                lokasi = ?,
                kepadatan_ekor = ?,
                suhu = ?,
                kelembapan = ?,
                kecepatan_angin = ?,
                pencahayaan = ?
            WHERE id = ?
        `, [
            tanggal,
            wilker,
            lokasi,
            parseFloat(kepadatan_ekor) || 0,
            parseFloat(suhu) || 0,
            parseFloat(kelembapan) || 0,
            parseFloat(kecepatan_angin) || 0,
            parseInt(pencahayaan) || 0,
            id
        ]);

        res.redirect('/edit/lalat');

    } catch (err) {
        console.error("Gagal update data lalat:", err);
        res.status(500).send("Server error");
    }
});

// ============================
// LIST DATA KECOA
// ============================
router.get('/kecoa', async (req, res) => {
    try {

        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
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
            FROM survey_kecoa
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE TANGGAL BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY TANGGAL DESC `;

        const [rows] = await db.query(query, params);

        res.render("edit-kecoa-list", { 
            title: "Pilih Data Kecoa untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list kecoa:", err);
        res.status(500).send("Error server.");
    }
});



// ============================
// FORM EDIT KECOA
// ============================
router.get('/kecoa/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(`SELECT * FROM survey_kecoa WHERE id = ?`, [id]);
        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan.");

        res.render("edit-kecoa", {
            title: "Edit Data Kecoa",
            dataToEdit: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data kecoa:", err);
        res.status(500).send("Error server.");
    }
});


// ============================
// UPDATE KECOA
// ============================
router.post('/kecoa/update', async (req, res) => {

    const { 
        id,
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

    try {

        const sql = `
            UPDATE survey_kecoa SET
                TANGGAL = ?,
                WILKER = ?,
                LOKASI_PENGAMATAN = ?,
                JUMLAH_PERANGKAP = ?,
                JUMLAH_TERTANGKAP = ?,
                P_AMERICANA = ?,
                P_BRANCA = ?,
                B_GERMANICA = ?,
                B_ORIENTALIS = ?,
                ANOTHER_SPECIES = ?
            WHERE id = ?
        `;

        await db.query(sql, [
            TANGGAL,
            WILKER,
            LOKASI_PENGAMATAN,
            parseInt(JUMLAH_PERANGKAP)||0,
            parseInt(JUMLAH_TERTANGKAP)||0,
            parseInt(P_AMERICANA)||0,
            parseInt(P_BRANCA)||0,
            parseInt(B_GERMANICA)||0,
            parseInt(B_ORIENTALIS)||0,
            parseInt(ANOTHER_SPECIES)||0,
            id
        ]);

        res.redirect('/edit/kecoa');

    } catch (err) {
        console.error("Gagal update kecoa:", err);
        res.status(500).send("Error server.");
    }
});

// ============================
// LIST DATA TIKUS PENGAWASAN
// ============================
router.get('/tikus-pengawasan', async (req, res) => {
    console.log("➡ ROUTE /edit/tikus-pengawasan DIPANGGIL");
    try {
        const { start, end } = req.query;

        let query = `
            SELECT
                id,
                tanggal,
                wilker,
                lokasi_pemasangan_trap,
                jumlah_pemasangan_trap,
                jumlah_trap_terdapat_tikus,
                jenis_tikus,
                jumlah_tikus
            FROM pengawasan_tikus
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE tanggal BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY tanggal ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-tikus-pengawasan-list", {
            title: "Pilih Data Pengawasan Tikus untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list tikus pengawasan:", err);
        res.status(500).send("Error server.");
    }
});


// ============================
// FORM EDIT TIKUS PENGAWASAN
// ============================
router.get('/tikus-pengawasan/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(`SELECT * FROM pengawasan_tikus WHERE id = ?`, [id]);

        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan.");

        res.render("edit-tikus-pengawasan", {
            title: "Edit Data Pengawasan Tikus",
            dataToEdit: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data tikus pengawasan:", err);
        res.status(500).send("Error server.");
    }
});

// ============================
// UPDATE TIKUS PENGAWASAN
// ============================
router.post('/tikus-pengawasan/update', async (req, res) => {
    const {
        id,
        tanggal,
        wilker,
        lokasi_pemasangan_trap,
        jumlah_pemasangan_trap,
        jumlah_trap_terdapat_tikus,
        jenis_tikus,
        jumlah_tikus
    } = req.body;

    try {
        await db.query(`
            UPDATE pengawasan_tikus
            SET 
                tanggal = ?,
                wilker = ?,
                lokasi_pemasangan_trap = ?,
                jumlah_pemasangan_trap = ?,
                jumlah_trap_terdapat_tikus = ?,
                jenis_tikus = ?,
                jumlah_tikus = ?
            WHERE id = ?
        `, [
            tanggal,
            wilker,
            lokasi_pemasangan_trap,
            parseInt(jumlah_pemasangan_trap) || 0,
            parseInt(jumlah_trap_terdapat_tikus) || 0,
            jenis_tikus,
            parseInt(jumlah_tikus) || 0,
            id
        ]);

        res.redirect('/edit/tikus-pengawasan');

    } catch (err) {
        console.error("Gagal update tikus pengawasan:", err);
        res.status(500).send("Error server.");
    }
});

// ============================
// LIST DATA KONDISI LINGKUNGAN TIKUS
// ============================
router.get('/tikus-kondisi', async (req, res) => {
    try {
        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
                tanggal,
                wilker,
                lokasi,
                kotoran,
                bau_air_seni,
                bekas_gigitan,
                genangan_air,
                keberadaan_sampah,
                kondisi_tps,
                kondisi_selokan,
                riwayat_banjir
            FROM kondisi_tikus
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE tanggal BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY tanggal ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-tikus-kondisi-list", { 
            title: "Pilih Data Kondisi Tikus untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list kondisi tikus:", err);
        res.status(500).send("Error server.");
    }
});
// ============================
// FORM EDIT KONDISI LINGKUNGAN TIKUS
// ============================
router.get('/tikus-kondisi/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(`SELECT * FROM kondisi_tikus WHERE id = ?`, [id]);

        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan.");

        res.render("edit-tikus-kondisi", {
            title: "Edit Kondisi Lingkungan Tikus",
            data: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data kondisi tikus:", err);
        res.status(500).send("Server error");
    }
});
// ============================
// UPDATE KONDISI TIKUS
// ============================
router.post('/tikus-kondisi/update', async (req, res) => {
    const {
        id, tanggal, wilker, lokasi,
        kotoran, bau_air_seni, bekas_gigitan,
        genangan_air, keberadaan_sampah,
        kondisi_tps, kondisi_selokan, riwayat_banjir
    } = req.body;

    try {
        await db.query(`
            UPDATE kondisi_tikus SET
                tanggal = ?,
                wilker = ?,
                lokasi = ?,
                kotoran = ?,
                bau_air_seni = ?,
                bekas_gigitan = ?,
                genangan_air = ?,
                keberadaan_sampah = ?,
                kondisi_tps = ?,
                kondisi_selokan = ?,
                riwayat_banjir = ?
            WHERE id = ?
        `, [
            tanggal, wilker, lokasi,
            kotoran, bau_air_seni, bekas_gigitan,
            genangan_air, keberadaan_sampah,
            kondisi_tps, kondisi_selokan, riwayat_banjir,
            id
        ]);

        res.redirect('/edit/tikus-kondisi');

    } catch (err) {
        console.error("Gagal update kondisi tikus:", err);
        res.status(500).send("Server error");
    }
});
// ============================
// LIST DATA DBD PENGAMATAN
// ============================
router.get("/dbd-pengamatan", async (req, res) => {
    const { start, end } = req.query;

    let where = "";
    let params = [];

    if (start) {
        where += " AND DATE_FORMAT(tanggal, '%Y-%m') >= ?";
        params.push(start);
    }

    if (end) {
        where += " AND DATE_FORMAT(tanggal, '%Y-%m') <= ?";
        params.push(end);
    }

    try {
        const [rows] = await db.query(
            `
            SELECT 
                id,
                DATE_FORMAT(tanggal, '%Y-%m') AS BULAN,
                wilker AS WILKER,
                area AS AREA,
                lokasi AS LOKASI,
                rumah_diperiksa AS RUMAH_DIPERIKSA,
                rumah_positif AS RUMAH_POSITIF,
                kontainer_diperiksa AS KONTAINER_DIPERIKSA,
                kontainer_positif AS KONTAINER_POSITIF
            FROM pengamatan_dbd
            WHERE 1=1 ${where}
            ORDER BY tanggal ASC
            `,
            params
        );

        res.render("edit-dbd-pengamatan-list", { 
            title: "Edit Pengamatan DBD",
            data: rows, 
            start, 
            end 
        });


    } catch (err) {
        console.error("ERROR LIST DBD:", err);
        res.status(500).send("Gagal memuat daftar pengamatan DBD.");
    }
});

router.get("/dbd-pengamatan/:id", async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(
            `
            SELECT 
                id,
                DATE_FORMAT(tanggal, '%Y-%m') AS BULAN,
                wilker AS WILKER,
                area AS AREA,
                lokasi AS LOKASI,
                rumah_diperiksa AS RUMAH_DIPERIKSA,
                rumah_positif AS RUMAH_POSITIF,
                kontainer_diperiksa AS KONTAINER_DIPERIKSA,
                kontainer_positif AS KONTAINER_POSITIF
            FROM pengamatan_dbd
            WHERE id = ?
            `,
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).send("Data tidak ditemukan.");
        }

        res.render("edit-dbd-pengamatan", { 
            title: "Edit Data Pengamatan DBD", 
            dataToEdit: rows[0] 
        });


    } catch (err) {
        console.error("ERROR GET DBD:", err);
        res.status(500).send("Gagal memuat data untuk diedit.");
    }
});


router.post("/dbd-pengamatan/update", async (req, res) => {
    const {
        id,
        BULAN,
        WILKER,
        AREA,
        LOKASI,
        RUMAH_DIPERIKSA,
        RUMAH_POSITIF,
        KONTAINER_DIPERIKSA,
        KONTAINER_POSITIF
    } = req.body;

    try {
        await db.query(
            `
            UPDATE pengamatan_dbd
            SET 
                tanggal = STR_TO_DATE(?, '%Y-%m'),
                wilker = ?,
                area = ?,
                lokasi = ?,
                rumah_diperiksa = ?,
                rumah_positif = ?,
                kontainer_diperiksa = ?,
                kontainer_positif = ?
            WHERE id = ?
            `,
            [
                BULAN, WILKER, AREA, LOKASI,
                RUMAH_DIPERIKSA, RUMAH_POSITIF,
                KONTAINER_DIPERIKSA, KONTAINER_POSITIF,
                id
            ]
        );

        res.redirect("/edit/dbd-pengamatan");

    } catch (err) {
        console.error("ERROR UPDATE DBD:", err);
        res.status(500).send("Gagal mengupdate data.");
    }
});


// ==============================
// LIST DATA FOGGING
// ==============================
router.get('/dbd-pengendalian', async (req, res) => {
    try {
        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
                TANGGAL,
                WILKER,
                AREA,
                LOKASI,
                LUAS_M2,
                JUMLAH_RUMAH,
                MERK_DAGANG,
                JUMLAH_L,
                CAMPURAN_SOLAR
            FROM pengendalian_dbd
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE TANGGAL BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY TANGGAL ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-dbd-pengendalian-list", { 
            title: "Pilih Data Fogging untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list fogging:", err);
        res.status(500).send("Error server.");
    }
});

// ==============================
// FORM EDIT FOGGING
// ==============================
router.get('/dbd-pengendalian/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(
            `SELECT * FROM pengendalian_dbd WHERE id = ?`,
            [id]
        );

        if (rows.length === 0) 
            return res.status(404).send("Data tidak ditemukan.");

        res.render("edit-dbd-pengendalian", {
            title: "Edit Data Fogging",
            dataToEdit: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data fogging:", err);
        res.status(500).send("Error server.");
    }
});

// ==============================
// UPDATE DATA FOGGING
// ==============================
router.post('/dbd-pengendalian/update', async (req, res) => {
    const {
        id, TANGGAL, WILKER, AREA, LOKASI,
        LUAS_M2, JUMLAH_RUMAH, MERK_DAGANG,
        JUMLAH_L, CAMPURAN_SOLAR
    } = req.body;

    try {
        await db.query(`
            UPDATE pengendalian_dbd SET
                TANGGAL = ?,
                WILKER = ?,
                AREA = ?,
                LOKASI = ?,
                LUAS_M2 = ?,
                JUMLAH_RUMAH = ?,
                MERK_DAGANG = ?,
                JUMLAH_L = ?,
                CAMPURAN_SOLAR = ?
            WHERE id = ?
        `, [
            TANGGAL,
            WILKER,
            AREA,
            LOKASI,
            parseFloat(LUAS_M2) || 0,
            parseInt(JUMLAH_RUMAH) || 0,
            MERK_DAGANG,
            parseFloat(JUMLAH_L) || 0,
            parseFloat(CAMPURAN_SOLAR) || 0,
            id
        ]);

        res.redirect('/edit/dbd-pengendalian');

    } catch (err) {
        console.error("Gagal update data fogging:", err);
        res.status(500).send("Error server.");
    }
});
// ============================
// LIST DATA MALARIA
// ============================
router.get('/malaria', async (req, res) => {
    try {
        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
                TANGGAL,
                WILKER,
                TIPE,
                LOKASI,
                JAM_MULAI,
                JAM_SELESAI,
                JUMLAH_UOD,
                JUMLAH_UOL,
                JUMLAH_DD,
                JUMLAH_KD,
                TEMPERATUR,
                KELEMBAPAN,
                KECEPATAN_ANGIN,
                UMPAN_ORANG,
                MBR_ANOPHELES_SUBPICTUS,
                MBR_ANOPHELES_SUNDAICUS,
                MBR_ANOPHELES_OTHER,
                MHD_ANOPHELES_SUBPICTUS,
                MHD_ANOPHELES_SUNDAICUS,
                MHD_ANOPHELES_OTHER
            FROM survey_malaria
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE TANGGAL BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY TANGGAL ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-malaria-list", { 
            title: "Pilih Data Malaria untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list malaria:", err);
        res.status(500).send("Error server.");
    }
});
// ============================
// LIST DATA MALARIA
// ============================
router.get('/malaria', async (req, res) => {
    try {
        const { start, end } = req.query;

        let query = `
            SELECT 
                id,
                TANGGAL,
                WILKER,
                TIPE,
                LOKASI,
                JAM_MULAI,
                JAM_SELESAI,
                JUMLAH_UOD,
                JUMLAH_UOL,
                JUMLAH_DD,
                JUMLAH_KD,
                TEMPERATUR,
                KELEMBAPAN,
                KECEPATAN_ANGIN,
                UMPAN_ORANG,
                MBR_ANOPHELES_SUBPICTUS,
                MBR_ANOPHELES_SUNDAICUS,
                MBR_ANOPHELES_OTHER,
                MHD_ANOPHELES_SUBPICTUS,
                MHD_ANOPHELES_SUNDAICUS,
                MHD_ANOPHELES_OTHER
            FROM survey_malaria
        `;

        let params = [];

        if (start && end) {
            query += ` WHERE TANGGAL BETWEEN ? AND ? `;
            params.push(start, end);
        }

        query += ` ORDER BY TANGGAL ASC`;

        const [rows] = await db.query(query, params);

        res.render("edit-malaria-list", { 
            title: "Pilih Data Malaria untuk Diedit",
            data: rows,
            start,
            end
        });

    } catch (err) {
        console.error("Gagal mengambil list malaria:", err);
        res.status(500).send("Error server.");
    }
});
// ============================
// FORM EDIT MALARIA
// ============================
router.get('/malaria/:id', async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.query(`SELECT * FROM survey_malaria WHERE id = ?`, [id]);

        if (rows.length === 0) return res.status(404).send("Data tidak ditemukan.");

        res.render("edit-malaria", {
            title: "Edit Data Malaria",
            dataToEdit: rows[0]
        });

    } catch (err) {
        console.error("Gagal mengambil data malaria:", err);
        res.status(500).send("Error server.");
    }
});
// ============================
// UPDATE MALARIA
// ============================
router.post('/malaria/update', async (req, res) => {
    const body = req.body;

    try {
        await db.query(`
            UPDATE survey_malaria SET
                TANGGAL=?, WILKER=?, TIPE=?, LOKASI=?, JAM_MULAI=?, JAM_SELESAI=?,
                JUMLAH_UOD=?, JUMLAH_UOL=?, JUMLAH_DD=?, JUMLAH_KD=?,
                TEMPERATUR=?, KELEMBAPAN=?, KECEPATAN_ANGIN=?, UMPAN_ORANG=?,
                MBR_ANOPHELES_SUBPICTUS=?, MBR_ANOPHELES_SUNDAICUS=?, MBR_ANOPHELES_OTHER=?,
                MHD_ANOPHELES_SUBPICTUS=?, MHD_ANOPHELES_SUNDAICUS=?, MHD_ANOPHELES_OTHER=?
            WHERE id=?
        `, [
            body.TANGGAL,
            body.WILKER,
            body.TIPE,
            body.LOKASI,
            body.JAM_MULAI,
            body.JAM_SELESAI,
            parseInt(body.JUMLAH_UOD)||0,
            parseInt(body.JUMLAH_UOL)||0,
            parseInt(body.JUMLAH_DD)||0,
            parseInt(body.JUMLAH_KD)||0,
            parseFloat(body.TEMPERATUR)||0,
            parseFloat(body.KELEMBAPAN)||0,
            parseFloat(body.KECEPATAN_ANGIN)||0,
            parseInt(body.UMPAN_ORANG)||0,
            parseInt(body.MBR_ANOPHELES_SUBPICTUS)||0,
            parseInt(body.MBR_ANOPHELES_SUNDAICUS)||0,
            parseInt(body.MBR_ANOPHELES_OTHER)||0,
            parseInt(body.MHD_ANOPHELES_SUBPICTUS)||0,
            parseInt(body.MHD_ANOPHELES_SUNDAICUS)||0,
            parseInt(body.MHD_ANOPHELES_OTHER)||0,
            body.id
        ]);

        res.redirect('/edit/malaria');

    } catch (err) {
        console.error("Gagal update malaria:", err);
        res.status(500).send("Server error");
    }
});



module.exports = router;
