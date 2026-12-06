// app.js - menghubungkan tampilan (index.html) dengan algoritma (algoritma.js).

const $ = (id) => document.getElementById(id);

// Penjaga: kalau file pendukung tidak ikut ter-load, tampilkan pesan yang jelas
if (typeof CSV_TEXT === "undefined" || typeof bacaKaryawan === "undefined" || typeof Pencari === "undefined") {
  $("statusData").textContent = "Ada file yang belum ter-load. Pastikan semua file ada dalam satu folder.";
  $("statusData").classList.add("gagal");
  throw new Error("File pendukung (dataset.js / data.js / algoritma.js) tidak ditemukan");
}

const semuaData = bacaKaryawan(CSV_TEXT);   // CSV_TEXT ada di dataset.js
const pencari = new Pencari(semuaData);     // Pencari ada di algoritma.js
let kunciAlgo = "linear";

$("statusData").textContent = semuaData.length + " karyawan dimuat dari employee_data.csv";

/* ================= BAGIAN 1: PENCARIAN ================= */

// Pindah tab
document.querySelectorAll(".tab-btn").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((t) => t.classList.remove("aktif"));
    tombol.classList.add("aktif");
    const cari = tombol.dataset.tab === "panelCari";
    $("panelCari").hidden = !cari;
    $("catatanStrategy").hidden = !cari;
    $("panelBenchmark").hidden = cari;
  });
});

// Pilih algoritma (inilah penukaran strategy)
document.querySelectorAll(".algo").forEach((kartu) => {
  kartu.addEventListener("click", () => {
    document.querySelectorAll(".algo").forEach((k) => k.classList.remove("aktif"));
    kartu.classList.add("aktif");
    kunciAlgo = kartu.dataset.algo;
    pencari.pakaiAlgoritma(kunciAlgo);

    // Binary Search: tampilkan catatan bahwa data diurutkan dulu
    const catatan = $("catatanBinary");
    catatan.hidden = kunciAlgo !== "binary";
    catatan.textContent = "Binary Search butuh data terurut, jadi data diurutkan dulu dengan merge sort. " +
                          "Waktu pengurutan: " + pencari.waktuSortMs.toFixed(2) + " ms.";
  });
});

// Tombol Cari
$("btnCari").addEventListener("click", jalankanPencarian);
$("inputId").addEventListener("keydown", (e) => { if (e.key === "Enter") jalankanPencarian(); });

function jalankanPencarian() {
  const teks = $("inputId").value.trim();
  if (teks === "" || isNaN(Number(teks))) {
    $("pesanError").textContent = "Employee ID harus berupa angka, contoh: 1427.";
    $("pesanError").hidden = false;
    return;
  }
  $("pesanError").hidden = true;

  const h = pencari.cari(Number(teks));    // cukup satu panggilan, apa pun algoritmanya

  $("areaHasil").hidden = false;
  $("statLangkah").textContent = h.langkah;
  $("statWaktu").textContent = h.waktuUs.toFixed(3) + " µs";
  $("statData").textContent = h.jumlahData;
  $("kotakHasil").className = "hasil " + (h.karyawan ? "ada" : "tidak");
  $("detailHasil").innerHTML = "";

  if (!h.karyawan) {
    $("judulHasil").textContent = "Employee ID " + teks + " tidak ditemukan (" + h.langkah + " langkah, " + h.namaAlgoritma + ")";
    return;
  }
  $("judulHasil").textContent = "Karyawan ditemukan dalam " + h.langkah + " langkah (" + h.namaAlgoritma + ")";
  const k = h.karyawan;
  const isi = [["EMPLOYEE ID", k.id], ["TITLE", k.title], ["SUPERVISOR", k.supervisor]];
  for (const [judul, nilai] of isi) {
    const kotak = document.createElement("div");
    kotak.innerHTML = "<small>" + judul + "</small>";
    kotak.append(nilai);                   // append = teks biasa (aman dari HTML)
    $("detailHasil").appendChild(kotak);
  }
}

/* ================= BAGIAN 2: BENCHMARK ================= */

const UKURAN = [100, 200, 400, 600, 800, 1000];   // 6 ukuran data
const SKENARIO = ["best", "average", "worst"];
let hasil = [];        // { n, algo, skenario, waktuUs, langkah }
let biayaSort = [];    // { n, sortUs, linearUs, binaryUs, impas }
let skenarioTampil = "average";
let grafikWaktu = null, grafikLangkah = null;

// Cari satu hasil dari daftar hasil
function ambil(n, algo, skenario) {
  for (const h of hasil) {
    if (h.n === n && h.algo === algo && h.skenario === skenario) return h;
  }
}

// Menentukan ID yang dicari pada tiap skenario
function pilihTarget(skenario, algo, sampel, terurut, acak) {
  if (skenario === "best") {          // langsung ketemu pada langkah pertama
    return algo === "linear" ? [sampel[0].id] : [terurut[Math.floor((terurut.length - 1) / 2)].id];
  }
  if (skenario === "average") {       // 200 ID acak yang ada di data
    const daftar = [];
    for (let i = 0; i < 200; i++) daftar.push(sampel[Math.floor(acak() * sampel.length)].id);
    return daftar;
  }
  return [0];                         // worst: ID 0 pasti tidak ada (ID asli mulai dari 1001)
}

// Jumlah langkah menurut teori (pembanding hasil percobaan)
function teori(skenario, algo, n) {
  if (skenario === "best") return 1;
  if (algo === "linear") return skenario === "worst" ? n : (n + 1) / 2;
  return Math.log2(n) + (skenario === "worst" ? 1 : 0);
}

$("btnBenchmark").addEventListener("click", async () => {
  if (typeof Chart === "undefined") {          // Chart.js dimuat dari internet (CDN)
    $("statusBench").textContent = "Grafik butuh internet (Chart.js dari CDN). Cek koneksi, lalu muat ulang halaman.";
    return;
  }
  $("btnBenchmark").disabled = true;
  hasil = []; biayaSort = [];
  const acak = buatPengacak(42);

  for (const n of UKURAN) {
    $("statusBench").textContent = "Menguji n = " + n + " ...";
    await new Promise((r) => setTimeout(r, 0));          // beri jeda agar halaman tidak macet

    const sampel = ambilSampel(semuaData, n, acak);      // data uji diambil dari dataset asli
    const terurut = mergeSort(sampel);
    const sortUs = ukurWaktu(() => mergeSort(sampel), 50);

    for (const algo of ["linear", "binary"]) {
      const strategi = DAFTAR_ALGORITMA[algo];
      const data = strategi.butuhTerurut ? terurut : sampel;
      for (const skenario of SKENARIO) {
        const targets = pilihTarget(skenario, algo, sampel, terurut, acak);
        let totalLangkah = 0;
        for (const t of targets) totalLangkah += strategi.cari(data, t).langkah;
        // total sekitar 20000 pencarian per pengukuran, lalu dibagi jumlah target
        const ulang = Math.ceil(20000 / targets.length);
        const waktuUs = ukurWaktu(() => { for (const t of targets) strategi.cari(data, t); }, ulang) / targets.length;
        hasil.push({ n, algo, skenario, waktuUs, langkah: totalLangkah / targets.length });
      }
    }

    // Biaya sorting: setelah berapa kali cari, Binary (+ sorting) mulai lebih murah dari Linear?
    const linearUs = ambil(n, "linear", "average").waktuUs;
    const binaryUs = ambil(n, "binary", "average").waktuUs;
    const impas = linearUs > binaryUs ? Math.ceil(sortUs / (linearUs - binaryUs)) : "tidak pernah";
    biayaSort.push({ n, sortUs, linearUs, binaryUs, impas });
  }

  $("statusBench").textContent = "Selesai.";
  $("btnBenchmark").disabled = false;
  $("areaBench").hidden = false;
  isiTabel();
  gambarGrafik();
});

// Pilih skenario yang ditampilkan di grafik
document.querySelectorAll(".skenario").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    document.querySelectorAll(".skenario").forEach((t) => t.classList.remove("aktif"));
    tombol.classList.add("aktif");
    skenarioTampil = tombol.dataset.skenario;
    gambarGrafik();
  });
});

/* ---------- Grafik (library Chart.js) ---------- */
function bikinGrafik(kanvas, judul, sumbuY, garis) {
  return new Chart(kanvas, {
    type: "line",
    data: { labels: UKURAN, datasets: garis },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { title: { display: true, text: judul } },
      scales: { x: { title: { display: true, text: "Ukuran data (n)" } },
                y: { title: { display: true, text: sumbuY }, beginAtZero: true } },
    },
  });
}

function gambarGrafik() {
  if (grafikWaktu) grafikWaktu.destroy();
  if (grafikLangkah) grafikLangkah.destroy();
  const nilai = (algo, field) => UKURAN.map((n) => ambil(n, algo, skenarioTampil)[field]);
  const teoriData = (algo) => UKURAN.map((n) => teori(skenarioTampil, algo, n));
  const biru = "#2563eb", ungu = "#9333ea";

  grafikWaktu = bikinGrafik($("grafikWaktu"), "Waktu eksekusi vs ukuran data (" + skenarioTampil + " case)", "Waktu per pencarian (µs)", [
    { label: "Linear Search", data: nilai("linear", "waktuUs"), borderColor: biru, backgroundColor: biru },
    { label: "Binary Search", data: nilai("binary", "waktuUs"), borderColor: ungu, backgroundColor: ungu },
  ]);
  grafikLangkah = bikinGrafik($("grafikLangkah"), "Jumlah langkah: percobaan vs teori (" + skenarioTampil + " case)", "Jumlah perbandingan", [
    { label: "Linear (percobaan)", data: nilai("linear", "langkah"), borderColor: biru, backgroundColor: biru },
    { label: "Binary (percobaan)", data: nilai("binary", "langkah"), borderColor: ungu, backgroundColor: ungu },
    { label: "Linear (teori)", data: teoriData("linear"), borderColor: biru, borderDash: [6, 4], pointRadius: 0 },
    { label: "Binary (teori)", data: teoriData("binary"), borderColor: ungu, borderDash: [6, 4], pointRadius: 0 },
  ]);
}

/* ---------- Tabel ---------- */
function isiBaris(tabel, kolom, tag) {
  const tr = document.createElement("tr");
  for (const isi of kolom) {
    const sel = document.createElement(tag);
    sel.textContent = isi;
    tr.appendChild(sel);
  }
  tabel.appendChild(tr);
}

function isiTabel() {
  $("tabelSort").innerHTML = "";

  isiBaris($("tabelSort"), ["n", "Waktu sort (µs)", "Linear avg (µs)", "Binary avg (µs)", "Impas setelah (x pencarian)"], "th");
  for (const b of biayaSort) {
    isiBaris($("tabelSort"), [b.n, b.sortUs.toFixed(1), b.linearUs.toFixed(2), b.binaryUs.toFixed(2), b.impas], "td");
  }

}

// Tanda bahwa seluruh app.js berhasil dijalankan sampai akhir (dicek di index.html)
window.APP_SIAP = true;