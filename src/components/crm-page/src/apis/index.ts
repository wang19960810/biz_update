/*
 * @Autor: yzr
 * @Date: 2022-03-10 15:21:37
 * @LastEditors: yangzhang
 * @LastEditTime: 2023-06-09 17:18:27
 * @Description: 模块api
 */

/**
 * 导出组件相关
 */
//下载模板Excel
const downloadExl = "/excel/excelImportController/demoFile";
//导入Excel
const importExl = "/excel/excelImportController/import";
//下载文件
const downloadFile = "/upload/downloadController/downloadExcelFile";
//导入流信息
const repeatExl = "/excel/excelController/repeatedWriteExport";

/**
 * Form组件相关
 */
//获取表单配置
const getFormRule =
  "/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeOrderByFormorder";
//获取数据字典
const getDictData =
  "/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions";
//批量获取数据字典
const getDictDataByList =
  "/crm-mdm/v1/dictionary/dictdata/findByDictTypeCodeList";

/**
 * Page组件相关
 */
//获取个人设置表头
const getPersonalColumns =
  "/crm-mdm/v1/table/columnConfigPersonal/findByParentCodeAndFunctionCode";
//保存个人设置
const savePersonalColumns = "/crm-mdm/v1/table/columnConfigPersonal";
//重置个人设置
const resetPersonalColumns =
  "/crm-mdm/v1/table/columnConfigPersonal/deleteByParentCodeAndFunctionCode";
const getScreenButton = "/crm-mdm/v1/screenButton/screenButton/findByConditions";


export default {
  downloadExl,
  importExl,
  downloadFile,
  repeatExl,
  getFormRule,
  getDictData,
  getDictDataByList,
  getPersonalColumns,
  savePersonalColumns,
  resetPersonalColumns,
  getScreenButton
};
