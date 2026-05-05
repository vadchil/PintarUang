# Product Requirements Document (PRD): PintarUang

**Project Name:** PintarUang  
**Status:** Draft / Initial Concept  
**Date:** 20 Mei 2024 (Simulasi)

---

## 1. Executive Summary
**PintarUang** adalah aplikasi manajemen keuangan berbasis AI yang memberikan saran alokasi anggaran secara personal dan kontekstual. Berbeda dengan kalkulator budget tradisional yang kaku, aplikasi ini menggunakan data profil pengguna (seperti status pekerjaan dan tujuan hidup) untuk memberikan rekomendasi yang lebih manusiawi dan fleksibel.

---

## 2. Target Audience
*   **Mahasiswa:** Membutuhkan pengaturan uang saku yang ketat tapi tetap ingin bersosialisasi.
*   **First-jobber:** Ingin mulai menabung tapi bingung membagi antara biaya hidup dan gaya hidup.
*   **Freelancer:** Memiliki penghasilan tidak tetap dan butuh alokasi dana darurat yang lebih besar.
*   **Aspiran Traveler:** Orang yang memiliki target finansial spesifik (liburan, beli gadget, dsb).

---

## 3. User Stories
| Sebagai... | Saya ingin... | Agar saya dapat... |
| :--- | :--- | :--- |
| Pengguna Baru | Memasukkan nominal uang dengan cepat | Langsung melihat potensi alokasinya. |
| Mahasiswa | Memberikan konteks bahwa saya sedang skripsi | AI mengalokasikan budget lebih untuk kopi/internet. |
| Pekerja | Menyebutkan rencana liburan akhir tahun | AI menyesuaikan tabungan tanpa mengganggu biaya kos. |
| User Visual | Melihat hasil dalam bentuk grafik yang interaktif | Memahami proporsi uang saya secara instan. |

---

## 4. Functional Requirements

### 4.1. The "Wizard" Survey (Core Feature)
*   **Input Nominal:** Field utama untuk memasukkan angka (dukungan mata uang IDR).
*   **Multi-step Pop-up:**
    *   **Step 1:** Status (Mahasiswa/Bekerja/Pengusaha).
    *   **Step 2:** Prioritas (Hemat/Investasi/Traveling/Gaya Hidup).
    *   **Step 3:** Catatan Tambahan (Input teks bebas untuk konteks unik).
*   **Validation:** Memastikan input angka valid dan tidak kosong.
    **Minta Rekomendasi AI untuk survey tambahan jika dibutuhkan**

### 4.2. AI Recommendation Engine
*   **Context Processing:** Mengirim data dari survey ke API.
*   **Smart Allocation:** AI harus membagi uang ke minimal 4 kategori: *Needs, Wants, Savings, & Context-Specific* (misal: "Dana Traveling").
*   **Natural Language Reasoning:** AI memberikan penjelasan singkat (max 2 kalimat) kenapa angka tersebut muncul.

### 4.3. Dashboard Hasil
*   **Visualisasi:** Grafik pie atau bar menggunakan library seperti `Recharts` atau `Chart.js`.
*   **Edit Manual:** User bisa menggeser sedikit angka rekomendasi jika dirasa kurang pas.
*   **Share/Save:** Opsi untuk menyimpan hasil ke akun user (Supabase) atau download sebagai gambar.

---

## 5. Technical Specifications

*   **Frontend:** Next.js (App Router), Tailwind CSS.
*   **UI Components:** Shadcn/ui (Dialog/Modal untuk pop-up, Card untuk hasil).
*   **Animations:** Framer Motion (Transisi antar step di wizard).
*   **State Management:** React Hook Form + Zod (Validasi form) atau Zustand (Jika state makin kompleks).
*   **Backend/Database:** Supabase (Auth & User History).
*   **AI Integration:** OpenRouter dengan model openai/gpt-oss-120b:free atau z-ai/glm-4.5-air:free.

---

## 6. User Journey Flow
1.  **Landing:** User melihat input "Berapa budgetmu hari ini?".
2.  **Trigger:** User masukkan 1.000.000, klik "Mulai Alokasi".
3.  **Survey Flow:**
    *   Pop-up 1 muncul: "Kamu siapa?" (Pilih: Mahasiswa).
    *   Pop-up 2 muncul: "Ada tujuan khusus?" (Pilih: Traveling).
    *   Pop-up 3 muncul: "Catatan tambahan?" (Ketik: "Bulan depan mau beli sepatu").
4.  **Loading State:** Animasi AI sedang berpikir.
5.  **Final Result:** Muncul dashboard berisi grafik dan rincian: "Rp200rb Tabung Sepatu, Rp500rb Makan, dst."

---

## 7. Success Metrics (KPI)
*   **Completion Rate:** Berapa banyak user yang menyelesaikan survey sampai akhir.
*   **Return Rate:** Berapa banyak user yang kembali untuk menghitung budget bulan berikutnya.
*   **AI Satisfaction:** Feedback jempol atas/bawah pada saran yang diberikan AI.

---

## 8. Roadmap (MVP & Future)
*   **V1 (MVP):** Input angka -> Survey 3 Step -> Hasil AI sederhana -> Grafik.
*   **V2:** Integrasi Login (Simpan history budget).
*   **V3:** Fitur "Real-time Tracking" (Hubungkan dengan mutasi rekening/e-wallet).