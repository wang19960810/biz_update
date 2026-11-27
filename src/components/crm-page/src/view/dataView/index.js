/*
 * @Autor: yzr
 * @Date: 2022-07-26 17:37:21
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-02-23 15:42:36
 * @Description:
 */
import { Page, Modal } from "../../index";
import FormSet from "./form/formSet.vue";
import Form from "./form/index";
import subSysSelect from "./components/subSys_select.vue";
import { micro, request } from "crm-base";
export default {
  extends: Page,
  components: {
    Modal,
    Form,
    FormSet,
    subSysSelect,
  },
  data() {
    return {
      moduleCode: "crm-mdm",
      tableParentCode: "CRM202207261649",
      requestUrl: "/crm-mdm/v1/europa/europaInfos/findByConditions",
      isModalContainer:
        (window.micro &&
          window.micro.getNewFeature &&
          window.micro.getNewFeature().isModalContainer) ||
        false,
    };
  },

  created() {
    this.getConfigList(
      "system_data_view",
      undefined,
      undefined,
      "CRM202207261649"
    );
  },
  methods: {
    beforeSetSearch(v) {
      const item = v;
      if (item.field === "subSystem") {
        item.typeName = "subSysSelect";
        item.type = "customSearch";
      }
      return item;
    },
    modalClick({ val, row }) {
      const { code } = val;
      this.formConfig = {
        row,
      };
      this.formName = "Form";

      this.modalConfig.width = this.isModalContainer ? "95%" : "80%";
      switch (code) {
        case "edit":
          this.modalConfig.title = "编辑";
          this.formConfig.code = row.code;
          this.formConfig.subSystem = row.subSystem;
          this.openFull();
          break;
        case "add":
          this.modalConfig.title = "新增";
          this.openFull();
      }
    },
    deleteClick({ row }) {
      if (!this.selection.length) {
        this.$message({
          type: "info",
          message: "选择一条数据操作",
        });
        return;
      }
      this.$confirm(`是否删除?`, "提示", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          console.log(111);
          request
            .post(
              `/${this.moduleCode}/v1/europa/europaInfos/delete?id=${this.selection[0]}`
            )
            .then((res) => {
              if (res.success) {
                this.$message({
                  type: "success",
                  message: "删除成功",
                });
                this.getList();
              }
            })
            .finally(() => {
              this.clearSelection();
            });
        })
        .catch(() => {});
    },
  },
};
