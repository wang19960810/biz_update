<script>
import Form from "../../../components/form";
import { request } from "crm-base";
import javaClassList from "./components/javaClassList";
export default {
  components: {
    javaClassList,
  },
  extends: Form,
  data() {
    const that = this;
    return {
      fields: [
        "apiUrlRequestMapping",
        "apiUrl",
        "systemOfConfigSource",
        "configSourceName",
      ],
      sysList: [],
      rule: [
        {
          type: "input",
          field: "functionCode",
          title: "编码",
          value: "",
          props: {
            disabled: !!this.formConfig.row,
          },
        },
        {
          type: "input",
          field: "functionName",
          title: "名称",
          value: "",
        },
        {
          type: "select",
          field: "functionType",
          title: "类型",
          value: "",
          options: [
            {
              label: "列表",
              value: "1",
            },
            {
              label: "表单",
              value: "2",
            },
          ],
          on: {
            change: (val) => {
              // 非列表隐藏数据视图
              if (val === "2") that.hiddenFields(true, this.fields);
              else that.hiddenFields(false, this.fields);
            },
          },
        },
        {
          type: "select",
          field: "apiUrlRequestMapping",
          title: "请求方式",
          value: "",
          options: [
            {
              label: "GET",
              value: "GET",
            },
            {
              label: "POST",
              value: "POST",
            },
            {
              label: "PATCH",
              value: "PATCH",
            },
            {
              label: "DELETE",
              value: "DELETE",
            },
          ],
        },
        {
          type: "input",
          field: "apiUrl",
          title: "请求地址",
          props: {
            placeholder: "请输入请求地址",
            disabled: false,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "select",
          field: "systemOfConfigSource",
          title: "选择子系统",
          value: "",
          options: [],
          props: {
            placeholder: "请选择子系统",
            disabled: false,
            clearable: true, // 是否显示清空按钮
          },
        },
        {
          type: "input",
          field: "configSourceName",
          title: "数据来源",
          props: {
            placeholder: "请选择数据来源",
            disabled: false,
            clearable: true, // 是否显示清空按钮
            // readonly: true,
          },
          on: {
            focus: () => {
              if (!this.getRule("systemOfConfigSource").value)
                return this.$message.error("请选择子系统");
              this.formName = "javaClassList";
              (this.formModalConfig.title = "选择视图"),
                (this.propsObjInData = {
                  sys: this.getRule("systemOfConfigSource").value,
                });

              this.openFull();
            },
            clear: () => {
              this.oringin = {
                code: "",
              };
            },
            // formOnModalOk: (data) => {
            //   console.error(data, 'data')
            // }
          },
        },
        {
          type: "input",
          field: "remark",
          title: "备注",
          props: {
            type: "textarea",
          },
          value: "",
        },
      ],
      formModalConfig: {
        showFooter: true,
        buttons: [],
      },
      modalConfig: null,
      oringin: {
        code: "",
      },
    };
  },
  created() {
    this.getCRMSys();
  },
  mounted() {
    this.initEditValue();
  },
  methods: {
    // 提交
    async submit() {
      let path = "/crm-mdm/v1/table/functionsub";
      const formData = {
        ...this.getFormData(),
        parentCode: this.formConfig.parentCode,
        id: this.formConfig.row,
        configSource: this.oringin.code,
      };
      request[this.formConfig.type === "add" ? "post" : "patch"](
        path,
        formData
      ).then((res) => {
        if (res.success) {
          this.$message({
            type: "success",
            message: "操作成功",
          });
          this.$emit("onClose");
          this.$emit("onGetList");
        }
      });
    },
    // 编辑赋值
    initEditValue() {
      const submitType = this.formConfig.type;
      if (submitType === "add") {
        this.resetFields();
      } else if (this.formConfig.row) {
        request
          .get("/crm-mdm/v1/table/functionsub/findById", {
            id: this.formConfig.row,
          })
          .then((res) => {
            console.log("RES>>>", res);
            
            if (res.success) {
              // 非列表隐藏数据视图
              if (res.result.functionType === "2") {
                this.hiddenFields(true, this.fields);
              } else {
                this.hiddenFields(false, this.fields);
              }
              this.oringin.code = res.result.configSource;
              this.setValue(res.result);
            }
          });
      }
    },
    //
    formOnModalOk(data) {
      const javaListInstance =
        this.$refs.fromModalForm.fApi.el("JavaClassList");
      if (!javaListInstance || !javaListInstance.selectRow.length)
        return this.$message.warning("至少选择一条数据视图");
      this.oringin = javaListInstance.selectRow[0];
      this.setValue({ configSourceName: this.oringin.name });
      this.formCloseModal();
    },
    // onFormSubmit(data) {
    //   this.oringin = data
    //   this.setValue({'configSourceName': data.name})
    //   this.formCloseModal()
    // },
    // 获取当前能使用子系统
    getCRMSys() {
      request.get("/crm-mdm/v1/errorlog/errorlog/findCRMSystem").then((res) => {
        if (!res.success) return;
        this.sysList = res.result.map((e) => {
          return {
            lebal: e,
            value: e,
          };
        });
        this.getRule("systemOfConfigSource").options = this.sysList;
      });
    },
  },
};
</script>
