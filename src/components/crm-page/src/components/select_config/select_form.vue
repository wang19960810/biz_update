<script>
import Form, { formCreate } from "../form";
import SelectList from "./select_list.vue";
import _ from "xe-utils";
import Lodash from "lodash";
formCreate.component("SelectList", SelectList);

export default {
  extends: Form,
  components: {
    formCreate: formCreate.$form(),
  },
  props: {
    formConfig: Object,
  },
  watch: {
    formConfig(v) {
      this.selectRow = v.data;
      this.getRule("menu").props.formSelectConfig = {
        ...v,
      };
    },
  },
  data() {
    return {
      selectRow: [],
      examples: {}, // vxe-table实例
      rule: [
        {
          type: "SelectList",
          field: "menu",
          title: "",
          props: {
            formSelectConfig: {},
          },
          on: {
            change: (val) => this.checkTable(val),
            beforChange: (val) => {
              this.examples = val;
            },
            afterDBClickCheck: (val) => {
              this.$emit("afterDBClickCheck", val);
            },
          },
          value: {
            tableData: [],
          },
        },
      ],
    };
  },
  mounted() {
    this.updateRules({
      menu: {
        props: {
          formSelectConfig: {
            ...this.formConfig,
          },
        },
      },
    });
  },
  methods: {
    submit() {
      let SelectList = this.fApi.el("menu");
      const activeData = _.searchTree(
        SelectList.treeData,
        (item) => item.isChecked !== undefined,
        { children: "children" }
      );
      let { tableWrap, treeConfig } = this.formConfig;
      let treeData = [];
      if (treeConfig) {
        // 获取半选节点，并标记为isChecked为false，获取半选及全选节点，拼接成数组并去重后转成tree
        let minate = this.examples
          .getCheckboxIndeterminateRecords(true)
          .filter((v) => v !== null && v !== undefined);
        let indeterminateList = minate.map((v) => {
          return { ...v, isChecked: false };
        });
        let records = this.examples.getCheckboxRecords().length
          ? this.examples.getCheckboxRecords().map((v) => {
              return { ...v, isChecked: true };
            })
          : [];
        let data = records.concat(indeterminateList);
        let mergeData = data.length
          ? Lodash.uniqBy(data, this.formConfig.idKey || "code")
          : [];
        let trnasTree = _.toArrayTree(mergeData, {
          parentKey: "parentCode",
          key: this.formConfig.idKey || "code",
          children: "children",
        });
        //判断为tree懒加载时，处理新选择的数据与列表数据父节点相同时，将列表数据子节点添加到新选择数据子节点。
        // tableWrap有值时，说明是再次选择
        if (treeConfig && treeConfig.lazy && tableWrap && tableWrap.length) {
          if (activeData && activeData.length) {
            //再次选择
            treeData = trnasTree;
          } else {
            // 什么都不选择，将外面列表给到treeData
            treeData = tableWrap;
          }
        } else {
          //第一次选择
          treeData = trnasTree;
        }
      }
      this.$emit("onGetSelect", this.selectRow);
      this.$emit("onGetSelectTree", treeData); //返回树型数据
    },
    checkTable(val) {
      this.selectRow = val;
    },
  },
};
</script>
