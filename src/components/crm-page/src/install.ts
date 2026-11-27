/*
 * @Author: chenlei
 * @Date: 2021-10-14 09:23:14
 * @LastEditors: lei.chen lei.chen@biz-united.com.cn
 * @LastEditTime: 2023-10-17 10:47:00
 * @Description:
 */
import router from "./router";
import { micro, enhanceInstall } from "crm-base";
// 本地化设置
import zhCN from "vxe-table/lib/locale/lang/zh-CN";
import _ from "xe-utils";
import { VXETable } from "vxe-table";

export default function install(Vue) {
  enhanceInstall(Vue);
  if (micro) {
    // 注册默认路由
    micro.addRouter(router);
    micro.registerEvents({
      created: (theme) => {
        const { size } = theme;
        Vue.prototype.$ELEMENT = { size: size || "small" };
        VXETable.setup({
          i18n: (key) => _.get(zhCN, key),
          size: size || "small",
          table: {
            autoResize: true,
            border: true,
          },
        });
      },
    });
  }
}
