@echo off
rem Start the game server with every map in .\maps. Phones on the same Wi-Fi can join.
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 18 or newer from https://nodejs.org & pause & exit /b 1)
node cli.js play maps --home 38.476206,-81.374918 --home-name "Home: 7038 Elk River Road North" --home-label "7038 Elk River Road North, Clendenin, WV 25045" --lan %*
pause
