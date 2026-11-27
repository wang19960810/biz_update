<!--
 * @Author: lei.chen
 * @Date: 2023-12-12 14:10:12
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-03-01 11:03:18
 * @Description: 
-->
<template>
  <div class="export-form">
    <div class="export-box">
      <div class="menu">
        <div class="title">选择迁出菜单</div>
        <MenuPage @cellClick="menuClick" @changeExportData="changeExportData" />
      </div>
      <div class="list">
        <div class="title">选择迁出列表</div>
        <TablePage
          :paramObject="paramObject"
          @cellClick="templateClick"
          @changeExportData="changeExportData"
        />
      </div>
      <div class="dict">
        <div class="title">选择迁出数据字典</div>
        <DictPage
          :paramObject="paramObject"
          @changeExportData="changeExportData"
        />
      </div>
    </div>
    <div class="export-submit">
      <el-button type="primary" :loading="this.loading" @click="onExport"
        >导出</el-button
      >
    </div>
  </div>
</template>
<script>
import TablePage from "./table";
import MenuPage from "./menu_table";
import DictPage from "./dict";
import { request } from "crm-base";
import { download } from "crm-ui";

export default {
  name: "DataExport",
  components: {
    TablePage,
    MenuPage,
    DictPage,
  },
  data() {
    return {
      loading: false,
      paramObject: {
        parentCode: "", // 当前菜单编码
        parentCodeList: [], // 当前选中菜单编码
        functionCodeList: [], // 当前选中模版编码
      },
      exportObject: new Map(), // 选中导出的集合
    };
  },
  methods: {
    async onImport() {
      this.modalConfig = {
        ...this.modalConfig,
        visible: true,
      };
    },
    async onExport() {
      let list = this.formatData(Array.from(this.exportObject.values()));

      if (!list.length) {
        this.$message.error("请选择要迁移的模版");
        return false;
      }
      this.loading = true;
      const res = await request
        .post(
          "/crm-mdm/v1/competence/competenceTransfer/generateTransferFile",
          list
        )
        .catch(() => {
          this.loading = false;
        });

      if (res.success && res.result) {
        let code = res.result.transferFileCode;
        let time = new Date().getTime();
        download(
          `/crm-venus/v1/venus/files/download/${code}.id`,
          `菜单迁移文件-${time}`
        );
      }
      this.loading = false;
    },
    formatData(data) {
      if (!data.length) return [];
      let list = data.filter((item) => item.lists.length);
      return list.map((item) => {
        return {
          competenceCode: item.code,
          dictTypeCodes: item.dicts.length
            ? item.dicts.map((item) => item.dictTypeCode)
            : [],
          functionCodes: item.lists
            ? item.lists.map((item) => item.functionCode)
            : [],
        };
      });
    },
    menuClick(val) {
      let { parentCode } = val;
      this.paramObject = {
        ...this.paramObject,
        parentCode,
      };
    },
    templateClick(val) {
      let { functionCodeList } = val;
      this.paramObject = {
        ...this.paramObject,
        functionCodeList,
      };
    },
    /**
     *
     * @param {*} key 菜单编码
     * @param {*} type 0: 菜单 1: 模版 2:字典
     * @param {*} data type对应，需要更新数据
     * @param {*} flag 删除标识
     */
    changeExportData(key, type, data, flag = false) {
      let _tmp = {
        lists: [],
        dicts: [],
      };

      let map = this.exportObject;
      if (!map.has(key)) {
        if (type === 0) {
          _tmp = {
            ..._tmp,
            ...data,
          };
        } else if (type === 1) {
          _tmp.lists = data;
        } else if (type === 2) {
          _tmp.dicts = data;
        }
        map.set(key, _tmp);
      } else {
        if (!flag) {
          let temp = map.get(key);
          if (type === 1) {
            temp.lists = data;
          } else if (type === 2) {
            temp.dicts = data;
          }
          map.set(key, temp);
        } else {
          if (type === 0) {
            map.delete(key);
          }
        }
      }
    },
  },
};
</script>

<style lang="less" scoped>
.export-form {
  height: 100%;
}
.export-submit {
  border-top: 1px solid #ccc;
  height: 60px;
  line-height: 60px;
  display: flex;
  align-items: center;
  justify-content: end;
}
.export-box {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  height: calc(100vh - 130px);
  overflow: hidden;
  .menu {
    flex: 1;
    margin-right: 15px;
  }
  .list {
    flex: 1;
    margin-right: 15px;
  }
  .dict {
    width: 450px;
  }
  .menu,
  .list,
  .dict {
    overflow: hidden;
    .title {
      height: 30px;
      line-height: 30px;
      font-weight: 700;
      font-size: 14px;
    }
    .page {
      min-width: 100%;
    }
  }
}
</style>
