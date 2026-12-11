<script setup lang="ts">
/**
 * 【功能】复制菜单弹窗
 *
 * 使用场景：
 * 在「系统配置 - 菜单同步 - 更新页面数据」左侧 TEST 表格勾选菜单后，
 * 点击“复制菜单”按钮打开本弹窗，把勾选的菜单数据复制到表单中编辑。
 *
 * 功能清单：
 * 1. 回显：把选中菜单的名称、编码、等级、上级、地址、图标、排序回显到表单；
 * 2. 编码：新菜单编码默认按 `copy_ + 源菜单编码` 生成，支持手动修改；
 * 3. 切换：左侧列表展示全部选中菜单，点击可切换编辑对象，每份修改独立保存；
 * 4. 提交：支持“提交当前菜单”和“全部提交”，全部提交按父子顺序串行新建；
 * 5. 安全：提交数据不带 id，接口按新增处理，不覆盖源菜单。
 */
import { computed, nextTick, ref, watch } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

import { instance } from '@src/server/index.ts'
import { parentFirstSort } from '@src/units/tool.ts'
import { useServeStore } from '@src/store/serveStoreState.ts'

import type { MenuItem } from '../../types'

/** 复制目标环境：test = 测试环境，prod = 正式环境 */
type CopyEnv = 'test' | 'prod'

/** 菜单等级：root = 一级菜单（无上级），child = 下级菜单（有上级） */
type MenuLevel = 'root' | 'child'

/**
 * 【字段定义】单个菜单的编辑草稿。
 *
 * 每个选中菜单都会生成一份草稿，source 保存原始数据用于回退对照，
 * 其余字段是表单里可以修改的值；submitted 标记是否已新建成功。
 */
interface CopyMenuDraft {
  /** 源菜单原始数据（只读参考）：保留 type、viewItem、tstatus、roleCodes 等接口字段 */
  source: MenuItem
  /** 源菜单编码：用于建立父子关系和识别“本次复制”的来源，不会随编辑改变 */
  sourceCode: string
  /** 新菜单编码：默认 copy_ + sourceCode，对应表单“菜单编码” */
  code: string
  /** 新菜单名称：默认取源菜单 comment，对应表单“菜单名称” */
  comment: string
  /** 新菜单等级：root 一级菜单 / child 下级菜单，对应表单“菜单等级” */
  level: MenuLevel
  /** 新菜单上级编码：一级菜单为空，下级菜单必填，对应表单“上级菜单” */
  parentCode: string
  /** 新菜单访问地址：默认取源菜单 resource，对应表单“菜单地址” */
  resource: string
  /** 新菜单图标标识：默认取源菜单 icon，对应表单“菜单图标” */
  icon: string
  /** 新菜单排序值：默认取源菜单 sortIndex，对应表单“排序” */
  sortIndex: number
  /** 是否已提交成功：true 时标记“已提交”并禁止重复新建 */
  submitted: boolean
}

/**
 * 【组件入参】由父组件传入的弹窗状态和数据来源。
 */
const props = withDefaults(defineProps<{
  /** 弹窗显隐状态：父组件用 v-model 绑定，关闭时子组件回写 false */
  modelValue: boolean
  /** 表格中选中的源菜单：弹窗打开时按数组顺序生成草稿 */
  menus: MenuItem[]
  /** 复制目标环境：决定请求使用哪套域名和 JWT，默认 test */
  env?: CopyEnv
  /** 目标环境全量菜单：用于上级菜单和图标候选项，默认空数组 */
  allMenus?: MenuItem[]
}>(), {
  env: 'test',
  allMenus: () => []
})

/**
 * 【组件事件】向父组件同步状态或通知数据变化。
 */
const emit = defineEmits<{
  /** 弹窗显隐变化：供父组件 v-model 使用 */
  (event: 'update:modelValue', value: boolean): void
  /** 有菜单复制成功：父组件据此刷新菜单列表 */
  (event: 'submitted'): void
}>()

/** 环境配置 store：按 env 取对应环境的接口地址和 JWT */
const serveStore = useServeStore()

/**
 * 弹窗显隐的双向绑定代理：读 props.modelValue，写时触发 update:modelValue。
 */
const dialogVisible = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

/** 全部选中菜单的编辑草稿集合 */
const drafts = ref<CopyMenuDraft[]>([])
/** 当前正在编辑的草稿在 drafts 中的下标 */
const activeIndex = ref(0)
/** 提交中标记：防止重复点击，控制按钮 loading 和禁用态 */
const submitting = ref(false)
/** 表单实例：用于触发表单校验和清空校验提示 */
const formRef = ref<FormInstance>()

/**
 * 【功能】取出当前正在编辑的菜单草稿。
 * @returns 当前草稿；列表为空时返回 undefined
 */
const activeDraft = computed(() => drafts.value[activeIndex.value])

/**
 * 【功能】判断全部菜单是否已提交完成。
 * @returns 有草稿且全部 submitted 为 true 时返回 true，用于禁用“全部提交”
 */
const allSubmitted = computed(() => drafts.value.length > 0 && drafts.value.every(item => item.submitted))

/**
 * 【功能】表单必填规则。
 * 菜单名称、编码、排序始终必填；上级菜单只在“下级菜单”时必填。
 */
const formRules = computed<FormRules>(() => ({
  comment: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入菜单编码', trigger: 'blur' }],
  parentCode: activeDraft.value?.level === 'child'
    ? [{ required: true, message: '请选择上级菜单', trigger: 'change' }]
    : [],
  sortIndex: [{ required: true, message: '请输入排序', trigger: 'change' }]
}))

/**
 * 【功能】把树形菜单递归扁平化为一维数组。
 * 上级菜单下拉框和图标下拉框都基于扁平列表生成候选项。
 * @param menus 菜单树（可能带 children）
 * @returns 一维菜单数组
 */
const flattenMenus = (menus: MenuItem[]): MenuItem[] => {
  return menus.flatMap(menu => [menu, ...flattenMenus(menu.children || [])])
}

/**
 * 【功能】根据表格勾选的菜单生成编辑草稿。
 *
 * 处理规则：
 * - 编码默认加 copy_ 前缀；
 * - 名称、地址、图标、排序直接回显源菜单值；
 * - 若源菜单有上级且上级也在本次勾选内，子草稿的 parentCode 指向复制后的父编码；
 * - 若源菜单没有上级，则等级默认“一级菜单”。
 *
 * @returns 与勾选顺序一致的草稿数组
 */
const createDrafts = (): CopyMenuDraft[] => {
  // 本次勾选的源编码集合，用来判断父子菜单是否被一起勾选
  const selectedCodes = new Set(props.menus.map(menu => menu.code))

  return props.menus.map(source => {
    // 上级菜单也在勾选列表里：复制后子菜单应挂到新父菜单下
    const linkedParent = source.parentCode && selectedCodes.has(source.parentCode)
    // 有上级时：同批复制用 copy_ 父编码，否则沿用源上级编码；无上级则置空
    const parentCode = source.parentCode
      ? (linkedParent ? `copy_${source.parentCode}` : source.parentCode)
      : ''

    return {
      source,
      sourceCode: source.code,
      code: `copy_${source.code}`,
      comment: source.comment,
      level: parentCode ? 'child' : 'root',
      parentCode,
      resource: source.resource ?? '',
      icon: source.icon ?? '',
      sortIndex: source.sortIndex ?? 0,
      submitted: false
    }
  })
}

/**
 * 【功能】监听弹窗显隐。
 * 每次打开都重新生成草稿并重置到第一项，保证拿到最新勾选数据；
 * 同时清掉上一次可能残留的表单校验提示。
 */
watch(() => props.modelValue, visible => {
  if (!visible) return

  drafts.value = createDrafts()
  activeIndex.value = 0
  nextTick(() => formRef.value?.clearValidate())
})

/**
 * 【功能】切换“菜单等级”时联动处理上级菜单。
 *
 * - 切到一级菜单：清空 parentCode，避免残留上级；
 * - 切到下级菜单但上级为空：回填源菜单的 parentCode 作为默认值。
 *
 * @param level 用户选择的新等级：root 一级 / child 下级
 */
const handleLevelChange = (level: MenuLevel) => {
  const draft = activeDraft.value
  if (!draft) return

  if (level === 'root') {
    draft.parentCode = ''
  } else if (!draft.parentCode) {
    draft.parentCode = draft.source.parentCode || ''
  }

  nextTick(() => formRef.value?.clearValidate(['parentCode']))
}

/**
 * 【功能】生成“上级菜单”下拉框候选项。
 *
 * 候选来源 = 当前环境全部菜单 + 本次复制生成的新菜单。
 * 过滤规则：
 * - 排除当前草稿自身（包括新编码和源编码）；
 * - 排除当前源菜单的后代节点，避免保存后形成父子循环引用。
 *
 * @returns 可选的上级菜单数组
 */
const parentOptions = computed(() => {
  const draft = activeDraft.value
  if (!draft) return [] as MenuItem[]

  // 本次复制生成的新菜单也要能作为上级选项，名称后加“（本次复制）”便于区分
  const copiedMenus: MenuItem[] = drafts.value.map(item => ({
    ...item.source,
    code: item.code,
    comment: `${item.comment}（本次复制）`
  }))
  // 合并环境已有菜单和本次复制菜单，并以 code -> parentCode 建索引用于向上追溯
  const candidates = [...flattenMenus(props.allMenus), ...copiedMenus]
  const parentMap = new Map(candidates.map(menu => [menu.code, menu.parentCode]))

  /** 判断 code 是否等于 targetCode 或位于其子树中 */
  const isSelfOrDescendant = (code: string, targetCode: string) => {
    let cursor: string | undefined = code
    const visited = new Set<string>()

    while (cursor && !visited.has(cursor)) {
      if (cursor === targetCode) return true
      visited.add(cursor)
      cursor = parentMap.get(cursor)
    }

    return false
  }

  return candidates.filter(menu =>
    menu.code !== draft.code && !isSelfOrDescendant(menu.code, draft.sourceCode)
  )
})

/**
 * 【功能】格式化上级菜单下拉框显示文案。
 * @param menu 候选菜单
 * @returns “菜单名称（编码）”；名称为空时显示“未命名菜单”
 */
const formatParentLabel = (menu: MenuItem) => {
  return menu.code ? `${menu.comment || '未命名菜单'}（${menu.code}）` : menu.comment
}

/**
 * 【功能】生成“菜单图标”下拉框候选项。
 * 合并当前环境已有菜单图标、源菜单图标和当前草稿图标，去重后展示；
 * 下拉框同时允许手动输入新图标。
 * @returns 去重后的图标字符串数组
 */
const iconOptions = computed(() => {
  const icons = new Set<string>()

  flattenMenus(props.allMenus).forEach(menu => {
    if (menu.icon) icons.add(menu.icon)
  })
  drafts.value.forEach(draft => {
    if (draft.source.icon) icons.add(draft.source.icon)
    if (draft.icon) icons.add(draft.icon)
  })

  return [...icons]
})

/**
 * 【功能】校验单个草稿的必填字段，主要用于“全部提交”时逐个检查。
 * @param draft 待校验的菜单草稿
 * @returns 错误提示文本；全部通过时返回空字符串
 */
const validateDraft = (draft: CopyMenuDraft) => {
  if (!draft.comment.trim()) return '请输入菜单名称'
  if (!draft.code.trim()) return '请输入菜单编码'
  if (draft.level === 'child' && !draft.parentCode.trim()) return '请选择上级菜单'
  if (draft.sortIndex === null || draft.sortIndex === undefined) return '请输入排序'
  return ''
}

/**
 * 【功能】计算提交时真正使用的 parentCode。
 *
 * 场景：父子菜单一起复制时，子草稿默认指向 copy_父编码（或源父编码）。
 * 如果父草稿已提交成功，则把子草稿的上级替换成父菜单的新编码，
 * 避免复制出来的子菜单仍挂在源父菜单下。
 *
 * @param draft 待提交的菜单草稿
 * @returns 一级菜单返回空字符串；其他情况返回最终上级菜单编码
 */
const resolveParentCode = (draft: CopyMenuDraft) => {
  // 一级菜单没有上级，直接返回空值
  if (draft.level === 'root') return ''

  // 上级若属于本次复制且已新建成功，改用新编码
  const parentDraft = drafts.value.find(item => item.sourceCode === draft.parentCode && item.submitted)
  return parentDraft ? parentDraft.code : draft.parentCode.trim()
}

/**
 * 【功能】把编辑草稿转换为新增菜单接口参数。
 *
 * 注意：payload 中不携带 id，接口会按 POST 新增处理，不会覆盖源菜单；
 * 字段结构与项目已有的“新增菜单”逻辑保持一致。
 *
 * @param draft 待提交的菜单草稿
 * @returns 新增菜单接口需要的参数对象
 */
const buildPayload = (draft: CopyMenuDraft) => {
  // 源菜单上可能带有 functionLevel，优先沿用；没有时按等级映射
  const source = draft.source as MenuItem & { functionLevel?: string }

  return {
    addProgress: null, // 新增进度：固定传空，与已有新增菜单逻辑一致
    code: draft.code.trim(), // 菜单编码：表单值
    comment: draft.comment.trim(), // 菜单名称：表单值
    parentCode: resolveParentCode(draft), // 上级菜单编码：换算后的最终值
    resource: draft.resource.trim() || null, // 菜单地址：空字符串转 null
    icon: draft.icon.trim() || null, // 菜单图标：空字符串转 null
    sortIndex: draft.sortIndex, // 菜单排序：表单数字值
    // 菜单等级：一级菜单传 0，下级菜单传 1；源数据已有值时优先保留源值
    functionLevel: source.functionLevel || (draft.level === 'root' ? '0' : '1'),
    type: source.type || 'default', // 菜单类型：沿用源菜单，缺省 default
    viewItem: source.viewItem ?? 1, // 是否页面项：沿用源菜单，缺省 1
    tstatus: source.tstatus ?? 0 // 启禁用状态：沿用源菜单，缺省 0（禁用）
  }
}

/**
 * 【功能】提交单个草稿到目标环境，发起新增菜单 POST 请求。
 *
 * 请求按环境取对应域名和 JWT；成功后把草稿标记为“已提交”，
 * 失败时弹出错误提示并返回 false，由调用方决定后续流程。
 *
 * @param draft 待提交的菜单草稿
 * @returns 是否提交成功
 */
const submitDraft = async (draft: CopyMenuDraft) => {
  // 按 env 取对应环境（test/prod）的接口地址和鉴权信息
  const { url, Jwt } = serveStore.getServeDetails(props.env)

  try {
    const res = await instance.post(
      `${url}/crm-mdm/v1/competences/competences`,
      buildPayload(draft),
      { headers: { Jwt } }
    )

    if (!res.data?.success) {
      ElMessage.error(res.data?.errorMsg || res.data?.message || `【${draft.comment}】复制失败`)
      return false
    }

    draft.submitted = true
    return true
  } catch (error) {
    console.error('复制菜单失败:', error)
    ElMessage.error(`【${draft.comment}】复制失败`)
    return false
  }
}

/**
 * 【功能】只提交当前正在编辑的这一个菜单。
 *
 * 流程：表单校验 -> 检查父菜单顺序 -> 调用新增接口 -> 成功提示并通知父组件刷新。
 * 如果上级菜单属于本次复制但尚未提交，会拦截并提示改用“全部提交”。
 */
const submitCurrent = async () => {
  const draft = activeDraft.value
  if (!draft || draft.submitted || submitting.value) return

  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return

  // 上级菜单如果是本次复制、且尚未提交，先拦截，避免生成没有父级的子菜单
  const parentDraft = drafts.value.find(item =>
    item.code === draft.parentCode || item.sourceCode === draft.parentCode
  )
  if (parentDraft && !parentDraft.submitted) {
    ElMessage.warning('请先提交上级菜单，或使用“全部提交”按父子顺序复制')
    return
  }

  submitting.value = true
  try {
    const success = await submitDraft(draft)
    if (success) {
      ElMessage.success(`已复制菜单：${draft.comment}`)
      emit('submitted')
    }
  } finally {
    submitting.value = false
  }
}

/**
 * 【功能】校验全部草稿，用于“全部提交”前的整体检查。
 * 校验失败时自动切换到出问题的菜单并提示，方便用户直接修改。
 * @returns 全部合法返回 true，否则返回 false
 */
const validateAllDrafts = () => {
  for (let index = 0; index < drafts.value.length; index++) {
    const message = validateDraft(drafts.value[index])
    if (!message) continue

    activeIndex.value = index
    ElMessage.warning(`第 ${index + 1} 个菜单：${message}`)
    return false
  }

  return true
}

/**
 * 【功能】依次复制并提交全部选中菜单。
 *
 * 流程：
 * 1. 整体校验所有草稿；
 * 2. 按父子关系排序，保证父菜单先于子菜单创建；
 * 3. 串行逐个发起新增请求（不是并行），每个请求完成后再处理下一个；
 * 4. 任一请求失败立即停止，避免出现父级缺失的子菜单；
 * 5. 有成功项时通知父组件刷新菜单列表。
 */
const submitAll = async () => {
  // 防止重复点击，并先完成整体校验
  if (submitting.value || !validateAllDrafts()) return

  // 用 code + parentCode 构造排序用对象，draft 字段保留原始草稿引用
  const sortItems = drafts.value.map(draft => ({
    code: draft.code,
    parentCode: resolveParentCode(draft),
    draft
  }))
  // 父菜单排在子菜单前面，保证依次新建时引用关系正确
  const orderedItems = parentFirstSort(sortItems)

  submitting.value = true
  let successCount = 0

  try {
    for (const item of orderedItems) {
      const draft = item.draft as CopyMenuDraft
      // 已经单独提交过的菜单直接跳过，避免重复新建
      if (draft.submitted) continue

      // 串行等待单个请求完成，再继续下一个
      const success = await submitDraft(draft)
      if (!success) {
        ElMessage.warning('后续菜单已停止复制，请处理失败项后重试')
        break
      }

      successCount++
    }

    if (successCount > 0) {
      ElMessage.success(`已完成 ${successCount} 个菜单复制`)
      emit('submitted')
    }
  } finally {
    submitting.value = false
  }
}

/**
 * 【功能】关闭弹窗。
 * 通过 v-model 代理回写 false，父组件状态同步后弹窗关闭。
 */
const closeDialog = () => {
  dialogVisible.value = false
}
</script>

<template>
  <!-- 复制菜单弹窗主体：v-model 双向绑定显隐，关闭时销毁内部状态 -->
  <el-dialog
    v-model="dialogVisible"
    title="复制菜单"
    width="80%"
    top="5%"
    :close-on-click-modal="false"
    destroy-on-close
    class="copy-menu-dialog"
  >
    <!-- 顶部说明：提示选中数量、编码规则以及“新建不覆盖”的行为 -->
    <div class="copy-intro">
      已选择 <strong>{{ drafts.length }}</strong> 个菜单。编码默认为
      <code>copy_源菜单编码</code>，可逐个修改后提交；复制会新建菜单，不会覆盖原菜单。
    </div>

    <!-- 左右布局：左侧切换菜单，右侧编辑当前菜单的表单字段 -->
    <div v-if="drafts.length" class="copy-layout">
      <!-- 左侧：待复制菜单列表，点击某一项即切换右侧表单编辑对象 -->
      <aside class="copy-list">
        <div class="copy-list-title">
          <span>待复制菜单</span>
          <span class="copy-list-count">{{ drafts.length }}</span>
        </div>

        <!-- 列表项：显示菜单名称和 copy_ 新编码；已提交项显示“已提交”标签。
             滚动交给 el-scrollbar 在列表内部处理，弹窗和页面本身不出现滚动条。 -->
        <el-scrollbar class="menu-list-scrollbar">
          <button
            v-for="(item, index) in drafts"
            :key="item.sourceCode"
            type="button"
            class="menu-item"
            :class="{ 'is-active': index === activeIndex }"
            @click="activeIndex = index"
          >
            <span class="menu-item-main">
              <span class="menu-item-name">{{ item.comment || '未命名菜单' }}</span>
              <span class="menu-item-code">{{ item.code }}</span>
            </span>
            <span v-if="item.submitted" class="menu-item-status">已提交</span>
          </button>
        </el-scrollbar>
      </aside>

      <!-- 右侧：当前菜单的可编辑表单，字段与新增菜单接口一一对应 -->
      <section v-if="activeDraft" class="copy-form">
        <div class="form-title">
          <span>编辑菜单数据</span>
          <!-- 标题右侧显示源菜单编码，明确当前编辑的是哪个菜单 -->
          <span class="form-title-code">{{ activeDraft.sourceCode }}</span>
        </div>

        <!-- 表单模型是当前草稿，校验规则随“菜单等级”动态变化 -->
        <el-form
          ref="formRef"
          class="copy-form-body"
          :model="activeDraft"
          :rules="formRules"
          label-width="90px"
          label-position="right"
        >
          <div class="form-grid">
            <!-- 菜单名称 -> 接口 comment，必填；默认回显源菜单名称 -->
            <el-form-item label="菜单名称" prop="comment">
              <el-input v-model="activeDraft.comment" placeholder="请输入菜单名称" maxlength="100" />
            </el-form-item>

            <!-- 菜单编码 -> 接口 code，必填；初始为 copy_ 源菜单编码，可修改 -->
            <el-form-item label="菜单编码" prop="code">
              <el-input v-model="activeDraft.code" placeholder="请输入菜单编码" />
            </el-form-item>

            <!-- 菜单等级 -> 接口 functionLevel；切换时联动处理上级菜单 -->
            <el-form-item label="菜单等级" prop="level">
              <el-select v-model="activeDraft.level" placeholder="请选择菜单等级" @change="handleLevelChange">
                <el-option label="一级菜单" value="root" />
                <el-option label="下级菜单" value="child" />
              </el-select>
            </el-form-item>

            <!-- 上级菜单 -> 接口 parentCode，仅“下级菜单”时显示且必填 -->
            <el-form-item v-if="activeDraft.level === 'child'" label="上级菜单" prop="parentCode">
              <el-select
                v-model="activeDraft.parentCode"
                filterable
                clearable
                placeholder="请选择上级菜单"
              >
                <!-- 候选包含环境已有菜单和本次复制菜单，已排除自身及其后代 -->
                <el-option
                  v-for="option in parentOptions"
                  :key="option.code"
                  :label="formatParentLabel(option)"
                  :value="option.code"
                />
              </el-select>
            </el-form-item>

            <!-- 菜单地址 -> 接口 resource，选填；默认回显源菜单地址 -->
            <el-form-item label="菜单地址">
              <el-input v-model="activeDraft.resource" placeholder="请输入菜单地址" />
            </el-form-item>

            <!-- 菜单图标 -> 接口 icon，选填；可下拉选择已有图标，也允许手动输入 -->
            <el-form-item label="菜单图标">
              <el-select
                v-model="activeDraft.icon"
                filterable
                allow-create
                clearable
                placeholder="请选择菜单图标"
              >
                <el-option v-for="icon in iconOptions" :key="icon" :label="icon" :value="icon" />
              </el-select>
            </el-form-item>

            <!-- 排序 -> 接口 sortIndex，必填且不能为负数 -->
            <el-form-item label="排序" prop="sortIndex">
              <el-input-number
                v-model="activeDraft.sortIndex"
                :min="0"
                controls-position="right"
                class="sort-input"
              />
            </el-form-item>
          </div>
        </el-form>

        <p class="form-hint">
          提示：切换到其他菜单后，当前修改会保留；已提交的菜单不会重复新建。
        </p>
      </section>
    </div>

    <!-- 没有勾选任何菜单时展示空状态 -->
    <el-empty v-else description="请先勾选需要复制的菜单" />

    <template #footer>
      <!-- 取消：只关闭弹窗，不发起任何请求 -->
      <el-button :disabled="submitting" @click="closeDialog">取消</el-button>
      <!-- 单个提交：只新建当前编辑的菜单，已提交时禁用 -->
      <el-button
        type="primary"
        :loading="submitting"
        :disabled="!activeDraft || activeDraft.submitted"
        @click="submitCurrent"
      >
        提交当前菜单
      </el-button>
      <!-- 全部提交：按父子顺序依次新建所有未提交的菜单 -->
      <el-button
        type="success"
        :loading="submitting"
        :disabled="allSubmitted"
        @click="submitAll"
      >
        全部提交
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped lang="less">
.copy-intro {
  flex-shrink: 0;
  margin-bottom: 16px;
  padding: 10px 14px;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  background: #fff7ed;
  color: #9a3412;
  font-size: 13px;
  line-height: 1.6;

  code {
    padding: 1px 5px;
    border-radius: 4px;
    background: rgba(234, 88, 12, 0.1);
    font-family: monospace;
  }
}

.copy-layout {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 250px minmax(0, 1fr);
  align-items: stretch;
  gap: 16px;
}

.copy-list {
  min-height: 0;
  padding: 12px;
  display: flex;
  flex-direction: column;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #f8fafc;
}

.copy-list-title {
  flex-shrink: 0;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #475467;
  font-size: 13px;
  font-weight: 700;
}

.copy-list-count {
  padding: 1px 8px;
  border-radius: 999px;
  background: #e0f2fe;
  color: #0369a1;
  font-size: 11px;
}

/* 左侧菜单列表滚动区：占满剩余高度，滚动条只出现在这里 */
.menu-list-scrollbar {
  flex: 1;
  min-height: 0;
}

.menu-list-scrollbar :deep(.el-scrollbar__wrap) {
  overflow-x: hidden;
}

.menu-item {
  width: 100%;
  margin-bottom: 8px;
  padding: 10px 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}

.menu-item:hover {
  border-color: #fdba74;
}

.menu-item.is-active {
  border-color: #f97316;
  background: #fff7ed;
}

.menu-item-main {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.menu-item-name {
  overflow: hidden;
  color: #172033;
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-item-code {
  overflow: hidden;
  color: #667085;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-item-status {
  flex-shrink: 0;
  padding: 1px 6px;
  border-radius: 999px;
  background: #dcfce7;
  color: #15803d;
  font-size: 11px;
}

.copy-form {
  min-height: 0;
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  background: #fff;
}

.form-title {
  flex-shrink: 0;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  color: #172033;
  font-size: 14px;
  font-weight: 700;
}

.form-title-code {
  color: #98a2b3;
  font-size: 12px;
  font-weight: 400;
}

/* 右侧表单滚动区：字段较多时只在表单内部滚动，标题与底部提示固定 */
.copy-form-body {
  flex: 1;
  min-height: 0;
  padding-right: 6px;
  overflow-y: auto;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px 18px;
}

.form-grid :deep(.el-select) {
  width: 100%;
}

.sort-input {
  width: 100%;
}

.form-hint {
  flex-shrink: 0;
  margin: 6px 0 0;
  color: #98a2b3;
  font-size: 12px;
  line-height: 1.5;
}

@media (max-width: 860px) {
  .copy-layout {
    grid-template-columns: 1fr;
    /* 窄屏下左侧列表固定高度，右侧表单占其余空间并内部滚动 */
    grid-template-rows: 160px minmax(0, 1fr);
  }

  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>

<!-- 弹窗通过 teleport 挂到 body，scoped 样式无法稳定命中根节点，这里用全局样式限高 -->
<style lang="less">
.copy-menu-dialog {
  /* 预留顶部工具栏和底部留白，确保弹窗永远小于父级页面可用高度 */
  max-height: calc(100% - 120px);
  margin-bottom: 24px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.copy-menu-dialog .el-dialog__header {
  flex-shrink: 0;
  padding: 16px 20px;
  border-bottom: 1px solid #eaecf0;
}

.copy-menu-dialog .el-dialog__body {
  flex: 1;
  min-height: 0;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.copy-menu-dialog .el-dialog__footer {
  flex-shrink: 0;
  padding: 12px 20px;
  border-top: 1px solid #e5e7eb;
}
</style>
