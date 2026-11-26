@echo off
rem Daily data refresh for the Windows Task Scheduler (task "UNITE Spin - actualizacion diaria").
rem Runs npm run update:daily (fetch, rebuild model, validate, unit tests) and, if it passes,
rem npm run build so the local preview shows the new data. Nothing is committed or deployed.
rem Output is appended to logs\daily-update.log (gitignored).
setlocal
cd /d "%~dp0.."
if not exist logs mkdir logs
set LOG=logs\daily-update.log
echo. >> %LOG%
echo ===== %date% %time% ===== >> %LOG%
call npm run update:daily >> %LOG% 2>&1
if errorlevel 1 (
  echo RESULT: FAILED in update:daily - previous data kept >> %LOG%
  exit /b 1
)
call npm run build >> %LOG% 2>&1
if errorlevel 1 (
  echo RESULT: FAILED in build >> %LOG%
  exit /b 2
)
echo RESULT: OK >> %LOG%
exit /b 0
