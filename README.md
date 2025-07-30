# RAG问答系统前端

基于Vite3和Vue3的RAG问答系统前端，支持文本和图片输入，具有现代化UI设计。

## 功能特点

- 基于Vue3和Element Plus构建
- 支持文本问答
- 支持图片上传和分析
- 响应式设计，适配桌面和移动设备
- 支持深色/浅色主题切换
- Markdown格式渲染
- 实时聊天交互

## 技术栈

- Vue 3 (Composition API)
- TypeScript
- Vite 3
- Element Plus UI库
- Sass预处理器

## 启动项目

1. 安装依赖
   ```bash
   npm install
   ```

2. 启动开发服务器
   ```bash
   npm run dev
   ```

3. 构建生产版本
   ```bash
   npm run build
   ```

## API接口

前端通过以下API与后端通信：

- `GET /api/health` - 健康检查
- `POST /api/query` - 提交问题获取回答
- `POST /api/upload` - 上传图片

## 项目结构

```
├── src
│   ├── api         # API服务接口
│   ├── assets      # 静态资源
│   ├── components  # 组件
│   │   └── chat    # 聊天相关组件
│   ├── styles      # 全局样式
│   ├── types       # 类型定义
│   ├── utils       # 工具函数
│   ├── views       # 页面视图
│   ├── App.vue     # 主应用组件
│   └── main.ts     # 应用入口
├── public          # 公共静态资源
└── index.html      # HTML模板
```

## 注意事项

- 后端需要先启动，默认服务地址为：`http://localhost:5000`
- 上传图片大小限制为5MB
- 支持JPG、PNG、GIF和BMP格式的图片
