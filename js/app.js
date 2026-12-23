
// ======================================================
// 1. KONFIGURASI AWAL
// ======================================================

const STORAGE_KEY = "ruangSehatPatients";

let patients = loadPatients();

const $ = (id) => document.getElementById(id);

const today = new Date().toISOString().slice(0, 10);


// ======================================================
// 2. FUNGSI PENYIMPANAN DATA (LOCAL STORAGE)
// ======================================================

// Mengambil data pasien dari LocalStorage
function loadPatients() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (error) {
        return [];
    }
}

// Menyimpan data pasien ke LocalStorage
function savePatients() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(patients)
    );
}


// ======================================================
// 3. FUNGSI BANTUAN (HELPER)
// ======================================================

// Mengamankan teks sebelum ditampilkan ke HTML
function safe(value = "") {
    return String(value).replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    }[char]));
}

// Menampilkan notifikasi
function notify(message) {
    const toast = $("toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(notify.timer);

    notify.timer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2600);
}

// Mengubah format tanggal menjadi format Indonesia
function dateLabel(value) {
    if (!value) {
        return "—";
    }

    return new Date(value + "T00:00:00").toLocaleDateString(
        "id-ID",
        {
            day: "2-digit",
            month: "short",
            year: "numeric"
        }
    );
}


// ======================================================
// 4. NAVIGASI HALAMAN
// ======================================================

function openPage(name) {

    // Menyembunyikan semua halaman
    document.querySelectorAll(".page").forEach((page) => {
        page.classList.remove("active");
    });

    // Menampilkan halaman yang dipilih
    $("page-" + name).classList.add("active");

    // Mengatur menu navigasi yang aktif
    document.querySelectorAll(".nav-link").forEach((link) => {
        link.classList.toggle(
            "active",
            link.dataset.page === name
        );
    });

    // Menutup menu navigasi pada tampilan mobile
    $("mainNav").classList.remove("open");

    // Mengosongkan formulir jika membuka pendaftaran baru
    if (name === "registration" && !$("editId").value) {
        resetForm();
    }

    render();
}


// ======================================================
// 5. FORMULIR PASIEN
// ======================================================

// Mengosongkan formulir
function resetForm() {
    $("patientForm").reset();

    $("editId").value = "";

    $("formTitle").textContent = "Pendaftaran pasien";

    $("saveButton").innerHTML =
        'Simpan data pasien <span>→</span>';
}


// ======================================================
// 6. MENAMPILKAN DATA (RENDER DOM)
// ======================================================

function render() {

    // ------------------------------------------
    // A. Menghitung statistik dashboard
    // ------------------------------------------

    $("totalPatients").textContent = patients.length;

    $("outpatientCount").textContent = patients.filter(
        (p) => p.service === "Rawat Jalan"
    ).length;

    $("inpatientCount").textContent = patients.filter(
        (p) => p.service === "Rawat Inap"
    ).length;

    $("todayCount").textContent = patients.filter(
        (p) => p.createdAt === today
    ).length;


    // ------------------------------------------
    // B. Menampilkan pasien terbaru
    // ------------------------------------------

    const latest = [...patients]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5);

    $("recentPatients").innerHTML = latest.map((p) => `
        <tr>
            <td>
                <span class="patient-id">${safe(p.medicalRecord)}</span>
                <br>
                <span class="patient-name">${safe(p.fullName)}</span>
            </td>

            <td>${safe(p.gender)}</td>
            <td>${safe(p.clinic)}</td>
            <td>${safe(p.service)}</td>
        </tr>
    `).join("");

    $("recentEmpty").hidden = latest.length > 0;


    // ------------------------------------------
    // C. Pencarian data pasien
    // ------------------------------------------

    const q = $("searchInput").value.trim().toLowerCase();

    const found = patients.filter((p) => {
        return (
            p.fullName.toLowerCase().includes(q) ||
            p.medicalRecord.toLowerCase().includes(q)
        );
    });


    // ------------------------------------------
    // D. Menampilkan tabel data pasien
    // ------------------------------------------

    $("patientsTable").innerHTML = found.map((p) => `
        <tr>
            <td>
                <span class="patient-id">${safe(p.medicalRecord)}</span>
                <br>
                <span class="patient-name">${safe(p.fullName)}</span>
            </td>

            <td>${safe(p.gender)}</td>
            <td>${dateLabel(p.birthDate)}</td>
            <td>${safe(p.clinic)}</td>
            <td>${safe(p.service)}</td>

            <td>
                <button class="action-btn" data-edit="${p.id}">
                    Ubah
                </button>

                <button class="action-btn delete" data-delete="${p.id}">
                    Hapus
                </button>
            </td>
        </tr>
    `).join("");

    // Menampilkan jumlah pasien hasil pencarian
    $("patientCountLabel").textContent = found.length;

    // Mengatur pesan jika data belum tersedia
    $("patientsEmpty").hidden = found.length > 0;
}


// ======================================================
// 7. TAMBAH DATA PASIEN
// ======================================================

$("patientForm").addEventListener("submit", (event) => {

    event.preventDefault();

    const id = $("editId").value;

    const old = patients.find((p) => p.id === id);

    // Mengambil data dari formulir
    const patient = {
        id: id || (
            crypto.randomUUID
                ? crypto.randomUUID()
                : String(Date.now())
        ),

        medicalRecord: $("medicalRecord").value.trim(),
        fullName: $("fullName").value.trim(),
        gender: $("gender").value,
        birthDate: $("birthDate").value,
        phone: $("phone").value.trim(),
        agama: $("agama").value.trim(),
        address: $("address").value.trim(),
        clinic: $("clinic").value.trim(),
        service: $("service").value,

        createdAt: old ? old.createdAt : today
    };


    // Memeriksa nomor rekam medis yang sama
    const duplicate = patients.some((p) => {
        return (
            p.medicalRecord.toLowerCase() ===
                patient.medicalRecord.toLowerCase() &&
            p.id !== id
        );
    });

    if (duplicate) {
        notify("Nomor rekam medis sudah digunakan.");
        return;
    }


    // Jika ID tersedia, berarti sedang mengedit data
    if (id) {

        patients = patients.map((p) => {
            return p.id === id ? patient : p;
        });

        notify("Informasi pasien berhasil diperbarui.");

    } else {

        // Jika ID kosong, berarti menambah data baru
        patients.push(patient);

        notify("Pendaftaran pasien berhasil disimpan.");
    }


    // Menyimpan perubahan data
    savePatients();

    // Mengosongkan formulir
    resetForm();

    // Kembali ke halaman daftar pasien
    openPage("patients");

});


// ======================================================
// 8. EDIT DAN HAPUS DATA PASIEN
// ======================================================

$("patientsTable").addEventListener("click", (event) => {

    const edit = event.target.dataset.edit;
    const remove = event.target.dataset.delete;


    // ------------------------------------------
    // A. EDIT DATA PASIEN
    // ------------------------------------------

    if (edit) {

        const p = patients.find((item) => item.id === edit);

        if (!p) {
            return;
        }

        // Memasukkan data lama ke formulir
        $("editId").value = p.id;
        $("medicalRecord").value = p.medicalRecord;
        $("fullName").value = p.fullName;
        $("gender").value = p.gender;
        $("birthDate").value = p.birthDate;
        $("phone").value = p.phone;
        $("agama").value= p.agama;
        $("address").value = p.address;
        $("clinic").value = p.clinic;
        $("service").value = p.service;

        // Mengubah judul dan tombol formulir
        $("formTitle").textContent = "Ubah data pasien";

        $("saveButton").innerHTML =
            'Simpan perubahan <span>→</span>';

        // Membuka halaman pendaftaran
        openPage("registration");
    }


    // ------------------------------------------
    // B. HAPUS DATA PASIEN
    // ------------------------------------------

    if (remove) {

        const patient = patients.find(
            (item) => item.id === remove
        );

        if (
            patient &&
            confirm(`Hapus data ${patient.fullName}?`)
        ) {

            // Menghapus pasien berdasarkan ID
            patients = patients.filter(
                (item) => item.id !== remove
            );

            // Menyimpan perubahan
            savePatients();

            // Memperbarui tampilan
            render();

            notify("Data pasien telah dihapus.");
        }
    }

});


// ======================================================
// 9. EVENT LISTENER NAVIGASI DAN PENCARIAN
// ======================================================

// Navigasi menu utama
document.querySelectorAll("[data-page]").forEach((el) => {

    el.addEventListener("click", () => {
        openPage(el.dataset.page);
    });

});


// Tombol menuju halaman tertentu
document.querySelectorAll("[data-go]").forEach((el) => {

    el.addEventListener("click", () => {
        openPage(el.dataset.go);
    });

});


// Pencarian pasien secara langsung
$("searchInput").addEventListener("input", render);


// Tombol batal pada formulir
$("cancelForm").addEventListener("click", () => {

    resetForm();

    openPage("patients");

});


// Menu navigasi pada perangkat mobile
$("mobileMenu").addEventListener("click", () => {

    $("mainNav").classList.toggle("open");

});


// ======================================================
// 10. INFORMASI TANGGAL DAN TAHUN
// ======================================================

// Menampilkan tanggal hari ini
$("todayText").textContent = new Date().toLocaleDateString(
    "id-ID",
    {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    }
);


// Menampilkan tahun sekarang
$("yearText").textContent = new Date().getFullYear();


// ======================================================
// 11. MENJALANKAN APLIKASI
// ======================================================

// Menampilkan data ketika aplikasi pertama kali dibuka
render();
