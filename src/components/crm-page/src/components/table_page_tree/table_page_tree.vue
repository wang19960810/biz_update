<template>
  <div :class="`page-tree-container page-tree-container-${getThemeSize()}`">
    <div class="fix-container">
      <div class="title-container">
        <el-button
          v-if="treeDeputy.fold"
          :icon="triggerIcon"
          @click="trigger"
          type="text"
        />
        <span
          v-if="treeDeputy.title"
          :class="!show ? 'title title-fold' : 'title'"
          >{{ title }}</span
        >
        <el-button
          v-if="treeDeputy.refresh"
          icon="el-icon-refresh"
          type="text"
          @click="reset"
          :loading="resetLoading"
          :hidden="!show"
        />
      </div>
      <div
        :hidden="!show"
        v-if="treeDeputy.search"
        :class="
          treeDeputy.title
            ? 'search-container search-container-title'
            : 'search-container'
        "
      >
        <el-input
          :placeholder="placeholder"
          v-model="filterText"
          :size="getThemeSize()"
          clearable
          @change="inputChange"
          @clear="getTreeList('reset')"
          @keyup.enter.native="getTreeList('search')"
        >
          <span
            slot="suffix"
            class="el-icon-search searchIcon"
            @click="getTreeList('search')"
          ></span>
        </el-input>
      </div>
    </div>
    <el-scrollbar
      wrap-class="tree-scrollbar"
      class="tree-style"
      :native="false"
      view-class="tree-scrollr-container"
      :noresize="false"
      tag="div"
      ref="scrollWrapRef"
    >
      <div class="grid-content" :hidden="!show" ref="elTree">
        <div :hidden="!isNode">
          <!-- :default-expanded-keys="defaultExpandedKeys" -->
          <el-tree
            :class="`filter-tree filter-tree-${getThemeSize()}`"
            :data="treeData"
            :props="defaultProps"
            :load="loadNode"
            :lazy="lazy"
            :indent="8"
            :check-strictly="strictly"
            :current-node-key="currentNodeKey"
            :default-expand-all="false"
            :expand-on-click-node="expandOnClickNode"
            :check-on-click-node="checkOnLineClickNode"
            node-key="id"
            ref="tree"
            @check-change="multiplechoiceChange"
            @node-click="handleCheckChange"
            :show-checkbox="multiplechoice"
            highlight-current
          >
            <span class="el-tree-node__label" slot-scope="{ node }">
              <el-tooltip
                :disabled="calWordWidth(node.label)"
                class="item"
                effect="dark"
                :content="node.label"
                placement="right"
              >
                <div class="tree_label_text">{{ node.label }}</div>
              </el-tooltip>
            </span>
          </el-tree>
        </div>
        <div :hidden="isNode">
          <!-- :default-expanded-keys="defaultExpandedKeys" -->
          <el-tree
            class="filter-tree"
            :data="treeData"
            :props="defaultProps"
            highlight-current
            :load="loadNode"
            :default-expand-all="true"
            :expand-on-click-node="expandOnClickNode"
            :check-on-click-node="checkOnLineClickNode"
            node-key="id"
            :indent="8"
            :check-strictly="strictly"
            ref="searchTree"
            :current-node-key="currentNodeKey"
            @check-change="multiplechoiceChange"
            @node-click="handleCheckChange"
            :show-checkbox="multiplechoice"
          >
            <span class="el-tree-node__label" slot-scope="{ node }">
              <el-tooltip
                :disabled="calWordWidth(node.label)"
                class="item"
                effect="dark"
                :content="node.label"
                placement="right"
              >
                <div class="tree_label_text">{{ node.label }}</div>
              </el-tooltip>
            </span>
          </el-tree>
        </div>
      </div>
      <template v-if="isPage">
        <div
          v-show="treeNextPageLoading"
          :hidden="!show"
          class="tree-next-page"
        >
          <el-button v-loading="treeNextPageLoading" size="mini"
            >加载中</el-button
          >
        </div>
      </template>
    </el-scrollbar>
  </div>
</template>

<script>
// 一下模块暂时未编写
import { request } from "crm-base";
import { debounce } from "lodash";
export default {
  inject: ["getThemeSize"],
  props: {
    value: String,
    restful: String,
    isPage: {
      type: Boolean,
      default: false,
    }, //tree是否分页
    strictly: {
      //是否遵循父子不互相关联
      type: Boolean,
      default: false,
    },
    multiplechoice: Boolean, // 是否显示checkbox
    checkOnLineClickNode: {
      type: Boolean,
      default: false,
    }, // 是否点击行选中checkout
    expandOnClickNode: {
      type: Boolean,
      default: false,
    }, // 点击行是否展示子节点
    title: String,
    defaultExpandedKeys: Array, // 设置默认展开和默认选中的节点
    restfulParams: Object,
    selectTreeArr: Array, // 已选择的节点
    lazy: {
      type: Boolean,
      default: true,
    },
    defaultCheck: {
      type: Boolean,
      default: false, // 是否默认选择第一个
    },
    placeholder: {
      type: String,
      default: "请输入组织名称/编码",
    },
    defaultProps: {
      type: Object,
      default() {
        return {
          children: "children",
          label: "name",
          value: "code",
          isLeaf: "isLeaf",
        };
      },
    },
    treeDeputy: {
      type: Object,
      default() {
        return {
          fold: true, //折叠
          title: true, //标题
          search: true, //搜索
          refresh: true, //刷新
        };
      },
    },
    searchName: {
      type: String,
      default: "name", // 搜索用key
    },
  },
  watch: {
    treeData(v) {
      if (!v) return;
      let list = [];
      if (this.searchSelectTree.length) {
        list = this.getReset(
          this.noSearchSelectTree,
          this.searchSelectTree,
          "id"
        );
      } else {
        list = this.noSearchSelectTree;
      }
      if (list.length) {
        let ids = list.map((item) => {
          if (item.id && item.id !== "") {
            return item.id;
          }
        });
        if (v.length) {
          this.$refs[this.isNode ? "tree" : "searchTree"].setCheckedKeys(ids);
          this.$emit("multiselect", list);
        }
      }
    },
  },
  data() {
    return {
      filterText: "",
      treeData: [],
      treePage: 1,
      treeSize: 50,
      treePageTotal: 0, // 总页数
      treeNextPageLoading: false, // 加载状态
      showTreeButton: true,
      codes: "",
      defaultExpandAll: false,
      showTree: true,
      searchDebounce: null,
      isNode: true,
      show: true,
      resetLoading: false, // 是否第一次加载
      triggerIcon: "el-icon-d-arrow-left",
      treeSelcetion: [], // 复选框选择查询出来的子节点
      noSearchSelectTree: this.selectTreeArr || [], //  未搜索选中的节点
      searchSelectTree: [], // 搜索选中的节点
      currentNodeKey: "",
    };
  },
  created() {
    this.getTreeList();
  },
  mounted() {
    if (this.isPage) {
      this.$refs.scrollWrapRef.wrap.addEventListener(
        "scroll",
        debounce(this.scrollWrap, 500)
      );
    }
  },
  methods: {
    scrollWrap() {
      let currentHeight = this.$refs.scrollWrapRef.wrap.scrollTop;
      let calcHeight =
        this.$refs.scrollWrapRef.wrap.scrollHeight -
        this.$refs.scrollWrapRef.wrap.clientHeight;
      if (currentHeight == calcHeight) {
        this.nextTreePage();
      }
    },
    // 下一页
    nextTreePage() {
      if (this.treePage == this.treePageTotal) {
        return;
      }
      this.treePage = this.treePage + 1;
      this.getTreeList();
    },
    // 计算文字长度
    calWordWidth(word) {
      const con = document.createElement("canvas").getContext("2d");
      con.font =
        "700 12px Helvetica Neue, Helvetica, PingFang SC, Hiragino Sans GB, Microsoft YaHei, SimSun, sans-serif"; // 自己需要的字体什么的
      // 生成宽度查询函数
      const strlen = (str) => con.measureText(str).width;
      return strlen(word) < this.$refs.elTree.clientWidth - 50;
    },
    reset() {
      this.$emit("change", "", "");
      this.resetLoading = true;
      this.treeData = [];
    },
    inputChange(e) {
      if (!e) {
        this.$emit("change", "", "");
        this.getTreeList("reset");
      }
    },
    getTreeList(type) {
      if (type === "reset") {
        this.filterText = "";
      }
      if (type === "search" || type === "reset") {
        this.treePage = 1;
        this.treeData = [];
      }
      let obj = {};
      if (this.isPage) {
        obj = {
          page: this.treePage,
          size: this.treeSize,
        };
        this.treeNextPageLoading = this.isPage ? true : false;
      }
      const data = {
        [this.searchName]: this.filterText.replace(/(^\s*)|(\s*$)/g, ""),
        ...this.restfulParams,
        ...obj,
      };
      request.get(this.restful, data).then((res) => {
        if (res.success) {
          if (this.isPage) {
            this.treePageTotal = res.result.pages;
            if (this.treePageTotal == this.treePage || !this.treePageTotal) {
              this.treeNextPageLoading = false;
            }
            this.treeData = [...this.treeData, ...res.result.records];
          } else {
            if (res.result && Array.isArray(res.result)) {
              this.treeData = res.result;
            } else if (res.result && res.result.records) {
              this.treeData = res.result.records || [];
            } else {
              this.treeData = [];
            }
          }
          this.treeData.map((v) => {
            const item = v;
            item.isLeaf = !item.hasChild;
            return item;
          });
          if (this.filterText !== "") {
            this.isNode = false;
          } else {
            this.isNode = true;
          }

          if (this.defaultCheck && this.treeData.length) {
            const selectData = this.treeData.find(
              (item) => item.enableStatus !== "003"
            );
            this.currentNodeKey = selectData ? selectData.id : "";
            this.$emit(
              "change",
              selectData[this.defaultProps.value],
              selectData[this.defaultProps.label]
            );
            this.$nextTick(() => {
              this.$refs.tree.setCurrentKey(this.currentNodeKey);
            });
          }
        }
        this.resetLoading = false;
      });
    },
    loadNode(node, resolve) {
      if (node.data.hasChild) {
        request
          .get(this.restful, {
            parentCode: node.data.code,
          })
          .then((res) => {
            if (res.success) {
              const data = res.result.records || res.result || [];
              data.map((v) => {
                const item = v;
                item.isLeaf = !item.hasChild;
                return item;
              });
              resolve(data);
            }
          });
      } else {
        return resolve([]);
      }
    },
    // 控制左边的树显示隐藏
    trigger() {
      this.show = !this.show;
      this.showTreeButton = !this.showTreeButton;
      if (this.show) {
        this.triggerIcon = "el-icon-d-arrow-left";
      } else {
        this.triggerIcon = "el-icon-d-arrow-right";
      }
      this.$emit("trigger", this.show);
    },
    // 点复选框选择
    multiplechoiceChange(data) {
      let selection = this.isNode
        ? this.$refs.tree.getCheckedNodes()
        : this.$refs.searchTree.getCheckedNodes();
      // isNode 是否搜索
      if (this.isNode) {
        this.noSearchSelectTree = selection;
      } else {
        this.searchSelectTree = selection;
      }
      let list = [];
      if (this.searchSelectTree.length) {
        list = this.getReset(
          this.noSearchSelectTree,
          this.searchSelectTree,
          "id"
        );
      } else {
        list = this.noSearchSelectTree;
      }
      this.$emit("multiselect", list);
    },
    // 判断去重
    getReset(list1, list2, key) {
      const list = JSON.parse(JSON.stringify(list2));
      list1.forEach((v1) => {
        let notRepeat = true;
        const rowData = v1;
        for (const v2 in list2) {
          if (v1[key] === list2[v2][key]) {
            notRepeat = true;
            return false;
          }
        }
        if (notRepeat) {
          list.push(rowData);
        }
        return rowData;
      });
      return list;
    },
    // 点行选择
    handleCheckChange(data) {
      // 点击行是否选中checkbox
      if (this.checkOnLineClickNode) {
        // 获取节点ID
        let ids = this.isNode
          ? this.$refs.tree.getCheckedKeys()
          : this.$refs.searchTree.getCheckedKeys();
        console.log("选中了IDS", ids);
        if (ids.length && ids.includes(data.id)) {
          //再次点击行则取消选中数据
          let removeIds = ids.filter((item) => data.id !== item);
          this.$refs[this.isNode ? "tree" : "searchTree"].setCheckedKeys([
            ...removeIds,
          ]);
        } else {
          //第一次点击选中数据
          this.$refs[this.isNode ? "tree" : "searchTree"].setCheckedKeys([
            ...ids,
            data.id,
          ]);
        }
      } else {
        this.codes = data[this.defaultProps.value];
        this.$emit("change", this.codes, data[this.defaultProps.label], data);
      }
    },
  },
};
</script>
