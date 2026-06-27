const API_BASE_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3000' : '';

const form = document.getElementById('taskForm');
let categories = [];
let mataKuliah = [];

// Fetch initial data for dropdowns
async function loadInitialData() {
    try {
        const [catRes, mkRes] = await Promise.all([
            fetch(`${API_BASE_URL}/api/categories`),
            fetch(`${API_BASE_URL}/api/mata-kuliah`)
        ]);

        const catData = await catRes.json();
        const mkData = await mkRes.json();

        if (catData.success) categories = catData.data;
        if (mkData.success) mataKuliah = mkData.data;

        populateDropdowns();
        getTasks();
    } catch (err) {
        console.error("Gagal memuat data awal:", err);
    }
}

function populateDropdowns() {
    const categorySelect = document.getElementById('category_id');
    const mkSelect = document.getElementById('mata_kuliah_id');
    const filterCatSelect = document.getElementById('filterCategory');

    categories.forEach(c => {
        categorySelect.innerHTML += `<option value="${c.id}">${c.nama_kategori}</option>`;
        filterCatSelect.innerHTML += `<option value="${c.id}">${c.nama_kategori}</option>`;
    });

    mataKuliah.forEach(m => {
        mkSelect.innerHTML += `<option value="${m.id}">${m.nama}</option>`;
    });
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const task = {
        judul: document.getElementById('judul').value,
        deskripsi: document.getElementById('deskripsi').value,
        category_id: document.getElementById('category_id').value,
        mata_kuliah_id: document.getElementById('mata_kuliah_id').value,
        prioritas: document.getElementById('prioritas').value,
        deadline: document.getElementById('deadline').value
    };

    try {
        await fetch(`${API_BASE_URL}/api/tasks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(task)
        });

        alert('Tugas berhasil ditambahkan');
        form.reset();
        getTasks();
    } catch (err) {
        console.error("Gagal menambahkan tugas:", err);
        alert('Gagal menambahkan tugas');
    }
});

async function getTasks() {
    const search = document.getElementById('searchInput').value;
    const category_id = document.getElementById('filterCategory').value;
    const status = document.getElementById('filterStatus').value;

    const queryParams = new URLSearchParams();
    if (search) queryParams.append('search', search);
    if (category_id) queryParams.append('category_id', category_id);
    if (status) queryParams.append('status', status);

    const taskList = document.getElementById('taskList');
    const loading = document.getElementById('loading');
    const errorMsg = document.getElementById('error');

    loading.style.display = 'block';
    errorMsg.style.display = 'none';
    taskList.innerHTML = '';

    try {
        const response = await fetch(`${API_BASE_URL}/api/tasks?${queryParams.toString()}`);
        const responseData = await response.json();

        loading.style.display = 'none';

        if (!responseData.success) {
            throw new Error(responseData.message);
        }

        const data = responseData.data;

        // Simpan data terbaru ke Local Storage
        localStorage.setItem('cachedTasks', JSON.stringify(data));

        renderTasks(data, taskList);

    } catch (err) {
        console.error("Error getTasks dari server:", err);
        loading.style.display = 'none';
        
        // Coba ambil dari Local Storage jika server gagal (mode Offline)
        const cachedData = localStorage.getItem('cachedTasks');
        if (cachedData) {
            const data = JSON.parse(cachedData);
            errorMsg.innerText = "Mode Offline: Menampilkan data tersimpan terakhir.";
            errorMsg.style.display = 'block';
            errorMsg.style.color = '#e67e22'; // Warna oranye untuk peringatan offline
            renderTasks(data, taskList);
        } else {
            errorMsg.style.display = 'block';
            errorMsg.style.color = 'red';
            errorMsg.innerText = "Gagal memuat tugas dan tidak ada data tersimpan: " + err.message;
        }
    }
}

// Fungsi helper untuk merender (menampilkan) tugas ke HTML
function renderTasks(data, taskList) {
    if (data.length === 0) {
        taskList.innerHTML = '<p style="text-align:center;">Tidak ada tugas yang ditemukan.</p>';
        return;
    }

    taskList.innerHTML = '';
    data.forEach(task => {
        const dateObj = new Date(task.deadline);
        const formattedDate = dateObj.toLocaleDateString('id-ID', { year: 'numeric', month: 'long', day: 'numeric' });
        
        const categoryObj = categories.find(c => c.id === task.category_id);
        const categoryColor = categoryObj ? categoryObj.warna : '#cccccc';

        taskList.innerHTML += `
            <div class="task-card">
                <span class="kategori-badge" style="background-color: ${categoryColor}">
                    ${task.nama_kategori || 'Tanpa Kategori'}
                </span>
                
                <h3>${task.judul}</h3>
                
                ${task.deskripsi ? `<p>${task.deskripsi}</p>` : ''}

                <p>
                    <strong>Mata Kuliah:</strong>
                    ${task.mata_kuliah_nama || '-'}
                </p>

                <p>
                    <strong>Prioritas:</strong>
                    ${task.prioritas || 'Normal'}
                </p>

                <p>
                    <strong>Deadline:</strong>
                    ${formattedDate}
                </p>

                <p>
                <strong>Status:</strong>
                <span class="status ${
                    task.status === 'Selesai'
                    ? 'selesai'
                    : 'belum'
                }">
                ${task.status}
                </span>
                </p>

                ${
                    task.status === 'Belum Selesai'
                    ? `<button class="btn-selesai"
                        onclick="selesaikanTugas(${task.id})">
                        Tandai Selesai
                       </button>`
                    : '<p style="margin-top: 15px; color: #27ae60; font-weight: bold;">✔ Sudah Selesai</p>'
                }

                <button class="btn-hapus"
                    onclick="hapusTugas(${task.id})">
                    🗑️ Hapus
                </button>

            </div>
        `;
    });
}

async function selesaikanTugas(id) {
    try {
        await fetch(`${API_BASE_URL}/api/tasks/${id}/selesai`, { method: 'PUT' });
        alert('Tugas telah diselesaikan');
        getTasks();
    } catch (err) {
        console.error(err);
        alert('Gagal menyelesaikan tugas');
    }
}

async function hapusTugas(id) {
    const konfirmasi = confirm('Yakin ingin menghapus tugas ini?');
    if (!konfirmasi) return;

    try {
        await fetch(`${API_BASE_URL}/api/tasks/${id}`, { method: 'DELETE' });
        alert('Tugas berhasil dihapus');
        getTasks();
    } catch (err) {
        console.error(err);
        alert('Gagal menghapus tugas');
    }
}

// PWA & Push Notifications logic
async function registerServiceWorkerAndPush() {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
        try {
            const register = await navigator.serviceWorker.register('sw.js');
            console.log('Service Worker berhasil didaftarkan', register);

            // Fetch VAPID Public Key
            const vapidRes = await fetch(`${API_BASE_URL}/api/vapid-public-key`);
            const vapidData = await vapidRes.json();
            const publicVapidKey = vapidData.data;

            // Subscribe to push
            const subscription = await register.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(publicVapidKey)
            });

            // Send subscription to backend
            await fetch(`${API_BASE_URL}/api/subscribe`, {
                method: 'POST',
                body: JSON.stringify(subscription),
                headers: { 'Content-Type': 'application/json' }
            });
            console.log('Berhasil subscribe push notification');
        } catch (err) {
            console.error('Service Worker / Push Error:', err);
        }
    }
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
        .replace(/\-/g, '+')
        .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
        outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
}

// Initialize App
loadInitialData();
registerServiceWorkerAndPush();

if ('Notification' in window) {
    Notification.requestPermission();
}