const OpenAI = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

class AIProviderManager {
  constructor(store) {
    this.store = store;
    this.providers = {
      openai: new OpenAIProvider(store),
      grok: new GrokProvider(store),
      gemini: new GeminiProvider(store)
    };
  }

  getAvailableProviders() {
    return Object.keys(this.providers).map(key => ({
      id: key,
      name: this.providers[key].name,
      description: this.providers[key].description,
      configured: this.providers[key].isConfigured()
    }));
  }

  setApiKey(providerId, apiKey) {
    if (this.providers[providerId]) {
      return this.providers[providerId].setApiKey(apiKey);
    }
    throw new Error(`Unknown provider: ${providerId}`);
  }

  getApiKey(providerId) {
    if (this.providers[providerId]) {
      return this.providers[providerId].getApiKey();
    }
    return null;
  }

  async testConnection(providerId) {
    if (this.providers[providerId]) {
      return await this.providers[providerId].testConnection();
    }
    throw new Error(`Unknown provider: ${providerId}`);
  }

  async sendChatMessage(providerId, message, context = {}) {
    if (this.providers[providerId]) {
      return await this.providers[providerId].sendChatMessage(message, context);
    }
    throw new Error(`Unknown provider: ${providerId}`);
  }

  async getCodeCompletion(providerId, code, language, position) {
    if (this.providers[providerId]) {
      return await this.providers[providerId].getCodeCompletion(code, language, position);
    }
    throw new Error(`Unknown provider: ${providerId}`);
  }
}

class BaseProvider {
  constructor(store, name, description) {
    this.store = store;
    this.name = name;
    this.description = description;
  }

  getApiKey() {
    return this.store.get(`apiKey.${this.constructor.name.toLowerCase()}`, '');
  }

  setApiKey(apiKey) {
    this.store.set(`apiKey.${this.constructor.name.toLowerCase()}`, apiKey);
    return true;
  }

  isConfigured() {
    return !!this.getApiKey();
  }

  async testConnection() {
    throw new Error('testConnection not implemented');
  }

  async sendChatMessage(message, context) {
    throw new Error('sendChatMessage not implemented');
  }

  async getCodeCompletion(code, language, position) {
    throw new Error('getCodeCompletion not implemented');
  }
}

class OpenAIProvider extends BaseProvider {
  constructor(store) {
    super(store, 'OpenAI', 'ChatGPT and GPT-4 models');
    this.client = null;
  }

  getApiKey() {
    return this.store.get('apiKey.openai', '');
  }

  setApiKey(apiKey) {
    this.store.set('apiKey.openai', apiKey);
    if (apiKey) {
      this.client = new OpenAI({ apiKey });
    }
    return true;
  }

  async testConnection() {
    if (!this.client) {
      throw new Error('OpenAI client not initialized');
    }

    try {
      const response = await this.client.models.list();
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  async sendChatMessage(message, context = {}) {
    if (!this.client) {
      throw new Error('OpenAI client not initialized');
    }

    try {
      const messages = [
        {
          role: 'system',
          content: 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.'
        }
      ];

      if (context.code) {
        messages.push({
          role: 'user',
          content: `Here's the current code:\n\`\`\`${context.language || 'text'}\n${context.code}\n\`\`\`\n\n${message}`
        });
      } else {
        messages.push({ role: 'user', content: message });
      }

      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages,
        max_tokens: 2000,
        temperature: 0.7
      });

      return {
        success: true,
        content: response.choices[0].message.content,
        usage: response.usage
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getCodeCompletion(code, language, position) {
    if (!this.client) {
      throw new Error('OpenAI client not initialized');
    }

    try {
      const prompt = `Complete the following ${language} code. Only return the completion, no explanations:\n\n${code}`;
      
      const response = await this.client.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a code completion assistant. Return only the code completion without explanations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.3
      });

      return {
        success: true,
        completion: response.choices[0].message.content,
        usage: response.usage
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

class GrokProvider extends BaseProvider {
  constructor(store) {
    super(store, 'Grok', 'xAI Grok model');
  }

  getApiKey() {
    return this.store.get('apiKey.grok', '');
  }

  setApiKey(apiKey) {
    this.store.set('apiKey.grok', apiKey);
    return true;
  }

  async testConnection() {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('Grok API key not set');
    }

    try {
      const response = await axios.post('https://api.x.ai/v1/chat/completions', {
        model: 'grok-beta',
        messages: [{ role: 'user', content: 'Hello' }],
        max_tokens: 10
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return { success: false, message: error.response?.data?.error?.message || error.message };
    }
  }

  async sendChatMessage(message, context = {}) {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('Grok API key not set');
    }

    try {
      const messages = [
        {
          role: 'system',
          content: 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.'
        }
      ];

      if (context.code) {
        messages.push({
          role: 'user',
          content: `Here's the current code:\n\`\`\`${context.language || 'text'}\n${context.code}\n\`\`\`\n\n${message}`
        });
      } else {
        messages.push({ role: 'user', content: message });
      }

      const response = await axios.post('https://api.x.ai/v1/chat/completions', {
        model: 'grok-beta',
        messages,
        max_tokens: 2000,
        temperature: 0.7
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        success: true,
        content: response.data.choices[0].message.content,
        usage: response.data.usage
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  async getCodeCompletion(code, language, position) {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new Error('Grok API key not set');
    }

    try {
      const prompt = `Complete the following ${language} code. Only return the completion, no explanations:\n\n${code}`;
      
      const response = await axios.post('https://api.x.ai/v1/chat/completions', {
        model: 'grok-beta',
        messages: [
          {
            role: 'system',
            content: 'You are a code completion assistant. Return only the code completion without explanations.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 500,
        temperature: 0.3
      }, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      return {
        success: true,
        completion: response.data.choices[0].message.content,
        usage: response.data.usage
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }
}

class GeminiProvider extends BaseProvider {
  constructor(store) {
    super(store, 'Gemini', 'Google Gemini models');
    this.client = null;
  }

  getApiKey() {
    return this.store.get('apiKey.gemini', '');
  }

  setApiKey(apiKey) {
    this.store.set('apiKey.gemini', apiKey);
    if (apiKey) {
      this.client = new GoogleGenerativeAI(apiKey);
    }
    return true;
  }

  async testConnection() {
    if (!this.client) {
      throw new Error('Gemini client not initialized');
    }

    try {
      const model = this.client.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent('Hello');
      return { success: true, message: 'Connection successful' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  }

  async sendChatMessage(message, context = {}) {
    if (!this.client) {
      throw new Error('Gemini client not initialized');
    }

    try {
      const model = this.client.getGenerativeModel({ model: 'gemini-pro' });
      
      let prompt = 'You are a helpful coding assistant. Provide clear, concise, and accurate responses.\n\n';
      
      if (context.code) {
        prompt += `Here's the current code:\n\`\`\`${context.language || 'text'}\n${context.code}\n\`\`\`\n\n`;
      }
      
      prompt += message;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      return {
        success: true,
        content: text,
        usage: {
          prompt_tokens: prompt.length,
          completion_tokens: text.length,
          total_tokens: prompt.length + text.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getCodeCompletion(code, language, position) {
    if (!this.client) {
      throw new Error('Gemini client not initialized');
    }

    try {
      const model = this.client.getGenerativeModel({ model: 'gemini-pro' });
      const prompt = `Complete the following ${language} code. Only return the completion, no explanations:\n\n${code}`;
      
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const completion = response.text();

      return {
        success: true,
        completion,
        usage: {
          prompt_tokens: prompt.length,
          completion_tokens: completion.length,
          total_tokens: prompt.length + completion.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = { AIProviderManager };
