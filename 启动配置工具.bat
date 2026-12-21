@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "node_modules\yaml" (
  echo 首次运行，正在安装依赖...
  call npm install
)
echo 正在启动 DeepSeek Harness 模型一键最强配置工具...
node server.mjs --open
pause
