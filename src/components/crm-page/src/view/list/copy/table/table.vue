<script>
import TablePage from "../../../../components/table_page";

const functionType = [
  {
    value: "1",
    label: "列表",
  },
  {
    value: "2",
    label: "表单",
  },
];

export default {
  extends: TablePage,
  components: {},
  props: {
    parentCode: {
      type: String,
      default: "",
    },
    functionPermission: String,
  },
  data() {
    return {
      personalSetting: false,
      requestUrl: "/crm-mdm/v1/table/functionsub/findByCondition",
      requestType: "GET",
      params: { parentCode: "" },
      configs: {},
      formConfig: {},
      propsObjInData: {},
      modalConfig: {
        title: "新增",
        visible: false,
        type: "Modal",
      },
      copyToolBarConfig: [],
    };
  },
  watch: {
    parentCode(n) {
      this.params.parentCode = n;
      this.formConfig.parentCode = n;
      this.getList();
    },
  },
  async created() {
    const columns = await this.getConfigList(
      "listnexttable",
      undefined,
      undefined,
      "CRM20201123000000046"
    );

    columns.map((v) => {
      const rowData = v;
      if (rowData.field === "functionType") {
        rowData.formatter = ({ cellValue }) =>
          (functionType.find((a) => a.value === cellValue) || {}).label;
      }
      return rowData;
    });
    // 去除按钮相关
    this.configs.columns = columns.filter((v) => v.title !== "操作");
    this.configs.toolBarConfig = [];
  },
  methods: {
    beforeGetList() {
      return !!this.params.parentCode;
    },
    beforeRadioChange({ row }) {
      this.$emit("getSelectedModule", {
        parentCode: row.parentCode,
        functionCode: row.functionCode,
      });
      return true;
    },
    modalClick({ val, row }) {
      return true;
    },
  },
};
</script>
