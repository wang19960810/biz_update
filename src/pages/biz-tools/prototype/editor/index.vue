<template>
  <div class="prototype-shell">
    <div v-if="editorMenu" class="editor-wrapper">
      <PageEditor :menu="editorMenu" @back="handleBack" />
    </div>
    <div v-else class="editor-empty">
      <el-empty description="未找到对应的菜单，请从菜单列表重新进入" />
      <el-button type="primary" @click="handleBack">返回菜单列表</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { MenuItem } from '@pages/biz-tools/types'
import { usePageBuilderMenuTree } from '../main/menu-tree'
import PageEditor from '../main/components/page-editor.vue'

const route = useRoute()
const router = useRouter()
const treeStore = usePageBuilderMenuTree()
const flatMenuList = treeStore.flatMenuList
const loadFromDatabase = treeStore.loadFromDatabase

const loaded = ref(false)

// 按列表页传入的 menuId 定位编辑目标；数据库加载完成后 computed 会自动刷新。
const editorMenu = computed<MenuItem | null>(() => {
  if (!loaded.value) {
    return null
  }

  const menuId = String(route.query.menuId || '')
  const menus = flatMenuList.value
  return menus.find(item => item.id === menuId)
    || menus.find(item => item.builderType === 'list' || item.builderType === 'form')
    || menus.find(item => item.builderType !== 'folder')
    || menus[0]
    || null
})

onMounted(async () => {
  try {
    await loadFromDatabase()
  } catch {
    // 本地数据库未连接时继续使用默认菜单，不阻塞页面。
  } finally {
    loaded.value = true
  }
})

// 返回菜单列表页。
const handleBack = () => {
  router.push({ name: 'biz-prototype-main' })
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
}

.editor-wrapper {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
}

.editor-empty {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
</style>
