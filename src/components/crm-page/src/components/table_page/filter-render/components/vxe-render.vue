<!--
 * @Author: NeveSto
 * @Date: 2022-07-25 17:32:41
 * @LastEditors: cuikj kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-06-28 18:56:40
 * @Description: 
-->
<template>
  <div class="my-filter-complex">
    <vxe-form
      :data="option.data"
      :titleWidth="100"
      :rules="rules"
      :key="formKey"
      ref="filterForm"
      titleAlign="left"
      :size="getThemeSize()"
      @submit="confirmEvent"
      @reset="resetEvent"
    >
      <vxe-form-item
        v-for="(item, key) in renderOpts.props.filtersList"
        :key="key"
        @input="$forceUpdate()"
        :title="item.label"
        :item-render="item.render"
        v-bind="item"
      >
        <template
          v-if="['ElInput', 'ElSelect'].includes(item.render.type)"
          #default="params"
        >
          <el-input
            v-model="params.data[params.item.field]"
            v-bind="params.item.itemRender.props || {}"
            v-if="item.render.type == 'ElInput'"
            @paste.native="
              (event) => {
                if (typeof renderOpts.props.paste === 'function') {
                  const value = renderOpts.props.paste(
                    event,
                    params.item.itemRender,
                    params.data[params.item.field]
                  );
                  if (value) setPasteField(params.item.field, value);
                }
              }
            "
          />
          <el-select
            v-else
            v-model="params.data[params.item.field]"
            :placeholder="item.render.props.placeholder"
            :multiple="item.render.props.multiple"
            :clearable="item.render.props.clearable"
            :filterMethod="item.render.props.filterMethod"
            :popperClass="item.render.props.popperClass"
            :remote="item.render.props.remote"
            :size="item.render.props.size"
            :disabled="item.render.props.disabled"
            :filterable="item.render.props.filterable"
            :multipleLimit="item.render.props.multipleLimit"
            :valueKey="item.render.props.valueKey"
          >
            <el-option
              v-for="item in item.render.options"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            >
            </el-option>
          </el-select>
        </template>
        <template v-if="item.render.type === 'customSearch'">
          <component
            :is="item.render.typeName"
            :ref="item.render.field"
            :formData="option.data"
            :value="option.data[item.render.field]"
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
            @input="
              (value, label, extra) =>
                getValue(item.render.props.field, value, label, extra)
            "
            @change="
              (value, label, extra) =>
                getValue(item.render.props.field, value, label, extra)
            "
          />
        </template>
      </vxe-form-item>
      <vxe-form-item
        align="right"
        :span="24"
        :item-render="{
          name: 'ElButtons',
          children: [
            {
              content: '查询',
              props: {
                type: 'primary',
                nativeType: 'submit',
                icon: 'el-icon-search',
                size: getThemeSize(),
              },
            },
            {
              content: '重置',
              props: {
                nativeType: 'reset',
                icon: 'el-icon-refresh',
                size: getThemeSize(),
              },
            },
          ],
        }"
      ></vxe-form-item>
    </vxe-form>
  </div>
</template>

<script>
import FormSelectTreeNew from "../../../form/components/form_select_tree_new.vue";
export default {
  components: {
    FormSelectTreeNew,
  },
  inject: ["getThemeSize"],
  name: "vxeFormFilterRender",
  props: {
    params: Object,
    renderOpts: Object,
  },
  watch: {
    renderOpts: {
      deep: true,
      immediate: true,
      handler(v) {
        const { props } = v;
        const { formRule, filtersList } = props || {};
        let _rules = {};
        let _fields =
          filtersList && filtersList.length
            ? filtersList.map((item) => item.field)
            : [];
        if (formRule) {
          for (let key in formRule) {
            if (_fields.includes(key)) {
              _rules[key] = formRule[key];
            }
          }
        }

        if (this.$refs.filterForm) {
          this.$refs.filterForm.clearValidate();
        }

        this.rules = _rules;
      },
    },
    "params.columnIndex": {
      deep: true,
      handler(newVal, oldVal) {
        // 解决列筛选频繁切换时vxeform渲染bug
        if (newVal !== oldVal) {
          this.formKey += 1;
        } else {
          this.formKey = 0;
        }
      },
    },
  },
  data() {
    return {
      column: null,
      option: null,
      rules: {},
      defaultFilter: {},
      formKey: 0,
    };
  },
  created() {
    this.load();
  },
  methods: {
    setPasteField(field, value) {
      if (this.option && field) {
        this.option.data[field] = value;
      }
    },
    load() {
      const { column } = this.params;
      const option = column.filters[0];
      this.column = column;
      this.option = option;
      this.defaultFilter = option.data;
    },
    changeOptionEvent() {
      const { params, option } = this;
      const { $panel } = params;
      const isNotEmpty = !!Object.values(option.data).filter((e) => e).length;
      $panel.changeOption(null, isNotEmpty, option);
    },
    async confirmEvent() {
      const { $panel, column } = this.params;
      const { getFilterEvent } = this.renderOpts.props;

      let _error = await this.$refs.filterForm.validate();
      if (_error) return;

      let flag = false;
      for (let k in this.defaultFilter) {
        if (k.indexOf(`${column.property}_`) == 0) {
          if (this.defaultFilter[k]) {
            flag = true;
          }
        }
      }
      $panel.changeOption(null, flag, this.option);
      getFilterEvent(this.option.data);
      $panel.confirmFilter();
    },
    updateStatus() {},
    resetEvent() {
      const { column, $panel } = this.params;
      const { getFilterEvent, defaultFormData } = this.renderOpts.props;
      for (let k in this.defaultFilter) {
        if (k.indexOf(`${column.property}_`) == 0) {
          this.defaultFilter[k] = undefined;
          // 还原默认值
          if (defaultFormData[k]) {
            this.defaultFilter[k] = defaultFormData[k];
          }
          getFilterEvent(this.defaultFilter, true);
        }
      }
      // $panel.resetFilter(this.defaultFilter);
    },
  },
};
</script>

<style scoped>
.my-fc-name {
  margin-top: 5px;
}
.my-filter-complex {
  width: 260px;
  padding: 5px 15px 10px 15px;
}
.my-filter-complex .my-fc-footer {
  margin-top: 5px;
  text-align: right;
}
</style>
