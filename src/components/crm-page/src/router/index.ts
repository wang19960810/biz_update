/*
 * @Author: chenlei
 * @Date: 2021-10-14 09:25:24
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-01-31 11:34:22
 * @Description: 注册登录模块路由
 */
export default {
  routes: [
    {
      path: "/page/list",
      name: "/page/list",
      component: () =>
        import(/* webpackChunkName: "config_center/list" */ "../view/list"),
      meta: { title: "页面管理" },
    },
    {
      path: "/page/data_view",
      name: "/page/data_view",
      component: () =>
        import(/* webpackChunkName: "config_center/list" */ "../view/dataView"),
      meta: { title: "数据视图" },
    },
    {
      path: "/page/data_export",
      name: "/page/data_export",
      component: () =>
        import(
          /* webpackChunkName: "config_center/list" */ "../view/data-export"
        ),
      meta: { title: "页面导出" },
    },
  ],
};
