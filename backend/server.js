const express = require('express');
const cors = require('cors');
const db = require('./db');
const webpush = require('web-push');

const app = express();

app.use(cors());
app.use(express.json());

// Setup Web Push
const vapidKeys = webpush.generateVAPIDKeys();
webpush.setVapidDetails(
    'mailto:dhiane@example.com',
    vapidKeys.publicKey,
    vapidKeys.privateKey
);

// Route to get VAPID Public Key for the frontend
app.get('/api/vapid-public-key', (req, res) => {
    res.json({
        success: true,
        message: 'VAPID public key retrieved',
        data: vapidKeys.publicKey
    });
});

// Endpoint untuk menyimpan push subscription
app.post('/api/subscribe', async (req, res) => {
    try {
        const subscription = req.body;
        // Hardcode user_id 1 untuk testing
        const userId = 1;
        
        const endpoint = subscription.endpoint;
        const p256dh = subscription.keys.p256dh;
        const auth = subscription.keys.auth;

        const sql = `
            INSERT INTO push_subscriptions (user_id, endpoint, p256dh, auth) 
            VALUES ($1, $2, $3, $4)
        `;
        await db.query(sql, [userId, endpoint, p256dh, auth]);

        res.status(201).json({
            success: true,
            message: 'Subscription saved successfully',
            data: null
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Helper function to send notification to user
async function sendNotificationToUser(userId, payload) {
    try {
        // Save to notifications table
        const insertNotifSql = `INSERT INTO notifications (user_id, judul, pesan) VALUES ($1, $2, $3)`;
        await db.query(insertNotifSql, [userId, payload.title, payload.body]);

        // Send via web-push
        const sql = `SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = $1`;
        const result = await db.query(sql, [userId]);
        
        const subscriptions = result.rows;
        
        for (let sub of subscriptions) {
            const pushSubscription = {
                endpoint: sub.endpoint,
                keys: {
                    p256dh: sub.p256dh,
                    auth: sub.auth
                }
            };
            
            try {
                await webpush.sendNotification(pushSubscription, JSON.stringify(payload));
            } catch (err) {
                console.error('Error sending push notification', err);
            }
        }
    } catch (err) {
        console.error('Error in sendNotificationToUser', err);
    }
}

// GET categories
app.get('/api/categories', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM categories');
        res.json({ success: true, message: 'Categories retrieved', data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// GET mata_kuliah
app.get('/api/mata-kuliah', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM mata_kuliah');
        res.json({ success: true, message: 'Mata kuliah retrieved', data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// GET tasks with search and filter
app.get('/api/tasks', async (req, res) => {
    try {
        const { search, category_id, status } = req.query;
        let sql = `
            SELECT t.*, c.nama_kategori, m.nama AS mata_kuliah_nama 
            FROM tasks t
            LEFT JOIN categories c ON t.category_id = c.id
            LEFT JOIN mata_kuliah m ON t.mata_kuliah_id = m.id
            WHERE 1=1
        `;
        const params = [];
        let paramCount = 1;

        if (search) {
            sql += ` AND t.judul ILIKE $${paramCount}`;
            params.push(`%${search}%`);
            paramCount++;
        }
        if (category_id) {
            sql += ` AND t.category_id = $${paramCount}`;
            params.push(category_id);
            paramCount++;
        }
        if (status) {
            sql += ` AND t.status = $${paramCount}`;
            params.push(status);
            paramCount++;
        }

        sql += ` ORDER BY t.created_at DESC`;

        const result = await db.query(sql, params);
        res.json({ success: true, message: 'Tasks retrieved', data: result.rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Menambahkan tugas baru
app.post('/api/tasks', async (req, res) => {
    try {
        const { judul, deskripsi, deadline, prioritas, category_id, mata_kuliah_id } = req.body;
        const userId = 1; // Hardcode dummy user

        const sql = `
            INSERT INTO tasks (user_id, category_id, mata_kuliah_id, judul, deskripsi, deadline, prioritas)
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id
        `;
        const result = await db.query(sql, [userId, category_id, mata_kuliah_id, judul, deskripsi, deadline, prioritas]);
        const taskId = result.rows[0].id;

        // Add to task_logs
        await db.query(`INSERT INTO task_logs (task_id, aktivitas) VALUES ($1, $2)`, [taskId, 'Task dibuat']);

        // Send Push Notification
        await sendNotificationToUser(userId, { title: 'Tugas Baru', body: `Tugas "${judul}" berhasil ditambahkan.` });

        res.status(201).json({ success: true, message: 'Tugas berhasil ditambahkan', data: { id: taskId } });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Tandai selesai
app.put('/api/tasks/:id/selesai', async (req, res) => {
    try {
        const id = req.params.id;
        const sql = `UPDATE tasks SET status = 'Selesai', updated_at = CURRENT_TIMESTAMP WHERE id = $1`;
        await db.query(sql, [id]);

        await db.query(`INSERT INTO task_logs (task_id, aktivitas) VALUES ($1, $2)`, [id, 'Status diubah menjadi Selesai']);

        res.json({ success: true, message: 'Status berhasil diubah', data: null });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Edit tugas
app.put('/api/tasks/:id', async (req, res) => {
    try {
        const id = req.params.id;
        const { judul, deskripsi, deadline, prioritas, category_id, mata_kuliah_id } = req.body;

        const sql = `
            UPDATE tasks
            SET judul = $1, deskripsi = $2, deadline = $3, prioritas = $4, category_id = $5, mata_kuliah_id = $6, updated_at = CURRENT_TIMESTAMP
            WHERE id = $7
        `;
        await db.query(sql, [judul, deskripsi, deadline, prioritas, category_id, mata_kuliah_id, id]);
        
        await db.query(`INSERT INTO task_logs (task_id, aktivitas) VALUES ($1, $2)`, [id, 'Task diedit']);

        res.json({ success: true, message: 'Tugas berhasil diubah', data: null });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Hapus tugas
app.delete('/api/tasks/:id', async (req, res) => {
    try {
        const id = req.params.id;
        await db.query('DELETE FROM tasks WHERE id = $1', [id]);
        res.json({ success: true, message: 'Tugas berhasil dihapus', data: null });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', data: err.message });
    }
});

// Ekspor untuk Vercel Serverless (biarkan tetap berjalan lokal juga)
if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`Server berjalan di port ${PORT}`);
    });
}

module.exports = app;