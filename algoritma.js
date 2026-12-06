/* ---------- 1. STRATEGY PATTERN ----------
   Semua algoritma punya "bentuk" yang sama: method cari(data, target)
   yang mengembalikan { index, langkah }.  index = -1 berarti tidak ketemu.
   Karena bentuknya sama, algoritma bisa ditukar tanpa mengubah kode pemanggil. */

// --- Algoritma 1: Linear Search (ITERATIF = pakai perulangan for) ---
class LinearSearch {
  constructor() {
    this.nama = "Linear Search";
    this.butuhTerurut = false;
  }
  cari(data, target) {
    let langkah = 0;
    for (let i = 0; i < data.length; i++) {
      langkah++;                         // periksa 1 elemen
      if (data[i].id === target) {
        return { index: i, langkah: langkah };
      }
    }
    return { index: -1, langkah: langkah };
  }
}

// --- Algoritma 2: Binary Search (REKURSIF = fungsi memanggil dirinya sendiri) ---
// Data HARUS sudah terurut berdasarkan id.
// Memakai batas kiri/kanan (bukan memotong array) supaya tetap cepat.
class BinarySearch {
  constructor() {
    this.nama = "Binary Search";
    this.butuhTerurut = true;
  }
  cari(data, target) {
    return this.cariRekursif(data, target, 0, data.length - 1, 0);
  }
  cariRekursif(data, target, kiri, kanan, langkah) {
    if (kiri > kanan) {                  // wilayah kosong -> tidak ketemu
      return { index: -1, langkah: langkah };
    }
    const tengah = Math.floor((kiri + kanan) / 2);
    langkah++;                           // periksa elemen tengah
    const idTengah = data[tengah].id;
    if (idTengah === target) {
      return { index: tengah, langkah: langkah };
    }
    if (idTengah < target) {             // target ada di sisi kanan
      return this.cariRekursif(data, target, tengah + 1, kanan, langkah);
    }
    return this.cariRekursif(data, target, kiri, tengah - 1, langkah);  // sisi kiri
  }
}

const DAFTAR_ALGORITMA = {
  linear: new LinearSearch(),
  binary: new BinarySearch(),
};

/* ---------- 2. MERGE SORT buatan sendiri ----------
   Dipakai untuk mengurutkan data berdasarkan id SEBELUM Binary Search. */
function mergeSort(daftar) {
  if (daftar.length <= 1) return daftar;
  const tengah = Math.floor(daftar.length / 2);
  const kiri = mergeSort(daftar.slice(0, tengah));
  const kanan = mergeSort(daftar.slice(tengah));
  return gabung(kiri, kanan);
}

function gabung(kiri, kanan) {
  const hasil = [];
  let i = 0, j = 0;
  while (i < kiri.length && j < kanan.length) {
    if (kiri[i].id <= kanan[j].id) { hasil.push(kiri[i]); i++; }
    else { hasil.push(kanan[j]); j++; }
  }
  while (i < kiri.length) { hasil.push(kiri[i]); i++; }
  while (j < kanan.length) { hasil.push(kanan[j]); j++; }
  return hasil;
}

/* ---------- 3. PENGUKUR WAKTU ----------
   Satu pencarian cuma beberapa mikrodetik, terlalu cepat untuk timer browser.
   Jadi fungsinya dijalankan berulang kali, lalu total waktunya dibagi jumlah ulangan.
   Hasil = mikrodetik (µs) per satu panggilan.
   Ada satu putaran pemanasan dulu supaya hasil tidak ikut menghitung waktu "pemanasan" browser. */
function ukurWaktu(fungsi, ulang) {
  for (let i = 0; i < ulang; i++) fungsi();      // pemanasan: browser mengoptimalkan kode dulu (tidak diukur)
  const mulai = performance.now();
  for (let i = 0; i < ulang; i++) fungsi();
  const selesai = performance.now();
  return ((selesai - mulai) * 1000) / ulang;     // ms -> µs, lalu dibagi ulang
}

/* ---------- 4. PENCARI (konteks Strategy) ----------
   Kode UI cukup memanggil pencari.cari(id) tanpa peduli algoritma apa yang dipakai. */
class Pencari {
  constructor(dataAsli) {
    this.dataAsli = dataAsli;            // urutan asli dari file
    this.dataTerurut = null;             // dibuat saat Binary Search dipakai
    this.waktuSortMs = 0;
    this.strategi = DAFTAR_ALGORITMA.linear;
  }
  pakaiAlgoritma(kunci) {
    this.strategi = DAFTAR_ALGORITMA[kunci];
    if (this.strategi.butuhTerurut && this.dataTerurut === null) {
      const mulai = performance.now();
      this.dataTerurut = mergeSort(this.dataAsli);
      this.waktuSortMs = performance.now() - mulai;
    }
  }
  cari(id) {
    const data = this.strategi.butuhTerurut ? this.dataTerurut : this.dataAsli;
    const hasil = this.strategi.cari(data, id);
    const waktuUs = ukurWaktu(() => this.strategi.cari(data, id), 10000);
    return {
      karyawan: hasil.index >= 0 ? data[hasil.index] : null,
      langkah: hasil.langkah,
      waktuUs: waktuUs,
      jumlahData: data.length,
      namaAlgoritma: this.strategi.nama,
    };
  }
}