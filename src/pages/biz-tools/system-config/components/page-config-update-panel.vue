<script setup lang="ts">
import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, ref, watch } from 'vue'
// 消息提示：复制菜单前校验是否勾选菜单
import { ElMessage } from 'element-plus'

import {
  useMenuStore,
  usePageConfigStore,
  useDataViewStore,
  useDictCodeStore,
  usePageButtonStore,
  useTransferMenuGlobalStore
} from "@src/store/transfer-menu";
import type { MenuItem, PageConfig } from "../../types/index.d.ts";

// 复制菜单弹窗组件：接收左侧勾选菜单，负责回显、编辑和提交
import CopyMenuDialog from "./copy-menu-dialog.vue"

/** 组件事件：通知父组件当前面板已完成首屏渲染 */
const emit = defineEmits<{
  (event: 'render-ready'): void
}>()

/** 菜单 store：提供 TEST/PROD 菜单树、扁平数据和选中菜单 */
const menuStore = useMenuStore()
/** 页面配置 store */
const pageConfigStore = usePageConfigStore()
/** 数据视图 store */
const dataViewStore = useDataViewStore()
/** 数据字典 store */
const dictCodeStore = useDictCodeStore()
/** 页面按钮 store */
const pageButtonStore = usePageButtonStore()
/** 全局 loading 状态：控制页面数据同步期间的遮罩 */
const transferMenuGlobalStore = useTransferMenuGlobalStore()

/** TEST 面板菜单搜索关键字（名称或编码） */
const testSearchMenuName = ref<string>('')
/** PROD 面板菜单搜索关键字（名称或编码） */
const proSearchMenuName = ref<string>('')
/** TEST 面板表格是否已延迟挂载完成 */
const testPaneReady = ref(false)
/** PROD 面板表格是否已延迟挂载完成 */
const prodPaneReady = ref(false)
/** render-ready 事件是否已发出，避免重复通知父组件 */
const emittedReady = ref(false)
/** 内容区 DOM 引用：监听尺寸变化后触发表格重排 */
const workspaceBodyRef = ref<HTMLElement | null>(null)
/** TEST 表格实例引用 */
const testTableRef = ref<any>(null)
/** PROD 表格实例引用 */
const prodTableRef = ref<any>(null)
/** 复制菜单弹窗显隐状态：由本组件控制，通过 v-model 传给弹窗组件 */
const copyDialogVisible = ref(false)
/** TEST 面板延迟挂载定时器 */
let testPaneTimer: number | null = null
/** PROD 面板延迟挂载定时器 */
let prodPaneTimer: number | null = null
/** 表格重排动画帧句柄，避免同一帧重复 doLayout */
let tableLayoutFrame: number | null = null
/** 监听内容区尺寸变化的观察器 */
let resizeObserver: ResizeObserver | null = null

/**
 * 【功能】统一处理搜索关键字：去空格并转小写，避免大小写影响匹配。
 * @param value 原始输入
 * @returns 规范化后的关键字
 */
const normalizeKeyword = (value: string) => value.trim().toLowerCase()

/**
 * 【功能】判断单个菜单是否命中搜索关键字。
 * @param menu 菜单项
 * @param keyword 已规范化的关键字
 * @returns 名称或编码包含关键字时返回 true
 */
const menuMatchesKeyword = (menu: MenuItem, keyword: string) => {
  return [menu.comment, menu.code]
    .filter(Boolean)
    .some(item => item.toLowerCase().includes(keyword))
}

/**
 * 【功能】按关键字过滤菜单树，保留命中节点及其祖先，保证树结构完整。
 * 关键字为空时直接返回原树，不做任何裁剪。
 * @param menus 菜单树
 * @param keyword 原始搜索关键字
 * @returns 过滤后的菜单树
 */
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

/** TEST 面板最终展示的菜单树：随搜索关键字变化 */
const testMenuList = computed(() => filterMenuTree(menuStore.menuListDataTest, testSearchMenuName.value))
/** PROD 面板最终展示的菜单树：随搜索关键字变化 */
const proMenuList = computed(() => filterMenuTree(menuStore.menuListPro, proSearchMenuName.value))

/**
 * 【功能】清空正式环境相关的缓存数据。
 * 切换 PROD 选中菜单时调用，避免上一批菜单的页面配置、视图、字典、按钮缓存被复用。
 */
const clearProdRelatedData = () => {
  pageConfigStore.resetPageConfigCache()
  dataViewStore.resetDataViewCache()
  dictCodeStore.resetDictCodeCache()
  pageButtonStore.resetPageButtonCache()
}

/**
 * 【功能】保存表格勾选结果到全局 store。
 * @param value el-table selection-change 回调给出的选中菜单数组
 * @param key 写入目标：selectedMenu 正式环境 / selectedMenuTest 测试环境
 */
const selectRow = (value: MenuItem[], key: 'selectedMenu' | 'selectedMenuTest') => {
  // 正式环境选中项变化时，先清掉依赖旧菜单的缓存
  if (key === 'selectedMenu') {
    clearProdRelatedData()
  }

  // 深拷贝一份，避免 store 与表格内部响应式对象相互污染
  menuStore[key] = JSON.parse(JSON.stringify(value))
}

/**
 * 【功能】根据正式环境选中的菜单同步页面配置。
 * 先拉取配置，再依次执行“新增配置”和“更新配置详情”，全程打开全局 loading。
 */
const beforeUpDatePageConfig = async () => {
  dictCodeStore.dictCodesUpdatable = []
  transferMenuGlobalStore.loading = true
  await pageConfigStore.getPageConfigByMenu(menuStore.selectedMenu, { pageConfig: true })

  console.group('开始新增页面配置============>')
  const allRequestsForUpdatingThePageConfig = pageConfigStore.addedPageConfigs.map(async (item: PageConfig) => {
    return await pageConfigStore.startUpdatePageConfig(item)
  })
  await Promise.allSettled([...allRequestsForUpdatingThePageConfig])
  console.groupEnd()

  console.group('开始更新页面配置详情============>')
  const requestAll = pageConfigStore.updatablePageConfigs.map(async (item: any) => {
    return await pageConfigStore.getPageConfigOption(item, true)
  })
  await Promise.allSettled([...requestAll])
  console.groupEnd()
  transferMenuGlobalStore.loading = false
}

/**
 * 【功能】按环境同步菜单基础信息（位置、名称等）。
 * @param env test 表示把正式环境菜单同步到测试环境；prod 表示反向同步
 */
const beforeUpDateMenuToTest = (env: 'test' | 'prod') => {
  menuStore.syncMenuEnvironment(env)
}

/**
 * 【功能】打开“复制菜单”弹窗。
 *
 * 数据来源：左侧 TEST 面板勾选的菜单（menuStore.selectedMenuTest）。
 * 目标环境：TEST，复制结果通过弹窗里的新增接口创建，不覆盖源菜单。
 * 未勾选菜单时只提示、不打开弹窗。
 */
const openCopyMenuDialog = () => {
  if (!menuStore.selectedMenuTest.length) {
    ElMessage.warning('请先在左侧表格勾选需要复制的菜单')
    return
  }

  copyDialogVisible.value = true
}

/**
 * 【功能】复制菜单提交成功后的回调：强制刷新 TEST/PROD 两侧菜单数据。
 * 刷新后左侧表格会展示新建的 copy_ 菜单，勾选状态也会同步重置。
 */
const handleCopyMenuSubmitted = async () => {
  await menuStore.getUpdatedMenuList(true)
}

/**
 * 【功能】在下一帧主动触发表格重排（doLayout）。
 * el-table 在隐藏容器、尺寸变化或双栏切换后列宽可能未及时重算；
 * 用 requestAnimationFrame 合并同一帧内的多次调用，避免重复计算。
 */
const scheduleTableLayout = () => {
  if (tableLayoutFrame) {
    window.cancelAnimationFrame(tableLayoutFrame)
  }

  tableLayoutFrame = window.requestAnimationFrame(() => {
    testTableRef.value?.doLayout?.()
    prodTableRef.value?.doLayout?.()
    tableLayoutFrame = null
  })
}

/**
 * 【功能】分帧延迟挂载左右两张菜单表格，减轻首屏渲染压力。
 * 先挂载 TEST 面板，下一帧再挂载 PROD 面板；已挂载时直接返回，避免重复定时器。
 */
const warmUpPanes = () => {
  if (testPaneReady.value && prodPaneReady.value) {
    return
  }

  if (!testPaneReady.value && !testPaneTimer) {
    testPaneTimer = window.setTimeout(() => {
      testPaneReady.value = true
      testPaneTimer = null

      if (!prodPaneReady.value && !prodPaneTimer) {
        prodPaneTimer = window.setTimeout(() => {
          prodPaneReady.value = true
          prodPaneTimer = null
        }, 16)
      }
    }, 0)

    return
  }

  if (!prodPaneReady.value && !prodPaneTimer) {
    prodPaneTimer = window.setTimeout(() => {
      prodPaneReady.value = true
      prodPaneTimer = null
    }, 16)
  }
}

/** 生命周期：首次挂载时分帧渲染表格，并监听内容区尺寸变化 */
onMounted(() => {
  warmUpPanes()

  if (workspaceBodyRef.value) {
    resizeObserver = new ResizeObserver(() => {
      scheduleTableLayout()
    })
    resizeObserver.observe(workspaceBodyRef.value)
  }
})

/** 生命周期：keep-alive 重新激活时补充分帧渲染并在下一帧重排表格 */
onActivated(() => {
  warmUpPanes()
  nextTick(() => {
    scheduleTableLayout()
  })
})

/** 监听两张表格就绪状态：都就绪后只发一次 render-ready 给父组件 */
watch(() => testPaneReady.value && prodPaneReady.value, (ready) => {
  if (ready && !emittedReady.value) {
    emittedReady.value = true
    emit('render-ready')
  }
}, {
  immediate: true
})

/** 监听面板就绪和菜单数量变化：DOM 更新完成后重排表格列宽 */
watch(
  () => [testPaneReady.value, prodPaneReady.value, testMenuList.value.length, proMenuList.value.length],
  () => {
    nextTick(() => {
      scheduleTableLayout()
    })
  },
  {
    flush: 'post'
  }
)

/** 生命周期：卸载前清理定时器、动画帧和尺寸观察器，避免内存泄漏 */
onBeforeUnmount(() => {
  if (testPaneTimer) {
    window.clearTimeout(testPaneTimer)
  }

  if (prodPaneTimer) {
    window.clearTimeout(prodPaneTimer)
  }

  if (tableLayoutFrame) {
    window.cancelAnimationFrame(tableLayoutFrame)
  }

  resizeObserver?.disconnect()
})
</script>

<template>
  <section class="workspace-card">
    <div class="workspace-header">
      <div>
        <p class="workspace-kicker">Page Data</p>
        <h2>更新页面数据</h2>
      </div>
      <p class="workspace-tip">
        以菜单为主索引，同步页面配置、数据视图、数据字典和按钮数据，适合做菜单关联数据的一键更新。
      </p>
    </div>

    <div ref="workspaceBodyRef" class="workspace-body" v-loading="transferMenuGlobalStore.loading">
      <div class="menu-content">
        <!-- 左侧 TEST 面板：展示测试环境菜单，勾选后作为各同步功能和复制菜单的数据源 -->
        <div class="left-content">
          <template v-if="testPaneReady">
            <!-- 按菜单名称或编码实时过滤左侧菜单树 -->
            <div class="search-box">
              <el-input
                v-model="testSearchMenuName"
                class="input-box"
                type="text"
                placeholder="请输入菜单名称或编码"
                clearable
              />
            </div>
            <div class="table-headers">
              <!-- 把正式环境菜单基础信息同步到测试环境 -->
              <el-button type="primary" @click="beforeUpDateMenuToTest('test')">同步正式菜单</el-button>
              <!-- 复制菜单：基于左侧勾选项打开弹窗，新建 copy_ 菜单 -->
              <el-button class="copy-menu-button" @click="openCopyMenuDialog">复制菜单</el-button>
            </div>

            <!-- TEST 菜单表格：selection-change 把勾选结果写入 selectedMenuTest -->
            <el-table
              ref="testTableRef"
              :data="testMenuList"
              :tree-props="{ checkStrictly: false }"
              row-key="id"
              :default-expand-all="Boolean(testSearchMenuName)"
              :empty-text="testSearchMenuName ? '暂无匹配菜单' : '暂无数据'"
              @selection-change="(value: MenuItem[]) => selectRow(value, 'selectedMenuTest')"
            >
              <el-table-column type="selection" width="55" :reserve-selection="true" />
              <el-table-column prop="comment" label="菜单名称" />
              <el-table-column prop="code" label="菜单编码" />
              <el-table-column prop="tstatus" label="启禁用">
                <template #default="scope">
                  {{ scope.row.tstatus === 1 ? "启用" : "禁用" }}
                </template>
              </el-table-column>
            </el-table>
          </template>
          <div v-else class="table-skeleton">
            <span>正在准备测试环境菜单...</span>
          </div>
        </div>

        <!-- 右侧 PROD 面板：展示正式环境菜单，勾选后同步页面配置/视图/字典/按钮 -->
        <div class="right-content">
          <template v-if="prodPaneReady">
            <!-- 按菜单名称或编码实时过滤右侧菜单树 -->
            <div class="search-box">
              <el-input
                v-model="proSearchMenuName"
                class="input-box"
                type="text"
                placeholder="请输入菜单名称或编码"
                clearable
              />
            </div>
            <!-- 右侧数据同步操作区：依赖右侧表格勾选的 PROD 菜单 -->
            <div class="table-headers">
              <el-button type="primary" @click="dataViewStore.beforeUpDateDataViewByMenu()">同步数据视图</el-button>
              <el-button type="primary" @click="beforeUpDatePageConfig()">同步页面配置</el-button>
              <el-button type="primary" @click="dictCodeStore.beforeUpdateDictCodes('update')">同步数据字典</el-button>
              <el-button type="primary" @click="pageButtonStore.beforeUpDatePageButton('update')">同步按钮</el-button>
              <el-button type="primary" @click="beforeUpDateMenuToTest('prod')">同步测试菜单</el-button>
            </div>

            <el-table
              ref="prodTableRef"
              :data="proMenuList"
              :tree-props="{ checkStrictly: false }"
              row-key="id"
              :default-expand-all="Boolean(proSearchMenuName)"
              :empty-text="proSearchMenuName ? '暂无匹配菜单' : '暂无数据'"
              @selection-change="(value: MenuItem[]) => selectRow(value, 'selectedMenu')"
            >
              <el-table-column type="selection" width="55" :reserve-selection="true" />
              <el-table-column prop="comment" label="菜单名称" />
              <el-table-column prop="code" label="菜单编码" />
              <el-table-column prop="tstatus" label="启禁用">
                <template #default="scope">
                  {{ scope.row.tstatus === 1 ? "启用" : "禁用" }}
                </template>
              </el-table-column>
            </el-table>
          </template>
          <div v-else class="table-skeleton">
            <span>正在准备正式环境菜单...</span>
          </div>
        </div>
      </div>
    </div>

    <!--
      复制菜单弹窗：
      - v-model 控制弹窗显隐；
      - menus 传入左侧 TEST 勾选菜单，弹窗打开时回显到表单；
      - all-menus 传入 TEST 全量菜单，用于上级菜单和图标候选；
      - env 指定复制到 TEST 环境；
      - submitted 事件触发后刷新菜单列表。
    -->
    <CopyMenuDialog
      v-model="copyDialogVisible"
      :menus="menuStore.selectedMenuTest"
      :all-menus="menuStore.menuListDataTest"
      env="test"
      @submitted="handleCopyMenuSubmitted"
    />
  </section>
</template>

<style scoped lang="less">
.workspace-card {
  /* 高度跟随父容器，避免表格内容把整页撑高 */
  height: 100%;
  min-height: 0;
  padding: 22px 24px 24px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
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
  /* 滚动交给左右两个表格，外层不再产生页面滚动 */
  overflow: hidden;
}

.workspace-body .menu-content {
  height: 100%;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  box-sizing: border-box;
  gap: 24px;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.workspace-body .menu-content > div {
  width: 100%;
  height: 100%;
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

.workspace-body .left-content::before {
  content: "TEST";
  color: #0f766e;
  background: rgba(20, 184, 166, 0.12);
}

.workspace-body .right-content::before {
  content: "PROD";
  color: #b45309;
  background: rgba(245, 158, 11, 0.12);
}

.workspace-body .search-box {
  margin-bottom: 10px;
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

.workspace-body .search-box :deep(.el-input__inner) {
  font-size: 13px;
}

.workspace-body .table-headers {
  flex-wrap: wrap;
  gap: 12px;
  margin: 0 0 14px;
  flex-shrink: 0;
  min-height: 38px;
  display: flex;
  align-items: center;
}

.workspace-body .table-headers :deep(.el-button) {
  margin-right: 0;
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

/* 复制菜单是次要操作，使用白底橙框和同步按钮区分 */
.workspace-body .table-headers :deep(.el-button.copy-menu-button) {
  border: 1px solid #ea580c;
  background: #fff;
  color: #ea580c;
  box-shadow: none;
}

.workspace-body .table-headers :deep(.el-button.copy-menu-button:hover) {
  background: #fff7ed;
}

.workspace-body .menu-content > div :deep(.el-table) {
  flex: 1;
  width: 100%;
  min-height: 0;
  min-width: 0;
  /* 固定表格高度，el-table 自身在表体区域滚动，而不是撑高页面 */
  height: 100% !important;
  max-height: 100%;
  border: 1px solid rgba(28, 44, 75, 0.08);
  border-radius: 16px;
  overflow: hidden;
  --el-table-header-bg-color: rgba(243, 246, 251, 0.96);
  --el-table-row-hover-bg-color: rgba(245, 158, 11, 0.08);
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
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px dashed rgba(148, 163, 184, 0.48);
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(248, 250, 252, 0.9), rgba(241, 245, 249, 0.78));
  color: #64748b;
  font-size: 13px;
}

/**
 * 后台工作台场景下，1280 左右的宽度仍然需要优先保证双栏同时可见。
 * 这里先压缩间距和按钮尺寸，只在更窄的窗口中才切成单列。
 */
@media (max-width: 1400px) {
  .workspace-card {
    padding: 20px;
  }

  .workspace-body .menu-content {
    gap: 16px;
  }

  .workspace-body .menu-content > div {
    padding: 56px 16px 16px;
    border-radius: 18px;
  }

  .workspace-body .table-headers {
    gap: 10px;
  }

  .workspace-body .table-headers :deep(.el-button) {
    min-height: 36px;
    padding: 0 12px;
    font-size: 12px;
  }
}

@media (max-width: 1100px) {
  .workspace-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .workspace-tip {
    text-align: left;
  }

  .workspace-body .menu-content {
    grid-template-columns: 1fr;
    grid-auto-rows: minmax(0, 1fr);
  }

  .workspace-body .menu-content > div {
    width: 100%;
    height: 100%;
    min-height: 0;
  }

  .workspace-body .menu-content > div :deep(.el-table) {
    height: 100%;
    min-height: 0;
    flex: 1;
  }
}

@media (max-width: 768px) {
  .workspace-card {
    height: 100%;
    min-height: 0;
    padding: 18px;
    border-radius: 20px;
  }

  .workspace-body .menu-content > div {
    padding: 56px 14px 14px;
    border-radius: 20px;
  }

  .workspace-header h2,
  .workspace-tip {
    white-space: normal;
  }

  .workspace-body .table-headers :deep(.el-button) {
    width: 100%;
  }
}
</style>
