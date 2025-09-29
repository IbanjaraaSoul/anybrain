# AnyBrain VS Code

A free VS Code wrapper with AI integration for OpenAI, Grok, and Gemini. Use your own API keys from any AI provider without restrictions.

## Features

- **Multi-AI Provider Support**: OpenAI (GPT-4), Grok (xAI), and Google Gemini
- **Free to Use**: No subscription fees, use your own API keys
- **VS Code Integration**: Seamless integration with VS Code
- **AI Chat**: Interactive chat with AI assistants
- **Code Completion**: AI-powered code suggestions and completions
- **Code Explanation**: Get explanations for your code
- **Modern UI**: Clean, modern interface built with Electron
- **Cross-Platform**: Works on Windows, macOS, and Linux

## Installation

### Prerequisites

- Node.js 16+ 
- VS Code (optional, for full integration)

### Build from Source

1. Clone the repository:
```bash
git clone <repository-url>
cd anybrain-vscode
```

2. Install dependencies:
```bash
npm install
```

3. Run in development mode:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

## Usage

### Setting Up AI Providers

1. Open the Settings view
2. Configure your API keys for the AI providers you want to use:
   - **OpenAI**: Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
   - **Grok**: Get your API key from [xAI Platform](https://console.x.ai/)
   - **Gemini**: Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)

3. Test the connections to ensure your API keys work

### Using AI Features

#### AI Chat
- Switch to the Chat view
- Select your preferred AI provider
- Ask questions about your code or get help with programming

#### Code Completion
- Write code in the editor
- Click "AI Complete" or use the keyboard shortcut
- Get AI-powered code suggestions

#### Code Explanation
- Select code in the editor
- Ask the AI to explain what the code does

### VS Code Integration

- Open folders directly in VS Code
- Create workspace files for better project management
- Install recommended extensions automatically

## API Key Setup

### OpenAI
1. Visit [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create a new API key
3. Copy the key (starts with `sk-`)
4. Paste it in the OpenAI settings

### Grok (xAI)
1. Visit [xAI Console](https://console.x.ai/)
2. Create a new API key
3. Copy the key (starts with `xai-`)
4. Paste it in the Grok settings

### Gemini
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key
3. Copy the key (starts with `AI`)
4. Paste it in the Gemini settings

## Development

### Project Structure

```
src/
├── main.js              # Main Electron process
├── ai/
│   └── providers.js     # AI provider implementations
├── vscode/
│   └── integration.js   # VS Code integration
└── renderer/
    ├── index.html       # Main UI
    ├── styles.css       # Styling
    └── app.js           # Frontend logic
```

### Adding New AI Providers

1. Create a new provider class in `src/ai/providers.js`
2. Extend the `BaseProvider` class
3. Implement the required methods:
   - `testConnection()`
   - `sendChatMessage()`
   - `getCodeCompletion()`
4. Add the provider to the `AIProviderManager` constructor

### Building

```bash
# Build for current platform
npm run build

# Build for specific platforms
npm run build:mac
npm run build:win
npm run build:linux

# Create distributable packages
npm run dist
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

- Report issues on GitHub
- Join our community discussions
- Check the documentation for common questions

## Roadmap

- [ ] Plugin system for custom AI providers
- [ ] Advanced code analysis features
- [ ] Team collaboration features
- [ ] Cloud sync for settings
- [ ] Mobile companion app
- [ ] Voice input support
- [ ] Code generation from natural language
- [ ] Integration with more IDEs

## Privacy

- All API keys are stored locally on your device
- No data is sent to AnyBrain servers
- AI providers may log your requests according to their privacy policies
- Code is processed by AI providers when you use their services

## Disclaimer

This project is not affiliated with Microsoft, OpenAI, xAI, or Google. VS Code is a trademark of Microsoft Corporation. Use of AI providers' services is subject to their respective terms of service and usage policies.
