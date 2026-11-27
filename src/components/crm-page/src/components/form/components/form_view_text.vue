<!--
 * @Autor: yzr
 * @Date: 2022-07-26 14:23:42
 * @LastEditors: yzr
 * @LastEditTime: 2023-03-07 17:59:14
 * @Description: 
-->
<template>
  <el-input
    disabled
    v-model='value'
    :placeholder='placeholder'
  ></el-input>
</template>

<script>
export default {
  name: "form-text-view",
  props: {
    value: String,
    placeholder: String,
  },
}
</script>