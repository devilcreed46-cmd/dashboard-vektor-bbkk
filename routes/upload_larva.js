const express = require("express");
const router = express.Router();
const multer = require("multer");
const XLSX = require("xlsx");
const db = require("../config/database");

// tempat simpan file sementara
const upload = multer({ dest: "uploads/" });

// halaman upload larva
router.get("/input/larva", (req, res) => {
    res.render("input-larva", { title: "Input Larva" });
});

// proses upload larva
router.post("/input/larva", upload.single("excelFile"), async (req, res) => {
    try {
        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet);

        for (const row of rows) {
            await db.query(
                `INSERT INTO larva SET ?`,
                {
                    start: row["start"] || null,
                    end: row["end"] || null,
                    start_geopoint: row["start-geopoint"] || null,
                    start_geopoint_latitude: row["_start-geopoint_latitude"] || null,
                    start_geopoint_longitude: row["_start-geopoint_longitude"] || null,
                    start_geopoint_altitude: row["_start-geopoint_altitude"] || null,
                    start_geopoint_precision: row["_start-geopoint_precision"] || null,

                    TANGGAL_PEMERIKSAAN: row["TANGGAL PEMERIKSAAN : "] || null,
                    TITIK_LOKASI_ANDA: row["TITIK LOKASI ANDA"] || null,
                    TITIK_LOKASI_ANDA_latitude: row["_TITIK LOKASI ANDA_latitude"] || null,
                    TITIK_LOKASI_ANDA_longitude: row["_TITIK LOKASI ANDA_longitude"] || null,
                    TITIK_LOKASI_ANDA_altitude: row["_TITIK LOKASI ANDA_altitude"] || null,
                    TITIK_LOKASI_ANDA_precision: row["_TITIK LOKASI ANDA_precision"] || null,

                    RT: row["RT :"] || null,
                    RW: row["RW :"] || null,
                    KELURAHAN: row["KELURAHAN :"] || null,
                    KECAMATAN: row["KECAMATAN :"] || null,
                    KABUPATEN_KOTA: row["KABUPATEN/KOTA :"] || null,
                    PEMERIKSA: row["PEMERIKSA :"] || null,

                    NOMOR_RUMAH_BANGUNAN: row["NOMOR RUMAH/BANGUNAN"] || null,
                    NAMA_KK_ATAU_BANGUNAN: row["NAMA KK ATAU BANGUNAN"] || null,

                    DRUM_LUAR_RUMAH_BANGUNAN: row["DRUM (LUAR RUMAH/BANGUNAN)"] || null,
                    BM_WC_LUAR_RUMAH_BANGUNAN: row["BM/WC (LUAR RUMAH/BANGUNAN)"] || null,
                    TEMPAYAN_LUAR_RUMAH_BANGUNAN: row["TEMPAYAN (LUAR RUMAH/BANGUNAN)"] || null,
                    LAIN_LAIN_LUAR_RUMAH_BANGUNAN: row["LAIN-LAIN (LUAR RUMAH/BANGUNAN)"] || null,

                    DRUM_DALAM_RUMAH_BANGUNAN: row["DRUM (DALAM RUMAH/BANGUNAN)"] || null,
                    BM_WC_DALAM_RUMAH_BANGUNAN: row["BM/WC (DALAM RUMAH/BANGUNAN)"] || null,
                    TEMPAYAN_DALAM_RUMAH_BANGUNAN: row["TEMPAYAN (DALAM RUMAH/BANGUNAN)"] || null,
                    LAIN_LAIN_DALAM_RUMAH_BANGUNAN: row["LAIN-LAIN (DALAM RUMAH/BANGUNAN)"] || null,

                    Jumlah_kontainer: row[
                        "Jumlah seluruh kontainer yang diperiksa (di dalam dan di luar rumah/bangunan)"
                    ] || null,

                    id: row["_id"] || null,
                    uuid: row["_uuid"] || null,
                    submission_time: row["_submission_time"] || null,
                    validation_status: row["_validation_status"] || null,
                    notes: row["_notes"] || null,
                    status: row["_status"] || null,
                    submitted_by: row["_submitted_by"] || null,
                    version: row["__version__"] || null,
                    tags: row["_tags"] || null,
                    index: row["_index"] || null
                }
            );
        }

        res.send(`<h2>Upload Larva Berhasil ✔</h2><a href="/input">Kembali</a>`);
    } catch (err) {
        console.error(err);
        res.status(500).send("Gagal mengupload file.");
    }
});

module.exports = router;