/*
 * @Autor: yzr
 * @Date: 2021-10-20 18:39:47
 * @LastEditors: chen 1251900949@qq.com
 * @LastEditTime: 2024-09-30 14:56:31
 * @Description:
 */
import { Vue } from "crm-base";
import { FormInput, FormUploadFile, FormUploadImage } from "crm-ui";
import formCreate from "@form-create/element-ui";

import {
  FormHeader,
  FormButton,
  FormTable,
  FormEdit,
  FormSelectTree,
  FormUpload,
  FormPassword,
  FormSelectTreeNew,
  FormViewText,
  FormCheckbox,
  FormText
} from "../components/form/components";
import UpdateTable from "../components/upload_modal/upload_table.vue";

formCreate.component("formHeader", FormHeader);
formCreate.component("FormButton", FormButton);
formCreate.component("FormTable", FormTable);
formCreate.component("FormEdit", FormEdit);
formCreate.component("FormSelectTree", FormSelectTree);
formCreate.component("FormUpload", FormUpload);
formCreate.component("FormViewText", FormViewText);
formCreate.component("FormText", FormText);
formCreate.component("FormUpdateTable", UpdateTable);
formCreate.component("FormCheckbox", FormCheckbox);
formCreate.component("FormPassword", FormPassword);
formCreate.component("FormSelectTreeNew", FormSelectTreeNew);
formCreate.component("FormInput", FormInput);
formCreate.component("FormUploadFile", FormUploadFile);
formCreate.component("FormUploadImage", FormUploadImage);
// Vue.use(FormUploadImage);
Vue.use(FormUploadFile);
Vue.use(formCreate, {});
