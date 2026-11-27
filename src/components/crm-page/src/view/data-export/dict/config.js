/*
 * @Author: lei.chen
 * @Date: 2023-12-18 10:07:53
 * @LastEditors: lei.chen
 * @LastEditTime: 2023-12-18 14:26:47
 * @Description:
 */
export default {
  formConfig: {
    titleWidth: 100,
    titleAlign: "right",
  },
  columns: [
    {
      type: "checkbox",
      title: null,
      width: "50",
    },
    {
      field: "dictTypeCode",
      title: "字典类型编码",
      treeNode: true,
      type: "input",
    },
    {
      field: "dictTypeName",
      title: "字典类型名称",
      type: "input",
    },
  ],
  tableConfig: {
    border: true,
    idKey: "dictTypeCode",
  },
};
