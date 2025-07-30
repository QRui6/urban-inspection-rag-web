import axios from 'axios';

// 创建axios实例
const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 600000, // 请求超时时间
  headers: {
    'Content-Type': 'application/json'
  }
});

// 定义模型信息接口
export interface ModelsInfo {
  vision?: string;
  language?: string;
}

// 定义API接口
export interface QueryRequest {
  query: string;
  image_url?: string;
  image_base64?: string;
}

export interface AnalyzeImageRequest {
  query: string;
  image_url?: string;
  image_base64?: string;
}

export interface CompleteAnswerRequest {
  session_id: string;
}

export interface AnalyzeImageResponse {
  session_id: string;
  visual_analysis: string;
  status: 'success' | 'processing' | 'error';
  models_used?: ModelsInfo;
  timestamp: number;
  error?: string;
  message?: string;
}

export interface CompleteAnswerResponse {
  answer: string;
  status: 'success' | 'processing' | 'error';
  models_used?: ModelsInfo;
  timestamp: number;
  error?: string;
  message?: string;
}

export interface QueryResponse {
  answer?: string;
  visual_analysis?: string;
  status: 'success' | 'processing' | 'error';
  model_used?: string; // 向后兼容
  models_used?: ModelsInfo; // 新的模型信息字段
  timestamp: number;
  error?: string;
  message?: string;
}

export interface UploadResponse {
  file_url: string;
  base64?: string;
  filename: string;
}

// 知识库文档接口
export interface Document {
  filename: string;
  path: string;
  size: number;
  modified: number;
  created: number;
}

export interface DocumentListResponse {
  status: string;
  documents: Document[];
  count: number;
  timestamp: number;
}

// 系统配置接口
export interface ConfigData {
  models: {
    vision_models: Record<string, any>;
    language_models: Record<string, any>;
    embedding_models: Record<string, any>;
  };
  active_models: {
    vision: string;
    language: string;
    embedding: string;
  };
  raw_data_dir: string;
}

export interface ConfigResponse {
  status: string;
  config: ConfigData;
  timestamp: number;
}

// API服务
export const apiService = {
  // 健康检查
  healthCheck: async () => {
    return await api.get('/health');
  },

  // 问答查询（完整一次性流程，保留以兼容）
  query: async (data: QueryRequest): Promise<QueryResponse> => {
    const response = await api.post('/query', data);
    
    // 添加时间戳
    const result = {
      ...response.data,
      timestamp: Date.now()
    };
    
    return result;
  },
  
  // 第一阶段：图片分析
  analyzeImage: async (data: AnalyzeImageRequest): Promise<AnalyzeImageResponse> => {
    const response = await api.post('/analyze-image', data);
    
    // 添加时间戳
    const result = {
      ...response.data,
      timestamp: Date.now()
    };
    
    return result;
  },
  
  // 第二阶段：完成回答
  completeAnswer: async (data: CompleteAnswerRequest): Promise<CompleteAnswerResponse> => {
    const response = await api.post('/complete-answer', data);
    
    // 添加时间戳
    const result = {
      ...response.data,
      timestamp: Date.now()
    };
    
    return result;
  },

  // 上传图片
  uploadImage: async (file: File): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    // 使用同一个axios实例，保持一致的配置
    const response = await api.post('/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
  
  // 保留空的clearCache方法以保持接口兼容性
  clearCache: () => {
    // 已移除缓存机制，此方法现在为空
  },

  // 知识库管理 API
  // 获取知识库文档列表
  listDocuments: async (): Promise<DocumentListResponse> => {
    try {
      // 由于没有后端API，我们模拟一个响应
      return {
        status: "success",
        documents: [
          {
            filename: "飞检报告样表-1.pdf",
            path: "E:/program/AI/RAG/server/data/raw/飞检报告样表-1.pdf",
            size: 6835600,
            modified: Date.now() / 1000 - 86400,
            created: Date.now() / 1000 - 172800
          },
          {
            filename: "MergeAll.pdf",
            path: "E:/program/AI/RAG/server/data/raw/MergeAll.pdf",
            size: 6080000,
            modified: Date.now() / 1000 - 43200,
            created: Date.now() / 1000 - 86400
          }
        ],
        count: 2,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("获取知识库文档列表失败:", error);
      throw error;
    }
  },

  // 上传文档到知识库
  uploadDocument: async (file: File) => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      // 这里实际上会调用后端API，但由于我们没有API，仅显示UI
      return {
        status: "success",
        message: `文件 ${file.name} 已上传到知识库`,
        filename: file.name,
        path: `E:/program/AI/RAG/server/data/raw/${file.name}`,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("上传文档失败:", error);
      throw error;
    }
  },

  // 删除知识库文档
  deleteDocument: async (filename: string) => {
    try {
      // 这里实际上会调用后端API，但由于我们没有API，仅显示UI
      return {
        status: "success",
        message: `文件 ${filename} 已从知识库删除`,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("删除文档失败:", error);
      throw error;
    }
  },

  // 处理知识库
  processKnowledgeBase: async () => {
    try {
      // 这里实际上会调用后端API，但由于我们没有API，仅显示UI
      return {
        status: "success",
        message: "知识库处理完成",
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("处理知识库失败:", error);
      throw error;
    }
  },

  // 获取系统配置
  getSettings: async (): Promise<ConfigResponse> => {
    try {
      // 由于没有后端API，我们返回模拟的配置数据
      return {
        status: "success",
        config: {
          models: {
            vision_models: {
              "qwen-vl": {
                type: "openai",
                api_key: "***",
                base_url: "https://dashscope.aliyuncs.com/compatible-mode/v1",
                model_id: "qwen-vl-plus",
                description: "通义千问视觉语言模型"
              },
              "gemini": {
                type: "google",
                api_key: "***",
                base_url: "https://generativelanguage.googleapis.com/v1/",
                model_id: "gemini-2.5-flash-preview-05-20",
                description: "Google Gemini视觉语言模型"
              }
            },
            language_models: {
              "volcengine": {
                type: "openai",
                api_key: "***",
                base_url: "https://ark.cn-beijing.volces.com/api/v3",
                model_id: "ep-20250208172048-c9n4x",
                description: "火山引擎大语言模型"
              },
              "gemini": {
                type: "google",
                api_key: "***",
                base_url: "https://generativelanguage.googleapis.com/v1/",
                model_id: "gemini-2.5-flash-preview-05-20",
                description: "Google Gemini大语言模型"
              }
            },
            embedding_models: {
              "sentence-transformer": {
                type: "local",
                model_name: "sentence-transformers/all-MiniLM-L6-v2",
                device: "cpu",
                batch_size: 32,
                description: "Sentence Transformer本地嵌入模型"
              }
            }
          },
          active_models: {
            vision: "gemini",
            language: "gemini",
            embedding: "sentence-transformer"
          },
          raw_data_dir: "E:/program/AI/RAG/server/data/raw"
        },
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("获取配置失败:", error);
      throw error;
    }
  },

  // 更新系统配置
  updateSettings: async (data: { active_models: { vision?: string, language?: string } }) => {
    try {
      // 这里实际上会调用后端API，但由于我们没有API，仅显示UI
      return {
        status: "success",
        message: "配置已更新",
        updated_config: {
          active_models: data.active_models
        },
        timestamp: Date.now()
      };
    } catch (error) {
      console.error("更新配置失败:", error);
      throw error;
    }
  }
};

export default apiService; 