<template>
  <div :class="['message-item', messageClass]">
    <div class="avatar">
      <el-avatar :icon="avatarIcon" :size="40" :class="messageClass" />
    </div>
    <div class="content">
      <div class="message-header">
        <span class="sender">{{ senderName }}</span>
        <span v-if="showModelsInfo" class="model-info">
          <el-tag size="small" effect="plain" v-if="message.models?.vision">视觉: {{ message.models.vision }}</el-tag>
          <el-tag size="small" effect="plain" v-if="message.models?.language">语言: {{ message.models.language }}</el-tag>
        </span>
        <span class="time">{{ formattedTime }}</span>
      </div>
      
      <!-- 消息内容显示逻辑修改 -->
      <div v-if="message.loading && !message.content" class="ai-thinking">
        <div class="ai-thinking-text">
          <span>思考中</span>
          <span class="dot-1">.</span>
          <span class="dot-2">.</span>
          <span class="dot-3">.</span>
        </div>
        <div class="ai-thinking-animation">
          <div class="ai-thinking-circle"></div>
          <div class="ai-thinking-circle"></div>
          <div class="ai-thinking-circle"></div>
          <div class="ai-thinking-circle"></div>
        </div>
      </div>
      <div v-else>
        <!-- 用户上传的图片 -->
        <div v-if="message.image" class="image-preview">
          <el-image :src="message.image.base64 || message.image.url" :alt="message.image.filename" fit="contain"
            :preview-src-list="[message.image.base64 || message.image.url]" />
        </div>
        
        <!-- 消息文本内容 -->
        <div class="message-text" :class="{'visual-analysis': isVisualAnalysis}" v-html="formattedContent"></div>
        
        <!-- 正在生成最终答案的提示 -->
        <div v-if="message.loading && message.content" class="generating-hint">
          <div class="ai-thinking-animation small">
            <div class="ai-thinking-circle"></div>
            <div class="ai-thinking-circle"></div>
            <div class="ai-thinking-circle"></div>
            <div class="ai-thinking-circle"></div>
          </div>
          <span>正在生成最终答案...</span>
        </div>
        
        <!-- 消息发送失败提示和重新发送按钮 -->
        <div v-if="message.error" class="error-message">
          <span class="error-text">{{ message.error }}</span>
          <el-button type="text" size="small" class="resend-btn" @click="handleResend">
            重新发送
          </el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import { User, Service, InfoFilled, Refresh } from '@element-plus/icons-vue'
import { Message, MessageType } from '../../types/chat'
import { formatTime } from '../../utils'
import { marked } from 'marked'

// 设置Markdown解析选项
marked.setOptions({
  breaks: true,
  gfm: true
})

const props = defineProps<{
  message: Message
}>()

const emit = defineEmits<{
  (e: 'resend', message: Message): void
}>()

const handleResend = () => {
  emit('resend', props.message)
}

// 检查是否为视觉分析结果
const isVisualAnalysis = computed(() => {
  return props.message.content?.startsWith('**视觉分析结果**') || false;
});

// 消息类型对应的CSS类
const messageClass = computed(() => {
  switch (props.message.type) {
    case MessageType.USER:
      return 'user-message'
    case MessageType.AI:
      return 'ai-message'
    case MessageType.SYSTEM:
      return 'system-message'
    default:
      return ''
  }
})

// 消息发送者名称
const senderName = computed(() => {
  switch (props.message.type) {
    case MessageType.USER:
      return '我'
    case MessageType.AI:
      return 'AI助手'
    case MessageType.SYSTEM:
      return '系统'
    default:
      return '未知'
  }
})

// 是否显示模型信息
const showModelsInfo = computed(() => {
  return props.message.type === MessageType.AI && 
         props.message.models && 
         (props.message.models.vision || props.message.models.language)
})

// 头像图标
const avatarIcon = computed(() => {
  switch (props.message.type) {
    case MessageType.USER:
      return User
    case MessageType.AI:
      return Service
    case MessageType.SYSTEM:
      return InfoFilled
    default:
      return User
  }
})

// 格式化时间
const formattedTime = computed(() => {
  return formatTime(props.message.timestamp)
})

// 优化formattedContent，处理图片路径、参考资料格式、强调部分内容
const formattedContent = computed(() => {
  if (!props.message.content) return '';
  
  try {
    // 处理图片路径
    let content = props.message.content;
    
    // 如果是视觉分析结果，移除标题
    if (isVisualAnalysis.value) {
      content = content.replace(/^\*\*视觉分析结果\*\*\s*\n+/, '');
    }
    
    // 完全移除图片标签
    content = content.replace(/!\[(.*?)\]\(((?:\/|\\|\w:|\.\.\/|\.\/|)(?:[^:\s]*?)(?:\/|\\)[^)]+)\)/g, '');
    
    // 删除"视觉模型分析图片"相关内容
    content = content.replace(/视觉模型分析图片：.*?\n/g, '');
    
    // 减少连续换行 - 更激进地减少换行
    //content = content.replace(/\n{2,}/g, '\n');
    
    // 美化参考资料格式 - 更紧凑的格式
    if (content.includes('参考资料')) {
      const parts = content.split('参考资料：');
      if (parts.length > 1) {
        const mainContent = parts[0].trim();
        let references = parts[1];
        
        // 提取参考资料列表
        const referenceLines = references.split('\n').filter((line: string) => line.trim());
        
        // 重构参考资料为简洁HTML结构
        const formattedReferences = `<div class="references-section"><h4>参考资料</h4><ol class="references-list">${referenceLines.map((line: string) => `<li>${line.trim()}</li>`).join('')}</ol></div>`;
        
        content = mainContent + '\n' + formattedReferences;
      }
    }
    
    // 1. 处理判断依据替换为隐患的判断依据（先处理标题中的）
    content = content.replace(/## 判断依据:/g, '## 隐患的判断依据:');
    
    // 2. 强调各种标题，添加换行和加粗
    content = content.replace(/## 隐患区域(.*?):/g, '<div class="break-before"></div><h3 class="section-title"><strong>隐患区域$1</strong></h3>');
    content = content.replace(/## 整改建议:/g, '<div class="break-before"></div><h3 class="section-title"><strong>整改建议</strong></h3>');
    content = content.replace(/## 隐患的判断依据:/g, '<div class="break-before"></div><h3 class="section-title"><strong>隐患的判断依据</strong></h3>');
    content = content.replace(/## 隐患描述:/g, '<div class="break-before"></div><h3 class="section-title"><strong>隐患描述</strong></h3>');
    
    // 3. 替换正文中的判断依据为隐患的判断依据
    content = content.replace(/([^<])判断依据([^<])/g, '$1隐患的判断依据$2');
    
    // 4. 标记所有已经存在的加粗内容，避免重复处理
    content = content.replace(/<strong/g, '<STRONG_TAG');
    content = content.replace(/<\/strong>/g, '</STRONG_TAG>');
    
    // 5. 处理需要加粗和换行的关键词
    [
      '隐患区域', 
      '整改建议', 
      '隐患的判断依据', 
      '隐患描述'
    ].forEach(keyword => {
      // 处理非行首的关键词（添加换行）
      const nonStartRegex = new RegExp(`([^\\n])${keyword}(?!<\/h3>|<\/STRONG_TAG>)`, 'g');
      //content = content.replace(nonStartRegex, `$1<div class="break-before"></div><strong>${keyword}</strong>`);
      
      // 处理行首的关键词（不需要额外换行）
      const startRegex = new RegExp(`\\n${keyword}(?!<\/h3>|<\/STRONG_TAG>)`, 'g');
      content = content.replace(startRegex, `\n<strong>${keyword}</strong>`);
      
      // 处理文档开头的关键词
      const beginRegex = new RegExp(`^${keyword}(?!<\/h3>|<\/STRONG_TAG>)`, 'g');
      content = content.replace(beginRegex, `<strong>${keyword}</strong>`);
    });
    
    // 6. 恢复原有的加粗标记
    content = content.replace(/<STRONG_TAG/g, '<strong');
    content = content.replace(/<\/STRONG_TAG>/g, '</strong>');
    
    // 视觉分析结果特殊处理
    if (isVisualAnalysis.value) {
      // 加强视觉分析中的关键词
      content = content.replace(/识别到([\u4e00-\u9fa5]+)/g, '识别到<strong>$1</strong>');
      content = content.replace(/(检测到[\u4e00-\u9fa5]+)/g, '<strong>$1</strong>');
      content = content.replace(/(存在[\u4e00-\u9fa5]+问题)/g, '<strong>$1</strong>');
    }
    
    // 将Markdown转换为HTML
    const parsedContent = marked.parse(content, { 
      breaks: false,
      gfm: true
    });
    
    if (typeof parsedContent !== 'string') {
      return content; // 如果转换结果不是字符串，直接返回原内容
    }
    
    // 移除HTML中多余的换行和空格
    const cleanedHtml = parsedContent
      // .replace(/>\n\s*</g, '><') // 移除标签之间的换行和空白
      .replace(/<p>\s*<\/p>/g, '') // 移除空段落
      .replace(/<p><br><\/p>/g, '') // 移除只有<br>的段落
      .replace(/<br>\s*<br>/g, '<br>') // 移除连续的<br>
      .replace(/\n{2,}/g, '\n') // 减少HTML中的连续换行
      .replace(/\s{2,}/g, ' '); // 减少连续空格
    console.log('cleanedHtml', cleanedHtml);
    return cleanedHtml;
  } catch (error) {
    console.error('Markdown解析错误:', error);
    return props.message.content;
  }
});

// 显示AI思考中的动画元素
const showThinking = computed(() => {
  return props.message.type === MessageType.AI && props.message.loading === true
})

const imagePreview = ref<HTMLImageElement | null>(null)

onMounted(() => {
  if (props.message.image && imagePreview.value) {
    imagePreview.value.onload = () => {
      // 处理图片加载完成后的逻辑
    }
  }
})
</script>

<style lang="scss" scoped>
.message-item {
  display: flex;
  padding: 8px 16px;
  margin-bottom: 0;
  transition: all 0.3s ease;
  align-items: flex-start;

  .avatar {
    flex-shrink: 0;
  }

  .content {
    max-width: 80%;

    .message-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;

      .sender {
        font-weight: 500;
        margin-right: 0.5rem;
      }

      .model-info {
        margin-right: auto;
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        
        .el-tag {
          margin-right: 0.3rem;
          font-size: 0.75rem;
        }
      }
      
      .time {
        font-size: 0.75rem;
        color: #909399;
        margin-left: 0.5rem;
      }
    }

    .image-preview {
      margin-bottom: 8px;
      border-radius: 6px;
      overflow: hidden;
      max-width: 150px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
      border: 1px solid #f0f0f0;

      img {
        max-width: 100%;
        max-height: 200px;
        object-fit: contain;
        display: block;
      }
    }

    .message-text {
      line-height: 2.5;
      // white-space: pre-wrap;
      word-break: break-word;
      padding: 10px 12px;
      border-radius: 10px;
      text-align: left;
      font-size: 16px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);

      // 视觉分析结果样式
      &.visual-analysis {
        background: linear-gradient(135deg, #f0f7ff 0%, #e6f4ff 100%);
        border-left: 4px solid #409eff;
        border-radius: 8px;
        position: relative;
        padding-top: 28px;
        padding-left: 16px;
        padding-right: 16px;
        padding-bottom: 16px;
        margin-top: 12px;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
        
        &::before {
          content: "🔍 视觉分析结果";
          position: relative;
          top: -14px;
          // left: 16px;
          background: linear-gradient(135deg, #409eff 0%, #66b1ff 100%);
          color: white;
          font-size: 13px;
          font-weight: 600;
          padding: 6px 12px;
          border-radius: 16px;
          box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
          z-index: 10;
          letter-spacing: 0.5px;
          border: 2px solid white;
        }
      }

      // 设置全局间距，使所有内容更紧凑
      :deep(*) {
        margin-bottom: 3px;
      }
      
      :deep(p) {
        margin-bottom: 4px;
        line-height: 1.8;
      }
      
      :deep(h1), :deep(h2), :deep(h3), :deep(h4), :deep(h5), :deep(h6) {
        margin-top: 6px;
        margin-bottom: 4px;
        line-height: 1.8;
      }

      :deep(ul), :deep(ol) {
        margin-top: 3px;
        margin-bottom: 3px;
        padding-left: 16px;
        
        li {
          margin-bottom: 1px;
          padding-bottom: 1px;
        }
      }

      :deep(.references-section) {
        margin-top: 8px;
        padding: 6px 10px;
        background-color: #f5f7fa;
        border-radius: 6px;
        border-left: 3px solid #dcdfe6;
        
        h4 {
          margin-top: 0;
          margin-bottom: 4px;
          color: #606266;
          font-size: 14px;
          font-weight: 600;
        }
        
        .references-list {
          margin: 0;
          padding-left: 18px;
          
          li {
            font-size: 13px;
            color: #606266;
            margin-bottom: 0;
            padding-bottom: 0;
            line-height: 1.3;
          }
        }
      }
      
      :deep(.section-title) {
        color: #333;
        border-bottom: 1px solid #ebeef5;
        padding-bottom: 4px;
        margin: 8px 0 6px 0;
        font-size: 15px;
        line-height: 1.2;
      }
      
      :deep(.break-before) {
        display: block;
        height: 0.5em;
        content: '';
        margin-top: 0.8em;
      }
      
      :deep(hr) {
        border: none;
        height: 1px;
        background-color: #ebeef5;
        margin: 8px 0;
      }
      
      // 关键词高亮样式
      :deep(.highlight) {
        font-weight: bold;
        padding: 0 2px;
        
        &.warning {
          padding: 0 4px;
        }
      }

      p {
        margin: 0 0 3px 0;
        line-height: 1.4;

        &:last-child {
          margin-bottom: 0;
        }
      }

      pre {
        background-color: #f6f8fa;
        border-radius: 6px;
        padding: 8px 10px;
        overflow-x: auto;
        margin: 4px 0;
        font-size: 13px;
        border: 1px solid #e1e4e8;
      }

      code {
        font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
        padding: 2px 4px;
        background-color: #f6f8fa;
        border-radius: 3px;
        font-size: 13px;
        color: #24292e;
      }

      ul, ol {
        padding-left: 16px;
        margin: 3px 0;
        
        li {
          margin-bottom: 1px;
        }
      }

      table {
        border-collapse: collapse;
        width: 100%;
        margin: 6px 0;

        th, td {
          border: 1px solid #e1e4e8;
          padding: 6px;
          text-align: left;
        }

        th {
          background-color: #f6f8fa;
        }
      }
    }
    
    // AI思考动画样式
    .ai-thinking {
      background-color: #f9f9f9;
      border-radius: 10px;
      padding: 12px 16px;
      margin-top: 4px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
      min-width: 120px;
      width: fit-content;
      
      .ai-thinking-text {
        font-size: 14px;
        color: #666;
        margin-bottom: 8px;
        display: flex;
        align-items: center;
        
        .dot-1, .dot-2, .dot-3 {
          display: inline-block;
          animation: dotAnimation 1.4s infinite;
          font-size: 16px;
          line-height: 1;
          font-weight: bold;
          margin-left: 2px;
        }
        
        .dot-2 {
          animation-delay: 0.2s;
        }
        
        .dot-3 {
          animation-delay: 0.4s;
        }
        
        @keyframes dotAnimation {
          0% { opacity: 0.2; transform: translateY(0); }
          20% { opacity: 1; transform: translateY(-2px); }
          40%, 100% { opacity: 0.2; transform: translateY(0); }
        }
      }
      
      .ai-thinking-animation {
        display: flex;
        align-items: center;
        height: 24px;
        
        .ai-thinking-circle {
          width: 8px;
          height: 8px;
          margin-right: 6px;
          border-radius: 50%;
          background-color: #10b981;
          animation: pulseAnimation 1.5s infinite;
          opacity: 0.6;
          
          &:nth-child(2) {
            animation-delay: 0.2s;
          }
          
          &:nth-child(3) {
            animation-delay: 0.4s;
          }
          
          &:nth-child(4) {
            animation-delay: 0.6s;
            margin-right: 0;
          }
        }
        
        @keyframes pulseAnimation {
          0%, 100% { transform: scale(0.8); opacity: 0.5; }
          50% { transform: scale(1.2); opacity: 0.9; }
        }
      }
    }

    // 正在生成最终答案的提示样式
    .generating-hint {
      display: flex;
      align-items: center;
      margin-top: 12px;
      background-color: #f5f7fa;
      padding: 8px 12px;
      border-radius: 8px;
      color: #606266;
      font-size: 14px;
      animation: pulseBg 2s infinite alternate;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
      
      .ai-thinking-animation.small {
        height: 18px;
        margin-right: 10px;
        
        .ai-thinking-circle {
          width: 6px;
          height: 6px;
          margin-right: 4px;
          background-color: #409eff;
          animation: pulseAnimation 1.5s infinite;
          
          &:nth-child(1) {
            animation-delay: 0s;
          }
          
          &:nth-child(2) {
            animation-delay: 0.2s;
          }
          
          &:nth-child(3) {
            animation-delay: 0.4s;
          }
          
          &:nth-child(4) {
            animation-delay: 0.6s;
            margin-right: 0;
          }
        }
      }
      
      span {
        position: relative;
        animation: textBlink 3s infinite;
      }
      
      @keyframes pulseBg {
        0% { background-color: #f5f7fa; }
        100% { background-color: #ecf5ff; }
      }
      
      @keyframes textBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.7; }
      }
    }
  }

  &.user-message {
    flex-direction: row-reverse;
    justify-content: flex-start;

    .avatar {
      margin-left: 12px;
    }

    .content {
      .message-header {
        flex-direction: row-reverse;

        .sender {
          color: #2563eb;
        }
      }

      .message-text {
        background-color: #ecf5ff;
        color: #333;
        border-bottom-right-radius: 2px;
      }

      // 用户消息发送失败样式
      .error-message {
        text-align: right;
        justify-content: flex-end;
        background-color: transparent;
        padding: 4px 0 0 0;

        .error-text {
          color: #f56c6c;
          font-size: 12px;
          margin-right: 8px;
        }

        .resend-btn {
          background-color: transparent;
          border: none;
          color: #409eff;
          padding: 0;

          &:hover {
            color: #66b1ff;
          }

          .el-icon {
            font-size: 14px;
          }
        }
      }
    }
  }

  &.ai-message {
    .avatar {
      margin-right: 12px;
    }

    .message-text {
      background-color: #f9f9f9;
      line-height: 2.5;
      border-bottom-left-radius: 2px;
    }

    .el-avatar {
      background-color: #10b981;
    }
  }

  &.system-message {
    .avatar {
      margin-right: 12px;
    }

    .message-text {
      background-color: #f9fafb;
      color: #6b7280;
      font-style: italic;
      border-bottom-left-radius: 2px;
    }

    .el-avatar {
      background-color: #6b7280;
    }
  }
}

// 错误消息样式
.error-message {
  display: flex;
  align-items: center;
  margin-top: 4px;
  margin-bottom: 0;
  padding: 0;
  
  .error-text {
    color: #f56c6c;
    font-size: 12px;
  }
  
  .resend-btn {
    margin-left: 8px;
    padding: 2px 6px;
    font-size: 12px;
    height: auto;
    line-height: 1.5;
    
    .el-icon {
      margin-right: 2px;
      font-size: 12px;
    }
  }
}

// 移动端适配
@media (max-width: 768px) {
  .message-item {
    padding: 10px;

    .avatar {
      .el-avatar {
        width: 32px;
        height: 32px;
      }
    }

    &.user-message {
      .avatar {
        margin-left: 8px;
      }
    }

    &.ai-message,
    &.system-message {
      .avatar {
        margin-right: 8px;
      }
    }

    .content {
      max-width: 85%;

      .message-header {
        .sender {
          font-size: 13px;
        }
      }

      .image-preview {
        max-width: 240px;
        
        img {
          max-height: 180px;
        }
      }

      .message-text {
        font-size: 16px;
        padding: 8px 10px;

        pre {
          padding: 8px;
          font-size: 12px;
        }

        code {
          font-size: 12px;
        }
      }
      
      .ai-thinking {
        padding: 8px 12px;
        
        .ai-thinking-text {
          font-size: 13px;
          margin-bottom: 6px;
        }
        
        .ai-thinking-animation {
          height: 20px;
          
          .ai-thinking-circle {
            width: 6px;
            height: 6px;
            margin-right: 5px;
          }
        }
      }
    }
  }
}
</style>