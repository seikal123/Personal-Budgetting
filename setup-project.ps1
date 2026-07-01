# =====================================================================
# SKRIP INISIALISASI PROYEK VITE + REACT + SUPABASE (WINDOWS)
# Proyek: SaaS Personal Budgeting MVP
# =====================================================================

Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " Memulai Inisialisasi Proyek FinaSaaS..." -ForegroundColor Cyan
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""

# 1. Periksa ketersediaan Node.js dan NPM
$nodeCheck = Get-Command node -ErrorAction SilentlyContinue
$npmCheck = Get-Command npm -ErrorAction SilentlyContinue

if (-not $nodeCheck -or -not $npmCheck) {
    Write-Host "[PENTING] Node.js atau NPM tidak ditemukan di PATH sistem Anda." -ForegroundColor Yellow
    Write-Host "Silakan ikuti panduan berikut:" -ForegroundColor White
    Write-Host "  1. Unduh & instal Node.js versi LTS dari https://nodejs.org/" -ForegroundColor White
    Write-Host "  2. Restart terminal / IDE Anda agar PATH diperbarui." -ForegroundColor White
    Write-Host "  3. Jalankan kembali skrip ini: .\setup-project.ps1" -ForegroundColor White
    Write-Host ""
    Write-Host "Catatan: Struktur folder proyek dan file boilerplate Anda telah berhasil dibuat!" -ForegroundColor Green
    Exit
}

Write-Host "[✓] Node.js ditemukan: $(node --version)" -ForegroundColor Green
Write-Host "[✓] NPM ditemukan: $(npm --version)" -ForegroundColor Green
Write-Host ""

# 2. Instalasi Dependensi Proyek
Write-Host "Menginstal dependensi proyek menggunakan NPM..." -ForegroundColor Cyan
try {
    npm install
    Write-Host "[✓] Dependensi berhasil diinstal!" -ForegroundColor Green
} catch {
    Write-Host "[X] Gagal menginstal dependensi. Silakan jalankan 'npm install' secara manual." -ForegroundColor Red
    Exit
}

Write-Host ""
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host " Setup Berhasil Diselesaikan!" -ForegroundColor Green
Write-Host "==============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Langkah Selanjutnya:" -ForegroundColor White
Write-Host "  1. Buka file '.env.local' di editor Anda." -ForegroundColor White
Write-Host "  2. Ganti nilai placeholder dengan URL dan Anon Key dari proyek Supabase Anda." -ForegroundColor White
Write-Host "  3. Jalankan perintah berikut untuk memulai server pengembangan:" -ForegroundColor White
Write-Host "     npm run dev" -ForegroundColor Yellow
Write-Host ""
