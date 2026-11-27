<script>
import Form, { formCreate } from "../../../components/form";
import { request } from "crm-base";
import listTableForm from "./components";
import * as utils from "../../../utils";

formCreate.component("listTableForm", listTableForm);

export default {
  extends: Form,
  components: {
    formCreate: formCreate.$form(),
  },
  data() {
    return {
      outSide: false,
      rule: [
        {
          type: "listTableForm",
          field: "list",
          title: "",
          props: {
            functionCode: "",
            selection: [],
            idKey: "id",
          },
          value: {
            tableData: [],
            outSide: false,
          },
        },
      ],
    };
  },
  async mounted() {
    await this.getList();
    this.updateRules({
      list: {
        props: {
          functionCode: this.formConfig.functionCode,
          functionType: this.formConfig.functionType,
        },
      },
    });
  },
  methods: {
    async getList() {
      const params = {
        functionCode: this.formConfig.functionCode,
        parentCode: this.formConfig.parentCode,
      };
      this.fApi.el("list").loading = true;
      let systemName = []; //获取系统名
      await request
        .get("/crm-mdm/v1/errorlog/errorlog/findCRMSystem")
        .then((response) => {
          if (!response.success && !response.result.length) return false;
          systemName = response.result;
        });
      // 是否有外来数据
      request
        .get(
          "/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeOrderByFormorder",
          params
        )
        .then(async (res) => {
          if (!res.success) return;
          const dataViewList = await request.get(
            "/crm-mdm/v1/table/functionsub/findOneByParentCodeAndFunctionCode",
            params
          );
          if (
            dataViewList.success &&
            dataViewList.result &&
            dataViewList.result.configSource
          ) {
            this.outSide = true;
            // 查询数据视图详情
            const detailParams = {
              code: dataViewList.result.configSource,
            };
            request
              .get(
                `/${dataViewList.result.systemOfConfigSource}/v1/europa/europaInfos/findByCode`,
                detailParams
              )
              .then((detailRes) => {
                if (!detailRes.success) return;
                // 绑定数据视图
                const params = {
                  sourceType: "register_database",
                  content: {
                    dataSourceCode: "default",
                    dataviewCode: detailRes.data.view.registerCode,
                  },
                };
                request
                  .form(
                    `/${dataViewList.result.systemOfConfigSource}/v1/europa/preExecution/preExecution`,
                    {
                      sourceType: "register_database",
                      content: JSON.stringify(params.content),
                    }
                  )
                  .then((r) => {
                    let _dataView =
                      detailRes.data.view.databaseViewOrders || [];
                    const data = r.data.metaDataFields.map((d) => {
                      /**
                       * 字段名称-以数据试图配置优先于接口查询的
                       */
                      let _title;
                      let _item = _dataView.find(
                        (item) => item.paramName == d.fieldName
                      );

                      if (_item) {
                        _title = _item.fieldComment;
                      }

                      return {
                        ...d,
                        field: d.fieldName,
                        isLimited: true,
                        visible: true,
                        title: _title || d.fieldComment || d.fieldName,
                      };
                    });

                    const result = res.result.map((r) => ({
                      ...r,
                      isLimited: false,
                    }));
                    const concatData = result.concat(data);
                    /**
                     * 字段名称-以页面配置优先于数据试图
                     */
                    this.resolveData(concatData);
                  });
              });
          } else {
            // 非数据视图列表
            this.outSide = false;
            //functionType:1(列表),2(表单)
            let system = systemName.find(
              (item) =>
                dataViewList.result.apiUrl &&
                dataViewList.result.apiUrl.includes(item)
            );
            if (
              dataViewList.success &&
              dataViewList.result &&
              dataViewList.result.apiUrl &&
              dataViewList.result.functionType == "1" &&
              systemName.length &&
              system
            ) {
              //列表自定义配置 新增
              let searchParmas = {
                apiUrl: dataViewList.result.apiUrl,
                requestMethod: dataViewList.result.apiUrlRequestMapping || "",
              };
              await request
                .get(
                  `/${system}/v1/nebula/controllerAnalysis/analyzeReturnFiled`,
                  searchParmas
                )
                .then((response) => {
                  if (
                    !res.result.length &&
                    response.success &&
                    response.data.length
                  ) {
                    let datas = response.data.map((item, index) => {
                      return {
                        title: item.fieldComment || "",
                        field: item.fieldName,
                        formorder: index + 1,
                        isLimited: false,
                        visible: item.fieldComment ? true : false, //显隐状态
                      };
                    });
                    this.resolveData(datas);
                  } else {
                    // 自定义列表已经存在
                    res.result.map((v) => {
                      const data = v;
                      if (
                        v.multilineSeparatorInfo &&
                        v.multilineSeparatorInfo !== ""
                      ) {
                        if (v.multilineSeparatorInfo.indexOf(",") > -1) {
                          data.multilineSeparatorInfo =
                            v.multilineSeparatorInfo.split(",");
                        } else {
                          data.multilineSeparatorInfo =
                            v.multilineSeparatorInfo.split();
                        }
                      }
                      data.isLimited = false;
                      return data;
                    });
                    this.resolveData(res.result);
                  }
                });
            } else {
              // 列表或表单已经存在
              res.result.map((v) => {
                const data = v;
                if (
                  v.multilineSeparatorInfo &&
                  v.multilineSeparatorInfo !== ""
                ) {
                  if (v.multilineSeparatorInfo.indexOf(",") > -1) {
                    data.multilineSeparatorInfo =
                      v.multilineSeparatorInfo.split(",");
                  } else {
                    data.multilineSeparatorInfo =
                      v.multilineSeparatorInfo.split();
                  }
                }
                data.isLimited = false;
                return data;
              });
              this.resolveData(res.result);
            }
          }
        });
    },
    resolveData(data) {
      // 去重
      const uniqueData = utils.duplicate(data, "field");
      // 用双向绑定设置数据
      uniqueData.map((v) => {
        const rowData = v;
        rowData.customName = v.type;
        rowData.editableInCreate =
          rowData.editableInCreate === null ? "true" : rowData.editableInCreate;
        rowData.editableInEdit =
          rowData.editableInEdit === null ? "true" : rowData.editableInEdit;
        rowData.visibleInEdit =
          rowData.visibleInEdit === null ? "true" : rowData.visibleInEdit;
        rowData.visibleInLook =
          rowData.visibleInLook === null ? "true" : rowData.visibleInLook;
        rowData.search = this.outSide ? "false" : rowData.search;
        rowData.statisticType = rowData.statisticType
          ? rowData.statisticType.split(",")
          : rowData.statisticType;
        // 下个版本
        // if (rowData.type) {
        //   let control = this.getFormControl(rowData.type);
        //   if (control) {
        //     rowData.customName = control.type;
        //     rowData.type = control.controlType;
        //     rowData.isSupportDict = control.isSupportDict;
        //   } else {
        //     rowData.customName = rowData.type;
        //     rowData.type = "custom";
        //   }
        // }
        return rowData;
      });
      this.setValue({
        list: { tableData: uniqueData, outSide: this.outSide },
      });
      this.fApi.el("list").loading = false;
    },
    // 提交
    submit() {
      let params = [];
      this.getFormData().list.tableData.forEach((v) => {
        const rowData = v;
        if (rowData.type === "custom") {
          rowData.type = rowData.customName;
        }
        // 分隔符处理
        if (
          typeof rowData.multilineSeparatorInfo !== "undefined" &&
          Array.isArray(rowData.multilineSeparatorInfo)
        ) {
          rowData.multilineSeparatorInfo = rowData.multilineSeparatorInfo.length
            ? rowData.multilineSeparatorInfo.join(",")
            : "";
        }
        rowData.functionCode = this.formConfig.functionCode;
        rowData.id = rowData.id.indexOf("row_") === "-1" ? rowData.id : "";
        params.push(rowData);
      });
      params = params.map((v) => {
        const item = {
          ...v,
          statisticType:
            v.statisticType && v.statisticType.length
              ? v.statisticType.join(",")
              : null, //是否统计
        };
        if (!item.visible) {
          item.visible = false;
        }
        if (!item.editableInCreate) {
          item.editableInCreate = "false";
        }
        if (!item.editableInEdit) {
          item.editableInEdit = "false";
        }
        if (!item.visibleInEdit) {
          item.visibleInEdit = "false";
        }
        if (!item.visibleInLook) {
          item.visibleInLook = "false";
        }
        return item;
      });
      const submitParams = {
        parentCode: this.formConfig.parentCode,
        functionCode: this.formConfig.functionCode,
        mdmColumnConfigVos: params,
      };
      const showParams = params.filter((item) => item.visible);
      if (
        !showParams.every((item) => item.type) &&
        this.formConfig.functionType === "2"
      ) {
        this.$message.error(
          "每个字段都应选择控件类型，自定义控件还要填写控件名称"
        );
        return false;
      }
      request
        .post(
          "/crm-mdm/v1/table/columnConfig/createByColumnConfigBatchCreateDto",
          submitParams
        )
        .then((res) => {
          if (res.success) {
            console.log("this.$message>>>>>>>>>>", this.$message);
            this.$message.success("操作成功");
            this.$emit("onClose");
            this.$emit("onGetList");
          }
        });
    },
  },
};
</script>
