<!--
 * @Author: cuikj kaijun.cui@biz-united.com.cn
 * @Date: 2023-08-31 10:38:50
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-11-15 10:37:52
 * @Description: 
-->
<template>
  <div>
    <el-row>
      <el-col :span="24">
        <el-radio-group v-model="radio" @change="radioChange">
          <el-row
            style="width: 400px; margin-bottom: 8px"
            v-if="formConfig.configSource"
          >
            <el-col :span="6" class="customStyle">
              <el-radio :label="1">数据视图导出</el-radio>
            </el-col>
          </el-row>
          <el-row style="width: 400px; margin-bottom: 8px">
            <el-col :span="6" class="customStyle">
              <el-radio :label="3">列表字段导出</el-radio>
            </el-col>
            <el-col :span="18">
              <el-select
                v-model="functionCode"
                filterable
                placeholder="请选择导出列表"
                clearable
                @change="functionCodeChange"
                :loading="loading"
              >
                <el-option
                  v-for="item in options"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                >
                </el-option>
              </el-select>
            </el-col>
          </el-row>
          <el-row style="width: 400px">
            <el-col :span="6" class="customStyle">
              <el-radio :label="2">自定义 </el-radio>
            </el-col>
            <el-col :span="18">
              <el-input
                :disabled="[1, 3].includes(radio) ? true : false"
                v-model="customExportCode"
                @change="customCodeChange"
                placeholder="请输入编码"
              ></el-input
            ></el-col>
          </el-row>
        </el-radio-group>
      </el-col>
    </el-row>
  </div>
</template>
<script>
export default {
  props: {
    formConfig: Object,
    configCodeData: Object,
  },
  data() {
    return {
      radio: 2,
      listCode: [
        {
          value: "MDM_EUROPA_EXPORT", //数据视图导出编码
          key: 1,
        },
        {
          value: "", //自定义
          key: 2,
        },
        {
          value: "EXPORT_WEB_API", // 列表导出编码
          key: 3,
        },
      ],
      disabled: true,
      // 自定义导出编码
      customExportCode: "",
      // 导出编码
      exportCode: "",
      // 自定义列表编码
      functionCode: "",
      loading: false,
      options: [],
    };
  },
  async mounted() {
    console.log(this.formConfig);
    if (this.formConfig.configCode) {
      let arr = this.listCode.filter(
        (item) => this.formConfig.configCode == item.value
      );
      this.radio = arr.length
        ? arr[0].key
        : this.formConfig.configCode && arr.length == 0
        ? 2
        : null;

      if (this.radio == 2) {
        this.exportCode = this.formConfig.configCode;
        this.customExportCode = this.formConfig.configCode;
      }
    }
    if (this.formConfig.assignFunctionCode) {
      this.functionCode = this.formConfig.assignFunctionCode;
    }

    // 获取当前菜单下的列表
    if (this.formConfig.parentCode) {
      this.options = await this.getOptions();
    }
  },
  methods: {
    radioChange(e) {
      this.clear();
      let value = this.listCode.filter((v) => e == v.key)[0].value;
      this.exportCode = value;
      this.setValue();
    },
    //API下拉框切换时
    functionCodeChange() {
      this.exportCode = "EXPORT_WEB_API";
      this.radio = 3;
      this.setValue();
    },
    customCodeChange() {
      this.exportCode = this.customExportCode;
      this.setValue();
    },
    clear() {
      console.log("configCodeData>>>>", this.configCodeData);
      this.exportCode = "";
      this.customExportCode = "";
      this.functionCode = "";
    },
    setValue() {
      let { exportCode, functionCode } = this;
      let _value = {
        exportCode,
        functionCode,
      };
      this.$emit("input", _value);
      this.$emit("change", _value);
    },
    // 查询当前菜单下的列表模版
    async getOptions() {
      let options = [];
      const res = await this.$request.get(
        "/crm-mdm/v1/table/functionsub/findByCondition",
        {
          parentCode: this.formConfig.parentCode,
          functionType: "1",
          pageNum: 1,
          pageSize: 1000,
        }
      );
      if (res.success) {
        let list = res.result.records;

        if (this.formConfig.functionCode) {
          list = list.filter(
            (item) => item.functionCode !== this.formConfig.functionCode
          );
        }

        options = list.map((item) => {
          return {
            label: item.functionName,
            value: item.functionCode,
          };
        });
      }
      return options;
    },
  },
};
</script>
<style>
.customStyle {
  display: flex;
  align-items: center;
}
</style>
