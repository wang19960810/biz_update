/*
 * @Author: lei.chen
 * @Date: 2023-12-18 10:07:53
 * @LastEditors: lei.chen
 * @LastEditTime: 2023-12-18 11:11:31
 * @Description:
 */
export default {
  formConfig: {
    titleWidth: 100,
    titleAlign: "right",
    item: [
      {
        field: "functionName",
        search: true,
        title: "模版名称",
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
      field: "functionCode",
      title: "模版编码",
      treeNode: true,
      type: "input",
    },
    {
      field: "functionName",
      title: "模版名称",
      type: "input",
    },
  ],
  tableConfig: {
    border: true,
    idKey: "functionCode",
  },
};
