/*
 * @Author: lei.chen lei.chen@biz-united.com.cn
 * @Date: 2023-10-16 14:22:04
 * @LastEditors: lei.chen lei.chen@biz-united.com.cn
 * @LastEditTime: 2023-10-17 14:26:42
 * @Description:
 */
import { Vue } from "crm-base";
import _ from "xe-utils";
import {
  VXETable,
  Table,
  Column,
  Header,
  Footer,
  Filter,
  Edit,
  Menu,
  Export,
  Keyboard,
  Validator,
  Icon,
  Grid,
  Toolbar,
  Pager,
  Checkbox,
  Radio,
  Input,
  Textarea,
  Button,
  Modal,
  Tooltip,
  Form,
  FormItem,
  Select,
  Switch,
  List,
} from "vxe-table";

import VXETablePluginElement from "vxe-table-plugin-element";

import "element-ui/lib/theme-chalk/index.css";
import "crm-ui/components/style/vxe-table/index.less";
import "../assets/style/index.less";

// 表格模块
Vue.use(Icon);
Vue.use(Header);
Vue.use(Footer);
Vue.use(Filter);
Vue.use(Edit);
Vue.use(Menu);
Vue.use(Export);
Vue.use(Keyboard);
Vue.use(Validator);

// 可选组件
Vue.use(Column);
Vue.use(Grid);
Vue.use(Tooltip);
Vue.use(Toolbar);
Vue.use(Pager);
Vue.use(Form);
Vue.use(FormItem);
Vue.use(Checkbox);
Vue.use(Radio);
Vue.use(Switch);
Vue.use(Input);
Vue.use(Select);
Vue.use(Button);
Vue.use(Modal);
Vue.use(List);
Vue.use(Textarea);

VXETable.use(VXETablePluginElement);
VXETable.formats.mixin({
  formatAmount({ cellValue }, digits = 2) {
    return _.commafy(_.toNumber(cellValue), { digits });
  },
});

// 安装表格
Vue.use(Table);

// 给 vue 实例挂载内部对象，例如：
Vue.prototype.$XModal = VXETable.modal;
Vue.prototype.$XPrint = VXETable.print;
Vue.prototype.$XSaveFile = VXETable.saveFile;
Vue.prototype.$XReadFile = VXETable.readFile;
