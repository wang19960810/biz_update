<template>
  <div :class="`page-container page-container-${getThemeSize()}`">
    <el-row>
      <el-col :span="treeSpan" class="tree-container">
        <TablePageTree
          :title="title"
          style="paddingright: 10px"
          :placeholder="placeholder"
          :restful="restful"
          :isPage="isPage"
          @trigger="trigger"
          @change="treeChange"
          :defaultProps="defaultProps"
          :defaultCheck="defaultCheck"
          :searchName="searchName"
          ref="tableTree"
        />
      </el-col>
      <el-col :span="contentSpan">
        <el-scrollbar
          wrap-class="tree-scrollbar"
          class="tree-style"
          :native="false"
          view-class="tree-scrollr-container"
          :noresize="false"
          tag="div"
        >
          <component
            :is="treeTable"
            class="table-container"
            :treeCode="treeCode"
            :treeName="treeName"
            :treeSelectData="treeSelectData"
            ref="table"
            @resetTrees="reset"
          />
        </el-scrollbar>
      </el-col>
    </el-row>
  </div>
</template>

<script>
import TablePageTree from "../table_page_tree";

export default {
  inject: ["getThemeSize"],
  name: "tablePageTreeBase",
  components: {
    TablePageTree,
  },
  created() {},
  computed: {},
  methods: {
    treeChange(code, name, obj) {
      this.treeCode = code;
      this.treeName = name;
      this.treeSelectData = obj;
      if (code === "") {
        let { europaInfoCode, sort, ...other } = this.$refs.table.params;
        this.$refs.table.params = { europaInfoCode, sort };
        this.reset();
      }
      this.$refs.table.tablePage.currentPage = 1;
    },
    // 重置
    reset() {
      if (this.treeCode === "") {
        this.$refs.table.getList();
      }
      this.treeCode = "";
      this.treeName = "";
      this.treeSelectData = {};
      this.$refs.tableTree.getTreeList("reset");
    },
    trigger(show) {
      if (show) {
        this.treeSpan = 4;
        this.contentSpan = 20;
      } else {
        this.treeSpan = 1;
        this.contentSpan = 23;
      }
    },
  },

  data() {
    return {
      treeCode: "",
      treeName: "",
      treeSelectData: {},
      treeSpan: 4,
      contentSpan: 20,
      treeTable: "TablePage",
      placeholder: "请输入",
      title: "",
      restful: "",
      isPage: false, //是否分页
      defaultProps: {
        children: "children",
        label: "name",
        value: "code",
        isLeaf: "isLeaf",
      },
      defaultCheck: false, // 默认选择树第一节点
      searchName: "name", // 默认筛选key
    };
  },
};
</script>
