/**
 * 渲染进程API桥接
 * 封装IPC调用
 */

const { ipcRenderer } = window.require('electron');

export const api = {
  // AI相关
  ai: {
    generate: (prompt: string, options?: any, provider?: string): Promise<string> => {
      return ipcRenderer.invoke('ai:generate', prompt, options, provider);
    },
  },

  // 配置相关
  config: {
    get: (): Promise<any> => {
      return ipcRenderer.invoke('config:get');
    },
    save: (config: any): Promise<boolean> => {
      return ipcRenderer.invoke('config:save', config);
    },
  },

  // 信源管理
  source: {
    create: (params: any): Promise<any> => {
      return ipcRenderer.invoke('source:create', params);
    },
    getById: (id: number): Promise<any> => {
      return ipcRenderer.invoke('source:getById', id);
    },
    getByProject: (projectId: number): Promise<any[]> => {
      return ipcRenderer.invoke('source:getByProject', projectId);
    },
    update: (params: any): Promise<boolean> => {
      return ipcRenderer.invoke('source:update', params);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('source:delete', id);
    },
    search: (projectId: number, keyword: string): Promise<any[]> => {
      return ipcRenderer.invoke('source:search', projectId, keyword);
    },
  },

  // 选题管理
  topic: {
    create: (params: any): Promise<any> => {
      return ipcRenderer.invoke('topic:create', params);
    },
    getById: (id: number): Promise<any> => {
      return ipcRenderer.invoke('topic:getById', id);
    },
    getByProject: (projectId: number): Promise<any[]> => {
      return ipcRenderer.invoke('topic:getByProject', projectId);
    },
    update: (params: any): Promise<boolean> => {
      return ipcRenderer.invoke('topic:update', params);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('topic:delete', id);
    },
    link: (sourceId: number, topicId: number): Promise<boolean> => {
      return ipcRenderer.invoke('topic:link', sourceId, topicId);
    },
    unlink: (sourceId: number, topicId: number): Promise<boolean> => {
      return ipcRenderer.invoke('topic:unlink', sourceId, topicId);
    },
    getSources: (topicId: number): Promise<any[]> => {
      return ipcRenderer.invoke('topic:getSources', topicId);
    },
    getTopics: (sourceId: number): Promise<any[]> => {
      return ipcRenderer.invoke('topic:getTopics', sourceId);
    },
    brainstorm: (options: any): Promise<any[]> => {
      return ipcRenderer.invoke('topic:brainstorm', options);
    },
    brainstormAndCreate: (projectId: number, options: any, position?: any): Promise<number[]> => {
      return ipcRenderer.invoke('topic:brainstormAndCreate', projectId, options, position);
    },
  },

  // 初稿管理
  draft: {
    create: (params: any): Promise<any> => {
      return ipcRenderer.invoke('draft:create', params);
    },
    getById: (id: number): Promise<any> => {
      return ipcRenderer.invoke('draft:getById', id);
    },
    getByTopic: (topicId: number): Promise<any[]> => {
      return ipcRenderer.invoke('draft:getByTopic', topicId);
    },
    getByProject: (projectId: number): Promise<any[]> => {
      return ipcRenderer.invoke('draft:getByProject', projectId);
    },
    update: (params: any): Promise<boolean> => {
      return ipcRenderer.invoke('draft:update', params);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('draft:delete', id);
    },
    getVersions: (draftId: number): Promise<any[]> => {
      return ipcRenderer.invoke('draft:getVersions', draftId);
    },
    getVersion: (draftId: number, versionNumber: number): Promise<any> => {
      return ipcRenderer.invoke('draft:getVersion', draftId, versionNumber);
    },
    revert: (draftId: number, versionNumber: number): Promise<boolean> => {
      return ipcRenderer.invoke('draft:revert', draftId, versionNumber);
    },
    generate: (options: any): Promise<string> => {
      return ipcRenderer.invoke('draft:generate', options);
    },
    generateAndCreate: (options: any, position?: any): Promise<number> => {
      return ipcRenderer.invoke('draft:generateAndCreate', options, position);
    },
  },

  // 成文管理
  article: {
    create: (params: any): Promise<any> => {
      return ipcRenderer.invoke('article:create', params);
    },
    getById: (id: number): Promise<any> => {
      return ipcRenderer.invoke('article:getById', id);
    },
    getByProject: (projectId: number): Promise<any[]> => {
      return ipcRenderer.invoke('article:getByProject', projectId);
    },
    update: (params: any): Promise<boolean> => {
      return ipcRenderer.invoke('article:update', params);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('article:delete', id);
    },
  },

  // 关系管理
  relations: {
    getSourceTopicRelations: (projectId: number): Promise<any[]> => {
      return ipcRenderer.invoke('relations:getSourceTopicRelations', projectId);
    },
  },

  // 发布数据管理
  publishData: {
    create: (params: any): Promise<any> => {
      return ipcRenderer.invoke('publishData:create', params);
    },
    getByArticle: (articleId: number): Promise<any[]> => {
      return ipcRenderer.invoke('publishData:getByArticle', articleId);
    },
    get24h: (articleId: number): Promise<any> => {
      return ipcRenderer.invoke('publishData:get24h', articleId);
    },
    getLatest: (articleId: number): Promise<any> => {
      return ipcRenderer.invoke('publishData:getLatest', articleId);
    },
    update: (id: number, params: any): Promise<boolean> => {
      return ipcRenderer.invoke('publishData:update', id, params);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('publishData:delete', id);
    },
  },

  // AI诊断
  diagnosis: {
    generate: (articleId: number): Promise<any> => {
      return ipcRenderer.invoke('diagnosis:generate', articleId);
    },
  },

  // 提示词管理
  prompts: {
    create: (template: any): Promise<any> => {
      return ipcRenderer.invoke('prompts:create', template);
    },
    getAll: (): Promise<any[]> => {
      return ipcRenderer.invoke('prompts:getAll');
    },
    getByDomain: (domain: string, subtype?: string): Promise<any[]> => {
      return ipcRenderer.invoke('prompts:getByDomain', domain, subtype);
    },
    getById: (id: number): Promise<any> => {
      return ipcRenderer.invoke('prompts:getById', id);
    },
    update: (id: number, updates: any): Promise<boolean> => {
      return ipcRenderer.invoke('prompts:update', id, updates);
    },
    delete: (id: number): Promise<boolean> => {
      return ipcRenderer.invoke('prompts:delete', id);
    },
    getAllDomains: (): Promise<any[]> => {
      return ipcRenderer.invoke('prompts:getAllDomains');
    },
    generateFromArticle: (articleId: number): Promise<{ prompt: string; name: string; suggestion: string }> => {
      return ipcRenderer.invoke('prompts:generateFromArticle', articleId);
    },
    createOptimized: (articleId: number, domain: string, subtype?: string): Promise<number> => {
      return ipcRenderer.invoke('prompts:createOptimized', articleId, domain, subtype);
    },
    getSuitableArticles: (): Promise<any[]> => {
      return ipcRenderer.invoke('prompts:getSuitableArticles');
    },
    export: (templateId: number): Promise<string> => {
      return ipcRenderer.invoke('prompts:export', templateId);
    },
    exportMultiple: (templateIds: number[]): Promise<string> => {
      return ipcRenderer.invoke('prompts:exportMultiple', templateIds);
    },
    exportAll: (): Promise<string> => {
      return ipcRenderer.invoke('prompts:exportAll');
    },
    import: (): Promise<{ imported: number; skipped: number; renamed: number }> => {
      return ipcRenderer.invoke('prompts:import');
    },
  },

  // 效果分析
  analysis: {
    getAllPerformance: (): Promise<any[]> => {
      return ipcRenderer.invoke('analysis:getAllPerformance');
    },
    generateReport: (): Promise<string> => {
      return ipcRenderer.invoke('analysis:generateReport');
    },
  },
};
