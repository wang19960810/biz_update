<!--
 * @Author: lei.chen
 * @Date: 2023-12-12 14:31:11
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-02-23 14:15:33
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
          menuCode: "",
          functionCodeList: [],
        };
      },
    },
  },
  data() {
    return {
      personalSetting: false,
      requestUrl:
        "/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeList",
      requestType: "GET",
      params: { parentCode: "", functionCodeList: "" },
      configs,
      otherHeight: 100,
      pageAble: false,
    };
  },
  watch: {
    paramObject: {
      deep: true,
      immediate: true,
      handler(val) {
        if (val && val.functionCodeList && val.functionCodeList.length) {
          this.params = {
            parentCode: val.parentCode,
            functionCodeList: val.functionCodeList.map(
              (item) => item.functionCode
            ),
          };
          this.getList();
        }
      },
    },
  },
  methods: {
    beforeGetList() {
      return (
        this.paramObject.parentCode && this.paramObject.functionCodeList.length
      );
    },
    afterCheckboxChange({ $event }) {
      $event.stopPropagation();
      this.$emit(
        "changeExportData",
        this.paramObject.parentCode,
        2,
        this.selectRow
      );
    },
  },
};
</script>
