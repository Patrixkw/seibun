/**
 * 设置页面组件
 */

import React, { useState, useEffect } from 'react';
const { ipcRenderer } = window.require('electron');
import './Settings.css';
import { PromptManagement } from './PromptManagement';

interface ProviderConfig {
  provider: string;
  apiKey?: string;
  baseUrl?: string;
  model?: string;
}

interface SettingsProps {
  onClose: () => void;
  theme?: 'light' | 'dark';
  onThemeChange?: (theme: 'light' | 'dark') => void;
}

interface ProviderInfo {
  value: string;
  label: string;
  defaultModel: string;
  needsBaseUrl?: boolean;
}

const Settings: React.FC<SettingsProps> = ({ onClose, theme = 'light', onThemeChange }) => {
  const [configs, setConfigs] = useState<Record<string, ProviderConfig>>({});
  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [editApiKey, setEditApiKey] = useState('');
  const [editBaseUrl, setEditBaseUrl] = useState('');
  const [editModel, setEditModel] = useState('');
  const [showApiKey, setShowApiKey] = useState<string | null>(null);
  const [ollamaModels, setOllamaModels] = useState<string[]>([]);
  const [showPromptManagement, setShowPromptManagement] = useState(false);
  const [activeTab, setActiveTab] = useState<'api' | 'prompts' | 'settings'>('api');

  const providers: ProviderInfo[] = [
    { value: 'openai', label: 'OpenAI', defaultModel: 'gpt-4' },
    { value: 'anthropic', label: 'Anthropic', defaultModel: 'claude-3-5-sonnet-20241022' },
    { value: 'deepseek', label: 'DeepSeek', defaultModel: 'deepseek-chat' },
    { value: 'zhipu', label: '智谱 GLM', defaultModel: 'glm-4' },
    { value: 'moonshot', label: 'Moonshot', defaultModel: 'moonshot-v1-8k' },
    { value: 'siliconflow', label: 'SiliconFlow', defaultModel: 'Qwen/Qwen2.5-7B-Instruct' },
    { value: 'ollama', label: 'Ollama (本地)', defaultModel: 'llama2', needsBaseUrl: true },
  ];

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const config = await ipcRenderer.invoke('config:get');
      if (config && config.ai) {
        // 获取解密后的配置用于显示
        const decryptedConfigs: Record<string, ProviderConfig> = {};
        for (const provider of Object.keys(config.ai)) {
          const decrypted = await ipcRenderer.invoke('config:getDecrypted', provider);
          if (decrypted) {
            decryptedConfigs[provider] = decrypted;
          }
        }
        setConfigs(decryptedConfigs);
      }
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  };

  const handleEdit = (provider: string) => {
    const config = configs[provider];
    const providerInfo = providers.find(p => p.value === provider);
    setEditingProvider(provider);
    setEditApiKey(config?.apiKey || '');
    setEditBaseUrl(config?.baseUrl || (provider === 'ollama' ? 'http://localhost:11434' : ''));
    setEditModel(config?.model || providerInfo?.defaultModel || '');
  };

  const handleSave = async (provider: string) => {
    try {
      await ipcRenderer.invoke('config:setApiKey', {
        provider,
        apiKey: editApiKey,
        baseUrl: editBaseUrl || undefined,
        model: editModel || undefined,
      });
      setEditingProvider(null);
      loadConfig();
    } catch (error) {
      console.error('保存失败:', error);
      alert('保存失败: ' + (error as Error).message);
    }
  };

  const handleCancel = () => {
    setEditingProvider(null);
    setEditApiKey('');
    setEditBaseUrl('');
    setEditModel('');
  };

  const handleTestConnection = async (provider: string) => {
    const config = configs[provider];
    if (!config || !config.apiKey) {
      alert('请先配置API密钥');
      return;
    }

    try {
      const result = await ipcRenderer.invoke('config:testConnection', provider);
      if (result.success) {
        alert('✅ ' + result.message);
      } else {
        alert('❌ ' + result.message);
      }
    } catch (error) {
      console.error('测试失败:', error);
      alert('测试失败: ' + (error as Error).message);
    }
  };

  const handleDetectOllamaModels = async () => {
    const baseUrl = editBaseUrl || 'http://localhost:11434';

    try {
      const models = await ipcRenderer.invoke('config:detectOllamaModels', baseUrl);
      if (models && models.length > 0) {
        setOllamaModels(models);
        alert(`检测到 ${models.length} 个模型:\n${models.join('\n')}`);
      } else {
        alert('未检测到任何模型');
      }
    } catch (error) {
      console.error('检测失败:', error);
      alert('检测失败: ' + (error as Error).message);
    }
  };

  const maskApiKey = (key: string) => {
    if (!key) return '';
    if (key.length <= 8) return '***';
    return key.substring(0, 6) + '...' + key.substring(key.length - 3);
  };

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>⚙️ 设置</h2>
          <button className="close-button" onClick={onClose}>
            ✕
          </button>
        </div>

        {/* Tab导航 */}
        <div className="settings-tabs">
          <button
            className={`tab-button ${activeTab === 'api' ? 'active' : ''}`}
            onClick={() => setActiveTab('api')}
          >
            🔑 API密钥
          </button>
          <button
            className={`tab-button ${activeTab === 'prompts' ? 'active' : ''}`}
            onClick={() => setActiveTab('prompts')}
          >
            🧪 提示词模板
          </button>
          <button
            className={`tab-button ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            🎨 界面设置
          </button>
        </div>

        <div className="settings-content">
          {/* API密钥管理 Tab */}
          {activeTab === 'api' && (
            <div className="provider-list">
            {providers.map((provider) => {
              const config = configs[provider.value];
              const isEditing = editingProvider === provider.value;
              const hasApiKey = config?.apiKey;

              return (
                <div key={provider.value} className="provider-item">
                  <div className="provider-header">
                    <h3>{provider.label}</h3>
                    {!isEditing && (
                      <div className="provider-actions">
                        {hasApiKey ? (
                          <>
                            <button className="button-small" onClick={() => handleEdit(provider.value)}>
                              编辑
                            </button>
                            {provider.value !== 'ollama' && (
                              <button
                                className="button-small"
                                onClick={() => handleTestConnection(provider.value)}
                              >
                                测试连接
                              </button>
                            )}
                          </>
                        ) : (
                          <button className="button-primary-small" onClick={() => handleEdit(provider.value)}>
                            添加配置
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!isEditing && hasApiKey && (
                    <div className="provider-config-display">
                      <div className="config-item">
                        <span className="config-label">API Key:</span>
                        <span className="config-value">
                          {showApiKey === provider.value ? config.apiKey : maskApiKey(config.apiKey || '')}
                        </span>
                        <button
                          className="button-tiny"
                          onClick={() => setShowApiKey(showApiKey === provider.value ? null : provider.value)}
                        >
                          {showApiKey === provider.value ? '隐藏' : '显示'}
                        </button>
                      </div>
                      {config.model && (
                        <div className="config-item">
                          <span className="config-label">模型:</span>
                          <span className="config-value">{config.model}</span>
                        </div>
                      )}
                      {config.baseUrl && (
                        <div className="config-item">
                          <span className="config-label">服务地址:</span>
                          <span className="config-value">{config.baseUrl}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {isEditing && (
                    <div className="provider-edit">
                      <div className="form-group">
                        <label>API Key</label>
                        <input
                          type="password"
                          value={editApiKey}
                          onChange={(e) => setEditApiKey(e.target.value)}
                          placeholder="输入API密钥"
                          autoFocus
                        />
                      </div>

                      <div className="form-group">
                        <label>模型ID</label>
                        <input
                          type="text"
                          value={editModel}
                          onChange={(e) => setEditModel(e.target.value)}
                          placeholder={`默认: ${provider.defaultModel}`}
                        />
                      </div>

                      <div className="form-group">
                        <label>服务地址（可选）</label>
                        <input
                          type="text"
                          value={editBaseUrl}
                          onChange={(e) => setEditBaseUrl(e.target.value)}
                          placeholder={provider.value === 'ollama' ? 'http://localhost:11434' : '自定义API地址'}
                        />
                      </div>

                      <div className="edit-actions">
                        <button className="button-primary" onClick={() => handleSave(provider.value)}>
                          保存
                        </button>
                        <button className="button-secondary" onClick={handleCancel}>
                          取消
                        </button>
                      </div>
                    </div>
                  )}

                  {provider.value === 'ollama' && config?.baseUrl && !isEditing && (
                    <div className="ollama-section">
                      <div className="form-group">
                        <label>服务地址</label>
                        <input type="text" value={config.baseUrl} disabled />
                      </div>
                      <button className="button-small" onClick={handleDetectOllamaModels}>
                        检测可用模型
                      </button>
                      {ollamaModels.length > 0 && (
                        <div className="detected-models">
                          {ollamaModels.map((model) => (
                            <div key={model} className="model-item">
                              ✓ 已检测到: {model}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            </div>
          )}

          {/* 提示词模板管理 Tab */}
          {activeTab === 'prompts' && (
            <div className="prompts-tab">
              <div className="tab-header">
                <h3>🧪 提示词模板管理</h3>
                <button
                  className="button-primary"
                  onClick={() => setShowPromptManagement(true)}
                >
                  管理提示词
                </button>
              </div>
              <div className="tab-description">
                创建、编辑和管理AI生成提示词模板。通过优化提示词提升内容质量和创作效率。
              </div>
            </div>
          )}

          {/* 界面设置 Tab */}
          {activeTab === 'settings' && (
            <div className="interface-settings">
              <div className="setting-group">
                <h3>🎨 界面主题</h3>
                <div className="theme-selector">
                  <button
                    className={`theme-option ${theme === 'light' ? 'active' : ''}`}
                    onClick={() => onThemeChange?.('light')}
                  >
                    ☀️ 明亮模式
                  </button>
                  <button
                    className={`theme-option ${theme === 'dark' ? 'active' : ''}`}
                    onClick={() => onThemeChange?.('dark')}
                  >
                    🌙 黑夜模式
                  </button>
                </div>
              </div>

              <div className="setting-group">
                <h3>🔄 轨迹流动配置</h3>
                <div className="setting-description">
                  配置支持多模型ID的轨迹流动功能，用于内容生成和评估。
                </div>
                <div className="model-ids-config">
                  <div className="form-group">
                    <label>主生成模型</label>
                    <select className="model-select">
                      <option value="">请选择主生成模型</option>
                      {Object.entries(configs)
                        .filter(([_, config]) => config.apiKey)
                        .map(([provider]) => (
                          <option key={provider} value={provider}>
                            {providers.find(p => p.value === provider)?.label}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>评估模型（可多选）</label>
                    <div className="checkbox-group">
                      {Object.entries(configs)
                        .filter(([_, config]) => config.apiKey)
                        .map(([provider]) => (
                          <label key={provider} className="checkbox-label">
                            <input type="checkbox" value={provider} />
                            {providers.find(p => p.value === provider)?.label}
                          </label>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

              </div>

      {/* 提示词管理对话框 */}
      {showPromptManagement && (
        <PromptManagement onClose={() => setShowPromptManagement(false)} />
      )}
    </div>
  );
};

export default Settings;
