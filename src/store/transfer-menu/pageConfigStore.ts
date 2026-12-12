import {defineStore} from 'pinia'
import type {MenuItem, PageConfig, PageConfigDetail} from "@pages/biz-tools/types"
import {useDataViewStore, useDictCodeStore, useMenuStore} from './index.ts'
import {useServeStore} from '../serveStoreState.ts'
import { instance } from "@src/server/index.ts";
import qs from "qs"
import {safeAwait} from "../../units/tool.ts"

/**
 * 页面配置
 * Represents the state of the PageConfigStore, which manages a collection of page configurations.
 * This interface is designed to provide a standardized structure for storing and accessing
 * configuration data related to pages within an application.
 * The state primarily consists of a list of page configurations, enabling centralized management
 * and retrieval of page-specific settings or metadata.
 */

interface PageConfigStoreState {
    updatablePageConfigs: PageConfig[]
    addedPageConfigs: PageConfig[]
    pageOptionTest: PageConfig[]
    pageOptionPro: PageConfig[]
    selectedPage: MenuItem[]
}

interface PromiseAllSettled {
    status: string, // 请求状态
    value: any // 返回数据
}

interface GetDataOptions {
    dataView?: boolean,
    pageConfig?: boolean,
    dictCode?: boolean
}

export const usePageConfigStore = defineStore('config', {
    state: (): PageConfigStoreState => {
        return {
            updatablePageConfigs: [], // 当前选择的菜单 需要更新的 页面配置列表
            addedPageConfigs: [], // 测试环境 新增的页面配置
            selectedPage: [], //  选择的页面配置
            pageOptionTest: [], // 测试环境页面配置
            pageOptionPro: [], // 正式环境页面配置
        }
    },
    actions: {
        resetPageConfigCache() {
            this.updatablePageConfigs = []
            this.addedPageConfigs = []
            this.pageOptionTest = []
            this.pageOptionPro = []
            this.selectedPage = []
        },

        /**
         * 构建页面配置列表查询参数
         * @param parentCode 菜单编码
         */
        buildMenuPageOptionParams(parentCode: string) {
            const DEFAULT_PAGE_SIZE = 100

            return {
                parentCode,
                pageNum: 1,
                pageSize: DEFAULT_PAGE_SIZE,
                page: 1,
                size: DEFAULT_PAGE_SIZE,
            }
        },

        /**
         * 按环境查询单个菜单下的页面配置
         * @param data 菜单项数据
         * @param env 环境
         */
        async getMenuPageOptionByEnv(data: MenuItem, env: 'test' | 'prod') {
            const params = this.buildMenuPageOptionParams(data.code)
            const queryString = qs.stringify(params)
            const {url, Jwt} = useServeStore().getServeDetails(env)
            const requestUrl = `${url}/crm-mdm/v1/table/functionsub/findByCondition?${queryString}`
            const headers = {Jwt}

            console.log(`开始获取  "${data.comment}"  页面配置(${env === 'test' ? '测试环境' : '正式环境'})`)
            return instance.get(requestUrl, {headers})
        },

        /**
         * 循环获取页面配置及数据视图
         * @param menus 菜单项列表
         * @param options 可配置项 更新那些数据
         */
        async getPageConfigByMenu(menus: MenuItem[] = useMenuStore().selectedMenu, options?: GetDataOptions) {
            const dataViewStore = useDataViewStore()

            dataViewStore.dataViewsUpdatable = []
            this.resetPageConfigCache()

            // 循环 根据菜单 获取页面配置
            const requestAllFulfilled = menus.map(async (item: MenuItem) => {
                const optionRequests = await this.getMenuPageOption(item) as PromiseAllSettled[];

                const [pageOptionTest] = optionRequests.map(req => req.value.data.result.records);

                pageOptionTest.forEach((itemConfig: PageConfig) => itemConfig.parentName = item.comment)

                this.updatablePageConfigs = [...this.updatablePageConfigs, ...pageOptionTest]


                // 获取页面配置 后处理数据
                const newConfigListDataView = await this.processOptionRequests(item, optionRequests) || [];
                if (options?.pageConfig) {

                }

                // 根据 正式环境还未配置的列表 去查询那些数据视图需要增加
                if (options && options.dataView) {

                    const requestArr = newConfigListDataView.map(async (i: PageConfig) => dataViewStore.getDataView(i, 'prod', item))

                    const viewDataRequest = await Promise.allSettled([...requestArr])

                    return useDataViewStore().AfterGetDataViewPro(viewDataRequest as PromiseAllSettled[]);
                }
            });
            const results = await Promise.allSettled(requestAllFulfilled);
            console.log('检测更新结束', results);
        },


        /**
         * 获取页面配置 后处理数据
         * @param item
         * @param optionRequests
         */
        async processOptionRequests(item: MenuItem, optionRequests: PromiseAllSettled[]) {
            const logSuccess = (comment: string, env: string) =>
                console.log(`获取成功 "${comment}" 页面配置(${env}环境)`);

            const logFailure = (comment: string, env: string) =>
                console.log(`获取失败 "${comment}" 页面配置(${env}环境)`);

            if (optionRequests.every(req => req.status === 'fulfilled')) {
                logSuccess(item.comment, '测试');
                logSuccess(item.comment, '正式');
                const [pageOptionTest, pageOptionPro] = optionRequests.map(req => req.value.data.result.records);

                return this.getPageConfigAfter(pageOptionTest, pageOptionPro, item.comment)
            } else {
                optionRequests.forEach(req => {
                    req.status === 'fulfilled'
                        ? logSuccess(item.comment, '正式')
                        : logFailure(item.comment, '正式');
                });
                return null;
            }
        },

        /**
         * 获取 菜单的 页面配置
         * @param data - 菜单项数据
         */
        async getMenuPageOption(data: MenuItem) {
            const request = this.getMenuPageOptionByEnv(data, 'test')
            const request1 = this.getMenuPageOptionByEnv(data, 'prod')

            return Promise.allSettled([request, request1])
        },

        /**
         * 获取菜单的页面配置后的数据处理
         * @param result // 测试环境  页面配置
         * @param result1 // 正式环境 页面配置
         * @param parentName // 菜单名称
         */
        getPageConfigAfter(result: PageConfig[], result1: PageConfig[], parentName: string) {


            // 当前查询页 正式环境下 所有页面配置的 功能编码
            const proPageConfigFunctionCodes = result1.map((i: PageConfig) => i.functionCode)

            // 测试环境 过滤并保存 当前查询页 在正式环境下 还未配置的 所有功能配置(所有列表 和 表单)
            const newConfigList = result.filter((item: PageConfig) => !proPageConfigFunctionCodes.includes(item.functionCode))
            newConfigList.forEach((i: PageConfig) => {
                i.parentName = parentName
                delete i.id
            });
            this.addedPageConfigs = [...newConfigList, ...this.addedPageConfigs]

            // 所有的走数据视图的列表
            const pageConfigListByDataView: PageConfig[] = []
            result.forEach((r: PageConfig) => {
                if (r.functionType === '1' && r.configSource) { // 列表 且走 数据视图
                    delete r.id // 删除测试环境ID
                    const isOld = proPageConfigFunctionCodes.includes(r.functionCode)  // 是否正式环境已存在
                    if(isOld) {
                        const proConfig = result1.find((i: PageConfig) => i.functionCode === r.functionCode) as PageConfig;
                        r.id = proConfig.id
                    }
                    pageConfigListByDataView.push(r)
                }
            })
            return pageConfigListByDataView

        },


        /**
         * 获取页面配置字段明细。
         * @param pageConfigBase 查询用的源配置（测试环境按它的 functionCode + parentCode 查明细）
         * @param update 是否直接把明细同步到目标环境
         * @param writeTarget 写入目标环境时使用的目标配置；迁移场景与查询源不同，默认与源一致
         * @param writeEnv 明细写入环境；默认正式环境，迁移场景传测试环境
         */
        async getPageConfigOption(pageConfigBase: PageConfig, update?: boolean, writeTarget: PageConfig = pageConfigBase, writeEnv: 'test' | 'prod' = 'prod') {
            const dictCodeStore = useDictCodeStore()
            const sendRequest = async (env: 'test' | 'prod') => {
                const {Jwt, url} = useServeStore().getServeDetails(env);
                const params = qs.stringify({
                    functionCode: pageConfigBase.functionCode,
                    parentCode: pageConfigBase.parentCode,
                })
                const headers = {Jwt}
                const errorMessage = `获取 ${env === 'test' ? '测试环境' : '正式环境'} 菜单 ====> ${pageConfigBase.parentName} ====> 页面配置 ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 失败`
                return await safeAwait(
                    instance.get(`${url}/crm-mdm/v1/table/columnConfig/findByParentCodeAndFunctionCodeOrderByFormorder?${params}`, {headers}),
                    errorMessage)
            }

            console.log(`获取 测试环境 菜单 ====> ${pageConfigBase.parentName} ====> 页面配置 ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 开始`)
            const res = await sendRequest('test')
            console.log(`获取 测试环境 菜单 ====> ${pageConfigBase.parentName} ====> 页面配置 ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 结束`)
            if (res.data && res.data.result) {

                res.data.result.forEach((item: any) => {
                    item.dictCode && !dictCodeStore.dictCodesUpdatable.includes(item.dictCode) && dictCodeStore.dictCodesUpdatable.push(item.dictCode)
                    delete item.id
                })
            }
            if (update) {
                return await this.startUpdatePageConfigOption(res.data.result, writeTarget, writeEnv)
            }
        },


        /**
         * 开始同步页面配置详情到目标环境。
         * @param pageConfigDetail 从测试环境查出的字段明细
         * @param pageConfigBase 写入目标配置；迁移场景为“目标菜单下的配置”，其 parentCode 会被写入每条明细
         * @param env 写入环境；默认正式环境，迁移场景传测试环境
         */
        async startUpdatePageConfigOption(pageConfigDetail: PageConfigDetail[], pageConfigBase: PageConfig, env: 'test' | 'prod' = 'prod') {
            if (!pageConfigDetail.length) {
                return;
            }
            const envLabel = env === 'test' ? '测试环境' : '正式环境'
            const {Jwt, url} = useServeStore().getServeDetails(env);
            const headers = {Jwt}
            // 明细是从源菜单的测试环境查出来的；迁移到目标菜单时，要把明细的 parentCode
            // 改写成目标菜单编码。原有“当前菜单同步”源和目标相同，此改写对旧流程无影响。
            const detailPayload = pageConfigDetail.map(item => ({
                ...item,
                parentCode: pageConfigBase.parentCode
            }))

            const params = {
                functionCode: pageConfigBase.functionCode,
                parentCode: pageConfigBase.parentCode,
                mdmColumnConfigVos: detailPayload
            }
            console.log(`页面配置详情  ====>  同步到${envLabel} ====> ${pageConfigBase.parentName} ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 开始`)
            const errorMessage = `页面配置详情 ====> 同步到${envLabel} ====> ${pageConfigBase.parentName} ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 失败`
            const res = await safeAwait(instance.post(`${url}/crm-mdm/v1/table/columnConfig/createByColumnConfigBatchCreateDto`, params, {headers}), errorMessage)
            console.log(`页面配置详情 ====> 同步到${envLabel} ====> ${pageConfigBase.parentName} ====> ${pageConfigBase.functionName}(${pageConfigBase.functionCode})  ====> 结束`)
            return res
        },

        /**
         * 开始同步 页面配置基础信息 到目标环境
         * @param pageConfig 用于判断新增 / 编辑（依据 id）以及日志展示
         * @param body 实际请求体；迁移场景只传接口必需的字段，不传时整对象提交
         * @param env 写入环境；默认正式环境，迁移场景传测试环境
         */
        async startUpdatePageConfig(pageConfig: PageConfig, body?: Record<string, unknown>, env: 'test' | 'prod' = 'prod') {
            const envLabel = env === 'test' ? '测试环境' : '正式环境'
            const {Jwt, url} = useServeStore().getServeDetails(env);
            const headers = {Jwt}
            const methods = pageConfig.id ? 'patch' : 'post'
            const errorMessage = `开始同步到 ${envLabel} 页面配置 ===> ${pageConfig.parentName} ===> ${pageConfig.functionName}(${pageConfig.functionCode}) ===> 失败`
            console.log(`开始同步到 ${envLabel} 页面配置 ===> ${pageConfig.parentName} ===> ${pageConfig.functionName}(${pageConfig.functionCode}) ===> 开始`)
            await safeAwait(instance[methods](`${url}/crm-mdm/v1/table/functionsub`, body ?? pageConfig, {headers}), errorMessage)
            console.log(`开始同步到 ${envLabel} 页面配置 ===> ${pageConfig.parentName} ===> ${pageConfig.functionName}(${pageConfig.functionCode}) ===> 结束`)
        },

    },
})

