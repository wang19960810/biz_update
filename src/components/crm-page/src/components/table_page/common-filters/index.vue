<template>
  <Modal
    :modalConfig="modalConfig"
    @onClose="onClose"
    @cancel="onCancel"
    :class="`common-filters size-${getThemeSize()}`"
  >
    <div class="common-filters-close" @click="onClose">
      <i class="el-icon-close"></i>
    </div>
    <vxe-form
      :data="formData"
      :rules="formRule"
      ref="formRef"
      :size="getThemeSize()"
      v-loading="loading"
      :validConfig="{ showMessage: false, autoPos: false }"
      :collapse-status="false"
    >
      <vxe-form-item :span="24">
        <template #default="{ data }">
          <p class="title">筛选配置</p>
        </template>
      </vxe-form-item>
      <vxe-form-item :span="6">
        <template #default="{ data }">
          <el-select
            v-model="active"
            :size="getThemeSize()"
            clearable
            :popper-append-to-body="false"
            @change="onChange"
            placeholder="新增常用筛选"
            popper-class="common-filters-select"
          >
            <el-option
              v-for="(item, index) in screenList"
              :key="index"
              :value="item.value"
              :label="item.label"
              class="common-filters-select-item"
            >
              <div>
                <span>{{ item.label }}</span>
                <span @click.stop.prevent="onDelete(item.id)"
                  ><b-icon type="iconguanbi"
                /></span>
              </div>
            </el-option>
            <el-option :key="-1" label="新增常用筛选" :value="`add`">
              <div
                :class="`${
                  screenList && screenList.length > 0 ? 'select-has-item' : ''
                }`"
              >
                <a-icon type="plus-square"></a-icon><span>新增常用筛选</span>
              </div>
            </el-option>
          </el-select>
        </template>
      </vxe-form-item>
      <vxe-form-item :span="6">
        <template #default="{ data }">
          <el-switch
            v-model="filterForm.isDefault"
            inactive-text="是否默认"
            :class="`size-${getThemeSize()}`"
          >
          </el-switch>
        </template>
      </vxe-form-item>
      <vxe-form-item :span="6" :visible-method="onVisible">
        <template #default="{ data }">
          <el-input
            :size="getThemeSize()"
            v-model="filterForm.screenButtonName"
            :disabled="view"
            placeholder="请输入常用筛选名称"
          ></el-input>
        </template>
      </vxe-form-item>
      <vxe-form-item :span="24">
        <template #default="{ data }">
          <p class="title">筛选条件</p>
        </template>
      </vxe-form-item>
      <vxe-form-item
        v-for="(item, key) in data"
        :key="`${key}:${formData[item.field]}`"
        v-bind="item"
        :span="6"
        @input="$forceUpdate()"
        :title="item.label"
        :item-render="item.render"
      >
        <template v-if="item.render.type === 'ElInput'" #default="params">
          <el-input
            v-model="params.data[params.item.field]"
            v-bind="params.item.itemRender.props || {}"
            @paste.native="
              (event) => {
                const value = paste(
                  event,
                  params.item.itemRender,
                  params.data[params.item.field]
                );
                if (value) setPasteField(params.item.field, value);
              }
            "
          />
        </template>
        <template v-if="item.render.type === 'customSearch' && _components">
          <component
            :size="getThemeSize()"
            :is="_components[item.render.typeName]"
            :ref="item.render.field"
            :formData="formData"
            v-bind="item.render.props || {}"
            :value="formData[item.render.field]"
            @change="(val) => onChangeF(val, item)"
          />
        </template>
        <template v-if="item.render.type === 'FormSelectTreeNew'">
          <FormSelectTreeNew
            :loadData="item.render.props.loadData"
            :restful="item.render.props.restful"
            :restType="item.render.props.restType"
            :restfulParams="item.render.props.restfulParams"
            :remoteParams="item.render.props.remoteParams"
            :placeholder="item.render.props.placeholder"
            :disabled="item.render.props.disabled"
            :multiple="item.render.props.multiple"
            :props="item.render.props.props"
            :size="getThemeSize()"
            @input="
              (value, label, extra) =>
                $parent.getValue(item.render.props.field, value, label, extra)
            "
            @change="
              (value, label, extra) =>
                $parent.getValue(item.render.props.field, value, label, extra)
            "
          />
        </template>
      </vxe-form-item>
    </vxe-form>
    <div class="dialog-footer common-filters-footer">
      <el-button
        v-show="active && active != ''"
        @click="onSave"
        :loading="loading"
        type="primary"
        :size="getThemeSize()"
        icon="el-icon-check"
      >
        保存并查询
      </el-button>
      <el-button
        type="primary"
        @click="onSearch(false)"
        icon="el-icon-search"
        :size="getThemeSize()"
        >查询
      </el-button>
      <el-button
        @click="onReset"
        :size="getThemeSize()"
        icon="el-icon-refresh"
        plain
        >重置</el-button
      >
      <span class="common-filters-footer-close" @click="onClose">
        <span>收起</span><i class="el-icon-d-arrow-right"></i>
      </span>
    </div>
  </Modal>
</template>
<script>
import { request } from "crm-base";
import Modal from "../../modal";
import FormSelectTreeNew from "../../form/components/form_select_tree_new.vue";

export default {
  name: "CommonFilters",
  props: {
    visible: {
      default: false,
      type: Boolean,
    },
    searchList: {
      default: () => [],
      type: Array,
    },
    viewData: {
      default: null,
      type: [String, Object],
    },
    screenList: {
      default: () => [],
      type: Array,
    },
    activeCommonFilter: {
      default: null,
      type: String,
    },
    value: {
      default: () => {
        return {};
      },
      type: Object,
    },
    rules: {
      default: () => {
        return {};
      },
      type: Object,
    },
    defaultFormData: {
      default: () => {
        return {};
      },
      type: Object,
    },
    searchInvalidEvent: {
      type: Function,
    },
    paste: {
      type: Function,
    },
    emptyForm: {
      default: () => {
        return {};
      },
      type: Object,
    },
  },
  inject: ["getThemeSize"],
  components: {
    Modal,
  },
  data() {
    return {
      modalConfig: {
        visible: false,
        type: "Modal",
        width: "70%",
        height: "auto",
        modalProps: {
          closable: false,
          destroyOnClose: true,
          dialogClass: "common-filter-modal",
        },
      },
      active: "",
      data: [], // 搜索条件数据
      filters: [], // 常用筛选数据
      filterForm: {
        isDefault: false,
        screenButtonCode: "",
        screenButtonName: "",
      },
      loading: false,
      view: true, // 是否查看常用筛选
      viewCode: null,
      formData: {}, // 表单数据
      formRule: {}, // 表单校验规则
      selfEmptyForm: {},
      _components: null,
      onkeydown: false,
    };
  },
  watch: {
    visible: {
      deep: true,
      immediate: true,
      handler(val) {
        this.modalConfig.visible = val;
      },
    },
    searchList: {
      deep: true,
      immediate: true,
      handler(val) {
        this.data =
          val &&
          val.map((v, i) => {
            return {
              ...v,
              folding: false,
            };
          });
        setTimeout(() => {
          val &&
            val.map((v) => {
              this.$set(this.formData, v.field, this.formData[v.field] || "");
            });
        }, 500);
      },
    },
    screenList: {
      deep: true,
      immediate: true,
      handler(val, oldV) {
        if (val && oldV) {
          const oldIds = oldV.map((v) => v.id) || [];
          if (val.length > oldV.length && oldIds.length) {
            const newData = val.filter((v) => !oldIds.includes(v.id));
            if (newData && newData.length) {
              this.active = newData[0].value;
              this.onChange(this.active);
            }
          } else if (val.length < oldV.length) {
            const temp = val.filter((v) => v.value == this.active);
            if (!temp || temp.length == 0) {
              this.active = "";
              this.$emit("update:activeCommonFilter", "");
              this.onChange(this.active);
            }
          }
        }
      },
    },
    activeCommonFilter: {
      deep: true,
      immediate: true,
      handler(val) {
        this.active = val;
        this.onChange(this.active);
      },
    },
    viewData: {
      deep: true,
      immediate: true,
      handler(val) {
        if (val) {
          const { parentCode, functionCode } = val;
          if (parentCode && functionCode) {
            this.viewCode = `${parentCode}@${functionCode}`;
          }
        }
      },
    },
    value: {
      deep: true,
      immediate: true,
      handler(v) {
        if (v) {
          this.$set(this, "formData", {
            ...v,
          });
        }
      },
    },
    rules: {
      deep: true,
      immediate: true,
      handler(v) {
        if (v) {
          this.$set(this, "formRule", {
            ...v,
          });
        }
      },
    },
  },
  methods: {
    setPasteField(field, value) {
      if (field) {
        this.formData[field] = value;
      }
    },
    onCancel() {
      this.modalConfig.visible = false;
      this.$emit("update:visible", false);
    },
    onClose() {
      this.modalConfig.visible = false;
      this.$emit("commonEvent", "set", this.formData, false);
      this.$emit("update:visible", false);
    },
    async onSearch(code) {
      if (this.searchInvalidEvent) {
        const _error = await this.searchInvalidEvent(this.$refs.formRef);
        if (_error) return;
      }
      this.modalConfig.visible = false;
      this.$emit("update:visible", false);
      this.$emit("commonEvent", "search", this.formData, code);
    },
    onReset() {
      this.active = "";
      this.onChange("");
      this.$emit("commonEvent", "reset", false);
    },
    onChangeF(val, item) {
      if (val && typeof val === "object") {
        for (let k in val) {
          this.formData[k] = val[k];
        }
      } else {
        this.formData[item.field] = val;
      }
    },
    onChange(val) {
      this.view = !(val === "add");
      if (val && val != "add") {
        const item = this.screenList.find((v) => v.value === val);
        if (item) {
          this.filterForm = item;
          const { dataJson } = item;
          const keys = Object.keys(this.value);
          const _data = {};
          keys &&
            keys.map((v) => {
              _data[v] = "";
            });
          this.$set(this, "formData", {
            ..._data,
            ...JSON.parse(dataJson),
          });
        }
      } else {
        const formRef = (this.$refs && this.$refs.formRef) || null;
        if (formRef && formRef.reset) {
          formRef.reset();
        } else {
          for (let k in this.formData) {
            this.formData[k] = "";
          }
        }
        this.filterForm = {
          isDefault: false,
          screenButtonCode: "",
          screenButtonName: "",
        };
      }
    },
    async onSave() {
      if (!this.viewCode) return this.$message.error("缺少页面编码");
      if (!this.filterForm.screenButtonName)
        return this.$message.error("请填写筛选名称");

      if (this.searchInvalidEvent) {
        const _error = await this.searchInvalidEvent(this.$refs.formRef);
        if (_error) return;
      }

      let _params = {};
      for (let k in this.formData) {
        if (
          this.formData[k] !== null &&
          this.formData[k] !== "" &&
          this.formData[k] !== undefined
        ) {
          if (Array.isArray(this.formData[k]) && !this.formData[k].length) {
            continue;
          }
          _params[k] = this.formData[k];
        }
      }
      const params = {
        dataView: this.viewCode,
        ...this.filterForm,
        dataJson: JSON.stringify(_params),
      };
      this.$set(this, "loading", true);
      this.loading = true;
      const requestType = this.filterForm.id ? "patch" : "post";
      request[requestType]("/crm-mdm/v1/screenButton/screenButton", params)
        .then((res) => {
          if (res.success) {
            this.active = res.result ? res.result.screenButtonCode : "";
            this.$message.success("保存成功");
            this.$emit("commonEvent", "reload");
            this.onSearch(this.active);
          }
          this.loading = false;
        })
        .catch((_) => (this.loading = false));
    },
    onDelete(id) {
      if (id) {
        this.$confirm("确定删除该条常用筛选吗？", "提示", {
          confirmButtonText: "确定",
          cancelButtonText: "取消",
          type: "warning",
        }).then(() => {
          this.loading = true;
          request
            .delete(
              `/crm-mdm/v1/screenButton/screenButton/deleteBatch?ids=${[id]}`
            )
            .then((res) => {
              if (res.success) {
                this.$message.success("删除成功");
                this.$emit("commonEvent", "reload");
              }
              this.loading = false;
            })
            .catch((_) => (this.loading = false));
        });
      }
    },
    onVisible() {
      return !this.view;
    },
  },
  created() {
    this._components = this.$parent.$options.components;
    document.onkeydown = () => {
      var _key = window.event.keyCode;
      if (_key === 13 && this.visible) {
        if (!this.onkeydown) {
          this.onkeydown = true;
          setTimeout(() => {
            this.onSearch(false);
            this.onkeydown = false;
          }, 200);
        }
      }
    };
  },
};
</script>
