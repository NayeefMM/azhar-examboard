@echo off
cd /d "%~dp0"
echo Starting Azhar Exam Board server on http://127.0.0.1:8080 ...
java server/AzharServer.java 8080
pause
