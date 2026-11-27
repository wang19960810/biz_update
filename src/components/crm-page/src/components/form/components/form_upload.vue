<template>
  <div>
    <el-upload
      class="upload-demo"
      action="/crm-venus/v1/venus/files/fileUpload/1"
      :headers="header"
      :disabled="disabled"
      :on-progress="changeProgress"
      :show-file-list="false"
      :before-upload="beforeUpload"
      :on-preview="handlePreview"
      :before-remove="beforeRemove"
      :on-success="handleSuccess"
      :limit="limit"
      :accept="accept || ''"
      :on-exceed="handleExceed"
      :file-list="fileList"
    >
      <el-button size="small" type="primary" :disabled="disabled"
        >点击上传</el-button
      >
      <div slot="tip" class="el-upload__tip">
        {{ fileMsg ? fileMsg : "只能上传jpg/png文件，且不超过500kb" }}
      </div>
      <div slot="tip">
        <div v-for="(item, index) in fileList" class="file-list" :key="index">
          <i class="el-icon-tickets"></i>
          <div class="file-name">
            {{ item.originalFileName || item.fileName }}
          </div>
          <a
            :href="item.url"
            :download="item.originalFileName || item.fileName"
          >
            <i v-if="!customDownloadBtn" class="el-icon-download"></i>
            <slot v-else name="customDownloadBtn" />
          </a>
          <i
            v-if="!disabled"
            class="el-icon-close"
            @click="handleRemove(item, index)"
          ></i>
          <slot name="expandComponent" :dataItem="item" :itemIndex="index" />
        </div>
        <el-progress v-if="onUpload" :percentage="progress"></el-progress>
      </div>
    </el-upload>
    <div v-if="showFileList" class="file-list-detail">
      <div v-for="(item, index) in fileList" class="file-list" :key="index">
        <i class="el-icon-tickets"></i>
        <div class="file-name">
          {{ item.originalFileName || item.fileName }}
        </div>
        <a :href="item.url" :download="item.originalFileName || item.fileName"
          ><i class="el-icon-download"></i
        ></a>
      </div>
    </div>
  </div>
</template>

<script>
import { Storage, request } from "crm-base";
import { download } from "../../../utils";

export default {
  props: {
    value: {
      type: Array,
      default: () => [],
    },
    limit: {
      type: Number,
      default: 999,
    },
    accept: String,
    disabled: Boolean,
    fileMsg: String,
    buttonClass: String,
    limitSize: {
      type: String,
      default: "",
    },
    limitAccept: String,
    fileSize: {
      type: String,
      default: () => "50",
    },
    // 自定义下载按钮
    customDownloadBtn: Boolean,
  },
  data() {
    return {
      Storage,
      isUpload: false,
      onUpload: false,
      progress: 0,
      fileAccept: "",
      urlPathPrefix: process.env.VUE_APP_BASE_API,
      header: this.$store.state.header,
    };
  },
  computed: {
    fileList() {
      let fileList = [];
      if (this.value && this.value.length) {
        this.value.forEach((v) => {
          let url;
          if (v.fileCode) {
            url = `/crm-venus/v1/venus/files/download/${v.fileCode}.id`;
          } else {
            url = `/crm-venus/v1/venus/files/download?relativeLocal=${v.relativeLocal}&fileName=${v.fileName}`;
          }
          fileList.push({
            ...v,
            url: url,
            fileName: v.file ? v.file.fileName : v.fileName,
          });
        });
        console.log("FILELIST", fileList);
      }
      return fileList;
    },
  },
  created() {
    this.getSizeAndAccept();
  },
  methods: {
    /**
     * 获取配置的文件大小和格式
     */
    getSizeAndAccept() {
      const params = ["upload_limit"];
      request
        .get("/crm-mdm/v1/dictionary/dictdata/findByDictTypeCodeList", {
          dictTypeCodeList: params,
        })
        .then((res) => {
          if (res.success) {
            const uploadLimit = res.result.upload_limit || [];
            const limit = uploadLimit.find(
              (a) => a.dictCode === this.limitSize
            );
            const accept = uploadLimit.find(
              (a) => a.dictCode === this.limitAccept
            );
            if (accept && accept.dictValue) {
              accept.dictValue = `.${accept.dictValue.split(",").join(",.")}`;
            }
            this.fileSize = limit ? limit.dictValue : this.fileSize;
            this.fileAccept = accept ? accept.dictValue : "*";
          }
        });
    },
    beforeUpload(files) {
      this.progress = 0;
      this.onUpload = true;
      const { name, size } = files;
      let fileType = name.split(".")[name.split(".").length - 1];
      fileType = fileType.toLowerCase();
      const isLt10M = size / 1024 / 1024 <= Number(this.fileSize);
      if (this.limitAccept) {
        if (
          this.fileAccept &&
          this.fileAccept.indexOf(fileType) === -1 &&
          !this.fileAccept.includes("*")
        ) {
          this.isUpload = true;
          this.onUpload = false;
          this.$message.warning(
            `当前限制选择 ${this.fileAccept} 类型件，本次选择了错误文件`
          );
          return false;
        }
      }
      if (this.accept) {
        if (
          this.accept &&
          this.accept.indexOf(fileType) === -1 &&
          !this.accept.includes("*")
        ) {
          this.isUpload = true;
          this.onUpload = false;
          this.$message.warning(
            `当前限制选择 ${this.accept} 类型件，本次选择了错误文件`
          );
          return false;
        }
      }

      if (!isLt10M) {
        this.isUpload = true;
        this.onUpload = false;
        this.$message.error(`上传文件大小不超过${this.fileSize}MB`);
        return false;
      }
      return true;
    },
    handleRemove(file, index) {
      this.$confirm(
        `确定移除 ${file.originalFileName || file.fileName || file.name}？`
      ).then(
        (res) => {
          if (res === "confirm") {
            this.value.splice(index, 1);
            // this.value.forEach((v, k) => {
            //   if (v.url === file.url) {
            //     this.value.splice(k, 1);
            //   }
            // });
          }
        },
        () => {}
      );
    },
    handlePreview(file) {
      console.log(file);
    },
    handleSuccess(res) {
      this.isUpload = false;
      console.log("返回结果：", res);
      if (res.success && res.data && res.data.length) {
        // res.data.forEach((item) => {
        //   this.value.push({
        //     ...item,
        //     url: this.urlPathPrefix + item.relativeLocal + item.fileName,
        //     urlPath: item.relativeLocal + item.fileName,
        //     urlPathPrefix: this.urlPathPrefix,
        //     objectName: item.fileName,
        //   });
        //   this.$emit("onGetFileList", this.value);
        // });
        const list = res.data.map((item) => ({
          ...item,
          url: this.urlPathPrefix + item.relativeLocal + item.fileName,
          urlPath: item.relativeLocal + item.fileName,
          urlPathPrefix: this.urlPathPrefix,
          objectName: item.fileName,
        }));
        this.value.push(...list);
        this.$emit("onGetFileList", this.value);
      }
    },
    handleExceed(files, fileList) {
      console.log(files, fileList);
      // this.$message.warning(
      //   `当前限制选择 3 个文件，本次选择了 ${
      //     files.length
      //   } 个文件，共选择了 ${files.length + fileList.length} 个文件`,
      // );
    },
    beforeRemove(file) {
      if (!this.isUpload) {
        return this.$confirm(`确定移除 ${file.name}？`);
      }
      this.isUpload = false;

      return true;
    },
    changeProgress(event, file) {
      const progress = setInterval(() => {
        // this.progress = file.percentage;
        this.progress = Math.round(
          (file.percentage * Math.pow(10, 0)) / Math.pow(10, 0)
        ).toFixed(0);
        if (file.percentage === 100) {
          clearInterval(progress);
          setTimeout(() => {
            this.onUpload = false;
            this.progress = 0;
          }, 1000);
        }
      }, 30);
    },
    // 文件下载
    downloadfile(files) {
      download(`${files.url}`, files.name);
    },
  },
};
</script>

<style lang="less" scoped>
.file-list {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  line-height: 18px;
  .file-name {
    flex: 1;
    padding: 0 10px;
    width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    &:hover {
      background: rgba(0, 0, 0, 0.1);
    }
  }
  > i {
    padding: 0 5px;
  }
}
.file-list-detail {
  padding: 10px 0;
}
</style>
