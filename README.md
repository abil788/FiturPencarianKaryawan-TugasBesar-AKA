# HR Employee Finder - Tugas Besar AKA, Soal No. 69
Linear Search (iteratif) vs Binary Search (rekursif) berdasarkan Employee ID, dengan Strategy Pattern.
Dataset: Employee/HR Dataset (Kaggle: ravindrasinghrana/employeedataset), file `employee_data.csv`.

## Cara menjalankan
1. Extract zip, lalu buka `index.html` dengan Chrome/Edge (klik dua kali). Tidak perlu install apa pun dan tidak perlu internet.
2. Dataset `employee_data.csv` (Kaggle, 3000 karyawan) sudah tertanam di `dataset.js` dan dimuat otomatis.
3. Pastikan semua file ada dalam satu folder (jangan dibuka dari dalam zip).
4. Tab "Cari Karyawan": pilih algoritma, ketik Employee ID (contoh 1427), klik Cari.
5. Tab "Benchmark": klik "Jalankan benchmark" -> grafik + tabel. Tabel hasil bisa di-screenshot untuk laporan.

## Peta file (urutan menjelaskan ke dosen)
| File | Isi | Dinilai? |
|---|---|---|
| `algoritma.js` | Linear Search, Binary Search, Merge Sort, Strategy Pattern, pengukur waktu | YA, bagian utama |
| `app.js` | Menghubungkan tombol/tampilan ke algoritma, skenario benchmark, grafik | Ya (skenario uji) |
| `data.js` | Baca CSV (split sederhana), sampling data uji (seed tetap) | Pendukung |
| `dataset.js` | Isi `employee_data.csv` yang ditanam agar dimuat otomatis | Pendukung |
| `data/employee_data.csv` | Salinan dataset asli dari Kaggle (arsip) | Pendukung |
| `index.html` | Kerangka halaman | Tidak |
| `style.css` | Warna dan desain | Tidak |
| `chart.umd.js` | Library grafik Chart.js (bukan buatan kita) | Tidak |
| `test.html` | Tes kebenaran algoritma: buka di browser, semua baris harus hijau | Bonus |

## Poin yang harus bisa dijelaskan
1. Linear = perulangan `for` dari awal (iteratif). Binary = fungsi `cariRekursif` memanggil dirinya sendiri
   dengan batas kiri/kanan yang menyempit (rekursif). Tidak memakai slice supaya tidak jadi O(n).
2. "Langkah" = berapa kali satu elemen diperiksa terhadap target.
3. Binary butuh data terurut -> diurutkan dulu pakai `mergeSort` buatan sendiri; waktunya dicatat (untuk ADR).
4. Strategy Pattern: dua class dengan method `cari(data, target)` yang sama; `Pencari.pakaiAlgoritma()`
   menukarnya, UI tidak tahu algoritma apa yang berjalan.
5. Tidak ada `indexOf`, `find`, `includes`, `.sort()` pada algoritma/data karyawan.
6. Skenario: best (Linear = data pertama, Binary = data tengah), average (200 target acak yang ada),
   worst (ID yang tidak ada). Data uji di-sampling dari dataset asli (seed 42), n = 100..1000.
7. Satu pencarian cuma sepersekian mikrodetik, jadi waktu diukur dengan mengulang fungsi sampai >= 15 ms lalu
   dibagi jumlah ulangan, diambil yang tercepat dari 5 kali percobaan. Bukti utama teori O(n) vs O(log n)
   adalah JUMLAH LANGKAH (grafik "percobaan vs teori").
8. Impas (break-even): setelah berapa kali pencarian biaya sorting Binary Search terbayar -> bahan mini ADR.
