const form = document.querySelector("#form-mhs");
const tabel = document.querySelector("#isi-tabel");
const elStatus = document.querySelector("#status");

let nimDiedit = null; // null = mode tambah; berisi NIM = mode ubah

// Fungsi helper untuk komunikasi HTTP via Fetch API
async function kirim(url, method, data) {
  const opsi = {
    method: method,
    headers: { "Content-Type": "application/json" },
  };
  if (data) {
    opsi.body = JSON.stringify(data);
  }
  const res = await fetch(url, opsi);
  let isi = {};
  try {
    isi = await res.json();
  } catch (e) {
    isi = {};
  }
  return { ok: res.ok, status: res.status, isi: isi };
}

function tampilStatus(pesan) {
  elStatus.textContent = pesan;
}

function bersihkanGalat() {
  document.querySelectorAll(".galat").forEach(function (el) {
    el.textContent = "";
  });
}

function tampilGalat(galat) {
  if (!galat) return;
  if (galat.nim) document.querySelector("#galat-nim").textContent = galat.nim;
  if (galat.nama) document.querySelector("#galat-nama").textContent = galat.nama;
  if (galat.prodi) document.querySelector("#galat-prodi").textContent = galat.prodi;
}

function buatSel(teks) {
  const td = document.createElement("td");
  td.textContent = teks;
  return td;
}

function buatTombol(teks, aksi) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = teks;
  btn.addEventListener("click", aksi);
  return btn;
}

function buatBaris(m) {
  const tr = document.createElement("tr");
  tr.appendChild(buatSel(m.nim));
  tr.appendChild(buatSel(m.nama));
  tr.appendChild(buatSel(m.prodi));

  const tdAksi = document.createElement("td");
  tdAksi.appendChild(buatTombol("Ubah", function () { mulaiUbah(m); }));
  tdAksi.appendChild(document.createTextNode(" "));
  tdAksi.appendChild(buatTombol("Hapus", function () { hapus(m); }));
  tr.appendChild(tdAksi);

  return tr;
}

// Mengambil dan menampilkan ulang daftar mahasiswa
async function muatDaftar() {
  const hasil = await kirim("/api/mahasiswa", "GET");
  if (!hasil.ok) {
    tampilStatus(hasil.isi.error || "Gagal memuat data");
    return;
  }
  tabel.replaceChildren();
  hasil.isi.forEach(function (m) {
    tabel.appendChild(buatBaris(m));
  });
}

// Menghapus data mahasiswa
async function hapus(m) {
  const hasil = await kirim("/api/mahasiswa/" + m.nim, "DELETE");
  if (!hasil.ok) {
    tampilStatus(hasil.isi.error || "Gagal menghapus data");
    return;
  }
  tampilStatus("Data dihapus");
  muatDaftar();
}

function mulaiUbah(m) {
  bersihkanGalat();
  nimDiedit = m.nim;
  document.querySelector("#nim").value = m.nim;
  document.querySelector("#nim").readOnly = true;
  document.querySelector("#nama").value = m.nama;
  document.querySelector("#prodi").value = m.prodi;
  document.querySelector("#judul-form").textContent = "Ubah Mahasiswa";
  document.querySelector("#btn-simpan").textContent = "Perbarui";
  document.querySelector("#btn-batal").hidden = false;
}

function kembaliModeTambah() {
  nimDiedit = null;
  form.reset();
  document.querySelector("#nim").readOnly = false;
  document.querySelector("#judul-form").textContent = "Tambah Mahasiswa";
  document.querySelector("#btn-simpan").textContent = "Simpan";
  document.querySelector("#btn-batal").hidden = true;
}

form.addEventListener("submit", async function (event) {
  event.preventDefault();
  bersihkanGalat();

  const data = {
    nim: document.querySelector("#nim").value.trim(),
    nama: document.querySelector("#nama").value.trim(),
    prodi: document.querySelector("#prodi").value.trim(),
  };

  let hasil;
  if (nimDiedit === null) {
    hasil = await kirim("/api/mahasiswa", "POST", data);
  } else {
    hasil = await kirim("/api/mahasiswa/" + nimDiedit, "PUT", data);
  }

  if (!hasil.ok) {
    tampilGalat(hasil.isi.galat);
    tampilStatus(hasil.isi.error || "Terjadi kesalahan");
    return;
  }

  tampilStatus(nimDiedit === null ? "Data ditambahkan" : "Data diperbarui");
  kembaliModeTambah();
  muatDaftar();
});

document.querySelector("#btn-batal").addEventListener("click", function () {
  bersihkanGalat();
  kembaliModeTambah();
});

muatDaftar();