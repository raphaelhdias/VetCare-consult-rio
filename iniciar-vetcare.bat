@echo off
title VetCare - Sistema Veterinario
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if not exist ".env.local" (
  echo.
  echo  Arquivo .env.local nao encontrado.
  echo  Copie o arquivo .env.example para .env.local e coloque a
  echo  connection string do Supabase em DATABASE_URL.
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\postgres" (
  echo Instalando dependencias...
  call npm.cmd install
)
echo Iniciando VetCare em http://localhost:3000 ...
start "" http://localhost:3000
npm.cmd run dev
pause
