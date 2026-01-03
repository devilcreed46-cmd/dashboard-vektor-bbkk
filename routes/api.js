    const express = require('express');
    const router = express.Router();
    const db = require('../config/database');
    const { Parser } = require('json2csv');

    // Fungsi helper untuk mengubah nomor bulan (e.g., '01') menjadi nama bulan ('JANUARI')
    const getMonthName = (monthNumberStr) => {
        const names = ['JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI', 'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER'];
        const monthIndex = parseInt(monthNumberStr, 10) - 1;
        return names[monthIndex] || '';
    };

    const buildFilter = (vektor, bulan, tahun, wilker) => {
        let whereClauses = [];
        let params = [];

        let dateColumn = (vektor === 'malaria' || vektor === 'kecoa' || vektor === 'dbd' || vektor === 'pengendalian_dbd')
            ? 'TANGGAL'
            : 'tanggal';

        let wilkerColumn = (vektor === 'malaria' || vektor === 'kecoa' || vektor === 'dbd' || vektor === 'pengendalian_dbd')
            ? 'WILKER'
            : 'wilker';

        // ------------------------------------------------------
        // 1. PENGAMATAN DBD & PENGENDALIAN DBD (DATE/ YYYY-MM-DD)
        // ------------------------------------------------------
        if (vektor === 'dbd' || vektor === 'pengamatan_dbd' || vektor === 'pengendalian_dbd') {
            if (bulan) {
                whereClauses.push(`MONTH(${dateColumn}) = ?`);
                params.push(bulan);
            }
            if (tahun) {
                whereClauses.push(`YEAR(${dateColumn}) = ?`);
                params.push(tahun);
            }
        }

        // --------
        // ----------------------------------------------
        // 2. KECOA (format string dd/mm/yyyy)
        // ------------------------------------------------------
        else if (vektor === 'kecoa') {
            whereClauses.push(`DATE_FORMAT(STR_TO_DATE(${dateColumn}, '%d/%m/%Y'), '%Y-%m') = ?`);
            params.push(`${tahun}-${bulan}`);
        }

        // ------------------------------------------------------
        // 3. LAINNYA (tanggal normal YYYY-MM-DD)
        // ------------------------------------------------------
        else {
            whereClauses.push(`DATE_FORMAT(${dateColumn}, '%Y-%m') = ?`);
            params.push(`${tahun}-${bulan}`);
        }

        // FILTER WILKER
        if (wilker && wilker !== 'semua') {
            whereClauses.push(`UPPER(${wilkerColumn}) = UPPER(?)`);
            params.push(wilker);
        }

        return {
            whereSql: whereClauses.join(" AND "),
            params
        };
    };


    // ===========================================
    // ENDPOINT UTAMA UNTUK DATA DASHBOARD
    // ===========================================
    router.get('/data/:vektor', async (req, res) => {
        const { vektor } = req.params;
        const { wilker, bulan, tahun } = req.query;

        if (!bulan || !tahun) {
            return res.status(400).json({ error: "Parameter bulan dan tahun wajib diisi." });
        }

        try {
            let data;

            // Filter umum
            const { whereSql, params } = buildFilter(vektor, bulan, tahun, wilker);

            // =====================================================
            //   T I K U S
            // =====================================================
            if (vektor === 'tikus') {

                const [pengawasan] = await db.query(`
                    SELECT 
                        SUM(jumlah_pemasangan_trap) AS total_trap_dipasang,
                        SUM(jumlah_trap_terdapat_tikus) AS total_trap_positif,
                        SUM(jumlah_tikus) AS total_tikus_tertangkap
                    FROM pengawasan_tikus
                    WHERE ${whereSql}
                `, params);

                const [lingkungan] = await db.query(`
                    SELECT *
                    FROM kondisi_tikus
                    WHERE ${whereSql}
                `, params);

                const [details] = await db.query(`
                    SELECT *
                    FROM pengawasan_tikus
                    WHERE ${whereSql}
                    ORDER BY tanggal ASC
                `, params);

            const s = pengawasan[0];

            const trap = parseInt(s.total_trap_dipasang) || 0;
            const positif = parseInt(s.total_trap_positif) || 0;
            const tikus = parseInt(s.total_tikus_tertangkap) || 0;

            // Success Trap %
            const successTrap = trap > 0 ? (tikus / trap) * 100 : 0;

            // Index Pinjal
            const indexUmum = trap > 0 ? positif / trap : 0;
            const indexKhusus = trap > 0 ? tikus / trap : 0;

            data = {
                summary: {
                    ...s,
                    success_trap: successTrap,
                    index_pinjal_umum: indexUmum,
                    index_pinjal_khusus: indexKhusus,
                    status_umum: indexUmum > 1 ? "Tidak Memenuhi" : "Memenuhi",
                    status_khusus: indexKhusus > 1 ? "Tidak Memenuhi" : "Memenuhi"
                },
                environment: lingkungan,
                details
            };

            }

            // =====================================================
            //   L A L A T
            // =====================================================
            else if (vektor === 'lalat') {

                const [summary] = await db.query(`
                    SELECT 
                        COUNT(*) as total_survei, 
                        AVG(kepadatan_ekor) as avg_kepadatan,
                        AVG(suhu) as avg_suhu, 
                        AVG(kelembapan) as avg_kelembapan,
                        AVG(kecepatan_angin) as avg_kecepatan_angin,
                        GROUP_CONCAT(DISTINCT lokasi) as semua_lokasi
                    FROM survey_lalat
                    WHERE ${whereSql}
                `, params);

                const [details] = await db.query(`
                    SELECT *
                    FROM survey_lalat
                    WHERE ${whereSql}
                    ORDER BY tanggal DESC
                `, params);

                data = { summary: summary[0], details };
            }

            // =====================================================
            //   K E C O A
            // =====================================================
            else if (vektor === 'kecoa') {

                const [summary] = await db.query(`
                    SELECT 
                        SUM(JUMLAH_PERANGKAP) as total_trap_terpasang,
                        SUM(JUMLAH_TERTANGKAP) as total_tertangkap,
                        SUM(P_AMERICANA) as total_americana,
                        SUM(P_BRANCA) as total_branca,
                        SUM(B_GERMANICA) as total_germanica,
                        SUM(B_ORIENTALIS) as total_orientalis,
                        SUM(ANOTHER_SPECIES) as total_lain,
                        GROUP_CONCAT(DISTINCT LOKASI_PENGAMATAN) as semua_lokasi
                    FROM survey_kecoa
                    WHERE ${whereSql}
                `, params);

                const [details] = await db.query(`
                    SELECT *
                    FROM survey_kecoa
                    WHERE ${whereSql}
                    ORDER BY STR_TO_DATE(TANGGAL, '%d/%m/%Y') DESC
                `, params);

                const trap = parseFloat(summary[0].total_trap_terpasang) || 0;
                const tertangkap = parseFloat(summary[0].total_tertangkap) || 0;

                summary[0].density_index = trap > 0 ? tertangkap / trap : 0;

                data = { summary: summary[0], details };
            }
            // =====================================================
            //   M A L A R I A
            // =====================================================
            else if (vektor === 'malaria') {

                const periode = `${tahun}-${bulan}`;
                let malariaParams = [periode];
                let wilkerClause = "";

                if (wilker && wilker !== 'semua') {
                    wilkerClause = "AND UPPER(WILKER) = UPPER(?)";
                    malariaParams.push(wilker);
                }

                // Logic lintas hari
                const whereMalaria = `
                    DATE_FORMAT(
                        CASE 
                            WHEN JAM_MULAI < '12:00:00' THEN DATE_SUB(TANGGAL, INTERVAL 1 DAY)
                            ELSE TANGGAL
                        END,
                        '%Y-%m'
                    ) = ? ${wilkerClause}
                `;

            const [details] = await db.query(`
                SELECT 
                    TANGGAL,
                    JAM_MULAI,
                    JAM_SELESAI,
                    LOKASI,
                    TIPE,
                    
                    COALESCE(JUMLAH_UOD,0) AS uod,
                    COALESCE(JUMLAH_UOL,0) AS uol,
                    COALESCE(JUMLAH_DD,0) AS dd,
                    COALESCE(JUMLAH_KD,0) AS kd,

                    COALESCE(UMPAN_ORANG,0) AS umpan_orang,
                    COALESCE(TEMPERATUR,0) AS temperatur,
                    COALESCE(KELEMBAPAN,0) AS kelembapan,
                    COALESCE(KECEPATAN_ANGIN,0) AS kecepatan_angin,

                    COALESCE(MBR_ANOPHELES_SUBPICTUS,0) AS mbr_sub,
                    COALESCE(MBR_ANOPHELES_SUNDAICUS,0) AS mbr_sun,
                    COALESCE(MBR_ANOPHELES_OTHER,0) AS mbr_oth,

                    COALESCE(MHD_ANOPHELES_SUBPICTUS,0) AS mhd_sub,
                    COALESCE(MHD_ANOPHELES_SUNDAICUS,0) AS mhd_sun,
                    COALESCE(MHD_ANOPHELES_OTHER,0) AS mhd_oth
                FROM survey_malaria
                WHERE ${whereMalaria}
                ORDER BY TANGGAL, JAM_MULAI
            `, malariaParams);
                const [summary] = await db.query(`
                    SELECT 
                        MAX(UMPAN_ORANG) AS total_umpan,
                        SUM(JUMLAH_UOD + JUMLAH_UOL) AS total_biting,
                        SUM(JUMLAH_DD + JUMLAH_KD) AS total_resting,
                        SUM(MBR_ANOPHELES_SUNDAICUS + MHD_ANOPHELES_SUNDAICUS) AS total_sun,
                        SUM(MBR_ANOPHELES_SUBPICTUS + MHD_ANOPHELES_SUBPICTUS) AS total_sub,
                        SUM(MBR_ANOPHELES_OTHER + MHD_ANOPHELES_OTHER) AS total_oth,
                        GROUP_CONCAT(DISTINCT LOKASI) AS semua_lokasi
                    FROM survey_malaria
                    WHERE ${whereMalaria}
                `, malariaParams);

                data = { summary: summary[0], details };
            }

// =====================================================
//   D B D  +  L A R V A   (FINAL CLEAN VERSION)
// =====================================================
else if (vektor === 'dbd') {

    const { whereSql, params } = buildFilter('pengamatan_dbd', bulan, tahun, wilker);

    const [summaryByArea] = await db.query(`
        SELECT 
            area,
            SUM(rumah_diperiksa) AS total_rumah_diperiksa,
            SUM(rumah_positif) AS total_rumah_positif,
            SUM(kontainer_diperiksa) AS total_kontainer_diperiksa,
            SUM(kontainer_positif) AS total_kontainer_positif
        FROM pengamatan_dbd
        WHERE ${whereSql}
        GROUP BY area
    `, params);

    const [totalResult] = await db.query(`
        SELECT 
            SUM(rumah_diperiksa) AS total_keseluruhan_diperiksa,
            SUM(rumah_positif) AS total_keseluruhan_positif,
            SUM(kontainer_diperiksa) AS total_keseluruhan_kontainer_diperiksa,
            SUM(kontainer_positif) AS total_keseluruhan_kontainer_positif,
            GROUP_CONCAT(DISTINCT lokasi) AS semua_lokasi
        FROM pengamatan_dbd
        WHERE ${whereSql}
    `, params);

    const [details] = await db.query(`
        SELECT *
        FROM pengamatan_dbd
        WHERE ${whereSql}
        ORDER BY tanggal ASC
    `, params);

    const { whereSql: whereFog, params: paramsFog } = buildFilter(
        'pengendalian_dbd', bulan, tahun, wilker
    );

    const [pengendalian] = await db.query(`
        SELECT *
        FROM pengendalian_dbd
        WHERE ${whereFog}
        ORDER BY TANGGAL ASC
    `, paramsFog);

    // SET data awal
    data = {
        summaryByArea,
        total: totalResult[0],
        pengendalian,
        details
    };

    // ====================================================
    // L A R V A   M A P  (NO SYNTAX ERROR VERSION)
    // ====================================================
    const [larvaRows] = await db.query(`
        SELECT
            REPLACE(start_geopoint_latitude, ',', '.') AS lat_raw,
            REPLACE(start_geopoint_longitude, ',', '.') AS lng_raw,

            TANGGAL_PEMERIKSAAN,
            TITIK_LOKASI_ANDA,
            RT, RW, NAMA_KK_ATAU_BANGUNAN,

            DRUM_LUAR_RUMAH_BANGUNAN,
            BM_WC_LUAR_RUMAH_BANGUNAN,
            TEMPAYAN_LUAR_RUMAH_BANGUNAN,
            LAIN_LAIN_LUAR_RUMAH_BANGUNAN,
            DRUM_DALAM_RUMAH_BANGUNAN,
            BM_WC_DALAM_RUMAH_BANGUNAN,
            TEMPAYAN_DALAM_RUMAH_BANGUNAN,
            LAIN_LAIN_DALAM_RUMAH_BANGUNAN

        FROM larva
        WHERE 
            STR_TO_DATE(TANGGAL_PEMERIKSAAN, '%Y-%m-%d')
            BETWEEN STR_TO_DATE(CONCAT(?,'-01'), '%Y-%m-%d')
            AND LAST_DAY(STR_TO_DATE(CONCAT(?,'-01'), '%Y-%m-%d'))
        `, [`${tahun}-${bulan}`, `${tahun}-${bulan}`]);

    // Format larva
    data.larva = larvaRows
        .map(r => {
            const lat = parseFloat(r.lat_raw);
            const lng = parseFloat(r.lng_raw);

            const jentikFields = [
                r.DRUM_LUAR_RUMAH_BANGUNAN,
                r.BM_WC_LUAR_RUMAH_BANGUNAN,
                r.TEMPAYAN_LUAR_RUMAH_BANGUNAN,
                r.LAIN_LAIN_LUAR_RUMAH_BANGUNAN,
                r.DRUM_DALAM_RUMAH_BANGUNAN,
                r.BM_WC_DALAM_RUMAH_BANGUNAN,
                r.TEMPAYAN_DALAM_RUMAH_BANGUNAN,
                r.LAIN_LAIN_DALAM_RUMAH_BANGUNAN
            ];

            const normalized = jentikFields.map(v => (v || "").trim().toLowerCase());
            const has_jentik = normalized.includes("ada jentik");

            return {
                lat: isNaN(lat) ? null : lat,
                lng: isNaN(lng) ? null : lng,
                tanggal: r.TANGGAL_PEMERIKSAAN || "-",
                lokasi: r.TITIK_LOKASI_ANDA || "-",
                rt: r.RT || "-",
                rw: r.RW || "-",
                kk: r.NAMA_KK_ATAU_BANGUNAN || "-",
                has_jentik
            };
        })
        .filter(r => r.lat !== null && r.lng !== null);
}
        return res.json(data);
        } catch (err) {
            console.error("ERROR API:", err);
            res.status(500).json({ error: "Server error." });
        }
    });
    // ===========================================
    // ENDPOINT UNTUK DOWNLOAD DATA
    // ===========================================

    // routes/api.js (ENDPOINT DOWNLOAD DATA - KODE FINAL DAN TERPADU)

    router.get('/download/:vektor', async (req, res) => {
        const { vektor } = req.params;
        const { wilker, bulan, tahun } = req.query;

        if (!bulan || !tahun) {
            return res.status(400).send("Parameter bulan dan tahun wajib diisi.");
        }
        
        try {
            const inputVektor = vektor.toLowerCase(); // Variabel yang konsisten
            let tableName = '';
            let whereSql = '';
            let params = [];
            const periode = `${tahun}-${bulan}`;

            // 1. Tentukan Nama Tabel
            if (inputVektor === 'tikus') tableName = 'pengawasan_tikus';
            else if (inputVektor === 'lalat') tableName = 'survey_lalat';
            else if (inputVektor === 'kecoa') tableName = 'survey_kecoa';
            else if (inputVektor === 'dbd' || inputVektor === 'pengamatan_dbd') tableName = 'pengamatan_dbd';
            else if (inputVektor === 'pengendalian_dbd') tableName = 'pengendalian_dbd';
            else if (inputVektor === 'malaria') tableName = 'survey_malaria';
            
            if (!tableName) {
                return res.status(400).send("Vektor tidak valid untuk diunduh.");
            }

            // 2. Tentukan Logika Filter (Override untuk kasus unik)
            
            // --- LOGIKA MALARIA (LINTAS HARI) ---
            if (inputVektor === 'malaria') { // MENGGUNAKAN inputVektor
                let wilkerClause = "";
                if (wilker && wilker !== 'semua') {
                    wilkerClause = "AND UPPER(WILKER) = UPPER(?)"; // WILKER (Huruf Besar)
                    params.push(wilker);
                }
                // Klausa filter Lintas Hari
                whereSql = `DATE_FORMAT(
                    CASE 
                        WHEN JAM_MULAI < '12:00:00' THEN DATE_SUB(TANGGAL, INTERVAL 1 DAY) 
                        ELSE TANGGAL 
                    END, '%Y-%m'
                ) = ? ${wilkerClause}`;
                params.unshift(periode); 

            } 
            
            // --- LOGIKA KECOA (STRING DATE) ---
            else if (inputVektor === 'kecoa') { // MENGGUNAKAN inputVektor
                whereSql = "DATE_FORMAT(STR_TO_DATE(TANGGAL, '%d/%m/%Y'), '%Y-%m') = ?"; // TANGGAL (Huruf Besar)
                params.push(periode);
                
                if (wilker && wilker !== 'semua') {
                    whereSql += " AND UPPER(WILKER) = UPPER(?)"; // WILKER (Huruf Besar)
                    params.push(wilker);
                }
            } 
            
            // --- LOGIKA LALAT & TIKUS & STANDAR ---
            else {
                // Gunakan buildFilter untuk Lalat, Tikus, dan standar lainnya
                const result = buildFilter(vektor, bulan, tahun, wilker);
                whereSql = result.whereSql;
                params = result.params;
            }

            // 3. Ambil Data
            const [dataToDownload] = await db.query(`SELECT * FROM ${tableName} WHERE ${whereSql}`, params);
            
            if (!dataToDownload || dataToDownload.length === 0) {
                return res.status(404).send(`Tidak ada data untuk ${inputVektor} di periode ${tahun}-${bulan}.`);
            }

            // 4. KONVERSI KE EXCEL (.xlsx)
            const ExcelJS = require('exceljs');

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Data');

            // Tambahkan header
            worksheet.columns = Object.keys(dataToDownload[0]).map(key => ({
                header: key,
                key: key,
                width: 20
            }));

            // Tambahkan baris data
            dataToDownload.forEach(row => {
                worksheet.addRow(row);
            });

            const fileName = `laporan_${inputVektor}_${tahun}-${bulan}.xlsx`;

            // Set header agar browser mendownload file .xlsx
            res.setHeader(
                'Content-Type',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            );
            res.setHeader(
                'Content-Disposition',
                `attachment; filename=${fileName}`
            );

            // Kirim file ke client
            await workbook.xlsx.write(res);
            res.end();

        } catch (err) {
            console.error(`Download Error untuk vektor ${vektor}:`, err);
            // Silakan periksa terminal Anda, error ini akan memberi tahu sumber masalah
            res.status(500).send(`Gagal mengunduh data untuk ${vektor}.`);
        }
    });

    module.exports = router;
    // app.js
