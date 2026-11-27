<!--
 * @Author: chenlei
 * @Date: 2021-10-19 11:04:36
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-02-23 14:13:09
 * @Description: 
-->
<script>
import TablePage from "../../../components/table_page";
import { Form } from "../form";
import Modal from "../../../components/modal";
import configs from "./config";

export default {
  extends: TablePage,
  components: {
    Modal,
    Form,
  },
  props: {
    paramObject: {
      type: Object,
      default: () => {
        return {
          parentCodeList: [],
        };
      },
    },
  },
  data() {
    return {
      personalSetting: false,
      requestType: "GET",
      requestUrl:
        "/crm-mdm/v1/competences/competences/findByViewItemAndCurrentUser?viewItem=true",
      pageAble: false,
      configs,
      checkType: "checkbox",
      otherHeight: 100,
    };
  },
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
    getSelection(data, v, list = []) {
      const { idKey, indeterminate, treeConfig } = this.configs.tableConfig;
      const { children } = treeConfig || {};
      const _children = children || "children";

      data.forEach((a) => {
        if (a[idKey] === v[idKey] && !v[indeterminate]) {
          list.push(a);
        }
        if (a[_children] && a[_children].length > 0) {
          this.getSelection(a[_children], v, list);
        }
      });
    },
    setSelectData() {
      const list = [];
      this.selectRow.forEach((v) => {
        this.getSelection(this.tableData, v, list);
      });
      if (this.$refs.xTable) {
        if (this.checkType === "checkbox") {
          this.$refs.xTable.setCheckboxRow(list, true);
        } else {
          this.$refs.xTable.setRadioRow(list[0], true);
        }
      }
    },
    beforeCellClick({ row }) {
      let { code, functionCode, comment } = row;
      let _selection = this.selection || [];
      if (!_selection.includes(functionCode)) {
        _selection.push(functionCode);
        this.selection = _selection;
        this.selectRow.push(row);
        this.setSelectData();
        this.$emit(
          "changeExportData",
          row.code,
          0,
          {
            code,
            functionCode,
            comment,
          },
          true
        );
      }

      this.$emit("cellClick", {
        parentCode: row.code,
      });
      return false;
    },
    afterCheckboxChange({ row, checked, $event }) {
      let { code, functionCode, comment } = row;
      $event.stopPropagation();
      if (checked) {
        this.$emit("cellClick", {
          parentCode: row.code,
        });
        this.$emit("changeExportData", row.code, 0, {
          code,
          functionCode,
          comment,
        });
      } else {
        this.$emit("cellClick", {
          parentCode: "",
        });
        this.$emit(
          "changeExportData",
          row.code,
          0,
          { code, functionCode, comment },
          true
        );
      }
    },
  },
};
</script>
