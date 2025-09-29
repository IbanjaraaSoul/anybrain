@echo off
REM AnyBrain VS Code Installation Script for Windows
REM This script installs dependencies and sets up the development environment

echo 🚀 Installing AnyBrain VS Code...

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js is not installed. Please install Node.js 16+ first.
    echo    Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js detected
node --version

REM Check if npm is installed
npm --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ npm is not installed. Please install npm first.
    pause
    exit /b 1
)

echo ✅ npm detected
npm --version

REM Install dependencies
echo 📦 Installing dependencies...
npm install

if %errorlevel% neq 0 (
    echo ❌ Failed to install dependencies
    pause
    exit /b 1
)

echo ✅ Dependencies installed successfully

REM Check if VS Code is installed
code --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ VS Code detected
) else (
    echo ⚠️  VS Code not found in PATH
    echo    You can still use AnyBrain, but VS Code integration will be limited
    echo    Download VS Code from: https://code.visualstudio.com/
)

REM Create launch script
echo 📝 Creating launch script...
echo @echo off > launch.bat
echo cd /d "%~dp0" >> launch.bat
echo npm start >> launch.bat

echo ✅ Launch script created

echo.
echo 🎉 Installation complete!
echo.
echo To start AnyBrain VS Code:
echo   npm start
echo   or
echo   launch.bat
echo.
echo To build for production:
echo   npm run build
echo.
echo To run in development mode:
echo   npm run dev
echo.
echo 📚 Read the README.md for more information about setup and usage.
echo.
echo 🔑 Don't forget to configure your AI provider API keys in the Settings!
echo.
pause
