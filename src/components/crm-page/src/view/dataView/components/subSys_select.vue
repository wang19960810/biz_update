<!--
 * @Autor: yzr
 * @Date: 2022-08-23 16:28:11
 * @LastEditors: lei.chen lei.chen@biz-united.com.cn
 * @LastEditTime: 2023-10-07 09:57:51
 * @Description: 子系统选择框
-->
<template>
  <el-select
    v-model="sysCode"
    placeholder="请选择来源子系统"
    v-bind="$attrs"
    @change="onChange"
    class="subSys"
  >
    <el-option
      v-for="(item, index) in sysList"
      :key="index"
      :label="item"
      :value="item"
    ></el-option>
  </el-select>
</template>

<script>
import { request } from "crm-base";

export default {
  data() {
    return {
      sysCode: "crm-mdm",
      sysList: [],
    };
  },
  props: {
    value: null,
  },
  watch: {
    value: {
      deep: true,
      immediate: true,
      handler(val) {
        this.sysCode = val;
      },
    },
  },
  created() {
    this.getCRMSys();
  },
  methods: {
    // 获取当前已上线系统
    getCRMSys() {
      request.get("/crm-mdm/v1/errorlog/errorlog/findCRMSystem").then((res) => {
        if (!res.success) return;
        this.sysList = res.result;
      });
    },

    onChange(v) {
      this.$parent.$parent.requestUrl = `/${v}/v1/europa/europaInfos/findByConditions`;
      this.$parent.$parent.moduleCode = v;
      this.$emit("change", v);
    },
  },
};
</script>

<style lang="less" scoped>
.subSys {
  width: 100%;
}
</style>
