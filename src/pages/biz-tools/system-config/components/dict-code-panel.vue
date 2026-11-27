<script setup lang="ts">
import { onBeforeUnmount, onMounted, computed, ref, reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'

import DictCodeCreatePanel from "./dict-code-create-panel.vue"
import DictCodeUpdatePanel from "./dict-code-update-panel.vue"
import { useDictCodeStore } from "@src/store/transfer-menu"
import { parseEnum } from "@src/store/transfer-menu/dictCodeStore.ts"
import { instance } from "@src/server/index.ts"
import { useServeStore } from "@src/store/serveStoreState.ts"

type DictCodeTab = 'add-dict' | 'update-dict'

type DictCodeTabItem = {
  key: DictCodeTab
  label: string
  description: string
}

const tabList: DictCodeTabItem[] = [
  {
    key: 'add-dict',
    label: '新增字典',
    description: '处理测试环境中新增的字典，并同步到正式环境。'
  },
  {
    key: 'update-dict',
    label: '更新字典',
    description: '查询测试环境字典并更新到正式环境。'
  }
]

const activeTab = ref<DictCodeTab>('add-dict')
const dictCodeStore = useDictCodeStore()
const serveStore = useServeStore()
const createPanelRef = ref<InstanceType<typeof DictCodeCreatePanel> | null>(null)
const updatePanelRef = ref<InstanceType<typeof DictCodeUpdatePanel> | null>(null)
const createDialogVisible = ref(false)
const createSubmitting = ref(false)
// 复制弹窗及提交状态，提交期间用于锁定重复操作。
const copyDialogVisible = ref(false)
const copySubmitting = ref(false)
const createForm = reactive({
  dictTypeModule: '',
  dictTypeCode: '',
  raw: '',
  codeIndex: 1,
  valueIndex: 2
})
// 复制表单字段：目标系统、目标类型信息以及被复制的源类型编码。
const copyForm = reactive({
  dictTypeModule: '',
  dictTypeCode: '',
  dictTypeName: '',
  sourceDictTypeCode: ''
})
// 源数据字典列表的本地搜索关键字。
const copyDictSearchKeyword = ref('')
// 复制字典列表分页状态，固定每页展示 5 条。
const copyDictPagination = reactive({
  currentPage: 1,
  pageSize: 5
})
const systemSourceOptions = ref<Array<{dictCode: string, dictValue: string}>>([])
const systemSourceLoading = ref(false)
const dictTypeOptions = computed(() => dictCodeStore.dictCodeOfTest.map(item => ({
  code: item.dictTypeCode,
  name: item.dictTypeName || item.dictTypeCode
})))
// 按系统、类型编码和类型名称过滤测试环境字典列表。
const filteredCopyDictTypes = computed(() => {
  const keyword = copyDictSearchKeyword.value.trim().toLowerCase()
  if (!keyword) {
    return dictCodeStore.dictCodeOfTest
  }

  return dictCodeStore.dictCodeOfTest.filter(item => {
    return [item.dictTypeModule, item.dictTypeModuleName, item.dictTypeCode, item.dictTypeName]
      .filter(Boolean)
      .some(value => String(value).toLowerCase().includes(keyword))
  })
})
// 截取当前页字典数据，搜索过滤始终先于分页执行。
const pagedCopyDictTypes = computed(() => {
  const start = (copyDictPagination.currentPage - 1) * copyDictPagination.pageSize
  return filteredCopyDictTypes.value.slice(start, start + copyDictPagination.pageSize)
})
const parsedEnumText = computed(() => {
  if (!createForm.raw.trim()) {
    return ''
  }

  return JSON.stringify(parseEnum(createForm.raw, createForm.codeIndex, createForm.valueIndex), null, 2)
})
const loadedTabs = ref<Record<DictCodeTab, boolean>>({
  'add-dict': true,
  'update-dict': false
})
const tabReady = ref<Record<DictCodeTab, boolean>>({
  'add-dict': false,
  'update-dict': false
})
const tabRenderLoading = ref(false)
let tabMountTimer: number | null = null
let tabLoadingFinishTimer: number | null = null

const activeTabMeta = computed(() => {
  return tabList.find(item => item.key === activeTab.value) || tabList[0]
})

const mountTabAfterPaint = (tab: DictCodeTab) => {
  if (loadedTabs.value[tab]) {
    if (tabReady.value[tab]) {
      finishTabLoading()
    }

    return
  }

  if (tabMountTimer) {
    window.clearTimeout(tabMountTimer)
  }

  tabMountTimer = window.setTimeout(() => {
    loadedTabs.value[tab] = true
    tabMountTimer = null
  }, 0)
}

const finishTabLoading = () => {
  if (tabLoadingFinishTimer) {
    window.clearTimeout(tabLoadingFinishTimer)
  }

  tabLoadingFinishTimer = window.setTimeout(() => {
    if (tabReady.value[activeTab.value]) {
      tabRenderLoading.value = false
    }

    tabLoadingFinishTimer = null
  }, 80)
}

const handleTabReady = (tab: DictCodeTab) => {
  tabReady.value[tab] = true

  if (activeTab.value === tab) {
    finishTabLoading()
  }
}

const switchTab = (tab: DictCodeTab) => {
  if (tab === activeTab.value) {
    return
  }

  activeTab.value = tab
  tabRenderLoading.value = true
  mountTabAfterPaint(tab)
}

const openCreateDialog = async () => {
  createDialogVisible.value = true
  if (!systemSourceOptions.value.length && !systemSourceLoading.value) {
    systemSourceLoading.value = true
    try {
      const { Jwt, url } = serveStore.getServeDetails('test')
      const response = await instance.get(`${url}/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions?dictTypeCode=module_group&pageSize=50`, {
        headers: { Jwt }
      })
      systemSourceOptions.value = response.data?.result || []
    } catch (error) {
      console.error('加载系统来源失败', error)
    } finally {
      systemSourceLoading.value = false
    }
  }
  if (!dictCodeStore.dictCodeOfTest.length) {
    try {
      await dictCodeStore.getDictCodeTypeAll({dictTypeModule: ''})
    } catch (error) {
      console.error('加载数据字典类型失败', error)
    }
  }
}

/** 加载复制弹窗依赖的系统来源及测试环境字典。 */
const ensureCopyOptionsLoaded = async () => {
  if (!systemSourceOptions.value.length && !systemSourceLoading.value) {
    systemSourceLoading.value = true
    try {
      const { Jwt, url } = serveStore.getServeDetails('test')
      const response = await instance.get(`${url}/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions?dictTypeCode=module_group&pageSize=50`, {
        headers: { Jwt }
      })
      systemSourceOptions.value = response.data?.result || []
    } finally {
      systemSourceLoading.value = false
    }
  }
  await dictCodeStore.getDictCodeTypeAll({dictTypeModule: ''})
}

/** 打开复制弹窗并刷新可选字典，确保列表展示测试环境最新数据。 */
const openCopyDialog = async () => {
  copyDialogVisible.value = true
  try {
    await ensureCopyOptionsLoaded()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载复制表单数据失败')
  }
}

/** 关闭弹窗后清理表单和搜索条件，避免下次操作残留。 */
const resetCopyForm = () => {
  copyForm.dictTypeModule = ''
  copyForm.dictTypeCode = ''
  copyForm.dictTypeName = ''
  copyForm.sourceDictTypeCode = ''
  copyDictSearchKeyword.value = ''
  copyDictPagination.currentPage = 1
}

/** 点击表格行时同步单选值，扩大列表项的可点击区域。 */
const selectCopySource = (row: {dictTypeCode: string}) => {
  copyForm.sourceDictTypeCode = row.dictTypeCode
}

// 搜索条件变化时从第一页重新展示，避免当前页超出过滤后的页数。
watch(copyDictSearchKeyword, () => {
  copyDictPagination.currentPage = 1
})

/** 校验复制表单，并调用测试环境完整字典复制流程。 */
const submitCopyForm = async () => {
  const dictTypeModule = copyForm.dictTypeModule.trim()
  const dictTypeCode = copyForm.dictTypeCode.trim()
  const dictTypeName = copyForm.dictTypeName.trim()
  const sourceDictTypeCode = copyForm.sourceDictTypeCode.trim()
  if (!dictTypeModule) {
    ElMessage.warning('请选择系统来源')
    return
  }
  if (!dictTypeCode) {
    ElMessage.warning('请输入类型编码')
    return
  }
  if (!dictTypeName) {
    ElMessage.warning('请输入类型名称')
    return
  }
  if (!sourceDictTypeCode) {
    ElMessage.warning('请选择要复制的测试环境数据字典')
    return
  }

  copySubmitting.value = true
  try {
    // 仅当类型及全部明细新增成功后，store 才会返回完成结果。
    const result = await dictCodeStore.copyDictCode(sourceDictTypeCode, dictTypeCode, dictTypeName, dictTypeModule)
    ElMessage.success(`数据字典复制完成，共新增 ${result.itemCount} 个字典项`)
    copyDialogVisible.value = false
    resetCopyForm()
    await Promise.all([
      createPanelRef.value?.refresh?.(),
      updatePanelRef.value?.refresh?.()
    ])
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '数据字典复制失败')
  } finally {
    copySubmitting.value = false
  }
}

const resetCreateForm = () => {
  createForm.dictTypeModule = ''
  createForm.dictTypeCode = ''
  createForm.raw = ''
  createForm.codeIndex = 1
  createForm.valueIndex = 2
}

const submitCreateForm = async () => {
  const dictTypeModule = createForm.dictTypeModule.trim()
  const dictTypeCode = createForm.dictTypeCode.trim()
  if (!dictTypeCode) {
    ElMessage.warning('请输入或选择数据字典类型编码')
    return
  }
  if (!createForm.raw.trim()) {
    ElMessage.warning('请输入后端枚举内容')
    return
  }
  if (!Number.isInteger(createForm.codeIndex) || createForm.codeIndex < 1 || !Number.isInteger(createForm.valueIndex) || createForm.valueIndex < 1) {
    ElMessage.warning('参数序号必须是大于等于 1 的整数')
    return
  }

  createSubmitting.value = true
  try {
    await dictCodeStore.createDictCodeFromEnum(dictTypeCode, createForm.raw, createForm.codeIndex, createForm.valueIndex, dictTypeModule)
    ElMessage.success('数据字典新增完成')
    createDialogVisible.value = false
    resetCreateForm()
    await Promise.all([
      createPanelRef.value?.refresh?.(),
      updatePanelRef.value?.refresh?.()
    ])
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '数据字典新增失败')
  } finally {
    createSubmitting.value = false
  }
}

onMounted(() => {
  // 初始化
})

onBeforeUnmount(() => {
  if (tabMountTimer) {
    window.clearTimeout(tabMountTimer)
  }

  if (tabLoadingFinishTimer) {
    window.clearTimeout(tabLoadingFinishTimer)
  }
})
</script>

<template>
  <section class="dict-code-panel">
    <div class="panel-header">
      <div>
        <p class="panel-kicker">Dictionary Code</p>
        <h2>数据字典</h2>
      </div>
      <p class="panel-tip">查询测试环境数据字典并同步到正式环境。</p>
    </div>

    <div class="panel-tabs">
      <button
        v-for="item in tabList"
        :key="item.key"
        type="button"
        class="tab-button"
        :class="{ 'is-active': item.key === activeTab }"
        @click="switchTab(item.key)"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="panel-description">
      <strong>{{ activeTabMeta.label }}</strong>
      <span>{{ activeTabMeta.description }}</span>
    </div>

    <div class="tab-content">
      <div v-if="tabRenderLoading" class="tab-skeleton">
        <div class="skeleton-card">
          <div class="skeleton-header">
            <div class="skeleton-block skeleton-kicker"></div>
            <div class="skeleton-block skeleton-title"></div>
            <div class="skeleton-block skeleton-copy"></div>
          </div>

          <div class="skeleton-toolbar">
            <div class="skeleton-block skeleton-button"></div>
          </div>

          <div class="skeleton-table">
            <div class="skeleton-row" v-for="item in 6" :key="item">
              <div class="skeleton-block skeleton-cell short"></div>
              <div class="skeleton-block skeleton-cell medium"></div>
              <div class="skeleton-block skeleton-cell long"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="tab-pane-host" :class="{ 'is-hidden': tabRenderLoading }">
        <div v-if="loadedTabs['add-dict']" v-show="activeTab === 'add-dict'">
          <DictCodeCreatePanel
            ref="createPanelRef"
            @render-ready="handleTabReady('add-dict')"
            @open-create-dialog="openCreateDialog"
            @open-copy-dialog="openCopyDialog"
          />
        </div>

        <div v-if="loadedTabs['update-dict']" v-show="activeTab === 'update-dict'">
          <DictCodeUpdatePanel ref="updatePanelRef" @render-ready="handleTabReady('update-dict')" />
        </div>
      </div>
    </div>

    <el-dialog
      v-model="createDialogVisible"
      title="新增数据字典"
      width="900px"
      destroy-on-close
      @closed="resetCreateForm"
    >
      <el-form class="create-form" label-position="left" label-width="160px" @submit.prevent="submitCreateForm">
        <div class="create-form-grid">
          <el-form-item label="系统来源" class="dict-type-form-item">
            <el-select
              v-model="createForm.dictTypeModule"
              filterable
              clearable
              :loading="systemSourceLoading"
              class="dialog-field"
              placeholder="请选择或输入系统来源"
            >
              <el-option
                v-for="item in systemSourceOptions"
                :key="item.dictCode"
                :label="`${item.dictCode}${item.dictValue ? `（${item.dictValue}）` : ''}`"
                :value="item.dictCode"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="数据字典类型编码" required class="dict-type-form-item">
            <el-select
              v-model="createForm.dictTypeCode"
              filterable
              allow-create
              default-first-option
              clearable
              class="dialog-field"
              placeholder="请选择或输入类型编码"
            >
              <el-option
                v-for="item in dictTypeOptions"
                :key="item.code"
                :label="`${item.code}${item.name && item.name !== item.code ? `（${item.name}）` : ''}`"
                :value="item.code"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="code 参数序号" required>
            <el-input-number v-model="createForm.codeIndex" :min="1" :precision="0" controls-position="right" class="dialog-field" />
          </el-form-item>
          <el-form-item label="value 参数序号" required>
            <el-input-number v-model="createForm.valueIndex" :min="1" :precision="0" controls-position="right" class="dialog-field" />
          </el-form-item>
          <el-form-item label="后端枚举内容" required class="enum-form-item">
            <el-input
              v-model="createForm.raw"
              type="textarea"
              :rows="12"
              resize="vertical"
              class="dialog-field"
              placeholder="例如：每行一个枚举常量，如 ENABLED(编码, 描述)"
            />
          </el-form-item>
          <el-form-item label="解析结果" class="enum-form-item">
            <el-input
              :model-value="parsedEnumText"
              type="textarea"
              :rows="8"
              resize="vertical"
              readonly
              class="dialog-field parsed-enum-field"
              placeholder="输入枚举内容后，这里会显示解析出的对象集合"
            />
          </el-form-item>
        </div>
      </el-form>
      <template #footer>
        <el-button @click="createDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="createSubmitting" @click="submitCreateForm">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="copyDialogVisible"
      title="复制数据字典"
      width="min(860px, calc(100vw - 32px))"
      destroy-on-close
      @closed="resetCopyForm"
    >
      <el-form label-position="right" label-width="82px" @submit.prevent="submitCopyForm">
        <div class="copy-form-grid">
          <el-form-item label="系统来源" required>
            <el-select
              v-model="copyForm.dictTypeModule"
              filterable
              clearable
              :loading="systemSourceLoading"
              class="dialog-field"
              placeholder="请选择系统来源"
            >
              <el-option
                v-for="item in systemSourceOptions"
                :key="item.dictCode"
                :label="`${item.dictCode}${item.dictValue ? `（${item.dictValue}）` : ''}`"
                :value="item.dictCode"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="类型编码" required>
            <el-input
              v-model="copyForm.dictTypeCode"
              maxlength="100"
              show-word-limit
              placeholder="请输入复制后的新类型编码"
            />
          </el-form-item>
          <el-form-item label="类型名称" required>
            <el-input
              v-model="copyForm.dictTypeName"
              maxlength="100"
              show-word-limit
              placeholder="请输入复制后的新类型名称"
            />
          </el-form-item>
        </div>

        <el-form-item label="测试环境数据字典列表" required class="copy-dict-list-field">
          <el-input
            v-model="copyDictSearchKeyword"
            clearable
            class="copy-dict-search"
            placeholder="搜索系统来源、类型编码或类型名称"
          />
          <el-table
            :data="pagedCopyDictTypes"
            row-key="dictTypeCode"
            height="300"
            border
            highlight-current-row
            empty-text="暂无匹配的数据字典"
            class="copy-dict-table"
            @row-click="selectCopySource"
          >
            <el-table-column width="58" align="center">
              <template #default="scope">
                <el-radio
                  v-model="copyForm.sourceDictTypeCode"
                  :value="scope.row.dictTypeCode"
                  :aria-label="`选择 ${scope.row.dictTypeCode}`"
                >
                  <span class="radio-label-placeholder"></span>
                </el-radio>
              </template>
            </el-table-column>
            <el-table-column prop="dictTypeModuleName" label="系统来源" min-width="130" />
            <el-table-column prop="dictTypeCode" label="类型编码" min-width="210" show-overflow-tooltip />
            <el-table-column prop="dictTypeName" label="类型名称" min-width="180" show-overflow-tooltip />
          </el-table>
          <el-pagination
            v-model:current-page="copyDictPagination.currentPage"
            :page-size="copyDictPagination.pageSize"
            :total="filteredCopyDictTypes.length"
            layout="prev, pager, next"
            class="copy-dict-pagination"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :disabled="copySubmitting" @click="copyDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="copySubmitting" @click="submitCopyForm">确认复制</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<style scoped lang="less">
.dict-code-panel {
  min-height: 400px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.panel-kicker {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #ea580c;
}

.panel-header h2 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  color: #172033;
}

.panel-tip {
  margin: 0;
  font-size: 13px;
  line-height: 1.6;
  color: #5d697f;
  max-width: 480px;
}

.dialog-field {
  width: 100%;
}

.create-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 16px;
}

.create-form-grid :deep(.el-form-item) {
  min-width: 0;
}

.create-form-grid :deep(.el-form-item__label) {
  justify-content: flex-start;
  padding-right: 10px;
  white-space: nowrap;
}

.enum-form-item {
  grid-column: 1 / -1;
}

.dict-type-form-item {
  grid-column: 1 / -1;
}

.parsed-enum-field :deep(textarea) {
  font-family: Consolas, "Courier New", monospace;
  background: #f8fafc;
}

.copy-form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0 18px;
}

.copy-form-grid :deep(.el-form-item) {
  min-width: 0;
}

.copy-form-grid :deep(.el-form-item__label) {
  align-items: center;
  justify-content: flex-end;
  padding-right: 12px;
}

.copy-form-grid :deep(.el-form-item__content) {
  min-width: 0;
}

.copy-dict-list-field {
  margin-top: 2px;
  display: flex;
  flex-direction: column;
  align-items: stretch;
}

.copy-dict-list-field :deep(.el-form-item__label) {
  width: auto !important;
  height: auto;
  justify-content: flex-start;
  margin: 0 0 8px !important;
  padding: 0;
  text-align: left;
}

.copy-dict-list-field :deep(.el-form-item__content) {
  width: 100%;
  flex: none;
  margin-left: 0 !important;
  display: block;
}

.copy-dict-search {
  margin-bottom: 12px;
}

.copy-dict-table {
  width: 100%;
}

.copy-dict-table :deep(.el-radio) {
  height: 24px;
  margin-right: 0;
}

.copy-dict-table :deep(.el-radio__label) {
  display: none;
}

.radio-label-placeholder {
  display: none;
}

.copy-dict-pagination {
  justify-content: flex-end;
  margin-top: 12px;
}

@media (max-width: 720px) {
  .copy-form-grid {
    grid-template-columns: 1fr;
  }
}

.panel-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 18px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(28, 44, 75, 0.08);
}

.tab-button {
  min-width: 120px;
  height: 38px;
  padding: 0 16px;
  border: 1px solid #d0d5dd;
  border-radius: 8px;
  background: #fff;
  color: #344054;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease;

  &:hover {
    border-color: #1677ff;
    color: #1677ff;
  }

  &.is-active {
    border-color: #1677ff;
    background: #eff6ff;
    color: #1677ff;
  }
}

.panel-description {
  margin-bottom: 20px;
  padding: 12px 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  border-left: 3px solid #1677ff;
  background: #f8fafc;

  strong {
    font-size: 14px;
    font-weight: 600;
    color: #172033;
  }

  span {
    font-size: 13px;
    color: #5d697f;
  }
}

.tab-content {
  position: relative;
  min-height: 400px;
}

.tab-skeleton {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.skeleton-card {
  padding: 24px;
  background: #fff;
  border-radius: 16px;
}

.skeleton-header {
  margin-bottom: 24px;
}

.skeleton-block {
  background: linear-gradient(90deg, #f0f2f5 25%, #e8eaed 50%, #f0f2f5 75%);
  background-size: 200% 100%;
  animation: skeleton-loading 1.5s ease-in-out infinite;
  border-radius: 4px;
}

@keyframes skeleton-loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.skeleton-kicker {
  width: 80px;
  height: 12px;
  margin-bottom: 8px;
}

.skeleton-title {
  width: 160px;
  height: 24px;
  margin-bottom: 16px;
}

.skeleton-copy {
  width: 70%;
  height: 14px;
}

.skeleton-toolbar {
  margin-bottom: 20px;
  display: flex;
  gap: 12px;
}

.skeleton-button {
  width: 120px;
  height: 38px;
}

.skeleton-table {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.skeleton-row {
  display: flex;
  gap: 16px;
  align-items: center;
}

.skeleton-cell {
  height: 20px;

  &.short {
    width: 15%;
  }

  &.medium {
    width: 25%;
  }

  &.long {
    width: 35%;
  }
}

.tab-pane-host {
  &.is-hidden {
    visibility: hidden;
    position: absolute;
    pointer-events: none;
  }
}

@media (max-width: 960px) {
  .panel-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .panel-tip {
    max-width: none;
  }

  .create-form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .panel-tabs {
    width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar {
      display: none;
    }
  }

  .tab-button {
    flex: 1 1 calc(50% - 10px);
  }
}

@media (max-width: 560px) {
  .create-form-grid {
    grid-template-columns: 1fr;
  }

  .enum-form-item {
    grid-column: auto;
  }

  .tab-button {
    flex-basis: 100%;
  }
}
</style>
