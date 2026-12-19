function linearSearch(data, target) {
  let langkah = 0;
  for (let i = 0; i < data.length; i++) {
    langkah++;
    if (data[i].id === target) {
      return { index: i, langkah };
    }
  }
  return { index: -1, langkah };
}

function binarySearch(data, target, kiri = 0, kanan = data.length - 1, langkah = 0) {
  if (kiri > kanan) {
    return { index: -1, langkah };
  }
  const tengah = Math.floor((kiri + kanan) / 2);
  if (data[tengah].id === target) {
    return { index: tengah, langkah: langkah + 1 };
  } else if (data[tengah].id < target) {
    return binarySearch(data, target, tengah + 1, kanan, langkah + 1);
  } else {
    return binarySearch(data, target, kiri, tengah - 1, langkah + 1);
  }
}

const DAFTAR_ALGORITMA = {
  linear: { nama: "Linear Search", butuhTerurut: false, cari: linearSearch },
  binary: { nama: "Binary Search", butuhTerurut: true, cari: binarySearch },
};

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

function ukurWaktu(fungsi, ulang) {
  for (let i = 0; i < ulang; i++) fungsi();
  const mulai = performance.now();
  for (let i = 0; i < ulang; i++) fungsi();
  const selesai = performance.now();
  return (selesai - mulai) / ulang;
}

class Pencari {
  constructor(dataAsli) {
    this.dataAsli = dataAsli;
    this.dataTerurut = null;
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
    const waktuMs = ukurWaktu(() => this.strategi.cari(data, id), 10000);
    return {
      karyawan: hasil.index >= 0 ? data[hasil.index] : null,
      langkah: hasil.langkah,
      waktuMs: waktuMs,
      jumlahData: data.length,
      namaAlgoritma: this.strategi.nama,
    };
  }
}