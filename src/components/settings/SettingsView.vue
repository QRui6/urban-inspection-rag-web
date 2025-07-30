<template>
  <div class="settings-container">
    <div class="header">
      <h2>系统设置</h2>
      <div class="actions">
        <el-button type="primary" @click="saveSettings" :loading="saving">
          <el-icon><Check /></el-icon> 保存设置
        </el-button>
      </div>
    </div>
    
    <div class="content" v-loading="loading">
      <el-card shadow="hover" class="settings-card">
        <template #header>
          <div class="card-header">
            <span>模型设置</span>
          </div>
        </template>
        
        <div class="settings-form">
          <el-form :model="settings" label-position="top">
            <el-form-item label="视觉分析模型">
              <el-select v-model="settings.active_models.vision" placeholder="选择视觉分析模型">
                <el-option
                  v-for="(model, key) in visionModels"
                  :key="key"
                  :label="`${key} - ${model.description}`"
                  :value="key"
                />
              </el-select>
            </el-form-item>
            
            <el-form-item label="语言生成模型">
              <el-select v-model="settings.active_models.language" placeholder="选择语言生成模型">
                <el-option
                  v-for="(model, key) in languageModels"
                  :key="key"
                  :label="`${key} - ${model.description}`"
                  :value="key"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="settings-card">
        <template #header>
          <div class="card-header">
            <span>知识库路径设置</span>
          </div>
        </template>
        
        <div class="settings-form">
          <el-form label-position="top">
            <el-form-item label="原始文档存储路径">
              <el-input v-model="settings.raw_data_dir" disabled>
                <template #append>
                  <el-button>浏览</el-button>
                </template>
              </el-input>
              <div class="form-help">
                该路径用于存储上传的原始文档，当前无法通过界面修改。
              </div>
            </el-form-item>
          </el-form>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="settings-card">
        <template #header>
          <div class="card-header">
            <span>模型详细配置</span>
          </div>
        </template>
        
        <el-tabs type="border-card">
          <el-tab-pane label="视觉模型">
            <el-table :data="visionModelsList" style="width: 100%">
              <el-table-column prop="name" label="名称" width="150" />
              <el-table-column prop="type" label="类型" width="100" />
              <el-table-column prop="description" label="描述" />
              <el-table-column prop="model_id" label="模型ID" width="200" />
            </el-table>
          </el-tab-pane>
          
          <el-tab-pane label="语言模型">
            <el-table :data="languageModelsList" style="width: 100%">
              <el-table-column prop="name" label="名称" width="150" />
              <el-table-column prop="type" label="类型" width="100" />
              <el-table-column prop="description" label="描述" />
              <el-table-column prop="model_id" label="模型ID" width="200" />
            </el-table>
          </el-tab-pane>
          
          <el-tab-pane label="嵌入模型">
            <el-table :data="embeddingModelsList" style="width: 100%">
              <el-table-column prop="name" label="名称" width="150" />
              <el-table-column prop="type" label="类型" width="100" />
              <el-table-column prop="description" label="描述" />
              <el-table-column prop="model_name" label="模型名称" width="300" />
            </el-table>
          </el-tab-pane>
        </el-tabs>
      </el-card>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Check } from '@element-plus/icons-vue';
import { apiService } from '../../api';
import type { ConfigData } from '../../api/index';

// 设置数据
const settings = ref<{
  active_models: {
    vision: string;
    language: string;
    embedding: string;
  };
  raw_data_dir: string;
}>({
  active_models: {
    vision: '',
    language: '',
    embedding: ''
  },
  raw_data_dir: ''
});

// 原始配置数据
const configData = ref<ConfigData | null>(null);

// 加载状态
const loading = ref(true);
// 保存状态
const saving = ref(false);

// 获取视觉模型
const visionModels = computed(() => {
  return configData.value?.models.vision_models || {};
});

// 获取语言模型
const languageModels = computed(() => {
  return configData.value?.models.language_models || {};
});

// 获取嵌入模型
const embeddingModels = computed(() => {
  return configData.value?.models.embedding_models || {};
});

// 视觉模型列表（用于表格展示）
const visionModelsList = computed(() => {
  return Object.entries(visionModels.value).map(([name, model]: [string, any]) => ({
    name,
    type: model.type,
    description: model.description,
    model_id: model.model_id
  }));
});

// 语言模型列表（用于表格展示）
const languageModelsList = computed(() => {
  return Object.entries(languageModels.value).map(([name, model]: [string, any]) => ({
    name,
    type: model.type,
    description: model.description,
    model_id: model.model_id
  }));
});

// 嵌入模型列表（用于表格展示）
const embeddingModelsList = computed(() => {
  return Object.entries(embeddingModels.value).map(([name, model]: [string, any]) => ({
    name,
    type: model.type,
    description: model.description,
    model_name: model.model_name
  }));
});

// 获取设置
const fetchSettings = async () => {
  try {
    loading.value = true;
    const response = await apiService.getSettings();
    configData.value = response.config;
    
    // 设置当前激活的模型
    settings.value = {
      active_models: { ...response.config.active_models },
      raw_data_dir: response.config.raw_data_dir
    };
  } catch (error) {
    console.error('获取配置失败:', error);
    ElMessage.error('获取配置失败，请重试');
  } finally {
    loading.value = false;
  }
};

// 保存设置
const saveSettings = async () => {
  try {
    saving.value = true;
    await apiService.updateSettings({
      active_models: {
        vision: settings.value.active_models.vision,
        language: settings.value.active_models.language
      }
    });
    ElMessage.success('设置已保存');
  } catch (error) {
    console.error('保存配置失败:', error);
    ElMessage.error('保存配置失败，请重试');
  } finally {
    saving.value = false;
  }
};

// 组件挂载时获取设置
onMounted(() => {
  fetchSettings();
});
</script>

<style lang="scss" scoped>
.settings-container {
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
    
    .settings-card {
      margin-bottom: 0;
      
      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-weight: bold;
      }
      
      .settings-form {
        .el-form {
          max-width: 600px;
        }
        
        .form-help {
          color: #909399;
          font-size: 0.85rem;
          margin-top: 4px;
        }
      }
    }
  }
}
</style> 