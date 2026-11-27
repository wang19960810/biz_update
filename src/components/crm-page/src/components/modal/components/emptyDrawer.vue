<!--
 * @Author: lei.chen lei.chen@biz-united.com.cn
 * @Date: 2023-09-13 10:55:02
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-11-28 14:06:29
 * @Description: 
-->
<template>
  <a-drawer
    :title="modalConfig.title"
    :visible="modalConfig.visible"
    :width="modalConfig.width || isModalContainer ? '95%' : '80%'"
    :destroyOnClose="true"
    :footer="null"
    :maskClosable="false"
    @close="close"
    :bodyStyle="bodyStyle"
    :getContainer="getPopupContainer"
    :wrapClassName="wrapClassName"
    :maskStyle="maskStyle"
  >
    <slot></slot>
  </a-drawer>
</template>

<script>
export default {
  inject: ["getThemeSize", "feature", "getPopupContainer"],
  props: {
    modalConfig: {
      type: Object,
      className: "",
      default: () => ({
        title: "标题",
        visible: false,
      }),
    },
  },
  data() {
    let { isModalContainer } = this.feature;
    return {
      //弹窗置于右侧主体内容内开关
      isModalContainer:
        typeof isModalContainer !== "undefined" ? isModalContainer : false,
    };
  },
  computed: {
    /**
     * 根据isModalContainer开关 设置body样式
     */
    bodyStyle() {
      return this.isModalContainer
        ? { padding: "0", height: "calc(100vh - 140px)" }
        : { padding: "0", height: "94vh" };
    },
    /**
     * 根据isModalContainer开关返回class
     */
    wrapClassName() {
      let _class = `p-drawer p-drawer-${this.getThemeSize()}`;
      let { className } = this.modalConfig;
      if (className) {
        _class = `${_class} ${className}`;
      }

      if (this.isModalContainer) {
        _class = `${_class} ant-empty-drawer-custom-set-container`;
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
