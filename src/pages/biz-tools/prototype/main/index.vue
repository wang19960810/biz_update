<template>
  <div class="prototype-shell">
    <!-- 菜单列表页：独立页面，点击页面配置跳转到画布页。 -->
    <aside class="menu-base">
      <div class="base-header">
        <el-button class="back-button" link @click="handleBack">
          <el-icon class="back-icon"><ArrowLeft /></el-icon>
          <span>返回</span>
        </el-button>
        <div class="base-heading">
          <div class="base-title-row">
            <span class="base-kicker">PageBuilder</span>
            <span class="base-title">菜单列表</span>
          </div>
        </div>
        <span class="base-hint">点击列表或表单节点的「页面配置」进入页面设计</span>
      </div>

      <MenuTreePanel :collapsed="false" @edit-config="handleEditConfig" />
    </aside>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft } from '@element-plus/icons-vue'
import type { MenuItem } from '@pages/biz-tools/types'
import MenuTreePanel from './components/menu-tree-panel.vue'

const router = useRouter()

// 返回系统首页。
const handleBack = () => {
  router.push({ name: 'biz-tools-home' })
}

// 列表点击页面配置：跳转到独立的画布页，并带上目标菜单 ID。
const handleEditConfig = (menu: MenuItem) => {
  router.push({
    name: 'biz-prototype-editor',
    query: { menuId: menu.id }
  })
}
</script>

<style scoped>
.prototype-shell {
  display: flex;
  height: 100vh;
  width: 100vw;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background-color: #f5f7fa;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.menu-base {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #ffffff;
}

.base-header {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px 12px;
  border-bottom: 1px solid #e4e7ed;
}

.back-button {
  flex: 0 0 auto;
  height: 32px;
  padding: 0 8px;
  color: #5a6478;
  font-size: 14px;
}

.back-button:hover {
  color: #409eff;
}

.back-button .back-icon {
  margin-right: 4px;
  font-size: 16px;
}

.base-heading {
  flex: 1 1 auto;
  min-width: 0;
}

.base-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.base-kicker {
  color: #8a94a6;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.base-title {
  color: #172033;
  font-size: 18px;
  font-weight: 700;
}

.base-hint {
  flex: 0 0 auto;
  margin-left: auto;
  color: #8a94a6;
  font-size: 12px;
  text-align: right;
}
</style>
