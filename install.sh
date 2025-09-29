#!/bin/bash

# AnyBrain VS Code Installation Script
# This script installs dependencies and sets up the development environment

echo "🚀 Installing AnyBrain VS Code..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✅ npm $(npm -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -eq 0 ]; then
    echo "✅ Dependencies installed successfully"
else
    echo "❌ Failed to install dependencies"
    exit 1
fi

# Check if VS Code is installed
if command -v code &> /dev/null; then
    echo "✅ VS Code detected"
else
    echo "⚠️  VS Code not found in PATH"
    echo "   You can still use AnyBrain, but VS Code integration will be limited"
    echo "   Download VS Code from: https://code.visualstudio.com/"
fi

# Create desktop entry (Linux)
if [[ "$OSTYPE" == "linux-gnu"* ]]; then
    echo "📝 Creating desktop entry..."
    cat > ~/.local/share/applications/anybrain-vscode.desktop << EOF
[Desktop Entry]
Name=AnyBrain VS Code
Comment=AI-Powered VS Code Wrapper
Exec=$(pwd)/node_modules/.bin/electron .
Icon=$(pwd)/assets/icon.png
Terminal=false
Type=Application
Categories=Development;IDE;
EOF
    echo "✅ Desktop entry created"
fi

# Create launch script
echo "📝 Creating launch script..."
cat > launch.sh << EOF
#!/bin/bash
cd "$(dirname "$0")"
npm start
EOF

chmod +x launch.sh
echo "✅ Launch script created"

echo ""
echo "🎉 Installation complete!"
echo ""
echo "To start AnyBrain VS Code:"
echo "  npm start"
echo "  or"
echo "  ./launch.sh"
echo ""
echo "To build for production:"
echo "  npm run build"
echo ""
echo "To run in development mode:"
echo "  npm run dev"
echo ""
echo "📚 Read the README.md for more information about setup and usage."
echo ""
echo "🔑 Don't forget to configure your AI provider API keys in the Settings!"
