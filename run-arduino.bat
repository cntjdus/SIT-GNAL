@echo off
chcp 65001 >nul
set "ROOT=%~dp0"
set "PY=python"
where python >nul 2>nul || set "PY=py -3"

if not exist "%ROOT%backend\.venv\Scripts\python.exe" (
  echo [1/2] Python environment setup - first run only, takes a minute
  %PY% -m venv "%ROOT%backend\.venv" || goto :err
  "%ROOT%backend\.venv\Scripts\python.exe" -m pip install -r "%ROOT%backend\requirements.txt" || goto :err
)

echo.
echo Close the Arduino IDE Serial Monitor first. It must not be open.
set /p SITGNAL_SERIAL_PORT=Arduino COM port (example COM3): 
if "%SITGNAL_SERIAL_PORT%"=="" goto :err
set "SITGNAL_FORWARD_URL=https://sitgnal-backend.onrender.com"

echo [2/2] Reading %SITGNAL_SERIAL_PORT% and sending it to %SITGNAL_FORWARD_URL%
echo Open https://sit-gnal.vercel.app to see the seat. Close this window to stop.
cd /d "%ROOT%backend"
.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
pause
exit /b 0

:err
echo.
echo Something failed. Send a screenshot of this window.
pause
exit /b 1
