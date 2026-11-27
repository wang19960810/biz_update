<!--
 * @Autor: yzr
 * @Date: 2021-10-19 13:50:38
 * @LastEditors: yzr
 * @LastEditTime: 2022-08-17 15:16:36
 * @Description: 
-->
<template>
  <div class="list-box">
    <div class="main left home">
      <MenuPage @changeParentCode="changeParentCode" />
    </div>
    <div class="main right home">
      <TablePage
        :parentCode="parentCode"
        :functionPermission="functionPermission"
        @getSelectedModule="getSelectedModule"
      />
    </div>
  </div>
</template>

<script>
import TablePage from "./table";
import MenuPage from "./menu";

export default {
  name: "List",
  components: {
    TablePage,
    MenuPage,
  },
  data() {
    return {
      parentCode: "",
      functionPermission: "",
      activeName: "page",
      selectModule: {
        parentCode: "",
        functionPermission: "",
      }
    };
  },
  created() {},
  methods: {
    changeParentCode(val) {
      this.parentCode = val.parentCode;
      this.functionPermission = val.functionPermission;
    },
    getSelectedModule(val) {
      console.log(val)
      this.selectedModule = {
        parentCode: val.parentCode,
        functionCode: val.functionCode,
      }
    },
  },
};
</script>

<style lang="less" scoped>
.list-box {
  display: flex;
  .main {
    width: 50%;
    // height: 600px;
  }
  .left {
    padding-right: 20px;
  }
  .right {
    padding-left: 20px;
    .table {
      height: 600px;
    }
  }
}
</style>
