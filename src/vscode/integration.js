const { spawn, exec } = require('child_process');
const path = require('path');
const fs = require('fs');

class VSCodeIntegration {
  constructor() {
    this.vscodePaths = this.getVSCodePaths();
  }

  getVSCodePaths() {
    const paths = {
      darwin: [
        '/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code',
        '/Applications/Visual Studio Code - Insiders.app/Contents/Resources/app/bin/code'
      ],
      win32: [
        'C:\\Program Files\\Microsoft VS Code\\Code.exe',
        'C:\\Program Files (x86)\\Microsoft VS Code\\Code.exe',
        'C:\\Users\\%USERNAME%\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe'
      ],
      linux: [
        '/usr/bin/code',
        '/usr/local/bin/code',
        '/snap/bin/code',
        '/opt/visual-studio-code/code'
      ]
    };

    return paths[process.platform] || [];
  }

  async isVSCodeInstalled() {
    return new Promise((resolve) => {
      const command = process.platform === 'win32' ? 'where code' : 'which code';
      
      exec(command, (error, stdout) => {
        if (error) {
          // Check if VS Code is in common installation paths
          const found = this.vscodePaths.some(vscodePath => {
            try {
              return fs.existsSync(vscodePath);
            } catch (e) {
              return false;
            }
          });
          resolve(found);
        } else {
          resolve(true);
        }
      });
    });
  }

  async openVSCode(targetPath) {
    return new Promise((resolve, reject) => {
      let command;
      let args = [];

      if (process.platform === 'win32') {
        command = 'code';
        args = [targetPath];
      } else {
        // Try to find VS Code executable
        const vscodePath = this.findVSCodeExecutable();
        if (vscodePath) {
          command = vscodePath;
          args = [targetPath];
        } else {
          command = 'code';
          args = [targetPath];
        }
      }

      const child = spawn(command, args, {
        detached: true,
        stdio: 'ignore'
      });

      child.on('error', (error) => {
        reject(new Error(`Failed to open VS Code: ${error.message}`));
      });

      child.on('spawn', () => {
        child.unref();
        resolve(true);
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        if (!child.killed) {
          resolve(true);
        }
      }, 5000);
    });
  }

  findVSCodeExecutable() {
    for (const vscodePath of this.vscodePaths) {
      try {
        if (fs.existsSync(vscodePath)) {
          return vscodePath;
        }
      } catch (e) {
        continue;
      }
    }
    return null;
  }

  async getVSCodeVersion() {
    return new Promise((resolve) => {
      exec('code --version', (error, stdout) => {
        if (error) {
          resolve(null);
        } else {
          const version = stdout.trim().split('\n')[0];
          resolve(version);
        }
      });
    });
  }

  async installVSCodeExtension(extensionId) {
    return new Promise((resolve, reject) => {
      exec(`code --install-extension ${extensionId}`, (error, stdout, stderr) => {
        if (error) {
          reject(new Error(`Failed to install extension: ${error.message}`));
        } else {
          resolve(true);
        }
      });
    });
  }

  async getInstalledExtensions() {
    return new Promise((resolve) => {
      exec('code --list-extensions', (error, stdout) => {
        if (error) {
          resolve([]);
        } else {
          const extensions = stdout.trim().split('\n').filter(ext => ext.length > 0);
          resolve(extensions);
        }
      });
    });
  }

  async openVSCodeWithWorkspace(workspacePath) {
    return this.openVSCode(workspacePath);
  }

  async openVSCodeWithFile(filePath) {
    return this.openVSCode(filePath);
  }

  async createVSCodeWorkspace(projectPath, workspaceName = 'AnyBrain Workspace') {
    const workspaceFile = path.join(projectPath, `${workspaceName}.code-workspace`);
    const workspaceConfig = {
      folders: [
        {
          path: projectPath
        }
      ],
      settings: {
        "editor.fontSize": 14,
        "editor.tabSize": 2,
        "editor.insertSpaces": true,
        "files.autoSave": "afterDelay",
        "files.autoSaveDelay": 1000
      },
      extensions: {
        recommendations: [
          "ms-python.python",
          "ms-vscode.vscode-typescript-next",
          "bradlc.vscode-tailwindcss",
          "esbenp.prettier-vscode",
          "ms-vscode.vscode-json"
        ]
      }
    };

    try {
      fs.writeFileSync(workspaceFile, JSON.stringify(workspaceConfig, null, 2));
      return workspaceFile;
    } catch (error) {
      throw new Error(`Failed to create workspace file: ${error.message}`);
    }
  }
}

module.exports = { VSCodeIntegration };
