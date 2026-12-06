// data.js - menyiapkan data: membaca CSV dan mengambil sampel untuk benchmark.

// Mengubah teks CSV menjadi daftar karyawan.
// Urutan kolom di employee_data.csv: 0 = EmpID, 5 = Title, 6 = Supervisor.
function bacaKaryawan(teksCsv) {
  const baris = teksCsv.split("\n");
  const daftar = [];
  for (let i = 1; i < baris.length; i++) {        // i = 1: lewati baris judul kolom
    const kolom = baris[i].split(",");
    if (kolom.length < 7) continue;              // lewati baris kosong
    daftar.push({
      id: Number(kolom[0]),
      title: kolom[5],
      supervisor: kolom[6],
    });
  }
  return daftar;
}

// Pengacak dengan "seed" tetap, supaya hasil benchmark selalu sama kalau diulang.
function buatPengacak(seed) {
  return function () {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

// Mengambil n karyawan acak dari dataset asli (sampling, tanpa data ganda).
function ambilSampel(data, n, acak) {
  const salinan = data.slice();
  for (let i = 0; i < n; i++) {                   // tukar elemen i dengan elemen acak di sisanya
    const j = i + Math.floor(acak() * (salinan.length - i));
    const sementara = salinan[i];
    salinan[i] = salinan[j];
    salinan[j] = sementara;
  }
  return salinan.slice(0, n);
}