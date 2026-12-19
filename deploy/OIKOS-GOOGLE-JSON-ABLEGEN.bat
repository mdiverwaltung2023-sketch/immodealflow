@echo off
REM Verschiebt die Google-OAuth-JSON (client_secret_*.json) aus Downloads
REM nach C:\Laufwerk-D\AI-LAB\Referenz-Infrastruktur\Zugangsdaten\google_oauth_oikos_kalender.json
setlocal
set "ZIEL=C:\Laufwerk-D\AI-LAB\Referenz-Infrastruktur\Zugangsdaten"
set "QUELLE=%USERPROFILE%\Downloads"
if not exist "%ZIEL%" mkdir "%ZIEL%"
set "DATEI="
for /f "delims=" %%F in ('dir /b /o-d "%QUELLE%\client_secret_*.json" 2^>nul') do if not defined DATEI set "DATEI=%%F"
if not defined DATEI (
  echo.
  echo   Keine client_secret_*.json in %QUELLE% gefunden.
  echo   Bitte die Datei von Hand nach %ZIEL% verschieben.
  pause
  exit /b 1
)
if exist "%ZIEL%\google_oauth_oikos_kalender.json" (
  echo   Ziel existiert schon - alte Datei wird als _alt gesichert.
  move /y "%ZIEL%\google_oauth_oikos_kalender.json" "%ZIEL%\google_oauth_oikos_kalender_alt.json" >nul
)
move "%QUELLE%\%DATEI%" "%ZIEL%\google_oauth_oikos_kalender.json" >nul
if errorlevel 1 (
  echo   Verschieben fehlgeschlagen.
  pause
  exit /b 1
)
echo.
echo   Erledigt: %DATEI%
echo   liegt jetzt unter %ZIEL%\google_oauth_oikos_kalender.json
echo   (aus Downloads entfernt)
echo.
pause
