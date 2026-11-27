<script>
import TableForm from "../../../../components/table_form";
import Form from "../../next_form";
import JavaClassList from "./javaClassList";
import { request } from "crm-base";

const isVisible = [
  {
    value: true,
    label: "否",
  },
  {
    value: false,
    label: "是",
  },
];

const isReqire = [
  {
    value: true,
    label: "是",
  },
  {
    value: false,
    label: "否",
  },
];

const isSearch = [
  {
    value: "true",
    label: "是",
  },
  {
    value: "false",
    label: "否",
  },
];
const isView = [
  {
    value: "true",
    label: "是",
  },
  {
    value: "false",
    label: "否",
  },
];
const isExport = [
  {
    value: "1",
    label: "是",
  },
  {
    value: "0",
    label: "否",
  },
];
const typeListForm = [
  {
    value: "input",
    label: "输入框",
  },
  {
    value: "select",
    label: "下拉框",
  },
  {
    value: "multi_select",
    label: "下拉框多选",
  },
  {
    value: "FormSelectTreeNew",
    label: "树形下拉框(单选)",
  },
  {
    value: "FormSelectTreeNewMultiple",
    label: "树形下拉框(多选)",
  },
  {
    value: "inputNumber",
    label: "数字输入框",
  },
  {
    value: "radio",
    label: "单选框",
  },
  {
    value: "checkbox",
    label: "复选框",
  },
  {
    value: "custom",
    label: "自定义组件",
  },
  {
    value: "textarea",
    label: "多行文本框",
  },
  {
    value: "switch",
    label: "开关",
  },
  {
    value: "cascader",
    label: "多级联动",
  },
  {
    value: "DatePicker",
    label: "日期选择器",
  },
  {
    value: "TimePicker",
    label: "时间选择器",
  },
  {
    value: "upload",
    label: "上传",
  },
  {
    value: "fileUpload",
    label: "上传文件",
  },

  {
    value: "tree",
    label: "树形",
  },
  {
    value: "FormEdit",
    label: "富文本",
  },
  {
    value: "formHeader",
    label: "标题",
  },
];
const typeListTable = [
  {
    value: "input",
    label: "输入框",
  },
  {
    value: "select",
    label: "下拉框",
  },
  {
    value: "Select_StringArray",
    label: "下拉框多选",
  },
  {
    value: "DateTimePicker",
    label: "日期时间选择器",
  },
  {
    value: "DatePicker",
    label: "日期选择器(年月日)",
  },
  {
    value: "DatePickerMonth",
    label: "日期选择器(年月)",
  },
  {
    value: "TimePicker",
    label: "时间选择器",
  },
  // {
  //   value: "customSearch",
  //   label: "自定义",
  // },
];

const splitType = [
  {
    value: "pause",
    label: "顿号",
  },
  {
    value: "comma",
    label: "逗号",
  },
  {
    value: "blankSpace",
    label: "空格",
  },
];

const isFixedType = [
  {
    value: "left",
    label: "左固定",
  },
  {
    value: "right",
    label: "右固定",
  },
];
const statisticType = [
  {
    value: "Summation",
    label: "求和",
  },
  {
    value: "Average",
    label: "平均",
  },
];
const columnsTable = [
  {
    field: "field",
    title: "标识名",
    fixed: "left",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "title",
    title: "标题名称",
    fixed: "left",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "visible",
    title: "显隐状态",
    editRender: {
      name: "elSwitch",
      options: isVisible,
    },
  },
  {
    field: "editView",
    title: "是否点击查看",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "columnExport",
    title: "是否导出",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "1",
        inactiveValue: "0",
      },
    },
  },
  {
    field: "width",
    title: "显示宽度",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "minWidth",
    title: "最小宽度",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "fixed",
    title: "是否固定",
    editRender: {
      name: "elSelect",
      clearable: true,
      options: isFixedType,
      props: {
        clearable: true,
      },
    },
  },
  {
    field: "search",
    title: "是否查询",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "statisticType",
    title: "是否统计",
    editRender: {
      name: "elSelect",
      clearable: true,
      options: statisticType,
      props: {
        clearable: true,
        multiple: true,
      },
    },
  },
  {
    field: "type",
    title: "搜索组件类型",
    editRender: {
      name: "elSelect",
      options: typeListTable,
    },
  },
  {
    field: "multilineSeparatorInfo",
    title: "多行查询间隔符",
    editRender: {
      name: "elSelect",
      props: {
        multiple: true,
        clearable: true,
      },
      options: splitType,
    },
  },
  {
    field: "dictCode",
    title: "数据字典",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "formorder",
    title: "显示顺序",
    width: "140",
    editRender: {
      name: "elInputNumber",
      props: {
        precision: 0, //显示精度
      },
    },
  },
  {
    title: "操作",
    width: "120",
    align: "center",
    fixed: "right",
    type: "buttom",
    buttons: [
      {
        type: "dropdown",
        buttonType: "link",
        code: "delete",
        name: "删除",
      },
    ],
  },
];

const columnsForm = [
  {
    field: "field",
    title: "标识名",
    fixed: "left",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "title",
    title: "标题名称",
    fixed: "left",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "required",
    title: "是否必填",
    editRender: {
      name: "elSwitch",
      options: isReqire,
    },
  },
  {
    field: "visible",
    title: "显隐状态",
    editRender: {
      name: "elSwitch",
      options: isVisible,
    },
  },
  {
    field: "editableInCreate",
    title: "新增时是否可编辑",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "editableInEdit",
    title: "编辑时是否可编辑",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "visibleInEdit",
    title: "编辑时是否显示",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "visibleInLook",
    title: "查看时是否显示",
    editRender: {
      name: "elSwitch",
      props: {
        activeValue: "true",
        inactiveValue: "false",
      },
    },
  },
  {
    field: "type",
    title: "组件类型",
    editRender: {
      name: "elSelect",
      options: typeListForm,
    },
  },
  {
    field: "dictCode",
    title: "数据字典",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "customName",
    title: "组件名称",
    editRender: {
      name: "elInput",
    },
  },
  {
    field: "width",
    width: "140",
    title: "组件宽度",
    editRender: {
      name: "elInputNumber",
      props: {
        max: 24,
        precision: 0, //显示精度
      },
    },
  },
  {
    field: "formorder",
    title: "显示顺序",
    width: "140",
    editRender: {
      name: "elInputNumber",
      props: {
        precision: 0, //显示精度
      },
    },
  },
  {
    title: "操作",
    width: "120",
    align: "center",
    fixed: "right",
    type: "buttom",
    buttons: [
      {
        type: "dropdown",
        buttonType: "link",
        code: "delete",
        name: "删除",
      },
    ],
  },
];
const tableConfig = {
  border: true,
  idKey: "id", // 默认勾选判断字段
  resizable: true, // 所有的列是否允许拖动列宽调整大小
  showOverflow: true, // 当内容过长时显示为省略号
  keepSource: false, // 保持原始值的状态，被某些功能所依赖，比如编辑状态、还原数据等（开启后影响性能，具体取决于数据量）
  highlightHoverRow: true, // 鼠标滑动高亮
  trigger: "click",
  // height: '300',
};

const toolBarConfig = [
  {
    type: "button",
    code: "add",
    name: "新增",
  },
];

export default {
  extends: TableForm,
  components: {
    Form,
    JavaClassList,
  },
  props: {
    functionCode: String,
    functionType: String,
  },
  data() {
    return {
      tableData: [],
      formConfig: {},
      isCalculateHeight: true,
      tableHeight: window.innerHeight - 230,
      screenHeight: window.innerHeight,
      configs: {
        // 配置信息
        columns: [], // 列信息
        tableConfig, // 表信息
        toolBarConfig,
      },
    };
  },
  watch: {
    functionType(n) {
      this.configs.columns = n === "1" ? columnsTable : columnsForm;
    },
    screenHeight(val) {
      console.log(val);
      this.tableHeight = val - 230;
    },
    value: {
      deep: true,
      immediate: true,
      handler(n) {
        let typeName = this.functionType == "1" ? typeListTable : typeListForm;
        if (n.outSide) {
          // 隐藏列
          this.configs.columns &&
            this.configs.columns.length &&
            this.configs.columns.map((i) => {
              const item = i;
              if (
                ["search", "type", "multilineSeparatorInfo"].includes(
                  item.field
                )
              ) {
                item.editRender.props = {
                  ...item.editRender.props,
                  disabled: true,
                };
              }
              return item;
            });
        } else {
          this.configs.columns &&
            this.configs.columns.length &&
            this.configs.columns.map((i) => {
              const item = i;
              if (item.editRender && item.editRender.props) {
                item.editRender.props = {
                  ...item.editRender.props,
                  disabled: false,
                };
              } else {
                item.editRender = {
                  ...item.editRender,
                  props: {
                    disabled: false,
                  },
                };
              }
              return item;
            });
        }
        if (n && n.tableData && n.tableData.length) {
          //解决自定义组件回显问题
          n.tableData.map((item) => {
            if (item.type) {
              if (!typeName.find((v) => v.value == item.type)) {
                item.type =
                  this.functionType == "1" ? "customSearch" : "custom";
              }
            }
          });
        }
      },
    },
  },
  mounted() {
    window.onresize = () =>
      (() => {
        window.screenHeight = window.innerHeight;
        this.screenHeight = window.screenHeight;
      })();
  },
  methods: {
    onChange({ val, item, rowIndex, row }) {
      return {
        val,
        item,
        rowIndex,
        row,
      };
    },
    onInput({ val, item, rowIndex, row }) {
      return {
        val,
        item,
        rowIndex,
        row,
      };
    },
    modalClick({ val }) {
      this.formConfig.functionCode = this.functionCode;
      if (val.code === "add") {
        this.value.tableData.unshift({
          visible: true,
          editableInCreate: "true",
          editableInEdit: "true",
          visibleInEdit: "true",
          visibleInLook: "true",
          formorder: ++this.value.tableData.length,
        });
        // this.insertEvent();
      } else if (val.code === "view") {
        this.formName = "JavaClassList";
        this.modalConfig.title = "选择数据集";
        // const selection = [];
        // // 将当前页面的选中项的id传给下一个表单
        // this.value.tableData.forEach((v) => {
        //   selection.push(v.field);
        // });
        // this.formConfig.selection = selection;
        this.openModal();
      }
    },
    async insertEvent(row) {
      const { row: newRow } = await this.$refs.xTable.insertAt({}, row);
      await this.$refs.xTable.setActiveCell(newRow, "field");
    },
    messageBox(data, row, rowIndex) {
      if (row && row.isLimited)
        return this.$message.error("外部来源字段不可删除");
      let configData = data;
      configData = {
        ...data,
        title: "此操作将永久删除该字段, 是否继续?",
        url: "/crm-mdm/v1/table/columnConfig/deleteByIdIn",
      };
      this.$confirm(configData.title, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          this.value.tableData.splice(rowIndex, 1);
          // request
          //   .delete(configData.url, {
          //     ids: configData.params.ids[0],
          //     // functionCode: this.functionCode,
          //   })
          //   .then((res) => {
          //     if (res.success) {
          //       this.value.tableData.splice(rowIndex, 1);
          //       this.$message({
          //         type: "success",
          //         message: `${configData.msg}成功`,
          //       });
          //     }
          //   });
        })
        .catch(() => {
          this.$message({
            type: "info",
            message: `已取消${configData.msg}`,
          });
        });
    },
    // 点击表格触发编辑模式
    editActivedEvent({ rowIndex, row, columnIndex }) {
      // 假设第一行的字段为functionName的数据不予许编辑
      this.configs.columns.map((v) => {
        const item = v;
        item.editRender = {
          ...item.editRender,
        };
        // 外部来源的filed不可编辑
        if (item.field === "field") {
          item.editRender.props = {
            readOnly: row && row.isLimited,
            // disabled: row.isLimited,
          };
        }

        if (
          row.type !== "select" &&
          row.type !== "radio" &&
          row.type !== "checkbox" &&
          row.type !== "FormSelectTree" &&
          row.type !== "customSearch" &&
          item.field === "dictCode"
        ) {
          item.editRender.props = {
            ...item.editRender.props,
            // disabled: row.isLimited ? false : true,
          };
        } else if (row.type !== "custom" && item.field === "customName") {
          item.editRender.props = {
            ...item.editRender.props,
            disabled: true,
          };
        } else {
          item.editRender.props = {
            ...item.editRender.props,
            disabled:
              (item.editRender.props && item.editRender.props.disabled) ||
              false,
          };
        }
        return item;
      });

      return { rowIndex, row, columnIndex };
    },
  },
};
</script>
