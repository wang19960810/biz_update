/*
 * @Author: chenlei
 * @Date: 2021-04-17 22:06:05
 * @LastEditors: chenlei
 * @LastEditTime: 2021-11-02 17:58:19
 * @Description:
 */
import Vue, { VNode } from "vue";
import { namespace } from "vuex-class";

declare global {
  namespace JSX {
    // tslint:disable no-empty-interface
    interface Element extends VNode {}
    // tslint:disable no-empty-interface
    interface ElementClass extends Vue {}
    interface IntrinsicElements {
      [elem: string]: any;
    }
  }

  interface Micro {
    routers: Array<any>;
    stores: Array<any>;
    auths: Array<any>;
    micro: Micro;
    Vue2: any;
    Vuex: any;
    vuePropertyDecorator: any;
    VueRouter: any;
    getMicroApp: any;
    qiankunStarted: any;
    app: any;
  }

  interface Window {
    micro: Micro;
  }
}
declare module "vue/types/vue" {
  interface Vue {
    $getApi: any;
    $appType: any;
    $store: any;
    $openPage: any;
    $router: any;
    $route: any;
    $request: any;
    $confirm: (content: any, title?: string, option?: any) => any;
  }
}
