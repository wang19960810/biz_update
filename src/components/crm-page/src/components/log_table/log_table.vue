<template>
  <div>
    <vxe-table row-key row-id="id" ref="xTable1" :data="tableData">
      <vxe-table-column
        title="最近更新人姓名"
        field="createName"
        width="15%"
      ></vxe-table-column>
      <vxe-table-column
        title="最近更新时间"
        field="createTime"
        width="15%"
      ></vxe-table-column>
      <vxe-table-column title="操作类型" field="operationType" width="15%">
        <template #default="{ row }">
          <span>{{ getDictCode(row.operationType) }}</span>
        </template>
      </vxe-table-column>
      <vxe-table-column title="更新内容" field="compareResult" width="55%">
        <template v-slot="{ row }">
          <el-button type="text" @click="openModal(row)">
            <span
                v-if="!row.noStr"
              style="padding-top: 2px"
              v-for="(item, index) in row.compareResult"
              :key="index"
              >{{ item }}<br
            /></span>
            <span v-else>查看</span>
          </el-button>
        </template>
      </vxe-table-column>
    </vxe-table>
    <el-pagination
      class="paginations"
      @size-change="handleSizeChange"
      @current-change="handleCurrentChange"
      :current-page="tablePage.currentPage"
      :page-sizes="paginationSize"
      :page-size="tablePage.pageSize"
      layout="total, sizes, prev, pager, next, jumper"
      align="right"
      :total="tablePage.total"
    >
    </el-pagination>
    <!-- 弹框 -->
    <Modal :modalConfig="modalConfig" ref="modalForm" @onClose="closeModal">
      <LogDetail :logDetail="logDetail" />
    </Modal>
  </div>
</template>

<script>
import { request } from "crm-base";
import Modal from "../modal/components/full.vue";
import LogDetail from "./components/log_detail.vue";

export default {
  name: "log",
  components: {
    Modal,
    LogDetail,
  },
  props: {
    formConfig: Object,
  },
  data() {
    return {
      modalConfig: {
        title: "日志详情",
        visible: false,
      },
      logDetail: null,
      tableData: [],
      dictCodeList: [],
      tablePage: {
        total: 0,
        currentPage: 1,
        pageSize: 10,
      },
      paginationSize: [10, 15, 20, 50],
    };
  },
  created() {
    this.getdictory();
    this.getList();
  },
  methods: {
    handleSizeChange(val) {
      this.tablePage.pageSize = val;
      this.tablePage.currentPage = 1;
      this.getList();
    },
    handleCurrentChange(val) {
      this.tablePage.currentPage = val;
      this.getList();
    },
    // 获取日志列表
    getList() {
      request
        .get("/crm-mdm/v1/businessLog/businessLog/findByConditions", {
          pageNum: this.tablePage.currentPage,
          pageSize: this.tablePage.pageSize,
          page: this.tablePage.currentPage,
          size: this.tablePage.pageSize,
          onlyKey: this.formConfig.row.ID
            ? this.formConfig.row.ID
            : this.formConfig.row.id,
          ParentCode: this.$store.state.navigate.functionCode,
          accessType: "engine",
        })
        .then((res) => {
          if (res.success) {
            if (res.result.records.length) {
              let data = res.result.records.map((v) => {
                let temp = [];
                if (v.compareResult != "{}") {
                  let newJson = JSON.parse(JSON.stringify(v.compareResultJson));
                  for (let key in newJson) {
                    temp.push(key + ":" + newJson[key]);
                  }
                }

                const  compareResult = temp.filter((v, i) => i < 3)
                const noStr = compareResult.length && compareResult.every(item => item.indexOf("Object") !== -1)

                return {
                  ...v,
                  noStr,
                  compareResult: temp.filter((v, i) => i < 3),
                };
              });
              this.tableData = data;
              this.tablePage = {
                ...this.tablePage,
                total: res.result.total,
                currentPage: res.result.current,
              };
            }
          }
        });
    },
    // 查看
    openModal(row) {
      this.logDetail = row;
      this.modalConfig.visible = true;
    },
    getdictory() {
      request
        .get("/crm-mdm/v1/dictionary/dictdata/findContainExtendByConditions", {
          dictTypeCode: "operationType",
        })
        .then((res) => {
          if (res.success) {
            this.dictCodeList = res.result;
          }
        });
    },
    getDictCode(code) {
      const temp = this.dictCodeList.filter((v) => v.dictCode === code);
      if (temp.length) {
        return temp[0].dictValue;
      } else {
        return code;
      }
    },
    // 关闭弹窗
    closeModal() {
      this.modalConfig.visible = false;
    },
  },
};
</script>

<style lang="less" scoped>
.paginations {
  padding: 10px 0;
}
/deep/ .vxe-table--render-default .vxe-cell {
  text-align: center !important;
}
</style>
