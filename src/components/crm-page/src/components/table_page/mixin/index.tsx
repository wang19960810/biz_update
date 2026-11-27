/*
 * @Author: NeveSto
 * @Date: 2022-07-26 16:14:05
 * @LastEditors: xieqing@example.com kaijun.cui@biz-united.com.cn
 * @LastEditTime: 2024-12-17 10:17:41
 * @Description:
 */
import Sortable from "sortablejs";
import VXETable from "vxe-table";
import { request } from "crm-base";
import VxeFormFilterRender from "../filter-render/components/vxe-render.vue";
import moment from "moment";
// 后台返回的搜索类型
const filterTypeobj = {
  Input_String: {
    name: "input",
    type: "text",
  },
  Input_DateTime: {
    name: "DateTimePicker",
    type: "datetime",
    format: "YYYY-MM-DD HH:mm:ss",
  },
  Input_String_DateTime: {
    name: "DateTimePicker",
    type: "datetime",
    format: "YYYY-MM-DD HH:mm:ss",
  },
  Input_Integer: {
    name: "inputNumber",
    type: "integer",
  },
  Input_BigDecimal: {
    name: "inputNumber",
    type: "float",
  },
  Input_StringArray: {
    name: "input",
    type: "Input_StringArray",
  },
  Select_String: {
    name: "select",
  },
  Select_StringArray: {
    name: "select",
    type: "Select_StringArray",
  },
  Input_Date: {
    name: "DatePicker",
    type: "date",
    format: "YYYY-MM-DD",
  },
  Input_String_Date: {
    name: "DatePicker",
    type: "date",
    format: "YYYY-MM-DD",
  },
  Input_DateMonth: {
    name: "DatePickerMonth",
    type: "month",
    format: "YYYY-MM",
  },
  Input_String_DateMonth: {
    name: "DatePickerMonth",
    type: "month",
    format: "YYYY-MM",
  },
  Input_String_Year: {
    name: "DateYear",
    type: "year",
    format: "YYYY",
  },
  Input_String_Month: {
    name: "DateMonth",
  },
  Input_Time: {
    name: "TimePicker",
    format: "HH:mm:ss",
  },
  Select_Tree: {
    name: "Cascader",
  },
  Select_TreeArray: {
    name: "Cascader",
  },
};
export default {
  components: {
    VxeFormFilterRender,
  },
  data() {
    return {
      viewCode: null, // 视图code
      defaultSort: { field: null, order: null }, // 默认排序
      takeTimeField: [], // 排序耗时字段
      iscolumnDrop: true, // 是否开启拖动
      loadingText: "加载中",
      sysModule: null, // 视图所在模块
      singleDict: [], //字典结果
      extraDict: "sys_list_dateType", //列表时间类型额外字典
    };
  },
  methods: {
    // 获取单个数据字典
    getSingleDict(code) {
      request
        .get(
          `/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions?dictTypeCode=${code}`
        )
        .then((res) => {
          this.singleDict = res.result;
        });
    },
    // 接收表头筛选列抛出的参数 重置时不需要刷新列表
    getFilterEvent(data, isReset = false) {
      this.tablePage.currentPage = this.tablePage.startPage;
      this.params = Object.assign(this.params, data);
      this.formData = Object.assign(this.formData, data);
      this.searchFormData = JSON.parse(JSON.stringify(this.formData));
      !isReset && this.getList();
    },
    // 树形结构获取数据搜索
    getValue(field, value, _label, _extra) {
      this.formData[field] = value;
      this.params[field] = value;
      this.getList();
    },
    // 列拖动
    columnDrop2() {
      this.$nextTick(() => {
        const $table = this.$refs.xTable;
        this.sortable2 = Sortable.create(
          $table.$el.querySelector(
            ".body--wrapper>.vxe-table--header .vxe-header--row"
          ),
          {
            handle: ".vxe-header--column",
            onEnd: async ({ item, newIndex, oldIndex }) => {
              const { fullColumn, tableColumn } = $table.getTableColumn();
              const targetThElem = item;
              const wrapperElem = targetThElem.parentNode;
              const newColumn = fullColumn[newIndex];
              // const oldColumn = fullColumn[oldIndex];
              if (newColumn.fixed) {
                const oldThElem = wrapperElem.children[oldIndex];
                // 错误的移动
                if (newIndex > oldIndex) {
                  wrapperElem.insertBefore(targetThElem, oldThElem);
                } else {
                  wrapperElem.insertBefore(
                    targetThElem,
                    oldThElem ? oldThElem.nextElementSibling : oldThElem
                  );
                }
                VXETable.modal.message({
                  content: "固定列不允许拖动，即将还原操作！",
                  status: "error",
                });
                return;
              }
              // 获取列索引 columnIndex > fullColumn
              const oldColumnIndex = $table.getColumnIndex(
                tableColumn[oldIndex]
              );
              const newColumnIndex = $table.getColumnIndex(
                tableColumn[newIndex]
              );
              // 移动到目标列
              const currRow = fullColumn.splice(oldColumnIndex, 1)[0];
              fullColumn.splice(newColumnIndex, 0, currRow);
              await $table.loadColumn(fullColumn);
            },
          }
        );
      });
    },
    // 将 targetFieldName 对比值换成 paramName 排序不需要改变 isOrder = true 时 是排序
    changeTarget(e, isOrder = true) {
      if (isOrder) {
        e.targetFieldName = e.paramName;
      } else {
        e.targetFieldName = e.paramName.substr(0, e.paramName.lastIndexOf("_"));
      }
      return e;
    },
    // 获取绑定的视图上有哪些筛选条件
    async getFilterConfigByDataView(_tempArray = [], code, sysModule) {
      const result = await request.get(
        `/${sysModule}/v1/europa/europaInfos/findByCode`,
        {
          code,
        }
      );
      const res = result.data;
      if (res && res.view) {
        // this.viewCode = res.view.registerCode;
        const obj = {};
        const columns = [];
        const needsSort = []; // 需要排序的字段
        this.takeTimeField = [];
        let orderField = null;
        // 处理父级
        res.view.databaseViewOrders.forEach((e) => {
          e = this.changeTarget(e);
          // 筛选出默认排序字段
          if (e.defaultFieldName) {
            orderField = e;
          }
          // 筛选出排序费时字段
          if (e.performanceRisk) {
            this.takeTimeField.push(e.paramName);
          }
          _tempArray.forEach((j) => {
            if (e.paramName == j.field) {
              this.$set(j, "sortable", true); //??????
              j.showOrder = e.showOrder; //父级排序值
            }
          });
          needsSort.push(e.targetFieldName);
        });
        this.defaultSort = { field: orderField.targetFieldName, order: "desc" };
        this.params.sort = `${orderField.targetFieldName},desc`;
        // 处理子级对象
        res.view.databaseViewParameterConditions.forEach((e, index) => {
          e = this.changeTarget(e, false);
          e.title = e.targetFieldName;
          e.field = e.targetFieldName;
          e.sortable = needsSort.includes(e.targetFieldName);
          e.filter = true;

          const filterInfo: any = {
            placeholder: e.conditionName,
            field: e.paramName,
            metaField: e.targetFieldName,
            mainQuery: e.mainQuery,
            targetOpType: e.targetOpType,
            type: filterTypeobj[e.valueBindType].name,
            typeObj: filterTypeobj[e.valueBindType],
            showOrder: e.showOrder, // 子级排序值
          };
          // 查询条件必填
          if (typeof e.required !== "undefined") {
            filterInfo.required = e.required;
          }
          // 查询条件默认值
          if (typeof e.defaultValueJson !== "undefined") {
            filterInfo.defaultValueJson = e.defaultValueJson;
          }
          // 分隔符处理
          if (e.multilineSeparatorInfo) {
            filterInfo.multilineSeparatorInfo = e.multilineSeparatorInfo;
          }

          // 收集搜索表单默认校验规则，目前只支持必填
          const { required, field, placeholder, defaultValueJson }: any =
            filterInfo;
          if (typeof required !== "undefined" && required) {
            this.formRule[field] = [
              {
                required: true,
                message: placeholder,
              },
            ];
          }
          // 解析搜索表单项默认值
          if (defaultValueJson) {
            const _defaultValueJson =
              typeof defaultValueJson === "string"
                ? JSON.parse(defaultValueJson)
                : defaultValueJson;
            const { defaultValue, defaultType, defaultTimeType, startOrEnd } =
              _defaultValueJson || {};
            let _defaultValue = defaultValue;
            // 字符串控件-本月
            if (
              typeof defaultType !== "undefined" &&
              defaultType === "string" &&
              ["month"].includes(defaultTimeType)
            ) {
              _defaultValue = moment().month() + 1;
            }
            // 时间控件-默认时间（年，季，月、周、当日）
            else if (
              typeof defaultTimeType !== "undefined" &&
              typeof startOrEnd !== "undefined" &&
              defaultTimeType &&
              startOrEnd !== null &&
              ["year", "quarter", "month", "week", "day"].includes(
                defaultTimeType
              )
            ) {
              const { format } = filterTypeobj[e.valueBindType];
              _defaultValue = this.getDefaultTimeValue(
                defaultTimeType,
                startOrEnd,
                format
              );
            }

            // 收集搜索区域默认值
            if (_defaultValue) {
              this.defaultFormData[e.paramName] = _defaultValue;
            }

            this.$set(this.formData, e.paramName, _defaultValue);
          } else {
            this.$set(this.formData, e.paramName, null);
          }

          if (!obj[e.targetFieldName]) {
            e.filtersArr = [filterInfo];
            columns.push(e);
            obj[e.targetFieldName] = true;
          } else {
            columns
              .find((c) => c.targetFieldName == e.targetFieldName)
              .filtersArr.push(filterInfo);
          }
        });
        _tempArray.forEach((i) => {
          columns.forEach((j) => {
            if (i.field == j.field) {
              this.$set(i, "filter", true);
              i.filtersArr = j.filtersArr;
            }
          });
        });
      }
      return _tempArray;
    },
    // 获取API列表的筛选条件,添加多选类型
    getApiFilterConfig(_tempArray = []) {
      if (!_tempArray.length) return;
      return _tempArray.map((item) => {
        const obj = { typeObj: { type: "" } };
        if (item.type == "Select_StringArray") {
          obj.typeObj.type = item.type;
        }
        return {
          ...item,
          ...obj,
          type: item.type == "Select_StringArray" ? "select" : item.type,
        };
      });
    },
    /**
     * 获取时间范围：周，月，季，年的开始或结束的默认值
     * @param type week|month|quarter|year
     * @param startOrEnd 0|1 开始｜结束
     * @param format  YYYY ｜ YYYY-MM | YYYY-MM-DD
     */
    getDefaultTimeValue(type, startOrEnd, format = "YYYY-MM-DD") {
      if (!type) return;
      const _startOrEnd = startOrEnd == "0" ? false : true;
      if (_startOrEnd) {
        return `${moment().endOf(type).format(format)}`;
      } else {
        return `${moment().startOf(type).format(format)}`;
      }
    },
    // 进行排序操作
    sortChange({ order, property }) {
      this.params.sort = order == "asc" ? property : `${property},desc`;
      this.loadingText = this.takeTimeField.includes(property)
        ? "当前搜索耗时,请耐心等待..."
        : "加载中";
      this.getList();
    },
    // 获取绑定的视图code
    async getViewCode(_functionCode) {
      const codeResult: any = await request.get(
        "/crm-mdm/v1/table/functionsub/findOneByParentCodeAndFunctionCode",
        {
          functionCode: this.getConfigListData.functionCode,
          parentCode: this.getConfigListData.parentCode,
        }
      );
      return {
        viewCode: codeResult.success ? codeResult.result.configSource : null,
        apiUrlRequestMapping: codeResult.success
          ? codeResult.result.apiUrlRequestMapping
          : null,
        sysModule: codeResult.success
          ? codeResult.result.systemOfConfigSource
          : null,
      };
    },
  },
  created() {
    this.getSingleDict(this.extraDict);
    if (this.iscolumnDrop) {
      this.columnDrop2();
    }
    // 创建一个以vxeForm筛选的渲染器
    VXETable.renderer.add("vxeFormFilterRender", {
      // 不显示底部按钮，使用自定义的按钮
      showFilterFooter: false,
      renderFilter(_h, renderOpts, params) {
        const _props: any = {
          renderOpts,
          params,
        };
        return [<VxeFormFilterRender props={_props} />];
      },
      // 重置筛选复原方法（当未点击确认时，该选项将被恢复为默认值）
      filterResetMethod({ options, column }) {
        options.forEach((option) => {
          option.data = column.filterRender.props.formData;
        });
      },
    });
  },
};
