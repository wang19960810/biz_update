/*
 * @Author: chenlei
 * @Date: 2021-10-14 09:23:02
 * @LastEditors: chen 1251900949@qq.com
 * @LastEditTime: 2024-09-30 14:55:59
 * @Description: 页面引擎
 */

import "./register/form-create";
import "./register/antd";
import "./register";
import "./register/table";
import install from "./install";
import Form, { formCreate } from "./components/form";
import Modal, { ImportModal } from "./components/modal";
import Page from "./components/table_page";
import BasePage from "./components/page_base";
import TablePageTreeBase from "./components/table_page_tree_base";
import TablePageApprove from "./components/table_page_approve";
import SelectConfig from "./components/select_config";
import TablePageTree from "./components/table_page_tree";
import Apis from "./apis";
import UploadTable from "./components/upload_modal";
import ExportModal from "./components/export_modal";
import TextEllipsis from "./components/text_ellipsis";
import Map from "./components/tencent_map";
import SelectTemplete from "./view/list/copy";
import FormExport from "./components/export_form";
import moment from "moment";

export * from "./utils";

// 默认设置为中国的时间
moment.locale("zh-cn");

export {
  Form,
  Modal,
  Page,
  TablePageApprove,
  TablePageTree,
  TablePageTreeBase,
  formCreate,
  SelectConfig,
  SelectTemplete,
  BasePage,
  Apis,
  UploadTable,
  ExportModal,
  TextEllipsis,
  Map,
  FormExport,
  ImportModal,
};

// 导出Form组件
export {
  FormHeader,
  FormButton,
  FormTable,
  FormEdit,
  FormSelectTree,
  FormUpload,
  FormViewText,
  FormSelect,
  // FormSlotTable,
  FormCheckbox,
  FormPassword,
  FormSelectTreeNew,
  FormText,
} from "./components/form/components";

export default class PageEngine {
  static install: (option: any) => void;
}

// Vue.use(formCreate);

PageEngine.install = install;
