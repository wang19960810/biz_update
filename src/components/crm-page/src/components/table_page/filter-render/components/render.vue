<!--
 * @Author: NeveSto
 * @Date: 2022-07-25 17:32:41
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-01-29 17:39:52
 * @Description: 
-->
<template>
  <div class="my-filter-complex">
    <div
      v-for="(i, idx) in renderOpts.props.filtersList"
      :key="idx"
      class="my-fc-name"
    >
      <!--  -->
      <component
        :is="FILTER_TYPE[i.type]"
        :type="i.typeObj.type"
        :placeholder="i.placeholder"
        :value-format="i.typeObj.valueFormat"
        :option="renderOpts.props.options"
        v-model="option.data[i.field]"
        @change="changeOptionEvent()"
        @input="changeOptionEvent()"
      ></component>
    </div>
    <div class="my-fc-footer">
      <vxe-button status="primary" @click="confirmEvent">确认</vxe-button>
      <vxe-button @click="resetEvent">重置</vxe-button>
    </div>
  </div>
</template>

<script>
export default {
  name: "FilterInput",
  props: {
    params: Object,
    renderOpts: Object,
  },
  data() {
    return {
      column: null,
      option: null,
      defaultFilter: {},
      FILTER_TYPE: {
        input: "ElInput",
        select: "ElSelect",
        DatePicker: "ElDatePicker",
        DatePickerMonth: "ElDatePicker",
        DateTimePicker: "ElDatePicker",
        DateYear: "ElDatePicker",
        DateMonth: "ElSelect",
        TimePicker: "ElTimePicker",
      },
    };
  },
  created() {
    this.load();
  },
  methods: {
    getTimeOptions(type) {
      let options = {
        timeType: null,
        timeFormat: null,
      };
      switch (type) {
        case "DatePicker":
          options = {
            timeType: "date",
            timeFormat: "yyyy-MM-dd",
          };
          break;
        case "DatePickerMonth":
          options = {
            timeType: "month",
            timeFormat: "yyyy-MM",
          };
          break;
        case "DateTimePicker":
          options = {
            timeType: "datetime",
            timeFormat: "yyyy-MM-DD HH:MM:SS",
          };
          break;
        // case "TimePicker":
        //   options = {
        //     timeType: "datetime",
        //     timeFormat: "HH:MM:SS",
        //   };
        //   break
        default:
          options = {
            timeType: "text",
            timeFormat: null,
          };
          break;
      }
      return options;
    },
    load() {
      const { column } = this.params;
      const option = column.filters[0];
      this.column = column;
      this.option = option;
      this.defaultFilter = option.data;
    },
    changeOptionEvent() {
      const { params, option } = this;
      const { $panel } = params;
      // console.error(option.data, 'option.data')
      const isNotEmpty = !!Object.values(option.data).filter((e) => e).length;
      $panel.changeOption(null, isNotEmpty, option);
    },
    confirmEvent() {
      const { $panel } = this.params;
      const { getFilterEvent } = this.renderOpts.props;
      this.changeOptionEvent();
      getFilterEvent(this.option.data);
      $panel.confirmFilter();
    },
    resetEvent() {
      const { $panel, column } = this.params;
      const { getFilterEvent } = this.renderOpts.props;
      for (let k in this.defaultFilter) {
        if (k.indexOf(`${column.property}_`) == 0) {
          this.defaultFilter[k] = "";
          getFilterEvent(this.defaultFilter, true);
        }
      }
      // $panel.resetFilter(this.defaultFilter);
    },
  },
};
</script>

<style scoped>
.my-fc-name {
  margin-top: 5px;
}
.my-filter-complex {
  width: 260px;
  padding: 5px 15px 10px 15px;
}
.my-filter-complex .my-fc-footer {
  margin-top: 5px;
  text-align: right;
}
</style>
