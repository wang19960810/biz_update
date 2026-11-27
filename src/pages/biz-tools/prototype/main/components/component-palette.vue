<template>
  <section class="component-palette" :class="{ 'is-collapsed': isCollapsed }">
    <div class="palette-header">
      <span v-if="!isCollapsed" class="palette-title">组件</span>
      <el-button
        text
        size="small"
        class="palette-collapse-btn"
        :icon="isCollapsed ? Expand : Fold"
        @click="toggleCollapsed"
      />
    </div>

    <el-scrollbar v-if="!isCollapsed" class="palette-body">
      <div class="component-list">
        <div
          v-for="comp in visibleItems"
          :key="comp.type"
          class="component-item"
          draggable="true"
          @click="handleItemClick(comp.type)"
          @dragstart="handleDragStart($event, comp)"
        >
          <el-icon class="component-icon">
            <component :is="comp.icon" />
          </el-icon>
          <span class="component-name">{{ comp.label }}</span>
        </div>
      </div>
    </el-scrollbar>

    <el-dialog
      v-model="tableConfigVisible"
      title="配置列表组件"
      width="600px"
      @close="resetTableConfig"
    >
      <el-form ref="tableFormRef" :model="tableConfig" label-width="100px" size="small">
        <el-form-item label="列数量" required>
          <el-input-number
            v-model="tableConfig.columnCount"
            :min="1"
            :max="20"
            controls-position="right"
            class="column-count-input"
          />
        </el-form-item>

        <el-form-item label="选择模式" required>
          <el-radio-group v-model="tableConfig.selectionMode">
            <el-radio value="none">无</el-radio>
            <el-radio value="single">单选</el-radio>
            <el-radio value="multiple">多选</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="列配置" required>
          <span class="config-tip">请填写每一列的名称和字段名</span>
        </el-form-item>

        <div class="column-config-list">
          <div v-for="(col, index) in tableConfig.columns" :key="index" class="column-config-row">
            <el-input
              v-model="col.label"
              placeholder="列名称"
              size="small"
              style="width: 140px; margin-right: 8px"
            />
            <el-input
              v-model="col.prop"
              placeholder="字段名"
              size="small"
              style="width: 140px; margin-right: 8px"
            />
            <el-input-number
              v-model="col.width"
              placeholder="宽度"
              size="small"
              :min="60"
              style="width: 100px; margin-right: 8px"
            />
            <el-button
              size="small"
              type="danger"
              text
              @click="removeColumn(index)"
            >
              删除
            </el-button>
          </div>
        </div>
      </el-form>

      <template #footer>
        <el-button @click="tableConfigVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmTableConfig">确定</el-button>
      </template>
    </el-dialog>

    <!-- 按钮基础字段配置；扩展属性与事件后续补充。 -->
    <el-dialog
      v-model="buttonConfigVisible"
      title="新增按钮"
      width="560px"
      @close="resetButtonConfig"
    >
      <el-form :model="buttonConfig" label-width="110px" size="small">
        <el-form-item label="按钮名称" required>
          <el-input v-model="buttonConfig.buttonName" placeholder="例如 新增" />
        </el-form-item>
        <el-form-item label="按钮编码" required>
          <el-input v-model="buttonConfig.buttonCode" placeholder="例如 create" />
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="buttonConfig.name" placeholder="兼容字段，默认同按钮名称" />
        </el-form-item>
        <el-form-item label="显示顺序">
          <el-input-number v-model="buttonConfig.buttonOrder" :min="1" controls-position="right" />
        </el-form-item>
        <el-form-item label="按钮样式">
          <el-select v-model="buttonConfig.buttonType" class="w-full">
            <el-option label="默认" value="default" />
            <el-option label="主要" value="primary" />
            <el-option label="成功" value="success" />
            <el-option label="警告" value="warning" />
            <el-option label="危险" value="danger" />
          </el-select>
        </el-form-item>
        <el-form-item label="系统类型">
          <el-input v-model="buttonConfig.type" placeholder="例如 button" />
        </el-form-item>
        <el-form-item label="父级编码">
          <el-input v-model="buttonConfig.parentCode" />
        </el-form-item>
        <el-form-item label="分配功能编码">
          <el-input v-model="buttonConfig.assignFunctionCode" />
        </el-form-item>
        <el-form-item label="是否显示">
          <el-switch v-model="buttonConfig.visible" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="buttonConfigVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmButtonConfig">确定</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Expand, Fold } from '@element-plus/icons-vue'

import {
  componentPaletteItems,
  createDefaultComponentConfig,
  createDefaultTableColumnConfig
} from '../component-presets'
import type {
  ButtonItemConfig,
  CanvasComponentType,
  ComponentCreatePayload,
  TableComponentConfig
} from '../component-types'
import type { ComponentPaletteItem } from '../component-presets'

// 组件选择器接收当前页面类型，用于过滤可用组件。
const props = defineProps<{
  contextType: 'list' | 'form' | null
  collapsed?: boolean
}>()

// 组件选择器向画布发送新组件配置，并同步折叠状态。
const emit = defineEmits<{
  (event: 'create', payload: ComponentCreatePayload): void
  (event: 'update:collapsed', collapsed: boolean): void
}>()

// 组件面板是否折叠。
const isCollapsed = computed(() => props.collapsed === true)
const toggleCollapsed = () => emit('update:collapsed', !isCollapsed.value)

// 根据列表或表单上下文计算当前可展示的组件。
const visibleItems = computed(() => {
  return componentPaletteItems.filter(item => item.availableFor.includes(props.contextType || 'list'))
})

// 将组件类型写入拖拽数据，供中央画布识别要创建的组件。
const handleDragStart = (event: DragEvent, comp: ComponentPaletteItem) => {
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy'
    event.dataTransfer.setData('component-type', comp.type)
    event.dataTransfer.setData('application/x-page-builder-component', comp.type)
  }
}

// 点击卡片时，列表和按钮走配置弹窗，自定义表头直接创建默认组件。
const handleItemClick = (type: CanvasComponentType) => {
  if (type === 'table') {
    openTableConfig('click')
    return
  }

  if (type === 'button') {
    openButtonConfig('click')
    return
  }

  emit('create', {
    type,
    config: createDefaultComponentConfig(type),
    source: 'click'
  })
}

// 列表组件配置弹窗的显示状态。
const tableConfigVisible = ref(false)
// 记录列表配置弹窗是由点击打开还是由拖拽打开，确认时沿用这个来源。
const tableConfigSource = ref<ComponentCreatePayload['source']>('click')
// 列表配置表单实例，预留给后续统一校验逻辑。
const tableFormRef = ref<any>(null)

// 列表弹窗中的临时配置，确认后才会写入画布。
const tableConfig = reactive<TableComponentConfig & { columnCount: number }>({
  columnCount: 3,
  selectionMode: 'none',
  columns: []
})

// 根据列数量补齐或裁剪列定义，保留用户已经填写的内容。
const syncColumnCount = (count: number) => {
  while (tableConfig.columns.length < count) {
    tableConfig.columns.push(createDefaultTableColumnConfig(tableConfig.columns.length + 1))
  }

  if (tableConfig.columns.length > count) {
    tableConfig.columns.splice(count)
  }
}

watch(() => tableConfig.columnCount, count => {
  syncColumnCount(Number(count) || 1)
})

// 删除指定下标的列表列定义。
const removeColumn = (index: number) => {
  tableConfig.columns.splice(index, 1)
}

// 清空列表配置，保证下一次拖拽从全新的配置开始。
const resetTableConfig = () => {
  tableConfig.columnCount = 3
  tableConfig.selectionMode = 'none'
  tableConfig.columns = []
  syncColumnCount(tableConfig.columnCount)
}

// 校验列表配置并通知主画布创建列表组件。
const confirmTableConfig = () => {
  if (!tableConfig.columns.length) {
    ElMessage.warning('请至少添加一列')
    return
  }

  const hasInvalidColumn = tableConfig.columns.some(col => !col.label?.trim() || !col.prop?.trim())
  if (hasInvalidColumn) {
    ElMessage.warning('请完善列名称和字段名')
    return
  }

  emit('create', {
    type: 'table',
    config: {
      selectionMode: tableConfig.selectionMode,
      columns: tableConfig.columns.map(column => ({ ...column }))
    },
    source: tableConfigSource.value
  })

  tableConfigVisible.value = false
  resetTableConfig()
}

// 打开列表配置弹窗，作为中央画布接收拖拽后的配置入口。
const openTableConfig = (source: ComponentCreatePayload['source'] = 'click') => {
  tableConfigSource.value = source
  resetTableConfig()
  tableConfigVisible.value = true
}

// 按钮配置弹窗状态与草稿。
const buttonConfigVisible = ref(false)
const buttonConfigSource = ref<ComponentCreatePayload['source']>('click')

const createButtonDraft = (): ButtonItemConfig => ({
  assignFunctionCode: '',
  buttonCode: '',
  buttonName: '',
  buttonOrder: 1,
  buttonType: 'default',
  name: '',
  parentCode: '',
  type: 'button',
  visible: true
})

const buttonConfig = reactive<ButtonItemConfig>(createButtonDraft())

const resetButtonConfig = () => {
  Object.assign(buttonConfig, createButtonDraft())
}

// 校验按钮基础字段并通知画布创建一个只含该按钮的组件。
const confirmButtonConfig = () => {
  if (!buttonConfig.buttonName.trim()) {
    ElMessage.warning('请输入按钮名称')
    return
  }

  if (!buttonConfig.buttonCode.trim()) {
    ElMessage.warning('请输入按钮编码')
    return
  }

  emit('create', {
    type: 'button',
    config: {
      buttons: [{
        ...buttonConfig,
        name: buttonConfig.name.trim() || buttonConfig.buttonName.trim()
      }]
    },
    source: buttonConfigSource.value
  })

  buttonConfigVisible.value = false
  resetButtonConfig()
}

// 打开按钮配置弹窗，拖拽和点击都复用这个入口。
const openButtonConfig = (source: ComponentCreatePayload['source'] = 'click') => {
  buttonConfigSource.value = source
  resetButtonConfig()
  buttonConfigVisible.value = true
}

defineExpose({
  openTableConfig,
  openButtonConfig
})
</script>

<style scoped>
.component-palette {
  display: flex;
  flex-direction: column;
  flex: 0 0 227px;
  min-width: 227px;
  min-height: 0;
  height: 100%;
  background: #fff;
  border-right: 1px solid #e8ecf1;
}

.component-palette.is-collapsed {
  flex-basis: 48px;
  width: 48px;
  min-width: 48px;
}

.palette-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 34px;
  padding: 16px 16px 12px;
  border-bottom: 1px solid #e8ecf1;
}

.component-palette.is-collapsed .palette-header {
  justify-content: center;
  padding: 16px 0 12px;
}

.palette-title {
  font-size: 14px;
  font-weight: 600;
  color: #172033;
}

.palette-collapse-btn {
  flex-shrink: 0;
  padding: 0;
}

.palette-body {
  flex: 1;
  min-height: 0;
}

.component-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  padding: 16px 12px;
}

.component-item {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 8px;
  padding: 12px 8px;
  /* background: #f7f9fc; */
  border: 1px solid #e8ecf1;
  border-radius: 6px;
  cursor: grab;
  transition: all 0.2s;
}

.component-item:hover {
  background: #e8f4ff;
  border-color: #1677ff;
}

.component-item:active {
  cursor: grabbing;
}

.component-icon {
  font-size: 24px;
  color: #1677ff;
}

.component-name {
  font-size: 13px;
  color: #172033;
  font-weight: 500;
  line-height: 1.4;
  text-align: center;
}

.column-config-row {
  display: flex;
  align-items: center;
  min-width: 0;
  margin-bottom: 10px;
}

.column-config-list {
  max-height: min(42vh, 360px);
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px 8px 2px 0;
}

.column-count-input {
  width: 180px;
}

.config-tip {
  color: #8a94a6;
  font-size: 12px;
}

.w-full {
  width: 100%;
}
</style>
