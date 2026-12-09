@echo off
setlocal EnableExtensions DisableDelayedExpansion
title Dumpling Riot - Field Notes 0.82.34
pushd "%~dp0" 2>nul || goto folder
if not exist "serve.cjs" goto extract
if not exist "index.html" goto extract
if not exist "assets\concept\scar.webp" goto extract
set "DR_PORT=8095"
set "DR_NODE=%ProgramFiles%\nodejs\node.exe"
if not exist "%DR_NODE%" set "DR_NODE=node.exe"
"%DR_NODE%" --version >nul 2>&1 || goto missing
echo Dumpling Riot 0.82.34
echo Game address: http://127.0.0.1:8095/
echo Keep this window open while playing.
"%DR_NODE%" "%CD%\serve.cjs" --open
set "DR_RESULT=%ERRORLEVEL%"
popd
if "%DR_RESULT%"=="0" exit /b 0
echo.
echo The local server could not start. See the error above.
pause
exit /b %DR_RESULT%
:extract
popd
echo Extract the entire ZIP into a normal folder first.
echo Do not run this file from inside the ZIP preview.
pause
exit /b 1
:missing
popd
echo Cannot find Node.js. Install it or run Node from PowerShell.
pause
exit /b 1
:folder
echo Windows could not open the game folder. Extract the ZIP to Downloads first.
pause
exit /b 1
