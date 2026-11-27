<!--
 * @Author: chenlei
 * @Date: 2021-10-19 11:04:36
 * @LastEditors: lei.chen lei.chen@biz-united.com.cn
 * @LastEditTime: 2023-11-02 15:58:46
 * @Description: 
-->
<script>
import TablePage from "../../../../components/table_page";
import configs from "./data";

export default {
  extends: TablePage,

  components: {},
  data() {
    return {
      personalSetting: false,
      requestType: "GET",
      requestUrl:
        "/crm-mdm/v1/competences/competences/findByViewItemAndCurrentUser?viewItem=true",
      pageAble: false,
      // configs,
      formConfig: {},
      modalConfig: {
        title: "新增",
        visible: false,
        type: "",
      },
    };
  },
  created() {
    this.getConfigList("123", undefined, undefined, "CRM20201123000000046");
  },
  methods: {
    /**
     * 获取数据后置
     */
    afterGetList() {
      console.log(this.searchFormData);
      console.log(this.tableData);
      const searchKes = Object.keys(this.searchFormData);
      const hasSearchData = searchKes.some((item) => this.searchFormData[item]);
      const tempConfigs = JSON.parse(JSON.stringify(this.configs));

      if (hasSearchData) {
        this.$nextTick(() => {
          this.$refs.xTable.setAllTreeExpand(true);
        });
      } else {
        this.$nextTick(() => {
          if (!this.$refs.length || !this.$refs.xTable) return;
          this.$refs.xTable.clearTreeExpand();
        });
      }
      this.configs = tempConfigs;
      return true;
    },
    beforeRadioChange({ row }) {
      this.$emit("changeParentCode", {
        parentCode: row.code,
        functionPermission: row.functionPermission,
      });
      return true;
    },
    setColumn(item) {
      const copyItem = item;
      if (copyItem.field === "code") {
        copyItem.treeNode = true;
      }
      return copyItem;
    },
  },
};
</script>

<style lang="less" scoped>
.vxe-toolbar {
  display: none !important;
}
</style>
