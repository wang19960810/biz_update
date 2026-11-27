/*
 * @Author: lei.chen
 * @Date: 2023-12-18 10:07:53
 * @LastEditors: lei.chen
 * @LastEditTime: 2023-12-18 11:07:34
 * @Description:
 */
export default {
  formConfig: {
    titleWidth: 100,
    titleAlign: "right",
    item: [
      {
        field: "codeOrComment",
        search: true,
        title: "编码或名称",
        type: "input",
      },
    ],
  },
  columns: [
    {
      type: "checkbox",
      title: null,
      width: "50",
    },
    {
      field: "code",
      title: "菜单编码",
      treeNode: true,
      type: "input",
    },
    {
      field: "comment",
      title: "菜单名称",
      type: "input",
    },
  ],
  tableConfig: {
    border: true,
    treeConfig: {
      children: "children",
      reserve: true,
    },
    idKey: "functionCode", // 默认勾选判断字段
    resizable: true, // 所有的列是否允许拖动列宽调整大小
    showOverflow: true, // 当内容过长时显示为省略号
    keepSource: false, // 保持原始值的状态，被某些功能所依赖，比如编辑状态、还原数据等（开启后影响性能，具体取决于数据量）
    highlightHoverRow: true, // 鼠标滑动高亮
    checkboxConfig: {
      checkStrictly: true,
    },
  },
};
