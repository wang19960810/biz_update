/**
 * create by: yangjunxiao
 * description: TODO
 * create time: 2020/12/7 4:07 下午
 */

import { Message, MessageBox } from "element-ui";
import { request } from "crm-base";
import FormCofing from "./formCofing";

// 不需要doCode的弹窗
const noDoCode = ["process_log"];

export default class TableTools {
  constructor(btn) {
    this.btn = btn;
    this.types = ["simple", "ask", "modal"];
  }

  /**
   *
   * @param params 选中数据或者当前行数据
   * @returns {*}
   */
  triggerClick(params, next, refresh, clearCallback) {
    if (!params) throw new Error("缺少选中数据");
    let rows = params;
    if (rows instanceof Array) {
      console.log(rows);
    } else {
      rows = [rows];
    }
    const fn = this.getType().bind(this);
    const requestParams = this.validate(rows);
    if (!requestParams) return;
    fn(requestParams, next, refresh, clearCallback);
  }

  getType() {
    if (["process_log"].includes(this.btn.code)) {
      return this.modal;
    }
    return this[this.types[Number(this.btn.buttonOperationType) - 1]];
  }

  validate(rows) {
    if (
      rows.length < 1 &&
      Number(this.btn.buttonType) === 0 &&
      this.btn.buttonCode.search("add") < 0 &&
      this.btn.buttonCode.search("resetCode") < 0 &&
      this.btn.buttonCode.search("reduction_coding") < 0
    ) {
      Message({
        type: "info",
        message: "最少选择一条数据操作",
      });
      return false;
    }
    let params = rows.map((r) => r.ID || r.id);
    if (
      ["submit_approval", "edit", "change", "adjustment"].includes(
        this.btn.buttonCode
      )
    ) {
      params = { id: rows.map((r) => r.ID || r.id)[0] };
    }
    return params;
  }

  simple(params, next, refresh, clearCallback) {
    if (next) {
      //配置了请求方式使用配置的，没有默认patch
      const method = this.btn.buttonMethod || "patch";
      return request[method](this.btn.apiUrl, params)
        .then((res) => {
          if (res.success) {
            Message({
              type: "success",
              message: `${this.btn.name}成功`,
            });
            refresh();
            next(false);
          } else {
            Message({
              type: "error",
              message: res.message,
            });
          }
          return res;
        })
        .finally(() => {
          clearCallback &&
            typeof clearCallback === "function" &&
            clearCallback();
        });
    }
  }

  ask(params, next, refresh, clearCallback) {
    let obj = {};
    if (params.length <= 1) {
      obj.ids = params[0];
    } else {
      obj.ids = params.join();
    }
    return new Promise((resolve) => {
      MessageBox.confirm(this.btn.ask, "提示信息", {
        confirmButtonText: "确定",
        cancelButtonText: "取消",
        type: "warning",
      })
        .then(() => {
          if (this.btn.apiUrl) {
            if (this.btn.code === "delete") {
              let idsStr = "";
              params.map((item) => {
                idsStr += `ids=${item}&`;
              });
              //配置了请求方式使用配置的，没有默认delete
              const method = this.btn.buttonMethod || "delete";
              resolve(
                request[method](
                  `${this.btn.apiUrl}?${idsStr.substring(
                    0,
                    idsStr.lastIndexOf("&")
                  )}`
                )
                  .then((res) => {
                    if (res.success) {
                      Message({
                        type: "success",
                        message: `${this.btn.name}成功`,
                      });
                      next(false);
                    } else {
                      Message({
                        type: "error",
                        message: res.message,
                      });
                    }
                    if (refresh && typeof refresh === "function") refresh();
                    return res;
                  })
                  .finally(() => {
                    clearCallback &&
                      typeof clearCallback === "function" &&
                      clearCallback();
                  })
              );
            } else {
              //配置了请求方式使用配置的，没有默认post
              const method = this.btn.buttonMethod || "post";
              resolve(
                request[method](this.btn.apiUrl, params)
                  .then((res) => {
                    if (res.success) {
                      Message({
                        type: "success",
                        message: `${this.btn.name}成功`,
                      });
                      next(false);
                    } else {
                      Message({
                        type: "error",
                        message: res.message,
                      });
                    }
                    if (refresh && typeof refresh === "function") refresh();
                    return res;
                  })
                  .finally(() => {
                    clearCallback &&
                      typeof clearCallback === "function" &&
                      clearCallback();
                  })
              );
            }
          } else {
            next();
            // {message: 'local_operation', data: params}
          }
        })
        .catch(() => {
          Message({
            type: "info",
            message: `已取消${this.btn.name}`,
          });
        });
    });
  }

  async modal(params, next) {
    if (this.btn.doCode) {
      const formFn = new FormCofing(this.btn.doCode, this.btn.parentCode);
      let detail = null;
      // 如果不是新增按钮 并且queryUrl存在时查询详情
      if (this.btn.buttonCode.search("add") < 0 && this.btn.queryUrl) {
        const res = await request[this.btn.method ? this.btn.method : "get"](
          this.btn.queryUrl,
          this.btn.params ? this.btn.params : params,
          {
            headers: {
              functionCode: this.btn.doCode,
            },
          }
        );
        detail = res.result;
      }
      const rule = await formFn.getFormRule(detail);
      // if (detail) {
      //   Object.keys(detail).forEach((key) => {
      //     if (rule.findIndex((i) => i.field === key) < 0) {
      //       rule.push({
      //         type: 'hidden',
      //         value: detail[key],
      //       });
      //     }
      //   });
      // }
      next(rule, detail);
    } else if (noDoCode.includes(this.btn.code)) {
      next(
        [
          {
            type: "customProcessLog",
            field: "customProcessLog",
            props: {},
            col: {},
          },
        ],
        null
      );
    } else {
      next();
    }
  }

  handleOk(formData) {
    const requestType = this.btn.code === "add" ? "post" : "patch";
    const formDatas = {
      ...formData,
      // id: ids,
    };
    if (formDatas) return request[requestType](this.btn.apiUrl, formDatas);
    return false;
  }
}
