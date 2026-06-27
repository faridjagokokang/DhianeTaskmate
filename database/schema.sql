-- database/schema.sql

-- Drop existing tables if necessary
DROP TABLE IF EXISTS task_logs CASCADE;
DROP TABLE IF EXISTS notifications CASCADE;
DROP TABLE IF EXISTS push_subscriptions CASCADE;
DROP TABLE IF EXISTS tasks CASCADE;
DROP TABLE IF EXISTS mata_kuliah CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- CREATE TABLES
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    foto_profil TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    nama_kategori VARCHAR(100) NOT NULL,
    warna VARCHAR(20) DEFAULT '#cccccc'
);

CREATE TABLE mata_kuliah (
    id SERIAL PRIMARY KEY,
    nama VARCHAR(255) NOT NULL,
    dosen VARCHAR(255),
    semester INTEGER
);

CREATE TABLE tasks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    mata_kuliah_id INTEGER REFERENCES mata_kuliah(id) ON DELETE SET NULL,
    judul VARCHAR(255) NOT NULL,
    deskripsi TEXT,
    deadline DATE,
    prioritas VARCHAR(50) DEFAULT 'Normal',
    status VARCHAR(50) DEFAULT 'Belum Selesai',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE task_logs (
    id SERIAL PRIMARY KEY,
    task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
    aktivitas TEXT NOT NULL,
    waktu TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    judul VARCHAR(255) NOT NULL,
    pesan TEXT,
    dibaca BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE push_subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- INSERT DUMMY DATA

-- Insert 1 User (Dhiane Isya Naa'imah)
INSERT INTO users (nama, email, password) 
VALUES ('Dhiane Isya Naa''imah', 'dhiane@example.com', 'password123');

-- Insert Categories
INSERT INTO categories (nama_kategori, warna) VALUES 
('Tugas Praktikum', '#e74c3c'),
('Tugas Teori', '#3498db'),
('Proyek Akhir', '#9b59b6'),
('Presentasi', '#f1c40f'),
('Laporan', '#2ecc71');

-- Insert Mata Kuliah
INSERT INTO mata_kuliah (nama, dosen, semester) VALUES 
('Pemrograman Web', 'Budi Santoso, M.Kom', 4),
('Basis Data', 'Siti Aminah, Ph.D', 3),
('Virtual Reality', 'Arif Rahman, M.T', 5),
('Rekayasa Perangkat Lunak', 'Dwi Wati, M.Eng', 4);

-- Insert Tasks
INSERT INTO tasks (user_id, category_id, mata_kuliah_id, judul, deskripsi, deadline, prioritas, status) VALUES 
(1, 3, 1, 'Membuat CRUD PostgreSQL', 'Mengintegrasikan Node.js dengan database PostgreSQL dari Supabase', '2026-07-05', 'Tinggi', 'Belum Selesai'),
(1, 4, 3, 'Presentasi VR', 'Presentasi prototipe aplikasi VR di depan kelas', '2026-07-10', 'Normal', 'Belum Selesai'),
(1, 5, 2, 'Laporan Basis Data', 'Membuat laporan akhir untuk perancangan basis data relasional', '2026-07-02', 'Rendah', 'Selesai'),
(1, 1, 1, 'Implementasi Service Worker', 'Menambahkan fitur offline PWA menggunakan Service Worker', '2026-07-07', 'Normal', 'Belum Selesai'),
(1, 3, 4, 'Deploy ke Vercel', 'Melakukan deployment aplikasi frontend ke hosting Vercel', '2026-07-15', 'Tinggi', 'Belum Selesai');

-- Insert Task Logs
INSERT INTO task_logs (task_id, aktivitas) VALUES 
(1, 'Task dibuat'),
(2, 'Task dibuat'),
(3, 'Task dibuat'),
(3, 'Status diubah menjadi Selesai'),
(4, 'Task dibuat'),
(5, 'Task dibuat');

-- Insert Notifications
INSERT INTO notifications (user_id, judul, pesan) VALUES 
(1, 'Selamat Datang', 'Selamat datang di TaskMate, Dhiane!');
