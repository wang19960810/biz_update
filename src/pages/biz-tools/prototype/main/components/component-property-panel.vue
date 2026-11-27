<template>
  <aside
    v-show="!isCollapsed"
    ref="panelRef"
    class="right-panel"
    :style="{ width: `${panelWidth}px` }"
  >
    <!-- 左边缘拖拽手柄：拖动调整浮动面板宽度，最大不超过画布宽度。 -->
    <div class="panel-resize-handle" @pointerdown="startResize" />
    <div class="panel-header">
      <span>属性设置</span>
    </div>

    <el-scrollbar class="panel-body">
      <template v-if="component">
        <!-- 列聚焦模式下隐藏基础信息：表单内已有只读的功能名称/编码。 -->
        <div v-if="!isColumnFocus" class="config-section">
          <h3 class="section-title">基础信息</h3>
          <el-form label-position="right" label-width="72px" size="small">
            <div class="base-info-grid">
              <el-form-item label="名称">
                <el-input :model-value="pageFunctionName" disabled />
              </el-form-item>
              <el-form-item label="编码">
                <el-input :model-value="pageFunctionCode" disabled />
              </el-form-item>
            </div>
          </el-form>
        </div>

        <div v-if="component.type === 'table'" class="config-section">
          <!-- 列聚焦视图：点画布表头进入，只展示当前列的全部属性，改为纵向单列表单。 -->
          <template v-if="isColumnFocus">
            <div class="sub-toolbar focus-toolbar">
              <el-button text type="primary" @click="exitColumnFocus">← 返回列表配置</el-button>
            </div>

            <div v-if="selectedTableColumn" class="column-focus-form">
              <el-form label-position="right" label-width="96px" size="small" class="column-focus-grid">
                <el-form-item label="名称">
                  <el-input v-model="selectedTableColumn.label" placeholder="列名称" />
                </el-form-item>
                <el-form-item label="字段名">
                  <el-input v-model="selectedTableColumn.prop" placeholder="字段名" />
                </el-form-item>
                <el-form-item label="是否显示">
                  <el-switch v-model="selectedTableColumn.visible" />
                </el-form-item>
                <el-form-item label="是否查询">
                  <el-switch v-model="selectedTableColumn.search" />
                </el-form-item>
                <el-form-item label="搜索组件类型">
                  <el-select v-model="selectedTableColumn.searchType" placeholder="类型" class="full-width-input">
                    <el-option
                      v-for="option in searchTypeOptions"
                      :key="option.value"
                      :label="option.label"
                      :value="option.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="数据字典">
                  <el-input v-model="selectedTableColumn.dictCode" placeholder="字典编码" />
                </el-form-item>
                <el-form-item label="是否导出">
                  <el-switch v-model="selectedTableColumn.columnExport" />
                </el-form-item>
                <el-form-item label="点击查看">
                  <el-switch v-model="selectedTableColumn.clickView" />
                </el-form-item>
                <el-form-item label="参与统计">
                  <el-switch v-model="selectedTableColumn.statistic" />
                </el-form-item>
                <el-form-item label="固定方向">
                  <el-select v-model="selectedTableColumn.fixed" class="full-width-input">
                    <el-option label="不固定" value="" />
                    <el-option label="左侧" value="left" />
                    <el-option label="右侧" value="right" />
                  </el-select>
                </el-form-item>
                <el-form-item label="列宽">
                  <el-input-number v-model="selectedTableColumn.width" :min="0" controls-position="right" />
                </el-form-item>
                <el-form-item label="最小宽度">
                  <el-input-number v-model="selectedTableColumn.minWidth" :min="0" controls-position="right" />
                </el-form-item>
                <el-form-item label="显示顺序">
                  <el-input-number
                    :model-value="selectedTableColumn.displayOrder ?? selectedTableColumnIndex + 1"
                    :min="0"
                    controls-position="right"
                    @update:model-value="(value: number | undefined) => { if (selectedTableColumn && typeof value === 'number') selectedTableColumn.displayOrder = value }"
                  />
                </el-form-item>
                <el-form-item label="多值分隔符">
                  <el-input v-model="selectedTableColumn.multilineSeparatorInfo" placeholder="分隔符配置" />
                </el-form-item>
              </el-form>
            </div>
            <div v-else class="empty-state">当前列已被删除</div>
          </template>

          <!-- 列表整体属性视图：点组件非表头区域进入。 -->
          <template v-else>
            <h3 class="section-title">列表配置</h3>
            <el-form label-position="right" label-width="86px" size="small">
              <el-form-item label="列表宽度">
                <el-input-number
                  :model-value="tableConfig.width"
                  :min="0"
                  :step="100"
                  controls-position="right"
                  placeholder="自适应"
                  @update:model-value="(value: number | undefined) => { tableConfig.width = value ?? undefined }"
                />
                <span class="width-tip">留空则铺满画布，列多时表格自身滚动</span>
              </el-form-item>
              <el-form-item label="选择模式">
                <el-radio-group v-model="tableConfig.selectionMode">
                  <el-radio value="none">无</el-radio>
                  <el-radio value="single">单选</el-radio>
                  <el-radio value="multiple">多选</el-radio>
                </el-radio-group>
              </el-form-item>
            </el-form>

            <div class="sub-toolbar">
              <span>列配置</span>
              <el-button text type="primary" @click="addTableColumn">新增列</el-button>
            </div>

            <div class="column-overview">
              <div class="column-overview-head column-overview-grid">
                <span>显示</span>
                <span>名称</span>
                <span>字段名</span>
                <span>查询</span>
                <span>搜索组件类型</span>
                <span>数据字典</span>
                <span>导出</span>
                <span>操作</span>
              </div>

              <div class="column-config-list">
                <div
                  v-for="(col, index) in tableConfig.columns"
                  :key="index"
                  class="column-overview-row column-overview-grid"
                  :class="{ 'is-active': selectedTableColumnIndex === index }"
                  @click="selectTableColumn(index)"
                >
                  <div class="switch-cell">
                    <el-switch v-model="col.visible" />
                  </div>
                  <el-input v-model="col.label" size="small" placeholder="名称" />
                  <el-input v-model="col.prop" size="small" placeholder="字段名" />
                  <div class="switch-cell">
                    <el-switch v-model="col.search" />
                  </div>
                  <el-select v-model="col.searchType" size="small" placeholder="类型">
                    <el-option
                      v-for="option in searchTypeOptions"
                      :key="option.value"
                      :label="option.label"
                      :value="option.value"
                    />
                  </el-select>
                  <el-input v-model="col.dictCode" size="small" placeholder="字典编码" />
                  <div class="switch-cell">
                    <el-switch v-model="col.columnExport" />
                  </div>
                  <div class="action-cell">
                    <el-button link type="danger" @click.stop="removeTableColumn(index)">删除</el-button>
                  </div>
                </div>
              </div>
            </div>

            <div v-if="selectedTableColumn" class="config-section detail-section">
              <div class="sub-toolbar">
                <span>完整属性</span>
                <span class="detail-tip">当前字段：{{ selectedTableColumn.label || `列 ${selectedTableColumnIndex + 1}` }}</span>
              </div>
              <div class="detail-tip detail-note">
                功能名称 / 功能编码继承当前页面，仅配置名称和编码。
              </div>

              <div class="column-detail-form">
                <div class="column-detail-grid">
                  <div class="detail-field">
                    <span class="detail-label">名称</span>
                    <div class="detail-control"><el-input v-model="selectedTableColumn.label" placeholder="列名称" /></div>
                  </div>
                  <div class="detail-field">
                    <span class="detail-label">字段名</span>
                    <div class="detail-control"><el-input v-model="selectedTableColumn.prop" placeholder="字段名" /></div>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div v-else-if="component.type === 'button'" class="config-section">
          <h3 class="section-title">按钮配置</h3>
          <div class="sub-toolbar">
            <span>按钮列表</span>
            <el-button text type="primary" @click="addButton">新增按钮</el-button>
          </div>

          <div class="button-config-list">
            <div v-for="(btn, index) in buttonConfig.buttons" :key="index" class="button-config-card">
              <div class="button-card-head">
                <strong>{{ btn.buttonName || `按钮 ${index + 1}` }}</strong>
                <el-button link type="danger" @click="removeButton(index)">删除</el-button>
              </div>

              <el-form label-position="right" label-width="86px" size="small" class="button-form-grid">
                <el-row :gutter="12">
                  <el-col :span="12">
                    <el-form-item label="按钮名称">
                      <el-input v-model="btn.buttonName" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="按钮编码">
                      <el-input v-model="btn.buttonCode" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="12">
                  <el-col :span="12">
                    <el-form-item label="按钮类型">
                      <el-input v-model="btn.buttonType" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="按钮顺序">
                      <el-input-number v-model="btn.buttonOrder" :min="1" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="12">
                  <el-col :span="12">
                    <el-form-item label="功能编码">
                      <el-input v-model="btn.functionCode" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="父级编码">
                      <el-input v-model="btn.parentCode" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="12">
                  <el-col :span="12">
                    <el-form-item label="按钮操作类型">
                      <el-input v-model="btn.buttonOperationType" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="图标名称">
                      <el-input v-model="btn.iconName" />
                    </el-form-item>
                  </el-col>
                </el-row>
                <el-row :gutter="12">
                  <el-col :span="12">
                    <el-form-item label="请求地址">
                      <el-input v-model="btn.apiUrl" />
                    </el-form-item>
                  </el-col>
                  <el-col :span="12">
                    <el-form-item label="可见">
                      <el-switch v-model="btn.visible" />
                    </el-form-item>
                  </el-col>
                </el-row>
              </el-form>
            </div>
          </div>
        </div>

        <div v-else-if="component.type === 'custom-header'" class="config-section">
          <h3 class="section-title">表头配置</h3>
          <el-form label-position="right" label-width="86px" size="small">
            <el-form-item label="标题">
              <el-input v-model="headerConfig.title" />
            </el-form-item>
            <el-form-item label="描述">
              <el-input v-model="headerConfig.description" type="textarea" :rows="3" />
            </el-form-item>
          </el-form>

          <div class="sub-toolbar">
            <span>统计项</span>
            <el-button text type="primary" @click="addHeaderStat">新增统计</el-button>
          </div>

          <div class="stat-config-list">
            <div v-for="(stat, index) in headerConfig.stats" :key="index" class="stat-config-row">
              <el-input v-model="stat.label" placeholder="标签" size="small" />
              <el-input v-model="stat.value" placeholder="数值" size="small" />
              <el-input v-model="stat.tone" placeholder="样式" size="small" />
              <el-button size="small" type="danger" text @click="removeHeaderStat(index)">删除</el-button>
            </div>
          </div>
        </div>
      </template>

      <div v-else class="empty-state">
        <p>请选择一个组件开始编辑</p>
      </div>
    </el-scrollbar>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import {
  createDefaultButtonConfig,
  createDefaultHeaderConfig,
  createDefaultTableColumnConfig,
  createDefaultTableConfig,
} from '../component-presets'
import type {
  ButtonComponentConfig,
  CanvasComponent,
  HeaderComponentConfig,
  TableColumnConfig,
  TableComponentConfig
} from '../component-types'
import type { PageConfig } from '@pages/biz-tools/types'

// 属性面板接收当前组件、页面基础信息和折叠状态。
const props = defineProps<{
  component: CanvasComponent | null
  tableColumnIndex?: number
  pageConfig?: PageConfig | null
  collapsed?: boolean
  columnFocusMode?: boolean
  width?: number
}>()

// 属性面板向父级同步列选择、折叠状态、列聚焦视图和面板宽度。
const emit = defineEmits<{
  (event: 'update:tableColumnIndex', index: number): void
  (event: 'update:collapsed', collapsed: boolean): void
  (event: 'update:columnFocusMode', value: boolean): void
  (event: 'update:width', width: number): void
}>()

// 面板根节点用于测量画布可用宽度， clamp 拖拽宽度。
const panelRef = ref<HTMLElement | null>(null)
// 浮动面板当前宽度，由父级双向绑定。
const panelWidth = computed(() => props.width ?? 720)

// 当前正在编辑的画布组件。
const component = computed(() => props.component)
// 右侧属性面板是否处于折叠状态。
const isCollapsed = computed(() => props.collapsed === true)
// 是否处于列聚焦视图（由画布表头点击进入）。
const isColumnFocus = computed(() => props.columnFocusMode === true)
// 当前列表面板选中的列下标。
const selectedTableColumnIndex = ref(props.tableColumnIndex ?? 0)
// 从页面配置继承展示用的功能名称。
const pageFunctionName = computed(() => props.pageConfig?.functionName || '')
// 从页面配置继承展示用的功能编码。
const pageFunctionCode = computed(() => props.pageConfig?.functionCode || '')

// 读取列表组件配置；当前组件不是列表时返回默认配置。
const tableConfig = computed<TableComponentConfig>(() => component.value?.type === 'table'
  ? component.value.config as TableComponentConfig
  : createDefaultTableConfig())

// 读取按钮组件配置；当前组件不是按钮时返回默认配置。
const buttonConfig = computed<ButtonComponentConfig>(() => component.value?.type === 'button'
  ? component.value.config as ButtonComponentConfig
  : createDefaultButtonConfig())

// 读取自定义表头配置；当前组件不是表头时返回默认配置。
const headerConfig = computed<HeaderComponentConfig>(() => component.value?.type === 'custom-header'
  ? component.value.config as HeaderComponentConfig
  : createDefaultHeaderConfig())

// 列表列的搜索组件类型先收口一份常用选项，后面接真实组件库时再替换。
const searchTypeOptions = [
  { label: '输入框', value: 'input' },
  { label: '下拉框', value: 'select' },
  { label: '日期', value: 'date' },
  { label: '日期范围', value: 'daterange' },
  { label: '文本域', value: 'textarea' }
]

// 根据下标取得当前列表列详情。
const selectedTableColumn = computed<TableColumnConfig | null>(() => {
  return tableConfig.value.columns[selectedTableColumnIndex.value] || null
})

// 组件切换或列数量变化后，修正当前选中的列下标，避免右侧详情指向失效数据。
watch(
  () => [component.value?.id || component.value?.componentId || '', component.value?.type, tableConfig.value.columns.length],
  () => {
    if (component.value?.type !== 'table') {
      selectedTableColumnIndex.value = 0
      return
    }

    if (!tableConfig.value.columns.length) {
      selectedTableColumnIndex.value = 0
      return
    }

    if (selectedTableColumnIndex.value >= tableConfig.value.columns.length) {
      selectedTableColumnIndex.value = tableConfig.value.columns.length - 1
    }
  },
  { immediate: true }
)

// 画布表头点击后，从父组件同步当前列下标。
watch(() => props.tableColumnIndex, index => {
  if (typeof index === 'number') {
    selectedTableColumnIndex.value = index
  }
})

// 选中列表中的一列，并同步父级选中状态。
const selectTableColumn = (index: number) => {
  selectedTableColumnIndex.value = index
  emit('update:tableColumnIndex', index)
}

// 面板最小宽度。
const MIN_PANEL_WIDTH = 360
// 正在拖拽调整宽度时的上下文。
let resizeContext: { startX: number; startWidth: number; maxWidth: number } | null = null

// 左边缘拖拽手柄按下：面板贴右，向左拖 = 变宽，向右拖 = 变窄。
const startResize = (event: PointerEvent) => {
  const host = panelRef.value?.parentElement
  const maxWidth = host?.clientWidth ?? window.innerWidth
  resizeContext = {
    startX: event.clientX,
    startWidth: panelWidth.value,
    maxWidth
  }
  window.addEventListener('pointermove', handleResizeMove)
  window.addEventListener('pointerup', stopResize)
  event.preventDefault()
}

// 拖拽过程中按鼠标位移计算新宽度，并限制在最小宽度与画布宽度之间。
const handleResizeMove = (event: PointerEvent) => {
  if (!resizeContext) return
  const delta = resizeContext.startX - event.clientX
  const next = resizeContext.startWidth + delta
  const clamped = Math.max(MIN_PANEL_WIDTH, Math.min(next, resizeContext.maxWidth))
  emit('update:width', Math.round(clamped))
}

// 松开鼠标结束拖拽。
const stopResize = () => {
  resizeContext = null
  window.removeEventListener('pointermove', handleResizeMove)
  window.removeEventListener('pointerup', stopResize)
}

// 从列聚焦视图返回列表整体属性视图。
const exitColumnFocus = () => {
  emit('update:columnFocusMode', false)
}

// 在列表末尾新增一列并选中它。
const addTableColumn = () => {
  tableConfig.value.columns.push(createDefaultTableColumnConfig(tableConfig.value.columns.length + 1))
  selectedTableColumnIndex.value = tableConfig.value.columns.length - 1
}

// 删除指定列表列并修正选中下标。
const removeTableColumn = (index: number) => {
  tableConfig.value.columns.splice(index, 1)

  if (!tableConfig.value.columns.length) {
    selectedTableColumnIndex.value = 0
    return
  }

  if (selectedTableColumnIndex.value >= tableConfig.value.columns.length) {
    selectedTableColumnIndex.value = tableConfig.value.columns.length - 1
  }
}

// 新增一个带系统字段结构的默认按钮。
const addButton = () => {
  buttonConfig.value.buttons.push({
    assignFunctionCode: '',
    buttonCode: `button_${buttonConfig.value.buttons.length + 1}`,
    buttonName: `按钮${buttonConfig.value.buttons.length + 1}`,
    buttonOrder: buttonConfig.value.buttons.length + 1,
    buttonType: 'default',
    name: `按钮${buttonConfig.value.buttons.length + 1}`,
    parentCode: '',
    type: 'button',
    visible: true,
    buttonMethod: 'click',
    buttonOperationType: '',
    buttonTypeName: '',
    apiUrl: '',
    ask: '',
    configCode: '',
    doCode: '',
    functionCode: '',
    iconCode: '',
    iconEffect: '',
    iconName: '',
    iconStyle: '',
    iconUrl: '',
    queryUrl: ''
  })
}

// 删除指定按钮配置。
const removeButton = (index: number) => {
  buttonConfig.value.buttons.splice(index, 1)
}

// 新增一个自定义表头统计项。
const addHeaderStat = () => {
  headerConfig.value.stats.push({
    label: `统计${headerConfig.value.stats.length + 1}`,
    value: '0'
  })
}

// 删除指定自定义表头统计项。
const removeHeaderStat = (index: number) => {
  headerConfig.value.stats.splice(index, 1)
}
</script>

<style scoped>
/* 属性面板与画布同级，绝对定位浮在画布之上；宽度由父级绑定，可拖拽调整。 */
.right-panel {
  position: absolute;
  top: 60px;
  right: 0;
  bottom: 0;
  z-index: 20;
  max-width: 100%;
  background-color: #fff;
  min-height: 0;
  border-left: 1px solid #e4e7ed;
  box-shadow: -4px 0 16px rgba(31, 45, 61, 0.1);
  display: flex;
  flex-direction: column;
}

/* 左边缘拖拽手柄，鼠标移上去显示可调整宽度的光标。 */
.panel-resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4px;
  width: 8px;
  z-index: 21;
  cursor: col-resize;
}

.panel-resize-handle::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 3px;
  width: 2px;
  background: transparent;
  transition: background 0.2s ease;
}

.panel-resize-handle:hover::after {
  background: #1677ff;
}

.panel-header {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 20px;
  font-weight: bold;
  border-bottom: 1px solid #e4e7ed;
}

.panel-body {
  padding: 20px;
}

.config-section {
  margin-bottom: 24px;
}

.section-title {
  font-size: 14px;
  color: #909399;
  margin-bottom: 12px;
  font-weight: normal;
  text-align: left;
}

.base-info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px 16px;
}

.base-info-grid :deep(.el-form-item) {
  margin-bottom: 0;
}

.base-info-grid :deep(.el-form-item__content) {
  min-width: 0;
}

.sub-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  color: #5f6b7a;
  font-size: 13px;
}

.column-config-list,
.button-config-list,
.stat-config-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-config-row {
  display: grid;
  grid-template-columns: 1fr 1fr 100px auto;
  gap: 8px;
  align-items: center;
}

.column-config-card {
  padding: 12px;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  background: #fafbfd;
}

.column-overview {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.column-overview-grid {
  display: grid;
  grid-template-columns: 48px 96px 96px 48px 122px 96px 48px 56px;
  gap: 8px;
  align-items: center;
}

.column-overview-head {
  padding: 0 8px;
  color: #7b8698;
  font-size: 12px;
  line-height: 1.2;
}

.column-overview-row {
  padding: 10px 8px;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  background: #fafbfd;
  cursor: pointer;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.column-overview-row.is-active {
  border-color: #1677ff;
  background: #f4f9ff;
  box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.08);
}

.switch-cell,
.action-cell {
  display: flex;
  align-items: center;
  justify-content: center;
}

.detail-section {
  margin-top: 18px;
}

.detail-tip {
  color: #8a94a6;
  font-size: 12px;
}

.column-detail-form {
  margin-top: 4px;
}

.column-detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px 16px;
}

.detail-field {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr);
  gap: 10px;
  min-width: 0;
  align-items: center;
}

.detail-label {
  color: #5f6b7a;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  text-align: right;
}

.detail-control {
  min-width: 0;
}

.detail-note {
  margin-top: -4px;
  margin-bottom: 12px;
}

.width-tip {
  margin-left: 10px;
  color: #8a94a6;
  font-size: 12px;
}

/* 列聚焦视图：只留返回按钮，内部属性一行两个按合理宽度换行。 */
.focus-toolbar {
  justify-content: flex-start;
  margin-bottom: 14px;
}

.column-focus-form {
  padding: 16px;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  background: #fafbfd;
}

.column-focus-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 4px 20px;
}

.column-focus-form :deep(.el-form-item) {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 16px;
}

.column-focus-form :deep(.el-form-item:last-child) {
  margin-bottom: 0;
}

.column-focus-form :deep(.el-form-item__label) {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  text-align: right;
  padding: 0 12px 0 0;
}

.column-focus-form :deep(.el-form-item__content) {
  flex: 1;
  min-width: 0;
  margin-left: 0 !important;
  display: flex;
  align-items: center;
}

.column-focus-form :deep(.el-input),
.column-focus-form :deep(.el-select) {
  width: 100%;
}

.column-focus-form :deep(.el-input-number) {
  width: 100%;
}

.full-width-input {
  width: 100%;
}

.button-config-card {
  padding: 12px;
  border: 1px solid #e8ecf1;
  border-radius: 10px;
  background: #fafbfd;
}

/* 按钮表单的两列栅格随面板宽度自动换行，窄面板退化为单列。 */
.button-form-grid :deep(.el-row) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 0 12px;
}

.button-form-grid :deep(.el-col) {
  max-width: 100%;
  flex: 1 1 230px;
}

.button-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.empty-state {
  padding: 24px 0;
  text-align: center;
  color: #8a94a6;
}
</style>
