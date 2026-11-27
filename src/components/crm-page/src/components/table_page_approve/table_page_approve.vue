<!--
 * @Author: chenlei
 * @Date: 2022-04-14 16:06:59
 * @LastEditors: chenlei
 * @LastEditTime: 2022-09-06 11:40:08
 * @Description: 
-->
<template>
  <div class="home">
    <component :is="TableList" ref="basePage" @approve="openDrawer" />
    <SubModal
      :modalConfig.sync="modalConfig"
      :visible.sync="modalConfig.visible"
      style="z-index: 2000"
      @onClose="closeModal"
    >
      <component
        :is="formName"
        ref="modalForm"
        @submit="onSubmit"
        @onClose="closeModal"
        :formConfig="formConfig"
        :defaultValue="defaultValue"
      />
    </SubModal>
  </div>
</template>

<script>
import { micro } from "crm-base";
import SubModal from "../modal";

export default {
  name: "TablePageApproveBase",
  data() {
    return {
      TableList: "Table",
      modalConfig: {
        width: "1000px",
        title: "提交审批",
        type: "Full",
        visible: false,
      },
      formConfig: {},
      formName: "Approve",
      defaultValue: {},
    };
  },
  components: {
    SubModal,
    Approve: micro.getAsyncFormComponent("bpm-approve"),
  },
  methods: {
    // 保存提交审批
    openDrawer(params) {
      this.formConfig = params;
      this.modalConfig.visible = true;

      if (!this.$refs.basePage.modalConfig.visible) {
        this.defaultValue = {};
      }
    },
    // 关闭弹框
    closeModal() {
      const formData = this.$refs.modalForm.fApi.formData();

      if (formData) {
        this.defaultValue = formData;
      }

      this.modalConfig.visible = false;
    },
    // 保存
    onSubmit() {
      this.defaultValue = {};
      this.$refs.basePage.closeModal();
      this.$refs.basePage.getList();
      this.modalConfig.visible = false;

      // 移除缓存
      sessionStorage.removeItem("invoiceDataList");
      sessionStorage.removeItem("customerData");
    },
  },
};
</script>

<style lang="less" scoped></style>
