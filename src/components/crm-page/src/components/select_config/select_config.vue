<template>
  <!-- 弹框 -->
  <Modal :modalConfig="modalConfig" ref="modalForm" @onClose="closeModal">
    <component
      :is="formName"
      @onClose="closeModal"
      @onGetSelect="onGetSelect"
      :formConfig="formConfig"
      @afterDBClickCheck="afterDBClickCheck"
      @onGetSelectTree="onGetSelectTree"
      ref="modalBox"
    />
  </Modal>
</template>

<script>
import Modal from "../modal";
import Form from "./select_form.vue";
import { micro } from "crm-base";

export default {
  name: "SelectConfig",
  inject: ["feature"],
  components: {
    Modal,
    Form,
  },
  props: {
    value: Object,
    beforeClose: {
      type: Function,
      default: () => true,
    },
  },
  data() {
    return {
      modalConfig: {
        title: "选择",
      }, // 弹框信息
      formConfig: {}, // 弹框数据
      formName: "Form",
      closeModalState: false,
    };
  },
  methods: {
    //双击事件后置函数
    async afterDBClickCheck(val) {
      let { row, column, selectRow, selection, functionCode, checkType } =
        val || {};
      let result = (await micro) && micro.selectDBclickAfter(val, this);
      this.$emit("onGetSelect", result || selectRow, val);
    },
    onGetSelect(val) {
      let list = val;
      if (!this.beforeClose(list)) return false;
      this.$emit("onGetSelect", list);
      this.closeModal();
    },
    // 抛出树型数据
    onGetSelectTree(val) {
      let tree = val;
      this.$emit("onGetSelectTree", tree);
      this.closeModal();
    },
    // 判断去重
    getReset(list1, list2, key) {
      const list = JSON.parse(JSON.stringify(list2));
      list1.forEach((v1) => {
        let notRepeat = true;
        const rowData = v1;
        for (const v2 in list2) {
          if (v1[key] === list2[v2][key]) {
            notRepeat = true;
            return false;
          }
        }
        if (notRepeat) {
          list.push(rowData);
        }
        return rowData;
      });
      return list;
    },
    // 打开弹框
    openSelectModal(params) {
      const data = params;
      this.modalConfig.title = params.title ? params.title : "选择";
      if (params.modalConfig)
        this.modalConfig = {
          ...params.modalConfig,
        };
      this.formConfig = {
        ...data,
        selectionList: this.getSelection(params.data, params.idKey),
        selectMode: params.selectMode || this.feature.selectMode || "click", //表数据选择方式
      };
      this.openModal();
    },
    // 获取选择项数据
    getSelection(list) {
      const selectionList = [];
      if (Array.isArray(list)) {
        list.forEach((v) => {
          selectionList.push(v);
        });
      }
      return selectionList;
    },
    // 打开弹窗
    openModal() {
      this.modalConfig = {
        ...this.modalConfig,
        ...{
          visible: true,
          type: "Modal",
        },
      };
    },
    // 关闭弹窗
    closeModal() {
      this.modalConfig = {
        ...this.modalConfig,
        visible: false,
      };
      this.closeModalState = true;
    },
  },
};
</script>

<style lang="less" scoped></style>
