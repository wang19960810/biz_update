<!--
 * @Autor: yzr
 * @Date: 2022-08-03 10:23:35
 * @LastEditors: yzr
 * @LastEditTime: 2022-08-12 17:24:11
 * @Description: 
-->
<script>
import { Page } from "../../../../../index";
export default {
  extends: Page,
  props: {
    sys: Number,
  },
  data() {
    return {
      requestUrl: null,
      requestType: "GET",
      isCalculateHeight: false,
      sysCode: null,
      personalSetting: false,
    };
  },
  watch: {
    sys: {
      handler(val) {
        if (val) {
          this.requestUrl = `/${val}/v1/europa/europaInfos/findByConditions`;
          this.getConfigList(
            "system_data_view_select",
            undefined,
            undefined,
            "CRM202207261649"
          );
          this.tablePage.currentPage = 0;
          this.tablePage.firstPage = 0;
        }
      },
      immediate: true,
    },
  },
  created() {},
  methods: {
  },
};
</script>
