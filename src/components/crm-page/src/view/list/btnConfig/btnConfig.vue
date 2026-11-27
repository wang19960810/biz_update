<!--
 * @Author: chenlei
 * @Date: 2021-10-19 11:04:36
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-11-27 16:19:32
 * @Description: 
-->
<script>
import TablePage from "../../../components/table_page/index";
import configs from "./table/data.js";
import Modal from "../../../components/modal";
import BtnConfigForm from "./form/index";

export default {
  extends: TablePage,
  components: {
    Modal,
    BtnConfigForm,
  },
  props: {
    propsObj: Object,
  },
  data() {
    return {
      requestUrl:
        "/crm-mdm/v1/table/buttonConfig/findByParentCodeAndFunctionCodePage",
      requestType: "GET",
      params: {
        functionCode: this.propsObj.functionCode,
        parentCode: this.propsObj.parentCode,
      },
      configs,
      formConfig: {},
      selection: [],
      modalConfig: {
        title: "新增按钮",
        visible: false,
        type: "",
      },
      formName: "BtnConfigForm",
      isCalculateHeight: false,
    };
  },
  created() {
    this.params = {
      functionCode: this.propsObj.functionCode,
      parentCode: this.propsObj.parentCode,
    };
    // const url = '/mdm/mdmfunctionsub/buttonList';
    // const params = { functionCode };
    // request.post(url, params).then((res) => {
    //   if (res.success) {
    //     if (Array.isArray(res.result.data)) this.tableData = res.result.data;
    //   }
    // });
  },
  methods: {
    modalClick({ val, row }) {
      this.formName = "BtnConfigForm";
      let configCodeData = {};
      switch (val.code) {
        case "btnConfig-add":
          this.formConfig = {
            code: val.code,
            ...row,
            configSource: this.propsObj.row.configSource, //用于判断当前配置是否为数据视图
          };
          this.formConfig.functionCode = this.propsObj.functionCode;
          this.formConfig.parentCode = this.propsObj.parentCode;
          this.modalConfig.title = "绑定";
          this.formName = "BtnConfigForm";
          this.openModal();
          break;
        case "btnConfig-edit":
          if (row.assignFunctionCode) {
            //API
            configCodeData.functionCode = row.assignFunctionCode;
          }
          if (row.configCode) {
            //数据视图
            configCodeData.exportCode = row.configCode;
          }
          this.formConfig = {
            ...val,
            ...row,
            configCodeData,
            configSource: this.propsObj.row.configSource,
          };
          this.modalConfig.title = "编辑";
          this.formName = "BtnConfigForm";
          this.openModal();
          break;
        case "btnConfig-delete":
          this.messageBox({
            title: "是否删除",
            url: `/crm-mdm/v1/competences/buttons/deleteByCode`,
            requestType: "delete",
            msg: "删除",
            params: { id: row.id, code: row.code },
          });
          break;
        default:
          break;
      }
    },
  },
};
</script>
