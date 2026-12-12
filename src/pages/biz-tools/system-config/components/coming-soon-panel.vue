<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'

import { useMenuStore } from "@src/store/transfer-menu/menuStore.ts";
import { usePageConfigStore } from "@src/store/transfer-menu/pageConfigStore.ts";
import { useTransferMenuGlobalStore } from "@src/store/transfer-menu/transferMenuGlobalStore.ts";
import type { MenuItem, PageConfig } from "../../types/index.d.ts";

const props = defineProps<{
  title: string
  description: string
  panelType?: string
}>()

const menuStore = useMenuStore()
const pageConfigStore = usePageConfigStore()
const transferMenuGlobalStore = useTransferMenuGlobalStore()

// 面板类型与菜单筛选条件
const isPageLayoutPanel = computed(() => props.panelType === 'page-layout')
const prodSearchMenuName = ref<string>('')
const activeMenuCode = ref<string>('')
const currentMenuName = ref<string>('')

// 左侧菜单环境：切换后左侧列表在测试 / 正式菜单之间切换
const leftMenuEnv = ref<'test' | 'prod'>('prod')

// 接口加载状态
const menuDataLoading = ref(false)
const pageConfigLoading = ref(false)

// 页面配置勾选结果与骨架屏控制
const selectedPageConfigs = ref<PageConfig[]>([])
const menuTableReady = ref(false)
const pageConfigTableReady = ref(false)
const showMenuTableSkeleton = computed(() => menuDataLoading.value || !menuTableReady.value)
const showPageConfigTableSkeleton = computed(() => pageConfigLoading.value || !pageConfigTableReady.value)

// 迁移配置弹窗状态：把右侧已勾选的页面配置迁移到其他菜单
const migrateDialogVisible = ref(false)
const migrateMenuKeyword = ref('')
const selectedMigrateMenus = ref<MenuItem[]>([])
const migrating = ref(false)

// 延迟渲染定时器与请求版本号
let menuTableTimer: number | null = null
let pageConfigTableTimer: number | null = null
let pageConfigRequestVersion = 0

// 统一处理搜索关键字，避免大小写和首尾空格影响筛选结果
const normalizeKeyword = (value: string) => value.trim().toLowerCase()

// 判断单个菜单名称或编码是否命中关键字
const menuMatchesKeyword = (menu: MenuItem, keyword: string) => {
  return [menu.comment, menu.code]
    .filter(Boolean)
    .some(item => item.toLowerCase().includes(keyword))
}

// 递归过滤菜单树，保留命中项及其必要的父级节点
const filterMenuTree = (menus: MenuItem[], keyword: string): MenuItem[] => {
  const normalizedKeyword = normalizeKeyword(keyword)

  if (!normalizedKeyword) {
    return menus
  }

  return menus.reduce<MenuItem[]>((result, menu) => {
    if (menuMatchesKeyword(menu, normalizedKeyword)) {
      result.push(menu)
      return result
    }

    const filteredChildren = filterMenuTree(menu.children || [], normalizedKeyword)

    if (filteredChildren.length) {
      result.push({
        ...menu,
        children: filteredChildren
      })
    }

    return result
  }, [])
}

// 左侧菜单树：数据源随测试 / 正式切换，右侧页面配置列表与当前勾选项编码展示
const leftMenuSource = computed(() =>
  leftMenuEnv.value === 'test' ? menuStore.menuListDataTest : menuStore.menuListPro
)
const prodMenuList = computed(() => filterMenuTree(leftMenuSource.value, prodSearchMenuName.value))
const pageConfigList = computed(() => pageConfigStore.pageOptionTest)
const selectedPageConfigCodes = computed(() => selectedPageConfigs.value.map(item => item.functionCode))

/**
 * 迁移弹窗的目标菜单：跟左侧面板共用同一份环境（leftMenuEnv），
 * 且保持与外部菜单一致的树状结构；搜索时复用 filterMenuTree，保留命中项的父级链路。
 */
const migrateMenuTree = computed(() => filterMenuTree(leftMenuSource.value, migrateMenuKeyword.value))

/** 递归统计树中可见节点数，用于候选总数提示 */
const countMenuNodes = (menus: MenuItem[]): number => {
  return menus.reduce((sum, menu) => sum + 1 + countMenuNodes(menu.children || []), 0)
}

/** 过滤后候选菜单总数 */
const migrateMenuTotal = computed(() => countMenuNodes(migrateMenuTree.value))


// 页面配置面板按需加载测试 / 正式两个环境的菜单树，供左侧环境切换使用
const ensureMenuData = async () => {
  if (!menuStore.menuListPro.length) {
    menuStore.menuListPro = await menuStore.fetchMenu('prod')
  }

  if (!menuStore.menuListDataTest.length) {
    menuStore.menuListDataTest = await menuStore.fetchMenu('test')
  }
}

const loadMenuDataIfNeeded = async () => {
  if ((menuStore.menuListPro.length && menuStore.menuListDataTest.length) || menuDataLoading.value) {
    return
  }

  menuDataLoading.value = true

  try {
    await ensureMenuData()
  } finally {
    menuDataLoading.value = false
  }
}

// 切换菜单时清空上一次的页面配置缓存与勾选结果，避免旧数据继续参与同步
const clearPageConfigState = () => {
  pageConfigStore.resetPageConfigCache()
  selectedPageConfigs.value = []
}

// 记录当前点击的菜单，用于右侧列表展示与同步完成后的重新加载
const setCurrentMenu = (menu: MenuItem) => {
  activeMenuCode.value = menu.code
  currentMenuName.value = menu.comment
  menuStore.selectedMenuTest = [JSON.parse(JSON.stringify(menu))]
}

// 点击正式环境菜单后，仍只查询测试环境页面配置
// 正式环境是否已存在，放到执行同步时再判断，避免列表查询阶段额外增加请求压力
const loadPageConfigsByMenu = async (menu: MenuItem) => {
  const requestVersion = ++pageConfigRequestVersion
  setCurrentMenu(menu)
  clearPageConfigState()
  pageConfigLoading.value = true

  try {
    const testResult = await pageConfigStore.getMenuPageOptionByEnv(menu, 'test')
    if (requestVersion !== pageConfigRequestVersion) {
      return
    }

    if (!testResult?.data?.result?.records) {
      pageConfigStore.pageOptionTest = []
      return
    }

    const testRecords = (testResult.data.result.records || []).map((item: PageConfig) => ({
      ...item,
      parentName: menu.comment
    }))

    pageConfigStore.pageOptionTest = testRecords
  } finally {
    if (requestVersion === pageConfigRequestVersion) {
      pageConfigLoading.value = false
    }
  }
}

// 菜单点击事件：加载该菜单对应的页面配置
const handleMenuRowClick = (row: MenuItem) => {
  void loadPageConfigsByMenu(row)
}

// 切换左侧菜单环境：清空当前选择和配置缓存，避免测试 / 正式数据混用
const switchLeftMenuEnv = (env: 'test' | 'prod') => {
  if (leftMenuEnv.value === env) {
    return
  }

  leftMenuEnv.value = env
  prodSearchMenuName.value = ''
  pageConfigRequestVersion++
  activeMenuCode.value = ''
  currentMenuName.value = ''
  menuStore.selectedMenuTest = []
  pageConfigStore.pageOptionTest = []
  clearPageConfigState()
  ElMessage.info(`已切换到${env === 'test' ? '测试' : '正式'}环境菜单`)
}

// 页面配置表格勾选变化时，同步更新当前待同步列表
const handlePageConfigSelectionChange = (value: PageConfig[]) => {
  selectedPageConfigs.value = JSON.parse(JSON.stringify(value))
}

// 页面配置同步分两步：
// 1. 先查询正式环境是否已存在同编码页面配置，再决定本次走新增还是更新
// 2. 再同步该页面配置下的字段明细
const syncSelectedPageConfigs = async () => {
  if (!selectedPageConfigs.value.length) {
    ElMessage.info('请选择需要同步到正式环境的页面配置')
    return
  }

  transferMenuGlobalStore.loading = true

  try {
    const currentMenu = menuStore.selectedMenuTest[0]
    let prodRecords: PageConfig[] = []

    if (currentMenu) {
      const prodResult = await pageConfigStore.getMenuPageOptionByEnv(currentMenu, 'prod')
      prodRecords = prodResult?.data?.result?.records || []
    }

    const baseRequests = selectedPageConfigs.value.map(async (item: PageConfig) => {
      const syncTarget = {
        ...item
      }

      const matched = prodRecords.find((prodItem: PageConfig) => prodItem.functionCode === item.functionCode)

      if (matched?.id) {
        syncTarget.id = matched.id
      } else {
        delete syncTarget.id
      }

      await pageConfigStore.startUpdatePageConfig(syncTarget)
      await pageConfigStore.getPageConfigOption(syncTarget, true)
    })

    await Promise.allSettled(baseRequests)
    ElMessage.success('页面配置同步完成')

    // 同步完成后重新加载当前菜单，刷新右侧页面配置同步状态
    if (currentMenu) {
      await loadPageConfigsByMenu(currentMenu)
    }
  } finally {
    transferMenuGlobalStore.loading = false
  }
}

/**
 * 构造 functionsub 迁移请求体：只保留接口必需的字段。
 * 编辑（目标已存在同编码配置）时额外带上目标记录的 id 用于定位。
 */
const buildMigratePageConfigBody = (source: PageConfig, parentCode: string, id?: string) => {
  const body: Record<string, unknown> = {
    apiUrl: source.apiUrl,
    apiUrlRequestMapping: source.apiUrlRequestMapping,
    configSource: source.configSource,
    configSourceName: source.configSourceName,
    functionCode: source.functionCode,
    functionName: source.functionName,
    functionType: source.functionType,
    parentCode,
    remark: source.remark,
    systemOfConfigSource: source.systemOfConfigSource
  }

  if (id) {
    body.id = id
  }

  return body
}

/**
 * 把一组源页面配置写入指定目标菜单（测试环境，与复制菜单一致）。
 *
 * 处理规则：
 * 1. 查询目标菜单在测试环境已有的配置，按 functionCode 判断是新增还是更新；
 * 2. 目标已存在同编码配置时带上目标 id 走 PATCH，否则删除 id 走 POST；
 * 3. 请求体只提交接口必需的字段，编辑时额外带 id；
 * 4. 基础配置写入目标菜单后，再从“源菜单测试环境”查字段明细，
 *    指定写入测试环境和目标菜单，避免查不到源明细或写错父级。
 *
 * @param targetMenu 迁移目标菜单
 * @param sourceConfigs 右侧已勾选的源页面配置（来自测试环境）
 */
const syncConfigsToTargetMenu = async (targetMenu: MenuItem, sourceConfigs: PageConfig[]) => {
  const targetResult = await pageConfigStore.getMenuPageOptionByEnv(targetMenu, 'test')
  const targetRecords: PageConfig[] = targetResult?.data?.result?.records || []

  // 逐个配置串行处理，保证目标菜单的配置和字段明细一一对应
  for (const sourceConfig of sourceConfigs) {
    // 写入测试环境的配置使用目标菜单编码和名称
    const writeTarget: PageConfig = {
      ...sourceConfig,
      parentCode: targetMenu.code,
      parentName: targetMenu.comment
    }

    const matched = targetRecords.find((item: PageConfig) => item.functionCode === sourceConfig.functionCode)
    if (matched?.id) {
      writeTarget.id = matched.id
    } else {
      delete writeTarget.id
    }

    // 基础配置只提交接口必需的字段；编辑时带上目标 id；写入测试环境
    const migrateBody = buildMigratePageConfigBody(sourceConfig, targetMenu.code, matched?.id)
    await pageConfigStore.startUpdatePageConfig(writeTarget, migrateBody, 'test')
    // 明细查询仍用源配置；第三、四个参数指定写入目标和测试环境，内部会把明细 parentCode 改为目标菜单编码
    await pageConfigStore.getPageConfigOption(sourceConfig, true, writeTarget, 'test')
  }
}

/** 打开迁移弹窗：仅测试菜单可用，且右侧需先勾选配置 */
const openMigrateDialog = () => {
  if (leftMenuEnv.value !== 'test') {
    ElMessage.info('仅测试菜单支持迁移配置')
    return
  }

  if (!selectedPageConfigs.value.length) {
    ElMessage.info('请先在右侧勾选需要迁移的页面配置')
    return
  }

  selectedMigrateMenus.value = []
  migrateMenuKeyword.value = ''
  migrateDialogVisible.value = true
}

/** 目标菜单多选变化：保存一份快照，避免表格内部对象被复用时影响结果 */
const handleMigrateMenuSelectionChange = (value: MenuItem[]) => {
  selectedMigrateMenus.value = JSON.parse(JSON.stringify(value))
}

/**
 * 执行迁移：按弹窗勾选顺序逐个菜单串行执行，不并发。
 * 目标菜单已存在同编码配置时同步覆盖，否则新增。
 */
const migrateSelectedConfigs = async () => {
  if (leftMenuEnv.value !== 'test') {
    ElMessage.info('仅测试菜单支持迁移配置')
    migrateDialogVisible.value = false
    return
  }

  if (!selectedMigrateMenus.value.length) {
    ElMessage.info('请选择至少一个目标菜单')
    return
  }

  const sourceConfigs = JSON.parse(JSON.stringify(selectedPageConfigs.value)) as PageConfig[]
  migrating.value = true

  try {
    for (const targetMenu of selectedMigrateMenus.value) {
      await syncConfigsToTargetMenu(targetMenu, sourceConfigs)
    }

    ElMessage.success(`已迁移 ${sourceConfigs.length} 个页面配置到 ${selectedMigrateMenus.value.length} 个菜单`)
    migrateDialogVisible.value = false

    // 当前菜单若也是目标之一，重新加载右侧列表以刷新测试环境状态
    const currentMenu = menuStore.selectedMenuTest[0]
    if (currentMenu && selectedMigrateMenus.value.some(menu => menu.code === currentMenu.code)) {
      await loadPageConfigsByMenu(currentMenu)
    }
  } catch (error) {
    console.error('迁移页面配置失败:', error)
    ElMessage.error('迁移失败，请检查后重试')
  } finally {
    migrating.value = false
  }
}

// 左右两张表初次渲染成本较高，这里拆到两个渲染帧中挂载，减少进入页面时的卡顿感
const warmUpTables = () => {
  if (menuTableReady.value && pageConfigTableReady.value) {
    return
  }

  if (!menuTableReady.value && !menuTableTimer) {
    menuTableTimer = window.setTimeout(() => {
      menuTableReady.value = true
      menuTableTimer = null

      if (!pageConfigTableReady.value && !pageConfigTableTimer) {
        pageConfigTableTimer = window.setTimeout(() => {
          pageConfigTableReady.value = true
          pageConfigTableTimer = null
        }, 16)
      }
    }, 0)

    return
  }

  if (!pageConfigTableReady.value && !pageConfigTableTimer) {
    pageConfigTableTimer = window.setTimeout(() => {
      pageConfigTableReady.value = true
      pageConfigTableTimer = null
    }, 16)
  }
}

// 首次进入页面配置面板时，预热表格并按需加载测试环境菜单数据
onMounted(async () => {
  if (!isPageLayoutPanel.value) {
    return
  }

  warmUpTables()
  await loadMenuDataIfNeeded()
})

// 缓存激活后重新预热表格，并确保菜单数据可用
onActivated(async () => {
  if (!isPageLayoutPanel.value) {
    return
  }

  warmUpTables()
  await loadMenuDataIfNeeded()
})

// 离开当前面板时清理选中菜单、页面配置缓存与未完成请求状态
onDeactivated(() => {
  if (!isPageLayoutPanel.value) {
    return
  }

  pageConfigRequestVersion++
  activeMenuCode.value = ''
  currentMenuName.value = ''
  pageConfigLoading.value = false
  clearPageConfigState()
  menuStore.selectedMenuTest = []
})

// 组件销毁前清理延迟渲染定时器
onBeforeUnmount(() => {
  if (menuTableTimer) {
    window.clearTimeout(menuTableTimer)
    menuTableTimer = null
  }

  if (pageConfigTableTimer) {
    window.clearTimeout(pageConfigTableTimer)
    pageConfigTableTimer = null
  }
})
</script>

<template>
  <section v-if="isPageLayoutPanel" class="workspace-card" v-loading="transferMenuGlobalStore.loading">
    <div class="workspace-header">
      <div>
        <p class="workspace-kicker">Page Config</p>
        <h2>{{ title }}</h2>
      </div>
      <p class="workspace-tip">
        左侧为正式环境菜单树，点击菜单后只查询测试环境页面配置；右侧勾选需要同步的页面配置后，再判断正式环境是更新还是新增，并同步字段明细。
      </p>
    </div>

    <div class="workspace-body">
      <div class="menu-content">
        <div class="left-content">
          <!-- 测试 / 正式菜单列表切换 -->
          <div class="menu-env-switch">
            <span class="env-switch-indicator" :class="{ 'is-prod': leftMenuEnv === 'prod' }" />
            <button
              type="button"
              class="env-switch-button"
              :class="{ 'is-active': leftMenuEnv === 'test' }"
              @click="switchLeftMenuEnv('test')"
            >
              测试菜单
            </button>
            <button
              type="button"
              class="env-switch-button"
              :class="{ 'is-active': leftMenuEnv === 'prod' }"
              @click="switchLeftMenuEnv('prod')"
            >
              正式菜单
            </button>
          </div>

          <div class="search-box">
            <el-input
              v-model="prodSearchMenuName"
              class="input-box"
              type="text"
              placeholder="请输入菜单名称或编码"
              clearable
            />
          </div>

          <!-- 菜单树：点击后加载该菜单下的测试页面配置；切换环境时淡入过渡 -->
          <Transition name="menu-list-fade" mode="out-in">
            <div :key="leftMenuEnv" class="menu-list-pane">
              <div v-if="showMenuTableSkeleton" class="table-skeleton" aria-hidden="true">
                <div v-for="item in 7" :key="`menu-skeleton-${item}`" class="skeleton-row menu-skeleton-row">
                  <div class="skeleton-block skeleton-cell medium"></div>
                  <div class="skeleton-block skeleton-cell medium"></div>
                  <div class="skeleton-block skeleton-cell short"></div>
                </div>
              </div>

              <el-table
                v-else
                :data="prodMenuList"
                :tree-props="{ checkStrictly: false }"
                row-key="id"
                :default-expand-all="Boolean(prodSearchMenuName)"
                :empty-text="prodSearchMenuName ? '暂无匹配菜单' : '暂无数据'"
                highlight-current-row
                :current-row-key="activeMenuCode"
                @row-click="handleMenuRowClick"
              >
                <el-table-column prop="comment" label="菜单名称" />
                <el-table-column prop="code" label="菜单编码" />
                <el-table-column prop="tstatus" label="启禁用" width="100">
                  <template #default="scope">
                    {{ scope.row.tstatus === 1 ? "启用" : "禁用" }}
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </Transition>
        </div>

        <div class="right-content">
          <div class="selection-summary">
            <div>
              <p class="summary-label">当前菜单</p>
              <strong>{{ currentMenuName || '未选择菜单' }}</strong>
            </div>
            <div class="summary-actions">
              <!-- 迁移配置：仅测试菜单下可用，把右侧已选配置逐个迁移到弹窗中多选的目标菜单 -->
              <el-button
                v-if="leftMenuEnv === 'test'"
                class="migrate-config-button"
                link
                type="danger"
                :disabled="!selectedPageConfigs.length"
                @click="openMigrateDialog"
              >
                迁移配置
              </el-button>
              <el-button
                class="sync-config-button"
                type="primary"
                :disabled="!selectedPageConfigs.length"
                @click="syncSelectedPageConfigs"
              >
                同步选中页面配置
              </el-button>
            </div>
          </div>

          <!-- 页面配置同步：先更新正式环境基础配置，再同步内部字段明细 -->
          <div v-if="showPageConfigTableSkeleton" class="table-skeleton" aria-hidden="true">
            <div v-for="item in 7" :key="`page-config-skeleton-${item}`" class="skeleton-row config-skeleton-row">
              <div class="skeleton-block skeleton-cell checkbox"></div>
              <div class="skeleton-block skeleton-cell medium"></div>
              <div class="skeleton-block skeleton-cell long"></div>
              <div class="skeleton-block skeleton-cell short"></div>
              <div class="skeleton-block skeleton-cell medium"></div>
            </div>
          </div>

          <el-table
            v-else
            :data="pageConfigList"
            row-key="functionCode"
            :empty-text="activeMenuCode ? '当前菜单暂无页面配置' : '请先点击左侧菜单'"
            @selection-change="handlePageConfigSelectionChange"
          >
            <el-table-column type="selection" width="55" />
            <el-table-column prop="functionName" label="页面配置名称" min-width="160" />
            <el-table-column prop="functionCode" label="功能编码" min-width="180" />
            <el-table-column prop="functionType" label="类型" width="90">
              <template #default="scope">
                {{ scope.row.functionType === '1' ? '列表' : '表单' }}
              </template>
            </el-table-column>
            <el-table-column prop="configSourceName" label="数据源" min-width="140" />
            <el-table-column prop="apiUrl" label="接口路径" min-width="220" show-overflow-tooltip />
          </el-table>

          <p v-if="selectedPageConfigCodes.length" class="selection-hint">
            已选 {{ selectedPageConfigCodes.length }} 项：{{ selectedPageConfigCodes.join('，') }}
          </p>
        </div>
      </div>
    </div>

    <!-- 迁移配置弹窗：多选目标菜单，逐个把当前勾选的页面配置迁移过去 -->
    <el-dialog
      v-model="migrateDialogVisible"
      title="迁移页面配置"
      width="720px"
      top="8vh"
      :close-on-click-modal="false"
      :close-on-press-escape="!migrating"
      destroy-on-close
      class="migrate-config-dialog"
    >
      <p class="migrate-intro">
        将右侧已选的 <strong>{{ selectedPageConfigs.length }}</strong> 个页面配置，按顺序迁移到下方勾选的菜单（写入测试环境）。
        目标菜单已存在同功能编码配置时执行同步，否则新增。
      </p>

      <el-input
        v-model="migrateMenuKeyword"
        class="migrate-search"
        placeholder="请输入菜单名称或编码"
        clearable
      />

      <el-table
        :data="migrateMenuTree"
        :tree-props="{ checkStrictly: false }"
        row-key="id"
        :default-expand-all="Boolean(migrateMenuKeyword)"
        height="360px"
        :empty-text="migrateMenuKeyword ? '暂无匹配菜单' : '暂无菜单'"
        @selection-change="handleMigrateMenuSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column prop="comment" label="菜单名称" min-width="180" />
        <el-table-column prop="code" label="菜单编码" min-width="220" />
        <el-table-column label="启禁用" width="100">
          <template #default="scope">
            {{ scope.row.tstatus === 1 ? '启用' : '禁用' }}
          </template>
        </el-table-column>
      </el-table>

      <p class="migrate-hint">
        当前{{ leftMenuEnv === 'test' ? '测试' : '正式' }}环境共 {{ migrateMenuTotal }} 个候选菜单；
        已选 {{ selectedMigrateMenus.length }} 个目标菜单，将逐个执行迁移。
      </p>

      <template #footer>
        <el-button :disabled="migrating" @click="migrateDialogVisible = false">取消</el-button>
        <el-button
          type="primary"
          :loading="migrating"
          :disabled="!selectedMigrateMenus.length || !selectedPageConfigs.length"
          @click="migrateSelectedConfigs"
        >
          开始迁移
        </el-button>
      </template>
    </el-dialog>
  </section>

  <section v-else class="coming-soon-card">
    <div class="coming-soon-copy">
      <p class="coming-soon-kicker">Coming Soon</p>
      <h2>{{ title }}</h2>
      <p>{{ description }}</p>
    </div>

    <div class="coming-soon-tips">
      <span>入口已接入</span>
      <span>组件待接入</span>
      <span>可直接扩展</span>
    </div>
  </section>
</template>

<style scoped lang="less">
.workspace-card {
  min-height: 620px;
  padding: 22px 24px 24px;
  display: flex;
  flex-direction: column;
  overflow: visible;
  border: 1px solid rgba(255, 255, 255, 0.66);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.84), rgba(247, 250, 252, 0.78));
  box-shadow: 0 20px 56px rgba(24, 39, 69, 0.08);
  backdrop-filter: blur(12px);
}

.workspace-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 18px;
  flex-shrink: 0;
  min-width: 0;
}

.workspace-kicker {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.24em;
  color: #0f766e;
  text-transform: uppercase;
  white-space: nowrap;
}

.workspace-header h2 {
  margin: 0;
  font-size: 22px;
  line-height: 1.15;
  color: #172033;
}

.workspace-tip {
  margin: 0;
  font-size: 13px;
  line-height: 1.45;
  color: #5d697f;
  text-align: right;
  white-space: normal;
  flex-shrink: 0;
}

.workspace-body {
  flex: 1;
  min-height: 0;
  overflow: visible;
}

.workspace-body .menu-content {
  display: grid;
  grid-template-columns: minmax(320px, 0.95fr) minmax(0, 1.35fr);
  align-items: stretch;
  box-sizing: border-box;
  gap: 24px;
  min-width: 0;
  min-height: 0;
  overflow: visible;
}

.workspace-body .menu-content > div {
  width: 100%;
  min-height: 0;
  min-width: 0;
  padding: 60px 22px 22px;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  border: 1px solid rgba(25, 43, 75, 0.12);
  border-radius: 22px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.94), rgba(247, 250, 252, 0.92));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.75);
  position: relative;
  overflow: hidden;
}

.workspace-body .menu-content > div::before {
  position: absolute;
  top: 16px;
  left: 18px;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
}

.workspace-body .right-content::before {
  content: "TEST PAGE CONFIG";
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

/* 左侧测试 / 正式菜单切换控件，替代原 PROD MENU 徽章 */
.workspace-body .menu-env-switch {
  position: absolute;
  top: 14px;
  left: 18px;
  display: inline-flex;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(20, 184, 166, 0.1);
}

/* 滑动指示块：跟随当前环境平滑移动，切换一目了然 */
.workspace-body .env-switch-indicator {
  position: absolute;
  top: 4px;
  left: 4px;
  width: calc(50% - 6px);
  height: 30px;
  border-radius: 999px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(15, 118, 110, 0.16);
  z-index: 0;
  transition: transform 0.28s cubic-bezier(0.4, 0, 0.2, 1);
}

.workspace-body .env-switch-indicator.is-prod {
  transform: translateX(calc(100% + 4px));
}

.workspace-body .env-switch-button {
  position: relative;
  z-index: 1;
  min-width: 84px;
  height: 30px;
  padding: 0 14px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: #0f766e;
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  cursor: pointer;
  transition: color 0.2s ease, opacity 0.2s ease;
}

.workspace-body .env-switch-button:not(.is-active) {
  opacity: 0.62;
}

.workspace-body .env-switch-button:hover {
  opacity: 1;
}

.workspace-body .env-switch-button.is-active {
  color: #0f766e;
}

/* 菜单列表容器：切换环境时做水平淡入淡出 */
.workspace-body .menu-list-pane {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.menu-list-fade-enter-active,
.menu-list-fade-leave-active {
  transition: opacity 0.22s ease, transform 0.22s ease;
}

.menu-list-fade-enter-from {
  opacity: 0;
  transform: translateX(14px);
}

.menu-list-fade-leave-to {
  opacity: 0;
  transform: translateX(-14px);
}

.workspace-body .search-box {
  margin-bottom: 14px;
  flex-shrink: 0;
}

.workspace-body .input-box {
  width: 100%;
  margin-bottom: 0;
}

.workspace-body .search-box :deep(.el-input__wrapper) {
  min-height: 42px;
  border-radius: 14px;
  background: rgba(246, 248, 251, 0.92);
  box-shadow: inset 0 0 0 1px rgba(27, 43, 73, 0.08);
}

.workspace-body .search-box :deep(.el-input__wrapper.is-focus) {
  box-shadow:
    inset 0 0 0 1px rgba(217, 119, 6, 0.45),
    0 0 0 4px rgba(217, 119, 6, 0.08);
}

.workspace-body .selection-summary {
  margin-bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.summary-label {
  margin: 0 0 4px;
  font-size: 12px;
  color: #8a94a6;
}

.selection-summary strong {
  color: #172033;
  font-size: 15px;
}

.summary-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 原同步按钮保持原来的橙色渐变，新增的迁移按钮用红色文字链接样式 */
.workspace-body .selection-summary :deep(.sync-config-button) {
  min-height: 40px;
  padding: 0 16px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  box-shadow: 0 10px 20px rgba(234, 88, 12, 0.18);
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}

.summary-actions :deep(.migrate-config-button) {
  min-height: 40px;
  padding: 0 8px;
  font-size: 13px;
  font-weight: 700;
  white-space: nowrap;
}

.workspace-body .menu-content > div :deep(.el-table) {
  flex: 1;
  width: 100%;
  min-height: 0;
  min-width: 0;
  height: auto !important;
  max-height: 100%;
  border: 1px solid rgba(28, 44, 75, 0.08);
  border-radius: 16px;
  overflow: auto;
  --el-table-header-bg-color: rgba(243, 246, 251, 0.96);
  --el-table-row-hover-bg-color: rgba(245, 158, 11, 0.08);
  --el-table-current-row-bg-color: rgba(14, 116, 144, 0.08);
  --el-table-border-color: rgba(28, 44, 75, 0.08);
  --el-table-header-text-color: #5c6475;
  --el-table-text-color: #1f2937;
  --el-fill-color-blank: transparent;
}

.workspace-body :deep(.el-table th) {
  font-size: 12px;
  font-weight: 800;
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.workspace-body :deep(.el-table td) {
  padding-top: 10px;
  padding-bottom: 10px;
}

.workspace-body :deep(.el-table__empty-text) {
  color: #8a94a6;
  font-size: 15px;
}

.table-skeleton {
  flex: 1;
  min-height: 320px;
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  border: 1px solid rgba(28, 44, 75, 0.08);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(248, 250, 252, 0.92), rgba(241, 245, 249, 0.78));
}

.skeleton-row {
  display: grid;
  align-items: center;
  gap: 14px;
}

.menu-skeleton-row {
  grid-template-columns: 1.2fr 1fr 88px;
}

.config-skeleton-row {
  grid-template-columns: 30px 1.2fr 1.35fr 90px 1fr;
}

.skeleton-block {
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  background: #e8edf4;
}

.skeleton-block::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.74), transparent);
  animation: skeleton-shimmer 1.1s ease-in-out infinite;
}

.skeleton-cell {
  height: 16px;
}

.skeleton-cell.checkbox {
  width: 18px;
  height: 18px;
  border-radius: 6px;
}

.skeleton-cell.short {
  width: 72px;
}

.skeleton-cell.medium {
  width: 66%;
}

.skeleton-cell.long {
  width: 82%;
}

.selection-hint {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.5;
  color: #8a94a6;
}

/* 迁移弹窗：说明、搜索框和结果提示 */
.migrate-intro {
  margin: 0 0 14px;
  padding: 10px 14px;
  border-radius: 8px;
  background: #fff7ed;
  color: #9a3412;
  font-size: 13px;
  line-height: 1.6;
}

.migrate-search {
  margin-bottom: 12px;
}

.migrate-hint {
  margin: 12px 0 0;
  color: #8a94a6;
  font-size: 12px;
  line-height: 1.5;
}

.coming-soon-card {
  padding: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  border: 1px solid rgba(255, 255, 255, 0.72);
  border-radius: 24px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.88), rgba(248, 250, 252, 0.78));
  box-shadow: 0 18px 48px rgba(24, 39, 69, 0.08);
}

.coming-soon-kicker {
  margin: 0 0 10px;
  font-size: 11px;
  font-weight: 800;
  letter-spacing: 0.2em;
  color: #0f766e;
  text-transform: uppercase;
}

.coming-soon-copy h2 {
  margin: 0;
  font-size: 28px;
  line-height: 1.12;
  color: #172033;
}

.coming-soon-copy p:last-child {
  max-width: 620px;
  margin: 12px 0 0;
  font-size: 14px;
  line-height: 1.65;
  color: #5d697f;
}

.coming-soon-tips {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
}

.coming-soon-tips span {
  padding: 7px 12px;
  border: 1px solid rgba(217, 119, 6, 0.18);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  color: #b45309;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

@keyframes skeleton-shimmer {
  100% {
    transform: translateX(100%);
  }
}

@media (max-width: 1200px) {
  .workspace-body .menu-content {
    grid-template-columns: 1fr;
  }

  .workspace-tip {
    text-align: left;
  }
}

@media (max-width: 960px) {
  .coming-soon-card,
  .workspace-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .coming-soon-tips {
    justify-content: flex-start;
  }
}

@media (max-width: 768px) {
  .coming-soon-card,
  .workspace-card {
    min-height: auto;
    padding: 18px;
    border-radius: 20px;
  }

  .coming-soon-copy h2,
  .workspace-header h2 {
    font-size: 24px;
  }

  .workspace-body .menu-content > div {
    padding: 56px 14px 14px;
    border-radius: 20px;
  }

  .workspace-body .selection-summary {
    align-items: flex-start;
  }

  .workspace-body .selection-summary :deep(.el-button) {
    width: 100%;
  }

  .menu-skeleton-row,
  .config-skeleton-row {
    grid-template-columns: 1fr;
  }

  .skeleton-cell.short,
  .skeleton-cell.medium,
  .skeleton-cell.long {
    width: 100%;
  }
}
</style>
