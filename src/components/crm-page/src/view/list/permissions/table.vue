<!--
 * @Author: chenlei
 * @Date: 2021-10-19 11:04:36
 * @LastEditors: yzr
 * @LastEditTime: 2021-10-28 17:08:19
 * @Description: 
-->
<script>
import TablePage from "../../../components/table_page";

export default {
  extends: TablePage,
  props: {
    propsObj: Object,
  },
  data() {
    return {
      requestUrl:
        "/crm-mdm/v1/table/permissionObj/findByParentCodeAndFunctionCode",
      params: {
        parentCode: this.propsObj.parentCode,
        functionCode: this.propsObj.functionCode,
      },
      isCalculateHeight: false,
    };
  },
  watch: {
    tableData(v) {
      if (v.length > 0) {
        this.selectRow = v.filter((item) => item.select === "1");
        this.selection = this.selectRow.map((item) => item.permissionObjCode);
        this.setSelectData();
      }
    },
  },

  created() {
    this.configs.tableConfig.idKey = "permissionObjCode";
    this.getConfigList(
      "list_permissions",
      undefined,
      undefined,
      "CRM20201123000000046"
    );
  },
  methods: {},
};
</script>
