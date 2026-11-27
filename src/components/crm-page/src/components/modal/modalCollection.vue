<!--
 * @Author: lei.chen lei.chen@biz-united.com.cn
 * @Date: 2023-08-25 21:57:58
 * @LastEditors: lei.chen
 * @LastEditTime: 2023-11-22 15:11:45
 * @Description: 
-->
<template>
  <component
    :is="modalConfig.type"
    @onClose="closeModal"
    @onOk="onOk"
    :modalConfig="modalConfig"
  >
    <slot></slot>
  </component>
</template>

<script>
import { Modal, Drawer, Full, EmptyDrawer } from "./components";

export default {
  inject: ["feature"],
  components: {
    Modal,
    Drawer,
    Full,
    EmptyDrawer,
  },
  watch: {
    modalConfig: {
      immediate: true,
      handler(config, _config) {
        if (config && _config && config.visible !== _config.visible) {
          this.setModalContainerScroll(config);
        }
      },
    },
  },
  props: {
    modalConfig: {
      type: Object,
      default: () => ({
        type: "Modal",
        title: "标题",
        visible: false,
        width: "50%",
      }),
    },
  },
  methods: {
    // 设置容器是否可以滚动
    setModalContainerScroll(config) {
      let { isModalContainer } = this.feature;
      if (!isModalContainer) return;
      let parent = document.getElementById("container").parentNode;
      if (!parent) return;
      if (config.visible) {
        parent.style = "overflow:hidden;";
      } else {
        parent.style = "";
      }
    },
    closeModal() {
      this.$emit("onClose");
    },
    onOk() {
      this.$emit("onOk");
    },
  },
};
</script>

<style></style>
