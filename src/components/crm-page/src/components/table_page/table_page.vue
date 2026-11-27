<template>
  <div
    :class="`page page-${getThemeSize()} ${wrapClassName}`"
    ref="page"
    :style="
      'height:' + (isModalTable && isCalculateHeight ? modalPageHeight : '')
    "
    v-loading="pageLoading"
  >
    <!-- 搜索框 -->
    <div
      class="page-search"
      ref="search"
      v-if="searchList && searchList.length > 0"
    >
      <vxe-form
        ref="searchTopForm"
        :data="formData"
        :rules="formRule"
        :size="getThemeSize()"
        :titleWidth="configs.formConfig.titleWidth"
        :titleAlign="configs.formConfig.titleAlign"
        @submit="searchEvent"
        :validConfig="{ showMessage: false, autoPos: false }"
        @submit-invalid="searchInvalidEvent"
        @toggle-collapse="toggleCollapse"
        @reset="searchEvent"
      >
        <vxe-form-item
          v-for="(item, key) in searchList"
          :key="`${key}:${formData[item.field]}`"
          @input="$forceUpdate()"
          :title="item.label"
          :item-render="item.render"
          v-bind="item"
        >
          <template v-if="item.render.type === 'ElInput'" #default="params">
            <el-input
              v-model="params.data[params.item.field]"
              v-bind="params.item.itemRender.props || {}"
              @paste.native="
                (event) => {
                  const value = paste(
                    event,
                    params.item.itemRender,
                    params.data[params.item.field]
                  );
                  if (value) setPasteField(params.item.field, value);
                }
              "
            />
          </template>
          <template v-if="item.render.type === 'customSearch'">
            <component
              :is="item.render.typeName"
              :ref="item.render.field"
              :formData="formData"
              v-bind="item.render.props || {}"
              :value="formData[item.field]"
              @change="(val) => onFieldChange(item.render, val)"
            />
          </template>
          <template v-if="item.render.type === 'FormSelectTreeNew'">
            <FormSelectTreeNew
              :loadData="item.render.props.loadData"
              :restful="item.render.props.restful"
              :restType="item.render.props.restType"
              :restfulParams="item.render.props.restfulParams"
              :remoteParams="item.render.props.remoteParams"
              :placeholder="item.render.props.placeholder"
              :disabled="item.render.props.disabled"
              :multiple="item.render.props.multiple"
              :props="item.render.props.props"
              @input="
                (value, label, extra) =>
                  getValue(item.render.props.field, value, label, extra)
              "
              @change="
                (value, label, extra) =>
                  getValue(item.render.props.field, value, label, extra)
              "
            />
          </template>
        </vxe-form-item>
        <vxe-form-item :span="searchSpan" v-if="isCommonFilters">
          <template #default="{ data }">
            <div class="page-search-buttons">
              <el-select
                placeholder="选择常用筛选"
                clearable
                @change="onFilterChange"
                :size="getThemeSize()"
                :popper-class="`is-${getThemeSize()}`"
                v-model="activeCommonFilter"
              >
                <el-option
                  v-for="item in screenList"
                  :key="item.screenButtonCode"
                  :label="item.screenButtonName"
                  :value="item.screenButtonCode"
                >
                </el-option>
              </el-select>
              <el-button
                type="primary"
                icon="el-icon-search"
                native-type="submit"
                :size="getThemeSize()"
                >查询</el-button
              >
              <el-button
                :size="getThemeSize()"
                icon="el-icon-refresh"
                native-type="reset"
                >重置</el-button
              >
              <el-button
                :size="getThemeSize()"
                type="text"
                @click="commonEvent('open')"
                v-if="searchList && searchList.length"
                >展开 <i class="el-icon-arrow-down"></i
              ></el-button>
            </div>
          </template>
        </vxe-form-item>
        <vxe-form-item
          v-else
          class-name="collapseBtnGroup"
          :span="searchSpan"
          align="right"
          :collapse-node="checkShowCollapseButton()"
          :item-render="{
            name: 'ElButtons',
            children: [
              {
                content: '查询',
                props: {
                  type: 'primary',
                  nativeType: 'submit',
                  icon: 'el-icon-search',
                  size: getThemeSize(),
                },
              },
              {
                content: '重置',
                props: {
                  nativeType: 'reset',
                  icon: 'el-icon-refresh',
                  size: getThemeSize(),
                },
              },
            ],
          }"
        ></vxe-form-item>
      </vxe-form>
      <CommonFilters
        v-if="isCommonFilters"
        :value.sync="formData"
        :rules.sync="formRule"
        :defaultFormData="defaultFormData"
        :visible.sync="commonFiltersVisible"
        :searchList="searchList"
        :screenList="screenList"
        :viewData="getConfigListData"
        :searchInvalidEvent="invalidEvent"
        :paste="paste"
        :activeCommonFilter.sync="activeCommonFilter"
        :emptyForm="emptyForm"
        @commonEvent="commonEvent"
      >
      </CommonFilters>
    </div>
    <!-- 操作按钮 -->
    <div
      ref="toolbar"
      class="page-toolbar"
      v-if="
        (configs.toolBarConfig && configs.toolBarConfig.length) ||
        (personalSetting && personalSettingObj)
      "
    >
      <vxe-toolbar :size="getThemeSize()">
        <template v-slot:buttons>
          <span v-if="configs.toolBarConfig && configs.toolBarConfig.length">
            <span
              class="btn-box"
              style="margin-right: 10px; background: transparent"
              v-for="(item, index) in configs.toolBarConfig.slice(0, btnNum)"
              :key="index"
            >
              <component
                v-if="item.code !== 'personal_setting'"
                :is="
                  typeof item.type !== 'undefined' && item.type !== 'button'
                    ? item.type
                    : 'el-button'
                "
                @click="(obj) => buttonClick({ val: { ...item, ...obj } })"
                :key="index"
                :size="getThemeSize()"
                :icon="item.icon"
                :type="item.buttonType"
              >
                {{ item.name }}
              </component>
            </span>
          </span>
          <el-dropdown
            :style="
              configs.toolBarConfig &&
              configs.toolBarConfig.length &&
              configs.toolBarConfig.length > 0
                ? { marginRight: '10px' }
                : ''
            "
            :size="getThemeSize()"
            trigger="click"
            ref="dropdown"
            hide-on-click
            @visible-change="visibleChange"
            v-if="personalSetting && personalSettingObj"
          >
            <el-button :size="getThemeSize()">{{
              personalSettingObj.name
            }}</el-button>
            <el-dropdown-menu slot="dropdown">
              <div style="display: flex; flex-flow: column; padding: 0 10px">
                <slot>
                  <PersonalSetting
                    ref="PersonalSetting"
                    @changeColumns="changeColumns"
                    :headerFunctionCode="getConfigListData.functionCode"
                    :parentCode="tableParentCode"
                    :excludedFields="excludedFields"
                  />
                </slot>
              </div>
            </el-dropdown-menu>
          </el-dropdown>
          <el-dropdown
            style="margin-right: 10px"
            split-button
            :size="getThemeSize()"
            type="primary"
            ref="more"
            v-if="
              configs.toolBarConfig &&
              configs.toolBarConfig.length &&
              configs.toolBarConfig.length > btnNum
            "
          >
            更多
            <el-dropdown-menu slot="dropdown">
              <div style="display: flex; flex-flow: column; padding: 0 10px">
                <span
                  class="btn-box"
                  v-for="(item, index) in configs.toolBarConfig.slice(btnNum)"
                  :key="index"
                >
                  <el-button
                    style="margin: 5px 0 0 0"
                    :key="index"
                    :size="getThemeSize()"
                    :icon="item.icon"
                    @click="buttonClick({ val: item })"
                    :type="item.buttonType"
                    >{{ item.name }}
                  </el-button>
                </span>
              </div>
            </el-dropdown-menu>
          </el-dropdown>
        </template>
      </vxe-toolbar>
    </div>
    <!-- 列表顶部模拟slot -->
    <div v-if="tableSlots && tableSlots.tableHeader" ref="tableHeaderSlot">
      <!-- 判断tableHeader对象是否是Vue组件 -->
      <template v-if="isVueComponent(tableSlots.tableHeader)">
        <component :is="tableSlots.tableHeader"> </component>
      </template>
      <template
        v-else-if="
          tableSlots.tableHeader.component &&
          isVueComponent(tableSlots.tableHeader.component)
        "
      >
        <component
          :is="tableSlots.tableHeader.component"
          v-bind="tableSlots.tableHeader.props || {}"
          v-on="tableSlots.tableHeader.on || {}"
        >
        </component>
      </template>
    </div>
    <!-- 正常区域的框 -->
    <div class="vxe-table--cell-area" ref="cellarea">
      <span class="vxe-table--cell-main-area"></span>
      <span class="vxe-table--cell-active-area"></span>
    </div>
    <!-- 左边fixed区域的框,暂不支持右边fixed -->
    <div class="vxe-table--cell-area" ref="fixedcellarea">
      <span class="vxe-table--cell-main-area"></span>
      <span class="vxe-table--cell-active-area"></span>
    </div>

    <!-- 列表 -->
    <div
      class="page-table"
      v-if="configs.columns"
      :element-loading-text="loadingText"
      v-loading="tableLoading"
    >
      <vxe-table
        :row-class-name="tableRowClassName"
        :header-row-class-name="tableHeaderClassName"
        :cell-style="tableCellstyle"
        v-bind="getMerageCellConfig()"
        v-on="getTableDynamicEvent()"
        @checkbox-change="checkboxChange"
        @checkbox-all="checkboxAll"
        @radio-change="radioChange"
        @cell-click="this.cellClick"
        @cell-dblclick="this.cellDBclick"
        :sort-config="{ remote: true, defaultSort }"
        :filter-config="{ remote: true }"
        @edit-actived="editActivedEvent"
        @sort-change="sortChange"
        auto-resize
        :class="setTableClass()"
        column-key
        :size="getThemeSize()"
        ref="xTable"
        :editConfig="editConfig"
        :rowId="configs.tableConfig && (configs.tableConfig.idKey || 'id')"
        :data="tableData"
        :tooltip-config="{ enterable: true }"
        :height="isCalculateHeight ? tableHeight : configs.tableConfig.height"
        :footer-method="footerMethod"
      >
        <template v-for="(item, index) in configs.columns">
          <vxe-table-column
            :key="item.field"
            v-if="item.type !== 'expand'"
            v-bind="item"
            :sortable="!['setting'].includes(item.type) && item.sortable"
            :filters="item.filter && [{ data: formData }]"
            :filter-render="{
              name: 'vxeFormFilterRender',
              props: {
                getFilterEvent,
                paste,
                filtersList: item.filtersList,
                formData,
                formRule,
                defaultFormData,
              },
            }"
            :cellRender="item.cellRender"
            :tree-node="item.treeNode"
            :min-width="item.minWidth || 100"
          >
            <template v-if="item.buttons" v-slot="{ row }">
              <span v-show="false">
                {{ filterButton(item, row) }}
              </span>
              <div class="setting-btn" v-if="row.buttons_line_copy.length > 0">
                <div class="inline-block">
                  <a
                    type="text"
                    @click="
                      (val) => clickCell({ val: row.buttons_line_copy[0], row })
                    "
                    v-if="clickVisible({ val: row.buttons_line_copy[0], row })"
                    >{{ row.buttons_line_copy[0].name }}
                  </a>
                </div>
                <el-divider
                  direction="vertical"
                  v-if="row.buttons_line_copy.length > 1"
                >
                  <!--  -->
                </el-divider>
                <div
                  class="inline-block"
                  v-if="row.buttons_line_copy.length === 2"
                >
                  <a
                    type="text"
                    @click="
                      (val) => clickCell({ val: row.buttons_line_copy[1], row })
                    "
                    >{{ row.buttons_line_copy[1].name }}
                  </a>
                </div>
                <el-dropdown
                  :size="getThemeSize()"
                  @command="(val) => clickCell({ val, row })"
                  v-if="row.buttons_line_copy.length > 2"
                >
                  <!--  -->
                  <span
                    :class="`el-dropdown-link el-dropdown-link-${getThemeSize()}`"
                  >
                    更多<i class="el-icon-arrow-down el-icon--right"></i>
                  </span>
                  <el-dropdown-menu slot="dropdown">
                    <div
                      v-for="(btn, k) in row.buttons_line_copy.slice(
                        1,
                        row.buttons_line_copy.length
                      )"
                      :key="k"
                    >
                      <el-dropdown-item :command="btn">
                        {{ btn.name }}
                      </el-dropdown-item>
                    </div>
                  </el-dropdown-menu>
                </el-dropdown>
              </div>
            </template>
            <template v-else-if="item.dictCode" v-slot="{ row }">
              <span>{{ getDictCode(row[item.field], item.dictCode) }}</span>
            </template>
          </vxe-table-column>
          <vxe-table-column :key="index" v-else type="expand" v-bind="item">
            <template #content="{ row, rowIndex }">
              <div>
                <component
                  :is="exPand.expandName"
                  v-bind="exPand.expandData"
                  @change="eventExpand"
                ></component>
              </div>
            </template>
          </vxe-table-column>
        </template>
      </vxe-table>
    </div>
    <!-- 列表底部模拟slot -->
    <div v-if="tableSlots && tableSlots.tableFooter" ref="tableFooterSlot">
      <!-- 判断tableFooter对象是否是Vue组件 -->
      <template v-if="isVueComponent(tableSlots.tableFooter)">
        <component :is="tableSlots.tableFooter"> </component>
      </template>
      <template
        v-else-if="
          tableSlots.tableFooter.component &&
          isVueComponent(tableSlots.tableFooter.component)
        "
      >
        <component
          :is="tableSlots.tableFooter.component"
          v-bind="tableSlots.tableFooter.props || {}"
          v-on="tableSlots.tableFooter.on || {}"
        >
        </component>
      </template>
    </div>
    <!-- 分页 -->
    <div
      :class="
        isCalculateHeight
          ? `page-pageination page-pageination-${getThemeSize()}`
          : `page-pageination size--${getThemeSize()}`
      "
      v-if="
        pageAble &&
        Array.isArray(tableData) &&
        tableData.length > 0 &&
        configs.columns &&
        (typeof configs.pagination === 'undefined' ||
          (typeof configs.pagination !== 'undefined' && configs.pagination))
      "
      ref="pageination"
    >
      <div class="selected">
        <p v-show="selectRow && selectRow.length && checkType === 'checkbox'">
          已选中<span>{{ selectRow.length }}</span
          >条数据
        </p>
      </div>
      <el-pagination
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :current-page="tablePage.currentPage - (tablePage.startPage - 1)"
        :page-sizes="paginationSize"
        :page-size="Number(tablePage.pageSize)"
        layout="total, sizes, prev, pager, next, jumper"
        :total="tablePage.totalResult || tableData.length"
      >
      </el-pagination>
    </div>

    <!-- 弹框 -->
    <component
      :modalConfig.sync="modalConfig"
      :visible.sync="modalConfig.visible"
      v-if="modalName"
      :is="modalName"
      ref="modalName"
      :rules.sync="configs.rule"
      @submit="onSubmit"
      @onClose="closeModal"
      @onGetList="getList"
      @onGetSelect="onGetSelect"
      :formConfig="formConfig"
      :propsObj="propsObjInData"
      @mounted="_formMounted"
      @load-complete="formLoadComplete"
      :modal-form-data.sync="modalFormData"
    />
    <Modal
      :modalConfig.sync="modalConfig"
      @onClose="closeModal"
      @onOk="onModalOk"
      :visible.sync="modalConfig.visible"
      v-else
    >
      <component
        :is="formName"
        ref="modalForm"
        :rules.sync="configs.rule"
        @submit="onSubmit"
        @onClose="closeModal"
        @onGetList="getList"
        @resetTree="resetTree"
        @onGetSelect="onGetSelect"
        :formConfig="formConfig"
        :modalConfig="modalConfig"
        :propsObj="propsObjInData"
        @mounted="_formMounted"
        @load-complete="formLoadComplete"
        :modal-form-data.sync="modalFormData"
      />
    </Modal>
    <Modal
      :modalConfig.sync="exportModalConfig"
      :visible.sync="exportModalConfig.visible"
      @onOk="onExportSubmit"
      @onClose="closeExportModal"
    >
      <div>
        <div class="export-head-title">
          <p>以下可导出内容，请自行选择需要导出的信息：</p>
          <div class="export-head-check">
            <el-checkbox v-model="isExportCheckAll" @change="exportCheckAll"
              >全选</el-checkbox
            >
          </div>
        </div>
        <div class="check-content">
          <el-checkbox-group v-model="checkList" @change="checkExportChange">
            <el-row>
              <el-col
                :span="exportColumns"
                v-for="(item, index) in exportArray"
                :key="index"
              >
                <el-checkbox :label="item.field">
                  <span v-if="!getComponent(item.title).ellipsis">{{
                    item.title
                  }}</span>
                  <el-tooltip
                    class="item"
                    effect="dark"
                    v-else
                    :content="item.title"
                    placement="top-start"
                  >
                    <span>{{ getComponent(item.title).title }}</span>
                  </el-tooltip>
                </el-checkbox>
              </el-col>
            </el-row>
          </el-checkbox-group>
        </div>
      </div>
    </Modal>
  </div>
</template>

<script>
import _ from "xe-utils";
import Lodash from "lodash";
import Modal from "../modal";
import Form from "../form";
import { request, Storage } from "crm-base";
import TableTools from "../../plugins/TableTools.js";
import ExportModal from "../export_modal";
import PersonalSetting from "../personal_setting";
import LogTable from "../log_table";
import CommonFilters from "./common-filters";
import * as utils from "../../utils";
import mixin from "./mixin";
import moment from "moment";
import Apis from "./../../apis/index";
import XEClipboard from "xe-clipboard";
const expressImport = /^import@_|IMPORT@_/;
const expressExport = /^export@_|EXPORT@_/;

//控制是否按钮操作后清空已选数据
let CLEAR_SELECTION = false;
export default {
  components: {
    Modal,
    Form,
    ExportModal,
    PersonalSetting,
    LogTable,
    CommonFilters,
  },
  inject: ["getThemeSize", "feature"],
  mixins: [mixin],
  props: {
    // 模块类型
    moduleType: String,
    className: String,
  },
  data() {
    return {
      wrapClassName: this.className ? this.className : "",
      code: "all",
      columnHeight: 0, //点击时单元格高度
      isTableTree: false, // 是否为树-表格结果
      dropdown: true,
      autoGetList: true, // 自动请求列表数据
      isExportCheckAll: false, // 是否选择导出全部
      showExportNum: 5, // 自定义导出显示字段字数
      exportColumns: 4, // 自定义导出显示字段数
      checkList: [], // 已选择
      btnNum: 8,
      modalName: "",
      requestUrl: "", //列表请求接口地址
      requestTotalUrl: "", //表表统计接口地址
      deleteUrl: "",
      oldSpan: 5,
      searchSpan: 6, // 搜索按钮所占比例
      spanFirstCount: 0, // 搜索按钮所占比例
      spanEndCount: 0, // 搜索按钮所占比例
      params: {},
      exportModalName: "", // 模块名称
      loading: false,
      pageLoading: false,
      tableLoading: false,
      isExportTip: true, // 导出字段提示
      formConfig: null, // 弹框数据
      propsObjInData: {}, // 自定义数据
      formData: {}, // 搜索区域绑定数据
      recordFormData: {}, //记录数据视图搜索参数，用于表尾合计时查询传参
      formRule: {}, // 搜索区域数据校验规则
      defaultFormData: {}, // 搜索区域,数据视图默认数据、API列表筛选默认数据
      searchFormData: {},
      searchExamples: {}, // 搜索条件的子组件实例
      modalFormData: {}, // 弹出层绑定数据
      mergeCells: [], // 合并单元格 例如：const cellsList =  [{ row: 0(第几行), col: 0(第几列), rowspan: 0(合并几行), colspan: 0(合并几列)  },]
      isIndeterminate: false,
      totalConfig: {
        col: 0, // 列
        rowspan: 0, //合并几列
        isDefault: false, // 是否默认为合计
        totalParamsName: null, // 后端返回合并参数名称
        colspan: 0, //合并几行
        cellName: "合并",
      }, // 表格合并
      totalReport: [], // 合计对象
      configs: {
        // 配置信息
        columns: [], // 列信息
        formConfig: {
          titleWidth: 100,
          titleAlign: "right",
          searchList: [],
          item: [],
        }, // 搜索框信息
        tableConfig: {
          menuConfig: {
            body: {
              options: [
                [
                  {
                    code: "cellCopy",
                    name: "复制内容",
                    prefixIcon: "vxe-icon-copy",
                    visible: true,
                    disabled: false,
                  },
                ],
              ],
            },
          }, // 右键菜单
          enableCopy: false, //启用粘贴复制
          selectMode: "click", //单击或双击选择数据
          border: true,
          treeConfig: {
            children: "children",
            reserve: true,
          },
          idKey: "id", // 默认勾选判断字段
          resizable: true, // 所有的列是否允许拖动列宽调整大小
          showOverflow: true, // 当内容过长时显示为省略号
          keepSource: false, // 保持原始值的状态，被某些功能所依赖，比如编辑状态、还原数据等（开启后影响性能，具体取决于数据量）
          highlightHoverRow: true, // 鼠标滑动高亮
          highlightCurrentRow: true,
          stripe: true, //斑马线条纹
          showFooter: false, //设置表尾数据
          checkboxConfig: { checkMethod: this.checkBoxMethod },
          radioConfig: { checkMethod: this.checkRadioMethod },
          // "row-config": { isCurrent: true, height: 35, isHover: true },
        }, // 表信息
        toolBarConfig: null, // 操作按钮信息
      },
      exPand: {
        fixed: "left", //将列固定在左侧或者右侧
        isExpand: false, //是否开启展开行
        expandName: "", //展开行显示自定义组件名称
        expandData: {}, // 展开行数据
        expandConfig: {}, //展开行配置参数
        exportParamsData: {}, // 导出参数
        expendState: false, // 行展开状态
        width: "60px", // 展开按钮列宽
      }, // 展开行
      tableData: [], // 列表数据
      selection: [], // 默认选中
      checkStrictly: false,
      selectRow: [],
      selectCache: [],
      pageAble: true, // 允许分页
      tablePage: {
        // 分页
        startPage: 1, //后端规定的分页第一页；只能为1 或 0
        currentPage: 1,
        pageSize:
          process.env.VUE_APP_PAGE_SIZE || this.getThemeSize() === "mini"
            ? 30
            : 15,
        totalResult: 0,
      },
      paging: {
        page: 0,
        size: 0,
      }, //用于记录分页
      paginationSize: [5, 10, 15, 20, 30, 50, 100, 150, 200],
      modalConfig: {}, // 弹框信息
      exportModalConfig: {}, // 导出弹窗信息
      formName: "Form",
      searchList: [],
      cellClickConfig: null,
      editConfig: {
        showIcon: false,
      },
      dictCodeList: {},
      selectType: "checkbox",
      clearFormConfig: true,
      headerFunctionCode: "",
      personalSetting: true,
      personalSettingObj: null,
      isCalculateHeight: true, // 自动计算表格高度
      otherHeight: 0,
      searchOpenHeight: 0,
      tableHeight: this.setPageHeight(),
      screenHeight: window.innerHeight,
      isModalTable: false,
      modalPageHeight: "200px",
      tableParentCode:
        this.$store.state && this.$store.state.navigate
          ? this.$store.state.navigate.functionCode
          : "",
      checkType: null,
      isRowClickCheckBox: true, // 是否点击行选中
      exportParams: {}, // 导出传参
      requestType: "GET",
      functionCodeFiled:
        process.env.VUE_APP_NGINX_STATE == "true"
          ? "MARS_LIST_CODE"
          : "MARSLISTCODE",
      // 配置列表的菜单编码字段名称
      excludedFields: [], // 数据字典筛选出的字段
      getConfigListData: {
        functionCode: "",
        noTop: "",
        noCell: "",
        parentCode: "",
      },
      isCommonFilters: true,
      commonFiltersVisible: false, // 是否打开常用筛选弹框
      screenList: [], // 常用筛选下拉框数据
      activeCommonFilter: "", // 当前选中的常用筛选
      emptyForm: {},
      update: false,
      indeterminateIdKeyList: [], // 半选状态的idKey组成的list
      treeSelectionIdKeyList: [], // 与indeterminateIdKeyList互斥的选中的idKey组成的list，只有
      exportArray: [],
      tableSlots: {},

      isSelecting: false, // 是否正在进行选择操作
      selectionStart: { rowIndex: -1, cellIndex: -1 }, // 选择操作起始单元格位置
      selectionEnd: { rowIndex: -1, cellIndex: -1 }, // 选择操作结束单元格位置
      lastActive: { rowid: "", colid: "" },
    };
  },
  watch: {
    screenHeight(val) {
      this.setPageHeight();
    },
    tableData(val) {
      this.setPageHeight();
    },
    $route(to, from) {
      this.setPageHeight();
    },
    modalConfig: {
      deep: true,
      handler(val) {
        this.$nextTick(() => {
          setTimeout(() => {
            this.setPageHeight();
          }, 10);
        });
      },
    },
    propsObjInData: {
      deep: true,
      handler(val) {
        this.$nextTick(() => {
          setTimeout(() => {
            this.setPageHeight();
          }, 10);
        });
      },
    },
    formData: {
      deep: true,
      immediate: true,
      handler(val) {
        if (val && this.screenList.length && this.isCommonFilters) {
          // 常用筛选时，判断输入是否改变，来清空常用筛选下拉框
          const item = this.screenList.find(
            (v) => v.screenButtonCode == this.activeCommonFilter
          );
          if (item) {
            const _val = {};
            const _oldV = {};
            for (let k in val) {
              _val[k] = val[k] || "";
              _oldV[k] = "";
            }
            if (JSON.stringify(this.emptyForm) === "{}") {
              for (let k in this.formData) {
                this.emptyForm[k] = "";
              }
            }
            const origin = JSON.stringify(_val).replaceAll("[]", '""');
            const common = JSON.stringify(
              Object.assign(_oldV, JSON.parse(item.dataJson))
            );
            if (origin != common && !this.update) {
              this.activeCommonFilter = "";
            }
            this.update = false;
          }
        }
      },
    },
  },
  deactivated() {
    this.$refs.xTable.closeTooltip();
    //解决浏览器后退时未关闭弹框
    let { isModalContainer } = this.feature;
    if (!isModalContainer) {
      this.closeModal();
    }
  },
  mounted() {
    window.onresize = () =>
      (() => {
        window.screenHeight = window.innerHeight;
        this.screenHeight = window.screenHeight;
      })();
    const list = { ...this.formData };
    const itemList = [];
    const { formConfig, columns } = this.configs;
    if (formConfig.searchList && formConfig.searchList.length > 0) {
      this.searchList = this.searchList.concat(formConfig.searchList);
    }
    const { isCommonFilters, enableCopy } = this.feature;
    this.isCommonFilters = isCommonFilters || false;
    this.configs.tableConfig.enableCopy = enableCopy || false;

    // 设置搜索框key
    if (formConfig) {
      Promise.all(
        formConfig.item.map(async (v, i) => {
          list[v.field] = v.value || "";
          itemList[i] = await this.setSearchConfig(v, i);
          return v;
        })
      ).then(() => {
        this.concatSelectList(itemList, "itemList");
        this.formData = {
          ...this.formData,
          ...list,
        };
      });
    }
    if (columns.length > 0) {
      // 获取数据
      if (this.autoGetList) this.getList();
    }
  },

  /**
   * 设置 控制清空已选数据静态方法
   */
  setClearSelection(val) {
    CLEAR_SELECTION = val;
  },

  /**
   *
   */
  methods: {
    setTableClass() {
      //  mytable-scrollbar
      let className = "";
      if (this.configs.tableConfig && this.configs.tableConfig.enableCopy) {
        className = "mytable-scrollbar reset_table_default";
      } else {
        className = "mytable-scrollbar";
      }
      return className;
    },
    //返回table的ref名称
    getTablexGrid() {
      return this.$refs.xTable;
    },
    //添加事件
    addListener() {
      //添加多选列
      this.$nextTick(() => {
        let tbody = this.getTablexGrid().$el.querySelector(
          ".vxe-table--main-wrapper table tbody"
        );
        if (tbody) {
          tbody.addEventListener("mousedown", this.tbodymousedown);
          tbody.addEventListener("mouseup", this.tbodymouseup);
          tbody.addEventListener("mousemove", (e) => {
            let target = e.target || e.srcElement;
            if (target.offsetParent._prevClass.includes("vxe-body--column")) {
              this.columnHeight = target.offsetParent.clientHeight;
            }
            this.tbodymousemove(e);
          });
          tbody.addEventListener("paste", this.tbodykeydown);
        }
        let bodyWrapper = this.getTablexGrid().$el.querySelector(
          ".vxe-table--main-wrapper .vxe-table--body-wrapper"
        );
        if (bodyWrapper) {
          //注意这里的ref名称，这里是非fixed区域的框的名称
          bodyWrapper.appendChild(this.$refs.cellarea);
        }

        setTimeout(() => {
          let fixedtbody = this.getTablexGrid().$el.querySelector(
            ".vxe-table--fixed-wrapper .vxe-table--body tbody"
          );
          console.log("浮动列复制：", fixedtbody);
          if (fixedtbody) {
            fixedtbody.addEventListener("mousedown", this.tbodymousedown);
            fixedtbody.addEventListener("mouseup", this.tbodymouseup);
            fixedtbody.addEventListener("mousemove", (e) => {
              let target = e.target || e.srcElement;
              if (target.offsetParent._prevClass.includes("vxe-body--column")) {
                this.columnHeight = target.offsetParent.clientHeight;
              }
              this.tbodymousemove(e);
            });
            fixedtbody.addEventListener("paste", this.tbodykeydown);
          }

          let fixedBodyWrapper = this.getTablexGrid().$el.querySelector(
            ".vxe-table--fixed-wrapper .vxe-table--body-wrapper"
          );
          if (fixedBodyWrapper) {
            //注意这里的ref名称，这里是fixed区域的框的名称
            fixedBodyWrapper.appendChild(this.$refs.fixedcellarea);
          }
        }, 500);
      });
    },
    //鼠标按下事件
    tbodymousedown(event) {
      //左键
      if (event.button === 0) {
        // 记录选择操作起始位置
        this.selectionStart = this.getCellPosition(event.target);
        this.isSelecting = true;
      }
    },
    //鼠标移动事件
    tbodymousemove(event) {
      //左键
      if (event.button === 0) {
        if (!this.isSelecting) return;
        // 记录选择操作结束位置
        this.selectionEnd = this.getCellPosition(event.target);
        //设置样式
        this.setselectedCellArea();
        //持续向右滚动
        let x = event.clientX;
        let table = this.getTablexGrid().$el.querySelector(
          ".vxe-table--body-wrapper table"
        );
        if (table) {
          let tableRect = table.parentElement.getBoundingClientRect();
          if (x > tableRect.right - 20) {
            table.parentElement.scrollLeft += 20;
          }
        }
      }
    },
    //鼠标按键结束事件
    tbodymouseup(event) {
      //左键
      if (event.button === 0) {
        this.isSelecting = false;
      }
    },
    // 获取单元格位置
    getCellPosition(cell) {
      try {
        while (cell.tagName !== "TD") {
          cell = cell.parentElement;
        }
        // const rowIndex = cell.parentElement.rowIndex;
        // const cellIndex = cell.cellIndex;
        let visibleColumn =
          this.getTablexGrid().getTableColumn()["visibleColumn"];
        const cellIndex = visibleColumn.findIndex((col) => {
          return col.id == cell.getAttribute("colid");
        }); //获取表格列索引

        let visibleData = this.getTablexGrid().getTableData()["visibleData"];
        const rowIndex =
          visibleData.length &&
          visibleData.findIndex((row) => {
            return row._X_ROW_KEY == cell.parentElement.getAttribute("rowid");
          }); //获取数据行索引
        return { rowIndex, cellIndex };
      } catch (e) {
        return { rowIndex: -1, cellIndex: -1 };
      }
    },
    //设置框打开
    setselectedCellArea() {
      try {
        let startRowIndex = this.selectionStart["rowIndex"];
        let endRowIndex = this.selectionEnd["rowIndex"];
        let startColumnIndex = this.selectionStart["cellIndex"];
        let endColumnIndex = this.selectionEnd["cellIndex"];
        let { width, height, left, top } = this.getAreaBoxPostion();

        // .vxe-table--fixed-wrapper .vxe-table--body-wrapper
        // .vxe-table--main-wrapper .vxe-table--body-wrapper
        let activeElement = this.getTablexGrid().$el.querySelector(
          ".vxe-table--main-wrapper .vxe-table--body-wrapper .vxe-table--cell-active-area"
        );
        let mainElement = this.getTablexGrid().$el.querySelector(
          ".vxe-table--main-wrapper .vxe-table--body-wrapper .vxe-table--cell-main-area"
        );
        let fixedActiveElement = this.getTablexGrid().$el.querySelector(
          ".vxe-table--fixed-wrapper .vxe-table--body-wrapper .vxe-table--cell-active-area"
        );
        let fixedMainElement = this.getTablexGrid().$el.querySelector(
          ".vxe-table--fixed-wrapper .vxe-table--body-wrapper .vxe-table--cell-main-area"
        );
        //获取固定列宽度fixed--hidden
        let fixedWidth = 0;
        let flexDiv = this.getTablexGrid().$el.querySelector(
          ".vxe-table--fixed-left-wrapper"
        );
        if (flexDiv) {
          fixedWidth = flexDiv.offsetWidth;
        }
        var elements = [
          activeElement,
          mainElement,
          fixedActiveElement,
          fixedMainElement,
        ];
        elements.forEach((element) => {
          if (element) {
            element.style.width = `${width}px`;
            element.style.height = `${height}px`;
            element.style.top = `${top}px`;
            element.style.left = `${left}px`;
            element.style.display = "block";
          }
        });
        this.openAreaBox();
        this.selectionStart = {
          cellIndex: startColumnIndex,
          rowIndex: startRowIndex,
        };
        this.selectionEnd = {
          cellIndex: endColumnIndex,
          rowIndex: endRowIndex,
        };
      } catch (e) {
        // console.log(e);
      }
    },
    handleFieldOrColumn(_vm, fieldOrColumn) {
      if (fieldOrColumn) {
        return _.isString(fieldOrColumn)
          ? _vm.getTablexGrid().getColumnByField(fieldOrColumn)
          : fieldOrColumn;
      }
      return null;
    },
    //由于vxe-table3.3.3不支持获取列宽方法getColumnWidth()
    getColumnWidth(fieldOrColumn) {
      const column = this.handleFieldOrColumn(this, fieldOrColumn);
      if (column) {
        return column.renderWidth;
      }
      return 0;
    },
    //获取单元格高度
    getColumnHeight(fieldOrColumn) {
      const column = this.handleFieldOrColumn(this, fieldOrColumn);
      const td = this.getTablexGrid().$el.querySelector(
        `td[colid="${column.id}"]`
      ).offsetHeight;
      if (column) {
        return td;
      }
      return 0;
    },
    //根据开始位置和结束位置的索引计算框的width,height,left,top
    getAreaBoxPostion() {
      let startRowIndex = this.selectionStart["rowIndex"]; //行 开始位置
      let endRowIndex = this.selectionEnd["rowIndex"]; //行 结束位置
      let startColumnIndex = this.selectionStart["cellIndex"]; //列 开始位置
      let endColumnIndex = this.selectionEnd["cellIndex"]; //列 结束位置
      let visibleColumn =
        this.getTablexGrid().getTableColumn()["visibleColumn"];
      let width = 0,
        height = 0,
        left = 0,
        top = 0;
      let fixedwidth = 0,
        fixedheight = 0,
        fixedleft = 0,
        fixedtop = 0;
      let visibleData = this.tableData;
      if (
        startColumnIndex < 0 ||
        endColumnIndex < 0 ||
        startRowIndex < 0 ||
        endRowIndex < 0
      ) {
        return;
      }
      let maxColumnIndex = visibleColumn.length - 1;
      let maxRowIndex = visibleData.length - 1;
      if (endColumnIndex > maxColumnIndex) {
        endColumnIndex = maxColumnIndex;
      }
      if (endRowIndex > maxRowIndex) {
        endRowIndex = maxRowIndex;
      }

      //正向
      if (startColumnIndex <= endColumnIndex && startRowIndex <= endRowIndex) {
        visibleColumn.forEach((col, index) => {
          if (index < startColumnIndex) {
            left += this.getColumnWidth(col);
          }
          if (index <= endColumnIndex && startColumnIndex <= index) {
            width += this.getColumnWidth(col);
          }
        });
        height = (endRowIndex - startRowIndex + 1) * this.columnHeight;
        top = startRowIndex * this.columnHeight;
      } else {
        //反向
        if (endColumnIndex <= startColumnIndex) {
          //反向：从右向左或左上拖动,从下向上拖动
          for (let i = endColumnIndex; i <= startColumnIndex; i++) {
            width += this.getColumnWidth(visibleColumn[i]); //获取列宽度
          }
          if (endRowIndex <= startRowIndex) {
            height = (startRowIndex - endRowIndex + 1) * this.columnHeight;
            top = endRowIndex * this.columnHeight;
          } else {
            height = (endRowIndex - startRowIndex + 1) * this.columnHeight;
            top = startRowIndex * this.columnHeight;
          }
        } else {
          //反向：从下向右上拖动
          for (let i = startColumnIndex; i <= endColumnIndex; i++) {
            width += this.getColumnWidth(visibleColumn[i]); //获取列宽度
          }
          height = (startRowIndex - endRowIndex + 1) * this.columnHeight;
          top = endRowIndex * this.columnHeight;
        }
        visibleColumn.forEach((col, index) => {
          if (endColumnIndex < startColumnIndex && index < endColumnIndex) {
            left += this.getColumnWidth(col);
          }
          if (startColumnIndex <= endColumnIndex && index < startColumnIndex) {
            left += this.getColumnWidth(col);
          }
        });
      }
      if (height <= 0 || width <= 0) {
        this.destroyAreaBox();
        return;
      }
      return { width, height, left, top };
    },
    //显示范围框
    openAreaBox() {
      let elementOne = this.getTablexGrid().$el.querySelector(
        ".vxe-table--main-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementOne) {
        elementOne.style.display = "block";
      }
      let elementTwo = this.getTablexGrid().$el.querySelector(
        ".vxe-table--fixed-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementTwo) {
        elementTwo.style.display = "block";
      }
    },
    //关闭复制范围框
    closeAreaBox() {
      let elementOne = this.getTablexGrid().$el.querySelector(
        ".vxe-table--main-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementOne) {
        elementOne.style.display = "none";
      }
      let elementTwo = this.getTablexGrid().$el.querySelector(
        ".vxe-table--fixed-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementTwo) {
        elementTwo.style.display = "none";
      }
    },
    //销毁复制范围框
    destroyAreaBox() {
      this.selectionStart = { rowIndex: -1, cellIndex: -1 };
      this.selectionEnd = { rowIndex: -1, cellIndex: -1 };
      let elementOne = this.getTablexGrid().$el.querySelector(
        ".vxe-table--main-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementOne) {
        elementOne.style.display = "none";
      }
      let elementTwo = this.getTablexGrid().$el.querySelector(
        ".vxe-table--fixed-wrapper .vxe-table--body-wrapper .vxe-table--cell-area"
      );
      if (elementTwo) {
        elementTwo.style.display = "none";
      }
    },
    toolbarButtonClickEvent({ code, button }) {
      let tableData,
        rowStart,
        rowEnd,
        selectRows,
        colStart,
        colEnd,
        tableColumn,
        selectCols;
      switch (code) {
        case "getcellselctdata":
          //这里需要是visibleData
          tableData = this.tableData || [];
          rowStart = this.selectionStart.rowIndex;
          rowEnd = this.selectionEnd.rowIndex;
          selectRows = tableData.filter((col, index) => {
            return rowStart <= index && rowEnd >= index;
          });
          //这里需要是visibleColumn
          colStart = this.selectionStart.cellIndex;
          colEnd = this.selectionEnd.cellIndex;
          tableColumn = this.getTablexGrid().getTableColumn()["visibleColumn"];
          selectCols = tableColumn.filter((col, index) => {
            return colStart <= index && colEnd >= index;
          });
          break;
      }
    },
    tableKeydown({ $event }) {
      this.tbodykeydown($event);
    },
    //判断是否为Mac系统
    isMacOS() {
      return /Mac|iPod|iPhone|iPad/.test(navigator.platform);
    },
    // 键盘事件
    tbodykeydown(event) {
      let tablexgrid = this.getTablexGrid();
      let tableColumn = this.getTablexGrid().getTableColumn()["visibleColumn"];
      let tableData = this.tableData || [];
      let startRowIndex = this.selectionStart["rowIndex"];
      let endRowIndex = this.selectionEnd["rowIndex"];
      let startColumnIndex = this.selectionStart["cellIndex"];
      let endColumnIndex = this.selectionEnd["cellIndex"];
      let maxColumnIndex = tableColumn.length - 1;
      let maxRowIndex = tableData.length - 1;
      let minColumnIndex = 0;
      let minRowIndex = 0;
      if (this.isMacOS()) {
        if (event.metaKey && event.keyCode == 67) {
          //ctrl+c 复制
          this.contextMenuClickEvent({ menu: { code: "cellCopy" } });
          event.preventDefault();
        }
      } else {
        if (event.ctrlKey && event.keyCode === 67) {
          //ctrl+c 复制
          this.contextMenuClickEvent({ menu: { code: "cellCopy" } });
          event.preventDefault();
        } else if (event.ctrlKey && event.keyCode === 86) {
          //ctrl+v 粘贴
          // this.contextMenuClickEvent({ menu: { code: "cellPaste" } });
          // event.preventDefault();
        } else if (event.ctrlKey && event.key === "d") {
          //ctrl+d
          // this.contextMenuClickEvent({ menu: { code: "cellLineCopy" } });
          // event.preventDefault();
        } else if (event.key === "Delete") {
          //delete
          // this.contextMenuClickEvent({ menu: { code: "cellDelete" } });
          // event.preventDefault();
        } else if (event.ctrlKey && event.key === "x") {
          //ctrl+x
          // this.contextMenuClickEvent({ menu: { code: "cellCut" } });
          // event.preventDefault();
        } else if (event.ctrlKey && event.key === "z") {
          //ctrl+z
          // this.contextMenuClickEvent({ menu: { code: "cellSortValue" } });
          // event.preventDefault();
        }
        //  else if (event.keyCode === 39) {
        //   //右键 向右
        //   if (endColumnIndex + 1 <= maxColumnIndex) {
        //     var currentRow = tablexgrid.getCurrentRecord();
        //     const rowIndex = tableData.findIndex((row) => {
        //       return row._X_ROW_KEY == currentRow._X_ROW_KEY;
        //     });
        //     this.selectionStart = {
        //       cellIndex: endColumnIndex + 1,
        //       rowIndex: rowIndex,
        //     };
        //     this.selectionEnd = {
        //       cellIndex: endColumnIndex + 1,
        //       rowIndex: rowIndex,
        //     };
        //   }
        //   this.setselectedCellArea();
        //   this.tableScrollMove("right");
        //   event.preventDefault();
        // } else if (event.keyCode === 37) {
        //   //左键 向左
        //   if (startColumnIndex - 1 >= minColumnIndex) {
        //     let currentRow = tablexgrid.getCurrentRecord();
        //     const rowIndex = tableData.findIndex((row) => {
        //       return row._X_ROW_KEY == currentRow._X_ROW_KEY;
        //     });
        //     this.selectionStart = {
        //       cellIndex: startColumnIndex - 1,
        //       rowIndex: rowIndex,
        //     };
        //     this.selectionEnd = {
        //       cellIndex: startColumnIndex - 1,
        //       rowIndex: rowIndex,
        //     };
        //   }
        //   this.setselectedCellArea();
        //   this.tableScrollMove("left");
        //   event.preventDefault();
        // } else if (event.keyCode === 38) {
        //   //向上
        //   let currentRow = tablexgrid.getCurrentRecord();
        //   const rowIndex = tableData.findIndex((row) => {
        //     return row._X_ROW_KEY == currentRow._X_ROW_KEY;
        //   });
        //   if (rowIndex - 1 >= minRowIndex) {
        //     this.selectionStart = {
        //       cellIndex: startColumnIndex,
        //       rowIndex: rowIndex - 1,
        //     };
        //     this.selectionEnd = {
        //       cellIndex: startColumnIndex,
        //       rowIndex: rowIndex - 1,
        //     };
        //   }
        //   this.setselectedCellArea();
        //   //判断是否小于最小行的个数
        //   event.preventDefault();
        // } else if (event.keyCode === 40) {
        //   //向下
        //   let currentRow = tablexgrid.getCurrentRecord();
        //   const rowIndex = tableData.findIndex((row) => {
        //     return row._X_ROW_KEY == currentRow._X_ROW_KEY;
        //   });
        //   if (rowIndex + 1 <= maxRowIndex) {
        //     this.selectionStart = {
        //       cellIndex: startColumnIndex,
        //       rowIndex: rowIndex + 1,
        //     };
        //     this.selectionEnd = {
        //       cellIndex: startColumnIndex,
        //       rowIndex: rowIndex + 1,
        //     };
        //   }
        //   this.setselectedCellArea();
        //   event.preventDefault();
        // }
      }
    },
    //控制滚动条，元素隐藏时滚动条自动滚动到显示的位置
    //move：快捷键左右时有效,其他无效
    tableScrollMove(move) {
      let tableColumn = this.getTablexGrid().getTableColumn()["visibleColumn"];
      let tableData = this.tableData || [];
      let startRowIndex = this.selectionStart["rowIndex"];
      let endRowIndex = this.selectionEnd["rowIndex"];
      let startColumnIndex = this.selectionStart["cellIndex"];
      let endColumnIndex = this.selectionEnd["cellIndex"];

      let fixedWidth = 0;

      //获取固定列宽度fixed--hidden
      let flexDiv = this.getTablexGrid().$el.querySelector(
        ".vxe-table--fixed-left-wrapper"
      );
      if (flexDiv) {
        fixedWidth = flexDiv.offsetWidth;
      }
      //获取td
      var td;
      var tbody = this.getTablexGrid().$el.querySelector(
        ".vxe-table--main-wrapper table tbody"
      );
      if (tbody && move == "left") {
        var column = tableColumn[startColumnIndex];
        td = tbody.querySelector(`td[colid="${column.id}"]`);
      } else if (tbody && move == "right") {
        let column = tableColumn[endColumnIndex];
        td = tbody.querySelector(`td[colid="${column.id}"]`);
      }
      if (td) {
        //判断是否隐藏
        let tdRect = td.getBoundingClientRect();
        let table = this.getTablexGrid().$el.querySelector(
          ".vxe-table--body-wrapper table"
        );
        if (table) {
          let tableRect = table.parentElement.getBoundingClientRect();
          //需要减去左边固定列的宽度
          if (
            tdRect.top < tableRect.top ||
            tdRect.bottom > tableRect.bottom ||
            tdRect.left < tableRect.left + fixedWidth ||
            tdRect.right > tableRect.right
          ) {
            if (move == "right") {
              table.parentElement.scrollLeft += tdRect.right - tableRect.right;
            } else if (move == "left") {
              table.parentElement.scrollLeft +=
                tdRect.left - tableRect.left - fixedWidth;
            }
          } else {
            // console.log("该 td 元素未隐藏");
          }
        }
      }
    },
    //
    contextMenuClickEvent({
      menu,
      row,
      column,
      rowIndex,
      columnIndex,
      $event,
    }) {
      let startRowIndex = this.selectionStart["rowIndex"];
      let endRowIndex = this.selectionEnd["rowIndex"];
      let startColumnIndex = this.selectionStart["cellIndex"];
      let endColumnIndex = this.selectionEnd["cellIndex"];
      let tableColumn = JSON.parse(
        JSON.stringify(this.getTablexGrid().getTableColumn()["visibleColumn"])
      );
      let tableData = this.getTablexGrid().getTableData()["visibleData"];
      let enterStr = "\r\n";
      let spaceStr = "\t";
      let data = [];
      let finalStr = null;
      let firstRow = tableData[startRowIndex];
      if (
        tableColumn.length &&
        this.configs.columns &&
        this.configs.columns.length
      ) {
        tableColumn = tableColumn.map((item) => {
          let obj = { ...item };
          const v = this.configs.columns.find((v) => v.field == item.property);
          return {
            ...obj,
            field: v.field,
            dictCode: v.dictCode || null,
          };
        });
      }
      switch (menu.code) {
        //复制
        case "cellCopy":
          //正向
          if (
            startColumnIndex <= endColumnIndex &&
            startRowIndex <= endRowIndex
          ) {
            for (let i = startRowIndex; i <= endRowIndex; i++) {
              let value = [];
              for (let j = startColumnIndex; j <= endColumnIndex; j++) {
                // 过滤字典表值
                let str = null;
                if (tableColumn[j].dictCode) {
                  str = this.getDictCode(
                    tableData[i][tableColumn[j].field],
                    tableColumn[j].dictCode
                  );
                } else {
                  str = tableData[i][tableColumn[j].field];
                }
                value.push(str);
              }
              data.push(value);
            }
          } else {
            //反向区分大于或小与开始
            if (endRowIndex <= startRowIndex) {
              for (let i = endRowIndex; i <= startRowIndex; i++) {
                let value = [];
                for (let j = endColumnIndex; j <= startColumnIndex; j++) {
                  // 过滤字典表值
                  let str = null;
                  if (tableColumn[j].dictCode) {
                    str = this.getDictCode(
                      tableData[i][tableColumn[j].field],
                      tableColumn[j].dictCode
                    );
                  } else {
                    str = tableData[i][tableColumn[j].field];
                  }
                  value.push(str);
                }
                data.push(value);
              }
            } else {
              for (let i = startRowIndex; i <= endRowIndex; i++) {
                let value = [];
                for (let j = endColumnIndex; j <= startColumnIndex; j++) {
                  // 过滤字典表值
                  let str = null;
                  if (tableColumn[j].dictCode) {
                    str = this.getDictCode(
                      tableData[i][tableColumn[j].field],
                      tableColumn[j].dictCode
                    );
                  } else {
                    str = tableData[i][tableColumn[j].field];
                  }
                  value.push(str);
                }
                data.push(value);
              }
            }
          }
          finalStr = data
            .map((value) => {
              return value.join(spaceStr);
            })
            .join(enterStr);
          this.copyValue(finalStr);
          break;
        //粘贴
        case "cellPaste":
          navigator.clipboard.readText().then((text) => {
            if (text) {
              //去除首尾换行
              text = text.replace(/^\r\n+|\r\n+$/g, "");
              var snsArr = text.split(/\r\n+/);
              var tArr = snsArr.map((value) => {
                return value.split("\t");
              });
              for (var i = 0; i < tArr.length; i++) {
                let line = tArr[i];
                if (startRowIndex + i > tableData.length - 1) break;
                let row = tableData[startRowIndex + i];
                for (var j = 0; j < line.length; j++) {
                  if (startColumnIndex + j > tableColumn.length) break;
                  let column = tableColumn[startColumnIndex + j];
                  row[column.field] = line[j];
                }
              }
            }
          });
          break;
        //delete清除
        case "cellDelete":
          for (let i = startRowIndex; i <= endRowIndex; i++) {
            if (i > tableData.length - 1) break;
            for (let j = startColumnIndex; j <= endColumnIndex; j++) {
              if (j > tableColumn.length - 1) break;
              let row = tableData[i];
              let column = tableColumn[j];
              this.getTablexGrid().clearData(row, column.property);
            }
          }
          break;
        case "cellLineCopy":
          //第一行的值不变,后面的行等于第一行的值

          for (let i = startRowIndex + 1; i <= endRowIndex; i++) {
            if (i > tableData.length - 1) break;
            for (let j = startColumnIndex; j <= endColumnIndex; j++) {
              if (j > tableColumn.length - 1) break;
              tableData[i][tableColumn[j].field] =
                firstRow[tableColumn[j].field];
            }
          }
          break;
        case "cellCut":
          //剪切
          this.contextMenuClickEvent({ menu: { code: "cellCopy" } });
          this.contextMenuClickEvent({ menu: { code: "cellDelete" } });
          break;
        case "cellSortValue":
          //自增
          for (let i = startRowIndex + 1; i <= endRowIndex; i++) {
            if (i > tableData.length - 1) break;
            for (let j = startColumnIndex; j <= endColumnIndex; j++) {
              if (j > tableColumn.length - 1) break;
              let value = firstRow[tableColumn[j].field];
              if (!value) break;
              if (!isNaN(value)) {
                tableData[i][tableColumn[j].field] =
                  parseFloat(value) + (i - startRowIndex);
              } else {
                //最后一个字符
                let lastChar = value[value.length - 1];
                //去除最后一个字符
                let nvalChar = value.slice(0, -1);
                if (/[a-zA-Z]/.test(lastChar)) {
                  let result = this.generateAlphabetChars(
                    lastChar,
                    i - startRowIndex + 1
                  );
                  tableData[i][tableColumn[j].field] = nvalChar + result;
                }
              }
            }
          }
          break;
      }
    },
    //数据自增的工具方法
    generateAlphabetChars(c, shift) {
      /**
       * 将一个字符按照指定的偏移量进行移位
       * @param {string} c 需要移位的字符
       * @param {number} shift 移位的偏移量
       * @returns {string} 移位后的字符
       */
      // 将字符转换为 ASCII 码
      var asciiCode = c.charCodeAt(0);
      // 计算移位后的 ASCII 码
      var shiftedAsciiCode = asciiCode + shift;
      let flag = false;
      if (shiftedAsciiCode > 122) {
        shiftedAsciiCode -= 26;
      } else if (shiftedAsciiCode < 97) {
        shiftedAsciiCode += 26;
      }
      // 将 ASCII 码转换为字符
      const shiftedChar = String.fromCharCode(shiftedAsciiCode);
      return asciiCode + shift > 122 ? "a" + shiftedChar : shiftedChar;
    },
    //复制的工具方法
    copyValue(value) {
      if (!value) {
        this.$message.warning("复制内容为空");
        return;
      }
      if (XEClipboard.copy(value)) {
        this.$message.success("已复制到剪贴板！");
      } else {
        this.$message.success("当前浏览器不支持此功能!");
      }
    },
    // 解析剪切板表格数据
    parserClipData(_table) {
      let data = [];
      _table.forEach((tr) => {
        let tmp = [];
        let cells = tr.cells;
        for (let i = 0; i < cells.length; i++) {
          let _td = cells[i];
          let value = _td.getAttribute("data");
          if (value !== null && typeof value !== "undefined") {
            let _value = JSON.parse(decodeURI(value));
            tmp.push(_value);
          } else {
            let text = _td.innerText;
            tmp.push(text);
          }
        }
        data = [...data, ...tmp];
      });
      return data;
    },
    setPasteField(field, value) {
      if (field) {
        this.formData[field] = value;
      }
    },
    paste(event, { searchDataType }, value) {
      if (
        typeof searchDataType !== "undefined" &&
        Array.isArray(searchDataType) &&
        searchDataType.length
      ) {
        event.preventDefault();
        let clipboardContent = event.clipboardData.getData("text/plain");
        let tmp = [];
        if (value) {
          tmp.push(value);
        }
        let _method = {
          lineBreak: this.pasteLineBreak,
          pause: this.pastePause,
          comma: this.pasteComma,
          blankSpace: this.pasteBlankSpace,
        };
        // 默认执行换行策略
        const result = _method["lineBreak"].call(this, clipboardContent, event);
        if (result && result.data) {
          tmp = [...tmp, ...result.data];
        }
        // 按照该顺序执行一下匹配策略
        let tactics = ["pause", "blankSpace", "comma"];
        tactics.forEach((key) => {
          if (searchDataType.includes(key)) {
            if (tmp.length === 0) {
              const result = _method[key].call(this, clipboardContent, event);
              if (Array.isArray(result)) {
                tmp = [...tmp, ...result];
              }
            } else {
              let _arr1 = tmp.reduce((next, item) => {
                let _arr3 = _method[key].call(this, item);
                next = next.concat(_arr3);
                return next;
              }, []);
              tmp = [..._arr1];
            }
          }
        });
        // 过滤空字符串
        if (tmp && tmp.length) {
          tmp = tmp.filter((item) => !!item);
        }
        return tmp && tmp.length ? tmp.join(",") : "";
      }
    },

    // 剪切板-解析顿号
    pastePause(str) {
      let arr = [];
      if (str.indexOf("、") !== -1) {
        arr = str.split("、");
      } else {
        arr.push(str);
      }
      return arr;
    },
    // 剪切板-解析逗号
    pasteComma(str) {
      let arr = [];
      if (str.indexOf("，") !== -1) {
        arr = str.split("，");
      } else {
        arr.push(str);
      }
      return arr;
    },
    // 剪切板-解析空格
    pasteBlankSpace(str) {
      let arr = [];
      if (str.indexOf(" ") !== -1) {
        arr = str.split(/\s+/);
      } else {
        arr.push(str);
      }
      return arr;
    },
    // 剪切板-解析换行
    pasteLineBreak(str, event) {
      let arr = [];
      let html = event.clipboardData.getData("text/html");
      const _doc = new DOMParser().parseFromString(html, "text/html");
      // 表格所有行
      const _trs = Array.from(_doc.querySelectorAll("table tr"));
      // 是否表格
      if (_trs && _trs.length) {
        arr = this.parserClipData(_trs);
        return {
          isTable: true,
          data: arr,
        };
      } else {
        if (this.hasLine(str)) {
          if (str.indexOf("\n") !== -1) {
            arr = str.split("\n");
          } else if (str.indexOf("\r\n") !== -1) {
            arr = str.split("\r\n");
          }
        } else {
          arr.push(str);
        }
        return {
          isTable: false,
          data: arr,
        };
      }
    },
    // 是否有换行符
    hasLine(str) {
      return str.indexOf("\n") !== -1 || str.indexOf("\r\n") !== -1;
    },
    // 导出省略
    getComponent(title) {
      const _title = title || "";
      let _text = title;
      if (_text === undefined || _text === "" || _text === null) {
        _text = "-";
      }
      let _showExportNum =
        typeof this.showExportNum == "number" ? this.showExportNum : 6;
      //中文占两个字符(大写字母按两个字符算)，进行中文判定
      _showExportNum = _showExportNum * 2;
      let sliceLength = 0;
      let titleIndex = 0;
      let sliceTitle = "";
      while (sliceLength < _showExportNum && titleIndex < _title.length) {
        let curChar = _title[titleIndex];
        if (/[\u4e00-\u9fa5]|[A-Z]/g.test(curChar)) {
          sliceLength += 2;
          //最后一个字符为中文，占半个字符，则不截取中文
          if (sliceLength > _showExportNum) {
            break;
          }
        } else {
          sliceLength++;
        }
        sliceTitle += curChar;
        titleIndex++;
      }
      if (titleIndex < _title.length) {
        return {
          title: sliceTitle + "...",
          ellipsis: true,
        };
      }
      return {
        title: _text,
        ellipsis: false,
      };
    },
    // 导出字段选择
    checkExportChange(val) {
      this.isExportCheckAll =
        val && val.length ? val.length === this.exportArray.length : false;
    },
    // 全选导出
    exportCheckAll(val) {
      this.checkList = val ? this.exportArray.map((it) => it.field) : [];
    },
    // 导出选择确定
    async onExportSubmit() {
      const checkList = this.exportArray
        .filter((it) => this.checkList.includes(it.field))
        .map((v) => ({
          field: v.field,
          title: v.title,
          menuCode: `${v.parentCode}@${v.functionCode}`,
        }));
      if (!checkList.length) {
        this.$message.warning("请选择需要导出的信息");
        return;
      }
      const modalName = this.getModal();
      const res = await request.post(
        `${modalName}/v1/exportTask/exportTaskField`,
        checkList
      );
      this.modalName = "ExportModal";
      const formData = this.exportParamsData.formData || {};

      const { columnStrategyCode } = this.feature;
      this.propsObjInData = {
        ...this.exportParamsData,
        formData: {
          ...formData,
          columnStrategyCode: columnStrategyCode || "flexible",
        },
        exportModalName: this.exportModalName,
      };
      this.closeExportModal();
    },
    // 导出选择关闭
    closeExportModal() {
      this.exportModalConfig = {
        title: "导出",
        type: "modal",
        width: 800,
        visible: false,
      };
    },
    // 展开组件中抛出结果
    eventExpand(data) {
      return data;
    },
    //绑定动态事件
    getTableDynamicEvent() {
      let tableHandier = {};
      const { enableCopy } = this.configs.tableConfig;
      if (enableCopy) {
        //是否启用复制
        tableHandier = {
          keydown: this.tableKeydown,
          "toolbar-button-click": this.toolbarButtonClickEvent,
          "menu-click": this.contextMenuClickEvent,
        };
      }
      return tableHandier;
    },
    // 有合并需求就关闭树状\展开行配置
    getMerageCellConfig() {
      const { treeConfig, menuConfig, ...other } = this.configs.tableConfig;
      const { isExpand, expandConfig, ...expandEvent } = this.exPand; // 展开行
      let newTableConfig = { ...other };
      if (!this.mergeCells.length) {
        const newTreeConfig = {
          ...treeConfig,
          ...this.handleTreeConfig(),
          loadMethod: this.loadChildrenMethod,
        };
        //有树形
        newTableConfig.treeConfig = newTreeConfig;
      } else {
        //有合并
        newTableConfig.mergeCells = this.mergeCells;
      }
      if (isExpand) {
        // 有展开
        newTableConfig.expandConfig = {
          ...expandConfig,
        };
      }
      if (this.feature.enableCopy) {
        //是否复制
        newTableConfig = {
          ...newTableConfig,
          menuConfig,
        };
      }
      return newTableConfig;
    },
    // vxetable表尾合计
    footerMethod() {
      let footerData = [];
      let average = []; //平均
      let summation = []; //求和
      if (this.configs && this.configs.columns && this.configs.columns.length) {
        this.configs.columns.forEach((item) => {
          if (item.visible) {
            if (item.average) {
              average.push(item.average);
            } else {
              if (
                ["checkTypecheckbox", "checkTyperadio"].includes(item.field)
              ) {
                average.push("平均");
              } else {
                average.push("");
              }
            }
            if (item.summation) {
              summation.push(item.summation);
            } else {
              if (
                ["checkTypecheckbox", "checkTyperadio"].includes(item.field)
              ) {
                summation.push("求和");
              } else {
                summation.push("");
              }
            }
          }
        });
      }
      if (
        average.find((item) => item !== "平均" && item !== "" && item !== null)
      ) {
        footerData.push(average);
      }
      if (
        summation.find(
          (item) => item !== "求和" && item !== "" && item !== null
        )
      ) {
        footerData.push(summation);
      }
      return footerData;
    },

    //判断是否是Vue组件
    isVueComponent(options) {
      if (!options) {
        return false;
      }
      return (
        typeof options.template === "string" ||
        typeof options.render === "function"
      );
    },
    // 个性化设置开启关闭
    visibleChange(val) {
      if (val) {
        this.$refs.PersonalSetting.getList();
      }
    },
    filterButton(item, row) {
      // 保证不会与列表字段重复 多层结构页面崩
      row.buttons_line_copy = row.buttons_line_copy || [
        ...item.buttons.filter((e) => {
          return this.clickVisible({ val: e, row });
        }),
      ];
    },
    tableRowClassName({ row, rowIndex }) {
      const { idKey } = this.configs.tableConfig;
      return this.selection.includes(row[idKey]) ? "row-is-checked" : "";
    },
    tableCellstyle({ row, column }) {
      return "";
    },
    tableHeaderClassName({ row, rowIndex }) {
      return "table-header";
    },
    // 对搜索框进行拼接
    concatSelectList(list, itemList) {
      if (list.length > 0) {
        if (itemList) {
          this.searchList = list.concat(this.searchList);
        } else {
          // this.searchList = this.searchList.concat(list);
          this.searchList = list;
        }
      }
      this.searchList.sort((a, b) => {
        return +a.render.showOrder - +b.render.showOrder; //对父级排序
      });
      // 配置回调获取到了
      if (this.configs.columns.length > 0) {
        this.configs.columns.forEach((v) => {
          for (let i = 0; i < this.searchList.length; i += 1) {
            const a = this.searchList[i];
            if (a.field === v.field && v.search === "false") {
              this.searchList.splice(i, 1);
              i -= 1;
            }
          }
        });
      }
      let spanEndCount = 0;
      let spanFirstCount = 0;
      let spanshow = this.isCommonFilters ? 15 : 18;
      this.searchList.map((v) => {
        const rowData = v;
        spanEndCount += parseInt(rowData.span || 6, 0);
        if (spanEndCount > spanshow) {
          rowData.folding = true;
        } else {
          spanFirstCount += parseInt(rowData.span || 6, 0);
        }
        return rowData;
      });
      this.spanEndCount = spanEndCount % 24;
      this.spanFirstCount = spanFirstCount;
      this.searchSpan = 24 - spanFirstCount >= 6 ? 24 - spanFirstCount : 24;
      this.oldSpan =
        this.spanEndCount > 0 ? (4 - this.spanEndCount / 6) * 6 : 24;
    },
    setTableSelectedRow() {},
    selectable({ row }) {
      if (this.disabledRow && typeof this.disabledRow === "function") {
        return this.disabledRow(row);
      }
      return true;
    },
    editActivedEvent: Function,
    _formMounted(instance) {
      if (instance) {
        let hasFooter = instance.hasFooter();
        this.modalConfig = {
          ...this.modalConfig,
          hasFooter,
        };
      }
    },
    formLoadComplete: Function,
    isExtendsFn(item) {
      return (
        item.buttonOperationType &&
        Number(item.buttonOperationType) > 0 &&
        item.apiUrl !== "" &&
        !!item.apiUrl
      );
    },
    /**
     * @description: 常用筛选组件抛出的事件统一走这一个方法
     * @param {*} e 事件类型
     * @param {*} data 数据
     */
    commonEvent(e, data, code) {
      if (e === "reset") {
        // 常用筛选弹框点击重置事件
        this.activeCommonFilter = "";
        if (data) {
          // 判断需不需要加载列表
          this.searchEvent({ $event: { type: "reset" } });
        } else {
          this.tablePage.currentPage = this.tablePage.startPage;
          this.$refs.xTable.clearFilter();
          if (!utils.isEmpty(this.searchExamples)) {
            this.searchExamples.setValue(undefined);
          }
          for (let k in this.formData) {
            this.formData[k] = undefined;
            // 还原为默认值
            if (this.defaultFormData[k]) {
              this.formData[k] = this.defaultFormData[k];
            }
            this.params[k] = null;
          }
        }
      } else if (e === "search") {
        // 常用筛选弹框点击搜索事件
        code && (this.activeCommonFilter = code);
        for (let k in this.formData) {
          this.formData[k] = data[k] || "";
          this.params[k] = this.formData[k];
        }
        this.searchEvent({ $event: { type: null } });
      } else if (e === "reload") {
        this.getScreeningList(false, true);
      } else if (e === "open") {
        this.commonFiltersVisible = true;
      } else if (e === "set") {
        this.update = code ? true : false;
        for (let k in this.formData) {
          this.formData[k] = data[k] || "";
        }
      }
    },
    /**
     * @description: 常用筛选下拉改变事件
     * @param {*} val 选中的常用筛选下拉值
     */
    onFilterChange(val) {
      if (val) {
        const item = this.screenList.find((v) => v.value === val);
        if (item) {
          this.update = true;
          this.activeCommonFilter = item.screenButtonCode;
          const { dataJson } = item;
          if (dataJson) {
            const newObj = JSON.parse(dataJson);
            if (typeof newObj === "object") {
              for (let k in this.formData) {
                this.formData[k] = newObj[k] || "";
              }
            }
          }
          this.searchEvent({ $event: { type: null } });
        } else {
          this.$message.error("未找到对应的常用筛选数据");
        }
      } else {
        this.commonEvent("reset", true);
      }
    },
    /**
     * @description: 获取常用筛选列表
     * @param {*} init 是否需要加载列表
     */
    async getScreeningList(init, update) {
      //本地用户信息
      const userInfo = Storage.l.get("userInfo", true);
      //数据视图code
      const { parentCode, functionCode } = this.getConfigListData;
      let viewCode = null;
      parentCode &&
        functionCode &&
        (viewCode = `${parentCode}@${functionCode}`);
      const params = {
        size: 100,
        currentAccount: userInfo.account, //当前登录用户
        dataView: viewCode, //数据视图标识
      };
      this.screenButton = {
        ...this.screenButton,
        currentAccount: userInfo.account,
        dataView: viewCode,
      };
      const res = await request.get(Apis.getScreenButton, params);
      if (res.success) {
        let defaultFilter = null; // 默认常用筛选
        this.screenList = (
          res.result && res.result.records ? res.result.records : []
        ).map((item) => {
          !defaultFilter && item.isDefault && (defaultFilter = item);
          return {
            ...item,
            label: item.screenButtonName,
            value: item.screenButtonCode,
            dataJson: item.dataJson,
          };
        });
        if (defaultFilter && !update) {
          this.activeCommonFilter = defaultFilter.screenButtonCode;
          if (defaultFilter.dataJson) {
            const newObj = JSON.parse(defaultFilter.dataJson);
            if (typeof newObj === "object") {
              // test1
              for (let k in this.formData) {
                if (newObj[k]) {
                  this.formData[k] = newObj[k];
                }
              }
            }
          }
          this.searchEvent({ $event: { type: null } });
          // this.searchFormData = JSON.parse(JSON.stringify(this.formData));
        }
        init && this.autoGetList && this.getList();
      } else if (init) {
        if (this.autoGetList) this.getList();
      }
    },
    async getSelectOptions(rowData) {
      if (rowData.dictCode) {
        const res = await request.get(
          "/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions",
          {
            dictTypeCode: rowData.dictCode,
          }
        );
        return res.result;
      }
      if (rowData.apiUrl) {
        // 如果有自定义url，使用自定义接口
        // 传入固定参数
        const params = {
          ...rowData.paramsFixed,
          pageSize: 50,
        };
        const res = await request[rowData.methods || "get"](
          rowData.apiUrl,
          params
        );
        // result have a value, but the value type is not an array
        if (res.result && !_.isArray(res.result)) {
          return res.result.records;
        }
        return res.result;
      }
      return [];
    },
    // 处理options
    setOptions(val, rowData) {
      const list = [];
      val.forEach((v) => {
        const value = rowData.optionsKey
          ? v[rowData.optionsKey.value]
          : v.dictCode;
        const label = rowData.optionsKey
          ? v[rowData.optionsKey.label]
          : v.dictValue;
        list.push({
          value,
          label,
        });
      });
      return list;
    },
    // 搜索条件前置
    beforeSetSearch(val) {
      return val;
    },
    // 设置搜索条件
    async setSearchConfig(val) {
      const rowData = this.beforeSetSearch(val);
      // 如果开发人员配置了控件的props,优先级：以开发人员的配置 > 系统生成的配置 > 系统配置的配置
      if (rowData.type === "input") {
        rowData.type = "ElInput";
        rowData.placeholder = rowData.placeholder || `请输入${rowData.title}`;
        // 输入框控件，剪切版支持转换的数据类型： comma(逗号)，pause（顿号），blankSpace(空格)
        if (rowData.multilineSeparatorInfo) {
          rowData.searchDataType = rowData.multilineSeparatorInfo.indexOf(",")
            ? rowData.multilineSeparatorInfo.split(",")
            : [rowData.multilineSeparatorInfo];
        }
      }

      // 新增数字控件
      if (rowData.type == "inputNumber") {
        rowData.type = "ElInputNumber";
        rowData.placeholder = rowData.placeholder || `请输入${rowData.title}`;
      }
      if (rowData.type === "select") {
        rowData.type = "ElSelect";
        if (!rowData.options || rowData.options.length === 0) {
          const res = await this.getSelectOptions(rowData);
          rowData.options = this.setOptions(res, rowData);
        }
        const requestType = rowData.requestType ? rowData.requestType : "post";
        let multiple = null;
        //  默认只有数据视图mixin文件中getFilterConfigByDataView()函数中才会添加typeObj
        if (
          rowData.typeObj &&
          rowData.typeObj.type &&
          rowData.typeObj.type == "Select_StringArray"
        ) {
          multiple = true;
        }
        rowData.props = {
          filterable: rowData.isSearch,
          remote: !!rowData.apiUrl,
          multiple: rowData.multiple || multiple ? true : false,
          filterMethod: (value) => {
            const params = {
              [rowData.paramsName]: value,
              ...rowData.paramsFixed,
              pageSize: 50,
            };
            request[requestType](rowData.apiUrl, params, rowData.headers).then(
              (r) => {
                const selectField = this.searchList.filter(
                  (v) =>
                    v.field === rowData.field ||
                    v.render.metaField === rowData.field
                )[0];
                if (!r.success) return;
                let result = Array.isArray(r.result)
                  ? r.result
                  : r.result.records;
                selectField.render.options = this.setOptions(result, rowData);
              }
            );
          },
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }

      if (rowData.type === "DateMonth") {
        rowData.type = "ElSelect";
        let data = [];
        for (let i = 1; i <= 12; i++) {
          data.push({
            label: `${i}月`,
            value: i,
          });
        }
        rowData.options = data;
        rowData.props = {
          multiple: rowData.multiple ? true : false,
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }

      if (rowData.type === "Cascader") {
        rowData.type = "FormSelectTreeNew";
        // 参照组件传参及antd
        rowData.props = {
          placeholder: rowData.placeholder || `请选择${rowData.title}`,
          disabled: rowData.disabled,
          multiple: rowData.multiple,
          field: rowData.field, // 控制的参数
          props: rowData.replaceFields, // children: "children", title: "title", key: "key", value: "value",
          loadData: rowData.loadData,
          restful: rowData.restful,
          restType: rowData.restType,
          restfulParams: rowData.restfulParams,
          remoteParams: rowData.remoteParams,
          ...rowData.props,
        };
      }
      if (rowData.type === "DatePicker") {
        rowData.type = "ElDatePicker";
        rowData.props = {
          valueFormat: "yyyy-MM-dd",
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }
      if (rowData.type === "DateYear") {
        rowData.type = "ElDatePicker";
        rowData.props = {
          valueFormat: "yyyy",
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }
      if (rowData.type === "DatePickerMonth") {
        rowData.type = "ElDatePicker";
        rowData.props = {
          valueFormat: "yyyy-MM",
          type: "month",
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }
      if (rowData.type === "DateTimePicker") {
        rowData.type = "ElDatePicker";
        rowData.props = {
          type: "datetime",
          valueFormat: "yyyy-MM-dd HH:mm:ss",
          "default-time": rowData.field.toLowerCase().includes("end")
            ? "23:59:59"
            : "00:00:00",
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }
      if (rowData.type === "TimePicker") {
        rowData.type = "ElTimePicker";
        rowData.props = {
          valueFormat: "HH:mm:ss",
          arrowControl: true,
          pickerOptions: {
            selectableRange: "00:00:00 - 23:59:59",
          },
          ...rowData.props,
        };
        rowData.placeholder = rowData.placeholder || `请选择${rowData.title}`;
      }
      let isType = {};
      if (rowData.typeObj && rowData.typeObj.type && this.viewCode) {
        isType.type = rowData.typeObj.type;
      }

      let size = this.getThemeSize() || "small";
      let _obj = {
        size: size,
        "popper-class": `is-${size}`,
      };

      if (
        rowData.type == "ElInput" &&
        rowData.typeObj &&
        rowData.typeObj.type == "number"
      ) {
        _obj.step = 0.01;
      }
      if (
        rowData &&
        rowData.type == "ElInputNumber" &&
        rowData.typeObj &&
        rowData.typeObj.type == "integer"
      ) {
        _obj.step = 1;
        _obj.precision = 0;
      }

      if (
        rowData &&
        rowData.type == "ElInputNumber" &&
        rowData.typeObj &&
        rowData.typeObj.type == "float"
      ) {
        _obj.step = 0.01;
        _obj.precision = 2;
      }

      return {
        field: rowData.field,
        span: rowData.span || size === "mini" ? "5" : "6",
        label: rowData.label || "",
        title: {
          name: rowData.title,
        },
        render: {
          ...rowData,
          name: rowData.type,
          attrs: {
            placeholder: rowData.placeholder,
          },
          options: rowData.options,
          props: {
            ...rowData.props,
            ...isType,
            ..._obj,
            clearable: true,
            placeholder: rowData.placeholder,
          },
        },
      };
    },
    // 自定义搜索条件的回调
    getCustomData(item, val, label, extra) {
      this.formData[item.field] = val;
      if (!utils.isEmpty(extra)) {
        this.searchExamples = extra;
      }
    },
    // 自定义组件搜索回调
    onFieldChange(item, val) {
      if (val && typeof val === "object") {
        for (let k in val) {
          this.formData[k] = val[k];
        }
      } else {
        this.formData[item.field] = val;
      }
    },
    commandDropdown(val) {},
    // 操作列配置
    changeColumns(data) {
      this.$refs.dropdown.hide();
      this.searchList = [];
      const list = { ...this.formData };
      const itemList = [];
      const { formConfig, columns } = this.configs;
      data.forEach((e) => {
        for (const k in this.searchFormData) {
          if (k.indexOf(e.field) == 0) {
            this.searchFormData[k] = null;
          }
        }
      });
      if (formConfig.searchList && formConfig.searchList.length > 0) {
        this.searchList = this.searchList.concat(formConfig.searchList);
      }
      // 设置搜索框key
      if (formConfig) {
        Promise.all(
          formConfig.item.map(async (v, i) => {
            list[v.field] = v.value || "";
            itemList[i] = await this.setSearchConfig(v, i);
            return v;
          })
        ).then(() => {
          this.concatSelectList(itemList, "itemList");
          this.formData = {
            ...this.formData,
            ...list,
          };
        });
      }

      this.getConfigList(
        this.getConfigListData.functionCode,
        this.getConfigListData.noCell,
        this.getConfigListData.noTop,
        this.getConfigListData.parentCode
      );
    },
    /**
     * @description: 查询已设定的一个或者多个被排除选定的字段编号信息
     * @param functionCode 菜单编码
     * @return 需要显示的列
     */
    async getExcludedFields(functionCode) {
      if (!functionCode) return;
      let res = await request.get(
        "/crm-mdm/v1/mars/excludedFields/findByListCode",
        {
          listCode: functionCode,
        }
      );
      return res.success ? res.data || [] : [];
    },
    // 获取配置
    async getConfigList(functionCode, noCell, noTop, parentCode) {
      let _parentCode = this.tableParentCode ? this.tableParentCode : undefined;
      this.configs.columns = [];
      this.headerFunctionCode =
        (this.tableParentCode ? this.tableParentCode : parentCode) +
        "@" +
        functionCode;
      this.getConfigListData = {
        functionCode,
        noCell,
        noTop,
        parentCode:
          typeof parentCode !== "undefined" ? parentCode : _parentCode,
      };
      const excludedFields = (this.excludedFields =
        await this.getExcludedFields(this.headerFunctionCode));
      // if (parentCode) {
      //   this.tableParentCode = parentCode;
      // }
      const params = {
        function_code: functionCode,
        functionCode,
      };

      // 支持获取指定模版
      if (this.getConfigListData.parentCode !== "undefined") {
        params.parentCode = this.getConfigListData.parentCode;
      }
      this.pageLoading = true;
      const res = await request.get(
        "/crm-mdm/v1/table/tableConfig/findByParentCodeAndFunctionCode",
        params
      );
      if (res.result.url && !this.requestUrl) this.requestUrl = res.result.url;
      // 置空一个对象作为搜索条件双向绑定
      const searchList = {};
      let searchConfig = [];
      // 置空一个数组作为列配置
      const columns = [];
      // 置空一个数组作为数据字典配置
      const dictCodeList = [];
      if (res.success) {
        // 获取列信
        const columnPersonal = res.result.columnPersonal;
        const column = res.result.column;
        let _tempArray = [];
        for (let k = 0; k < column.length; k++) {
          if (
            ["checkTypecheckbox", "checkTyperadio"].includes(column[k].field)
          ) {
            _tempArray.push(column[k]);
          } else {
            for (let i = 0; i < columnPersonal.length; i++) {
              if (column[k].field === columnPersonal[i].field) {
                column[k].visible = columnPersonal[i].visible;
                _tempArray.push({
                  ...column[k],
                  formOrder: columnPersonal[i].formOrder,
                });
              }
            }
          }
        }
        // 按照个性化设置排序
        _tempArray.sort((a, b) => {
          return +a.formOrder - +b.formOrder;
        });
        // 获取视图code
        const { apiUrlRequestMapping, viewCode, sysModule } =
          await this.getViewCode(functionCode);
        this.viewCode = viewCode;
        this.sysModule = sysModule;
        this.requestType = apiUrlRequestMapping || "GET";
        if (this.viewCode) {
          //数据视图列表
          _tempArray = await this.getFilterConfigByDataView(
            _tempArray,
            this.viewCode,
            sysModule
          );
          this.params.europaInfoCode = this.viewCode;
        } else {
          //API列表
          _tempArray = await this.getApiFilterConfig(_tempArray);
        }

        await Promise.all(
          _tempArray.map(async (v, i) => {
            let rowData = {
              ...v,
              filtersList: [],
              showOverflow: true,
            };
            let filtersList = [];
            if (rowData.dictCode) {
              dictCodeList.push(rowData.dictCode);
            }
            // 判断当前字段是否属于勾选框类型
            if (rowData.field.indexOf("checkType") !== -1) {
              rowData = {
                ...rowData,
                fixed: "left", // 固定位置在左边
                align: "center",
                width: rowData.width || "36",
                type: rowData.field.replace("checkType", ""),
              };
              this.checkType = rowData.field.replace("checkType", "");
            }
            if (rowData.editView === "true") {
              rowData.className = "formatter-view";
              rowData = {
                ...rowData,
                editRender: {
                  name: "$button",
                  events: {
                    click: this.cellClick,
                  },
                },
              };
            }
            rowData = this.setColumn(rowData);
            columns.push(rowData);

            // 判断当前字段是否支持搜索
            // 绑定视图时采用视图方式渲染
            if (
              rowData.filtersArr &&
              rowData.filtersArr.length &&
              this.viewCode
            ) {
              // 对应用数据视图的子搜索条件进行排序
              if (rowData.filtersArr && rowData.filtersArr.length) {
                rowData.filtersArr.sort((a, b) => {
                  return +b.showOrder < a.showOrder ? 1 : -1;
                });
              }
              await Promise.all(
                rowData.filtersArr.map(async (s) => {
                  searchList[s.field] = undefined; //赋初始值
                  let searchItem = {};
                  let { showOrder, ...other } = s;
                  const newrowData = Object.assign(rowData, other); // 除子级排序参数，将其他参数给到低级
                  searchItem = this.setSearchField(
                    await this.setSearchConfig(newrowData)
                  );
                  // 将列的code设置为原始code
                  if (rowData.metaField && this.viewCode) {
                    rowData.field = rowData.metaField;
                  }
                  // 主要搜索需要放在上面搜索框内
                  if (searchItem.render && searchItem.render.mainQuery) {
                    searchConfig.push(searchItem);
                  }
                  filtersList.push({ ...searchItem, span: "24" });
                })
              );
              rowData.filtersList = [...filtersList];
            }

            // 未绑定视图时采用页面引擎方式渲染 ,rowData.search来源于页面配置
            if (rowData.search === "true" && !this.viewCode) {
              rowData.filter = true; //允许列搜索
              searchList[rowData.field] = undefined; //赋初始值
              // 获取当前字段搜索配置x
              let searchItem = {};
              searchItem = this.setSearchField(
                await this.setSearchConfig(rowData, i)
              );
              searchConfig.push(searchItem);

              filtersList.push({ ...searchItem, span: "24" });
              rowData.filtersList = [...filtersList];
              // rowData.filtersList.push({ ...searchItem, span: "24" });
            }
            //处理列宽度
            if (!rowData.width && rowData.title) {
              const strlen = (str) => {
                let size = this.getThemeSize() === "mini" ? 13 : 15;
                return str.length * size;
              };
              let _width =
                strlen(rowData.title) + 20 > 100
                  ? strlen(rowData.title) + 20
                  : rowData.minWidth &&
                    rowData.minWidth != null &&
                    rowData.minWidth != 0
                  ? rowData.minWidth
                  : 100;
              // 计算默认宽度, 为表头排序图标留出额外空间
              _width = Math.ceil(_width) + 15;
              // 计算默认宽度, 为表头筛选图标留出额外空间
              if (rowData.filter) {
                _width = Math.ceil(_width) + 15;
              }
              rowData.minWidth = rowData.minWidth || _width;
            }
            return rowData;
          })
        ).then(() => {
          // 默认表单数据设置优先级，常用筛选默认值 > 数据视图默认值 > 代码传参默认值
          let _formData = this.formData || {};
          for (let _field in searchList) {
            _formData[_field] = _formData[_field]
              ? _formData[_field]
              : this.params[_field]
              ? this.params[_field]
              : searchList[_field];
          }

          // 初始化默认值
          this.formData = {
            ...this.formData,
            ..._formData,
          };
          // 初始化默认搜索条件
          this.searchFormData = JSON.parse(JSON.stringify(this.formData));
          const i = columns.findIndex(
            (v) => v.field == "checkTypecheckbox" || v.field == "checkTyperadio"
          );
          // 开启展开行后将在checkbox或radio后插入一列
          let expendObj = [];
          let { isExpand, width, ...other } = this.exPand;
          if (isExpand) {
            expendObj.push({
              ...other,
              type: "expand",
              field: "expand",
            });
          }
          this.configs.columns = [
            ...columns.slice(0, i + 1),
            ...expendObj,
            ...columns.slice(i + 1),
          ];
          if (!utils.isEmpty(excludedFields))
            this.configs.columns = columns.filter((co) => {
              return (
                ["checkTypecheckbox", "checkTyperadio"].includes(co.field) ||
                excludedFields.includes(co.field)
              );
            });
          searchConfig =
            searchConfig &&
            searchConfig.length &&
            searchConfig.filter((v) => v !== null && v !== undefined);
          if (searchConfig.length > 0) {
            let list = [];
            // 对搜索条件父级排序
            searchConfig.sort((a, b) => {
              return a.render.formorder - b.render.formorder;
            });
            searchConfig.forEach((a) => {
              if (a) list.push(a);
            });
            // 对 搜索条件重新赋值进行排序
            list = list.map((item, i) => {
              return {
                ...item,
                render: {
                  ...item.render,
                  showOrder: i + 1,
                },
              };
            });
            this.concatSelectList(list, "");
          }
          if (dictCodeList.length > 0) {
            this.setDictCode(dictCodeList);
          }
          // 设置按钮
          if (
            res.result &&
            res.result.buttonVos &&
            res.result.buttonVos.length
          ) {
            this.setButtons(res.result.buttonVos, noCell, noTop);
          }
          this.pageLoading = false;

          if(typeof this.afterGetConfigList === 'function') {
            this.configs.columns = this.afterGetConfigList(this.configs.columns)
          }

          // 获取数据
          if (this.isCommonFilters) {
            this.getScreeningList(true, false);
          } else {
            if (this.autoGetList) this.getList();
          }
        });
      } else {
        this.pageLoading = false;
      }
      return columns;
    },
    // 设置按钮
    setButton(item) {
      return item;
    },
    // 设置按钮组
    setButtons(buttonVos, noCell, noTop) {
      let toolBarConfig = [];
      let cellBarConfig = [];
      buttonVos.forEach((v) => {
        let rowData = {
          ...v,
          icon: v.buttonIcon,
          code: v.buttonCode,
          name: v.buttonName,
        };
        // 判断是否需要头部按钮
        if (v.buttonType === "0" && !noTop) {
          rowData = this.setToolsBtn(rowData);
          // 判断是否是个性设置按钮
          if (v.buttonCode === "personal_setting") {
            this.personalSettingObj = rowData;
          } else {
            toolBarConfig.push(this.setButton(rowData));
          }
        } else if (v.buttonType === "1" && !noCell) {
          rowData = this.setRowBtn(rowData);
          cellBarConfig.push(rowData);
        }
      });
      // 如果有行操作按钮新增一列
      if (cellBarConfig.length > 0) {
        let str = "";
        cellBarConfig.forEach((v) => {
          str += v.name;
        });

        this.configs.columns.push({
          title: "操作",
          width:
            str.length < 10 || cellBarConfig.length > 2
              ? "160"
              : str.length * 16,
          fixed: "right",
          align: "center",
          sortable: false,
          buttons: cellBarConfig,
          type: "setting",
        });
      }
      // 如果列表引擎里面，没有配置按钮信息。则启用代码配置默认配置按钮
      if (toolBarConfig.length > 0) {
        this.configs.toolBarConfig = toolBarConfig;
      }
    },
    // 获取列表中包含的多个数据字典
    setDictCode(list) {
      request
        .get("/crm-mdm/v1/dictionary/dictdata/findByDictTypeCodeList", {
          dictTypeCodeList: list,
        })
        .then((res) => {
          this.dictCodeList = res.result;
        });
    },
    // 获取列表中包含的数据字典
    getDictCode(val, code) {
      let dict;
      if (JSON.stringify(this.dictCodeList) !== "{}") {
        if (this.dictCodeList[code]) {
          // 解决字段0 1 与后台返回值true false不能回显问题
          if (val !== "" && val !== null && val == true) {
            dict = this.dictCodeList[code].find((v) =>
              ["1", "true", 1, true, "0001", "01"].includes(v.dictCode)
            );
            return dict ? dict.dictValue : val;
          }
          if (val !== "" && val !== null && val == false) {
            dict = this.dictCodeList[code].find((v) =>
              ["0", "false", 0, "00", false].includes(v.dictCode)
            );
            return dict ? dict.dictValue : val;
          }
          dict = this.dictCodeList[code].find((v) => v.dictCode == `${val}`);
          return dict ? dict.dictValue : val;
        }
        return val;
      }
      return val;
    },
    // 检查搜索条件里面是否有你折叠后的空间
    checkShowCollapseButton() {
      for (const item of this.searchList) {
        if (item.folding) {
          return true;
        }
      }
      return false;
    },
    // 搜索按钮展开收起后都居右，且收起时占位6
    toggleCollapse(val) {
      if (val.collapse) {
        this.searchSpan = this.oldSpan;
      } else {
        if (this.searchList.length < 4) {
          this.searchSpan = (4 - (this.searchList.length % 4)) * 6;
        } else {
          this.searchSpan =
            24 - this.spanFirstCount >= 6 ? 24 - this.spanFirstCount : 24;
        }
      }
      this.$nextTick(() => {
        this.setPageHeight();
      });
    },
    getHeight(node) {
      if (!node) return 0;
      return node.getClientRects()[0]
        ? node.getClientRects()[0].height
        : node.offsetHeight;
    },
    // 设置表格高度
    setPageHeight() {
      // 容器高度
      let container = document.querySelector("#container");

      if (!container) return;
      let {
        search,
        toolbar,
        pageination,
        tableHeaderSlot,
        tableFooterSlot,
      } = this.$refs;
      let containerHeight = container.offsetHeight || container.scrollHeight;

      // 搜索区高度
      let searchHeight = this.getHeight(search);
      // 工具栏高度
      let toolbarHeight = this.getHeight(toolbar);
      // 自定义表头插槽高度
      let tableHeaderHeight = this.getHeight(tableHeaderSlot);
      // 自定义表尾插槽高度
      let tableFooterHeight = this.getHeight(tableFooterSlot);
      // 分页高度
      let pageinationHeight = this.getHeight(pageination);
      // 其他高度
      let otherHeight = 8;
      if (
        typeof this.otherHeight !== "undefined" &&
        Number(this.otherHeight) !== 0
      ) {
        otherHeight = this.otherHeight;
      }

      let height =
        containerHeight -
        searchHeight -
        toolbarHeight -
        tableHeaderHeight -
        tableFooterHeight -
        pageinationHeight -
        otherHeight;
      this.tableHeight = height ? height : 100;
    },
    // 动态计算page高度
    // setPageHeight1() {
    //   if (this.searchList && this.searchList.length === 0) {
    //     if (
    //       this.configs &&
    //       this.configs.toolBarConfig &&
    //       this.configs.toolBarConfig.length === 0 &&
    //       !!this.personalSetting === false
    //     ) {
    //       this.otherHeight = 53;
    //     } else {
    //       this.otherHeight = 101;
    //     }
    //   } else if (
    //     this.configs &&
    //     this.configs.toolBarConfig &&
    //     this.configs.toolBarConfig.length === 0 &&
    //     !!this.personalSetting === false
    //   ) {
    //     this.otherHeight = 101;
    //   }
    //   this.$nextTick(() => {
    //     this.searchOpenHeight =
    //       this.$refs.search && this.$refs.search.getClientRects()[0]
    //         ? this.$refs.search.getClientRects()[0].height - 44
    //         : 0;
    //     if (document.getElementsByClassName("modal-container").length > 0) {
    //       const node1 = document.getElementsByClassName("modal-container")[0];
    //       const node2Arr = [document.getElementsByClassName("page")];
    //       node2Arr.forEach((item) => {
    //         if (utils.isFatcher(item, node1)) {
    //           this.isModalTable = true;
    //           const pageHeight =
    //             this.$refs.page.getClientRects() &&
    //             this.$refs.page.getClientRects()[0] &&
    //             this.$refs.page.getClientRects()[0].height;
    //           this.tableHeight =
    //             pageHeight - this.otherHeight - this.searchOpenHeight;
    //         } else {
    //           this.isModalTable = false;
    //           const containerHeight =
    //             document.querySelector("#container").clientHeight;
    //           this.tableHeight =
    //             containerHeight - this.otherHeight - this.searchOpenHeight;
    //         }
    //       });
    //     } else {
    //       this.isModalTable = false;
    //       const containerHeight =
    //         document.querySelector("#container").clientHeight;
    //       this.tableHeight =
    //         containerHeight - this.otherHeight - this.searchOpenHeight;
    //     }
    //   });
    // },
    // 获取弹框中的选中项
    onGetSelect(val) {
      this.value = val;
    },
    handleTreeConfig() {
      if (
        this.configs &&
        this.configs.tableConfig &&
        this.configs.tableConfig.treeConfig
      ) {
        return this.configs.tableConfig.treeConfig;
      }
      return {};
    },
    // 获取列表数据前置函数，返回false不执行后面的操作
    beforeGetList() {
      return true;
    },
    // 获取列表数据后置函数
    afterGetList() {
      return true;
    },
    // 自定义列表所需展示的时间格式
    timeFormatSeconds(time) {
      return utils.timeFormatSeconds(time);
    },
    // 格式化合计金额
    formaterTotal(val) {
      let formarts = [];
      for (let key in val) {
        let obj = {};
        if (Lodash.endsWith(key, "Average")) {
          let str = Lodash.replace(key, "Average", "");
          obj = {
            [str]: {
              average: Lodash.ceil(val[key], 2),
            },
          };
        }
        if (Lodash.endsWith(key, "Summation")) {
          let str = Lodash.replace(key, "Summation", "");
          obj = {
            [str]: {
              summation: Lodash.ceil(val[key], 2),
            },
          };
        }
        formarts.push(obj);
      }

      let transData = Lodash.merge({}, ...formarts);
      if (this.configs && this.configs.columns && this.configs.columns.length) {
        this.configs.columns = this.configs.columns.map((item) => {
          let obj = {};
          const rowData = item;
          if (item.statisticType !== null && item.statisticType !== "") {
            obj = {
              ...transData[item.field],
            };
          }
          return Object.assign(rowData, obj);
        });
        this.$refs.xTable.refreshColumn(this.configs.columns);
      }
    },
    //获得表尾合计数据
    async getTableTotal() {
      let other = {};
      const modalName = this.getModal();
      let codes = {
        [this.functionCodeFiled]: this.headerFunctionCode,
      };
      let path = this.viewCode
        ? `${modalName}/v1/europa/execution/executionStatistic`
        : this.requestTotalUrl; //数据视图或API查询统计的接口
      const { columns } = this.configs;
      let isColumns =
        columns &&
        columns.filter(
          (item) => item.statisticType != null && item.statisticType != ""
        );
      if (isColumns.length) {
        let fieldStatisticInfo = isColumns.map((e) => {
          let fieldTypes = {
            field: e.field,
            statisticTypes: e.statisticType.split(","),
          };
          return fieldTypes;
        });

        //区分数据视图和API列表
        if (this.viewCode) {
          Object.assign(other, this.recordFormData, {
            fieldStatisticInfo: JSON.stringify({
              fieldTypes: fieldStatisticInfo,
            }),
          });
          let { pageNum, pageSize, page, size, ...params } = other;
          if (!params.europaInfoCode) return false;
          // 数据视图使用formData方式传参
          let formData = new FormData();
          for (let k in params) {
            if (
              params[k] !== null &&
              params[k] !== "" &&
              params[k] !== undefined
            ) {
              //过滤字段类型为数组，值为空数组的情况，以免报错
              if (Array.isArray(params[k]) && !params.length) {
                continue;
              }
              formData.append(k, params[k]);
            }
          }
          await request
            .post(path, formData, {
              headers: codes,
            })
            .then((res) => {
              if (res.success && res.data) {
                this.formaterTotal(res.data);
              }
            });
        } else {
          if (!this.requestTotalUrl) {
            this.$message.error(
              "请传入统计查询接口地址(requestTotalUrl:apiUrl)"
            );
            return false;
          }
          //API列表传入查询URL,请求方式为POST
          Object.assign(other, this.recordFormData, {
            fieldTypes: fieldStatisticInfo,
          });
          let { pageNum, pageSize, page, size, ...params } = other;
          await request
            .post(path, params, {
              headers: codes,
            })
            .then((res) => {
              if (res.success && res.result) {
                this.formaterTotal(res.result);
              }
            });
        }
      }
    },
    // 获取列表数据
    async getList() {
      if (this.beforeGetList()) {
        const { searchFormData, tablePage, pageAble, functionCodeFiled } = this;
        const params = pageAble
          ? {
              ...this.params,
              ...searchFormData,
              pageNum: tablePage.currentPage,
              pageSize: tablePage.pageSize,
            }
          : {
              ...this.params,
              ...searchFormData,
            };
        Object.assign(params, this.paramsProps ? this.paramsProps : {});
        let paramData = {};
        for (let i in params) {
          paramData = {
            ...paramData,
            [i]:
              params[i] && _.isString(params[i])
                ? _.trim(params[i])
                : params[i],
          };
        }
        Object.assign(params, paramData ? paramData : {});
        this.recordFormData = params;
        if (!this.requestUrl && !this.viewCode) return Promise.resolve();
        if (this.dataSource && this.dataSource instanceof Array) {
          this.tableData = this.dataSource;
        } else if (this.viewCode) {
          this.tableLoading = true;
          let formData = new FormData();
          for (let k in params) {
            if (
              params[k] !== null &&
              params[k] !== "" &&
              params[k] !== undefined
            ) {
              //过滤字段类型为数组，值为空数组的情况，以免报错
              if (_.isArray(params[k]) && !params[k].length) {
                continue;
              }
              formData.append(k, params[k]);
            }
          }
          formData.append("page", tablePage.currentPage - 1);
          formData.append("size", tablePage.pageSize);
          this.paging.page = tablePage.currentPage - 1;
          this.paging.size = tablePage.pageSize;
          // 自定义前置筛选参数
          formData = this.beforeFilterParams(formData);
          request
            .post(
              `/${this.sysModule}/v1/europa/execution/execution`,
              formData,
              {
                headers: { [functionCodeFiled]: this.headerFunctionCode },
              }
            )
            .then((res) => {
              if (res.success) {
                this.tableLoading = false;
                if (
                  res.data &&
                  res.data.executeContent &&
                  res.data.executeContent.results
                ) {
                  // 时间格式前端统一处理
                  const times = res.data.metaData.metaDataFields
                    .map((e) => {
                      if (
                        this.singleDict &&
                        this.singleDict.length &&
                        this.singleDict.find(
                          (v) => v.dictCode == e.javaClassName
                        )
                      ) {
                        return e.fieldName;
                      }
                    })
                    .filter((e) => e);
                  this.tableData = res.data.executeContent.results.map((e) => {
                    times.forEach((i) => {
                      e[i] = e[i]
                        ? moment(e[i]).format("YYYY-MM-DD HH:mm:ss")
                        : "";
                    });
                    return e;
                  });
                } else {
                  // 针对后台错误返回做出兼容处理
                  this.tableData = [];
                }
                if (
                  res.data &&
                  res.data.executeContent &&
                  res.data.executeContent.totalPages
                ) {
                  this.tablePage.totalResult =
                    res.data.executeContent.totalElements;
                } else {
                  this.tablePage.totalResult = 0;
                }
                if (this.tableData && this.tableData.length) {
                  this.tableData = this.tableData.map((item) => {
                    return { ...item, _X_ROW_KEY: item.id };
                  });
                }

                this.afterGetList();
                this.setSelectData();
                this.$nextTick(() => {
                  this.setPageHeight();
                });

                // const europaInfoVo = res.data.europaInfoVo;
                // if(europaInfoVo && europaInfoVo.view && europaInfoVo.view.databaseViewExternalFields) {
                //   const databaseViewExternalFields = europaInfoVo.view.databaseViewExternalFields;
                //   databaseViewExternalFields.forEach(item => {
                //     const columnsItem = this.configs.columns.filter(i => i.field === item.fieldName)
                //     const isSearchColumn = this.searchList.filter(i => i.field === item.fieldName)
                //
                //     if(columnsItem.length > 0 && columnsItem[0].search && isSearchColumn.length === 0) {
                //       this.setSearchConfig(columnsItem[0]).then(res => {
                //         const newItem = this.setSearchField(res)
                //
                //         // 1. 初始化 formData 字段（关键！）
                //         if (!this.formData.hasOwnProperty(newItem.field)) {
                //           const defaultValue = (newItem.render && newItem.render.props && newItem.render.props.value) || ''
                //           this.$set(this.formData, newItem.field, defaultValue)
                //           this.$set(this.params, newItem.field, '')
                //         }
                //
                //         this.searchList.push(newItem)
                //
                //         // 2. 重新计算 span 和 folding（调用 concatSelectList）
                //         this.concatSelectList(this.searchList, '')
                //
                //         // 3. 使用 $nextTick 确保 DOM 更新
                //         this.$nextTick(() => {
                //           // 4. 刷新 vxe-form
                //           if (this.$refs.searchTopForm) {
                //             this.$refs.searchTopForm.reset()
                //           }
                //         })
                //       })
                //     }
                //   });
                // }
              }
            })
            .finally(() => {
              this.tableLoading = false;
            });
        } else {
          if (this.requestType === "GET" && pageAble) {
            params.page = tablePage.currentPage;
            params.size = tablePage.pageSize;
            this.paging.page = tablePage.currentPage;
            this.paging.size = tablePage.pageSize;
            const rabcUrlList = [
              "/crm-mdm/v1/rbac/roles/findByConditions",
              "/europa/",
            ];
            let pageZero = rabcUrlList.some((v) => {
              return this.requestUrl.indexOf(v) !== -1;
            });
            if (pageZero) {
              params.page = tablePage.currentPage - 1;
              this.paging.page = tablePage.currentPage - 1;
            }
          }
          this.tableLoading = true;
          let type = "post";
          if (this.requestType === "GET") {
            type = "get";
          } else if (this.requestType === "FORM") {
            type = "form";
          }
          request[type](this.requestUrl, this.beforeFilterParams(params), {
            headers: { [functionCodeFiled]: this.headerFunctionCode },
          })
            .then((res) => {
              if (res.success) {
                this.tableLoading = false;
                if (
                  typeof res.result === "object" &&
                  Array.isArray(res.result)
                ) {
                  this.tableData = res.result;
                } else if (
                  res.result &&
                  res.result.records &&
                  res.result.records.length >= 0
                ) {
                  this.tableData = res.result.records;
                } else if (res.result && res.result.data) {
                  this.tableData = res.result.data;
                } else if (
                  res.data &&
                  res.data.records &&
                  res.data.records.length >= 0
                ) {
                  this.tableData = res.data.records;
                } else if (
                  res.data &&
                  res.data.executeContent &&
                  res.data.executeContent.results
                ) {
                  this.tableData = res.data.executeContent.results;
                } else {
                  // 针对后台错误返回做出兼容处理
                  this.tableData = [];
                }
                const totalParamsName = this.totalConfig.totalParamsName;
                if (res.result && res.result[totalParamsName]) {
                  // 合并处理
                  if (this.totalConfig.isDefault) {
                    const totalData = res.result[totalParamsName];
                    totalData.sortNumber = res.result.records.length;
                    totalData[this.configs.columns[0].field] =
                      this.totalConfig.cellName;
                    this.tableData.push(totalData);
                    this.mergeCells = [
                      { row: this.tableData.length - 1, ...this.totalConfig },
                    ];
                  } else {
                    this.totalReport = res.result[totalParamsName];
                  }
                }
                // 针对后台错误返回做出兼容处理
                if (res.result) {
                  if (res.result.totalElements) {
                    this.tablePage.totalResult = res.result.totalElements;
                  } else if (res.result.count) {
                    this.tablePage.totalResult = res.result.count;
                  } else {
                    this.tablePage.totalResult = res.result.total;
                  }
                } else if (res.data && res.data.records) {
                  if (res.data.totalElements) {
                    this.tablePage.totalResult = res.data.totalElements;
                  } else if (res.data.count) {
                    this.tablePage.totalResult = res.data.count;
                  } else {
                    this.tablePage.totalResult = res.data.total;
                  }
                } else if (
                  res.data &&
                  res.data.executeContent &&
                  res.data.executeContent.totalPages
                ) {
                  this.tablePage.totalResult =
                    res.data.executeContent.totalPages;
                } else {
                  this.tablePage.totalResult = 0;
                }
                if (this.tableData && this.tableData.length) {
                  this.tableData = this.tableData.map((item) => {
                    return { ...item, _X_ROW_KEY: item.id };
                  });
                }
                this.afterGetList();
                this.setSelectData();
                this.$nextTick(() => {
                  this.setPageHeight();
                });
              }
            })
            .catch((e) => {
              this.tableLoading = false;
            });
        }
        if (this.configs.tableConfig && this.configs.tableConfig.enableCopy) {
          this.addListener();
        }
        if (
          this.configs.columns &&
          this.configs.columns.length &&
          this.configs.columns.find(
            (item) =>
              item.statisticType &&
              item.statisticType !== null &&
              item.statisticType !== ""
          )
        ) {
          this.configs.tableConfig.showFooter = true;

          await this.getTableTotal(); // 获取表尾数据
        }
      }
    },
    // 操作按钮前置事件
    beforeButtonClick() {
      return true;
    },
    // 格式化表单数据
    formatData(data) {
      if (Array.isArray(data)) {
        return {};
      }
      return data;
    },
    /**
     * 执行清空已选数据方法
     */
    clearSelection() {
      this.selection = [];
      this.selectRow = [];
      this.closeAreaBox();
      if (this.checkType === "checkbox") {
        this.$refs.xTable.clearCheckboxRow();
      } else {
        this.$refs.xTable.clearRadioRow();
      }
    },
    // 操作按钮事件
    buttonClick: _.throttle(function ({ val }) {
      if (this.$refs.more) {
        this.$refs.more.hide();
      }
      if (!this.beforeButtonClick({ val })) return false;
      if (this.isExtendsFn(val)) {
        for (const key of Object.keys(this.modalFormData)) {
          delete this.modalFormData[key];
        }
        const Tools = new TableTools(val);
        Tools.triggerClick(
          this.selectRow,
          (rule, detail) => {
            // if (detail) this.modalFormData = this.formatData({...detail})

            // Object.assign(this.modalFormData, this.formatData({ ...detail}));
            this.modalClick({ val, row: this.selectRow }, rule);
          },
          this.getList,
          CLEAR_SELECTION ? this.clearSelection : null
        );
      } else if (val.code === "delete") {
        this.deleteClick({ val });
      } else if (val.code === "export" || expressExport.test(val.code)) {
        this.exportClick({ val });
      } else if (
        val.code === "import" ||
        val.code === "role_import" ||
        expressImport.test(val.code)
      ) {
        this.importClick({ val });
      } else if (val.code === "log") {
        this.logClick({ val });
      } else {
        this.modalClick({ val, row: this.selectRow });
      }

      return { ...val };
    }, 1000),
    // 重置树
    resetTree() {
      this.$emit("resetTrees");
    },
    beforeClickCell({ val, row }) {
      return { val, row };
    },
    // 行操作事件
    clickCell({ val, row }) {
      if (this.isExtendsFn(val)) {
        for (const key of Object.keys(this.modalFormData)) {
          delete this.modalFormData[key];
        }
        const result = this.beforeClickCell({ val, row });
        if (!result) return;
        const Tools = new TableTools(result.val);
        Tools.triggerClick(
          result.row,
          (rule, detail) => {
            // if (detail) this.modalFormData = this.formatData({...detail})

            this.modalClick(
              {
                val: result.val,
                row: detail ? this.formatData({ ...detail }) : result.row,
              },
              rule
            );
          },
          this.getList,
          CLEAR_SELECTION ? this.clearSelection : null
        );
      } else if (val.code === "delete") {
        this.deleteClick({ val, row });
      } else if (val.code === "log") {
        this.logClick({ val, row });
      } else {
        this.modalClick({ val, row });
      }

      return { val, row };
    },
    // 行按钮隐藏
    clickVisible() {
      return true;
    },
    // 搜索事件前置事件
    beforeSearchEvent(val) {
      return true;
    },
    // 请求参数前置过滤钩子
    beforeFilterParams(formData) {
      return formData;
    },
    cityData(val) {},

    searchInvalidEvent() {
      this.invalidEvent(this.$refs.searchTopForm);
    },
    // 搜索校验不通过时
    async invalidEvent(instance) {
      if (!instance) return;
      let _error = await instance.validate().catch((errMap) => errMap);
      let msg = [];
      if (_error) {
        Object.values(_error).forEach((item) => {
          item.forEach((params) => {
            const {
              rule: { $options },
            } = params;
            const { message } = $options;
            msg.push(`查询条件：${message}`);
          });
        });

        if (msg && msg.length) {
          this.$message.error(msg.join("<br />"));
        }

        return _error;
      }
      return;
    },
    // 搜索事件
    searchEvent(val) {
      if (!this.beforeSearchEvent(val)) return;
      this.tablePage.currentPage = this.tablePage.startPage;
      this.closeAreaBox(); //关闭复制选择框
      if (val.$event.type === "reset") {
        this.activeCommonFilter = "";
        this.$refs.xTable.clearFilter();
        if (!utils.isEmpty(this.searchExamples)) {
          this.searchExamples.setValue(undefined);
        }
        // 如果有设置默认值，在重置时，还原为默认值
        for (let k in this.formData) {
          this.formData[k] = undefined;
          // 还原为默认值
          if (this.defaultFormData[k]) {
            this.formData[k] = this.defaultFormData[k];
          }
          this.params[k] = null;
        }
        this.searchFormData = JSON.parse(JSON.stringify(this.formData));
        this.selection = [];
        this.selectRow = [];
        if (this.params && this.isTableTree) {
          this.params.code = "";
          this.params.productLevelCode = "";
          this.$emit("resetTrees");
        } else {
          this.params = { ...this.params, code: "" };
          this.getList();
        }
        return;
      } else if (this.viewCode) {
        for (let k in this.formData) {
          const field = k.substr(0, k.lastIndexOf("_"));
          if (this.formData[k] && this.formData[k].length) {
            const xTable = this.$refs.xTable;
            const column = xTable.getColumnByField(field);
            if (column && column.filters) {
              column.filters[0].checked = true;
              if (this.isCommonFilters) {
                column.filters[0].data[k] = this.formData[k];
              }
            }
            xTable.updateData();
          } else {
            this.$refs.xTable.clearFilter(
              this.$refs.xTable.getColumnByField(field)
            );
          }
        }
      }
      this.searchFormData = JSON.parse(JSON.stringify(this.formData));

      this.getList();
    },
    // 弹框操作前置
    beforeModalClick({ val, row }, rule) {
      return { val, row, rule };
    },
    // 弹框操作
    async modalClick({ val, row }, rule) {
      const self = this;
      // this.formConfig = {};
      const result = await this.beforeModalClick({ val, row }, rule);
      if (!result || !rule) return false;
      if (result.rule) {
        if (val.code !== "add") {
          this.modalFormData = {
            ...(_.isEmpty(result.row)
              ? {}
              : (Array.isArray(result.row) && result.row[0]) ||
                result.row ||
                {}),
          };
        }
        self.modalConfig.config = result.val;
        self.modalConfig.title = result.val.name;
        self.configs.rule = result.rule.map((field) =>
          this.setFormField(field)
        );
      }
      this.openModal();
      return { val, row };
    },
    // 获取当前模块
    getModal() {
      const micro = window.micro;
      const modalName = `/crm-${this.exportModalName || micro.getModule()}`;
      return modalName;
    },
    // 获取指定列表详情
    findOneByParentCodeAndFunctionCode(parentCode, functionCode) {
      return request
        .get(
          `/crm-mdm/v1/table/functionsub/findOneByParentCodeAndFunctionCode`,
          { parentCode, functionCode }
        )
        .then((res) => {
          if (res.success && res.result) {
            return res.result;
          }
        });
    },
    // 转换驼峰
    underscoreToCamelCase(str) {
      return str.replace(/(_\w)/g, function (matches) {
        return matches[1].toUpperCase().replace("_", "");
      });
    },
    underscoreToPascalCase(str) {
      // 将字符串按下划线分割成单词数组
      let words = str.split("_");
      // 首先将所有单词的首字母转为大写
      words = words.map((word) => word.charAt(0).toUpperCase() + word.slice(1));
      // 然后将单词数组重新拼接成字符串
      return words.join("");
    },
    // 操作符转换特殊含义单词
    operatorWorld(targetOpType) {
      let obj = {
        "!=": "notEqual",
        in: "in",
        ">": "greaterThan",
        "<=": "lessThanEqual",
        "<": "lessThan",
        ">=": "greaterThanEqual",
        leftlike: "leftLike",
        like: "like",
        rightlike: "rightLike",
        "=": "equal",
        notin: "notIn",
        notlike: "notLike",
      };
      return obj[targetOpType];
    },
    /**
     * 当页面列表-配置为数据视图 且 导出按钮指定了明细列表，按照以下规则，传递主列表筛选参数：
     * 当数据视图字段配置的查询条件小于1个时，取父级字段且转换成小驼峰。例如 org_name_12312313 -> orgName
     * 当数据视图字段配置的查询条件大于1个时，用配置的操作符转换成对应的单词开头,拼接父级字段转换成大驼峰, 例如 >=，org_name_12312313, greaterThanEqualOrgName
     */
    getSearchField(formData) {
      let { columns } = this.configs;
      // 扁平化筛选条件
      let filtersArrs = columns.reduce((tmp, column) => {
        if (column.filtersArr && column.filtersArr.length) {
          if (!tmp) {
            tmp = [].concat(column.filtersArr);
          } else {
            tmp = tmp.concat(column.filtersArr);
          }
        }
        return tmp;
      }, []);

      let _data = {};
      for (let key in formData) {
        let tmp = filtersArrs.find((item) => item.field === key);
        if (tmp) {
          let _column = columns.find((item) => item.field === tmp.metaField);
          if (_column) {
            let n = _column.filtersArr.length;
            if (n == 1) {
              // 小驼峰
              let camelName = this.underscoreToCamelCase(tmp.metaField);
              if (camelName) {
                _data[camelName] = formData[key];
              }
            } else if (n > 1) {
              // 大驼峰
              let pascalCase = this.underscoreToPascalCase(tmp.metaField);
              let operatorWorldName = this.operatorWorld(tmp.targetOpType);
              if (pascalCase && operatorWorldName) {
                let _key = `${operatorWorldName}${pascalCase}`;
                _data[_key] = formData[key];
              }
            }
          }
        } else {
          _data[key] = formData[key];
        }
      }
      return _data;
    },
    // 导出
    async exportClick({ val }) {
      //   if (val.code === "export") {
      if (val.configCode) {
        const { selectExport } = this.feature;
        let apiParams = {};
        if (val.configCode == "EXPORT_WEB_API") {
          apiParams = {
            requestMapping: this.requestType,
            pageNum: this.tablePage.currentPage,
            pageSize: this.tablePage.pageSize,
            ...this.paging,
          };
        }
        // 指定的列表编码
        let _functionCode = val.doCode
          ? val.doCode
          : val.assignFunctionCode
          ? val.assignFunctionCode
          : "";
        // 指定的列表请求API
        let _requestUrl;
        // 指定的列表时，需要使用指定的列表配置导出API
        let searchFormData = {
          ...this.params,
          ...this.searchFormData,
          ...this.exportParams,
          ...apiParams,
        };
        // 指定列表的筛选条件及请求地址
        if (_functionCode) {
          let data = await this.findOneByParentCodeAndFunctionCode(
            val.parentCode,
            _functionCode
          );
          searchFormData = this.getSearchField(searchFormData);
          if (data && data.apiUrl) {
            _requestUrl = data.apiUrl;
          } else {
            return;
          }
        }
        let paramData = {
          functionCode: _functionCode ? _functionCode : val.functionCode,
          parentCode: val.parentCode,
          exportApi: val.exportApi, // 导出api
          exportDetailApi: val.exportDetailApi, // 导出详情查询api
          requestUrl: val.queryUrl ? val.queryUrl : this.requestUrl, // 非导入导出文案的导入导出功能，查询数据接口不是列表接口，可通过查询接口传入
          visible: true,
          exportMessage: "",
          isExport: true,
          ids: this.selection,
          formData:
            !_.isEmpty(searchFormData) &&
            _.objectMap(searchFormData, (item, key) => {
              return _.trim(item);
            }), //去除导出参数值首尾空格
          sid: utils.getUuid(32, 16),
          configCode: val.configCode,
        };
        //MDM_EUROPA_EXPORT 数据视图导出编码
        if (this.isExportTip && paramData.configCode == "MDM_EUROPA_EXPORT") {
          let { columns } = this.configs;
          let exportArray = [];
          if (columns && columns.length) {
            columns.forEach((item) => {
              if (!selectExport) {
                // 控制是否让用户再次选择导出字段功能
                if (item.columnExport == "1" && item.visible) {
                  exportArray.push(item.title);
                }
              } else {
                if (item.columnExport == "1") {
                  exportArray.push(item);
                }
              }
            });
          }
          if (!exportArray.length) {
            this.$message.error("未配置导出字段");
            return false;
          }

          if (!selectExport) {
            const exportArray_new =
              exportArray.length > 15 ? exportArray.slice(0, 15) : exportArray;
            this.$confirm(
              `由于系统设置，本页仅能导出${exportArray_new.join("、")}${
                exportArray.length > 15 ? "..." : ""
              }字段。您确定要导出吗？`,
              "提示",
              {
                confirmButtonText: "确定",
                cancelButtonText: "取消",
                type: "warning",
              }
            )
              .then(() => {
                this.modalName = "ExportModal";
                this.propsObjInData = {
                  ...paramData,
                  exportModalName: this.exportModalName,
                };
              })
              .catch(() => {});
          } else {
            this.exportParamsData = paramData;
            const functionCode = val.doCode ? val.doCode : val.functionCode;
            const parentCode = val.parentCode;
            const menuCode = `${parentCode}@${functionCode}`;
            const modalName = this.getModal();
            const res = await request.get(
              `${modalName}/v1/exportTask/exportTaskField/findByMenuCode`,
              { menuCode }
            );
            const handSelectExport =
              (res && res.result.map((it) => it.field)) || [];
            this.exportArray = exportArray;
            let new_column_list = handSelectExport;
            if (!handSelectExport.length && !this.$refs.PersonalSetting) {
              //用户没有保存导出数据没有个性化设置，就导出全部
              new_column_list = exportArray.map((it) => it.field);
            }
            if (!handSelectExport.length && this.$refs.PersonalSetting) {
              // 用户有保存导出数据时就用导出数据没有就用个性化设置里的
              const columnList = (
                this.$refs.PersonalSetting.originalTableData || []
              ).concat(this.$refs.PersonalSetting.tableData || []);
              new_column_list = columnList
                .filter(
                  (it) =>
                    it.visible && exportArray.find((v) => v.field == it.field)
                )
                .map((it) => it.field);
            }
            this.checkList = new_column_list;
            if (new_column_list.length === exportArray.length) {
              this.isExportCheckAll = true;
            } else {
              this.isExportCheckAll = false;
            }
            this.exportModalConfig = {
              title: "导出",
              type: "modal",
              width: 800,
              showFooter: true,
              visible: true,
            };
          }
        } else {
          this.modalName = "ExportModal";
          this.propsObjInData = {
            ...paramData,
            webApiUrl: _requestUrl ? _requestUrl : this.requestUrl,
            exportModalName: this.exportModalName,
          };
        }
      } else {
        this.$message.error("请配置按钮导入编码");
      }
      //   }
    },
    // 打开日志
    logClick({ val, row }) {
      this.modalConfig.title = "日志";
      this.formName = "LogTable";
      this.formConfig = {
        code: val.code,
        row,
      };
      this.openFull();
    },
    // 导入
    importClick({ val }) {
      if (val.configCode) {
        this.modalName = "ExportModal";
        this.propsObjInData = {
          ...this.propsObjInData,
          functionCode: val.doCode ? val.doCode : val.functionCode,
          requestUrl: val.queryUrl ? val.queryUrl : this.requestUrl,
          sureUploadApi: val.sureUploadApi, // 确认上传api
          parentCode: val.parentCode,
          visible: true,
          exportMessage: "",
          isExport: false,
          configCode: val.configCode,
          sid: utils.getUuid(32, 16),
        };
      } else {
        this.$message.error("请配置按钮导入编码");
      }
    },
    // 删除事件前置
    beforeDeleteClick() {
      return true;
    },
    // 删除事件
    deleteClick({ val, row }) {
      if (!this.beforeDeleteClick({ val, row })) return false;
      const data = {
        params: { ids: [] },
        url: val.apiUrl,
        title: val.ask,
        msg: val.buttonName,
      };
      if (this.selection.length === 0) {
        this.$message("请选择一条数据");
        return false;
      }
      if (row) {
        data.params.ids = [row.id];
      } else {
        data.params = this.selection;
      }
      this.messageBox(data);
      this.closeAreaBox(); //关闭复制选择框
      return { val, row };
    },
    // 确认弹框
    messageBox(data) {
      this.$confirm(data.title, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          let type = "post";
          if (data.requestType) type = data.requestType;
          request[type](data.url, data.params)
            .then((res) => {
              if (res.success) {
                this.$message({
                  type: "success",
                  message: `${data.msg}成功`,
                });
                this.getList();
              }
            })
            .finally(() => {
              CLEAR_SELECTION && this.clearSelection();
            });
        })
        .catch(() => {
          this.$message({
            type: "info",
            message: `已取消${data.msg}`,
          });
        });
    },
    // 打开弹窗
    openModal() {
      this.modalConfig = {
        ...this.modalConfig,
        ...{
          visible: true,
          type:
            this.modalConfig.type === undefined ||
            this.modalConfig.type === "" ||
            !this.modalConfig.type
              ? "Modal"
              : this.modalConfig.type,
        },
      };
    },
    // 打开抽屉
    openDrawer() {
      this.modalConfig = {
        ...this.modalConfig,
        ...{ visible: true, type: "Drawer" },
      };
    },
    // 全屏打开
    openFull() {
      this.modalConfig = {
        ...this.modalConfig,
        ...{ visible: true, type: "Full" },
      };
    },
    // 关闭弹窗
    closeModal() {
      if (this.clearFormConfig) {
        this.formConfig = {};
      }
      this.formName = "Form";
      this.modalFormData = {}; // 清空弹窗中表单的数据

      this.selection = [];
      this.selectRow = [];

      this.$refs.xTable.clearAll();

      this.modalConfig = {
        ...this.modalConfig,
        width: "",
        type: "",
        visible: false,
      };
    },
    // 单选
    radioChange({ row, $event }) {
      if (this.beforeRadioChange({ row, $event })) {
        // 获取选择依据
        const { idKey } = this.configs.tableConfig;
        const isChecked = this.$refs.xTable.isCheckedByRadioRow(row);
        this.$refs.xTable.clearRadioRow();
        if (!isChecked) {
          this.selectRow = [];
          this.selection = [];
        } else {
          this.$refs.xTable.setRadioRow(row);
          this.selectRow = [row];
          this.selection = [row[idKey]];
        }
        this.afterRadioChange({ row, $event });
      }
    },
    // 单选框前置
    beforeRadioChange() {
      return true;
    },
    afterRadioChange() {
      return true;
    },
    // 多选
    checkboxChange({ row, checked, records, $event }) {
      if (!this.beforeCheckboxChange({ row, checked, $event })) return false;
      const isChecked = this.$refs.xTable.isCheckedByCheckboxRow(row);
      // 获取选择依据
      const { idKey } = this.configs.tableConfig;
      if (!isChecked) {
        const list = [];
        if (
          Array.isArray(this.selectRow) &&
          this.selectRow.length &&
          !this.selection.length
        ) {
          // 解决selection没有，selectRow还要引起得取消勾选取消不了
          this.selectRow = this.selectRow.filter(
            (it) => it[idKey] != row[idKey]
          );
        }
        this.selection.forEach((v, k) => {
          if (v === row[idKey]) {
            this.selectRow.splice(k, 1);
          } else {
            list.push(v);
          }
        });
        this.selection = list;
      } else {
        this.selectRow.push(row);
        this.selection.push(row[idKey]);
      }
      this.afterCheckboxChange({ row, checked, records, $event });
      return true;
    },
    // 复选框前置
    beforeCheckboxChange() {
      return true;
    },
    // 复选框后置
    afterCheckboxChange() {
      return true;
    },
    // 全选
    checkboxAll(val) {
      // 获取选择依据
      // const { idKey } = this.configs.tableConfig;
      // this.selection = val.records.map((v) => v[idKey]);
      // this.selectRow = val.records;
      /**解决分页有勾选数据时，全选bug */
      const { idKey } = this.configs.tableConfig;
      // 分页为标识，当分页发生变化时，是否保留之前数据.
      if (this.pageAble) {
        // 全选中
        let _data = val.checked ? val.records : this.tableData;
        let _selection = this.selectRow || [];
        if (val.checked) {
          _data.forEach((item) => {
            let _index = _selection.findIndex((s) => item[idKey] == s[idKey]);
            if (_index === -1) {
              _selection.push(item);
            }
          });
        } else {
          _data.forEach((item) => {
            let _index = _selection.findIndex((s) => item[idKey] == s[idKey]);
            if (_index > -1) {
              _selection.splice(_index, 1);
            }
          });
        }
        this.selection = _selection.map((v) => v[idKey]);
        this.selectRow = _selection;
        this.afterCheckAllChange(_selection);
      } else {
        this.selection = val.records.map((v) => v[idKey]);
        this.selectRow = val.records;
        this.afterCheckAllChange(val);
      }
    },
    afterCheckAllChange() {
      return true;
    },
    // 选择分页数量
    handleSizeChange(val) {
      this.tablePage.pageSize = val;
      this.tablePage.currentPage = this.tablePage.startPage;
      this.getList();
    },
    // 选择页数
    handleCurrentChange(val) {
      this.tablePage.currentPage = val + (this.tablePage.startPage - 1);
      this.getList();
    },
    // 获取相同的tableData
    setSelectData() {
      const { idKey, treeConfig, indeterminate } = this.configs.tableConfig;
      const { children } = treeConfig || {};
      const _children = children || "children";
      const list = [];
      this.selectRow.forEach((v) => {
        this.tableData.forEach((a) => {
          if (a[idKey] === v[idKey] && !v[indeterminate]) {
            list.push(a);
          }
          if (a[_children] && a[_children].length > 0) {
            a[_children].forEach((b) => {
              if (b[idKey] === v[idKey] && !v[indeterminate]) {
                list.push(b);
              }
            });
          }
        });
      });
      if (this.$refs.xTable) {
        if (this.checkType === "checkbox") {
          this.$refs.xTable.setCheckboxRow(list, true);
        } else {
          this.$refs.xTable.setRadioRow(list[0], true);
        }
      }
    },
    // 点击单元格前置事件
    beforeCellClick(val) {
      return true;
    },
    //单元格双击前回调
    beforeCellDBClick(val) {
      return true;
    },
    // 单击勾选回调
    afterClickCheck(row, column) {},
    // 双击勾选回调
    afterDBClickCheck(row, column) {},
    // 单元格查看点击
    cellClick({ row, column, $event }) {
      if (!this.beforeCellClick({ row, column, $event })) return;
      //是否启用复制
      if (this.configs.tableConfig && this.configs.tableConfig.enableCopy) {
        this.columnHeight = this.getColumnHeight(column);
        if (!this.isSelecting) {
          if (
            !this.lastActive ||
            this.lastActive["rowid"] != row["_X_ROW_KEY"] ||
            this.lastActive["colid"] != column["id"]
          ) {
            this.selectionStart = this.getCellPosition($event.target);
            this.selectionEnd = this.selectionStart;
            //设置样式
            this.setselectedCellArea();
            this.lastActive = { rowid: "", colid: "" };
          }
        }
      }
      this.clickCheck({ row, column, type: "click" });
      const config = this.cellClickConfig;
      if (column.type === "click" && column.className === "formatter-view") {
        const val = {
          code: "click",
        };
        this.modalClick({ val, row }, []);
      } else if (config && column.className === "formatter-view") {
        for (const key of Object.keys(this.modalFormData)) {
          delete this.modalFormData[key];
        }
        const val = {
          code: "view",
          buttonCode: "view",
          name: "查看",
          buttonName: "查看",
          doCode: config.functionCode,
          queryUrl: config.queryUrl,
          buttonOperationType: 3,
          params: { id: row.id },
          parentCode: "",
        };
        const Tools = new TableTools(val);
        this.formConfig = this.formConfig
          ? { ...this.formConfig, code: "view" }
          : { code: "view" };
        this.modalConfig = this.modalConfig
          ? { ...this.modalConfig, title: "查看" }
          : { title: "查看" };
        Tools.triggerClick(row, (rule, detail) => {
          if (detail) {
            Object.assign(this.modalFormData, this.formatData({ ...detail }));
          }
          this.modalClick(
            {
              val,
              row:
                Reflect.ownKeys(this.modalFormData).includes("id") &&
                this.modalFormData.id
                  ? this.modalFormData
                  : row,
            },
            rule
          );
        });
      } else if (column.className === "formatter-view") {
        const val = {
          code: "view",
        };
        this.formConfig = this.formConfig
          ? { ...this.formConfig, code: "view" }
          : { code: "view" };
        this.modalConfig = this.modalConfig
          ? { ...this.modalConfig, title: "查看" }
          : { title: "查看" };
        this.modalClick({ val, row }, []);
      }
    },
    // 点击勾选
    clickCheck({ row, column, type }) {
      if (
        column.type === "checkbox" ||
        column.type === "radio" ||
        column.type === "setting" ||
        column.className === "formatter-view" ||
        !this.isRowClickCheckBox ||
        column.treeNode
      ) {
        return false;
      }
      const { idKey } = this.configs.tableConfig;
      if (this.checkType === "checkbox") {
        const isChecked = this.$refs.xTable.isCheckedByCheckboxRow(row);
        this.$refs.xTable.toggleCheckboxRow(row);
        if (isChecked) {
          const list = [];
          this.selection.forEach((v, k) => {
            if (v === row[idKey]) {
              this.selectRow.splice(k, 1);
            } else {
              list.push(v);
            }
          });
          this.selection = list;
        } else {
          this.selectRow.push(row);
          this.selection.push(row[idKey]);
        }
      } else if (this.checkType === "radio") {
        // 点击行无法自动触发radio-change, 需要手动触发一次
        this.radioChange({ row });
        const isChecked = this.$refs.xTable.isCheckedByRadioRow(row);
        this.$refs.xTable.clearRadioRow();
        if (isChecked) {
          this.selectRow = [];
          this.selection = [];
        } else {
          this.$refs.xTable.setRadioRow(row);
          this.selectRow = [row];
          this.selection = [row[idKey]];
        }
      }
      this.afterClickCheck(row, column);
    },
    //单元格被双击时会触发该事件
    cellDBclick({ row, column, $event }) {
      if (!this.beforeCellDBClick({ row, column, $event })) return;
      this.afterDBClickCheck(row, column);
    },
    beforeSubmit(data) {
      return data;
    },
    async onSubmit(formData) {
      if (!formData) return false;
      if (this.modalConfig.config) {
        const Tools = new TableTools(this.modalConfig.config);
        const res = await Tools.handleOk(
          this.beforeSubmit({ ...this.modalFormData, ...formData })
        );
        if (res.success) {
          this.$message.success("操作成功");
          this.closeModal();
          this.getList();
          this.afterSubmit({ ...this.modalFormData, ...formData });
        }
      } else {
        this.closeModal();
      }
    },
    afterSubmit() {},
    // 异步加载子节点
    async loadChildrenMethod({ row }) {
      if (!this.loadChildBefore({ row })) return false;
      const { formData } = this;
      const params = {
        ...formData,
        ...this.loadChildBefore({ row }),
      };
      const res = await request.get(this.requestUrl, { ...params });
      if (this.configs.tableConfig.indeterminate) {
        setTimeout(() => {
          this.setIndeterminateSelectData();
        }, 30);
      }
      return res.result.data || res.result.records || res.result || [];
    },
    /**
     * @desc 设置半选和全选，主要用于异步加载
     * indeterminateList,treeSelectionList在调用组件时需传入
     */
    setIndeterminateSelectData() {
      const indeterminateList = this.indeterminateIdKeyList || []; //半选
      const treeSelectionList = this.treeSelectionIdKeyList || []; //全选
      let indenter = this.$refs.xTable
        .getCheckboxIndeterminateRecords(true)
        .filter((v) => v !== null && v !== undefined); //半选
      let list = this.$refs.xTable.getCheckboxRecords().concat(indenter); //获取列表全选
      let listLang = list.length ? Lodash.uniqBy(list, "regionCode") : [];
      let num = Lodash.uniq(indeterminateList.concat(treeSelectionList));
      if (!num.length) return false;
      if (num.length == listLang.length) {
        this.isIndeterminate = false;
      }
      if (indeterminateList.length) {
        indeterminateList.forEach((v, index) => {
          this.$nextTick(() => {
            if (!this.$refs.xTable.getRowById(v)) return false;
            //利用vxeTable的方法设置半选handleSelectRow，api未提供此方法，详情见vxeTable源代码
            let row = Object.assign(this.$refs.xTable.getRowById(v), {
              isChecked: false,
            });
            this.$refs.xTable.handleSelectRow({ row }, -1); // 设置半选 -1为半选，true 全选 ， false 不选
            if (this.isIndeterminate) {
              this.$refs.xTable.setTreeExpand(row, true);
            }
          });
        });
      }
      //解决懒加载全选无法选中
      if (treeSelectionList.length) {
        treeSelectionList.forEach((v) => {
          if (this.$refs.xTable.getRowById(v)) {
            let row = Object.assign(this.$refs.xTable.getRowById(v), {
              isChecked: true,
            });
            this.$nextTick(() => {
              this.$refs.xTable.handleSelectRow({ row }, true);
            });
          } else {
            let prevRow = this.tableData.find((item) => item.regionCode == v);
            if (!prevRow) return false;
            let row = Object.assign(prevRow, {
              isChecked: true,
            });
            this.$nextTick(() => {
              this.$refs.xTable.handleSelectRow({ row }, true);
            });
          }
        });
      }
    },
    // 设置表格复选框状态
    checkBoxMethod() {
      return true;
    },
    // 设置表格单选状态
    checkRadioMethod() {
      return true;
    },
    // 异步加载前置
    loadChildBefore() {
      return true;
    },
    // 弹窗确定事件
    onModalOk() {},

    /**
     * 设置列
     * @param col
     */
    setColumn(col) {
      return { ...col };
    },
    /**
     * 设置表单字段
     * @param field
     */
    setFormField(field) {
      return { ...field };
    },
    /**
     * 设置工具栏按钮
     * @param btn
     */
    setToolsBtn(btn) {
      return { ...btn };
    },
    /**
     * 设置数据表格行按钮
     * @param btn
     */
    setRowBtn(btn) {
      return { ...btn };
    },

    /**
     * 设置搜索条件
     * @param field
     */
    setSearchField(field) {
      return { ...field };
    },
    /**
     * @description: 获取模块对应接口的api
     * @param {String} api
     * @return /crm-${模块值}${api}
     */
    getModuleMatchApi(api) {
      return `/crm-${this.moduleType}${api}`;
    },
    /**
     * @description:列表展开行
     *
     */
    toggleExpandChangeEvent({ row, expanded }) {},
  },
};
</script>
<style scoped>
.reset_table_default {
  -webkit-user-select: none; /* Safari */
  -moz-user-select: none; /* Firefox */
  -ms-user-select: none; /* Internet Explorer/Edge */
  user-select: none;
}
</style>
