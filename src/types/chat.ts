// 消息类型枚举
export enum MessageType {
  USER = 'user',
  AI = 'ai',
  SYSTEM = 'system'
}

// 图片信息
export interface ImageInfo {
  url: string;
  base64?: string;
  filename: string;
}

// 模型信息
export interface ModelsInfo {
  vision?: string;
  language?: string;
}

// 消息对象
export interface Message {
  id: string;
  type: MessageType;
  content: string;
  timestamp: number;
  loading?: boolean;
  error?: string;
  image?: ImageInfo;
  models?: ModelsInfo; // 使用的模型信息
}

// 聊天会话
export interface ChatSession {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

// 创建用户消息
export const createUserMessage = (content: string, image?: ImageInfo): Message => {
  return {
    id: Date.now().toString(),
    type: MessageType.USER,
    content,
    timestamp: Date.now(),
    image
  };
};

// 创建AI消息
export const createAIMessage = (content: string, loading = false, models?: ModelsInfo): Message => {
  return {
    id: Date.now().toString(),
    type: MessageType.AI,
    content,
    timestamp: Date.now(),
    loading,
    models
  };
};

// 创建系统消息
export const createSystemMessage = (content: string): Message => {
  return {
    id: Date.now().toString(),
    type: MessageType.SYSTEM,
    content,
    timestamp: Date.now()
  };
}; 