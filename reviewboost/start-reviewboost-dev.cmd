@echo off
cd /d "%~dp0"
call node_modules\.bin\next.cmd dev -p 3001
