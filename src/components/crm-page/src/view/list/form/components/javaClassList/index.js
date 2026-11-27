/*
 * @Autor: yzr
 * @Date: 2022-08-03 10:55:11
 * @LastEditors: NeveSto
 * @LastEditTime: 2022-08-11 15:34:34
 * @Description:
 */
import { Form, formCreate } from "../../../../../index";
import javaClassList from "./javaClassList.vue";

formCreate.component("JavaClassList", javaClassList);

export default {
  extends: Form,
  components: {
    formCreate: formCreate.$form(),
  },
  props: {
    propsObj: null,
  },
  data() {
    return {
      selectData: null,
      rule: [
        {
          type: "JavaClassList",
          field: "JavaClassList",
          title: "",
          col: {
            md: { span: 24 },
          },
          props: {
            selectionList: [],
            idKey: "id",
          },
          on: {
            // radioChange: (val) => this.selectData = val,
          },
          value: {
            tableData: [],
          },
        },
      ],

      formModalConfig: {
        showFooter: false,
      },
    };
  },
  mounted() {
    this.formComplete();
  },
  methods: {
    formComplete() {
      const JavaClassList = this.getRule("JavaClassList");
      JavaClassList.props.sys = this.propsObj.sys;
    },
    submit() {
      const selectRow = this.fApi.el("JavaClassList").selectRow;
      if (!selectRow.length) return this.$message.warning("请选择数据视图!");
      this.$emit("submit", selectRow[0]);
    },
    closeModal() {
      this.$emit("onClose");
    },
  },
};
