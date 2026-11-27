<!--
 * @Author: lei.chen
 * @Date: 2023-12-12 14:31:11
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-02-23 14:15:00
 * @Description: 
-->
<script>
import TablePage from "../../../components/table_page";
import { Form, TableConfig } from "../form";
import configs from "./config";

export default {
  extends: TablePage,
  components: {
    Form,
    TableConfig,
  },
  props: {
    paramObject: {
      type: Object,
      default: () => {
        return {
          parentCode: "",
        };
      },
    },
  },
  data() {
    return {
      personalSetting: false,
      requestUrl: "/crm-mdm/v1/table/functionsub/findByCondition",
      requestType: "GET",
      params: { parentCode: "" },
      configs,
      otherHeight: 100,
      checkType: "checkbox",
      pageAble: false,
      pageSize: 1000,
    };
  },
  watch: {
    paramObject: {
      deep: true,
      immediate: true,
      handler(val, oldVal) {
        if (val && oldVal && val.parentCode !== oldVal.parentCode) {
          this.params.parentCode = val.parentCode;
          this.tablePage.currentPage = 1;
          this.getList();
        }
      },
    },
  },
  methods: {
    beforeGetList() {
      if (!this.params.parentCode) {
        this.tableData = [];
      }
      return !!this.params.parentCode;
    },
    afterGetList() {
      let data = this.tableData.concat([]);
      if (data && data.length) {
        let _data = data.map((item) => {
          return {
            functionCode: item.functionCode,
            functionName: item.functionName,
          };
        });
        this.selection = _data.map((item) => item.functionCode);
        this.selectRow = _data;
        this.setSelectData();
        this.$emit("changeExportData", this.params.parentCode, 1, _data);
        this.$emit("cellClick", {
          functionCodeList: _data,
        });
      }
    },
    afterCheckboxChange({ $event }) {
      $event.stopPropagation();
      this.$emit("changeExportData", this.params.parentCode, 1, this.selectRow);
    },
  },
};
</script>
