/*
 * @Autor: yzr
 * @Date: 2022-07-27 14:14:26
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-03-11 15:43:13
 * @Description:
 */
import { Form, formCreate } from "../../../index";
import formSet from "./formSet.vue";
import { request } from "crm-base";

formCreate.component("formSet", formSet);

export default {
  extends: Form,
  components: {
    formCreate: formCreate.$form(),
  },
  data() {
    return {
      // buttons: {
      //   submit: false,
      //   close: true,
      // },
    };
  },

  created() {
    this.getFormRule("system_data_view_form", "CRM202207261649");
  },

  methods: {
    formComplete() {
      if (this.formConfig.code) {
        const params = {
          code: this.formConfig.code,
        };
        request
          .get(
            `/${this.formConfig.subSystem}/v1/europa/europaInfos/findByCode`,
            params
          )
          .then((res) => {
            if (!res.success) return this.$message.error(res.errorMsg);
            this.setValue({
              formSet: res.data,
            });
          });
      }
    },
    async submit() {
      const formInstance = this.fApi.el("formSet");
      // 校验
      const error = await formInstance.fullValidEvent();
      if (error && error.length) {
        this.$message.error(error.join("<br />"));
        return false;
      }
      const databaseViewParameterConditions = [];
      let databaseViewExternalFields = [];
      if (
        formInstance.tableData.databaseViewExternalFields &&
        formInstance.tableData.databaseViewExternalFields.length
      ) {
        databaseViewExternalFields =
          formInstance.tableData.databaseViewExternalFields.filter(
            (e) => e.interceptorCode
          );
      }

      // 平铺查询配置数据
      console.log("formInstance.tableData", formInstance.tableData);
      formInstance.tableData.metaDataFields.map((v) => {
        // 子级平铺数据
        if (v.children && v.children.length) {
          v.children.map((c) => {
            let obj = {};
            console.log("c.defaultCondition>>>", c.defaultCondition);
            if (
              c.defaultCondition &&
              !["year", "quarter", "month", "week", "day", "custom"].includes(
                c.defaultCondition
              )
            ) {
              obj = {
                ...c.defaultValueJson,
                defaultValue: c.defaultCondition,
              };
            } else {
              obj = {
                ...c.defaultValueJson,
              };
            }
            databaseViewParameterConditions.push({
              paramName: c.fieldName,
              valueType: c.javaClassName,
              valueBindType: c.components,
              targetOpType: c.equrl,
              conditionName: c.conditionName,
              targetFieldName: c.fieldOriginalName
                ? c.fieldOriginalName
                : c.parentId, // 优先取fieldOriginalName， 否则取原始fieldName
              targetAlias: v.alias,
              targetTableName: v.tableName,
              mainQuery: c.mainQuery ? true : false,
              showOrder: c.showOrder,
              required: c.required,
              defaultValueJson:
                JSON.stringify(obj) == "{}" ? null : JSON.stringify(obj),
              multilineSeparatorInfo:
                typeof c.multilineSeparatorInfo !== "undefined" &&
                Array.isArray(c.multilineSeparatorInfo)
                  ? c.multilineSeparatorInfo.join(",")
                  : "",
            });
          });
        }
      });
      // 筛选默认排序项
      const sort = formInstance.tableData.metaDataFields.find(
        (v) => v.sort === true
      );
      if (!sort) return this.$message.warning("必须设置默认排序项!");
      const databaseViewOrders = formInstance.tableData.metaDataFields.map(
        (m) => ({
          paramName: m.fieldName,
          fieldComment: m.fieldComment,
          defaultFieldName: m.sort ? true : false,
          performanceRisk: m.performanceRisk ? true : false,
          targetFieldName: m.fieldOriginalName
            ? m.fieldOriginalName
            : m.fieldName,
          targetAlias: m.alias,
          targetTableNames: m.tableName,
          showOrder: m.showOrder,
        })
      );

      const params = {
        code: formInstance.formData.dataViewCode,
        name: formInstance.formData.remark,
        subSystem: formInstance.formData.sysCode,
        pageable: true,
        sourceType: "database",
        view: {
          datasouceCode: "", // 去当前子系统预置来源， 默认为空
          name: formInstance.formData.dataName,
          souceType: "register_database",
          registerCode: formInstance.formData.dataCode,
          // 系统配置项
          databaseViewMateDataConditions: formInstance.tableData.parameters.map(
            (v) => ({
              // ...v,
              paramName: v.parameterName,
              valueType: v.parameterClassName,
              valueBindType: v.origin,
              nullable: v.nullable,
              paramValue: null, // 配置默认值
            })
          ),
          // 查询配置
          databaseViewParameterConditions,
          // 默认排序
          databaseViewOrders,
          // 拦截字段
          databaseViewExternalFields,
        },
      };
      console.log("保存参数", params);
      let requestType = "post";
      if (this.formConfig.code) {
        requestType = "patch";
        params.id = this.formConfig.row.id;
        params.tenantCode = "default";
        params.view.tenantCode = formInstance.view.tenantCode;
        params.view.id = formInstance.view.id;
      }
      request[requestType](
        `/${formInstance.formData.sysCode}/v1/europa/europaInfos`,
        params
      ).then((res) => {
        if (res.success) this.$message.success("操作成功!");
        this.$emit("onClose");
        this.$emit("onGetList");
      });
    },
  },
};
