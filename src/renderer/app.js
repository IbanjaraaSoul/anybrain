const { ipcRenderer } = require('electron');

class AnyBrainApp {
    constructor() {
        this.currentView = 'editor';
        this.currentProvider = 'openai';
        this.editor = null;
        this.chatHistory = [];
        this.currentFile = null;
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        this.setupMonacoEditor();
        await this.loadSettings();
        this.updateAIStatus();
    }

    setupEventListeners() {
        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                this.switchView(view);
            });
        });

        // Chat
        document.getElementById('send-message').addEventListener('click', () => {
            this.sendChatMessage();
        });

        document.getElementById('chat-input').addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendChatMessage();
            }
        });

        document.getElementById('chat-provider').addEventListener('change', (e) => {
            this.currentProvider = e.target.value;
            this.updateAIStatus();
        });

        // Settings
        this.setupSettingsListeners();

        // Editor
        document.getElementById('ai-complete').addEventListener('click', () => {
            this.getAICodeCompletion();
        });

        document.getElementById('run-code').addEventListener('click', () => {
            this.runCode();
        });

        // Files
        document.getElementById('open-folder').addEventListener('click', () => {
            this.openFolder();
        });

        document.getElementById('new-file').addEventListener('click', () => {
            this.newFile();
        });

        // Menu events
        ipcRenderer.on('menu-new-file', () => {
            this.newFile();
        });

        ipcRenderer.on('menu-settings', () => {
            this.switchView('settings');
        });

        ipcRenderer.on('menu-ai-chat', () => {
            this.switchView('chat');
        });

        ipcRenderer.on('file-opened', (event, filePath) => {
            this.openFile(filePath);
        });

        ipcRenderer.on('folder-opened', (event, folderPath) => {
            this.openFolder(folderPath);
        });
    }

    setupSettingsListeners() {
        // API Key inputs
        document.getElementById('openai-key').addEventListener('input', (e) => {
            this.saveApiKey('openai', e.target.value);
        });

        document.getElementById('grok-key').addEventListener('input', (e) => {
            this.saveApiKey('grok', e.target.value);
        });

        document.getElementById('gemini-key').addEventListener('input', (e) => {
            this.saveApiKey('gemini', e.target.value);
        });

        // Test connections
        document.getElementById('test-openai').addEventListener('click', () => {
            this.testConnection('openai');
        });

        document.getElementById('test-grok').addEventListener('click', () => {
            this.testConnection('grok');
        });

        document.getElementById('test-gemini').addEventListener('click', () => {
            this.testConnection('gemini');
        });

        // VS Code integration
        document.getElementById('check-vscode').addEventListener('click', () => {
            this.checkVSCodeInstallation();
        });

        // Editor settings
        document.getElementById('font-size').addEventListener('input', (e) => {
            this.updateFontSize(e.target.value);
        });

        document.getElementById('editor-theme').addEventListener('change', (e) => {
            this.updateTheme(e.target.value);
        });

        document.getElementById('tab-size').addEventListener('change', (e) => {
            this.updateTabSize(e.target.value);
        });
    }

    setupMonacoEditor() {
        require.config({ paths: { 'vs': 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' } });
        
        require(['vs/editor/editor.main'], () => {
            this.editor = monaco.editor.create(document.getElementById('monaco-editor'), {
                value: '// Welcome to AnyBrain VS Code\n// Start coding with AI assistance\n\nfunction hello() {\n    console.log("Hello, World!");\n}\n\nhello();',
                language: 'javascript',
                theme: 'vs-dark',
                fontSize: 14,
                tabSize: 2,
                insertSpaces: true,
                automaticLayout: true,
                minimap: { enabled: true },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                lineNumbers: 'on',
                folding: true,
                renderWhitespace: 'selection',
                cursorBlinking: 'blink',
                cursorStyle: 'line',
                selectOnLineNumbers: true,
                roundedSelection: false,
                readOnly: false,
                contextmenu: true,
                mouseWheelZoom: true,
                smoothScrolling: true,
                suggestOnTriggerCharacters: true,
                acceptSuggestionOnEnter: 'on',
                tabCompletion: 'on',
                wordBasedSuggestions: 'off',
                parameterHints: { enabled: true },
                hover: { enabled: true },
                quickSuggestions: {
                    other: true,
                    comments: false,
                    strings: false
                }
            });

            // Editor event listeners
            this.editor.onDidChangeModelContent(() => {
                this.updateStatusBar();
            });

            this.editor.onDidChangeCursorPosition(() => {
                this.updateStatusBar();
            });

            this.editor.onDidChangeModelLanguage(() => {
                this.updateStatusBar();
            });
        });
    }

    switchView(viewName) {
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-view="${viewName}"]`).classList.add('active');

        // Update views
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
        });
        document.getElementById(`${viewName}-view`).classList.add('active');

        this.currentView = viewName;
    }

    async sendChatMessage() {
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        
        if (!message) return;

        // Add user message to chat
        this.addChatMessage('user', message);
        input.value = '';

        // Show loading
        this.showLoading('Sending message...');

        try {
            const code = this.editor ? this.editor.getValue() : '';
            const language = this.editor ? this.editor.getModel().getLanguageId() : 'javascript';
            
            const response = await ipcRenderer.invoke('send-chat-message', this.currentProvider, message, {
                code,
                language
            });

            this.hideLoading();

            if (response.success) {
                this.addChatMessage('ai', response.content);
            } else {
                this.showToast('Error: ' + response.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showToast('Failed to send message: ' + error.message, 'error');
        }
    }

    addChatMessage(type, content) {
        const messagesContainer = document.getElementById('chat-messages');
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${type}-message`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = type === 'user' ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';
        messageContent.innerHTML = `<p>${this.formatMessage(content)}</p>`;

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);
        messagesContainer.appendChild(messageDiv);

        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;

        // Store in history
        this.chatHistory.push({ type, content, timestamp: new Date() });
    }

    formatMessage(content) {
        // Basic markdown-like formatting
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/`(.*?)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    async getAICodeCompletion() {
        if (!this.editor) return;

        const code = this.editor.getValue();
        const language = this.editor.getModel().getLanguageId();
        const position = this.editor.getPosition();

        this.showLoading('Getting AI completion...');

        try {
            const response = await ipcRenderer.invoke('get-code-completion', this.currentProvider, code, language, position);

            this.hideLoading();

            if (response.success) {
                // Insert completion at cursor position
                const range = new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column);
                this.editor.executeEdits('ai-completion', [{
                    range,
                    text: response.completion
                }]);
                this.showToast('AI completion applied', 'success');
            } else {
                this.showToast('Error: ' + response.error, 'error');
            }
        } catch (error) {
            this.hideLoading();
            this.showToast('Failed to get completion: ' + error.message, 'error');
        }
    }

    async runCode() {
        if (!this.editor) return;

        const code = this.editor.getValue();
        const language = this.editor.getModel().getLanguageId();

        this.showToast(`Running ${language} code...`, 'info');

        // For now, just show the code in a new window
        // In a real implementation, you'd execute the code
        const newWindow = window.open('', '_blank');
        newWindow.document.write(`
            <html>
                <head><title>Code Output</title></head>
                <body>
                    <h2>Code Output</h2>
                    <pre><code>${code}</code></pre>
                    <p>Note: Code execution not implemented in this demo.</p>
                </body>
            </html>
        `);
    }

    async loadSettings() {
        try {
            // Load API keys
            const openaiKey = await ipcRenderer.invoke('get-api-key', 'openai');
            const grokKey = await ipcRenderer.invoke('get-api-key', 'grok');
            const geminiKey = await ipcRenderer.invoke('get-api-key', 'gemini');

            document.getElementById('openai-key').value = openaiKey || '';
            document.getElementById('grok-key').value = grokKey || '';
            document.getElementById('gemini-key').value = geminiKey || '';

            // Check VS Code installation
            await this.checkVSCodeInstallation();

            // Update provider statuses
            await this.updateProviderStatuses();
        } catch (error) {
            console.error('Failed to load settings:', error);
        }
    }

    async saveApiKey(provider, apiKey) {
        try {
            await ipcRenderer.invoke('set-api-key', provider, apiKey);
            await this.updateProviderStatuses();
        } catch (error) {
            this.showToast('Failed to save API key: ' + error.message, 'error');
        }
    }

    async testConnection(provider) {
        const button = document.getElementById(`test-${provider}`);
        const originalText = button.textContent;
        button.textContent = 'Testing...';
        button.disabled = true;

        try {
            const result = await ipcRenderer.invoke('test-connection', provider);
            
            if (result.success) {
                this.showToast(`${provider} connection successful`, 'success');
            } else {
                this.showToast(`${provider} connection failed: ${result.message}`, 'error');
            }
        } catch (error) {
            this.showToast(`Failed to test ${provider}: ${error.message}`, 'error');
        } finally {
            button.textContent = originalText;
            button.disabled = false;
            await this.updateProviderStatuses();
        }
    }

    async updateProviderStatuses() {
        const providers = ['openai', 'grok', 'gemini'];
        
        for (const provider of providers) {
            const statusElement = document.getElementById(`${provider}-status`);
            const statusTextElement = document.getElementById(`${provider}-status-text`);
            
            try {
                const apiKey = await ipcRenderer.invoke('get-api-key', provider);
                
                if (apiKey) {
                    statusElement.classList.add('connected');
                    statusTextElement.textContent = 'Configured';
                } else {
                    statusElement.classList.remove('connected');
                    statusTextElement.textContent = 'Not configured';
                }
            } catch (error) {
                statusElement.classList.remove('connected');
                statusTextElement.textContent = 'Error';
            }
        }
    }

    async checkVSCodeInstallation() {
        try {
            const isInstalled = await ipcRenderer.invoke('get-vscode-installed');
            const statusElement = document.getElementById('vscode-status');
            
            if (isInstalled) {
                statusElement.textContent = 'Installed';
                statusElement.style.color = '#4caf50';
            } else {
                statusElement.textContent = 'Not found';
                statusElement.style.color = '#f44336';
            }
        } catch (error) {
            document.getElementById('vscode-status').textContent = 'Error checking';
        }
    }

    updateAIStatus() {
        const statusElement = document.getElementById('ai-status');
        const providerElement = document.getElementById('ai-provider');
        
        // Check if current provider is configured
        const providerKey = document.getElementById(`${this.currentProvider}-key`).value;
        
        if (providerKey) {
            statusElement.classList.add('connected');
            providerElement.textContent = this.currentProvider.toUpperCase();
        } else {
            statusElement.classList.remove('connected');
            providerElement.textContent = 'No AI Provider';
        }
    }

    updateFontSize(size) {
        if (this.editor) {
            this.editor.updateOptions({ fontSize: parseInt(size) });
        }
        document.getElementById('font-size-value').textContent = size + 'px';
    }

    updateTheme(theme) {
        if (this.editor) {
            monaco.editor.setTheme(theme);
        }
    }

    updateTabSize(size) {
        if (this.editor) {
            this.editor.updateOptions({ tabSize: parseInt(size) });
        }
    }

    updateStatusBar() {
        if (!this.editor) return;

        const position = this.editor.getPosition();
        const language = this.editor.getModel().getLanguageId();
        
        document.querySelector('.status-item').textContent = `Ln ${position.lineNumber}, Col ${position.column}`;
        document.querySelectorAll('.status-item')[1].textContent = language;
    }

    newFile() {
        if (this.editor) {
            this.editor.setValue('// New file\n');
            this.currentFile = null;
            this.updateFileTab('untitled.js');
        }
    }

    async openFile(filePath) {
        try {
            const fs = require('fs');
            const content = fs.readFileSync(filePath, 'utf8');
            
            if (this.editor) {
                this.editor.setValue(content);
                this.currentFile = filePath;
                this.updateFileTab(filePath.split('/').pop());
            }
        } catch (error) {
            this.showToast('Failed to open file: ' + error.message, 'error');
        }
    }

    async openFolder(folderPath) {
        if (folderPath) {
            try {
                await ipcRenderer.invoke('open-vscode', folderPath);
                this.showToast('Opening folder in VS Code...', 'success');
            } catch (error) {
                this.showToast('Failed to open folder: ' + error.message, 'error');
            }
        } else {
            // Trigger folder selection
            ipcRenderer.send('open-folder-dialog');
        }
    }

    updateFileTab(fileName) {
        const tab = document.querySelector('.file-tab span');
        if (tab) {
            tab.textContent = fileName;
        }
    }

    showLoading(message = 'Loading...') {
        const overlay = document.getElementById('loading-overlay');
        overlay.querySelector('p').textContent = message;
        overlay.classList.add('show');
    }

    hideLoading() {
        document.getElementById('loading-overlay').classList.remove('show');
    }

    showToast(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new AnyBrainApp();
});
