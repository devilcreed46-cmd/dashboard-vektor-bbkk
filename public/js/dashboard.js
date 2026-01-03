
document.addEventListener('DOMContentLoaded', () => {

    // Ambil elemen-elemen penting dari halaman
    const filterWilker = document.getElementById('filter-wilker');
    const filterBulan = document.getElementById('filter-bulan');
    const tabButtons = document.querySelectorAll('.tab-btn');
    const allDataGrids = document.querySelectorAll('.data-grid');
    const downloadBtn = document.getElementById('download-data');
    

    let currentVektor = 'tikus';
    let charts = {};


    // =================================================================================
    // FUNGSI UTAMA & HELPERS
    // =================================================================================

    async function updateDashboard() {
        const wilker = filterWilker.value;
        const [tahun, bulan] = filterBulan.value.split('-');
        if (!tahun || !bulan) {
            console.error("Filter bulan tidak valid.");
            return;
        }

        try {
            const response = await fetch(`/api/data/${currentVektor}?wilker=${wilker}&bulan=${bulan}&tahun=${tahun}`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();

            // Panggil fungsi yang sesuai untuk memperbarui UI berdasarkan vektor aktif
            if (currentVektor === 'tikus') updateTikusUI(data);
            else if (currentVektor === 'lalat') updateLalatUI(data);
            else if (currentVektor === 'kecoa') updateKecoaUI(data);
            else if (currentVektor === 'malaria') updateMalariaUI(data);
            else if (currentVektor === 'dbd') updateDbdUI(data);

        } catch (error) {
            console.error('Gagal mengambil data dashboard:', error);
            // Di sini Anda bisa menambahkan UI feedback, misalnya alert
        }
    }

    // Helper setText — versi final (0 tetap ditampilkan)
    const setText = (id, value, defaultValue = 'N/A') => {
        const el = document.getElementById(id);
        if (!el) return;

        if (value === null || value === undefined || value === '') {
            el.innerText = defaultValue;
        } else {
            el.innerText = value; // 0 akan tampil, bukan N/A
        }
    };

    
    const formatDecimal = (value, precision = 2) => {
        const num = parseFloat(value);
        return isNaN(num) ? (0).toFixed(precision) : num.toFixed(precision);
    };

    function destroyChart(chartId) {
        if (charts[chartId]) charts[chartId].destroy();
    }

    // =================================================================================
    // FUNGSI-FUNGSI UI PER VEKTOR (VERSI FINAL)
    // =================================================================================
    function updateTikusUI(data) {
        const summary = data.summary || {};
        const details = data.details || [];

        // Ringkasan utama
        setText('tikus-total-trap-dipasang', summary.total_trap_dipasang || 0);
        setText('tikus-total-trap-positif', summary.total_trap_positif || 0);
        setText('tikus-total-tikus', summary.total_tikus_tertangkap || 0);

        // Success Trap
        const trap = summary.total_trap_dipasang || 0;
        const tikus = summary.total_tikus_tertangkap || 0;

        const success = trap > 0 ? ((tikus / trap) * 100).toFixed(1) : "0.0";
        setText("tikus-success-trap", success + "%");

        // ======== Index Pinjal Umum ==========
        const indexUmum = summary.index_pinjal_umum || 0;
        setText("tikus-index-umum", indexUmum.toFixed(2));

        const statusUmum = document.getElementById("tikus-status-umum");
        statusUmum.innerText = indexUmum > 1 ? "TIDAK MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN" : "MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN";
        statusUmum.style.color = indexUmum > 1 ? "red" : "green";

        // ======== Index Pinjal Khusus ==========
        const indexKhusus = summary.index_pinjal_khusus || 0;
        setText("tikus-index-khusus", indexKhusus.toFixed(2));

        const statusKhusus = document.getElementById("tikus-status-khusus");
        statusKhusus.innerText = indexKhusus > 1 ? "TIDAK MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN" : "MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN";
        statusKhusus.style.color = indexKhusus > 1 ? "red" : "green";

        // ======== Spesies Mayoritas ==========
        const speciesCounter = {};
        details.forEach(row => {
            const jenis = (row.jenis_tikus || '').trim();
            const jumlah = Number(row.jumlah_tikus) || 0;
            if (!jenis) return;
            speciesCounter[jenis] = (speciesCounter[jenis] || 0) + jumlah;
        });

        let mayoritas = "-";
        let maxVal = 0;
        Object.entries(speciesCounter).forEach(([jenis, total]) => {
            if (total > maxVal) {
                maxVal = total;
                mayoritas = jenis;
            }
        });

        setText('tikus-spesies-mayoritas', mayoritas);

        // ======== Tabel Detail ==========
        const tbody = document.getElementById('tikus-table-body');
        tbody.innerHTML = details.length > 0
            ? details.map(row => `
                <tr>
                    <td>${new Date(row.tanggal).toLocaleDateString('id-ID')}</td>
                    <td>${row.lokasi_pemasangan_trap}</td>
                    <td>${row.jumlah_pemasangan_trap}</td>
                    <td>${row.jumlah_trap_terdapat_tikus}</td>
                    <td>${row.jenis_tikus}</td>
                    <td>${row.jumlah_tikus}</td>
                </tr>
            `).join('')
            : '<tr><td colspan="6">Tidak ada data</td></tr>';

        // ======== Kondisi Lingkungan ==========
        const env = (data.environment && data.environment.length > 0) ? data.environment[0] : {};
        setText('tikus-kotoran', env.kotoran);
        setText('tikus-bau_air_seni', env.bau_air_seni);
        setText('tikus-bekas_gigitan', env.bekas_gigitan);
        setText('tikus-genangan_air', env.genangan_air);
        setText('tikus-keberadaan_sampah', env.keberadaan_sampah);
        setText('tikus-kondisi_tps', env.kondisi_tps);
        setText('tikus-kondisi_selokan', env.kondisi_selokan);
        setText('tikus-riwayat_banjir', env.riwayat_banjir);
    }
    function updateLalatUI(data) {
        const summary = data.summary || {};
        const details = data.details || [];

        // 1. Update Statistik
        setText('lalat-total-survei', summary.total_survei, '0');
        setText('lalat-avg-kepadatan', formatDecimal(summary.avg_kepadatan, 2));
        setText('lalat-avg-suhu', formatDecimal(summary.avg_suhu, 1));
        setText('lalat-avg-kelembapan', formatDecimal(summary.avg_kelembapan, 1));
        setText('lalat-avg-kecepatan-angin', formatDecimal(summary.avg_kecepatan_angin, 2));

        // 2. Update Lokasi
        setText('lalat-semua-lokasi', summary.semua_lokasi, 'Tidak ada data lokasi');
        // 3. Kriteria Kelulusan (Indeks Kepadatan < 2)
            const avgKepadatan = parseFloat(summary.avg_kepadatan) || 0;
            const saranElement = document.getElementById('lalat-saran');
            
            if (summary.total_survei > 0) {
                let status = '', tindakan = '', warna = '';
                // 🔥 KRITERIA LULUS: Indeks Kepadatan < 2
                const IS_LULUS = avgKepadatan < 2; 

                if (IS_LULUS) {
                    status = 'MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN';
                    tindakan = 'Kepadatan di bawah batas aman (Indeks < 2). Pertahankan Kebersihan.';
                    warna = '#00E396'; // Hijau
                } else {
                    status = 'TIDAK MEMENUHI KRITERIA BAKU MUTU KESEHATAN LINGKUNGAN';
                    tindakan = 'Kepadatan MELEBIHI batas aman (Indeks ≥ 2). Perlu pengendalian dan perbaikan lingkungan segera.';
                    warna = '#FF4560'; // Merah
                }

                saranElement.innerHTML = `
                    <span style="color: ${warna}; font-size: 1.5rem;">${status}</span><br>
                    <span style="font-weight: normal; font-size: 1rem; display: block; margin-top: 5px;">
                        <strong>Rekomendasi:</strong> ${tindakan}
                    </span>
                    <div style="font-size: 0.8rem; color: #666; margin-top: 8px; border-top: 1px solid #eee; padding-top: 5px;">
                        Kriteria Batas Atas: < 2.0 | Indeks Kepadatan: ${formatDecimal(avgKepadatan, 2)}
                    </div>
                `;
            } else {
                saranElement.innerText = 'Data belum tersedia.';
                saranElement.style.color = '#333';
            }

            // 4. Update Tabel Detail (Kode tabel detail tetap sama)
            const tableBody = document.getElementById('lalat-table-body');
            tableBody.innerHTML = details.length > 0 ? details.map(row => `
                <tr>
                    <td>${new Date(row.tanggal).toLocaleDateString('id-ID')}</td>
                    <td>${row.lokasi}</td>
                    <td style="font-weight: bold;">${formatDecimal(row.kepadatan_ekor, 1)}</td>
                    <td>${formatDecimal(row.suhu, 1)}</td>
                    <td>${formatDecimal(row.kelembapan, 1)}</td>
                    <td>${formatDecimal(row.kecepatan_angin, 1)}</td>
                    <td>${row.pencahayaan || '-'}</td>
                    
                    <td>
                        <a href="/input/edit/lalat/${row.id}" class="btn-edit" style="color: var(--primary-color); text-decoration: none; font-weight: 600;">Edit</a>
                    </td>
                </tr>`).join('') : '<tr><td colspan="8" class="text-center">Tidak ada data.</td></tr>';;
        }

function updateKecoaUI(data) {

    const summary = data.summary || {};
    const details = data.details || [];

    // =====================================
    // RINGKASAN BIASA
    // =====================================
    setText('kecoa-trap-dipasang', summary.total_trap_terpasang || 0);
    setText('kecoa-tertangkap', summary.total_tertangkap || 0);
    setText('kecoa-indeks', (summary.density_index || 0).toFixed(2));
    setText('kecoa-lokasi', summary.semua_lokasi || "-");


    // =====================================
    // 🔥 HITUNG TOTAL SPESIES DARI DETAIL
    // =====================================

    let totalAmericana = 0;
    let totalBranca = 0;
    let totalGermanica = 0;
    let totalOrientalis = 0;

    details.forEach(row => {
        totalAmericana += Number(row.P_AMERICANA) || 0;
        totalBranca += Number(row.P_BRANCA || row.P_BRUNEA || 0); 
        totalGermanica += Number(row.B_GERMANICA) || 0;
        totalOrientalis += Number(row.B_ORIENTALIS) || 0;
    });

    // =====================================
    // 🔥 TENTUKAN SPESIES DOMINAN
    // =====================================
    const speciesMap = {
        "P. Americana": totalAmericana,
        "P. Branca": totalBranca,
        "B. Germanica": totalGermanica,
        "B. Orientalis": totalOrientalis
    };

    const dominant = Object.entries(speciesMap)
        .sort((a, b) => b[1] - a[1])[0][0];

    setText("kecoa-dominan", dominant);


    // =====================================
    // 🔥 BAR CHART PROPORSI
    // =====================================
    updateKecoaChart({
        labels: Object.keys(speciesMap),
        values: Object.values(speciesMap)
    });


    // =====================================
    // TABEL DETAIL
    // =====================================
    const tbody = document.getElementById('kecoa-table-body');

    tbody.innerHTML = details.length > 0
        ? details.map(row => `
            <tr>
                <td>${row.TANGGAL}</td>
                <td>${row.LOKASI_PENGAMATAN}</td>
                <td>${row.JUMLAH_PERANGKAP}</td>
                <td>${row.JUMLAH_TERTANGKAP}</td>
                <td>${row.P_AMERICANA}</td>
                <td>${row.B_GERMANICA}</td>
                <td>${row.ANOTHER_SPECIES}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="7">Tidak ada data</td></tr>`;
}
let chartKecoa;

function updateKecoaChart(chartData) {

    const ctx = document.getElementById("chartKecoa");
    if (!ctx) return;

    if (chartKecoa) chartKecoa.destroy();

    chartKecoa = new Chart(ctx.getContext("2d"), {
        type: "bar",
        data: {
            labels: chartData.labels,
            datasets: [{
                label: "Jumlah",
                data: chartData.values,
                backgroundColor: [
                    "#f87171",
                    "#60a5fa",
                    "#fbbf24",
                    "#4ade80"
                ]
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }},
            scales: { y: { beginAtZero: true }}
        }
    });
}

function updateMalariaUI(data) {
    const details = data.details || [];
    const summary = data.summary || {};

    // =============================
    // SUMMARY
    // =============================
    setText("malaria-lokasi", summary.semua_lokasi || "-");
    setText("malaria-total-umpan", summary.total_umpan || 0);
    setText("malaria-total-biting", summary.total_biting || 0);
    setText("malaria-total-resting", summary.total_resting || 0);

    // Mayoritas spesies
    const species = {
        "An. Sundaicus": summary.total_sun || 0,
        "An. Subpictus": summary.total_sub || 0,
        "An. Lainnya": summary.total_oth || 0
    };

    let mayoritas = "-";
    let maxCount = 0;

    Object.entries(species).forEach(([name, val]) => {
        if (val > maxCount) { maxCount = val; mayoritas = name; }
    });

    setText("malaria-mayoritas", mayoritas);

    // Bila tidak ada data, reset
    if (!details.length) {
        destroyChart("malariaCombined");
        destroyChart("malariaEnv");
        document.getElementById("malaria-table-body").innerHTML =
            '<tr><td colspan="8" class="text-center">Tidak ada data</td></tr>';
        return;
    }

    // =============================
    // LABELS HANYA JAM
    // =============================
    const labels = details.map(d =>
        d.JAM_MULAI ? d.JAM_MULAI.substring(0,5) : "-"
    );


    // =============================
    // DATA FOR CHART
    // =============================
    const uod = details.map(d => d.uod || 0);
    const uol = details.map(d => d.uol || 0);
    const dd  = details.map(d => d.dd  || 0);
    const kd  = details.map(d => d.kd  || 0);

    const suhu   = details.map(d => parseFloat(d.temperatur) || 0);
    const lembap = details.map(d => parseFloat(d.kelembapan) || 0);
    const angin  = details.map(d => parseFloat(d.kecepatan_angin) || 0);

    // =============================
    // CHART 1 – UOD/UOL/DD/KD
    // =============================
    destroyChart("malariaCombined");

    const ctx1 = document.getElementById("malaria-chart-combined").getContext("2d");
    charts["malariaCombined"] = new Chart(ctx1, {
        type: "line",
        data: {
            labels,
            datasets: [
                { label: "UOD", data: uod, borderColor: "#36A2EB", fill: false, tension: 0.2 },
                { label: "UOL", data: uol, borderColor: "#FF6384", fill: false, tension: 0.2 },
                { label: "DD",  data: dd,  borderColor: "#00E396", fill: false, tension: 0.2 },
                { label: "KD",  data: kd,  borderColor: "#FF9F40", fill: false, tension: 0.2 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: "index", intersect: false }
        }
    });

    // =============================
    // CHART 2 – Lingkungan
    // =============================
    destroyChart("malariaEnv");

    const ctx2 = document.getElementById("malaria-chart-env").getContext("2d");
    charts["malariaEnv"] = new Chart(ctx2, {
        type: "line",
        data: {
            labels,
            datasets: [
                { label: "Suhu (°C)", data: suhu, borderColor: "#FF4560", tension: 0.3 },
                { label: "Kelembapan (%)", data: lembap, borderColor: "#00E396", tension: 0.3 },
                { label: "Angin (m/s)", data: angin, borderColor: "#775DD0", borderDash: [5,5], tension: 0.3 }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });

    // =============================
    // TABLE
    // =============================
    document.getElementById("malaria-table-body").innerHTML =
        details.map(row => `
        <tr>
            <td>${new Date(row.TANGGAL).toLocaleDateString("id-ID")} <small>${row.JAM_MULAI}</small></td>
            <td>${row.LOKASI}</td>
            <td>${row.TIPE}</td>
            <td>UOD: ${row.uod}<br>UOL: ${row.uol}</td>
            <td>DD: ${row.dd}<br>KD: ${row.kd}</td>
            <td>${row.umpan_orang}</td>
            <td>S: ${row.temperatur}°C<br>L: ${row.kelembapan}%<br>A: ${row.kecepatan_angin}</td>
            <td>
                Sun: ${row.mbr_sun}/${row.mhd_sun}<br>
                Sub: ${row.mbr_sub}/${row.mhd_sub}<br>
                Lain: ${row.mbr_oth}/${row.mhd_oth}
            </td>
        </tr>`).join("");
}

        // =================================================================================
        // DENSITY FIGURE HELPER (DIPERLUKAN OLEH updateDbdUI)
        // =================================================================================

        const calculateDensityFigure = (hi, ci, bi) => {
            // Cek dari DF tertinggi (9) ke terendah (1). DF tertinggi yang terpenuhi dari salah satu indeks akan menang.
            
            // DF 9: HI > 77 OR CI > 41 OR BI >= 200
            if (hi > 77 || ci > 41 || bi >= 200) return 9; 
            
            // DF 8: HI 60-76 OR CI 32-40 OR BI 100-199
            if ((hi >= 60 && hi <= 76) || (ci >= 32 && ci <= 40) || (bi >= 100 && bi <= 199)) return 8;

            // DF 7: HI 50-59 OR CI 28-31 OR BI 75-99
            if ((hi >= 50 && hi <= 59) || (ci >= 28 && ci <= 31) || (bi >= 75 && bi <= 99)) return 7;

            // DF 6: HI 38-49 OR CI 21-27 OR BI 50-74
            if ((hi >= 38 && hi <= 49) || (ci >= 21 && ci <= 27) || (bi >= 50 && bi <= 74)) return 6;

            // DF 5: HI 29-37 OR CI 15-20 OR BI 35-49
            if ((hi >= 29 && hi <= 37) || (ci >= 15 && ci <= 20) || (bi >= 35 && bi <= 49)) return 5;
            
            // DF 4: HI 18-29 OR CI 10-14 OR BI 20-34
            if ((hi >= 18 && hi <= 29) || (ci >= 10 && ci <= 14) || (bi >= 20 && bi <= 34)) return 4;
            
            // DF 3: HI 8-17 OR CI 6-9 OR BI 10-19
            if ((hi >= 8 && hi <= 17) || (ci >= 6 && ci <= 9) || (bi >= 10 && bi <= 19)) return 3;

            // DF 2: HI 4-7 OR CI 3-5 OR BI 5-9
            if ((hi >= 4 && hi <= 7) || (ci >= 3 && ci <= 5) || (bi >= 5 && bi <= 9)) return 2;

            // DF 1: HI 1-3 OR CI 1-2 OR BI 1-4
            if ((hi >= 1 && hi <= 3) || (ci >= 1 && ci <= 2) || (bi >= 1 && bi <= 4)) return 1;

            return 0;
        };

function updateDbdUI(data) {
    const summaryByArea = data.summaryByArea || [];
    const total = data.total || {};
    const details = data.details || [];
    const pengendalian = data.pengendalian || [];
    const larvaData = data.larva || [];

    const perimeterData = summaryByArea.find(d => (d.area || '').toUpperCase() === 'PERIMETER') || {};
    const bufferData    = summaryByArea.find(d => (d.area || '').toUpperCase() === 'BUFFER') || {};

    const calculateAndUpdateRisk = (prefix, areaData) => {
        const rumahDiperiksa     = parseInt(areaData.total_rumah_diperiksa)     || 0;
        const rumahPositif       = parseInt(areaData.total_rumah_positif)       || 0;
        const kontainerDiperiksa = parseInt(areaData.total_kontainer_diperiksa) || 0;
        const kontainerPositif   = parseInt(areaData.total_kontainer_positif)   || 0;

        const hi  = rumahDiperiksa > 0 ? (rumahPositif / rumahDiperiksa) * 100 : 0;
        const ci  = kontainerDiperiksa > 0 ? (kontainerPositif / kontainerDiperiksa) * 100 : 0;
        const bi  = rumahDiperiksa > 0 ? (kontainerPositif / rumahDiperiksa) * 100 : 0;
        const abj = 100 - hi;

        const df = calculateDensityFigure(hi, ci, bi);

        setText(`dbd-${prefix}-rumah-diperiksa`, rumahDiperiksa);
        setText(`dbd-${prefix}-rumah-positif`, rumahPositif);
        setText(`dbd-${prefix}-kontainer-diperiksa`, kontainerDiperiksa);
        setText(`dbd-${prefix}-kontainer-positif`, kontainerPositif);

        setText(`dbd-${prefix}-hi`, hi.toFixed(2));
        setText(`dbd-${prefix}-ci`, ci.toFixed(2));
        setText(`dbd-${prefix}-bi`, bi.toFixed(0));
        setText(`dbd-${prefix}-abj`, abj.toFixed(2) + '%');

        const categoryCard = document.getElementById(`dbd-${prefix}-status-category`);
        const categoryText = document.getElementById(`dbd-${prefix}-category-text`);
        const dfValue      = document.getElementById(`dbd-${prefix}-df-value`);

        if (dfValue) dfValue.innerText = df;

        let category = 'AMAN';
        let color = '#36A2EB';

        if (df >= 6) { category = 'TINGGI'; color = '#FF4560'; }
        else if (df >= 2) { category = 'SEDANG'; color = '#FEB019'; }
        else { category = 'RENDAH'; color = '#00E396'; }

        if (categoryText) categoryText.innerText = category;
        if (categoryCard) categoryCard.style.backgroundColor = color;
    };

    calculateAndUpdateRisk('perimeter', perimeterData);
    calculateAndUpdateRisk('buffer', bufferData);

    const totalRumahDiperiksa =
        parseInt(total.total_keseluruhan_diperiksa ?? total.TOTAL_KESELURUHAN_DIPERIKSA) || 0;

    const totalRumahPositif =
        parseInt(total.total_keseluruhan_positif ?? total.TOTAL_KESELURUHAN_POSITIF) || 0;

    const totalHi = totalRumahDiperiksa > 0 ? (totalRumahPositif / totalRumahDiperiksa) * 100 : 0;

    setText('dbd-abj-total', (100 - totalHi).toFixed(2) + '%');
    setText('dbd-semua-lokasi', total.semua_lokasi || '-');

    // PIE CHART
    const chartCanvas = document.getElementById('dbd-chart-rumah');
    if (chartCanvas) {
        destroyChart('dbdRumah');

        const rumahNegatif = totalRumahDiperiksa - totalRumahPositif;

        charts['dbdRumah'] = new Chart(chartCanvas.getContext('2d'), {
            type: 'pie',
            data: {
                labels: ['Rumah Positif (+)', 'Rumah Negatif (-)'],
                datasets: [{
                    data: [totalRumahPositif, rumahNegatif],
                    backgroundColor: ['#FF4560', '#00E396']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }

    // TABEL DETAIL
    document.getElementById('dbd-table-detail').innerHTML = details.map(row => `
        <tr>
            <td><span class="area-tag ${(row.area || '').toLowerCase()}">${row.area}</span></td>
            <td>${row.lokasi}</td>
            <td>${row.rumah_diperiksa}</td>
            <td>${row.rumah_positif}</td>
            <td>${row.kontainer_diperiksa}</td>
            <td>${row.kontainer_positif}</td>
        </tr>
    `).join('');

    // TABEL PENGENDALIAN
    document.getElementById('dbd-table-pengendalian').innerHTML = pengendalian.map(row => `
        <tr>
            <td><span class="area-tag ${(row.AREA || '').toLowerCase()}">${row.AREA}</span></td>
            <td>${new Date(row.TANGGAL).toLocaleDateString('id-ID')}</td>
            <td>${row.LOKASI}</td>
            <td>${row.LUAS_M2}</td>
            <td>${row.MERK_DAGANG}</td>
        </tr>
    `).join('');

    // 🌍 PETA SURVEY LARVA
    updateLarvaMap(larvaData);
}

// ==================================================
// 🌍 FUNGSI PEMETAAN LARVA
// ==================================================
function normalize(val) {
    if (!val) return "none";

    const v = val.toString().trim().toLowerCase();

    if (v.includes("ada") && !v.includes("tidak")) {
        // contoh: "ada", "ada jentik", "ada kontainer"
        return "ada";
    }
    return "none";
}

function rowHasLarva(row) {
    const fields = [
        "DRUM_LUAR_RUMAH_BANGUNAN",
        "BM_WC_LUAR_RUMAH_BANGUNAN",
        "TEMPAYAN_LUAR_RUMAH_BANGUNAN",
        "LAIN_LAIN_LUAR_RUMAH_BANGUNAN",
        "DRUM_DALAM_RUMAH_BANGUNAN",
        "BM_WC_DALAM_RUMAH_BANGUNAN",
        "TEMPAYAN_DALAM_RUMAH_BANGUNAN",
        "LAIN_LAIN_DALAM_RUMAH_BANGUNAN"
    ];

    for (let f of fields) {
        if (normalize(row[f]) === "ada") return true;
    }
    return false;
}

function updateLarvaMap(larvaData) {

    if (!window.larvaMap) {
        window.larvaMap = L.map('map-larva').setView(
            [-7.377482052734045, 112.78792056373524],
            14
        );

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19
        }).addTo(window.larvaMap);
    }
    // Tambahkan LEGEND hanya sekali
if (!window.larvaLegendAdded) {
    const legend = L.control({ position: "bottomright" });

    legend.onAdd = function () {
        const div = L.DomUtil.create("div", "larva-legend");
        div.innerHTML = `
            <style>
                .larva-legend {
                    background: white;
                    padding: 8px 12px;
                    border-radius: 6px;
                    box-shadow: 0 0 6px rgba(0,0,0,0.2);
                    font-size: 13px;
                    line-height: 18px;
                }
                .larva-legend .item {
                    display: flex;
                    align-items: center;
                    margin-bottom: 5px;
                }
                .larva-legend .dot {
                    width: 12px;
                    height: 12px;
                    border-radius: 50%;
                    margin-right: 6px;
                    border: 2px solid #555;
                }
            </style>

            <div class="item">
                <span class="dot" style="background:#ff0000;"></span> Ada Jentik
            </div>
            <div class="item">
                <span class="dot" style="background:#007bff;"></span> Bebas Jentik
            </div>
        `;
        return div;
    };

    legend.addTo(window.larvaMap);
    window.larvaLegendAdded = true;
}

    if (window.larvaMarkers) {
        window.larvaMarkers.forEach(m => window.larvaMap.removeLayer(m));
    }
    window.larvaMarkers = [];

    larvaData.forEach(row => {

        const lat = parseFloat(row.lat);
        const lng = parseFloat(row.lng);

        if (isNaN(lat) || isNaN(lng)) return;

        // Tentukan warna titik
        const color = row.has_jentik ? "#ff0000" : "#007bff"; 
        // merah = ada jentik, biru = tidak ada jentik

        const marker = L.circleMarker([lat, lng], {
            radius: 5,
            color: color,
            fillColor: color,
            fillOpacity: 0.9,
            weight: 2
        })
        .addTo(window.larvaMap)
        .bindPopup(`
            <b>Nama KK:</b> ${row.kk || '-'}<br>
            <b>RT/RW:</b> ${row.rt}/${row.rw}<br>
            <b>Tanggal:</b> ${row.tanggal || '-'}<br>
            <b>Jentik:</b> ${row.has_jentik ? 'Ada Jentik' : 'Tidak Ada'}<br>
        `);

        window.larvaMarkers.push(marker);
    });
}

    // =================================================================================
    // EVENT LISTENERS & INISIALISASI
    // =================================================================================

    function handleTabClick(event) {
        tabButtons.forEach(btn => btn.classList.remove('active'));
        const clickedTab = event.currentTarget;
        clickedTab.classList.add('active');
        currentVektor = clickedTab.dataset.vektor;
        allDataGrids.forEach(grid => grid.style.display = 'none');
        const activeGrid = document.getElementById(`dashboard-grid-${currentVektor}`);
        if (activeGrid) {
            activeGrid.style.display = 'grid';
            updateDashboard();
        } else {
            console.warn(`Grid data untuk vektor '${currentVektor}' tidak ditemukan.`);
        }
    }

    function handleDownload() {
        const wilker = filterWilker.value;
        const [tahun, bulan] = filterBulan.value.split('-');
        if (!tahun || !bulan) return;
        const url = `/api/download/${currentVektor}?wilker=${wilker}&bulan=${bulan}&tahun=${tahun}`;
        window.open(url, '_blank');
    }

    if (downloadBtn) downloadBtn.addEventListener('click', handleDownload);
    if (filterWilker) filterWilker.addEventListener('change', updateDashboard);
    if (filterBulan) filterBulan.addEventListener('change', updateDashboard);
    if (tabButtons.length > 0)
        tabButtons.forEach(btn => btn.addEventListener('click', handleTabClick));

});