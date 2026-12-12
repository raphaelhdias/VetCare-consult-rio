@echo off
chcp 65001 >nul
title VetCare - Enviar para o GitHub
cd /d "%~dp0"
set "LOG=%~dp0enviar-github.log"
echo Envio iniciado em %date% %time% > "%LOG%"

where git >nul 2>nul
if errorlevel 1 (
  echo Git nao encontrado. Instale em https://git-scm.com/download/win e rode de novo.
  echo ERRO: git nao encontrado >> "%LOG%"
  pause
  exit /b 1
)

git config user.name >nul 2>nul || git config user.name "raphaelhdias"
git config user.email >nul 2>nul || git config user.email "raphaelhdias@users.noreply.github.com"

echo Preparando arquivos...
git add -A >> "%LOG%" 2>&1
git status --short >> "%LOG%" 2>&1

git diff --cached --quiet
if errorlevel 1 (
  git commit -m "VetCare: banco Supabase e deploy no Netlify" >> "%LOG%" 2>&1
) else (
  echo Nada novo para salvar. >> "%LOG%"
)

git branch -M main >> "%LOG%" 2>&1

echo Enviando para o GitHub (se abrir uma janela de login do GitHub, confirme)...
git push -u origin main >> "%LOG%" 2>&1
if errorlevel 1 (
  echo.
  echo ERRO no envio. Veja o arquivo enviar-github.log
  echo RESULTADO: ERRO >> "%LOG%"
) else (
  echo.
  echo Pronto! Projeto enviado para o GitHub.
  echo RESULTADO: OK >> "%LOG%"
)
git log --oneline -1 >> "%LOG%" 2>&1
pause
