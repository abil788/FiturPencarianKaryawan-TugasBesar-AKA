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

// Semua waktu ditampilkan dalam mikrodetik (µs) — 1 ms = 1000 µs
function us(x) { return (x * 1000).toFixed(2); }

$("statusData").textContent = "Dataset: " + semuaData.length + " karyawan dimuat dari employee_data.csv";

/* ================= BAGIAN 1: PENCARIAN ================= */

// Pindah tab
document.querySelectorAll(".tab-btn").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((t) => t.classList.remove("aktif"));
    tombol.classList.add("aktif");
    const cari = tombol.dataset.tab === "panelCari";
    $("panelCari").hidden = !cari;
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
    catatan.textContent = "Binary Search butuh data terurut, jadi data diurutkan dulu dengan merge sort " +
      "(" + us(pencari.waktuSortMs) + " \u00B5s).";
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
  $("statWaktu").textContent = us(h.waktuMs) + " \u00B5s";
  $("statData").textContent = h.jumlahData;
  $("kotakHasil").className = "hasil " + (h.karyawan ? "ada" : "tidak");
  $("detailHasil").innerHTML = "";

  if (!h.karyawan) {
    $("judulHasil").textContent = "Employee ID " + teks + " tidak ditemukan";
    return;
  }
  $("judulHasil").textContent = "Karyawan ditemukan";
  const k = h.karyawan;
  const isi = [["Employee ID", k.id], ["Title", k.title], ["Supervisor", k.supervisor]];
  for (const [judul, nilai] of isi) {
    const baris = document.createElement("div");
    const label = document.createElement("small");
    label.textContent = judul;
    baris.append(label, nilai);            // append = teks biasa (aman dari HTML)
    $("detailHasil").appendChild(baris);
  }
}

/* ================= BAGIAN 2: BENCHMARK ================= */

const UKURAN = [100, 200, 400, 600, 800, 1000];   // 6 ukuran data
const SKENARIO = ["best", "average", "worst"];
let hasil = [];        // { n, algo, skenario, waktuMs, langkah }
let biayaSort = [];    // { n, sortMs, linearMs, binaryMs, impas }
let skenarioTampil = "average";

// Cari satu hasil dari daftar hasil
function ambil(n, algo, skenario) {
  for (const h of hasil) {
    if (h.n === n && h.algo === algo && h.skenario === skenario) return h;
  }
}

// Menentukan ID yang dicari pada tiap skenario
function pilihTarget(skenario, algo, sampel, terurut) {
  if (skenario === "best") {          // langsung ketemu pada langkah pertama
    return algo === "linear" ? [sampel[0].id] : [terurut[Math.floor((terurut.length - 1) / 2)].id];
  }
  if (skenario === "average") {       // semua ID di sampel dicari satu per satu
    return sampel.map((k) => k.id);
  }
  // worst: ID lebih besar dari semua data (pasti tidak ada, dan Binary selalu ke sisi kanan yang terpanjang)
  return [terurut[terurut.length - 1].id + 1];
}

// Jumlah langkah menurut teori (pembanding hasil percobaan)
function teori(skenario, algo, n) {
  if (skenario === "best") return 1;
  if (algo === "linear") return skenario === "worst" ? n : (n + 1) / 2;
  return skenario === "worst" ? Math.floor(Math.log2(n)) + 1 : Math.log2(n) - 1;
}

$("btnBenchmark").addEventListener("click", async () => {
  $("btnBenchmark").disabled = true;
  hasil = []; biayaSort = [];
  const acak = buatPengacak(42);

  for (const n of UKURAN) {
    $("statusBench").textContent = "Menguji n = " + n + " ...";
    await new Promise((r) => setTimeout(r, 0));          // beri jeda agar halaman tidak macet

    const sampel = ambilSampel(semuaData, n, acak);      // data uji diambil dari dataset asli
    const terurut = mergeSort(sampel);
    const sortMs = ukurWaktu(() => mergeSort(sampel), 50);

    for (const algo of ["linear", "binary"]) {
      const strategi = DAFTAR_ALGORITMA[algo];
      const data = strategi.butuhTerurut ? terurut : sampel;
      for (const skenario of SKENARIO) {
        const targets = pilihTarget(skenario, algo, sampel, terurut);
        let totalLangkah = 0;
        for (const t of targets) totalLangkah += strategi.cari(data, t).langkah;
        // total sekitar 20000 pencarian per pengukuran, lalu dibagi jumlah target
        const ulang = Math.ceil(20000 / targets.length);
        const waktuMs = ukurWaktu(() => { for (const t of targets) strategi.cari(data, t); }, ulang) / targets.length;
        hasil.push({ n, algo, skenario, waktuMs, langkah: totalLangkah / targets.length });
      }
    }

    // Biaya sorting: setelah berapa kali cari, Binary (+ sorting) mulai lebih murah dari Linear?
    const linearMs = ambil(n, "linear", "average").waktuMs;
    const binaryMs = ambil(n, "binary", "average").waktuMs;
    const impas = linearMs > binaryMs ? Math.ceil(sortMs / (linearMs - binaryMs)) : "tidak pernah";
    biayaSort.push({ n, sortMs, linearMs, binaryMs, impas });
  }

  $("statusBench").textContent = "Selesai.";
  $("btnBenchmark").disabled = false;
  $("areaBench").hidden = false;
  isiTabelSort();
  gambarGrafik();
});

// Pilih skenario yang ditampilkan
document.querySelectorAll(".skenario").forEach((tombol) => {
  tombol.addEventListener("click", () => {
    document.querySelectorAll(".skenario").forEach((t) => t.classList.remove("aktif"));
    tombol.classList.add("aktif");
    skenarioTampil = tombol.dataset.skenario;
    if (hasil.length > 0) gambarGrafik();
  });
});

/* ---------- Grafik (digambar sendiri dengan <canvas>, tanpa library) ----------
   Caranya: ubah nilai data menjadi posisi piksel (x, y), lalu hubungkan titik-titiknya dengan garis.
   x = posisi n pada sumbu mendatar, y = nilai pada sumbu tegak (nilai 0 ada di bawah). */
function gambarGaris(kanvas, judul, sumbuY, garis, formatTick) {
  const lebar = kanvas.parentElement.clientWidth || 700;
  const tinggi = 300;
  kanvas.width = lebar;
  kanvas.height = tinggi;
  const g = kanvas.getContext("2d");

  // Area gambar (sisakan ruang untuk angka sumbu, judul, dan legenda)
  const kiri = 96, kanan = 24, atas = 56, bawah = 44;
  const lebarArea = lebar - kiri - kanan;
  const tinggiArea = tinggi - atas - bawah;

  // Nilai terbesar menentukan skala sumbu tegak
  let maks = 0;
  for (const gr of garis) for (const v of gr.data) if (v > maks) maks = v;
  if (maks === 0) maks = 1;

  const nMin = UKURAN[0], nMaks = UKURAN[UKURAN.length - 1];
  const posX = (n) => kiri + ((n - nMin) / (nMaks - nMin)) * lebarArea;
  const posY = (v) => atas + tinggiArea - (v / maks) * tinggiArea;

  g.font = "12px system-ui, Arial, sans-serif";
  g.lineWidth = 1;

  // Garis bantu mendatar + angka sumbu tegak (5 bagian)
  g.strokeStyle = "#d8dee4"; g.fillStyle = "#656d76"; g.textAlign = "right";
  for (let i = 0; i <= 5; i++) {
    const v = (maks * i) / 5;
    g.beginPath(); g.moveTo(kiri, posY(v)); g.lineTo(kiri + lebarArea, posY(v)); g.stroke();
    g.fillText(formatTick(v), kiri - 8, posY(v) + 4);
  }

  // Angka sumbu mendatar (ukuran data n)
  g.textAlign = "center";
  for (const n of UKURAN) g.fillText(n, posX(n), atas + tinggiArea + 18);
  g.fillText("Ukuran data (n)", kiri + lebarArea / 2, tinggi - 6);

  // Judul sumbu tegak (diputar 90 derajat)
  g.save();
  g.translate(12, atas + tinggiArea / 2); g.rotate(-Math.PI / 2);
  g.fillText(sumbuY, 0, 0);
  g.restore();

  // Judul grafik
  g.fillStyle = "#1f2328"; g.font = "bold 13px system-ui, Arial, sans-serif";
  g.fillText(judul, lebar / 2, 18);
  g.font = "12px system-ui, Arial, sans-serif";

  // Garis data + titik, lalu legenda
  let xLegenda = kiri;
  for (const gr of garis) {
    g.strokeStyle = gr.warna; g.fillStyle = gr.warna; g.lineWidth = 2;
    g.setLineDash(gr.putus ? [6, 4] : []);
    g.beginPath();
    UKURAN.forEach((n, i) => {
      if (i === 0) g.moveTo(posX(n), posY(gr.data[i])); else g.lineTo(posX(n), posY(gr.data[i]));
    });
    g.stroke();
    g.setLineDash([]);
    if (!gr.putus) {
      UKURAN.forEach((n, i) => { g.beginPath(); g.arc(posX(n), posY(gr.data[i]), 3.5, 0, Math.PI * 2); g.fill(); });
    }
    // legenda
    g.setLineDash(gr.putus ? [4, 3] : []);
    g.beginPath(); g.moveTo(xLegenda, 36); g.lineTo(xLegenda + 22, 36); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#1f2328"; g.textAlign = "left";
    g.fillText(gr.label, xLegenda + 28, 40);
    xLegenda += 28 + g.measureText(gr.label).width + 16;
  }
}

function gambarGrafik() {
  const nilai = (algo, field) => UKURAN.map((n) => ambil(n, algo, skenarioTampil)[field]);
  const teoriData = (algo) => UKURAN.map((n) => teori(skenarioTampil, algo, n));
  const biru = "#1f4e9c", oranye = "#c2410c";

  gambarGaris($("grafikWaktu"), "Waktu eksekusi per pencarian (" + skenarioTampil + " case)", "Waktu per pencarian (\u00B5s)", [
    { label: "Linear Search", data: nilai("linear", "waktuMs").map((v) => v * 1000), warna: biru },
    { label: "Binary Search", data: nilai("binary", "waktuMs").map((v) => v * 1000), warna: oranye },
  ], (v) => (v === 0 ? "0" : v.toFixed(2)));

  gambarGaris($("grafikLangkah"), "Jumlah langkah: percobaan vs teori (" + skenarioTampil + " case)", "Jumlah perbandingan", [
    { label: "Linear (percobaan)", data: nilai("linear", "langkah"), warna: biru },
    { label: "Binary (percobaan)", data: nilai("binary", "langkah"), warna: oranye },
    { label: "Linear (teori)", data: teoriData("linear"), warna: biru, putus: true },
    { label: "Binary (teori)", data: teoriData("binary"), warna: oranye, putus: true },
  ], (v) => v.toFixed(1));

  isiTabelHasil();
}

// Gambar ulang kalau ukuran jendela berubah
window.addEventListener("resize", () => { if (hasil.length > 0) gambarGrafik(); });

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

// Percobaan vs teori untuk skenario yang sedang dipilih
function isiTabelHasil() {
  const t = $("tabelHasil");
  t.innerHTML = "";
  isiBaris(t, ["n", "Linear: langkah", "Linear: teori", "Binary: langkah", "Binary: teori",
    "Linear: waktu (\u00B5s)", "Binary: waktu (\u00B5s)"], "th");
  for (const n of UKURAN) {
    const l = ambil(n, "linear", skenarioTampil), b = ambil(n, "binary", skenarioTampil);
    isiBaris(t, [n, l.langkah.toFixed(1), teori(skenarioTampil, "linear", n).toFixed(1),
      b.langkah.toFixed(2), teori(skenarioTampil, "binary", n).toFixed(2),
      us(l.waktuMs), us(b.waktuMs)], "td");
  }
}

function isiTabelSort() {
  const t = $("tabelSort");
  t.innerHTML = "";
  isiBaris(t, ["n", "Waktu sort (\u00B5s)", "Linear avg (\u00B5s)", "Binary avg (\u00B5s)", "Impas (x pencarian)"], "th");
  for (const b of biayaSort) {
    isiBaris(t, [b.n, us(b.sortMs), us(b.linearMs), us(b.binaryMs), b.impas], "td");
  }
}

// Tanda bahwa seluruh app.js berhasil dijalankan sampai akhir (dicek di index.html)
window.APP_SIAP = true;