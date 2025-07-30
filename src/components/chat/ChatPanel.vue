<template>
  <div class="chat-panel">
    <div class="chat-header">
      <h2 class="title">智能检索问答</h2>
      <div class="actions">
        <el-button type="primary" plain size="small" icon="Delete" @click="clearMessages" :disabled="!hasMessages">
          清空对话
        </el-button>
      </div>
    </div>

    <div class="message-list" ref="messageListRef">
      <!-- 欢迎消息 -->
      <div v-if="!hasMessages" class="welcome-container">
        <div class="welcome-content">
          <img src="../../assets/logo.svg" alt="Logo" class="logo" />
          <h2>欢迎使用RAG智能问答系统</h2>
          <p>您可以输入问题或上传图片进行提问</p>
          <div class="features">
            <div class="feature-item">
              <el-icon>
                <Document />
              </el-icon>
              <span>多文档知识库</span>
            </div>
            <div class="feature-item">
              <el-icon>
                <Picture />
              </el-icon>
              <span>支持图片分析</span>
            </div>
            <div class="feature-item">
              <el-icon>
                <Search />
              </el-icon>
              <span>智能检索匹配</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 消息列表 -->
      <template v-else>
        <message-item v-for="message in messages" :key="message.id" :message="message" @resend="handleResendMessage" />
      </template>

      <!-- 底部占位，用于自动滚动 -->
      <div class="scroll-anchor" ref="scrollAnchorRef"></div>
    </div>

    <chat-input :is-loading="isLoading" @send="sendMessage" />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, nextTick, onMounted } from 'vue';
import { Document, Picture, Search } from '@element-plus/icons-vue';
import { ElMessageBox } from 'element-plus';
import MessageItem from './MessageItem.vue';
import ChatInput from './ChatInput.vue';
import { Message, createUserMessage, createAIMessage, ImageInfo } from '../../types/chat';
import apiService from '../../api';

// 消息列表
const messages = ref<Message[]>([]);
// 是否正在加载
const isLoading = ref(false);
// 消息列表DOM引用
const messageListRef = ref<HTMLElement | null>(null);
// 滚动锚点DOM引用
const scrollAnchorRef = ref<HTMLElement | null>(null);

// 是否有消息
const hasMessages = computed(() => messages.value.length > 0);

// 监听消息列表变化，自动滚动到底部
watch(messages, () => {
  nextTick(() => {
    scrollToBottom();
  });
}, { deep: true });

// 滚动到底部
const scrollToBottom = () => {
  if (scrollAnchorRef.value) {
    scrollAnchorRef.value.scrollIntoView({ behavior: 'smooth' });
  }
};

// 清空消息
const clearMessages = async () => {
  try {
    await ElMessageBox.confirm(
      '确定要清空所有对话记录吗？此操作不可恢复。',
      '确认清空',
      {
        confirmButtonText: '确定清空',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );
    messages.value = [];
    // 同时清除API缓存
    apiService.clearCache();
  } catch {
    // 用户取消操作
  }
};

// 发送消息
const sendMessage = async (text: string, imageFile?: File) => {
  if (!text.trim() && !imageFile) return;

  try {
    let imageInfo: ImageInfo | undefined;
    
    // 先添加用户消息，这样用户可以立即看到自己的消息
    const userMessage = createUserMessage(text);
    messages.value.push(userMessage);
    
    // 设置加载状态
    isLoading.value = true;
    
    // 如果有图片，先处理上传
    if (imageFile) {
      try {
        const uploadResult = await apiService.uploadImage(imageFile);
        imageInfo = {
          url: uploadResult.file_url,
          base64: uploadResult.base64,
          filename: uploadResult.filename
        };
        
        // 更新用户消息，添加图片
        const userIndex = messages.value.findIndex(m => m.id === userMessage.id);
        if (userIndex !== -1) {
          messages.value[userIndex] = {
            ...userMessage,
            image: imageInfo
          };
        }
      } catch (error) {
        console.error('图片上传失败:', error);
        
        // 标记用户消息为发送失败
        const userIndex = messages.value.findIndex(m => m.id === userMessage.id);
        if (userIndex !== -1) {
          messages.value[userIndex] = {
            ...userMessage,
            error: '图片上传失败，请重试'
          };
        }
        
        isLoading.value = false;
        return;
      }
      
      // 添加AI思考中消息
      const thinkingMessage = createAIMessage('', true);
      messages.value.push(thinkingMessage);
      
      try {
        // 第一阶段：获取视觉分析结果
        const analyzeResponse = await apiService.analyzeImage({
          query: text,
          image_url: imageInfo?.url,
          image_base64: imageInfo?.base64
        });
        
        if (analyzeResponse.status === 'success' && analyzeResponse.visual_analysis) {
          console.log('analyzeResponse:', analyzeResponse);
          // 找到并更新思考中消息，显示视觉分析结果，但保持loading状态
          const thinkingIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
          if (thinkingIndex !== -1) {
            messages.value[thinkingIndex] = {
              ...thinkingMessage,
              content: `**视觉分析结果**\n\n${analyzeResponse.visual_analysis}`,
              loading: true, // 保持loading状态，表示还在生成最终答案
              models: analyzeResponse.models_used
            };
          }
          
          // 第二阶段：获取最终答案
          const completeResponse = await apiService.completeAnswer({
            session_id: analyzeResponse.session_id
          });
          
          // 处理最终回答
          if (completeResponse.status === 'success' && completeResponse.answer) {
            console.log('completeResponse', completeResponse);
            // 找到并替换之前的思考/视觉分析消息
            const visualMsgIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
            if (visualMsgIndex !== -1) {
              // 更新模型信息，合并视觉和语言模型信息
              const modelsInfo = {
                ...analyzeResponse.models_used,
                ...completeResponse.models_used
              };
              
              // 直接使用最终答案替换视觉分析结果
              messages.value[visualMsgIndex] = {
                ...thinkingMessage,
                content: completeResponse.answer,
                loading: false,
                models: modelsInfo
              };
            }
          } else {
            // 处理错误状态
            const errorMessage = completeResponse.error || completeResponse.message || '获取最终答案失败，请重试';
            
            // 找到视觉分析消息，添加错误信息
            const visualMsgIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
            if (visualMsgIndex !== -1) {
              messages.value[visualMsgIndex] = {
                ...messages.value[visualMsgIndex],
                loading: false,
                error: errorMessage
              };
            }
          }
        } else {
          // 视觉分析失败
          // 找到并移除思考中消息
          const thinkingIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
          if (thinkingIndex !== -1) {
            messages.value.splice(thinkingIndex, 1);
          }
          
          // 添加错误消息
          const errorMessage = analyzeResponse.error || analyzeResponse.message || '图片分析失败，请重试';
          const errorAIMessage = createAIMessage(`处理失败: ${errorMessage}`);
          errorAIMessage.error = errorMessage;
          messages.value.push(errorAIMessage);
        }
      } catch (error) {
        console.error('请求处理失败:', error);
        
        // 移除思考中消息
        const thinkingIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
        if (thinkingIndex !== -1) {
          messages.value.splice(thinkingIndex, 1);
        }
        
        // 添加错误消息
        const errorMessage = error instanceof Error ? error.message : '未知错误';
        const errorAIMessage = createAIMessage(`处理失败: ${errorMessage}`);
        errorAIMessage.error = errorMessage;
        messages.value.push(errorAIMessage);
      }
    } else {
      // 无图片的情况，使用原有的一次性问答流程
      
      // 添加AI思考中消息
      const thinkingMessage = createAIMessage('', true);
      messages.value.push(thinkingMessage);
      
      // 调用API获取回答
      const response = await apiService.query({
        query: text
      });
      
      // 找到并移除思考中消息
      const thinkingIndex = messages.value.findIndex(m => m.id === thinkingMessage.id);
      if (thinkingIndex !== -1) {
        messages.value.splice(thinkingIndex, 1);
      }
      
      // 添加最终答案
      if (response.answer) {
        // 获取模型信息
        const modelsInfo = response.models_used || (response.model_used ? { vision: response.model_used } : undefined);
        
        // 添加最终答案作为AI消息
        const answerMessage = createAIMessage(response.answer, false, modelsInfo);
        messages.value.push(answerMessage);
      } else if (response.status === 'error') {
        // 处理错误状态
        const errorMessage = response.error || response.message || '获取答案失败，请重试';
        const errorAIMessage = createAIMessage(`处理失败: ${errorMessage}`);
        errorAIMessage.error = errorMessage;
        messages.value.push(errorAIMessage);
      }
    }
  } catch (error) {
    console.error('消息发送失败:', error);
    
    // 添加错误消息
    const errorMessage = error instanceof Error ? error.message : '未知错误';
    const errorAIMessage = createAIMessage(`处理失败: ${errorMessage}`);
    errorAIMessage.error = errorMessage;
    messages.value.push(errorAIMessage);
  } finally {
    isLoading.value = false;
  }
};

// 查找数组中最后一个符合条件的元素索引
const findLastIndex = <T>(array: T[], predicate: (item: T) => boolean): number => {
  for (let i = array.length - 1; i >= 0; i--) {
    if (predicate(array[i])) {
      return i;
    }
  }
  return -1;
};

// 处理重新发送消息
const handleResendMessage = async (message: Message) => {
  // 找到并移除错误消息
  const index = messages.value.findIndex(m => m.id === message.id);
  if (index !== -1) {
    // 获取消息内容和图片信息
    const { content, image } = message;

    // 如果有图片，需要重新获取图片文件
    // 注意：这里可能需要根据您的实际情况调整
    // 如果图片已经上传到服务器，可能需要重新下载或使用缓存
    let imageFile: File | undefined;
    if (image) {
      // 这里简化处理，实际情况可能需要更复杂的逻辑
      // 如果有图片URL但没有本地文件，可能需要先下载图片
      console.log('需要重新处理图片:', image);
    }

    // 移除当前错误消息
    messages.value.splice(index, 1);

    // 重新发送消息
    await sendMessage(content, imageFile);
  }
};

// 组件挂载后
onMounted(() => {
  // 自动聚焦到输入框
  //scrollToBottom();

    // 添加测试数据（开发环境使用）
  //   if (process.env.NODE_ENV === 'development') {
  //   // 添加一个用户问题
  //   const userMessage = createUserMessage('那么请问"低空经济中的三维交通网络分析"中的三维交通网络，指的是地面上的三维交通网络还是低空中的交通网络，要分别怎么理解呢？');
  //   messages.value.push(userMessage);
    
  //   // 添加AI回答
  //   const aiMessage = createAIMessage('在"低空经济中的三维交通网络分析"这个概念中，三维交通网络实际上同时包含了地面上的三维交通网络和低空中的交通网络。\n\n**地面上的三维交通网络**主要指：\n1. 传统的地面道路网络（二维平面）\n2. 立交桥、地下隧道、高架道路等形成的多层次交通系统\n3. 城市中的高楼之间可能形成的空中连廊系统\n\n**低空中的交通网络**主要指：\n1. 无人机、空中出租车等新型飞行器的飞行路径网络\n2. 低空（通常指距地面120米至1000米的空域）中的航线规划\n3. 垂直起降设施与地面交通的连接点\n\n这两种网络在低空经济发展中需要协同规划，形成地面-空中一体化的立体交通体系，实现人员、货物在三维空间中的高效流动。');
  //   messages.value.push(aiMessage);
  // }
});
</script>

<style lang="scss" scoped>
.chat-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  width: 100%;
  background-color: #f9f9f9;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  overflow: hidden;

  .chat-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 20px;
    background-color: #fff;
    border-bottom: 1px solid #ebeef5;
    flex-shrink: 0;

    .title {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 600;
      color: #303133;
    }

    .actions {
      display: flex;
      gap: 8px;
    }
  }

  .message-list {
    flex: 1;
    padding: 16px 20px 10px 20px; // 减小底部内边距
    overflow-y: auto;
    overflow-x: hidden;
    height: 0; /* 设置为0，让flex: 1生效 */

    .welcome-container {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 100%;
      padding: 20px;
      min-height: 300px;

      .welcome-content {
        max-width: 600px;
        text-align: center;

        .logo {
          width: 80px;
          height: 80px;
          margin-bottom: 20px;
        }

        h2 {
          margin-bottom: 12px;
          font-size: 1.6rem;
          font-weight: 600;
          color: #303133;
        }

        p {
          margin-bottom: 24px;
          font-size: 1rem;
          color: #606266;
        }

        .features {
          display: flex;
          justify-content: center;
          gap: 30px;
          margin-top: 30px;

          .feature-item {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;

            .el-icon {
              font-size: 24px;
              color: #409eff;
              margin-bottom: 4px;
            }

            span {
              font-size: 14px;
              color: #606266;
            }
          }
        }
      }
    }
  }
  .scroll-anchor {
    height: 1px; // 减小滚动锚点的高度
    margin: 0;   // 移除任何可能的边距
  }
}

@media (max-width: 768px) {
  .chat-panel {
    border-radius: 0;

    .message-list {
      padding: 10px;
    }
  }
}
</style>