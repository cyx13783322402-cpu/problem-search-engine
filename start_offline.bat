@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动开卷考试公式辅助工具（100%% 本地离线服务）...
start "" http://127.0.0.1:43120
node app/src/server.ts
pause
