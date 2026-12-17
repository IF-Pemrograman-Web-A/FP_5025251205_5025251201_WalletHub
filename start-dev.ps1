# Skrip Menjalankan Full-Stack WalletHub dari dalam folder Repository
# Jalankan dari PowerShell: .\start-dev.ps1

$ErrorActionPreference = "Continue"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " FP_5025251205_5025251201_WalletHub - Local Dev Launcher  " -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Buat file .env lokal otomatis dari .env.example bila belum ada (tetap diabaikan oleh .gitignore)
if (-not (Test-Path "$PSScriptRoot\backend\.env")) {
    Copy-Item "$PSScriptRoot\backend\.env.example" "$PSScriptRoot\backend\.env"
    Write-Host "[Init] backend/.env dibuat dari .env.example" -ForegroundColor Green
}
if (-not (Test-Path "$PSScriptRoot\frontend\.env")) {
    Copy-Item "$PSScriptRoot\frontend\.env.example" "$PSScriptRoot\frontend\.env"
    Write-Host "[Init] frontend/.env dibuat dari .env.example" -ForegroundColor Green
}

# 2. Pastikan MySQL aktif di port 3306
$ping = & "C:\xampp\mysql\bin\mysqladmin.exe" -h 127.0.0.1 -P 3306 -u root ping 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[1/3] Menyalakan MySQL XAMPP di port 3306..." -ForegroundColor Yellow
    Start-Process -FilePath "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList "--defaults-file=C:\xampp\mysql\bin\my.ini" -WindowStyle Hidden
    for ($i = 0; $i -lt 10; $i++) {
        Start-Sleep -Milliseconds 500
        $ping = & "C:\xampp\mysql\bin\mysqladmin.exe" -h 127.0.0.1 -P 3306 -u root ping 2>&1
        if ($LASTEXITCODE -eq 0) { break }
    }
}

$ping = & "C:\xampp\mysql\bin\mysqladmin.exe" -h 127.0.0.1 -P 3306 -u root ping 2>&1
if ($LASTEXITCODE -ne 0) {
    $localDbDir = "$PSScriptRoot\.mysql-local-data"
    $needsSeed = $false
    if (-not (Test-Path "$localDbDir\mysql")) {
        Write-Host "      Menyiapkan instance MySQL lokal di .mysql-local-data ..." -ForegroundColor Yellow
        New-Item -ItemType Directory -Force -Path $localDbDir | Out-Null
        & "C:\xampp\mysql\bin\mysql_install_db.exe" --datadir="$localDbDir" | Out-Null
        $needsSeed = $true
    }
    Start-Process -FilePath "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList "--no-defaults --basedir=C:\xampp\mysql --datadir=`"$localDbDir`" --port=3306 --bind-address=127.0.0.1" -WindowStyle Hidden
    for ($i = 0; $i -lt 15; $i++) {
        Start-Sleep -Milliseconds 400
        $ping = & "C:\xampp\mysql\bin\mysqladmin.exe" -h 127.0.0.1 -P 3306 -u root ping 2>&1
        if ($LASTEXITCODE -eq 0) { break }
    }
    if ($needsSeed) {
        Get-Content "$PSScriptRoot\database\schema.sql" -Raw | & "C:\xampp\mysql\bin\mysql.exe" -h 127.0.0.1 -P 3306 -u root
        Get-Content "$PSScriptRoot\database\seed.sql" -Raw | & "C:\xampp\mysql\bin\mysql.exe" -h 127.0.0.1 -P 3306 -u root
        Write-Host "      database/schema.sql & database/seed.sql berhasil di-import!" -ForegroundColor Green
    }
} else {
    Write-Host "[1/3] MySQL aktif di 127.0.0.1:3306." -ForegroundColor Green
}

# 3. Jalankan Backend PHP API di port 8000
Write-Host "[2/3] Menjalankan Backend PHP REST API di http://127.0.0.1:8000 ..." -ForegroundColor Yellow
Start-Process -FilePath "C:\xampp\php\php.exe" -ArgumentList "-S 127.0.0.1:8000 index.php" -WorkingDirectory "$PSScriptRoot\backend"

# 4. Pastikan node_modules terpasang dan jalankan Frontend React Vite
Set-Location "$PSScriptRoot\frontend"
if (-not (Test-Path "$PSScriptRoot\frontend\node_modules")) {
    Write-Host "      Menginstal paket npm frontend..." -ForegroundColor Yellow
    npm install
}

Write-Host "[3/3] Menjalankan Frontend React di http://127.0.0.1:5173 ..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Akun Demo Siap Pakai:" -ForegroundColor Green
Write-Host "  Email    : demo@fintracker.test  (atau saskara@student.its.ac.id)"
Write-Host "  Password : password123"
Write-Host ""

npm run dev
