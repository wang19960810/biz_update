<!--
 * @Author: chenlei
 * @Date: 2021-10-19 11:04:36
 * @LastEditors: lei.chen lei.chen@biz-united.com.cn
 * @LastEditTime: 2023-11-02 15:09:27
 * @Description: 
-->
<script>
import TablePage from "../../../components/table_page";
import configs from "../copy/menu/data";
import { Form } from "../form";
import Modal from "../../../components/modal";

export default {
  extends: TablePage,

  components: {
    Modal,
    Form,
  },
  data() {
    return {
      personalSetting: false,
      requestType: "GET",
      requestUrl:
        "/crm-mdm/v1/competences/competences/findByViewItemAndCurrentUser?viewItem=true",
      pageAble: false,
      configs,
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
  mounted() {},
  methods: {
    beforeGetList() {
      const tempConfigs = JSON.parse(JSON.stringify(this.configs));

      tempConfigs.columns = tempConfigs.columns.filter(
        (item) => item.field !== "codeOrComment"
      );
      this.configs = tempConfigs;
      return true;
    },
    /**
     * 获取数据后置
     */
    afterGetList() {
      const searchKes = Object.keys(this.searchFormData);
      const hasSearchData = searchKes.some((item) => this.searchFormData[item]);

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
      if (copyItem.field === "codeOrComment") {
        copyItem.span = 10;
      }
      return copyItem;
    },
  },
};
</script>
