require("dotenv").config();
const express = require("express");
const pool = require("./db");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware pencatat aktivitas request
app.use(function (req, res, next) {
  console.log(`[LOG] ${req.method} ${req.url}`);
  next();
});

app.use(express.json());
app.use(express.static("public"));

// Fungsi pembantu validasi input mahasiswa
function validasi(body, cekNim) {
  const galat = {};
  if (cekNim && (!body.nim || String(body.nim).trim() === "")) {
    galat.nim = "NIM wajib diisi";
  }
  if (!body.nama || String(body.nama).trim() === "") {
    galat.nama = "Nama wajib diisi";
  }
  return galat;
}

function adaGalat(galat) {
  return Object.keys(galat).length > 0;
}

// --- ENDPOINT CATATAN ---

// GET /api/catatan -> mengambil semua catatan
app.get("/api/catatan", async function (req, res) {
  const [rows] = await pool.query(
    "SELECT id, judul, dibuat FROM catatan ORDER BY id"
  );
  res.json(rows);
});

// GET /api/catatan/:id -> mengambil satu catatan berdasarkan ID
app.get("/api/catatan/:id", async function (req, res) {
  const [rows] = await pool.query(
    "SELECT id, judul, dibuat FROM catatan WHERE id = ?",
    [req.params.id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: "Catatan tidak ditemukan" });
  }
  res.json(rows[0]);
});

// POST /api/catatan -> menambah catatan baru
app.post("/api/catatan", async function (req, res) {
  const judul = req.body && req.body.judul;
  if (!judul) {
    return res.status(400).json({ error: "Field 'judul' catatan harus diisi" });
  }

  const [hasil] = await pool.query(
    "INSERT INTO catatan (judul) VALUES (?)",
    [judul]
  );
  res.status(201).json({ id: hasil.insertId, judul });
});

// --- ENDPOINT MAHASISWA ---

// GET /api/mahasiswa
app.get("/api/mahasiswa", async function (req, res) {
  const [rows] = await pool.query(
    "SELECT id, nim, nama, prodi FROM mahasiswa ORDER BY nim"
  );
  res.json(rows);
});

// POST /api/mahasiswa
app.post("/api/mahasiswa", async function (req, res) {
  const body = req.body || {};
  const galat = validasi(body, true);
  if (adaGalat(galat)) {
    return res.status(400).json({ error: "Validasi gagal", galat });
  }

  const prodi = body.prodi || "Sains Data";
  try {
    const [hasil] = await pool.query(
      "INSERT INTO mahasiswa (nim, nama, prodi) VALUES (?, ?, ?)",
      [String(body.nim), body.nama, prodi]
    );
    res.status(201).json({
      id: hasil.insertId,
      nim: String(body.nim),
      nama: body.nama,
      prodi: prodi,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "NIM sudah terdaftar" });
    }
    throw err;
  }
});

// PUT /api/mahasiswa/:nim
app.put("/api/mahasiswa/:nim", async function (req, res) {
  const body = req.body || {};
  const galat = validasi(body, false);
  if (adaGalat(galat)) {
    return res.status(400).json({ error: "Validasi gagal", galat });
  }

  const prodi = body.prodi || "Sains Data";
  const [hasil] = await pool.query(
    "UPDATE mahasiswa SET nama = ?, prodi = ? WHERE nim = ?",
    [body.nama, prodi, req.params.nim]
  );

  if (hasil.affectedRows === 0) {
    return res
      .status(404)
      .json({ error: "Mahasiswa dengan NIM tersebut tidak ditemukan" });
  }
  res.json({ nim: req.params.nim, nama: body.nama, prodi: prodi });
});

// DELETE /api/mahasiswa/:nim
app.delete("/api/mahasiswa/:nim", async function (req, res) {
  const [hasil] = await pool.query(
    "DELETE FROM mahasiswa WHERE nim = ?",
    [req.params.nim]
  );
  if (hasil.affectedRows === 0) {
    return res
      .status(404)
      .json({ error: "Mahasiswa dengan NIM tersebut tidak ditemukan" });
  }
  res.status(204).end();
});

// Penangkap rute tidak ditemukan (404)
app.use(function (req, res) {
  res.status(404).json({
    error: "Rute tidak ditemukan: " + req.method + " " + req.url,
  });
});

// Middleware penangkap galat server (500)
app.use(function (err, req, res, next) {
  console.error(err);
  const status = err.status || 500;
  const pesan =
    status === 500 ? "Terjadi kesalahan pada server" : "Request tidak valid";
  res.status(status).json({ error: pesan });
});

app.listen(PORT, function () {
  console.log("Server utama aktif di http://localhost:" + PORT);
});