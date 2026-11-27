<!--
 * @Autor: yzr
 * @Date: 2022-08-10 15:48:32
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-12-02 18:09:36
 * @Description: 
-->
<script>
import TablePage from "../table_page";
import _ from "xe-utils";
import { request } from "crm-base";

/**
 * @description: 请求类型
 */
const requestTypes = {
  POST: "post",
  GET: "get",
};

const tableConfig = {
  border: true,
  treeConfig: {
    children: "children",
  },
  resizable: true, // 所有的列是否允许拖动列宽调整大小
  showOverflow: true, // 当内容过长时显示为省略号
  keepSource: false, // 保持原始值的状态，被某些功能所依赖，比如编辑状态、还原数据等（开启后影响性能，具体取决于数据量）
  highlightHoverRow: true, // 鼠标滑动高亮
  tablePage: {
    // 分页
    pageSize: 10,
  },
  tableLoading: false,
};

export default {
  extends: TablePage,
  components: {},
  props: {
    formSelectConfig: Object,
  },
  inject: ["getThemeSize", "feature"],
  data() {
    return {
      selectionList: [],
      personalSetting: false,
      configs: {
        tableConfig: {
          ...tableConfig,
          checkboxConfig: {
            checkMethod: this.checkBoxMethod,
          },
        },
        columns: [],
      },
      tablePageHeight: this.getThemeSize() === "mini" ? 48 : 60, //分页高度
      params: {},
      isCalculateHeight: false, //是否自动获取视图高度
      functionCodeFiled:
        process.env.VUE_APP_NGINX_STATE == "true"
          ? "MARS_LIST_CODE"
          : "MARSLISTCODE", // 配置列表的菜单编码字段名称
    };
  },
  watch: {
    formSelectConfig(val, old) {
      this.requestUrl = val.requestUrl;
      if (typeof val.pageAble !== "undefined") {
        this.pageAble = val.pageAble;
      }

      // 自定义请求列表数据
      if (requestTypes.hasOwnProperty(val.requestType)) {
        this.getList = this.getoOurList;
      }
      // 自定义请求
      if (val.requestMethod && val.requestMethod instanceof Function) {
        this.getList = val.requestMethod;
      }
      this.params = {};
      this.params = {
        ...this.params,
        ...val.paramData,
      };
      this.searchFormData = {};
      let o = {};
      if (val.configs && val.configs.tableConfig) {
        o = val.configs.tableConfig;
      }
      this.configs.tableConfig = {
        ...this.configs.tableConfig,
        ...o,
        idKey: val.idKey,
        indeterminate: val.indeterminate,
      };
      this.configs.tableConfig.treeConfig = {
        ...this.configs.tableConfig.treeConfig,
        ...val.treeConfig,
      };
      this.configs.tableConfig.tooltipConfig = {
        ...this.configs.tableConfig.tooltipConfig,
        ...val.tooltipConfig,
      };

      this.getConfigList(val.functionCode, true, true, val.parentCode).then(
        (res) => {
          //判断外部是否传入表格高度，从而动态获取弹框的高度
          if (
            this.isCalculateHeight == false &&
            !_.has(this.configs.tableConfig, "height")
          ) {
            let a = document.querySelector(".modals-wrapck");
            let b = this.searchList.length
              ? document.querySelector(".page-search").offsetHeight
              : 0;
            let c =
              (document.querySelector(".page-pageination") &&
                document.querySelector(".page-pageination").offsetHeight) ||
              this.tablePageHeight;
            this.configs.tableConfig = {
              ...this.configs.tableConfig,
              height: a.clientHeight - b - c - 11,
            };
          }
          if (val.indeterminate) {
            /**
             * 存在半选标识indeterminate时，
             * 调用获取半选状态idKey方法
             * getIndeterminateSelectId为Page默认方法
             */
            let feild = {
              children: val.treeConfig.children,
              idKey: val.idKey,
              indeterminateField: val.indeterminate,
            };
            this.indeterminateIdKeyList = val.indeterminateIdKeyList; //半选
            this.treeSelectionIdKeyList = val.treeSelectionIdKeyList; //全选
          }
          this.selectRow = val.treeConfig
            ? val.data.filter((v) => v.isChecked)
            : val.selectionList;
          this.selection = val.selectionList.map((a) => a[val.idKey]);
          this.configs.columns = res;
          this.$emit("change", this.selectRow);
        }
      );
    },
  },
  mounted() {
    this.$emit("beforChange", this.$refs.xTable);
  },
  methods: {
    getoOurList() {
      const { requestType } = this.formSelectConfig || {};
      this.tableData = [];
      this.tableLoading = true;
      const { searchFormData, tablePage } = this;
      const params = {
        ...this.params,
        ...searchFormData,
        pageNum: tablePage.currentPage,
        pageSize: tablePage.pageSize,
      };
      params.page = this.tablePage.currentPage;
      params.size = this.tablePage.pageSize;
      request[requestTypes[requestType]](
        this.requestUrl,
        {
          ...params,
        },
        { headers: { [this.functionCodeFiled]: this.headerFunctionCode } }
      )
        .then((res) => {
          if (res.success) {
            if (Array.isArray(res.result)) {
              this.tableData = res.result;
            } else {
              if (res.result.records) {
                this.tableData = res.result.records;
                this.tablePage.totalResult = res.result.total;
              } else if (res.result.records.length >= 0) {
                this.tableData = res.result.records;
              }
            }
            this.isIndeterminate = true;
            this.afterGetList();
            this.setSelectData();
          }
        })
        .finally(() => {
          this.tableLoading = false;
        });
    },
    setColumn(v) {
      let rowData = v;
      if (rowData.field === this.formSelectConfig.hasChild) {
        rowData.treeNode = true;
      } else if (
        rowData.field === "CheckType" &&
        rowData.field !== this.formSelectConfig.choiceType
      ) {
        rowData.type = this.formSelectConfig.choiceType;
      }
      if (this.formSelectConfig.setColumn) {
        rowData = this.formSelectConfig.setColumn(rowData);
      }
      return rowData;
    },
    /** 异步加载前置
     * @Autor: 孙光亮
     * @Date: 2023-04-23
     */
    loadChildBefore({ row }) {
      return {
        parentCode:
          row[this.formSelectConfig.treeConfig.nodeParentCodeKey || "code"],
        ...this.formSelectConfig.treeParams,
      };
    },
    afterGetList() {
      if (this.formSelectConfig.afterGetList) {
        this.tableData = this.formSelectConfig.afterGetList(this.tableData);
      }
      // 当传入indeterminate参数时，调用Page的setIndeterminateSelectData方法
      if (this.formSelectConfig.indeterminate) {
        this.setIndeterminateSelectData();
      }
      return true;
    },
    afterRadioChange() {
      this.$emit("change", this.selectRow);
    },
    afterCheckboxChange({ row, checked }) {
      row.isChecked = checked;
      if (checked === false) {
        let indeterminateList = this.$refs.xTable
          .getCheckboxIndeterminateRecords(true)
          .filter((v) => v !== null && v !== undefined);
        let treeSelectionList = this.$refs.xTable.getCheckboxRecords();
        this.indeterminateIdKeyList = indeterminateList.map(
          (item) => item[this.formSelectConfig.idKey || "code"]
        );
        this.treeSelectionIdKeyList = treeSelectionList.map(
          (item) => item[this.formSelectConfig.idKey || "code"]
        );
      }
      if (this.formSelectConfig.treeConfig) {
        this.treeData = _.clone(this.tableData);
      }
      this.$emit("change", this.selectRow);
    },
    afterCheckAllChange() {
      this.$emit("change", this.selectRow);
    },
    checkBoxMethod(cell) {
      if (typeof this.formSelectConfig.checkBoxMethod === "function") {
        return !!this.formSelectConfig.checkBoxMethod({
          ...cell,
          selectList: this.formSelectConfig.selectionList,
        });
      }
      return true;
    },
    // 单元格单击前置事件
    beforeCellClick(val) {
      if (typeof this.formSelectConfig.beforeCellClick === "function") {
        return this.formSelectConfig.beforeCellClick(val);
      }
      return true;
    },
    //单元格单击后置事件
    afterClickCheck() {
      this.$emit("change", this.selectRow);
    },
    // 双击单元格后置函数
    afterDBClickCheck(row, column) {
      if (this.feature && this.feature.isRowdbClick) {
        this.$emit("afterDBClickCheck", {
          row, //行数据对象
          column, //列信息
          selectRow: this.selectRow, //对象集合
          selection: this.selection, //ID集合
          functionCode: this.headerFunctionCode, //配置唯一码
          checkType: this.checkType, //列表选择类型checkbox或radio
        });
      }
    },
    // 双击单元格前置函数
    beforeCellDBClick(val) {
      let row = val ? val.row || {} : {};

      if (typeof this.formSelectConfig.beforeCellDBClick === "function") {
        return this.formSelectConfig.beforeCellDBClick(row);
      }
      return true;
    },
    // 搜索事件前置事件
    beforeSearchEvent(val) {
      if (val.$event.type === "reset") {
        if (typeof this.formSelectConfig.beforeSearchEvent === "function") {
          const { isPageChange } =
            this.formSelectConfig.beforeSearchEvent(val) || {};
          this.isPageChange = isPageChange;
        }
      }
      return true;
    },
    //重写单元格被双击时会触发该事件
    cellDBclick({ row, column, $event }) {
      if (this.feature && this.feature.isRowdbClick) {
        if (!this.beforeCellDBClick({ row, column, $event })) return;
        const { idKey } = this.configs.tableConfig;
        //处理checkbox、radio双击时未单选中
        if (this.checkType === "checkbox") {
          const isChecked = this.$refs.xTable.isCheckedByCheckboxRow(row);
          if (!isChecked) {
            this.$refs.xTable.setCheckboxRow(row, false);
            this.$refs.xTable.clearCheckboxRow(row);
            this.$refs.xTable.blur(row);
          }
        } else if (this.checkType === "radio") {
          const isChecked = this.$refs.xTable.isCheckedByRadioRow(row);
          this.$refs.xTable.clearRadioRow();
          this.$refs.xTable.setRadioRow(row);
          if (!isChecked) {
            this.selectRow = [row];
            this.selection = [row[idKey]];
          }
        }
        this.afterDBClickCheck(row, column);
      } else {
        if (!this.beforeCellDBClick({ row, column, $event })) return;
        this.afterDBClickCheck(row, column);
      }
    },
    modalClick(e) {
      this.$emit("modalClick", { ...e, searchParams: this.formData });
    },
  },
};
</script>
<style scoped>
.reset_table_default {
  -webkit-user-select: auto; /* Safari */
  -moz-user-select: auto; /* Firefox */
  -ms-user-select: auto; /* Internet Explorer/Edge */
  user-select: auto;
}
</style>
