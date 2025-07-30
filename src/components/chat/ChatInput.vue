<template>
  <div class="chat-input">
    <div class="input-container">
      <!-- 图片预览区域 -->
      <div v-if="selectedImage" class="image-preview">
        <el-image
          :src="imagePreview"
          fit="contain"
          :alt="selectedImage.name"
          :preview-src-list="[imagePreview]"
        />
        <el-button
          type="danger"
          icon="Delete"
          size="small"
          circle
          class="delete-image"
          @click="clearSelectedImage"
        />
      </div>
      
      <!-- 文本输入区域 -->
      <el-input
        v-model="inputText"
        type="textarea"
        :rows="inputRows"
        :placeholder="placeholder"
        resize="none"
        @keydown.enter.prevent="handleEnterPress"
        ref="inputRef"
      />
      
      <div class="input-actions">
        <!-- 上传图片按钮 -->
        <el-upload
          class="image-upload"
          :show-file-list="false"
          :auto-upload="false"
          :on-change="handleImageSelected"
          accept="image/*"
        >
          <el-button
            :icon="Picture"
            type="primary"
            plain
            circle
            :disabled="!!selectedImage || isLoading"
          />
        </el-upload>
        
        <!-- 发送按钮 -->
        <el-button
          type="primary"
          :icon="isLoading ? 'Loading' : 'Position'"
          circle
          @click="sendMessage"
          :disabled="isDisabled || isLoading"
          :loading="isLoading"
        />
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, nextTick } from 'vue';
import { Picture } from '@element-plus/icons-vue';
import { fileToBase64, isImageFile } from '../../utils';
import { ElMessage } from 'element-plus';

// 组件属性
const props = defineProps<{
  placeholder?: string;
  isLoading?: boolean;
}>();

// 组件事件
const emit = defineEmits<{
  (e: 'send', text: string, image?: File): void;
}>();

// 默认占位符
const defaultPlaceholder = '输入您的问题或上传图片...';

// 输入框文本
const inputText = ref('');
// 选中的图片
const selectedImage = ref<File | null>(null);
// 图片预览URL
const imagePreview = ref<string>('');
// 输入框引用
const inputRef = ref<any | null>(null);

// 是否禁用发送按钮
const isDisabled = computed(() => {
  return !inputText.value.trim() && !selectedImage.value;
});

// 根据内容动态调整输入框高度
const inputRows = computed(() => {
  const lineCount = (inputText.value.match(/\n/g) || []).length + 1;
  return Math.min(Math.max(lineCount, 2), 6);
});

// 占位符文本
const placeholder = computed(() => props.placeholder || defaultPlaceholder);

// 处理回车键按下 (Shift+Enter添加换行, Enter发送)
const handleEnterPress = (event: KeyboardEvent) => {
  // 如果按下Shift+Enter，不阻止默认行为，允许换行
  if (event.shiftKey) {
    return;
  }
  
  // 按下Enter键发送消息
  sendMessage();
};

// 处理图片选择
const handleImageSelected = async (file: any) => {
  const fileObj = file.raw as File;
  
  if (!fileObj) {
    return;
  }
  
  // 验证文件类型
  if (!isImageFile(fileObj)) {
    ElMessage.error('请选择有效的图片文件');
    return;
  }
  
  // 验证文件大小 (限制为5MB)
  if (fileObj.size > 5 * 1024 * 1024) {
    ElMessage.error('图片大小不能超过5MB');
    return;
  }
  
  try {
    // 生成图片预览
    const base64Data = await fileToBase64(fileObj);
    imagePreview.value = base64Data;
    selectedImage.value = fileObj;
    
    // 聚焦到输入框
    nextTick(() => {
      inputRef.value?.focus();
    });
  } catch (error) {
    console.error('生成图片预览失败:', error);
    ElMessage.error('图片处理失败，请重试');
  }
};

// 清除选中的图片
const clearSelectedImage = () => {
  selectedImage.value = null;
  imagePreview.value = '';
};

// 发送消息
const sendMessage = () => {
  // 消息为空且没有图片时不处理
  if (!inputText.value.trim() && !selectedImage.value) {
    return;
  }
  
  // 发送消息
  emit('send', inputText.value, selectedImage.value || undefined);
  
  // 清空输入
  inputText.value = '';
  clearSelectedImage();
  
  // 聚焦到输入框
  nextTick(() => {
    inputRef.value?.focus();
  });
};
</script>

<style lang="scss" scoped>
.chat-input {
  width: 100%;
  border-top: 1px solid #ebeef5;
  background-color: #fff;
  padding: 16px;
  flex-shrink: 0;
  
  .input-container {
    position: relative;
    
    .image-preview {
      position: relative;
      margin-bottom: 12px;
      width: 150px;
      height: auto;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
      border: 1px solid #eaeaea;
      
      .el-image {
        display: block;
        width: 100%;
        height: auto;
        max-height: 150px;
        object-fit: contain;
        background-color: #f9f9f9;
      }
      
      .delete-image {
        position: absolute;
        top: 8px;
        right: 8px;
        opacity: 0.8;
        transition: opacity 0.2s;
        background-color: rgba(255, 255, 255, 0.7);
        border: none;
        
        &:hover {
          opacity: 1;
          background-color: rgba(255, 255, 255, 0.9);
        }
      }
    }
    
    .el-textarea {
      margin-bottom: 12px;
      max-height: 150px;
      
      :deep(.el-textarea__inner) {
        border-radius: 8px;
        padding: 12px 15px;
        resize: none;
        line-height: 1.5;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.05);
        transition: box-shadow 0.3s;
        max-height: 150px;
        
        &:focus {
          box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
        }
      }
    }
    
    .input-actions {
      display: flex;
      justify-content: space-between;
      
      .image-upload {
        display: flex;
        align-items: center;
      }
    }
  }
}

@media (max-width: 768px) {
  .chat-input {
    padding: 10px;
    
    .input-container {
      .image-preview {
        width: 150px;
        
        .el-image {
          max-height: 120px;
        }
      }
      
      .el-textarea {
        max-height: 100px;
        
        :deep(.el-textarea__inner) {
          max-height: 100px;
        }
      }
    }
  }
}
</style> 