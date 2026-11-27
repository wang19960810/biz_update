<!--
 * @Autor: yzr
 * @Date: 2022-07-27 14:31:38
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-03-11 16:01:47
 * @Description: 
-->
<template>
  <div class="view-edit">
    <el-form :model="formData" label-width="100px" label-position="right">
      <el-row :gutter="40">
        <el-col :span="11">
          <el-form-item label="选择系统">
            <el-select v-model="formData.sysCode">
              <el-option
                v-for="(item, index) in sysList"
                :key="index"
                :label="item"
                :value="item"
              ></el-option>
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="11">
          <el-form-item label="选择数据集">
            <div @click="showData()">
              <el-input
                v-model="formData.dataName"
                readOnly
                placeholder="点击选择数据集"
              ></el-input>
            </div>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="40">
        <el-col :span="11">
          <el-form-item label="数据视图编码">
            <el-input
              v-model="formData.dataViewCode"
              placeholder="输入数据视图编码"
            ></el-input>
          </el-form-item>
        </el-col>
        <el-col :span="11">
          <el-form-item label="数据视图名称">
            <el-input
              v-model="formData.remark"
              placeholder="数据视图名称"
            ></el-input>
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <el-tabs v-model="activeName">
      <el-tab-pane label="系统参数" name="system">
        <vxe-table
          v-loading="loading"
          ref="sysTable"
          :data="tableData.parameters"
          :resizable="true"
        >
          <vxe-column field="parameterName" title="字段名"></vxe-column>
          <vxe-column field="parameterClassName" title="数据类型"></vxe-column>
          <vxe-column
            field="origin"
            title="来源"
            :title-help="{ message: '字段来源类型' }"
          >
            <template v-slot="{ row }">
              <el-select v-model="row.origin" @change="forceupdate">
                <el-option
                  v-for="(item, index) in row.originList"
                  :key="index"
                  :label="item.bindTypeCnName"
                  :value="item.bindType"
                ></el-option>
              </el-select>
            </template>
          </vxe-column>
          <vxe-column
            field="default"
            title="默认值"
            :title-help="{ message: '数据来源涉及范围' }"
          >
            <template v-slot="{ row }">
              <span v-if="noEditList.includes(row.origin)">当前登录人</span>
              <el-button v-else type="text" @click="showData()">配置</el-button>
            </template>
          </vxe-column>
          <vxe-column field="nullable" title="是否可为空" width="100px">
            <template v-slot="{ row }">
              <el-switch
                v-model="row.nullable"
                :active-value="true"
                :inactive-value="false"
                @change="forceupdate"
              ></el-switch>
            </template>
          </vxe-column>
        </vxe-table>
      </el-tab-pane>

      <el-tab-pane label="查询配置" name="search">
        <vxe-table
          v-loading="loading"
          ref="searchConfig"
          row-id="fieldName"
          :row-config="{ useKey: true, isHover: true }"
          :edit-config="{ trigger: 'click', mode: 'cell', showStatus: true }"
          :data="tableData.metaDataFields"
          :tree-config="{ transform: true, expandAll: true }"
          :edit-rules="validRules"
          :resizable="true"
          class="searchConfig"
          :row-class-name="rowClassName"
          show-overflow
          :height="screenHeight"
        >
          <vxe-column
            type="seq"
            fixed="left"
            width="50"
            title="序号"
          ></vxe-column>
          <vxe-column
            field="fieldName"
            title="字段"
            width="180px"
            fixed="left"
            tree-node
          ></vxe-column>
          <vxe-column
            field="fieldComment"
            title="字段名"
            :edit-render="{}"
            width="180px"
            fixed="left"
          >
            <template #default="scope">
              <el-input
                v-if="!scope.row.parentId"
                v-model="scope.row.fieldComment"
                @input="() => forceupdate(scope)"
              ></el-input>
            </template>
            <template #edit="scope">
              <el-input
                v-if="!scope.row.parentId"
                :clearable="true"
                v-model="scope.row.fieldComment"
                @input="() => forceupdate(scope)"
              ></el-input>
            </template>
          </vxe-column>
          <vxe-column
            field="javaClassName"
            title="数据类型"
            width="180px"
          ></vxe-column>
          <vxe-column
            field="equrl"
            title="操作符"
            width="150px"
            :edit-render="{}"
            :title-help="{ message: '选择筛选生效条件' }"
          >
            <template #default="scope">
              <vxe-select v-model="scope.row.equrl" v-if="scope.row.parentId">
                <vxe-option
                  v-for="(param, index) in scope.row.paramList"
                  :key="index"
                  :label="param.bindTypeCnName"
                  :value="param.bindType"
                ></vxe-option>
              </vxe-select>
            </template>
            <template #edit="scope">
              <vxe-select
                v-model="scope.row.equrl"
                v-if="scope.row.parentId"
                :clearable="true"
                @change="(e) => setPlaceHolder(e.value, scope)"
              >
                <vxe-option
                  v-for="(param, index) in scope.row.paramList"
                  :key="index"
                  :label="param.bindTypeCnName"
                  :value="param.bindType"
                ></vxe-option>
              </vxe-select>
            </template>
          </vxe-column>
          <vxe-column
            field="components"
            title="控件类型"
            width="150px"
            :edit-render="{}"
            :title-help="{ message: '选择用于筛选的控件' }"
          >
            <template #default="scope">
              <vxe-select
                v-model="scope.row.components"
                v-if="scope.row.parentId"
                @change="
                  (e) => {
                    forceupdate(scope), controlChange(scope, e);
                  }
                "
              >
                <vxe-option
                  v-for="(item, index) in setComponents(
                    scope.row.javaClassName
                  )"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                  :disabled="componentsDisable(item.value, scope)"
                ></vxe-option>
              </vxe-select>
            </template>
            <template #edit="scope">
              <vxe-select
                v-model="scope.row.components"
                v-if="scope.row.parentId"
                :clearable="true"
                @change="
                  (e) => {
                    forceupdate(scope), controlChange(scope, e);
                  }
                "
              >
                <vxe-option
                  v-for="(item, index) in setComponents(
                    scope.row.javaClassName
                  )"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                  :disabled="componentsDisable(item.value, scope)"
                ></vxe-option>
              </vxe-select>
            </template>
          </vxe-column>
          <vxe-column
            field="multilineSeparatorInfo"
            title="多行查询间隔符"
            :edit-render="{}"
            align="center"
            width="120px"
          >
            <template #default="scope">
              <vxe-select
                v-model="scope.row.multilineSeparatorInfo"
                :multiple="true"
                v-if="
                  scope.row.parentId &&
                  ['in', 'notin'].includes(scope.row.equrl) &&
                  scope.row.components === 'Input_StringArray'
                "
              >
                <vxe-option
                  v-for="(param, index) in splitType"
                  :key="index"
                  :label="param.label"
                  :value="param.value"
                ></vxe-option>
              </vxe-select>
            </template>
            <template #edit="scope">
              <vxe-select
                v-model="scope.row.multilineSeparatorInfo"
                v-if="
                  scope.row.parentId &&
                  ['in', 'notin'].includes(scope.row.equrl) &&
                  scope.row.components === 'Input_StringArray'
                "
                :clearable="true"
                :multiple="true"
                @change="(e) => setPlaceHolder(e.value, scope)"
              >
                <vxe-option
                  v-for="(param, index) in splitType"
                  :key="index"
                  :label="param.label"
                  :value="param.value"
                ></vxe-option>
              </vxe-select>
            </template>
          </vxe-column>
          <vxe-column
            field="required"
            title="查询是否必填"
            :edit-render="{}"
            align="center"
            width="80px"
          >
            <template #default="scope">
              <el-switch
                v-if="scope.row.parentId"
                v-model="scope.row.required"
                @change="(e) => mustChange(e, scope.row)"
              ></el-switch>
            </template>
            <template #edit="scope">
              <el-switch
                v-if="scope.row.parentId"
                v-model="scope.row.required"
                @change="(e) => mustChange(e, scope.row)"
              ></el-switch>
            </template>
          </vxe-column>
          <vxe-column
            field="defaultCondition"
            title="查询条件默认值"
            width="150px"
            :edit-render="{}"
          >
            <template #default="scope">
              <div v-if="scope.row.parentId">
                <div
                  v-if="
                    ['Select_String', 'Select_StringArray'].includes(
                      scope.row.components
                    )
                  "
                >
                  <searchSelect
                    :scope="scope"
                    :defaultValueJson="scope.row.defaultValueJson"
                    :formData="formData"
                    @data="(e) => exportData(e, scope)"
                  ></searchSelect>
                </div>
                <div
                  v-else-if="
                    ['Input_String', 'Input_StringArray'].includes(
                      scope.row.components
                    )
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    :placeholder="
                      scope.row.components == 'Input_StringArray'
                        ? '请输入(用逗号隔开)'
                        : '请输入'
                    "
                  ></vxe-input>
                </div>
                <div
                  v-else-if="['Input_Integer'].includes(scope.row.components)"
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    type="integer"
                    placeholder="请输入整数"
                  ></vxe-input>
                </div>
                <div
                  v-else-if="
                    ['Input_BigDecimal'].includes(scope.row.components)
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    type="float"
                    placeholder="请输入数字(小数)"
                  ></vxe-input>
                </div>
                <!-- 日期时间选择 -->
                <div
                  v-else-if="
                    [
                      'Input_DateTime',
                      'Input_String_DateTime',
                      'Input_Date',
                      'Input_String_Date',
                      'Input_DateMonth',
                      'Input_String_DateMonth',
                      'Input_String_Year',
                      'Input_String_Month',
                    ].includes(scope.row.components) &&
                    ['=', '!=', 'in', 'notin'].includes(scope.row.equrl)
                  "
                  class="select-flex"
                >
                  <template
                    v-if="
                      scope.row.components == 'Input_DateTime' ||
                      scope.row.components == 'Input_String_DateTime'
                    "
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期和时间选择"
                      type="datetime"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="
                      scope.row.components == 'Input_Date' ||
                      scope.row.components == 'Input_String_Date'
                    "
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年月日)"
                      type="date"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="scope.row.components == 'Input_String_Year'"
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年)"
                      type="year"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="scope.row.components == 'Input_String_Month'"
                  >
                    <vxe-select
                      v-model="scope.row.defaultCondition"
                      placeholder="请选择月份"
                      clearable
                      @clear="clearValue(scope, e)"
                    >
                      <vxe-option
                        v-for="(item, index) in dateMonths"
                        :key="index"
                        :label="item.label"
                        :value="item.value"
                      ></vxe-option>
                    </vxe-select>
                  </template>
                  <template v-else>
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年月)"
                      type="month"
                    ></vxe-input>
                  </template>
                </div>
                <!-- 时间范围类选择 -->
                <div
                  v-else-if="
                    [
                      'Input_DateTime',
                      'Input_String_DateTime',
                      'Input_Date',
                      'Input_String_Date',
                      'Input_DateMonth',
                      'Input_String_DateMonth',
                      'Input_String_Year',
                      'Input_String_Month',
                    ].includes(scope.row.components) &&
                    ['>=', '<=', '<', '>'].includes(scope.row.equrl)
                  "
                  class="select-flex"
                >
                  <vxe-select
                    v-model="scope.row.defaultCondition"
                    placeholder="请选择"
                    :clearable="true"
                    @change="
                      (e) => {
                        forceupdate(scope), dateSelectChange(e, scope);
                      }
                    "
                    @clear="clearValue(scope, e)"
                  >
                    <vxe-option
                      v-for="(item, index) in dateTypes"
                      :key="index"
                      :label="item.label"
                      :value="item.value"
                      :disabled="componentsDisable(item.value, scope)"
                    ></vxe-option>
                  </vxe-select>
                  <el-button
                    v-if="scope.row.defaultCondition == 'custom'"
                    style="margin-left: 10px"
                    type="text"
                    @click="showDialog(scope)"
                    >{{
                      scope.row.defaultValueJson.defaultValue
                        ? scope.row.defaultValueJson.defaultValue
                        : "选择"
                    }}</el-button
                  >
                  <el-dialog
                    v-bind="dateModalConfig"
                    :title="setDialogTitle(scope.row.components)"
                    :visible.sync="scope.row.visible"
                    :append-to-body="true"
                  >
                    <div class="dialog_content">
                      <vxe-input
                        @clear="clearValue(scope)"
                        clearable
                        :editable="false"
                        v-model="scope.row.customTime"
                        :placeholder="setDialogTitle(scope.row.components)"
                        :type="setDateType(scope.row.components)"
                      ></vxe-input>
                    </div>
                    <span slot="footer" class="dialog-footer">
                      <el-button type="primary" @click="onDateSubmit(scope)"
                        >确 定</el-button
                      >
                      <el-button @click="closeDateModal(scope)"
                        >取 消</el-button
                      >
                    </span>
                  </el-dialog>
                </div>
                <!-- 时分秒选择器 -->
                <div
                  v-else-if="
                    ['Input_Time'].includes(scope.row.components) &&
                    ['=', '!=', 'in', 'notin'].includes(scope.row.equrl)
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    v-model="scope.row.defaultCondition"
                    placeholder="时间选择"
                    :editable="false"
                    type="time"
                    clearable
                  ></vxe-input>
                </div>
              </div>
            </template>
            <template #edit="scope">
              <div v-if="scope.row.parentId">
                <div
                  v-if="
                    ['Select_String', 'Select_StringArray'].includes(
                      scope.row.components
                    )
                  "
                >
                  <searchSelect
                    :scope="scope"
                    :defaultValueJson="scope.row.defaultValueJson"
                    :formData="formData"
                    @data="(e) => exportData(e, scope)"
                  ></searchSelect>
                </div>
                <div
                  v-else-if="
                    ['Input_String', 'Input_StringArray'].includes(
                      scope.row.components
                    )
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    :placeholder="
                      scope.row.components == 'Input_StringArray'
                        ? '请输入(用逗号隔开)'
                        : '请输入'
                    "
                  ></vxe-input>
                </div>
                <div
                  v-else-if="['Input_Integer'].includes(scope.row.components)"
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    type="integer"
                    placeholder="请输入整数"
                  ></vxe-input>
                </div>
                <div
                  v-else-if="
                    ['Input_BigDecimal'].includes(scope.row.components)
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    @change="(e, event) => inputChange(e, scope)"
                    clearable
                    v-model="scope.row.defaultCondition"
                    type="float"
                    placeholder="请输入数字(小数)"
                  ></vxe-input>
                </div>
                <!-- 日期时间选择 -->
                <div
                  v-else-if="
                    [
                      'Input_DateTime',
                      'Input_String_DateTime',
                      'Input_Date',
                      'Input_String_Date',
                      'Input_DateMonth',
                      'Input_String_DateMonth',
                      'Input_String_Year',
                      'Input_String_Month',
                    ].includes(scope.row.components) &&
                    ['=', '!=', 'in', 'notin'].includes(scope.row.equrl)
                  "
                  class="select-flex"
                >
                  <template
                    v-if="
                      scope.row.components == 'Input_DateTime' ||
                      scope.row.components == 'Input_String_DateTime'
                    "
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期和时间选择"
                      type="datetime"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="
                      scope.row.components == 'Input_Date' ||
                      scope.row.components == 'Input_String_Date'
                    "
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年月日)"
                      type="date"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="scope.row.components == 'Input_String_Year'"
                  >
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年)"
                      type="year"
                    ></vxe-input>
                  </template>
                  <template
                    v-else-if="scope.row.components == 'Input_String_Month'"
                  >
                    <vxe-select
                      v-model="scope.row.defaultCondition"
                      placeholder="请选择月份"
                      clearable
                      @clear="clearValue(scope, e)"
                    >
                      <vxe-option
                        v-for="(item, index) in dateMonths"
                        :key="index"
                        :label="item.label"
                        :value="item.value"
                      ></vxe-option>
                    </vxe-select>
                  </template>
                  <template v-else>
                    <vxe-input
                      @clear="clearValue(scope)"
                      clearable
                      :editable="false"
                      v-model="scope.row.defaultCondition"
                      placeholder="日期选择器(年月)"
                      type="month"
                    ></vxe-input>
                  </template>
                </div>
                <!-- 时间范围类选择 -->
                <div
                  v-else-if="
                    [
                      'Input_DateTime',
                      'Input_String_DateTime',
                      'Input_Date',
                      'Input_String_Date',
                      'Input_DateMonth',
                      'Input_String_DateMonth',
                      'Input_String_Year',
                      'Input_String_Month',
                    ].includes(scope.row.components) &&
                    ['>=', '<=', '<', '>'].includes(scope.row.equrl)
                  "
                  class="select-flex"
                >
                  <vxe-select
                    v-model="scope.row.defaultCondition"
                    placeholder="请选择"
                    :clearable="true"
                    @change="
                      (e) => {
                        forceupdate(scope), dateSelectChange(e, scope);
                      }
                    "
                    @clear="clearValue(scope, e)"
                  >
                    <vxe-option
                      v-for="(item, index) in dateTypes"
                      :key="index"
                      :label="item.label"
                      :value="item.value"
                      :disabled="componentsDisable(item.value, scope)"
                    ></vxe-option>
                  </vxe-select>
                  <el-button
                    v-if="scope.row.defaultCondition == 'custom'"
                    style="margin-left: 10px"
                    type="text"
                    @click="showDialog(scope)"
                    >{{
                      scope.row.defaultValueJson.defaultValue
                        ? scope.row.defaultValueJson.defaultValue
                        : "选择"
                    }}</el-button
                  >
                  <el-dialog
                    v-bind="dateModalConfig"
                    :title="setDialogTitle(scope.row.components)"
                    :visible.sync="scope.row.visible"
                    :append-to-body="true"
                  >
                    <div class="dialog_content">
                      <vxe-input
                        @clear="clearValue(scope)"
                        clearable
                        :editable="false"
                        v-model="scope.row.customTime"
                        :placeholder="setDialogTitle(scope.row.components)"
                        :type="setDateType(scope.row.components)"
                      ></vxe-input>
                    </div>
                    <span slot="footer" class="dialog-footer">
                      <el-button type="primary" @click="onDateSubmit(scope)"
                        >确 定</el-button
                      >
                      <el-button @click="closeDateModal(scope)"
                        >取 消</el-button
                      >
                    </span>
                  </el-dialog>
                </div>
                <!-- 时分秒选择器 -->
                <div
                  v-else-if="
                    ['Input_Time'].includes(scope.row.components) &&
                    ['=', '!=', 'in', 'notin'].includes(scope.row.equrl)
                  "
                >
                  <vxe-input
                    @clear="clearValue(scope)"
                    v-model="scope.row.defaultCondition"
                    placeholder="时间选择"
                    :editable="false"
                    type="time"
                    clearable
                  ></vxe-input>
                </div>
              </div>
            </template>
          </vxe-column>
          <vxe-column
            field="conditionName"
            title="搜索条件描述"
            :edit-render="{}"
            width="180"
            :title-help="{ message: '描述该筛选条件' }"
          >
            <template #default="scope">
              <el-input
                v-if="scope.row.parentId"
                v-model="scope.row.conditionName"
                @input="() => forceupdate(scope)"
              ></el-input>
            </template>
            <template #edit="scope">
              <el-input
                v-if="scope.row.parentId"
                :clearable="true"
                v-model="scope.row.conditionName"
                @input="() => forceupdate(scope)"
              ></el-input>
            </template>
          </vxe-column>
          <vxe-column
            field="mainQuery"
            title="顶部搜索"
            width="90px"
            align="center"
            :title-help="{ message: '是否展示到表格头部' }"
          >
            <template v-slot="{ row }">
              <el-switch
                v-model="row.mainQuery"
                v-if="row.parentId"
                @change="forceupdate"
              ></el-switch>
            </template>
          </vxe-column>
          <vxe-column
            field="sort"
            title="默认排序"
            width="90px"
            align="center"
            :title-help="{ message: '数据默认排序方式，仅能选择一个' }"
          >
            <template v-slot="{ row }">
              <el-switch
                v-if="!row.parentId"
                v-model="row.sort"
                @change="(e) => sortChange(e, row)"
              ></el-switch>
            </template>
          </vxe-column>
          <vxe-column field="showOrder" width="130px" title="搜索栏展示排序">
            <!-- :title-help="{ message: '按住后可以上下拖动排序' }" -->
            <template v-slot="{ row }">
              <div>
                <el-input-number
                  v-model="row.showOrder"
                  @change="(e) => customeSortChange(e, row)"
                  :size="row.parentId ? 'mini' : 'small'"
                  :min="1"
                  :max="fetchChildrenLength(row)"
                >
                </el-input-number>
                <!-- <span class="drag-btn">
                  <i class="el-icon-sort"></i>
                </span> -->
              </div>
            </template>
          </vxe-column>
          <vxe-column
            field="performanceRisk"
            title="性能提醒"
            width="90px"
            align="center"
            :title-help="{ message: '提示该列筛选时，可能会性能较低' }"
          >
            <template v-slot="{ row, rowIndex }">
              <el-switch
                v-if="!row.parentId"
                v-model="row.performanceRisk"
                @change="(e) => changePerform(e, row, rowIndex)"
              ></el-switch>
            </template>
          </vxe-column>
          <vxe-column title="操作" width="100px" fixed="right">
            <template v-slot="{ row, rowIndex }">
              <el-button
                v-if="!row.parentId"
                type="text"
                @click="addSearchLine(row, rowIndex)"
                >新增查询条件</el-button
              >
              <el-button
                v-else
                class="danger"
                type="text"
                @click="delSearchLine(row)"
                >删除</el-button
              >
            </template>
          </vxe-column>
        </vxe-table>
      </el-tab-pane>
      <el-tab-pane label="额外字段配置" name="intercept">
        <el-button style="margin-bottom: 10px" @click="addInterLine"
          >新增</el-button
        >
        <vxe-table
          v-loading="loading"
          ref="externalConfig"
          row-id="id"
          :data="tableData.databaseViewExternalFields"
          :resizable="true"
          :height="tableHeight"
        >
          <vxe-column field="code" title="字段名">
            <template v-slot="{ row }">
              <el-input v-model="row.fieldName"></el-input>
            </template>
          </vxe-column>
          <vxe-column field="code" title="字段描述">
            <template v-slot="{ row }">
              <el-input v-model="row.fieldCnName"></el-input>
            </template>
          </vxe-column>
          <vxe-column field="name" title="关联字段">
            <template v-slot="{ row }">
              <el-select
                v-model="row.interceptorCode"
                filterable
                remote
                reserve-keyword
                placeholder="请输入关键词"
                :remote-method="remoteMethod"
                :loading="interLoading"
              >
                <el-option
                  v-for="item in interOptions"
                  :key="item.code"
                  :label="item.name"
                  :value="item.code"
                >
                </el-option>
              </el-select>
            </template>
          </vxe-column>
          <vxe-column title="操作" width="100px" fixed="right">
            <template v-slot="{ row, rowIndex }">
              <el-button type="text" @click="delInterLine(rowIndex)"
                >删除</el-button
              >
            </template>
          </vxe-column>
        </vxe-table>
      </el-tab-pane>
    </el-tabs>

    <SelectConfig ref="dataRef" @onGetSelect="dataConfirm" />
  </div>
</template>

<script>
import { SelectConfig, Model } from "crm-page";
import { request } from "crm-base";
import Sortable from "sortablejs";
import search_select from "../components/search_select";
import _ from "xe-utils";
const numComponents = [
  {
    value: "Input_Integer",
    label: "数字输入框(整数)",
  },
  // {
  //   value: "Select_String",
  //   label: "下拉框",
  // },
];

const strComponents = [
  {
    value: "Input_String",
    label: "输入框",
  },
  {
    value: "Input_StringArray",
    label: "输入框(','号间隔)",
  },
  {
    value: "Select_String",
    label: "下拉框",
  },
  {
    value: "Select_StringArray",
    label: "下拉框多选",
  },
  {
    value: "Select_Tree",
    label: "树形下拉框(单选)",
  },
  {
    value: "Select_TreeArray",
    label: "树形下拉框(多选)",
  },
  {
    value: "Input_String_DateTime",
    label: "日期时间选择器",
  },
  {
    value: "Input_String_Date",
    label: "日期选择器(年月日)",
  },
  {
    value: "Input_String_DateMonth",
    label: "日期选择器(年月)",
  },
  {
    value: "Input_String_Year",
    label: "日期选择器(年)",
  },
  {
    value: "Input_String_Month",
    label: "日期选择器(月)",
  },
];

const boolComponents = [
  {
    value: "Select_String",
    label: "下拉框",
  },
];

const bigDecComponents = [
  {
    value: "Input_BigDecimal",
    label: "数字输入框(小数)",
  },
];

const dateComponents = [
  {
    value: "Input_DateTime",
    label: "日期时间选择器",
  },
  {
    value: "Input_Date",
    label: "日期选择器(年月日)",
  },
  {
    value: "Input_DateMonth",
    label: "日期选择器(年月)",
  },
  {
    value: "Input_Time",
    label: "时间选择器",
    disabled: true,
  },
];

export default {
  components: {
    SelectConfig,
    searchSelect: search_select,
  },
  data() {
    const nameValid = (data) => {
      let {
        cellValue,
        row,
        column: { title },
      } = data;
      if (!cellValue && row.parentId) {
        return new Error(`${title}不能为空`);
      }
    };
    const defaultSearchValid = (data) => {
      let {
        cellValue,
        row,
        column: { title },
      } = data;
      if (!cellValue && row.parentId && row.required) {
        return new Error(`${title}不能为空`);
      }
      if (
        cellValue == "custom" &&
        row.parentId &&
        row.required &&
        !row.defaultValueJson.defaultValue
      ) {
        return new Error(`${title}不能为空`);
      }
    };
    return {
      loading: false,
      activeName: "system",
      formData: {
        dataViewCode: "",
        sysCode: "",
        dataCode: "",
        dataName: "",
        remark: "",
      },
      sysList: [],
      checkedList: [],
      tableData: {
        databaseViewExternalFields: [],
      },
      view: null,
      noEditList: ["Current_TenantCode", "Current_AppCode", "Current_Account"],
      tableheight: null,
      interLoading: false,
      interOptions: [],
      sortable1: null,
      validRules: {
        equrl: [{ validator: nameValid }],
        components: [{ validator: nameValid }],
        conditionName: [{ validator: nameValid }],
        defaultCondition: [{ validator: defaultSearchValid }],
      },
      dateMonths: [],
      splitType: [
        {
          value: "pause",
          label: "顿号",
        },
        {
          value: "comma",
          label: "逗号",
        },
        {
          value: "blankSpace",
          label: "空格",
        },
      ],
      dateTypes: [
        {
          value: "year",
          label: "本年",
        },
        {
          value: "quarter",
          label: "本季度",
        },
        {
          value: "month",
          label: "本月",
        },
        {
          value: "week",
          label: "本周",
        },
        {
          value: "day",
          label: "本日",
        },
        {
          value: "custom",
          label: "自定义时间",
        },
      ], //日期时间类型
      dateModalConfig: {
        title: "自定义时间",
        type: "Modal",
        width: 400,
        visible: false,
      },
      screenHeight: document.body.clientHeight,
      timer: false,
    };
  },
  props: {
    value: Object,
  },
  created() {
    // 当前登录系统
    this.getCRMSys();
    this.tableHeight =
      document.body.getClientRects()[0].height - 73 - 55 - 40 - 40;
    this.setMonths();
  },
  mounted() {
    this.initHeight();
  },
  watch: {
    value: {
      deep: true,
      immediate: true,
      handler(val) {
        if (val && val.code) {
          this.formData = {
            sysCode: val.subSystem || "crm-mdm",
            dataCode: val.view.registerCode,
            dataName: val.view.name,
            dataViewCode: val.code,
            remark: val.name,
          };
          this.view = val.view;
          this.preExecution(val.view.registerCode, val);
        }
      },
    },
    screenHeight(val) {
      if (!this.timer) {
        this.screenHeight = val;
        this.timer = true;
        let that = this;
        setTimeout(() => {
          that.initHeight();
          that.timer = false;
        }, 400);
      }
    },
  },
  beforeDestroy() {
    if (this.sortable1) {
      this.sortable1.destroy();
    }
  },
  methods: {
    setMonths() {
      let months = [];
      for (let i = 1; i <= 12; i++) {
        months.push({
          label: `${i}月`,
          value: i,
        });
      }
      this.dateMonths = months;
    },
    initHeight() {
      const that = this;
      window.onresize = () => {
        return (() => {
          window.screenHeight = document.body.clientHeight;
          that.screenHeight = window.screenHeight - 300;
        })();
      };
    },
    //查询配置根据子级属于添加class
    rowClassName({ row, rowIndex }) {
      if (row.parentId) {
        return "row-style";
      }
      return null;
    },
    validatorCell(_scope) {
      if (this.$refs.searchConfig && _scope) {
        this.$refs.searchConfig.updateStatus(_scope);
      }
    },
    // 额外配置中远程搜素
    async remoteMethod(name) {
      if (!this.formData.sysCode) {
        return this.$message.error("请先选择子系统");
      }
      if (!name) return;
      this.interLoading = true;
      const result = await request.get(
        `/${this.formData.sysCode}/v1/europa/externalQueryInterceptors/findByName`,
        {
          name,
        }
      );
      this.interLoading = false;
      this.interOptions = result.result;
    },
    // 删除
    delInterLine(idx) {
      this.tableData.databaseViewExternalFields.splice(idx, 1);
      this.$refs.externalConfig.reloadData(
        this.tableData.databaseViewExternalFields
      );
      this.$forceUpdate();
    },
    // 新增
    addInterLine() {
      this.tableData.databaseViewExternalFields =
        this.tableData.databaseViewExternalFields || [];
      this.tableData.databaseViewExternalFields.push({
        fieldName: null,
        fieldCnName: null,
        interceptorCode: null,
      });
      this.$refs.externalConfig.reloadData(
        this.tableData.databaseViewExternalFields
      );
      this.$forceUpdate();
    },
    // 获取当前已上线系统
    getCRMSys() {
      request.get("/crm-mdm/v1/errorlog/errorlog/findCRMSystem").then((res) => {
        if (!res.success) return;
        this.sysList = res.result;
      });
    },
    // 选择数据集\选择数据字典
    showData() {
      let params = {};
      if (!this.formData.sysCode)
        return this.$message.warning("请先选择子系统");
      const requestUrl = `/${this.formData.sysCode}/v1/europa/dataviewRegisters/findAllByPage`;
      params = {
        parentCode: "CRM202207261649",
        functionCode: "system_data_view_list",
        requestUrl,
        data: this.checkedList,
        selectionList: this.checkedList,
        idKey: "code",
        noReset: true,
        paramData: {},
      };
      this.$refs.dataRef.openSelectModal(params);
    },
    // selectConfig 确认时-
    dataConfirm(val) {
      this.checkedList = val;
      this.formData.dataCode = val[0].code;
      this.formData.dataName = val[0].desc;
      this.formData.dataViewCode = `${val[0].code}_${Date.now()}`;
      this.preExecution(this.formData.dataCode);
    },

    // 数据视图预执行
    async preExecution(dataviewCode, editValue) {
      let params = {
        sourceType: "register_database",
        content: {
          dataSourceCode: "default",
          dataviewCode,
        },
      };
      const _this = this;
      this.loading = true;
      request
        .form(`/${this.formData.sysCode}/v1/europa/preExecution/preExecution`, {
          sourceType: "register_database",
          content: JSON.stringify(params.content),
        })
        .then((res) => {
          if (!res.success) return;

          // 筛选出需要请求的操作符类型
          const typeList = [];
          res.data.metaDataFields.map((m) => {
            if (!typeList.includes(m.javaClassName))
              typeList.push(m.javaClassName);
          });

          // 系统参数配置来源
          res.data.parameters.map((v) => {
            const data = v;
            request
              .get(
                `/${this.formData.sysCode}/v1/europa/parameterValueBindings/findByOutsideAndJavaClass`,
                { javaClass: v.parameterClassName, outside: false }
              )
              .then((r) => {
                if (!r.success) return;
                data.originList = r.data;
              });

            return data;
          });
          // 查询配置操作符
          typeList.map((t) => {
            request
              .get(
                `/${this.formData.sysCode}/v1/europa/parameterOperatorBindings/findByJavaClass`,
                { javaClass: t }
              )
              .then((result) => {
                if (!result.success) return;
                let obj = {};
                if (t == "java.time.LocalDateTime") {
                  obj.startOrEnd = null; // 大于等于、小于等于、小于、大于 为时间区间，前端要计算出开始时间与结束时间
                }
                res.data.metaDataFields.map((v, index) => {
                  const data = v;
                  if (data.javaClassName === t) {
                    data.paramList = result.data;
                    if (!editValue) {
                      data.children = [
                        {
                          fieldName: v.fieldName + "_" + Date.now(),
                          parentId: v.fieldName,
                          fieldOriginalName: v.fieldOriginalName,
                          javaClassName: v.javaClassName,
                          paramList: result.data,
                          required: false, // 查询条件是否必填
                          defaultCondition: "",
                          defaultValueJson: {
                            defaultValue: "", // 默认值
                            defaultTimeType: "", // 时间组件默认类型：year/month/date/week/ datetime
                            ...obj,
                          }, // 默认查询参数
                        },
                      ];
                    }
                    if (index === 0) {
                      _this.$refs.searchConfig.setTreeExpand(v, true);
                    }
                  }
                  return data;
                });
              });
          });

          // 暂时为异步设置一个缓冲时间，需优化
          setTimeout(async () => {
            this.loading = false;
            let { metaDataFields, ...other } = res.data;
            this.tableData = {
              metaDataFields: !editValue
                ? metaDataFields.map((v, index) => {
                    return {
                      ...v,
                      children: [],
                      // v.children && v.children.length
                      //   ? v.children
                      //       .toSorted((a, b) => {
                      //         return +b.showOrder < a.showOrder ? 1 : -1;
                      //       })
                      //       .map((item, i) => {
                      //         return {
                      //           ...item,
                      //           showOrder: i + 1,
                      //         };
                      //       })
                      //   : [],新建时默认展示搜索条件
                      showOrder: index + 1,
                    };
                  })
                : metaDataFields,
              ...other,
            };
            if (editValue) {
              // 编辑时查询配置
              this.tableData.metaDataFields.map((o, index) => {
                const data = o;
                data.children = [];
                let findName = editValue.view.databaseViewOrders.find(
                  (v) => o.fieldName == v.paramName
                );
                data.showOrder = findName ? findName.showOrder : index + 1; // 查
                let obj = {};
                if (data.javaClassName == "java.time.LocalDateTime") {
                  obj.startOrEnd = null; // 大于等于、小于等于、小于、大于 为时间区间，前端要计算出开始时间与结束时间
                }
                editValue.view.databaseViewParameterConditions.map((v, i) => {
                  const subParam = v.paramName.substring(
                    0,
                    v.paramName.lastIndexOf("_")
                  );
                  let toObject =
                    (v.defaultValueJson && JSON.parse(v.defaultValueJson)) ||
                    null;
                  let defaultField = "";
                  let defaultObj = {};
                  let customTime = "";
                  if (
                    v.defaultValueJson !== null &&
                    v.defaultValueJson != "{}" &&
                    v.defaultValueJson != "" &&
                    v.defaultValueJson !== undefined
                  ) {
                    defaultField = [
                      "year",
                      "quarter",
                      "month",
                      "week",
                      "day",
                      "custom",
                    ].includes(toObject.defaultTimeType)
                      ? toObject.defaultTimeType
                      : toObject.defaultValue;
                    if (["custom"].includes(toObject.defaultTimeType)) {
                      customTime = toObject.defaultValue;
                    }
                  } else {
                    defaultObj = {
                      defaultValue: "", // 默认值
                      defaultTimeType: "", // 时间组件默认类型：year/month/date/week/ datetime
                    }; // 默认查询参数
                    if (
                      v.valueType == "java.time.LocalDateTime" &&
                      ![">=", "<=", "<", ">"].includes(v.targetOpType)
                    ) {
                      defaultObj.startOrEnd = null; // 大于等于、小于等于、小于、大于 为时间区间，前端要计算出开始时间与结束时间
                    }
                  }

                  if (o.fieldName == subParam) {
                    data.children.push({
                      fieldName: v.paramName,
                      parentId: v.targetFieldName,
                      javaClassName: v.valueType,
                      paramList: o.paramList,
                      mainQuery: v.mainQuery,
                      equrl: v.targetOpType,
                      components: v.valueBindType,
                      conditionName: v.conditionName,
                      fieldOriginalName: v.fieldOriginalName,
                      showOrder: v.showOrder,
                      required: v.required || false, // 查询条件是否必填
                      defaultCondition: defaultField,
                      customTime, //自定义时间中dialog的值
                      defaultValueJson: toObject || defaultObj,
                      multilineSeparatorInfo:
                        v.multilineSeparatorInfo &&
                        v.multilineSeparatorInfo.indexOf(",") > -1
                          ? v.multilineSeparatorInfo.split(",")
                          : v.multilineSeparatorInfo
                          ? [v.multilineSeparatorInfo]
                          : [],
                    });
                    data.children.sort((a, b) => {
                      return +b.showOrder < a.showOrder ? 1 : -1;
                    });
                  }
                });
                if (index === 0) {
                  _this.$refs.searchConfig.setTreeExpand(o, true);
                }
                return data;
              });
              // 排序
              this.tableData.metaDataFields =
                this.tableData.metaDataFields.sort((a, b) => {
                  return a.showOrder - b.showOrder;
                });
              // 默认排序
              editValue.view.databaseViewOrders.map((o) => {
                this.tableData.metaDataFields.map((m) => {
                  const data = m;
                  if (o.paramName === m.fieldName) {
                    data.fieldComment = o.fieldComment;
                    data.sort = o.defaultFieldName;
                    data.performanceRisk = o.performanceRisk;
                  }
                  return data;
                });
              });
              // 额外字段
              // this.tableData.databaseViewExternalFields = editValue.view
              //   .databaseViewExternalFields.length
              //   ? editValue.view.databaseViewExternalFields
              //   : [
              //       {
              //         fieldCnName: null,
              //         fieldName: null,
              //         interceptorCode: null,
              //       },
              //     ];
              const databaseViewExternalFields = [];
              editValue.view.databaseViewExternalFields =
                editValue.view.databaseViewExternalFields || [];
              editValue.view.databaseViewExternalFields.map((e) => {
                databaseViewExternalFields.push({
                  fieldCnName: e.fieldCnName,
                  fieldName: e.fieldName,
                  interceptorCode: e.interceptorCode,
                });
              });
              this.tableData.databaseViewExternalFields =
                databaseViewExternalFields;
              this.interOptions = [];
              // 额外字段回显
              await Promise.all(
                this.tableData.databaseViewExternalFields.map(async (e) => {
                  if (e.interceptorCode) {
                    const result = await request.get(
                      `/${this.formData.sysCode}/v1/europa/externalQueryInterceptors/findByCode`,
                      {
                        code: e.interceptorCode,
                      }
                    );
                    const codes = this.interOptions.map((e) => e.code);
                    result.result.forEach((i) => {
                      if (!codes.includes(i.code)) {
                        this.interOptions.push(i);
                      }
                    });
                  }
                })
              );
              // 系统设置
              this.tableData.parameters.map((p) => {
                const data = p;
                editValue.view.databaseViewMateDataConditions.map((m) => {
                  if (p.parameterName === m.paramName) {
                    data.origin = m.valueBindType;
                    data.default = m.paramValue;
                    data.nullable = m.nullable;
                  }
                });
                return data;
              });
            }
            // this.rowDrop();
            this.$forceUpdate(this.tableData);
          }, 1000);
        });
    },

    // 强制刷新视图
    forceupdate(_scope) {
      if (_scope) {
        this.$refs.searchConfig.updateStatus(_scope);
      }
      this.$forceUpdate(this.tableData);
      this.$refs.sysTable.reloadData(this.tableData.parameters);
    },

    // 操作符:设置搜索条件描述
    setPlaceHolder(val, _scope) {
      let type = _scope.row.javaClassName.toLowerCase().split(".");
      const obj = _scope.row.paramList.find((r) => r.bindType === val);
      const typeName = type[type.length - 1];
      if (obj) {
        // this.$set(_scope.row, "conditionName", obj.bindTypeCnName || "");
        if (typeName == "localdatetime" || typeName == "string") {
          this.$set(_scope.row, "components", ""); // 切换操作清空控件类型
          this.$set(_scope.row, "defaultCondition", ""); // 切换操作清空查询条件默认值
          this.$set(_scope.row.defaultValueJson, "defaultValue", ""); // 切换操作清空查询条件默认值
        }
      }
      this.forceupdate(_scope);
    },

    // 数据类型为string且为下拉框时获取值
    exportData(e, _scope) {
      this.$set(_scope.row.defaultValueJson, "defaultValue", e); // 切换操作清空查询条件默认值
    },
    // 根据操作符判断控件类型禁用
    componentsDisable(value, scope) {
      let isBoolean = false;
      if (
        [
          "Select_TreeArray",
          "Select_StringArray",
          "Input_StringArray",
        ].includes(value) &&
        ["leftlike", "rightlike", "notlike", "like", "!=", "="].includes(
          scope.row.equrl
        )
      ) {
        isBoolean = true;
      } else if (
        ["Input_Time"].includes(value) &&
        [">=", "<=", "<", ">"].includes(scope.row.equrl)
      ) {
        isBoolean = true;
      } else if (
        ["Input_DateMonth", "Input_String_DateMonth"].includes(
          scope.row.components
        ) &&
        [">=", "<=", "<", ">"].includes(scope.row.equrl) &&
        ["week", "day"].includes(value)
      ) {
        isBoolean = true;
      } else if (
        ["Input_String_Year"].includes(scope.row.components) &&
        [">=", "<=", "<", ">"].includes(scope.row.equrl) &&
        !["year"].includes(value)
      ) {
        isBoolean = true;
      } else if (
        ["Input_String_Month"].includes(scope.row.components) &&
        [">=", "<=", "<", ">"].includes(scope.row.equrl) &&
        !["month"].includes(value)
      ) {
        isBoolean = true;
      } else {
        isBoolean = false;
      }
      return isBoolean;
    },
    // 根据字段类型判断适用组件
    setComponents(bindType) {
      const type = bindType.toLowerCase().split(".");
      let components = [];
      switch (type[2]) {
        case "integer":
          components = numComponents;
          break;
        case "string":
          components = strComponents;
          break;
        case "bigdecimal":
          components = bigDecComponents;
          break;
        case "localdatetime":
          components = dateComponents;
          break;
        case "boolean":
          components = boolComponents;
          break;
        default:
          components = strComponents;
          break;
      }
      return components;
    },
    // 输入框变化时
    inputChange(e, _scope) {
      this.$set(_scope.row, "defaultCondition", e.value);
      this.$set(_scope.row.defaultValueJson, "defaultValue", e.value);
    },
    // 控件类型:变化时
    controlChange(_scope, e) {
      let text = [
        "Select_String",
        "Select_StringArray",
        "Select_Tree",
        "Select_TreeArray",
        "Input_DateTime",
        "Input_String_DateTime",
        "Input_Date",
        "Input_String_Date",
        "Input_DateMonth",
        "Input_String_DateMonth",
        "Input_Time",
        "Input_String_Year",
        "Input_String_Month",
      ].includes(e.value)
        ? "请选择"
        : "请输入";
      let fieldComment = _scope.row.fieldComment || "";
      this.$set(_scope.row, "conditionName", text + fieldComment);
      this.$set(_scope.row, "defaultCondition", ""); // 切换操作清空查询条件默认值
      this.$set(_scope.row.defaultValueJson, "defaultValue", ""); // 切换操作清空查询条件默认值
    },
    // 查询条件是否必填变化时
    mustChange(val, row) {},
    setDateType(components) {
      let type = "";
      switch (components) {
        case "Input_String_DateTime":
        case "Input_DateTime":
          type = "datetime";
          break;
        case "Input_String_Date":
        case "Input_Date":
          type = "date";
          break;
        default:
          type = "month";
          break;
      }
      return type;
    },
    setDialogTitle(components) {
      let title = "";
      switch (components) {
        case "Input_String_DateTime":
        case "Input_DateTime":
          title = "自定义时间(年月日 时间秒)";
          break;
        case "Input_String_Date":
        case "Input_Date":
          title = "自定义时间(年月日)";
          break;
        default:
          title = "自定义时间(年月)";
          break;
      }
      return title;
    },
    showDialog(_scope) {
      this.$set(_scope.row, "visible", true);
    },
    // 文本或下拉框清楚
    clearValue(_scope) {
      this.$set(_scope.row.defaultValueJson, "defaultValue", "");
      this.$set(_scope.row.defaultValueJson, "defaultTimeType", null);
      this.$set(_scope.row.defaultValueJson, "startOrEnd", null);
      this.$set(_scope.row, "defaultCondition", "");
      this.$set(_scope.row, "customTime", null);
      // 兼容选月控件
      if (
        _scope.row.defaultValueJson &&
        _scope.row.defaultValueJson.defaultType
      ) {
        this.$set(_scope.row.defaultValueJson, "defaultType", "");
      }
    },
    // 查询条件默认为Selectl变化时
    dateSelectChange(e, _scope) {
      let { row } = _scope;
      if (
        [
          "Input_DateTime",
          "Input_String_DateTime",
          "Input_Date",
          "Input_String_Date",
          "Input_DateMonth",
          "Input_String_DateMonth",
          "Input_String_Year",
          "Input_String_Month",
        ].includes(row.components)
      ) {
        if (row.equrl == "<=" || row.equrl == "<") {
          this.$set(_scope.row.defaultValueJson, "startOrEnd", "1"); //结束
        } else {
          this.$set(_scope.row.defaultValueJson, "startOrEnd", "0"); //开始
        }
        if ([">=", "<=", "<", ">"].includes(row.equrl)) {
          if (["Input_String_Month"].includes(row.components)) {
            this.$set(
              _scope.row.defaultValueJson,
              "defaultTimeType",
              row.defaultCondition
            );
            this.$set(_scope.row.defaultValueJson, "defaultType", "string");
          } else {
            this.$set(
              _scope.row.defaultValueJson,
              "defaultTimeType",
              row.defaultCondition
            ); //结束
          }
        }
      }
      if (e.value == "custom") {
        this.$set(_scope.row, "visible", true);
      }
    },
    // 确认自定义时间
    onDateSubmit(_scope) {
      this.$set(
        _scope.row.defaultValueJson,
        "defaultValue",
        _scope.row.customTime
      );
      // this.$set(_scope.row,"defaultCondition", _scope.row.customTime);
      this.$set(_scope.row, "visible", false);
    },
    // 关于自定义时间
    closeDateModal(_scope) {
      this.$set(_scope.row, "visible", false);
    },
    // 设置默认排序
    sortChange(val, row) {
      this.tableData.metaDataFields.map((item) => {
        const data = item;
        if (item.fieldName === row.fieldName) {
          data.sort = true;
        } else {
          data.sort = false;
        }
        return data;
      });
      if (!val) return this.$message.warning("必须设置一个默认排序项");

      this.$forceUpdate();
    },
    // 排序：判断子级或父级最大数量
    fetchChildrenLength(row) {
      let n = 0;
      if (row.parentId) {
        let a = this.tableData.metaDataFields.find(
          (v) => v.fieldName == row.parentId
        );
        n = a && a.children && a.children.length ? a.children.length : 0;
      } else {
        n = this.tableData.metaDataFields.length;
      }
      return n;
    },
    // 输入框调整排序
    customeSortChange(val, row) {
      // 对父级及子级进行排序，并重新赋于showOrder排序
      let arr = [];
      this.tableData.metaDataFields
        .sort((a, b) => {
          return +b.showOrder < +a.showOrder ? 1 : -1;
        })
        .forEach((v, index) => {
          v.showOrder = index + 1;
          let obj = {
            ...v,
            children:
              v.children && v.children.length
                ? v.children
                    .sort((a, b) => {
                      return +b.showOrder < +a.showOrder ? 1 : -1;
                    })
                    .forEach((item, i) => {
                      item.showOrder = i + 1;
                    })
                : [],
          };
          arr.push(obj);
        });
      this.$set(this.tableData.metaDataFields, arr);

      this.$forceUpdate();
    },
    /**
     * 拖拽排序
     */
    rowDrop() {
      this.$nextTick(() => {
        const xTable = this.$refs.searchConfig;
        this.sortable1 = Sortable.create(
          xTable.$el.querySelector(".body--wrapper>.vxe-table--body tbody"),
          {
            handle: ".drag-btn",
            animation: 150,
            ghostClass: "blue-background-class",
            onEnd: ({ newIndex, oldIndex }) => {
              let _tableData = this.tableData.metaDataFields;
              if (newIndex != oldIndex) {
                const currRow = this.tableData.metaDataFields.splice(
                  oldIndex,
                  1
                )[0];
                const newData = _.clone(this.tableData.metaDataFields);
                if (currRow) {
                  newData.splice(newData, 0, currRow);
                  this.tableData.metaDataFields = newData.map((v, index) => {
                    return {
                      ...v,
                      showOrder: index + 1,
                    };
                  });
                }
              }
            },
          }
        );
      });
    },
    // 是否低性能
    changePerform(e, row, index) {
      this.$set(this.tableData.metaDataFields[index], "performanceRisk", e);
      this.$forceUpdate();
    },

    // 新增查询类
    addSearchLine(row, index) {
      let obj = {};
      if (row.javaClassName == "java.time.LocalDateTime") {
        obj.startOrEnd = null; // 大于等于、小于等于、小于、大于 为时间区间，前端要计算出开始时间与结束时间
      }
      const newRow = {
        fieldName: row.fieldName + "_" + Date.now(),
        parentId: row.fieldName,
        javaClassName: row.javaClassName,
        paramList: row.paramList,
        fieldOriginalName: row.fieldOriginalName,
        required: false, // 查询条件是否必填
        fieldComment: row.fieldComment,
        conditionName: row.fieldComment ? "请输入" + row.fieldComment : "",
        defaultCondition: "",
        defaultValueJson: {
          defaultValue: "", // 默认值
          defaultTimeType: "", // 时间组件默认类型：year/month/date/week/ datetime
          ...obj,
        }, // 默认查询参数
      };
      if (!this.tableData.metaDataFields[index].children) {
        this.$set(this.tableData.metaDataFields[index], "children", []);
      }
      // 新增一个，showOrder索引默认为+1
      this.tableData.metaDataFields[index].children.splice(0, 0, {
        ...newRow,
        showOrder: this.tableData.metaDataFields[index].children.length + 1,
      });
      this.tableData.metaDataFields[index].children.sort((a, b) => {
        return a.showOrder - b.showOrder;
      });
      this.$refs.searchConfig.setTreeExpand(row, true);
      this.$forceUpdate();
    },
    delSearchLine(row) {
      // 无法直接获取子元素索引，故多次查询
      const parentIndex = this.tableData.metaDataFields.findIndex(
        (item) => item.fieldName === row.parentId
      );
      const childIndex = this.tableData.metaDataFields[
        parentIndex
      ].children.findIndex((item) => item.fieldName === row.fieldName);
      this.tableData.metaDataFields[parentIndex].children.splice(childIndex, 1);
      this.tableData.metaDataFields[parentIndex].children =
        this.tableData.metaDataFields[parentIndex].children.map(
          (item, index) => {
            return { ...item, showOrder: index + 1 };
          }
        );
      this.tableData.metaDataFields[parentIndex].children.sort((a, b) => {
        return a.showOrder - b.showOrder;
      });
      this.$forceUpdate();
    },
    // 查询配置数据校验
    async fullValidEvent() {
      const $table = this.$refs.searchConfig;
      const errMap = await $table.fullValidate(true).catch((errMap) => errMap);
      let _errorsMap = new Map();
      let _errors = [];
      if (errMap) {
        Object.values(errMap).forEach((errList) => {
          errList.forEach((params) => {
            const { row, rules } = params;
            if (row.parentId) {
              let { showOrder } = $table.getRowById(row.parentId);
              rules.forEach((rule) => {
                let key = `${showOrder}.${row.showOrder}`;
                if (!_errorsMap.has(key)) {
                  _errorsMap.set(key, [rule.message]);
                } else {
                  let _msg = _errorsMap.get(key);
                  _errorsMap.set(key, _msg.concat([rule.message]));
                }
              });
            }
          });
        });
      }

      if (_errorsMap.size) {
        _errorsMap.forEach((values, key) => {
          _errors.push(`第${key}行，${values.join(",")}`);
        });
      }
      return _errors.length === 0 ? null : _errors;
    },
  },
};
</script>

<style lang="less" scoped>
.dialog_content {
  height: 300px;
}
.select-flex {
  display: flex;
  align-items: center;
  justify-content: space-around;
}
.el-input-number--small,
.el-input-number--mini {
  width: 100% !important;
}
/deep/ .searchConfig .row-style {
  background-color: #f5f5f5 !important;
}
/deep/ .view-edit {
  .drag-btn {
    margin-left: 10px;
    .el-icon-sort {
      cursor: move;
      font-size: 16px !important;
    }
  }
  .danger {
    color: #f56c6c;
  }
  .vxe-table--render-default
    .vxe-body--column.col--valid-error
    .vxe-cell--valid {
    bottom: calc(100% - 10px);
  }
}
</style>
