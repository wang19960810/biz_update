<!--
 * @Author: yzr
 * @Date: 2020-11-23 15:13:14
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-11-28 14:50:27
-->
<template>
  <a-modal
    :title="modalConfig.title"
    :visible="modalConfig.visible"
    :width="modalConfig.width || '1000px'"
    :destroyOnClose="true"
    :footer="null"
    v-bind="modalConfig.modalProps"
    centered
    :maskClosable="false"
    @cancel="close"
    :getContainer="getPopupContainer"
    :wrapClassName="wrapClassName"
    :maskStyle="maskStyle"
  >
    <el-scrollbar
      wrap-class="modal-scrollbar modals-wrapck"
      :class="
        modalConfig.bottomPadding === false ? 'paddingbottom20' : 'dialog-style'
      "
      :style="{ height: modalConfig.height || '60vh' }"
      :native="false"
      view-class="modal-container"
      :noresize="false"
      tag="div"
    >
      <slot></slot>
      <div v-if="modalConfig.showFooter" class="dialog-footer">
        <!-- 配置按钮 -->
        <div v-if="modalConfig.buttons && Array.isArray(modalConfig.buttons)">
          <el-button
            v-for="(btn, index) in modalConfig.buttons"
            :key="index"
            v-bind="btn"
            :icon="btn.icon"
            :type="btn.type"
            @click="btn.onClick"
          >
            {{ btn.name }}
          </el-button>
        </div>
        <div v-else>
          <el-button
            icon="el-icon-check"
            type="primary"
            @click="onOk"
            v-if="buttons.sure"
            >确定</el-button
          >
          <el-button
            icon="el-icon-close"
            type="danger"
            @click="close"
            v-if="buttons.close"
            >关闭</el-button
          >
        </div>
      </div>
    </el-scrollbar>
  </a-modal>
</template>

<script>
export default {
  inject: ["getThemeSize", "feature", "getPopupContainer"],
  data() {
    let { isModalContainer } = this.feature;
    return {
      buttons: {
        sure: true, // 确定按钮
        close: true, // 关闭按钮
      },
      //弹窗置于右侧主体内容内开关
      isModalContainer:
        typeof isModalContainer !== "undefined" ? isModalContainer : false,
    };
  },
  props: {
    modalConfig: {
      type: Object,
      default: () => ({
        title: "标题",
        visible: false,
        showFooter: false,
        className: "",
        bottomPadding: true,
        buttons: {
          sure: true, // 确定按钮
          close: true, // 关闭按钮
        },
        modalProps: {},
      }),
    },
  },
  computed: {
    /**
     * 根据isModalContainer开关返回class
     */
    wrapClassName() {
      let _class = `p-modal p-modal-${this.getThemeSize()}`;
      let { className } = this.modalConfig;
      if (className) {
        _class = `${_class} ${className}`;
      }
      if (this.isModalContainer) {
        _class = `${_class} ant-modal-custom-set-container`;
      }
      return _class;
    },
    /**
     * 根据isModalContainer开关设置遮罩样式
     */
    maskStyle() {
      //获取设置的遮罩背景色，没有使用默认
      return this.isModalContainer
        ? {
            position: "absolute",
            "background-color": "var(--mask-bg, rgba(27, 29, 70, 0.07))",
          }
        : {};
    },
  },
  watch: {
    modalConfig: {
      deep: true,
      handler: (v) => {
        if (
          v.showFooter &&
          v.buttons &&
          Object.keys(v.buttons).length &&
          this
        ) {
          this.buttons = {
            ...this.buttons,
            ...v.buttons,
          };
        }
      },
    },
  },
  methods: {
    close() {
      this.$emit("onClose");
    },
    // modal弹窗确定事件
    onOk() {
      this.$emit("onOk");
    },
  },
};
</script>

<style lang="less" scoped></style>
