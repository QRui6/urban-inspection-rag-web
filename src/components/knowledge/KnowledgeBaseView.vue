<template>
  <div class="knowledge-base-container">
    <div class="header">
      <h2>知识库管理</h2>
      <div class="actions">
        <el-button type="primary" @click="uploadDialogVisible = true">
          <el-icon><Upload /></el-icon> 上传文档
        </el-button>
        <el-button type="success" @click="processKnowledgeBase" :loading="processing">
          <el-icon><RefreshRight /></el-icon> 重新处理知识库
        </el-button>
      </div>
    </div>
    
    <div class="content">
      <el-card shadow="hover" class="info-card">
        <template #header>
          <div class="card-header">
            <span>知识库信息</span>
            <el-button type="primary" link @click="refreshDocuments">
              <el-icon><Refresh /></el-icon> 刷新
            </el-button>
          </div>
        </template>
        <div class="info-content">
          <p><strong>文档数量：</strong>{{ documents.length }}</p>
          <p><strong>存储位置：</strong>E:/program/AI/RAG/server/data/raw</p>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="document-list-card">
        <template #header>
          <div class="card-header">
            <span>文档列表</span>
          </div>
        </template>
        
        <el-table 
          v-loading="loading" 
          :data="documents" 
          style="width: 100%"
          :header-cell-style="{background:'#f5f7fa',color:'#606266'}"
        >
          <el-table-column prop="filename" label="文件名" min-width="200">
            <template #default="scope">
              <div class="document-name">
                <el-icon><Document /></el-icon>
                <span>{{ scope.row.filename }}</span>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column prop="size" label="大小" width="120">
            <template #default="scope">
              {{ formatFileSize(scope.row.size) }}
            </template>
          </el-table-column>
          
          <el-table-column prop="modified" label="修改时间" width="180">
            <template #default="scope">
              {{ formatDate(scope.row.modified) }}
            </template>
          </el-table-column>
          
          <el-table-column label="操作" width="120">
            <template #default="scope">
              <el-button 
                type="danger" 
                link
                @click="confirmDelete(scope.row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </div>
    
    <!-- 上传文档对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      title="上传文档"
      width="500px"
    >
      <el-upload
        class="upload-demo"
        drag
        action="#"
        :auto-upload="false"
        :on-change="handleFileChange"
        :limit="1"
        :file-list="fileList"
      >
        <el-icon class="el-icon--upload"><upload-filled /></el-icon>
        <div class="el-upload__text">拖拽文件到此处或 <em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">
            支持PDF、DOCX、TXT文件格式，单个文件不超过50MB
          </div>
        </template>
      </el-upload>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="uploadDocument" :loading="uploading">
            上传
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { Document, Upload, Refresh, RefreshRight, UploadFilled } from '@element-plus/icons-vue';
import { apiService } from '../../api';
import type { Document as DocumentType } from '../../api/index';

// 文档列表
const documents = ref<DocumentType[]>([]);
// 加载状态
const loading = ref(true);
// 处理知识库状态
const processing = ref(false);
// 上传对话框可见性
const uploadDialogVisible = ref(false);
// 上传状态
const uploading = ref(false);
// 待上传文件列表
const fileList = ref<any[]>([]);

// 获取文档列表
const fetchDocuments = async () => {
  try {
    loading.value = true;
    const response = await apiService.listDocuments();
    documents.value = response.documents;
  } catch (error) {
    console.error('获取文档列表失败:', error);
    ElMessage.error('获取文档列表失败，请重试');
  } finally {
    loading.value = false;
  }
};

// 刷新文档列表
const refreshDocuments = () => {
  fetchDocuments();
};

// 确认删除文档
const confirmDelete = (document: DocumentType) => {
  ElMessageBox.confirm(
    `确定要删除文档 "${document.filename}" 吗？此操作不可恢复。`,
    '确认删除',
    {
      confirmButtonText: '确定删除',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
    .then(async () => {
      try {
        await apiService.deleteDocument(document.filename);
        ElMessage.success(`文档 "${document.filename}" 已删除`);
        // 从列表中移除该文档
        documents.value = documents.value.filter(d => d.filename !== document.filename);
      } catch (error) {
        console.error('删除文档失败:', error);
        ElMessage.error('删除文档失败，请重试');
      }
    })
    .catch(() => {
      // 用户取消操作
    });
};

// 处理文件选择
const handleFileChange = (file: any) => {
  fileList.value = [file];
};

// 上传文档
const uploadDocument = async () => {
  if (fileList.value.length === 0) {
    ElMessage.warning('请先选择要上传的文档');
    return;
  }
  
  const file = fileList.value[0].raw;
  
  // 检查文件类型
  const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('文件类型不支持，请上传PDF、DOCX或TXT文件');
    return;
  }
  
  // 检查文件大小
  if (file.size > 50 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过50MB');
    return;
  }
  
  try {
    uploading.value = true;
    await apiService.uploadDocument(file);
    ElMessage.success(`文档 "${file.name}" 上传成功`);
    uploadDialogVisible.value = false;
    fileList.value = [];
    // 刷新文档列表
    fetchDocuments();
  } catch (error) {
    console.error('上传文档失败:', error);
    ElMessage.error('上传文档失败，请重试');
  } finally {
    uploading.value = false;
  }
};

// 处理知识库
const processKnowledgeBase = async () => {
  try {
    processing.value = true;
    await apiService.processKnowledgeBase();
    ElMessage.success('知识库处理完成');
  } catch (error) {
    console.error('处理知识库失败:', error);
    ElMessage.error('处理知识库失败，请重试');
  } finally {
    processing.value = false;
  }
};

// 格式化文件大小
const formatFileSize = (size: number) => {
  if (size < 1024) {
    return size + ' B';
  } else if (size < 1024 * 1024) {
    return (size / 1024).toFixed(2) + ' KB';
  } else if (size < 1024 * 1024 * 1024) {
    return (size / (1024 * 1024)).toFixed(2) + ' MB';
  } else {
    return (size / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  }
};

// 格式化日期
const formatDate = (timestamp: number) => {
  const date = new Date(timestamp * 1000);
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// 组件挂载时获取文档列表
onMounted(() => {
  fetchDocuments();
});
</script>

<style lang="scss" scoped>
.knowledge-base-container {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    h2 {
      margin: 0;
      font-size: 1.5rem;
      color: #303133;
    }
    
    .actions {
      display: flex;
      gap: 10px;
    }
  }
  
  .content {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 20px;
    overflow-y: auto;
    
    .info-card {
      margin-bottom: 0;
      
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      .info-content {
        p {
          margin: 8px 0;
        }
      }
    }
    
    .document-list-card {
      flex: 1;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      
      .el-card__body {
        flex: 1;
        padding: 0;
        overflow: auto;
      }
    }
  }
  
  .document-name {
    display: flex;
    align-items: center;
    
    .el-icon {
      margin-right: 8px;
      color: #909399;
    }
  }
}

// 上传对话框样式
:deep(.el-upload-dragger) {
  width: 100%;
}
</style> 