<template>
  <div>
    <Modal
      :modalConfig="modalConfig"
      @onClose="dialog_btnClose"
      @cancel="dialog_btnClose"
      v-if="propsObj.visible"
    >
      <el-upload
        v-if="!propsObj.isExport && propsObj.code !== 'view_prograss'"
        class="upload-demo"
        drag
        :action="uploadUrl"
        :headers="{
          loginUserToken: Storage.l.get('TokenKey'),
        }"
        show-file-list
        :on-exceed="handleExceed"
        :before-upload="beforeUpload"
        :on-preview="handlePreview"
        :on-change="handleChange"
        :on-remove="handleRemove"
        :before-remove="beforeRemove"
        :on-success="handleSuccess"
        :limit="40"
        accept=".xls, .xlsx"
        :file-list="fileList"
        :auto-upload="false"
        multiple
      >
        <i class="el-icon-upload"></i>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div class="el-upload__tip" slot="tip">
          只能上传excel文件，且不超过40M
        </div>
      </el-upload>
      <div class="flex" v-if="!propsObj.isExport && fileList.length">
        <el-upload
          class="upload-demo"
          action="1"
          disabled
          :auto-upload="false"
          :file-list="fileList"
        >
        </el-upload>
        <el-button type="primary" @click="download_originfile('success')"
          ><i class="el-icon-download"></i>下载原文件</el-button
        >
      </div>
      <!-- 选择模版 -->
      <div class="select-template" v-if="!propsObj.isExport">
        <span>选择模版：</span>
        <el-select clearable v-model="templateValue" placeholder="请选择模版">
          <el-option
            v-for="item in templateOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          >
          </el-option>
        </el-select>
        <a
          v-if="templateValue"
          class="downloadController"
          :href="`/crm-venus/v1/venus/files/download/${selectTemplate.fileCode}.id`"
          :download="selectTemplate.fileName"
          >点击下载</a
        >
      </div>
      <div v-if="uploadResult.taskCode">
        <p></p>
        创建{{ uploadResult.taskExecuteName }}[{{
          uploadResult.taskCode
        }}]成功！
        <p v-if="propsObj.isExport && taskSort > 0">
          当前导出任务较多，目前排队{{ taskSort }}人，请稍等。
        </p>
        <!-- 可以前往{{ propsObj.isExport ? "导出" : "导入" }}文件中心<a
                @click="goViewProgress"
                >查看进度</a
              ><br /> -->
      </div>
      <el-button
        v-if="stageMessages.length == 0 && propsObj.isExport"
        :loading="stageMessages.length == 0"
        type="text"
        >加载中</el-button
      >
      <div v-for="(item, index) in stageMessages" :key="index">
        {{ item.remark }}
        <a
          class="downloadController"
          v-if="
            fileDetail.failedFileCode &&
            index + 1 === stageMessages.length &&
            !propsObj.isExport
          "
          :href="`/crm-venus/v1/venus/files/download/${fileDetail.failedFileCode}.id`"
          :download="fileDetail.failedFile && fileDetail.failedFile.fileName"
          >[点击下载错误文件]</a
        >
      </div>
      <el-progress v-if="stageMessages.length" :percentage="percentage" />
      <div
        class="export-file-box"
        v-if="propsObj.isExport && fileDetail.fileList"
      >
        <FormUpload
          customDownloadBtn
          disabled
          :style="{ width: '100%' }"
          :value="fileDetail.fileList"
        >
          <template #customDownloadBtn>
            <el-button type="primary" icon="el-icon-download"
              >下载源文件</el-button
            >
          </template>
        </FormUpload>
      </div>
      <div class="dialog-footer">
        <span v-if="propsObj.isExport" class="tip">
          本窗口可以关闭，关闭后请到文件中心查看数据
        </span>
        <el-button
          type="primary"
          :loading="uploadLoading"
          @click="startUpload(false)"
          :disabled="isDisabled"
          v-if="!propsObj.isExport && propsObj.code !== 'view_prograss'"
          size="small"
          >开始上传
        </el-button>
        <el-button
          type="primary"
          v-if="isTopExport"
          @click="pickupEvent($event)"
          :disabled="packupDisable && !propsObj.isExport"
          size="small"
          ><span id="packUp">收起</span>
        </el-button>
        <el-button
          type="primary"
          @click="download_originfile('fail')"
          v-if="
            !propsObj.isExport &&
            propsObj.code === 'view_prograss' &&
            propsObj.row.filePathAsImportFail
          "
          size="small"
          >下载失败文件
        </el-button>
        <!-- <el-button
                type="primary"
                @click="download_modal"
                v-if="!propsObj.isExport && propsObj.code !== 'view_prograss'"
                size="small"
                >下载模板
              </el-button> -->
        <el-button
          type="danger"
          @click="dialog_btnClose"
          size="small"
          icon="el-icon-close"
          >关闭</el-button
        >
      </div>
    </Modal>
  </div>
</template>
<script>
import { request, Storage, webSocket, micro } from "crm-base";
import Modal from "../modal";
import _ from "lodash";
import FormUpload from "../form/components/form_upload.vue";
import Apis from "../../apis";
import { InterfaceApis, ExportMainStageTypes } from "./config";
const getModuleMatchUrl = (api, modalName) => {
  return `/crm-${modalName || micro.getModule()}${api}`;
};
export default {
  name: "ExportModal",
  props: {
    propsObj: Object,
  },
  components: {
    Modal,
    FormUpload,
  },
  data() {
    return {
      Storage,
      modalConfig: {
        title: "导出文件",
        visible: true,
        type: "Modal",
        width: "50%",
      },
      fileList: [],
      tableList: [],
      isUpload: false,
      files: [],
      uploadLoading: false,
      isDisabled: true, // 按钮状态
      packupDisable: true, //收起按钮状态
      websocketState: false, // websocket连接状态
      templateOptions: [], // 模版数据
      templateValue: "", // 模版值
      uploadResult: {}, // 上传确认返回结果
      stageMessages: [], // 阶段信息
      taskSort: 0, //排队任务数
      fileDetail: {}, // 文件详情
      percentage: 0,
      // sysCode: "",
      uploadUrl: `/crm-venus/v1/venus/files/fileUpload/${micro.getModule()}`,
      websocket: null,
      processType: "", //websocket推送消息的阶段类型,
      timeOut: null,
      isExportChild: false, // 导出是否显示子任务
      isTopExport: false,
      myHeadStyle: undefined,
    };
  },
  computed: {
    selectTemplate() {
      const file =
        this.templateOptions.find((v) => v.value === this.templateValue) || {};
      return file || {};
    },
  },

  created() {
    this.modalConfig.visible = true;
    this.propsObj.visible = true;
    this.createWebsocket();
    const { isExport, code, configCode, functionCode } = this.propsObj || {};
    let { isExportChild, isNewHeader } = micro.getNewFeature();
    this.isExportChild = isExportChild; // 判断是否传入isExportChild变量，默认为false
    this.isTopExport =
      micro.getPageComponent("top-state") && isNewHeader ? true : false;
    if (!isExport) {
      this.uploadUrl = `/crm-venus/v1/venus/files/fileUpload/${
          this.propsObj.importModalName ||this.propsObj.exportModalName || micro.getModule()
      }`;
      // 导入
      this.modalConfig.title = "导入文件";
      const arr = [];
      if (this.propsObj.row) {
        arr.push({
          name: this.propsObj.row.fileName,
          url: this.propsObj.row.filePath,
        });
      }
      this.fileList = arr;
      // 获取登录子系统
      // this.getCRMSys();
      // 获取下载模版
      this.getTemplateOptions(configCode);
    }
    // 导出
    if (code !== "download" && code !== "view_prograss" && isExport) {
      this.modalConfig.title = "导出文件";
      this.executeExport();
    }
  },
  mounted() {
    const style = document.createElement("style");
    style.type = "text/css";
    style.id = "custom_style_with_bigbao";
    document.getElementsByTagName("head")[0].appendChild(style);
    this.myHeadStyle = document.getElementById("custom_style_with_bigbao");
  },
  watch: {},
  methods: {
    // 获取当前已上线系统
    // getCRMSys() {
    //   request.get('/crm-mdm/v1/errorlog/errorlog/findCRMSystem')
    //   .then(res => {
    //     if (!res.success) return;
    //     this.sysList = res.result;
    //   })
    // },
    // setUploadUrl(v) {
    //   const sys = v.split('-')[1];
    //   this.uploadUrl = `/crm-venus/v1/venus/files/fileUpload/${sys}`
    // },
    /** @desc 获取下载模版 */
    async getTemplateOptions(value) {
      if (value) {
        const res = await request.get(
          getModuleMatchUrl(
            InterfaceApis.downloadTemplateApi,
            this.propsObj.exportModalName
          ),
          { businessCode: value }
        );
        const _res = res.success ? res.result || res.data || {} : {};
        this.templateOptions = _res.list
          ? _res.list.map((v) => ({
              ...v,
              value: v.fileCode, // fileCode
              label: v.templateName,
            }))
          : [];
        // 默认选中第一个模版
        this.templateValue =
          _res.list && _res.list.length ? _res.list[0].fileCode : "";
      }
    },
    /** @desc 按钮关闭事件 */
    dialog_btnClose() {
      this.propsObj.visible = false;
      this.$parent.modalName = null;
      this.closeWebSocket();
      this.$forceUpdate();
    },
    // 下载模板
    download_modal() {
      const { file } =
        this.templateOptions.find((v) => v.value === this.templateValue) || {};
      if (file && file.url) {
        const a = document.createElement("a");
        a.href = file.url;
        document.body.appendChild(a);
        a.click(); // 下载
        URL.revokeObjectURL(a.href); // 释放URL 对象
        document.body.removeChild(a); // 删除 a 标签
      } else {
        this.$message.error("下载模版链接为空！");
      }
    },
    /**
     * @description: 查询导入导出详情
     * @return {*}
     */
    findFileDetail(api, param) {
      request
        .get(getModuleMatchUrl(api, this.propsObj.exportModalName), param)
        .then((ress) => {
          this.uploadLoading = false;
          if (!ress.success) return this.$message.error(ress.message);
          this.fileDetail = ress.result || {};
          let fileList = [];
          if (this.isExportChild) {
            fileList = [...this.fileDetail.fileList, ...this.fileDetail.list]; //导出展示主和子任务
          } else {
            fileList = this.fileDetail.fileList
              ? this.fileDetail.fileList
              : this.fileDetail.list; // 展示主任务(假如主任务返回为空数组，则展示子任务)
          }
          let fileLists = _.uniqBy(fileList, "fileCode"); //根据fileCode去重
          this.fileDetail = {
            ...this.fileDetail,
            fileList: fileLists.map((v) => {
              if (v.fileCode) {
                return {
                  fileName: v.file.fileName,
                  fileCode: v.file.fileCode,
                  url: v.url,
                  urlPath: v.urlPath,
                  urlPathPrefix: v.urlPathPrefix,
                  objectName: v.objectName,
                };
              } else {
                return {
                  fileName: v.fileName,
                  relativeLocal: v.relativeLocal,
                  url: v.url,
                  urlPath: v.urlPath,
                  urlPathPrefix: v.urlPathPrefix,
                  objectName: v.objectName,
                };
              }
            }),
          };
        })
        .catch(() => {
          this.uploadLoading = false;
        });
    },
    /**
     * @description: 设置导入导出调用结果
     */
    setUploadResult({ api, param, taskParam, functionCode }) {
      this.uploadLoading = true;
      let headersParams = null;
      if (api.indexOf("/exportTask/exportTask") > 0) {
        const keyName =
          process.env.VUE_APP_NGINX_STATE == "true"
            ? "MARS_LIST_CODE"
            : "MARSLISTCODE";
        headersParams = {
          headers: {
            [keyName]: `${param.parentCode}@${functionCode}`,
          },
        };
      }
      request
        .post(
          getModuleMatchUrl(api, this.propsObj.exportModalName),
          {
            ...param,
            taskSource: this.$store.state.navigate.functionName,
          },
          headersParams
        )
        .then((res) => {
          if (!res.success) return that.$message.error(res.message);
          this.packupDisable = false;
          let tips = {};
          if (res.result.asyncGetTotal) {
            tips.taskExecuteName = "异步导出任务";
          }
          this.uploadResult = {
            ...res.result,
            ...taskParam,
            ...tips,
            path: `${taskParam.path}?moduleValue=${
              this.propsObj.exportModalName || micro.getModule()
            }`,
          };
        })
        .catch(() => {
          this.uploadLoading = false;
        });
    },
    // 开始上传
    startUpload(type) {
      this.propsObj.exportMessage = "";
      this.stageMessages = [];
      const { businessCode, templateCode } =
        this.templateOptions.find((v) => v.value === this.templateValue) || {};
      // if (!templateCode) return this.$message.error("请选择模版");
      this.processType = "";
      //   ${param.parentCode}@${functionCode}`
      const { formData, configCode, functionCode, sureUploadApi, parentCode } =
        this.propsObj || {};
      this.setUploadResult({
        api: sureUploadApi || InterfaceApis.sureUploadApi,
        param: {
          businessCode,
          fileCode: this.tableList[0] && this.tableList[0].id,
          templateCode,
          parentCode,
        },
        taskParam: {
          taskExecuteName: "导入任务",
          path: `/config/file_center`,
        },
        functionCode,
      });
    },
    // 下载原文件或失败文件
    download_originfile(type) {
      const objectName =
        type === "success"
          ? this.propsObj.row.objectName
          : this.propsObj.row.objectNameAsImportFail;
      const a = document.createElement("a");
      a.href = `${Apis.downloadFile}?objectName=${objectName}`;
      document.body.appendChild(a);
      a.click(); // 下载
      URL.revokeObjectURL(a.href); // 释放URL 对象
      document.body.removeChild(a); // 删除 a 标签
    },
    beforeUpload(files) {
      const { name, size } = files;
      let fileType = name.split(".")[name.split(".").length - 1];
      fileType = fileType.toLowerCase();
      const isLt40M = size / 1024 / 1024 <= 40;
      if (this.accept && this.accept.indexOf(fileType) === -1) {
        this.isUpload = true;
        this.$message.warning(
          `当前限制选择 ${this.accept} 类型件，本次选择了错误文件`
        );
        return false;
      }
      if (!isLt40M) {
        this.loading = false;
        this.$message.error("上传表格大小不超过40MB");
        this.$refs.upload.clearFiles();
        return false;
      }
      return true;
    },
    handleChange(file, fileList) {
      const formData = new FormData();
      fileList.forEach((v) => {
        formData.append("file", v.raw);
      });
      request.upload(this.uploadUrl, formData).then((res) => {
        if (!res.success) return this.$message.error(res.message);
        this.tableList = res.result.map((v) => ({
          ...v,
        }));
        // if (this.value) {
        //   this.value.fileList = this.tableList;
        // }
        this.isDisabled = this.websocketState ? false : true;
        this.$emit("onGetFileList", this.tableList);
      });
    },
    handleRemove(file) {
      this.tableList.forEach((v, k) => {
        if (v.originalFileName === file.name) {
          this.tableList.splice(k, 1);
        }
      });
      this.tableList = this.tableList.concat([]);
      if (this.tableList && this.tableList.length == 0) {
        this.isDisabled = true;
      }
      this.$emit("onGetFileList", this.tableList);
    },
    handlePreview(file) {},
    handleSuccess(res) {
      //   console.log(files, fileList);
    },
    handleExceed(files, fileList) {
      // console.log(files, fileList);
    },
    beforeRemove(file) {
      if (!this.isUpload) {
        return this.$confirm(`确定移除 ${file.name}？`);
      }
      this.isUpload = false;

      return true;
    },
    // 执行导出
    async executeExport() {
      const {
        formData,
        configCode,
        exportApi,
        functionCode,
        parentCode,
        webApiUrl,
      } = this.propsObj || {};
      // 解决点击查询后点导出报错，搜索对象中值为[]改为null
      let obss = {};
      if (!_.isEmpty(formData)) {
        for (let key in formData) {
          obss = {
            ...obss,
            [key]:
              _.isArray(formData[key]) && formData[key].length == 0
                ? null
                : formData[key],
          };
        }
      }
      this.setUploadResult({
        api: exportApi || InterfaceApis.exportApi,
        param: {
          businessCode: configCode,
          params: obss,
          functionCode,
          parentCode,
          webApiUrl,
        },
        taskParam: {
          taskExecuteName: "导出任务",
          path: `/config/export`,
        },
        functionCode,
      });
    },
    // 创建 websocket 链接
    async createWebsocket() {
      if (typeof WebSocket === "undefined") {
        this.$message.error("您的浏览器不支持socket");
      } else {
        console.log("浏览器支持socket");
      }
      const modelCode = this.propsObj.isExport
        ? "ie_export_model"
        : "ie_import_model";
      this.websocket = await webSocket(
        (data) => {
          if (data.processType == "async_get_total") {
            this.stageMessages.push(data);
          }
          this.websocketOnmessage(data || {});
        },
        modelCode,
        this.propsObj.exportModalName || micro.getModule()
      );

      this.timeoutFn();
      // 监听窗口关闭事件，当窗口关闭时，主动去关闭websocket连接，防止连接还没断开就关闭窗口，server端会抛异常。
      this.websocket.onbeforeunload = this.closeWebSocket;
    },
    // websocket失败后建立轮循直到建立成功
    timeoutFn() {
      this.timeOut = setTimeout(() => {
        this.timeOut && clearTimeout(this.timeOut);
        if (this.websocket && this.websocket.readyState == 1) {
          this.$message.success("websocket连接建立成功");
          this.websocketState = true;
        } else {
          this.timeoutFn();
        }
      }, 1000);
    },
    // 接收到消息的回调方法
    websocketOnmessage(data) {
      // execStatus 15（成功）或25（失败）表示已完成,
      // ieType 0 导入、1 导出,
      // taskCode 任务code
      // processType 阶段类型
      // mainFlag true主任务，false子任务
      // remark 说明
      const {
        execStatus,
        ieType,
        mainFlag,
        processType,
        remark,
        taskCode,
        pageSize,
        cursor,
        taskSort,
      } = data || {};
      //判断推送的taskCode是否是当前操作的taskCode或者当前任务的状态是否已经结束，结束不在处理后续消息
      if (
        this.uploadResult.taskCode !== taskCode ||
        this.processType === "end"
      ) {
        return;
      }
      if (this.propsObj.isExport && ieType === "1") {
        //导出
        const isComplete = execStatus === "15"; //已成功
        this.taskSort = taskSort;
        if (mainFlag) {
          //保存当前阶段状态
          this.processType = processType;
          this.percentage = isComplete
            ? 100
            : cursor
            ? parseInt((cursor / pageSize) * 100)
            : 0;
          ExportMainStageTypes.forEach((v) => {
            if (processType === v) {
              if (this.isExportChild) {
                // 显示主与子任务
                this.stageMessages.push(data);
              } else {
                // 显示主任务
                if (data.mainFlag && !data.isCombine) {
                  this.stageMessages.push(data);
                }
              }
            }
          });
          //完成状态获取导出文件详情
          if (processType === "end") {
            this.findFileDetail(
              this.propsObj.exportDetailApi || InterfaceApis.exportDetailApi,
              {
                taskCode: this.uploadResult.taskCode,
              }
            );
          }
        }
      } else if (ieType === "0") {
        //导入
        //保存当前阶段状态
        this.processType = processType;
        const isComplete = ["15"].includes(execStatus); //已成功
        //导入成功禁止开始上传按钮
        if (["15", "30"].includes(execStatus)) {
          this.isDisabled = true;
        }
        this.percentage = isComplete
          ? 100
          : cursor
          ? parseInt((cursor / pageSize) * 100)
          : 0;
        if (processType === "running") {
          if (!this.stageMessages.find((v) => v.processType === "running")) {
            this.stageMessages.push(data);
          } else {
            this.stageMessages = this.stageMessages.map((v) => {
              if (v.processType === "running") v = data;
              return v;
            });
          }
        } else if (["running_verify"].includes(processType)) {
          if (
            !this.stageMessages.find((v) =>
              ["running_verify"].includes(v.processType)
            )
          ) {
            this.stageMessages.push(data);
          } else {
            this.stageMessages = this.stageMessages.map((v) => {
              if (["running_verify"].includes(v.processType)) v = data;
              return v;
            });
          }
        } else if (["running_save"].includes(processType)) {
          if (
            !this.stageMessages.find((v) =>
              ["running_save"].includes(v.processType)
            )
          ) {
            this.stageMessages.push(data);
          } else {
            this.stageMessages = this.stageMessages.map((v) => {
              if (["running_save"].includes(v.processType)) v = data;
              return v;
            });
          }
        } else {
          this.stageMessages.push(data);
        }
        //完成状态获取导入文件详情
        if (processType === "end") {
          this.findFileDetail(
            this.propsObj.sureUploadEditApi || InterfaceApis.sureUploadEditApi,
            {
              taskCode: this.uploadResult.taskCode,
            }
          );
        }
      }

      // 滑动条移动到最底部
      this.$nextTick(() => {
        const div = document.getElementsByClassName("modal-scrollbar")[0];
        if (div) {
          div.scrollTop = div.scrollHeight || 0;
        }
      });
    },
    // 关闭WebSocket连接
    closeWebSocket() {
      this.websocket.close();
      this.websocket = null;
    },
    //收起弹框
    pickupEvent(event) {
      this.packupDisable = true;
      // this.taskTipstate = false;
      this.createDom();
    },
    // 创建抛物线元素并定义动画
    createDom() {
      let elLeft = this.$store.state.offsetObject.offsetLeft; // 顶部图标位置X
      let elTop = this.$store.state.offsetObject.offsetTop; // 顶部图标位置y
      let { left, top } = document
        .getElementById("packUp")
        .getBoundingClientRect();
      let position = {
        elLeft,
        elTop,
        left,
        top,
      };
      const initKeyFrames = (position) => {
        const keyFrames = `
        @keyframes run-right-top {
            0% {
              top: ${top}px;
              opacity:0.2
            }
            50% {
              opacity:0.5;
            }
            80% {
              opacity:0.7;
              width:30px;
              height:30px;
            }
            90% {
              opacity:0.8;
            }
            99% {
              opacity:1;
            }
            100% {
              top: ${position.elTop}px;
              opacity:0;
              width: 16px;
              height: 16px;
              background: #f5222d;
              display:none;
            }
          }
          @keyframes run-right-right {
            0% {
              left: ${left}px;
              opacity:0.2;
            }
            50% {
              opacity:0.5;
            }
            80% {
              opacity:0.7;
              width:30px;
              height:30px;
            }
            90% {
              opacity:0.8;
            }
            99% {
              opacity:1;
            }
            100% {
              left: ${position.elLeft}px;
              opacity:0;
              width: 16px;
              height: 16px;
              background: #f5222d;
              border-radius: 10px;
              display:none;
            }
          } 
          `;
        document.getElementById("custom_style_with_bigbao").innerHTML =
          keyFrames;
      };
      let createDiv = document.createElement("div");
      createDiv.classList.add("balltrack");
      createDiv.setAttribute(
        "style",
        `position:absolute;left:${left}px;top:${top}px;
        `
      );
      document.body.appendChild(createDiv);
      initKeyFrames(position);
      this.propsObj.visible = false;
      this.$parent.modalName = null;
      setTimeout(() => {
        let x = document.querySelectorAll(".balltrack");
        if (x.length) {
          for (let i = 0; i < x.length; i++) {
            x[i].remove();
          }
        }
      }, 2000);
    },
    goViewProgress() {
      window.open(this.uploadResult.path);
    },
  },
};
</script>
<style>
.balltrack {
  z-index: 999;
  width: 30px;
  height: 30px;
  background-color: var(--primary-color, #409eff);
  border-radius: 100px;
  animation: run-right-right 1s 0s 1 linear,
    run-right-top 1s 0s 1 cubic-bezier(0.66, 0.1, 1, 0.41);
  animation-fill-mode: forwards;
}
</style>
<style lang="less" scoped>
.dialog-footer {
  position: absolute;
  bottom: 0;
  right: 20px;
  display: flex;
  justify-content: flex-end;
  width: 100%;
  z-index: 99;
  background-color: white;
  .tip {
    flex: 1;
    display: flex;
    color: #fc1925;
  }
}
/deep/ .el-upload-dragger,
/deep/ .el-upload {
  width: 98%;
}
.flex {
  display: flex;
  align-items: flex-end;
  .upload-demo {
    flex: 1;
    margin-right: 20px;
  }
}
.select-template {
  padding: 10px 0;
  .el-button,
  .downloadController {
    margin-left: 10px;
  }
}
.export-file-box {
  /deep/ .el-upload,
  /deep/ .el-upload__tip {
    display: none;
  }
  /deep/ .file-list {
    margin-bottom: 10px;
  }
}
</style>
