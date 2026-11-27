<!--
 * @Autor: yzr
 * @Date: 2022-07-26 14:23:42
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-11-07 16:11:45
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
    :getContainer="getPopupContainer"
    :wrapClassName="wrapClassName"
    :maskStyle="maskStyle"
  >
    <el-scrollbar
      wrap-class="drawer-scrollbar"
      view-class="drawer-container"
      class="dialog-style"
      tag="div"
    >
      <slot></slot>
      <div v-if="modalConfig.showFooter" class="dialog-footer">
        <!-- 配置按钮 -->
        <div v-if="!modalConfig.attendFootBtn">
          <el-button
            v-for="(btn, index) in buttons"
            :key="index"
            v-bind="btn"
            :icon="btn.icon"
            :type="btn.type"
            :size="getThemeSize()"
            @click="btn.onClick"
          >
            {{ btn.name }}
          </el-button>
        </div>
      </div>
    </el-scrollbar>
  </a-drawer>
</template>

<script>
export default {
  inject: ["getThemeSize", "feature", "getPopupContainer"],
  props: {
    modalConfig: {
      type: Object,
      default: () => ({
        title: "标题",
        visible: false,
        attendFootBtn: false,
        className: "",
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
    buttons() {
      if (this.modalConfig.buttons && this.modalConfig.buttons.length) {
        return this.modalConfig.buttons;
      }
      return [
        {
          name: "确定",
          icon: "el-icon-check",
          type: "primary",
          onClick: this.onOk,
        },
        {
          name: "取消",
          icon: "el-icon-close",
          type: "danger",
          onClick: this.close,
        },
      ];
    },
    /**
     * 根据isModalContainer开关返回class
     */
    wrapClassName() {
      let _class = `p-drawer p-drawer-${this.getThemeSize()}`;
      let { showFooter, className, hasFooter } = this.modalConfig;
      if (className) {
        _class = `${_class} ${className}`;
      }

      // 是不是有footer,取决于弹框配置和表单配置
      let _noFooter = false;
      if (typeof showFooter !== "undefined" && !showFooter) {
        _noFooter = true;
      }

      if (typeof hasFooter !== "undefined" && hasFooter) {
        _noFooter = false;
      }

      if (_noFooter) {
        _class = `${_class} no-footer`;
      }

      if (this.isModalContainer) {
        _class = `${_class} ant-full-drawer-custom-set-container`;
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
