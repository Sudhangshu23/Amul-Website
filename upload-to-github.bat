@echo off
cd /d "%~dp0"
git init
git add .
git commit -m "Add Amul Kool Rose website"
git branch -M main
git remote remove origin 2>nul
git remote add origin https://github.com/killerbhai006/Amul-Website.git
git push -u origin main
pause
