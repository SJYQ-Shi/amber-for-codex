@echo off
setlocal
cd /d "%~dp0"
py -3 -c "import sys;sys.exit(sys.version_info < (3,11))" 2>nul
if not errorlevel 1 (
 set "PY=py -3"
) else (
 python -c "import sys;sys.exit(sys.version_info < (3,11))" 2>nul
 if errorlevel 1 (
  echo Please install Python 3.11 or newer from python.org.
  pause
  exit /b 1
 )
 set "PY=python"
)
%PY% -X utf8 -B "Amber\theme.py" restore
if errorlevel 1 pause
