<script>
import Form from "../../../../components/form";
import codeForm from "./codeForm.vue";
import { request } from "crm-base";
formCreate.component("codeForm", codeForm);
export default {
  extends: Form,
  components: {
    formCreate: formCreate.$form(),
  },
  name: "BtnConfigForm",
  data() {
    const self = this;
    return {
      configCodeData: {},
      rule: [
        {
          type: "input",
          field: "buttonName",
          title: "按钮名称",
          value: this.formConfig && this.formConfig.buttonName,
          props: {
            ...this.props,
          },
          on: {
            ...this.on,
          },
          validate: [
            {
              trigger: "change",
              required: true,
              message: "请输入按钮名称",
            },
          ],
        },
        {
          type: "input",
          field: "buttonCode",
          title: "按钮编码",
          value: this.formConfig && this.formConfig.buttonCode,
          props: {
            disabled: !!this.formConfig.id,
          },
          validate: [
            {
              trigger: "change",
              required: true,
              message: "请输入按钮编码",
            },
          ],
        },
        {
          type: "select",
          field: "buttonType",
          title: "按钮类型",
          value: this.formConfig && this.formConfig.buttonType,
          // refresh: true,
          props: {
            placeholder: "请选择按钮位置",
            disabled: false,
            loading: false,
            clearable: true, // 是否显示清空按钮
          },
          validate: [
            {
              trigger: "change",
              required: true,
              message: "请选择按钮位置",
            },
          ],
          options: [
            {
              value: "0",
              label: "头部按钮",
            },
            {
              value: "1",
              label: "行内操作按钮",
            },
          ],
        },
        {
          type: "select",
          field: "buttonMethod",
          title: "请求方式",
          value: this.formConfig && this.formConfig.buttonMethod,
          // refresh: true,
          props: {
            placeholder: "请选择请求方式",
            disabled: false,
            loading: false,
            clearable: true, // 是否显示清空按钮
          },
          validate: [
            {
              trigger: "change",
              required: false,
              message: "请选择请求方式",
            },
          ],
          options: [
            {
              value: "get",
              label: "GET",
            },
            {
              value: "post",
              label: "POST",
            },
            {
              value: "delete",
              label: "DELETE",
            },
            {
              value: "patch",
              label: "PATCH",
            },
          ],
        },
        // {
        //   type: "FormButton",
        //   field: "buttonIcon",
        //   title: "按钮图标",
        //   value: this.formConfig && this.formConfig.buttonIcon,
        //   props: {
        //     icon: this.formConfig && this.formConfig.buttonIcon,
        //     disabled: true,
        //     type: "text",
        //   },
        // },
        {
          type: "select",
          field: "buttonOperationType",
          title: "操作类型",
          value: this.formConfig && this.formConfig.buttonOperationType,
          // refresh: true,
          props: {
            placeholder: "请选择操作类型",
            disabled: false,
            loading: false,
            clearable: true, // 是否显示清空按钮
          },
          on: {
            change(value) {
              console.log(value, "____________");
              if (Number(value) === 3) {
                console.log(self);
                self.hiddenFields(false, ["doCode"]);
              } else {
                self.hiddenFields(true, ["doCode"]);
              }
              if (Number(value) === 2) {
                self.hiddenFields(false, ["ask"]);
              } else {
                self.hiddenFields(true, ["ask"]);
              }
            },
          },
          options: [
            {
              value: "1",
              label: "简单",
            },
            {
              value: "2",
              label: "询问",
            },
            {
              value: "3",
              label: "弹窗",
            },
          ],
        },
        {
          type: "input",
          field: "doCode",
          title: "功能编码",
          value: this.formConfig && this.formConfig.doCode,
          visible: this.formConfig.buttonOperationType !== 3,
          // refresh: true,
          props: {
            hidden: true,
            placeholder: "请输入功能编码",
            disabled: false,
            loading: true,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "codeForm",
          field: "configCodeData",
          title: "导入导出编码",
          value: this.formConfig && this.formConfig.configCodeData,
          visible: this.formConfig.buttonCode !== "import",
          props: {
            hidden: true,
            placeholder: "请输入导入导出编码",
            disabled: false,
            loading: true,
            formConfig: this.formConfig || {},
            configCodeData: self.configCodeData || {},
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "input",
          field: "apiUrl",
          title: "提交apiUrl",
          value: this.formConfig && this.formConfig.apiUrl,
          // refresh: true,
          props: {
            placeholder: "请输入apiUrl",
            disabled: false,
            loading: true,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "input",
          field: "queryUrl",
          title: "查询queryUrl",
          value: this.formConfig && this.formConfig.queryUrl,
          visible: this.formConfig.buttonIcon !== "el-icon-edit",
          // refresh: true,
          props: {
            placeholder: "请输入queryUrl",
            disabled: false,
            loading: true,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "input",
          field: "ask",
          title: "询问语",
          value: this.formConfig && this.formConfig.ask,
          // refresh: true,
          visible: this.formConfig.buttonOperationType !== 2,
          props: {
            hidden: true,
            placeholder: "请输入询问语",
            disabled: false,
            loading: true,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "switch",
          field: "visible",
          title: "是否显示",
          value: this.formConfig && this.formConfig.visible,
        },
        {
          type: "inputNumber",
          field: "buttonOrder",
          title: "排序",
          value: this.formConfig && this.formConfig.buttonOrder,
          refresh: true,
          props: {
            hidden: true,
            // placeholder: '请输入询问语',
            disabled: false,
            loading: true,
            clearable: true, // 是否显示清空按钮
          },
        },
      ],
    };
  },
  methods: {
    // 这个方法没用
    async init() {
      if (this.formConfig.id) {
        const res = await request.get(
          "/crm-mdm/v1/table/buttonConfig/findById",
          {
            id: this.formConfig.id,
          }
        );
        this.$nextTick(() => {
          let data = res.result;
          data.configCodeData = {};
          if (data.assignFunctionCode) {
            data.configCodeData.functionCode = data.assignFunctionCode;
          }
          if (data.configCode) {
            data.configCodeData.exportCode = data.configCode;
          }
          this.setValue(data);
        });
      }
    },
    submit() {
      const formData = this.getFormData();

      if (formData) {
        let url = "";
        let params = {};
        let type = "post";

        // 处理导出编码
        if (formData.configCodeData) {
          params.configCode = formData.configCodeData.exportCode;
          // 自定义列表编码
          if (formData.configCodeData.functionCode) {
            params.assignFunctionCode = formData.configCodeData.functionCode;
          }
          delete formData.configCodeData;
        }

        // 处理列表为数据视图时，其按钮配置为API的情况
        if (
          this.formConfig.configSource &&
          params.configCode &&
          params.configCode === "EXPORT_WEB_API"
        ) {
          if (
            typeof params.assignFunctionCode === "undefined" ||
            params.assignFunctionCode == ""
          ) {
            this.$message.error("必须指定一个导出列表");
            return false;
          }
        }

        url = "/crm-mdm/v1/competences/buttons";
        params = {
          ...formData,
          ...params,
          functionCode: this.formConfig.functionCode,
          parentCode: this.formConfig.parentCode,
          code: `${this.formConfig.parentCode}@${this.formConfig.functionCode}@${formData.buttonCode}`,
          type: "PAGE_ENGINE",
          name: formData.buttonName,
        };

        if (this.formConfig.buttonCode) {
          type = "patch";
          params.buttonId = this.formConfig.buttonId;
          params.pageEngineButtonId = this.formConfig.pageEngineButtonId;
          params.id = this.formConfig.buttonId;
        }
        //是数据视图、自定义导出时，需要清空assignFunctionCode
        if (
          params.configCode == "MDM_EUROPA_EXPORT" ||
          (params.configCode != "MDM_EUROPA_EXPORT" &&
            params.configCode != "EXPORT_WEB_API")
        ) {
          params.assignFunctionCode = "";
        }
        request[type](url, params).then((res) => {
          if (res.success) {
            this.$message({
              type: "success",
              message: "操作成功",
            });
            this.$emit("onClose");
            this.$emit("onGetList");
          }
        });
      }
    },
  },
};
</script>
