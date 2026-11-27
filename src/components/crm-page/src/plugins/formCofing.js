/*
 * @Author: chenlei
 * @Date: 2021-10-19 11:45:18
 * @LastEditors: chenlei
 * @LastEditTime: 2023-03-01 18:39:46
 * @Description:
 */
import { request } from "crm-base";
import Init from "../components/form/tools/init";

export default class FormCofing {
  constructor(functionCode, parentCode = undefined) {
    this.functionCode = functionCode;
    this.parentCode = parentCode;
  }

  // rule = [];

  // 获取表单配置信息
  async getFormRule() {
    const res = await request.get(
      "/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeOrderByFormorder",
      {
        functionCode: this.functionCode,
        parentCode: this.parentCode,
      },
      {
        headers: {
          functionCode: this.functionCode,
        },
      }
    );
    // return res.result;
    return Init.initConfig(res.result, null);
  }
}
