<script>
import TablePage from "../../../components/table_page";
import { Form, TableConfig } from "../form";
import { request } from "crm-base";
import btnConfig from "../btnConfig";
import permissions from "../permissions";
import copyList from "../copy";

const functionType = [
  {
    value: "1",
    label: "列表",
  },
  {
    value: "2",
    label: "表单",
  },
];

export default {
  extends: TablePage,
  components: {
    Form,
    TableConfig,
    btnConfig,
    permissions,
    copyList,
  },
  props: {
    parentCode: {
      type: String,
      default: "",
    },
    functionPermission: String,
  },
  data() {
    return {
      personalSetting: false,
      requestUrl: "/crm-mdm/v1/table/functionsub/findByCondition",
      requestType: "GET",
      params: { parentCode: "" },
      configs: {
        // tableConfig: {
        //   idKey: 'functionCode', // 默认勾选判断字段
        // },
      },
      formConfig: {},
      propsObjInData: {},
      modalConfig: {
        title: "新增",
        visible: false,
        type: "Modal",
      },
      copyToolBarConfig: [],
    };
  },
  watch: {
    parentCode(n) {
      this.params.parentCode = n;
      this.formConfig.parentCode = n;
      this.tablePage.currentPage = 1;
      this.getList();
    },
  },
  async created() {
    const columns = await this.getConfigList(
      "listnexttable",
      undefined,
      undefined,
      "CRM20201123000000046"
    );

    columns.map((v) => {
      const rowData = v;
      if (rowData.field === "functionType") {
        rowData.formatter = ({ cellValue }) =>
          (functionType.find((a) => a.value === cellValue) || {}).label;
      }
      return rowData;
    });

    // 新增复制按钮
    this.configs.toolBarConfig.push({
      buttonCode: "copy",
      buttonName: "复制",
      buttonType: "0",
      buttonOrder: 5,
      code: "copy",
      name: "复制",
      visible: true,
    });
  },
  methods: {
    afterGetList() {
      if (this.configs.toolBarConfig && this.configs.toolBarConfig.length > 0) {
        this.copyToolBarConfig = this.configs.toolBarConfig;
      }
      if (this.functionPermission === "0") {
        this.configs.toolBarConfig = [];
      } else {
        this.configs.toolBarConfig = this.copyToolBarConfig;
      }
    },
    beforeGetList() {
      return !!this.params.parentCode;
    },
    modalClick({ val, row }) {
      if (val.code === "add" || val.code === "edit") {
        this.formName = "Form";
        if (val.code === "add") {
          if (!this.parentCode) {
            this.$message.error("请先选择菜单");
            return false;
          }
          this.formConfig.type = "add";
          this.formConfig.parentCode = this.parentCode;
          this.modalConfig.title = "新增";
        }
        if (val.code === "edit") {
          this.formConfig.type = "edit";
          this.modalConfig.title = "编辑";
          this.formConfig.row = row.id;
          this.formConfig.parentCode = this.parentCode;
        }
        this.modalConfig.showFooter = false;
        this.openDrawer();
      } else if (val.code === "config") {
        this.formName = "TableConfig";
        this.modalConfig.title = "配置";
        this.formConfig.functionCode = row && row.functionCode;
        this.formConfig.functionType = row && row.functionType;
        this.formConfig.parentCode = row && row.parentCode;
        this.modalConfig.showFooter = false;
        this.openFull();
      } else if (val.code === "button_config") {
        this.formName = "btnConfig";
        this.modalConfig.title = "按钮配置";
        this.propsObjInData.functionCode = row && row.functionCode;
        this.propsObjInData.parentCode = row && row.parentCode;
        this.propsObjInData.row = row;
        this.modalConfig.showFooter = false;
        this.openModal();
      } else if (val.code === "copy") {
        if (!this.parentCode) {
          this.$message.error("请先选择菜单");
          return false;
        }
        this.formName = "copyList";
        this.modalConfig.title = "复制";
        this.modalConfig.showFooter = true;
        this.onModalOk = this.doCopy;
        this.openFull();
      }
      // else if (val.code === "permission_obj") {
      //   this.formName = "permissions";
      //   this.modalConfig.title = "权限对象";
      //   this.propsObjInData.functionCode = row && row.functionCode;
      //   // this.propsObjInData.parentCode = row && row.parentCode;
      //   this.propsObjInData.parentCode = "CRM20201123000000046";
      //   this.openDrawer();
      // }
      return true;
    },

    doCopy() {
      const timeStemp = Date.now();
      const selectedModule = this.$refs.modalForm.selectedModule;
      if (!selectedModule || !selectedModule.functionCode)
        return this.$message.warning("选择需要复制的配置！");
      console.log(this.params.parentCode, this.$refs.modalForm.selectedModule);
      // 获取已选中配置信息
      const params = {
        ...selectedModule,
      };
      request
        .get(
          "/crm-mdm/v1/table/functionsub/findOneByParentCodeAndFunctionCode",
          params
        )
        .then((res) => {
          const addParams = {
            ...res.result,
            functionCode: res.result.functionCode + `_copy_${timeStemp}`,
            functionName: res.result.functionName + `_副本_${timeStemp}`,
            parentCode: this.params.parentCode,
            id: undefined,
          };
          // 新增配置
          request
            .post("/crm-mdm/v1/table/functionsub", this.delInvalid(addParams))
            .then((r) => {
              if (!r.success) return;
              // 获取配置详情
              request
                .get(
                  "/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeOrderByFormorder",
                  params
                )
                .then((detailRes) => {
                  const detailParams = {
                    ...selectedModule,
                    functionCode:
                      selectedModule.functionCode + `_copy_${timeStemp}`,
                    parentCode: this.params.parentCode,
                    mdmColumnConfigVos: detailRes.result,
                  };
                  // 为复制后的配置增加配置详情
                  request.post(
                    "/crm-mdm/v1/table/columnConfig/createByColumnConfigBatchCreateDto",
                    detailParams
                  );
                });
              this.$message.success("操作成功");
              this.closeModal();
              this.getList();
            });
        });
    },

    delInvalid(obj) {
      Object.keys(obj).forEach((item) => {
        if (!obj[item] && obj[item] !== 0) {
          delete obj[item];
        }
      });
      return obj;
    },
  },
};
</script>
