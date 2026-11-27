<template>
  <div>
    <json-viewer
      :value="logDetail.compareResultJson || {}"
      copyable
      boxed
      :preview-mode="true"
    ></json-viewer>
  </div>
</template>

<script>
import JsonViewer from "vue-json-viewer";

export default {
  name: "LogDetail",
  props: {
    logDetail: Object,
  },
  components: {
    JsonViewer,
  },
  data() {
    return {};
  },
  created() {},
  methods: {},
};
</script>

<style lang="less" scoped>
/deep/.jv-container .jv-code.open {
  max-height: 700px !important;
  overflow: auto;
}
/deep/.cell_stayle {
  vertical-align: top;
}
</style>
