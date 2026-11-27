<template>
  <el-checkbox
    :style='customStyle'
    v-model='model'
    :true-label='trueLabel'
    :false-label='falseLabel'
  >
    {{placeholder}}
  </el-checkbox>
</template>

<script>
export default {
  props: {
    value: {
      default() {
        return "N";
      },
    },
    placeholder: String,
    trueLabel: {
      default() {
        return "Y";
      },
    },
    falseLabel: {
      default() {
        return "N";
      },
    },
    customStyle: {
      default() {
        return {
          "margin-left": "10px",
        };
      },
    },
  },
  computed: {
    model: {
      get() {
        return this.value;
      },
      set(v) {
        this.$emit("input", v);
      },
    },
  },
};
</script>