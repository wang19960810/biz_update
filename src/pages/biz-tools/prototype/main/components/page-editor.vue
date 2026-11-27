<template>
  <div class="page-editor">
    <!-- 组件选择面板 -->
    <ComponentPalette
      ref="componentPaletteRef"
      :context-type="paletteContextType"
      :collapsed="paletteCollapsed"
      @update:collapsed="paletteCollapsed = $event"
      @create="handleComponentCreate"
    />

    <main class="main-workspace">
      <header class="top-toolbar">
        <div class="toolbar-left">
          <el-button text :icon="icons.Back" @click="emit('back')">返回列表</el-button>
          <span class="divider">|</span>
          <el-button-group>
            <el-button :icon="icons.Undo" />
            <el-button :icon="icons.Redo" />
          </el-button-group>
          <span class="divider">|</span>
          <el-select v-model="deviceType" placeholder="选择设备" style="width: 120px">
            <el-option label="PC端" value="pc" />
            <el-option label="移动端" value="mobile" />
          </el-select>
          <span class="editor-title">{{ selectedMenu?.comment }}</span>
        </div>
        <div class="toolbar-right">
          <el-button
            v-if="currentCanvasComponents.length"
            type="primary"
            :loading="saving"
            @click="saveComponents"
          >
            保存组件
          </el-button>
        </div>
      </header>

      <div
        class="canvas-area"
        :class="{ 'is-dragging': canvasDragActive }"
        @pointerdown.capture="handleCanvasAreaPointerDown"
        @dragover.prevent="handleCanvasDragOver"
        @dragleave="handleCanvasDragLeave"
        @click="handleCanvasAreaClick"
        @drop.prevent="handleCanvasDrop"
      >
        <div ref="canvasContentRef" class="canvas-content">
          <div v-if="!currentCanvasComponents.length" class="drop-placeholder">
            <el-icon :size="42">
              <component :is="icons.Plus" />
            </el-icon>
            <strong>拖动组件到这里</strong>
            <span>从左侧选择组件，拖入后开始编辑属性</span>
          </div>

          <template v-for="(component, index) in currentCanvasComponents" :key="component.id">
            <!-- 插入线直接放在目标卡片前面，实时反馈组件最终会落在哪个位置。 -->
            <div
              v-if="shouldShowDropIndicator(index)"
              class="drop-indicator"
              aria-hidden="true"
            />

            <div
              class="canvas-component-card"
              :data-component-id="component.id"
              :class="{
                'is-selected': selectedCanvasComponent?.id === component.id,
                'is-button-card': component.type === 'button'
              }"
              @click="handleCanvasComponentClick(component.id)"
            >
              <div
                v-if="component.type === 'table'"
                class="system-list"
                :style="getListStyle(component)"
              >
                <!-- 查询区：由列的「是否查询」与「查询组件类型」配置生成。 -->
                <div v-if="getSearchColumns(component).length" class="system-search">
                  <div class="system-search-fields">
                    <div
                      v-for="column in getSearchColumns(component)"
                      :key="column.prop"
                      class="system-search-field"
                    >
                      <span class="system-search-label">{{ column.label }}</span>
                      <el-select
                        v-if="column.searchType === 'select'"
                        v-model="getQueryValues(component)[column.prop]"
                        :placeholder="getSearchPlaceholder(column)"
                        size="small"
                        clearable
                        class="system-search-control"
                      >
                        <el-option label="选项一" value="option1" />
                        <el-option label="选项二" value="option2" />
                      </el-select>
                      <el-date-picker
                        v-else-if="column.searchType === 'date' || column.searchType === 'daterange'"
                        v-model="getQueryValues(component)[column.prop]"
                        :type="column.searchType === 'daterange' ? 'daterange' : 'date'"
                        size="small"
                        :placeholder="getSearchPlaceholder(column)"
                        class="system-search-control"
                      />
                      <el-input
                        v-else
                        v-model="getQueryValues(component)[column.prop]"
                        :type="column.searchType === 'textarea' ? 'textarea' : 'text'"
                        :placeholder="getSearchPlaceholder(column)"
                        size="small"
                        clearable
                        class="system-search-control"
                      />
                    </div>
                    <div class="system-search-actions">
                      <el-button type="primary" size="small" @click.stop="handleQuerySubmit">查询</el-button>
                      <el-button size="small" @click.stop="handleQueryReset(component)">重置</el-button>
                    </div>
                  </div>
                </div>

                <!-- 表格自身滚动：列总宽超出列表宽度时显示横向滚动条。 -->
                <div class="table-scroll">
                <!-- 表头可点击，点击后只编辑当前列。 -->
                <table class="canvas-table">
                  <thead>
                    <tr>
                      <th
                        v-if="getTableSelectionMode(component) !== 'none'"
                        class="selection-cell"
                      />
                      <th
                        v-for="(column, columnIndex) in getVisibleTableColumns(component)"
                        :key="column.prop"
                        :style="getTableColumnStyle(column)"
                        :class="{ 'is-active': isActiveTableColumn(component, columnIndex) }"
                        @click.stop="handleTableHeaderClick(component, columnIndex)"
                      >
                        {{ column.label }}
                        <span class="table-sort-mark">▼</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, rowIndex) in getPreviewRows(component)" :key="rowIndex">
                      <td
                        v-if="getTableSelectionMode(component) !== 'none'"
                        class="selection-cell"
                      >
                        <el-checkbox disabled />
                      </td>
                      <td
                        v-for="column in getVisibleTableColumns(component)"
                        :key="column.prop"
                      >
                        {{ row[column.prop] }}
                      </td>
                    </tr>
                  </tbody>
                </table>
                </div>
              </div>

              <template v-else-if="component.type === 'button'">
                <div class="button-preview">
                  <el-button
                    v-for="btn in getButtonItems(component)"
                    :key="btn.buttonCode"
                    class="canvas-action-btn"
                    :type="btn.buttonType === 'primary' ? 'primary' : 'default'"
                  >
                    {{ btn.buttonName }}
                  </el-button>
                </div>
              </template>

              <template v-else>
                <div class="header-preview">
                  <div class="header-preview-main">
                    <strong>{{ getHeaderTitle(component) }}</strong>
                    <p>{{ getHeaderDescription(component) }}</p>
                  </div>
                  <div class="header-preview-stats">
                    <span v-for="stat in getHeaderStats(component)" :key="stat.label" class="header-stat">
                      {{ stat.label }} <strong>{{ stat.value }}</strong>
                    </span>
                  </div>
                </div>
              </template>
            </div>
          </template>

          <!-- 最后一个位置没有后置卡片，需要单独渲染插入线。 -->
          <div
            v-if="shouldShowDropIndicator(currentCanvasComponents.length)"
            class="drop-indicator"
            aria-hidden="true"
          />
        </div>
      </div>

      <!-- 属性设置作为浮动层叠加在画布之上，宽度可拖动、最大覆盖整个画布。 -->
      <ComponentPropertyPanel
        :component="selectedCanvasComponent"
        :page-config="selectedMenu?.pageConfig || null"
        :table-column-index="selectedCanvasComponent ? getSelectedTableColumnIndex(selectedCanvasComponent) : 0"
        :collapsed="propertyPanelCollapsed"
        :column-focus-mode="columnFocusMode"
        :width="propertyPanelWidth"
        @update:table-column-index="handleTableColumnIndexChange"
        @update:collapsed="handlePropertyPanelCollapsedChange"
        @update:column-focus-mode="columnFocusMode = $event"
        @update:width="propertyPanelWidth = $event"
      />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import type { MenuItem } from '@pages/biz-tools/types'
import ComponentPalette from './component-palette.vue'
import ComponentPropertyPanel from './component-property-panel.vue'
import type {
  ButtonComponentConfig,
  CanvasComponent,
  CanvasComponentType,
  ComponentCreatePayload,
  HeaderComponentConfig,
  TableComponentConfig
} from '../component-types'
import {
  createLocalComponentData,
  restoreCanvasComponent
} from '../component-storage'
import {
  createDefaultComponentConfig,
  createDefaultComponentName,
  getComponentTypeLabel
} from '../component-presets'
import {
  loadPageBuilderPageData,
  savePageBuilderPageData
} from '../page-builder-api'

const props = defineProps<{
  // 当前正在编辑的菜单节点。
  menu: MenuItem
}>()

const emit = defineEmits<{
  (event: 'back'): void
}>()

// 统一收口图标引用，模板里直接取别名即可。
const icons = {
  Undo: ElementPlusIconsVue.RefreshLeft,
  Redo: ElementPlusIconsVue.RefreshRight,
  Plus: ElementPlusIconsVue.Plus,
  Back: ElementPlusIconsVue.ArrowLeft
}

// 组件选择面板的折叠状态。
const paletteCollapsed = ref(false)
const deviceType = ref('pc')
// 当前正在配置的菜单，由父级列表传入。
const selectedMenu = computed(() => props.menu)
// 组件面板实例，用于打开列表配置弹窗。
const componentPaletteRef = ref<InstanceType<typeof ComponentPalette> | null>(null)
// 当前页面的画布组件，按菜单 ID 分组，切换菜单时不会丢失本次编辑结果。
const canvasComponentsByMenu = reactive<Record<string, CanvasComponent[]>>({})
// 按菜单记录当前选中的组件 ID，切换菜单后可以恢复选中状态。
const selectedComponentIdByMenu = reactive<Record<string, string>>({})
// 按组件实例记录当前选中的列表列，画布表头和右侧属性面板共用这个状态。
const selectedTableColumnIndexByComponent = reactive<Record<string, number>>({})
// 右侧属性面板默认收起，点击画布组件后再展开。
const propertyPanelCollapsed = ref(true)
// 浮动属性面板宽度，可拖拽调整，最大为画布宽度（面板组件内部负责 clamp）。
const propertyPanelWidth = ref(720)
// 属性面板视图：点表头进入单列属性模式，点组件其它区域回到列表属性模式。
const columnFocusMode = ref(false)
// 是否正在把组件拖入当前画布。
const canvasDragActive = ref(false)
// 当前保存请求是否正在执行。
const saving = ref(false)
// 已经加载过页面数据的页面 ID，避免重复请求。
const loadedPageIds = new Set<string>()
// 当前一次拖拽在画布中的目标插入位置；配置弹窗确认后仍使用这个位置。
const pendingComponentInsertIndex = ref<number | null>(null)
// 画布 DOM 引用，用于读取卡片的真实屏幕位置。
const canvasContentRef = ref<HTMLElement | null>(null)

// 页面 ID 由服务端按菜单编码生成；已有数据库映射优先使用 pageId。
const resolvePageId = (menu: MenuItem) => {
  if (menu.pageId) {
    return menu.pageId
  }

  const pageCode = String(menu.builderType === 'page' ? menu.code : menu.parentCode || '').trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

  return pageCode ? `page_${pageCode}` : ''
}

// 选择画布中的某个组件，右侧属性面板随之联动。
const selectCanvasComponent = (componentId: string) => {
  const menuId = selectedMenu.value?.id

  if (!menuId) {
    return
  }

  selectedComponentIdByMenu[menuId] = componentId
}

// 点击组件（非表头）时展开属性面板并回到列表整体属性视图。
const handleCanvasComponentClick = (componentId: string) => {
  propertyPanelCollapsed.value = false
  columnFocusMode.value = false
  selectCanvasComponent(componentId)
}

// 点击画布空白处收起属性面板。
const handleCanvasAreaPointerDown = (event: PointerEvent) => {
  const target = event.target as HTMLElement | null

  if (target?.closest('.canvas-component-card')) {
    return
  }

  propertyPanelCollapsed.value = true
}

// 兜底处理普通 click，保证某些浏览器/组件组合下也能收起。
const handleCanvasAreaClick = (event: MouseEvent) => {
  const target = event.target as HTMLElement | null

  if (target?.closest('.canvas-component-card')) {
    return
  }

  propertyPanelCollapsed.value = true
}

// 统一处理属性面板的折叠状态更新，避免模板里直接赋值。
const handlePropertyPanelCollapsedChange = (collapsed: boolean) => {
  propertyPanelCollapsed.value = collapsed
}

// 获取当前列表组件在画布上选中的列下标。
const getSelectedTableColumnIndex = (component: CanvasComponent) => {
  return selectedTableColumnIndexByComponent[component.id] ?? 0
}

// 把画布可见列的索引换成完整列索引；属性面板按完整列顺序编辑。
const resolveFullColumnIndex = (component: CanvasComponent, visibleIndex: number) => {
  const column = getVisibleTableColumns(component)[visibleIndex]

  if (!column) {
    return -1
  }

  return getTableColumns(component).findIndex(item => item.prop === column.prop)
}

// 列表整体宽度：配置指定则用固定宽（列多时自身滚动），否则铺满画布可用宽度。
const getListStyle = (component: CanvasComponent) => {
  const config = component.config as TableComponentConfig
  const width = config?.width
  return width && width > 0 ? { width: `${width}px` } : { width: '100%' }
}

// 表头列宽样式，沿用列配置里的固定宽/最小宽。
const getTableColumnStyle = (column: { width?: number; minWidth?: number }) => {
  return {
    width: column.width ? `${column.width}px` : undefined,
    minWidth: column.minWidth ? `${column.minWidth}px` : undefined
  }
}

// 判断可见列是否就是属性面板当前正在编辑的列。
const isActiveTableColumn = (component: CanvasComponent, visibleIndex: number) => {
  return selectedCanvasComponent.value?.id === component.id
    && resolveFullColumnIndex(component, visibleIndex) === getSelectedTableColumnIndex(component)
}

// 点击画布列表表头时，展开属性面板并切到列聚焦视图，只配置当前列。
const handleTableHeaderClick = (component: CanvasComponent, visibleIndex: number) => {
  selectCanvasComponent(component.id)
  propertyPanelCollapsed.value = false
  columnFocusMode.value = true

  const index = resolveFullColumnIndex(component, visibleIndex)

  if (index >= 0) {
    selectedTableColumnIndexByComponent[component.id] = index
  }
}

// 右侧属性面板切换列时，同步回画布状态，保证再次点击组件后仍然定位到当前列。
const handleTableColumnIndexChange = (index: number) => {
  const component = selectedCanvasComponent.value

  if (component?.type === 'table') {
    selectedTableColumnIndexByComponent[component.id] = index
  }
}

// 当前菜单对应的画布组件列表。
const currentCanvasComponents = computed(() => {
  const menuId = selectedMenu.value?.id
  return menuId ? (canvasComponentsByMenu[menuId] || []) : []
})

// 当前菜单选中的画布组件。
const selectedCanvasComponent = computed(() => {
  const menuId = selectedMenu.value?.id

  if (!menuId) {
    return null
  }

  const selectedId = selectedComponentIdByMenu[menuId]
  return currentCanvasComponents.value.find(item => item.id === selectedId) || currentCanvasComponents.value[0] || null
})

const paletteContextType = computed(() => {
  if (selectedMenu.value?.builderType === 'form') {
    return 'form' as const
  }

  if (selectedMenu.value?.builderType === 'list') {
    return 'list' as const
  }

  return null
})

// 按画布中卡片的真实位置计算组件应插入的数组下标。
// 按钮是行内横排，同一行内要用 X 判断左右；其它组件独占一行，用 Y 判断上下。
const resolveComponentInsertIndex = (event: DragEvent) => {
  const cards = Array.from(
    canvasContentRef.value?.querySelectorAll<HTMLElement>('.canvas-component-card') || []
  )

  if (!cards.length) {
    return 0
  }

  let lastRect: DOMRect | null = null
  for (const [index, card] of cards.entries()) {
    const rect = card.getBoundingClientRect()
    const isButton = card.classList.contains('is-button-card')

    if (isButton && lastRect && Math.abs(rect.top - lastRect.top) < 4) {
      // 与前一个按钮同一行：鼠标在按钮中线左侧则插到它前面。
      if (event.clientX < rect.left + rect.width / 2) {
        return index
      }
    } else if (event.clientY < rect.top + rect.height / 2) {
      // 换行或独占整行的组件：沿用 Y 中线判断。
      return index
    }

    lastRect = rect
  }

  // 鼠标落在所有卡片中线之后时，组件应追加到列表末尾。
  return cards.length
}

// 只在拖拽中的目标下标与当前插入槽位一致时显示落点提示。
const shouldShowDropIndicator = (index: number) => {
  return canvasDragActive.value
    && pendingComponentInsertIndex.value === index
    && currentCanvasComponents.value.length > 0
}

// 处理组件拖入画布上方的视觉状态，并实时记录预计插入位置。
const handleCanvasDragOver = (event: DragEvent) => {
  canvasDragActive.value = true
  pendingComponentInsertIndex.value = resolveComponentInsertIndex(event)
}

// 拖拽离开画布时取消高亮。
const handleCanvasDragLeave = (event: DragEvent) => {
  const currentTarget = event.currentTarget as HTMLElement | null
  const relatedTarget = event.relatedTarget as Node | null

  if (currentTarget && relatedTarget && currentTarget.contains(relatedTarget)) {
    return
  }

  canvasDragActive.value = false
  pendingComponentInsertIndex.value = null
}

// 接收组件面板拖拽，列表需要先经过配置弹窗再创建实例。
const handleCanvasDrop = (event: DragEvent) => {
  canvasDragActive.value = false
  pendingComponentInsertIndex.value = resolveComponentInsertIndex(event)
  const componentType = event.dataTransfer?.getData('component-type')

  if (componentType !== 'table' && componentType !== 'button' && componentType !== 'custom-header') {
    pendingComponentInsertIndex.value = null
    return
  }

  if (componentType === 'table') {
    componentPaletteRef.value?.openTableConfig('drop')
    return
  }

  if (componentType === 'button') {
    componentPaletteRef.value?.openButtonConfig('drop')
    return
  }

  handleComponentCreate({
    type: componentType as CanvasComponentType,
    config: createDefaultComponentConfig(componentType as CanvasComponentType),
    source: 'drop'
  })
}

// 配置完成后把组件实例放入当前页面画布。
const handleComponentCreate = (payload: ComponentCreatePayload) => {
  const menuId = selectedMenu.value?.id

  if (!menuId) {
    ElMessage.warning('请先选择列表或表单节点')
    return
  }

  const components = canvasComponentsByMenu[menuId] || (canvasComponentsByMenu[menuId] = [])
  const component: CanvasComponent = {
    id: `canvas_${payload.type}_${Date.now()}`,
    type: payload.type,
    name: createDefaultComponentName(payload.type),
    config: payload.config
  }

  const insertIndex = payload.source !== 'drop' || pendingComponentInsertIndex.value == null
    ? components.length
    : Math.max(0, Math.min(pendingComponentInsertIndex.value, components.length))

  components.splice(insertIndex, 0, component)
  pendingComponentInsertIndex.value = null
  selectedComponentIdByMenu[menuId] = component.id
  ElMessage.success(`${getComponentTypeLabel(payload.type)}组件已添加到画布`)
}

// 从联合类型组件里读取列表配置，模板里不再直接访问联合属性。
const getTableConfig = (component: CanvasComponent) => component.config as TableComponentConfig

const getButtonConfig = (component: CanvasComponent) => component.config as ButtonComponentConfig

const getHeaderConfig = (component: CanvasComponent) => component.config as HeaderComponentConfig

const getTableSelectionMode = (component: CanvasComponent) => {
  return component.type === 'table' ? getTableConfig(component).selectionMode : 'none'
}

const getTableColumns = (component: CanvasComponent) => {
  return component.type === 'table' ? getTableConfig(component).columns : []
}

// 只渲染列表里开启显隐状态的列。
const getVisibleTableColumns = (component: CanvasComponent) => {
  return getTableColumns(component).filter(column => column.visible !== false)
}

// 查询字段：开启「是否查询」的列，用来在列表上方生成查询组件。
const getSearchColumns = (component: CanvasComponent) => {
  return getTableColumns(component).filter(column => column.search === true)
}

// 各列表组件的查询表单值，按组件 ID 独立保存，切换组件不丢失输入。
const queryValuesByComponent = reactive<Record<string, Record<string, string>>>({})
const getQueryValues = (component: CanvasComponent) => {
  if (!queryValuesByComponent[component.id]) {
    queryValuesByComponent[component.id] = {}
  }
  return queryValuesByComponent[component.id]
}

// 按列的查询组件类型返回占位文案。
const getSearchPlaceholder = (column: { label?: string; searchType?: string }) => {
  const typeLabel = column.searchType === 'select' ? '请选择'
    : column.searchType === 'date' || column.searchType === 'daterange' ? '选择日期'
      : '请输入'
  return `${typeLabel}${column.label || ''}`
}

// 查询区操作在画布里只做视觉预览，不触发真实请求。
const handleQuerySubmit = () => {
  ElMessage.info('查询操作仅在预览中展示，配置已完成')
}

const handleQueryReset = (component: CanvasComponent) => {
  queryValuesByComponent[component.id] = {}
}

const getButtonItems = (component: CanvasComponent) => {
  return component.type === 'button' ? getButtonConfig(component).buttons : []
}

const getHeaderStats = (component: CanvasComponent) => {
  return component.type === 'custom-header' ? getHeaderConfig(component).stats : []
}

const getHeaderTitle = (component: CanvasComponent) => {
  return component.type === 'custom-header' ? getHeaderConfig(component).title : ''
}

const getHeaderDescription = (component: CanvasComponent) => {
  return component.type === 'custom-header' ? getHeaderConfig(component).description : ''
}

// 从本地数据库加载当前菜单的组件。
const loadComponentsForMenu = async (menu: MenuItem) => {
  // 菜单容器节点不需要加载画布数据。
  if (!menu.id || menu.builderType === 'folder') {
    return
  }

  const pageId = resolvePageId(menu)

  if (!pageId || loadedPageIds.has(pageId)) {
    return
  }

  try {
    const response = await loadPageBuilderPageData(pageId)
    const pageData = response.data?.data
    const storedComponents = Array.isArray(pageData?.renderData?.components)
      ? pageData.renderData.components
      : []

    canvasComponentsByMenu[menu.id] = storedComponents
      .filter((item: { menuId?: string }) => item.menuId === menu.id)
      .map(restoreCanvasComponent)
    loadedPageIds.add(pageId)
    selectedComponentIdByMenu[menu.id] = canvasComponentsByMenu[menu.id]?.[0]?.id || ''
  } catch {
    // 页面还没有完成本地生成时，或者是菜单节点请求404，先展示空画布。
    canvasComponentsByMenu[menu.id] = []
    selectedComponentIdByMenu[menu.id] = ''
  }
}

// 保存当前菜单的组件到本地数据库。
const saveComponents = async () => {
  const menu = selectedMenu.value

  if (!menu || !menu.id) {
    ElMessage.warning('请先选择菜单')
    return
  }

  const components = currentCanvasComponents.value
  const pageId = resolvePageId(menu)

  if (!pageId) {
    ElMessage.warning('当前菜单尚未关联页面数据')
    return
  }

  saving.value = true

  try {
    const localData = components.map((comp, index) =>
      createLocalComponentData(comp, menu, pageId, index)
    )

    await savePageBuilderPageData(pageId, {
      menuId: menu.id,
      components: localData
    })

    // 标记所有组件为已保存
    components.forEach((comp, index) => {
      const savedData = localData[index]
      comp.saved = true
      if (savedData) {
        comp.componentId = savedData.componentId
      }
    })

    ElMessage.success('组件已保存')
    loadedPageIds.add(pageId)
    console.info('[PageBuilder] 组件已保存到页面数据文件', localData)
  } catch (error) {
    const message = error instanceof Error ? error.message : '保存失败'
    ElMessage.error(message)
  } finally {
    saving.value = false
  }
}

// 生成空数据行，让用户在画布中直接看到列结构。
const getPreviewRows = (component: CanvasComponent) => {
  const columns = getVisibleTableColumns(component)

  return Array.from({ length: 3 }, (_, rowIndex) => {
    return Object.fromEntries(columns.map(column => [
      column.prop,
      `${column.label || '列'} ${rowIndex + 1}`
    ]))
  })
}

// 父级切换到另一个菜单时，重置编辑器瞬态状态并加载对应画布数据。
watch(
  () => props.menu,
  (menu, previous) => {
    if (previous && menu?.id === previous.id) {
      return
    }

    propertyPanelCollapsed.value = true
    pendingComponentInsertIndex.value = null
    canvasDragActive.value = false

    if (menu && menu.builderType !== 'folder' && !canvasComponentsByMenu[menu.id]) {
      void loadComponentsForMenu(menu)
    }
  },
  { immediate: true }
)
</script>

<style scoped>
/* 独立编辑器：由父级控制占据右侧剩余宽度，收起时宽度归零但仍保留编辑状态。 */
.page-editor {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  height: 100%;
  display: flex;
  overflow: hidden;
  background-color: #f0f2f5;
  transition: flex-basis 0.22s ease, opacity 0.22s ease;
}

.main-workspace {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: #f0f2f5;
}

.top-toolbar {
  flex: 0 0 60px;
  min-width: 0;
  height: 60px;
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.divider {
  color: #dcdfe6;
}

.editor-title {
  color: #5f6b7a;
  font-size: 13px;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.canvas-area {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  padding: 16px;
  display: block;
  transition: background-color 0.2s ease;
}

.canvas-area.is-dragging {
  background: #e9f4ff;
}

.canvas-content {
  width: auto;
  min-width: 0;
  min-height: 100%;
  /* 左侧贴齐画布内边距，右侧预留间距，避免内容贴边。 */
  margin: 0 32px 0 0;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-content: flex-start;
  justify-content: flex-start;
  gap: 12px 8px;
}

/* 拖拽组件的预期落点，独占一行，避免影响按钮横排。 */
.drop-indicator {
  flex: 0 0 100%;
  height: 3px;
  min-height: 3px;
  border-radius: 999px;
  background: #1677ff;
  box-shadow: 0 0 0 3px rgba(22, 119, 255, 0.12);
}

.drop-placeholder {
  flex: 0 0 100%;
  box-sizing: border-box;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #1677ff;
  border: 2px dashed #b7d7ff;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.76);
}

.drop-placeholder strong {
  color: #172033;
  font-size: 18px;
}

.drop-placeholder span {
  color: #8a94a6;
  font-size: 13px;
}

/* 组件容器不带任何边框/底色，尽量还原真实页面；按钮组件按内容宽度行内排列。 */
.canvas-component-card {
  flex: 0 0 100%;
  box-sizing: border-box;
  padding: 0;
  background: transparent;
  cursor: pointer;
}

.canvas-component-card.is-button-card {
  flex: 0 0 auto;
  max-width: 100%;
}

/* 选中态不绘制任何边框，属性面板的展开即为反馈。 */

.system-search {
  margin-bottom: 14px;
}

.system-search-fields {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 16px;
}

.system-search-field {
  display: flex;
  align-items: center;
  gap: 8px;
}

.system-search-label {
  flex-shrink: 0;
  color: #606266;
  font-size: 13px;
}

.system-search-control {
  width: 180px;
}

.system-search-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 列表宽度由配置控制；表格总宽超出时自身出现横向滚动条。 */
.system-list {
  max-width: 100%;
}

.table-scroll {
  width: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

.canvas-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: auto;
  font-size: 13px;
  border-top: 1px solid #ebeef5;
  border-bottom: 1px solid #ebeef5;
}

.canvas-table th,
.canvas-table td {
  padding: 8px 12px;
  color: #606266;
  text-align: left;
  white-space: nowrap;
  border-bottom: 1px solid #ebeef5;
}

.canvas-table th {
  position: relative;
  background: #f5f7fa;
  color: #303133;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
}

.canvas-table th:hover {
  background: #ecf5ff;
  color: #1677ff;
}

.canvas-table th.is-active {
  background: #e6f4ff;
  color: #1677ff;
}

.canvas-table th.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1px;
  height: 2px;
  background: #1677ff;
}

.table-sort-mark {
  margin-left: 4px;
  color: #a8abb2;
  font-size: 10px;
}

.canvas-table tbody tr:last-child td {
  border-bottom: none;
}

.canvas-table .selection-cell {
  width: 45px;
  text-align: center;
  cursor: default;
}

.button-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.button-preview :deep(.canvas-action-btn) {
  min-height: 32px;
  padding: 6px 16px;
  font-size: 13px;
}

.header-preview {
  padding: 14px 16px;
  border: 1px dashed #d9e2ef;
  border-radius: 12px;
  background: linear-gradient(180deg, #fbfdff, #f8fbff);
}

.header-preview-main {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.header-preview-main p {
  margin: 0;
  color: #667085;
  font-size: 13px;
  line-height: 1.5;
}

.header-preview-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.header-stat {
  padding: 6px 10px;
  display: flex;
  align-items: center;
  gap: 6px;
  border-radius: 999px;
  background: #eef4ff;
  color: #3555aa;
  font-size: 12px;
}
</style>
