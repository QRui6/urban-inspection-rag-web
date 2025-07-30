<template>
  <div class="home-container">
    <div class="sidebar">
      <div class="logo-container">
        <img src="../assets/logo.svg" alt="Logo" class="logo" />
        <h2 class="app-name">建筑监理问答系统</h2>
      </div>
      
      <div class="menu">
        <div 
          class="menu-item" 
          :class="{ active: activeView === 'chat' }"
          @click="switchView('chat')"
        >
          <el-icon><ChatLineRound /></el-icon>
          <span>智能问答</span>
        </div>
        <div 
          class="menu-item"
          :class="{ active: activeView === 'knowledge' }"
          @click="switchView('knowledge')"
        >
          <el-icon><Document /></el-icon>
          <span>知识库</span>
        </div>
        <div 
          class="menu-item"
          :class="{ active: activeView === 'settings' }"
          @click="switchView('settings')"
        >
          <el-icon><Setting /></el-icon>
          <span>设置</span>
        </div>
      </div>
      
      <div class="theme-switch">
        <el-switch
          v-model="isDarkMode"
          inline-prompt
          :active-icon="Moon"
          :inactive-icon="Sunny"
          @change="toggleTheme"
        />
        <span class="theme-label">{{ isDarkMode ? '深色模式' : '浅色模式' }}</span>
      </div>
    </div>
    
    <div class="main-content">
      <!-- 根据activeView切换显示的组件 -->
      <chat-panel v-if="activeView === 'chat'" />
      <knowledge-base-view v-if="activeView === 'knowledge'" />
      <settings-view v-if="activeView === 'settings'" />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref } from 'vue';
import { ChatLineRound, Document, Setting, Moon, Sunny } from '@element-plus/icons-vue';
import ChatPanel from '../components/chat/ChatPanel.vue';
import KnowledgeBaseView from '../components/knowledge/KnowledgeBaseView.vue';
import SettingsView from '../components/settings/SettingsView.vue';

// 当前激活的视图
const activeView = ref('chat'); // 默认为聊天视图

// 深色模式切换
const isDarkMode = ref(false);

// 切换视图
const switchView = (view: string) => {
  activeView.value = view;
};

// 切换主题
const toggleTheme = (value: boolean) => {
  isDarkMode.value = value;
  document.documentElement.setAttribute('data-theme', value ? 'dark' : 'light');
};
</script>

<style lang="scss" scoped>
.home-container {
  display: flex;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  position: fixed;
  top: 0;
  left: 0;
  background-color: #f5f7fa;
  
  .sidebar {
    display: flex;
    flex-direction: column;
    width: 240px;
    background-color: #fff;
    box-shadow: 0 0 10px rgba(0, 0, 0, 0.05);
    z-index: 10;
    height: 100%;
    overflow-y: auto;
    
    .logo-container {
      display: flex;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #f2f2f2;
      
      .logo {
        width: 32px;
        height: 32px;
        margin-right: 12px;
      }
      
      .app-name {
        margin: 0;
        font-size: 1.2rem;
        font-weight: 600;
        color: #303133;
      }
    }
    
    .menu {
      flex: 1;
      padding: 20px 0;
      
      .menu-item {
        display: flex;
        align-items: center;
        padding: 12px 20px;
        cursor: pointer;
        transition: background-color 0.3s;
        
        .el-icon {
          margin-right: 10px;
          font-size: 18px;
          color: #909399;
        }
        
        span {
          font-size: 14px;
          color: #606266;
        }
        
        &:hover {
          background-color: #f5f7fa;
        }
        
        &.active {
          background-color: #ecf5ff;
          
          .el-icon {
            color: #409eff;
          }
          
          span {
            color: #409eff;
            font-weight: 500;
          }
        }
      }
    }
    
    .theme-switch {
      display: flex;
      align-items: center;
      padding: 20px;
      border-top: 1px solid #f2f2f2;
      
      .theme-label {
        margin-left: 10px;
        font-size: 14px;
        color: #606266;
      }
    }
  }
  
  .main-content {
    flex: 1;
    padding: 20px;
    overflow: hidden;
    height: 100%;
    display: flex;
  }
}

// 媒体查询，响应式布局
@media (max-width: 768px) {
  .home-container {
    flex-direction: column;
    
    .sidebar {
      width: 100%;
      height: auto;
      flex-direction: row;
      justify-content: space-between;
      padding: 10px;
      flex-shrink: 0;
      
      .logo-container {
        border-bottom: none;
        padding: 10px;
      }
      
      .menu {
        display: flex;
        padding: 0;
        flex: initial;
        
        .menu-item {
          padding: 10px;
          
          span {
            display: none;
          }
        }
      }
      
      .theme-switch {
        border-top: none;
        padding: 10px;
        
        .theme-label {
          display: none;
        }
      }
    }
    
    .main-content {
      flex: 1;
      padding: 10px;
      height: calc(100% - 60px); /* 减去顶部导航栏高度 */
    }
  }
}
</style> 