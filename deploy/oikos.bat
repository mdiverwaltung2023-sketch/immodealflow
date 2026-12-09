@echo off
REM ============================================================
REM  Oikos (ImmoDealFlow) - eine BAT fuer alles.
REM
REM  Doppelklick und Enter macht den ueblichen Ablauf:
REM    pruefen  ->  pushen  (Railway + Vercel deployen dann automatisch)
REM
REM  Claude schreibt vor jedem Push nur diese zwei Dateien neu:
REM    deploy\commit-message.txt   was geaendert wurde
REM    deploy\push-dateien.txt     welche Dateien in den Commit gehoeren
REM  An dieser BAT muss nichts angefasst werden.
REM
REM  Aufruf mit Parameter ueberspringt das Menue:
REM    oikos.bat alles ^| pruefen ^| push
REM ============================================================
setlocal enabledelayedexpansion
cd /d "%~dp0.."
set "DEPLOY=%~dp0"
set "LOG=%DEPLOY%log.txt"

set "WAHL=%~1"
if not "%WAHL%"=="" goto :verteilen

:menue
echo.
echo   ================== OIKOS ==================
echo.
echo    [1]  Alles      pruefen und pushen
echo    [2]  Pruefen    TypeScript von API und Oberflaeche
echo    [3]  Push       committen und nach GitHub schieben
echo    [0]  Beenden
echo.
set "WAHL="
set /p "WAHL=  Auswahl [1]: "
if "%WAHL%"=="" set "WAHL=1"

:verteilen
if /i "%WAHL%"=="1" goto :alles
if /i "%WAHL%"=="alles" goto :alles
if /i "%WAHL%"=="2" goto :nur_pruefen
if /i "%WAHL%"=="pruefen" goto :nur_pruefen
if /i "%WAHL%"=="3" goto :nur_push
if /i "%WAHL%"=="push" goto :nur_push
if /i "%WAHL%"=="0" goto :ende
echo   Unbekannte Auswahl: %WAHL%
goto :menue


REM ==================================================== Ablaeufe
:alles
echo ===== LAUF %DATE% %TIME% =====> "%LOG%"
call :pruefen
if errorlevel 1 goto :abbruch
call :push
if errorlevel 1 goto :abbruch
goto :ende

:nur_pruefen
echo ===== PRUEFEN %DATE% %TIME% =====> "%LOG%"
call :pruefen
goto :ende

:nur_push
echo ===== PUSH %DATE% %TIME% =====> "%LOG%"
call :push
goto :ende


REM ==================================================== 1. Pruefen
:pruefen
echo.
echo   --- PRUEFEN ---------------------------------------------
set "FEHLER="
if not exist "node_modules" (
  echo   ^> node_modules fehlt. Bitte zuerst "npm install" im Projektordner.
  exit /b 1
)
call :lauf npx prisma generate --schema=backend/prisma/schema.prisma
if errorlevel 1 (echo   [1/3] Datenbank-Client  Warnung - nicht neu erzeugt, laeuft evtl. noch ein Dev-Server) else (echo   [1/3] Datenbank-Client  ok)
call :lauf node node_modules\typescript\bin\tsc --noEmit -p backend\tsconfig.json
if errorlevel 1 (set "FEHLER=1" & echo   [2/3] API               FEHLGESCHLAGEN) else (echo   [2/3] API               ok)
call :lauf node node_modules\typescript\bin\tsc --noEmit -p frontend\tsconfig.json
if errorlevel 1 (set "FEHLER=1" & echo   [3/3] Oberflaeche       FEHLGESCHLAGEN) else (echo   [3/3] Oberflaeche       ok)
if defined FEHLER (
  echo.
  echo   ^> Mindestens ein Schritt ist fehlgeschlagen - NICHT pushen.
  call :log_zeigen 40
  exit /b 1
)
echo   ^> alles gruen
exit /b 0


REM ==================================================== 2. Push
:push
echo.
echo   --- PUSH ------------------------------------------------
if not exist "%DEPLOY%commit-message.txt" (
  echo   ^> deploy\commit-message.txt fehlt - ohne Commit-Message wird nicht committet.
  exit /b 1
)
if not exist "%DEPLOY%push-dateien.txt" (
  echo   ^> deploy\push-dateien.txt fehlt - es ist unklar, was in den Commit gehoert.
  exit /b 1
)
if exist ".git\index.lock" del /f /q ".git\index.lock"
if exist ".git\HEAD.lock" del /f /q ".git\HEAD.lock"
if exist ".git\refs\heads\main.lock" del /f /q ".git\refs\heads\main.lock"

REM Gezielt: nur die aufgelisteten Dateien, nie alles.
for /f "usebackq eol=# delims=" %%F in ("%DEPLOY%push-dateien.txt") do (
  if not "%%F"=="" call :lauf git add -A -- "%%F"
)
REM Der deploy-Ordner selbst immer (neue/archivierte BATs), ohne Log
call :lauf git add -A -- deploy
call :lauf git reset -q -- deploy/log.txt

git commit -F "%DEPLOY%commit-message.txt" >> "%LOG%" 2>&1
if errorlevel 1 (
  echo   ^> nichts Neues zu committen
)
call :lauf git pull --rebase --autostash origin main
call :lauf git push origin main
if errorlevel 1 (
  echo   ^> Push fehlgeschlagen
  call :log_zeigen 25
  exit /b 1
)
for /f %%H in ('git rev-parse --short^=7 HEAD') do set "STAND=%%H"
echo   ^> gepusht ^(Stand !STAND!^). Railway und Vercel deployen jetzt automatisch (ca. 3-5 Minuten).
exit /b 0


REM ==================================================== Hilfsroutinen
:lauf
echo. >> "%LOG%"
echo ---- %* >> "%LOG%"
call %* >> "%LOG%" 2>&1
exit /b %errorlevel%

:log_zeigen
echo.
echo   Letzte Zeilen aus deploy\log.txt:
echo.
powershell -NoProfile -Command "Get-Content -Tail %1 '%LOG%'"
echo.
echo   ^> Claude kann das Log selbst lesen - einfach Bescheid sagen.
exit /b 0

:abbruch
echo.
echo   ^> Abgebrochen.

:ende
echo.
endlocal
pause
