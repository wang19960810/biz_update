<!--
 * @Autor: yzr
 * @Date: 2022-08-23 16:28:11
 * @LastEditors: cuikj kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2023-08-31 15:18:02
 * @Description: 子系统选择框
-->
<template>
  <div class="select-flex">
    <vxe-select
      v-model="scope.row.defaultCondition"
      placeholder="请选择"
      :clearable="true"
      :multiple="scope.row.components == 'Select_StringArray' ? true : false"
      @change="
        (v) => {
          selectChange(v);
        }
      "
      @clear="clearValue"
    >
      <vxe-option
        v-for="(item, index) in dictionary"
        :key="index"
        :label="item.label"
        :value="item.value"
      ></vxe-option>
    </vxe-select>
    <el-button style="margin-left: 10px" type="text" @click.stop="showModal"
      >选择</el-button
    >
    <SelectConfig
      ref="selectModal"
      @onGetSelect="(e) => onGetSelect(e, scope)"
    />
  </div>
</template>

<script>
import { request } from "crm-base";
import { SelectConfig } from "crm-page";
export default {
  components: {
    SelectConfig,
  },
  data() {
    return {
      dictionary: [],
      checkDict: [],
    };
  },
  props: {
    scope: Object,
    formData: Object,
    defaultValueJson: Object,
  },
  watch: {
    defaultValueJson: {
      deep: true,
      immediate: true,
      handler(v) {
        if (!v) return;
        let { checkDict, dictionary } = v || {};
        this.checkDict = checkDict && checkDict.length ? checkDict : [];
        this.dictionary = dictionary && dictionary.length ? dictionary : [];
      },
    },
  },
  created() {},
  methods: {
    // 字典Modal确认
    getDiction(e, _scope) {
      request
        .get(
          `/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions?dictTypeCode=${e}`
        )
        .then((res) => {
          if (res.success && res.result.length) {
            let data = res.result.map((item) => {
              return {
                label: item.dictValue,
                value: item.dictCode,
              };
            });
            this.$set(this, "dictionary", data);
            this.$set(_scope.row.defaultValueJson, "dictionary", data);
            console.log("dictionary>>>", this.dictionary);
            this.$forceUpdate();
          }
        });
    },
    // selectConfig 确认时
    onGetSelect(val, _scope) {
      this.$set(_scope.row.defaultValueJson, "checkDict", val);
      this.checkDict = val;
      this.$set(_scope.row, "defaultCondition", "");
      this.getDiction(val[0].dictTypeCode, _scope);
    },
    // 查询条件默认为Selectl变化时
    selectChange({ value }) {
      this.$emit("data", value);
      console.log("查询条件默认为Selectl变化时>>", value);
    },
    clearValue() {
      this.$set(_scope.row, "defaultCondition", null);
      this.checkDict = [];
    },
    // 打开selectConfig 选择数据字典
    showModal() {
      if (!this.formData.sysCode)
        return this.$message.warning("请先选择子系统");
      const codes = this.formData.sysCode.toLowerCase().split("-");
      this.$refs.selectModal.openSelectModal({
        parentCode: "CRM202207261649",
        functionCode: "system_dict_list",
        data: this.checkDict,
        selectionList: this.checkDict,
        idKey: "dictTypeCode",
        paramData: {
          dictTypeModule: codes[1].toUpperCase(),
        },
        modalConfig: {
          title: "选择数据字典",
        },
      });
    },
    // 查询条件为select时，下拉数据来源
    setSelectData(row) {
      const type = row.components;
      let arr = [];
      switch (type) {
        case "Input_DateTime":
          arr = this.dateTypes;
          break;
        case "Input_Date":
          arr = this.dateTypes;
          break;
        case "Input_DateMonth":
          arr = this.dateTypes;
          break;
        case "Select_String":
          arr = this.dictionary;
          break;
        case "Select_StringArray":
          arr = this.dictionary;
          break;
      }
      return arr;
    },
  },
};
</script>

<style lang="less" scoped>
.select-flex {
  display: flex;
  align-items: center;
  justify-content: space-around;
}
</style>
