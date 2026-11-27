<template>
  <div>
    <a-tree-select
      show-search
      class="colorStyle"
      style="width: 100%"
      :value="treeValue"
      :dropdown-style="{ maxHeight: '400px', overflow: 'auto' }"
      :placeholder="props.placeholder || placeholder"
      :disabled="disabled"
      allow-clear
      :multiple="multiple"
      :tree-default-expand-all="expandAll"
      :treeData="treeData"
      :replaceFields="props"
      :getPopupContainer="getPopupContainer"
      @change="onChange"
      :notFoundContent="loading ? '加载中...' : '无数据'"
      @focus="onFocus"
      treeNodeFilterProp="title"
      :dropdownStyle="dropdownStyle"
      :load-data="loadData ? onLoadData : null"
    ></a-tree-select>
  </div>
</template>

<script>
import { request } from "crm-base";
import { isEmpty } from "../tools/init";

export default {
  props: {
    value: String,
    restful: String,
    restType: {
      type: String,
      default() {
        return "post";
      },
    },
    restfulParams: Object,
    remoteParams: String,
    placeholder: String,
    loadData: {
      type: Boolean,
      default() {
        return false;
      },
    },
    disabled: {
      type: Boolean,
      default() {
        return false;
      },
    },
    refresh: {
      type: Boolean,
      default() {
        return false;
      },
    },
    headers: Object,
    multiple: {
      type: Boolean,
      default() {
        return false;
      },
    },
    dropdownStyle: {
      type: Object,
      default() {
        return {
          zIndex: "2004",
        };
      },
    }, //下拉菜单的样式
    getPopupContainer: Function,
    props: {
      type: Object,
      default() {
        return {
          children: "children",
          title: "title",
          key: "key",
          value: "value",
        };
      },
    },
  },
  data() {
    return {
      expandAll: false,
      treeValue: null,
      treeData: [],
      loading: false,
    };
  },
  watch: {
    value: {
      immediate: true,
      handler(val) {
        if (this.multiple) {
          const valueArr = (val || "").split(",").filter((a) => a);
          this.setValue(valueArr);
        } else {
          this.setValue(val || undefined);
        }
        if (!this.restful) return;
        if (val && isEmpty(this.treeData)) {
          this.getTreeData({});
        }
      },
    },
  },
  methods: {
    setValue(value) {
      this.treeValue = value;
    },
    onChange(value, label, extra) {
      this.treeValue = value;
      this.$emit(
        "input",
        this.multiple ? this.treeValue.join(",") : this.treeValue
      );
      this.$emit(
        "change",
        this.multiple ? this.treeValue.join(",") : this.treeValue,
        label,
        extra
      );
      this.$emit("cpsChange", value, label, extra);
      this.$emit("getCustomData", value, label, this);
    },
    onFocus() {
      if (!this.restful) return;
      if (isEmpty(this.treeData) || this.refresh) {
        this.getTreeData({});
      }
    },
    onSearch(value) {
      return false;
    },
    // 获取数据
    getTreeData(searchParams) {
      this.loading = true;
      request[this.restType](
        this.restful,
        { ...this.restfulParams, ...searchParams },
        { headers: this.headers }
      )
        .then((res) => {
          if (res.success) {
            this.treeData =
              res.result.data || res.result.records || res.result || [];
            if (this.loadData) {
              this.treeData.map((item) => {
                const data = item;
                data.isLeaf = !item.hasChild;
                return data;
              });
            }
          }
          this.loading = false;
        })
        .catch(() => {
          this.loading = false;
        });
    },
    // 异步加载节点
    onLoadData(treeNode) {
      return new Promise((resolve) => {
        request[this.restType](
          this.restful,
          {
            ...this.restfulParams,
            parentCode: treeNode.value,
          },
          { headers: this.headers }
        ).then((res) => {
          this.treeData = this.treeData.map((item) => {
            const data = item;
            data.isLeaf = !data.hasChild;
            if (data[this.props.key] === treeNode.value) {
              data[this.props.children] =
                res.result.data || res.result.records || res.result || [];
            } else {
              this.setChildNode(data, res, treeNode);
            }
            return data;
          });
          resolve();
        });
      });
    },

    // 递归遍历
    setChildNode(data, res, treeNode) {
      if (data[this.props.children] && data[this.props.children].length) {
        data[this.props.children].map((chilItem) => {
          const childData = chilItem;
          if (childData[this.props.key] === treeNode.value) {
            childData.isLeaf = !childData.hasChild;
            childData[this.props.children] =
              res.result.data || res.result.records || res.result || [];
          } else {
            this.setChildNode(childData, res, treeNode);
          }
          return childData;
        });
      }
    },
  },
};
</script>
<style lang="less" scope>
.colorStyle {
  color: #606266 !important;
}
</style>
