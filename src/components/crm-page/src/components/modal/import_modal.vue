<template>
  <div>
    <Modal
      :modalConfig="modalConfig"
      @onClose="dialog_btnClose"
      @cancel="dialog_btnClose"
    >
      <el-upload
        class="upload-demo"
        drag
        :action="uploadUrl"
        :headers="headers"
        show-file-list
        :on-exceed="handleExceed"
        :before-upload="beforeUpload"
        :on-preview="handlePreview"
        :on-change="handleChange"
        :on-remove="handleRemove"
        :before-remove="beforeRemove"
        :on-success="handleSuccess"
        :limit="limit"
        accept="accept"
        :file-list="fileList"
        :auto-upload="false"
        :multiple="multiple"
      >
        <i class="el-icon-upload"></i>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <div class="el-upload__tip" slot="tip">
          <div v-html="message"></div>
        </div>
      </el-upload>
      <div class="dialog-footer">
        <el-button
          type="primary"
          :loading="uploadLoading"
          @click="startUpload(false)"
          :disabled="isDisabled"
          size="small"
        >
          {{ okText }}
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
import { request, Storage } from "crm-base";
import Modal from "./components/modal";

export default {
  name: "ImportModal",
  props: {
    moduleName: String,
    uploadApi: String,
    okText: {
      type: String,
      default: "开始上传",
    },
    message: {
      type: String,
      default: "只能上传excel文件，且不超过40M",
    },
    limit: {
      type: Number,
      default: 40,
    },
    accept: {
      type: String,
      default: ".xls, .xlsx",
    },
    multiple: {
      type: Boolean,
      default: false,
    },
    modalConfig: {
      type: Object,
      default: () => ({
        title: "导入文件",
        visible: false,
        type: "Modal",
        width: "50%",
      }),
    },
  },
  components: {
    Modal,
  },
  data() {
    return {
      Storage,
      fileList: [],
      tableList: [],
      isUpload: false,
      files: [],
      uploadLoading: false,
      isDisabled: true, // 按钮状态
      uploadUrl: "",
      headers: {},
    };
  },
  created() {
    if (this.moduleName) {
      this.uploadUrl = `/crm-venus/v1/venus/files/fileUpload/${this.moduleName}`;
    }

    let user = Storage.l.get("userInfo", true);
    if (user && user.jwt) {
      this.headers = {
        jwt: user.jwt,
      };
    }
  },
  methods: {
    /** @desc 按钮关闭事件 */
    dialog_btnClose() {
      // eslint-disable-next-line vue/no-mutating-props
      this.modalConfig = {
        ...this.modalConfig,
        visible: false,
      };
      this.uploadLoading = false;
      this.$emit("cancel");
    },
    /**
     * @description: 设置导入导出调用结果
     */
    setUploadResult({ api, param }) {
      this.uploadLoading = true;
      request
        .post(api, {
          ...param,
        })
        .then((res) => {
          this.uploadLoading = false;
          if (!res.success) return this.$message.error(res.message);
          this.$emit("ok", res);
        })
        .catch(() => {
          this.uploadLoading = false;
        });
    },
    // 开始上传
    startUpload() {
      if (!this.tableList.length) {
        return this.$message.error("请上传导入文件");
      }

      if (this.uploadApi) {
        this.setUploadResult({
          api: this.uploadApi,
          param: {
            fileCode: this.tableList[0] && this.tableList[0].id,
          },
        });
      }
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
        this.isDisabled = false;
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
    handlePreview(file) {},
    handleSuccess(res) {},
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
