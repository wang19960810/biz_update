<template>
  <div>
    <el-button @click="showModal" type="primary">{{
      propsObj.export_btn_name
    }}</el-button>
    <Modal
      :modalConfig="modalConfig"
      @onClose="dialog_btnClose"
      @cancel="dialog_btnClose"
    >
      <el-upload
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

      <div v-if="uploadResult.taskCode">
        创建{{ uploadResult.taskExecuteName }}[{{
          uploadResult.taskCode
        }}]成功！
        <!-- 可以前往导入文件中心<a @click="goViewProgress">查看进度</a
        ><br /> -->
      </div>
      <div v-for="(item, index) in stageMessages" :key="index">
        {{ item.remark }}
        <a
          class="downloadController"
          v-if="
            fileDetail.failedFileCode &&
            index + 1 === stageMessages.length &&
            !propsObj.isExport
          "
          :href="`/crm-venus/v1/venus/files/download/${fileDetail.failedFileCode}`"
          :download="fileDetail.failedFile && fileDetail.failedFile.fileName"
          >[点击下载]</a
        >
      </div>
      <el-progress v-if="stageMessages.length" :percentage="percentage" />
      <div class="dialog-footer">
        <el-button
          type="primary"
          :loading="uploadLoading"
          @click="startUpload(false)"
          :disabled="isDisabled"
          size="small"
          >开始上传
        </el-button>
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
import { InterfaceApis, ExportMainStageTypes } from "./config.js";

const getModuleMatchUrl = (api) => {
  return `/crm-${micro.getModule()}${api}`;
};

export default {
  name: "ExportModal",
  props: {
    propsObj: Object,
  },
  components: {
    Modal,
    // FormUpload,
  },
  data() {
    return {
      Storage,
      modalConfig: {
        title: "导入文件",
        visible: false,
        type: "Modal",
        width: "50%",
      },
      fileList: [],
      tableList: [],
      isUpload: false,
      files: [],
      uploadLoading: false,
      isExport: false,
      isDisabled: true, // 按钮状态
      websocketState: false, // websocket连接状态
      templateOptions: [], // 模版数据
      //   templateValue: "", // 模版值
      uploadResult: {}, // 上传确认返回结果
      stageMessages: [], // 阶段信息
      fileDetail: {}, // 文件详情
      percentage: 0,
      //   sysCode: "",
      uploadUrl: "",
      processType: "", //websocket推送消息的阶段类型,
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
    const { code, configCode, functionCode, system } = this.propsObj || {};
    if (system) {
      this.uploadUrl = `/crm-venus/v1/venus/files/fileUpload/${system}`;
    }
    this.createWebsocket();
    if (!this.isExport) {
      const arr = [];
      if (this.propsObj.row) {
        arr.push({
          name: this.propsObj.row.fileName,
          url: this.propsObj.row.filePath,
        });
      }
      this.fileList = arr;
    }
  },
  watch: {},
  methods: {
    //展示上传弹框
    showModal() {
      this.modalConfig = {
        ...this.modalConfig,
        visible: true,
      };
    },

    /** @desc 按钮关闭事件 */
    dialog_btnClose() {
      this.modalConfig = {
        ...this.modalConfig,
        visible: false,
      };
      this.uploadLoading = false;
      this.$parent.modalName = null;
      this.closeWebSocket();
      this.$forceUpdate();
    },

    /**
     * @description: 查询导入导出详情
     * @return {*}
     */
    findFileDetail(api, param) {
      request
        .get(getModuleMatchUrl(api), param)
        .then((ress) => {
          this.uploadLoading = false;
          if (!ress.success) return this.$message.error(res.message);
          this.fileDetail = ress.result || {};
          const fileList = this.fileDetail.fileList || [];
          this.fileDetail = {
            ...this.fileDetail,
            fileList: fileList.map((v) => ({
              fileName: v.fileName,
              url: v.url,
              urlPath: v.urlPath,
              urlPathPrefix: v.urlPathPrefix,
              objectName: v.objectName,
            })),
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
      const keyName =
        process.env.VUE_APP_NGINX_STATE == "true"
          ? "MARS_LIST_CODE"
          : "MARSLISTCODE";
      request
        .post(
          getModuleMatchUrl(api),
          {
            ...param,
            taskSource: this.$store.state.navigate.functionName,
          },
          {
            headers: {
              [keyName]: `${param.parentCode}@${functionCode}`,
            },
          }
        )
        .then((res) => {
          if (!res.success) return that.$message.error(res.message);
          this.uploadResult = res.result || {};
          this.uploadResult = {
            ...this.uploadResult,
            ...taskParam,
            path: `${taskParam.path}?moduleValue=${micro.getModule()}`,
          };
          // this.$message.success('上传成功');
          // this.propsObj.visible = false;
          // this.$parent.modalName = null;
          // this.closeWebSocket();
          // this.$forceUpdate();
          // this.$parent.getList();
        })
        .catch(() => {
          this.uploadLoading = false;
        });
    },
    // 开始上传
    startUpload(type) {
      this.stageMessages = [];
      let { businessCode, templateCode } = this.propsObj;
      if (!this.tableList.length) {
        return this.$message.error("请上传导入文件");
      }
      if (!businessCode && !templateCode) {
        return this.$message.error("业务编码或模版编码为空");
      }
      this.processType = "";
      this.setUploadResult({
        api: InterfaceApis.sureUploadApi,
        param: {
          fileCode: this.tableList[0] && this.tableList[0].id,
          ...this.propsObj,
        },
        taskParam: {
          taskExecuteName: "导入任务",
          path: `/config/file_center`,
        },
      });
    },
    /**
     * 上传文件之前的钩子
     * */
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
    /**
     * 	文件状态改变时的钩子，添加文件、上传成功和上传失败时都会被调用
     */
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
        if (this.value) {
          this.value.fileList = this.tableList;
        }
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
      this.value.fileList = this.tableList;
      if (this.tableList && this.tableList.length == 0) {
        this.isDisabled = true;
      }
      this.$emit("onGetFileList", this.tableList);
    },
    handlePreview(file) { },
    handleSuccess(res) { },
    /**
     * 文件超出个数限制时的钩子
     * */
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
          this.websocketOnmessage(data || {});
        },
        modelCode,
        this.propsObj.applicationName
      );
      console.log("webSocket状态", this.websocket.readyState);
      switch (this.websocket.readyState) {
        case 0:
          this.$message.error("websocket连接尚未建立");
          this.websocketState = false;
          break;
        case 1:
          this.websocketState = true;
          break;
        case 2:
          this.$message.error("websocket连接正在关闭");
          this.websocketState = false;
          break;
        case 3:
          this.$message.error("websocket连接已经关闭或不可用");
          this.websocketState = false;
          break;
      }
      // 监听窗口关闭事件，当窗口关闭时，主动去关闭websocket连接，防止连接还没断开就关闭窗口，server端会抛异常。
      this.websocket.onbeforeunload = this.closeWebSocket;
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
              if (!this.stageMessages.find((vv) => vv.processType === v)) {
                this.stageMessages.push(data);
              }
            }
          });
          //完成状态获取导出文件详情
          if (processType === "end") {
            this.findFileDetail(InterfaceApis.exportDetailApi, {
              taskCode: this.uploadResult.taskCode,
            });
          }
        }
      } else if (ieType === "0") {
        //导入
        //保存当前阶段状态
        this.processType = processType;
        const isComplete = ["15", "30"].includes(execStatus); //部分成功、已成功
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
        } else {
          this.stageMessages.push(data);
        }
        //完成状态获取导入文件详情
        if (processType === "end") {
          this.findFileDetail(InterfaceApis.sureUploadEditApi, {
            taskCode: this.uploadResult.taskCode,
          });
        }
      }

      // 滑动条移动到最底部
      this.$nextTick(() => {
        const div = document.getElementsByClassName("modal-scrollbar")[0];
        div.scrollTop = div.scrollHeight;
      });
    },
    // 关闭WebSocket连接
    closeWebSocket() {
      this.websocket.close();
    },
    goViewProgress() {
      window.open(this.uploadResult.path);
    },
  },
};
</script>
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
