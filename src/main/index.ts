/**
 * Electron 主进程入口
 */

import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { initDatabase, closeDatabase } from '../modules/database';
import { initializeDefaultPrompts } from './prompt-init';
import { initializeDefaultProject } from './project-init';
import { loadConfig, saveConfig, getConfig } from '../modules/config';
import { aiService } from '../modules/ai/service';
import {
  createSource,
  getSourceById,
  getSourcesByProject,
  updateSource,
  deleteSource,
  searchSources,
} from '../modules/sources';
import {
  createTopic,
  getTopicById,
  getTopicsByProject,
  updateTopic,
  deleteTopic,
  linkSourceToTopic,
  unlinkSourceFromTopic,
  getTopicSources,
  getSourceTopics,
} from '../modules/topics';
import { brainstorm, brainstormAndCreate } from '../modules/topics/brainstorm';
import {
  createDraft,
  getDraftById,
  getDraftsByTopic,
  getDraftsByProject,
  updateDraft,
  deleteDraft,
  getDraftVersions,
  getDraftVersion,
  revertToVersion,
} from '../modules/drafts';
import { generateDraft, generateAndCreateDraft } from '../modules/drafts/generate';
import { exportToMarkdown, exportToHTML, exportToPDF } from '../modules/export';
import {
  createArticle,
  getArticleById,
  getArticlesByProject,
  updateArticle,
  deleteArticle,
} from '../modules/articles';
import { getAllRelations } from '../modules/relations';
import {
  createPublishData,
  getPublishDataByArticle,
  get24hPublishData,
  getLatestPublishData,
  updatePublishData,
  deletePublishData,
} from '../modules/publish';
import { generateDiagnosis } from '../modules/diagnosis';
import {
  createPromptTemplate,
  getAllPromptTemplates,
  getPromptTemplatesByDomain,
  getPromptTemplateById,
  updatePromptTemplate,
  deletePromptTemplate,
  getAllDomains,
} from '../modules/prompts';
import {
  generatePromptFromArticle,
  createOptimizedPrompt,
  getSuitableArticles,
} from '../modules/prompts/generate';
import {
  exportPromptTemplate,
  exportPromptTemplates,
  exportAllPromptTemplates,
  importPromptPackage,
} from '../modules/prompts/import-export';
import { getAllArticlePerformance, generateAnalysisReport } from '../modules/analysis';

let mainWindow: BrowserWindow | null = null;

// 开发环境判断 (使用app.isPackaged作为备用判断，因为Windows下set命令可能不生效)
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
      webSecurity: false,
    },
  });

  // 加载页面
  if (isDev) {
    // 直接连接到固定端口5173
    try {
      await mainWindow.loadURL('http://localhost:5173');
      console.log('✓ 已连接到Vite服务器: http://localhost:5173');
    } catch (e) {
      console.error('❌ 无法连接到Vite服务器，请确保npm run dev正在运行于端口5173');
      console.error('错误信息:', e);
    }
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// 初始化AI服务
function initAIService() {
  const config = getConfig();

  // 使用新的ai配置格式
  if (config.ai) {
    Object.entries(config.ai).forEach(([providerName, providerConfig]: [string, any]) => {
      if (providerConfig && providerConfig.apiKey) {
        // 解密API Key
        const { decryptApiKey } = require('../modules/config');
        const decryptedKey = decryptApiKey(providerConfig.apiKey);

        try {
          aiService.registerProvider(providerName, {
            provider: providerConfig.provider,
            model: providerConfig.model,
            apiKey: decryptedKey,
            baseUrl: providerConfig.baseUrl,
          });
        } catch (error) {
          console.warn(`注册AI提供商失败: ${providerName}`, error);
        }
      }
    });
  }

  // 兼容旧版本的models配置
  if (config.models?.generation) {
    try {
      aiService.registerProvider('generation', {
        provider: config.models.generation.provider,
        model: config.models.generation.model,
        apiKey: config.models.generation.apiKey,
      });
    } catch (error) {
      console.warn('注册旧版生成模型失败:', error);
    }
  }

  if (config.models?.evaluation) {
    config.models.evaluation.forEach((model: any, index: number) => {
      if (model.enabled) {
        try {
          aiService.registerProvider(`evaluation_${index}`, {
            provider: model.provider,
            model: model.model,
            apiKey: model.apiKey,
          });
        } catch (error) {
          console.warn(`注册旧版评估模型失败: evaluation_${index}`, error);
        }
      }
    });
  }

  console.log('✓ AI服务已初始化');
}

// 设置IPC通信
function setupIPC() {
  // AI生成
  ipcMain.handle('ai:generate', async (event, prompt, options, provider) => {
    try {
      return await aiService.generate(prompt, options, provider);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 获取配置
  ipcMain.handle('config:get', () => {
    return getConfig();
  });

  // 保存配置
  ipcMain.handle('config:save', (event, config) => {
    saveConfig(config);
    return true;
  });

  // API密钥管理
  ipcMain.handle('config:setApiKey', async (event, params) => {
    try {
      const { setApiKey } = require('../modules/config/api-management');
      setApiKey(params);
      return { success: true };
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('config:getDecrypted', async (event, provider) => {
    try {
      const { getDecryptedConfig } = require('../modules/config/api-management');
      return getDecryptedConfig(provider);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('config:testConnection', async (event, provider) => {
    try {
      const { testConnection } = require('../modules/config/api-management');
      return await testConnection(provider);
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  });

  ipcMain.handle('config:detectOllamaModels', async (event, baseUrl) => {
    try {
      const { detectOllamaModels } = require('../modules/config/api-management');
      return await detectOllamaModels(baseUrl);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 信源管理
  ipcMain.handle('source:create', (event, params) => {
    try {
      return createSource(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('source:getById', (event, id) => {
    return getSourceById(id);
  });

  ipcMain.handle('source:getByProject', (event, projectId) => {
    return getSourcesByProject(projectId);
  });

  ipcMain.handle('source:update', (event, params) => {
    try {
      return updateSource(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('source:delete', (event, id) => {
    try {
      return deleteSource(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('source:search', (event, projectId, keyword) => {
    return searchSources(projectId, keyword);
  });

  // 选题管理
  ipcMain.handle('topic:create', (event, params) => {
    try {
      return createTopic(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:getById', (event, id) => {
    return getTopicById(id);
  });

  ipcMain.handle('topic:getByProject', (event, projectId) => {
    return getTopicsByProject(projectId);
  });

  ipcMain.handle('topic:update', (event, params) => {
    try {
      return updateTopic(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:delete', (event, id) => {
    try {
      return deleteTopic(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:link', (event, sourceId, topicId) => {
    try {
      linkSourceToTopic(sourceId, topicId);
      return true;
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:unlink', (event, sourceId, topicId) => {
    try {
      return unlinkSourceFromTopic(sourceId, topicId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:getSources', (event, topicId) => {
    return getTopicSources(topicId);
  });

  ipcMain.handle('topic:getTopics', (event, sourceId) => {
    return getSourceTopics(sourceId);
  });

  // 头脑风暴
  ipcMain.handle('topic:brainstorm', async (event, options) => {
    try {
      return await brainstorm(options);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('topic:brainstormAndCreate', async (event, projectId, options, position) => {
    try {
      return await brainstormAndCreate(projectId, options, position);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 初稿管理
  ipcMain.handle('draft:create', (event, params) => {
    try {
      return createDraft(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('draft:getById', (event, id) => {
    return getDraftById(id);
  });

  ipcMain.handle('draft:getByTopic', (event, topicId) => {
    return getDraftsByTopic(topicId);
  });

  ipcMain.handle('draft:getByProject', (event, projectId) => {
    return getDraftsByProject(projectId);
  });

  ipcMain.handle('draft:update', (event, params) => {
    try {
      return updateDraft(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('draft:delete', (event, id) => {
    try {
      return deleteDraft(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('draft:getVersions', (event, draftId) => {
    return getDraftVersions(draftId);
  });

  ipcMain.handle('draft:getVersion', (event, draftId, versionNumber) => {
    return getDraftVersion(draftId, versionNumber);
  });

  ipcMain.handle('draft:revert', (event, draftId, versionNumber) => {
    try {
      return revertToVersion(draftId, versionNumber);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 初稿生成
  ipcMain.handle('draft:generate', async (event, options) => {
    try {
      return await generateDraft(options);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('draft:generateAndCreate', async (event, options, position) => {
    try {
      return await generateAndCreateDraft(options, position);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 导出功能
  ipcMain.handle('export:markdown', async (event, options) => {
    try {
      return await exportToMarkdown(options);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('export:html', async (event, options) => {
    try {
      return await exportToHTML(options);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('export:pdf', async (event, options) => {
    try {
      return await exportToPDF(options);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 成文管理
  ipcMain.handle('article:create', (event, params) => {
    try {
      return createArticle(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('article:getById', (event, id) => {
    return getArticleById(id);
  });

  ipcMain.handle('article:getByProject', (event, projectId) => {
    return getArticlesByProject(projectId);
  });

  ipcMain.handle('article:update', (event, params) => {
    try {
      return updateArticle(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('article:delete', (event, id) => {
    try {
      return deleteArticle(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 关系管理
  ipcMain.handle('relations:getSourceTopicRelations', (event, projectId) => {
    try {
      return getAllRelations(projectId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 发布数据管理
  ipcMain.handle('publishData:create', (event, params) => {
    try {
      return createPublishData(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('publishData:getByArticle', (event, articleId) => {
    try {
      return getPublishDataByArticle(articleId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('publishData:get24h', (event, articleId) => {
    try {
      return get24hPublishData(articleId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('publishData:getLatest', (event, articleId) => {
    try {
      return getLatestPublishData(articleId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('publishData:update', (event, id, params) => {
    try {
      return updatePublishData(id, params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('publishData:delete', (event, id) => {
    try {
      return deletePublishData(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // AI诊断
  ipcMain.handle('diagnosis:generate', async (event, articleId) => {
    try {
      return await generateDiagnosis(articleId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 提示词管理
  ipcMain.handle('prompts:create', (event, template) => {
    try {
      return createPromptTemplate(template);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:getAll', () => {
    try {
      return getAllPromptTemplates();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:getByDomain', (event, domain, subtype) => {
    try {
      return getPromptTemplatesByDomain(domain, subtype);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:getById', (event, id) => {
    try {
      return getPromptTemplateById(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:update', (event, id, updates) => {
    try {
      return updatePromptTemplate(id, updates);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:delete', (event, id) => {
    try {
      return deletePromptTemplate(id);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:getAllDomains', () => {
    try {
      return getAllDomains();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 提示词生成
  ipcMain.handle('prompts:generateFromArticle', async (event, articleId) => {
    try {
      return await generatePromptFromArticle(articleId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:createOptimized', async (event, articleId, domain, subtype) => {
    try {
      return await createOptimizedPrompt(articleId, domain, subtype);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:getSuitableArticles', () => {
    try {
      return getSuitableArticles();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 提示词导入导出
  ipcMain.handle('prompts:export', async (event, templateId) => {
    try {
      return await exportPromptTemplate(templateId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:exportMultiple', async (event, templateIds) => {
    try {
      return await exportPromptTemplates(templateIds);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:exportAll', async () => {
    try {
      return await exportAllPromptTemplates();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:import', async () => {
    try {
      return await importPromptPackage();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('prompts:abTest', async (event, params) => {
    try {
      const { performABTest } = require('../modules/prompts/abtest');
      return await performABTest(params);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 效果分析
  ipcMain.handle('analysis:getAllPerformance', () => {
    try {
      return getAllArticlePerformance();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('analysis:generateReport', async () => {
    try {
      return await generateAnalysisReport();
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  // 多模型评估
  ipcMain.handle('evaluation:multiModel', async (event, params) => {
    try {
      const { multiModelEvaluate } = require('../modules/evaluation');
      return await multiModelEvaluate(params.draftId, params.models);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('evaluation:single', async (event, params) => {
    try {
      const { evaluateDraftWithModel } = require('../modules/evaluation');
      return await evaluateDraftWithModel(
        params.draftId,
        params.modelProvider,
        params.modelName
      );
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('evaluation:getHistory', (event, draftId) => {
    try {
      const { getEvaluationHistory } = require('../modules/evaluation');
      return getEvaluationHistory(draftId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });

  ipcMain.handle('evaluation:getLatest', (event, draftId) => {
    try {
      const { getLatestEvaluation } = require('../modules/evaluation');
      return getLatestEvaluation(draftId);
    } catch (error: any) {
      throw new Error(error.message);
    }
  });
}

// 应用启动
app.whenReady().then(async () => {
  console.log('🚀 应用启动中...');

  // 初始化数据库
  initDatabase();

  // 初始化默认项目
  initializeDefaultProject();

  // 加载配置
  loadConfig();

  // 初始化默认提示词
  await initializeDefaultPrompts();

  // 初始化AI服务
  initAIService();

  // 设置IPC通信
  setupIPC();

  // 创建窗口
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// 所有窗口关闭时退出
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    closeDatabase();
    app.quit();
  }
});

// 应用退出前清理
app.on('before-quit', () => {
  closeDatabase();
});
