import {defineStore} from 'pinia'
import { useServeStore, usePageConfigStore, useTransferMenuGlobalStore } from "../index.ts"
import {safeAwait} from "../../units/tool.ts"  // 确保路径和文件名正确

import type {DictCodeOptions, DictCode} from "@pages/biz-tools/types"

import { instance } from "@src/server/index.ts";
import qs from "qs"

/**
 * 解析 Java 枚举常量，例如 STATUS("1", "启用")。
 * 只收集能提取到指定参数的有效行。
 */
export const parseEnum = (raw: string, codeIndex = 1, valueIndex = 2): Array<{dictCode: string, dictValue: string, dictSort: number}> => {
    const result: Array<{dictCode: string, dictValue: string, dictSort: number}> = []
    const codePosition = Math.max(1, codeIndex) - 1
    const valuePosition = Math.max(1, valueIndex) - 1

    raw.split(/\r?\n/).forEach(line => {
        // Java 枚举常量通常以逗号分隔，最后一项也可能使用分号。
        const match = line.match(/^\s*[A-Z0-9_]+\s*\(([^)]*)\)\s*[,;]?\s*(?:\/\/.*)?$/i)
        if (!match) return

        const args = Array.from(match[1].matchAll(/(["'])(.*?)\1/g)).map(item => item[2])
        if (args[codePosition] === undefined || args[valuePosition] === undefined) return

        result.push({
            dictCode: args[codePosition],
            dictValue: args[valuePosition],
            dictSort: result.length + 1
        })
    })

    return result
}

/**
 * 数据字典
 */

interface DictCodeState{
    dictCodesUpdatable: string[],
    newlyAddedDictCodeData: DictCode[],
    dictCodeOfTest: DictCode[],
    systemSource: Array<{dictCode: string, dictValue: string}>
}
export const useDictCodeStore = defineStore('dictCodeStore', {
    state:  (): DictCodeState => {
        return {
            systemSource: [], // 系统来源
            dictCodesUpdatable: [], // 需要 更新/新增 的数据字典
            newlyAddedDictCodeData: [], // 新增的数据字典 (用于列表展示)
            dictCodeOfTest: [], // 测试环境数据字典
        }
    },
    actions: {
        resetDictCodeCache() {
            this.systemSource = []
            this.dictCodesUpdatable = []
            this.newlyAddedDictCodeData = []
            this.dictCodeOfTest = []
        },

        /**
         * 查询数据字典之前
         * @param type add: 新增未添加的  update: 更新所有
         */
        async beforeUpdateDictCodes(type: 'add' | 'update'  = 'update') {
            if(this.dictCodesUpdatable.length === 0) {
                await this.fetchPageConfigs()
            }
            if(!this.dictCodesUpdatable.length) {
                console.log(`暂无数据字典更新 ======>`)
            }

            useTransferMenuGlobalStore().loading = true
            try {
                await Promise.allSettled(
                    this.dictCodesUpdatable.map(code => this.handleResourceOperationTheBaseInfo(code, type))
                )
            } finally {
                useTransferMenuGlobalStore().loading = false
            }
        },

        /**
         * 获取页面配置
         */
        async fetchPageConfigs() {
            const pageConfigStore = usePageConfigStore()
            await pageConfigStore.getPageConfigByMenu() // 获取功能列表
            const requestAll = pageConfigStore.updatablePageConfigs.map(
                item => pageConfigStore.getPageConfigOption(item)
            )
            await Promise.allSettled(requestAll)
        },

        /**
         * 通过类型处理
         * @param code
         * @param operationType add: 新增未添加的  update: 更新所有
         */
        async handleResourceOperationTheBaseInfo(code: string, operationType: string) {

            let isAdd = false; // 是否为新增的数据字典

            if(operationType === 'add') {
                isAdd = await this.addResource(code)
            }

            if(operationType === 'update') {
                isAdd = await this.updateResource(code)
            }

            await this.getDictCodeOptions(code, isAdd)
        },

        /**
         * 数据字典 - 更新
         * code
         */
        async updateResource(code: string) {
            const proData = await this.getItemDictCodeByEnv(code, 'prod')
            if(!proData) {
                await this.addResource(code)
                return true
            } else {
                const testData = await this.getItemDictCodeByEnv(code, 'test')
                const keys = ['dictTypeCode', 'dictTypeDesc', 'dictTypeModule', 'dictTypeModuleName', 'dictTypeName', 'enableStatus']
                const isDifference = keys.some((key: string) => proData[key as keyof DictCode]  !== testData[key as keyof DictCode])
                testData.id = proData.id
                isDifference ? await this.updateDictCode(testData) : console.log(`数据字典 ===> ${code} ==> 基础信息暂无更新!`)
                return false
            }
        },

        /**
         * 数据字典 - 新增
         * code
         */
        async addResource(code: string) {
            const testData = await this.getItemDictCodeByEnv(code, 'test')
            delete testData.id
            await this.updateDictCode(testData)
            return true
        },

        /**
         * 获取数据字典
         * @param code
         * @param env
         */
        async getItemDictCodeByEnv(code: string, env: 'test' | 'prod'): Promise<DictCode> {
            const {url, Jwt} = useServeStore().getServeDetails(env)

            const requestParams = {
                dictTypeCode: code,
                pageNum: 1,
                pageSize: 30,
                page: 1,
                size: 30
            }

            const requestParamsToString = qs.stringify(requestParams)

            const sendRequest = (url: string, headers: Record<string, string>) => {
                return instance.get(url, {headers})
            }

            const requestURLTest = `${url}/crm-mdm/v1/dictionary/dicttype/findByConditions?${requestParamsToString}`
            const headersTest = {Jwt}

            console.log(`查询 ${ env === 'prod' ? '正式环境' : '测试环境' }数据字典 ===> ${code} ==> 开始`)
            const resData = await safeAwait(sendRequest(requestURLTest, headersTest), `查询 ${ env === 'prod' ? '正式环境' : '测试环境' }数据字典 ===> ${code} ==> 请求失败`)
            const dictData = resData.data.result.records.find((r:DictCode) => r.dictTypeCode === code)
            console.log(`查询 ${ env === 'prod' ? '正式环境' : '测试环境' }数据字典 ===> ${code} ==> 结束`)

            return dictData
        },

        /**
         * 更新数据字典
         * @param dictCode
         */
        async updateDictCode(dictCode: DictCode) {
            const {url, Jwt} = useServeStore().getServeDetails('prod')
            const methods = dictCode.id ? 'patch' : 'post'
            console.log(`${dictCode.id ? '更新' : '新增'} 正式环境 数据字典 ===> ${dictCode.dictTypeCode} ===> 开始`)
            await safeAwait(instance[methods](`${url}/crm-mdm/v1/dictionary/dicttype`, dictCode, {headers: {Jwt}}), `${dictCode.id ? '更新' : '新增'} 正式环境 数据字典配置 ===> ${dictCode.dictTypeCode} ===> 失败`)
            console.log(`${dictCode.id ? '更新' : '新增'} 正式环境 数据字典 ===> ${dictCode.dictTypeCode} ===> 结束`)
        },

        /**
         * 获取数据字典配置
         * @param code
         * @param isAdd 是否为 新增的数据字典
         */
        async getDictCodeOptions(code: string, isAdd: boolean) {
            const {url: urlTest, Jwt: jwtTest} = useServeStore().getServeDetails('test')
            const {url: urlPro, Jwt: jwtPro} = useServeStore().getServeDetails('prod')
            const requestParams = {
                dictTypeCode: code,
                pageNum: 1,
                pageSize: 30,
                page: 1,
                size: 30
            }

            const requestParamsToString = qs.stringify(requestParams)
            const headers = {Jwt: jwtTest}
            const headersPao = {Jwt: jwtPro}

            const sendRequest = async (url: string, headers: Record<string, string>, errorMessage: string) => {
                return safeAwait(instance.get(`${url}/crm-mdm/v1/dictionary/dictdata/findTreeByDictTypeCode?${requestParamsToString}`, {headers}), errorMessage)
            }

            const logStart = (env: string) => console.log(`查询 ${env} 数据字典配置 ===> ${code} ==> 开始`);
            const logEnd = (env: string) => console.log(`查询 ${env} 数据字典配置 ===> ${code} ==> 结束`);


            logStart('测试环境')
            const resTest = await sendRequest(urlTest, headers, `查询 测试环境 数据字典配置 ===> ${code} ==> 请求失败`)
            logEnd(`测试环境`)

            let updateData = resTest.data.result.records

            let deleteData: any[] = []
            if(!isAdd) { // 非测试环境 新增的数据字典 查询正式环境的 数据字典配置详情 匹配测试环境数据 有更新再更新
                logStart(`正式环境`)
                const resPro = await sendRequest(urlPro, headersPao, `查询 正式环境 数据字典配置 ===> ${code} ==> 请求失败`)
                logEnd(`正式环境`)

                const proRecords = resPro.data.result.records || []

                const testDictCodeOption = this.flattenTreeFlatMapDictCodeOption(updateData)
                const proDictCodeOption = this.flattenTreeFlatMapDictCodeOption(proRecords)
                const proDictCode = this.flattenTreeFlatMapProCodes(proRecords)
                const testDictCode = this.flattenTreeFlatMapProCodes(updateData)
                // 寻找是否有差异化数据
                updateData = this.filterAndUpdateDictCodeOptions(testDictCodeOption, proDictCodeOption, proDictCode);

                // 寻找测试环境 删除了的 数据字典
                deleteData = proDictCodeOption.filter((item: DictCodeOptions) => {
                    const code = `${item.path},${item.dictValue}`;
                    return !testDictCode.includes(code);
                });
            } else {
                updateData.forEach((item:DictCodeOptions) => delete item.id)
            }


            if(updateData.length === 0 && deleteData.length === 0) {
                console.log(`数据字典 ===> ${code} ==> 配置暂无更新！`)
                return
            }

            let updateDictCodeOptionRequest: any[] = [];
            let deleteDictCodeOptionRequest: any[] = [];

            if(updateData.length) {
                updateDictCodeOptionRequest = updateData.map(async (record: DictCodeOptions) => {
                    return await this.updateDictCodeOptions(record)
                })
            }

            if(deleteData.length) {
                deleteDictCodeOptionRequest = deleteData.map(async (_record: DictCodeOptions) => {
                    // return await this.deleteDictCode(record)
                })
            }

            const resAll = await Promise.allSettled([...updateDictCodeOptionRequest, ...deleteDictCodeOptionRequest])
            console.log(`正式环境 数据字典配置 ===> ${code} ==> 更新完毕！`)
            return resAll
        },

        /**
         * 删除数据字典配置
         * @param codeOptions
         */
        async deleteDictCode(codeOptions: DictCodeOptions) {
            const {url, Jwt} = useServeStore().getServeDetails('prod')
            const headers =  {Jwt}
            const errorMessage = `删除 正式环境 数据字典配置 ===> ${codeOptions.dictTypeCode} ${codeOptions.parentDictCode ? '=>' + codeOptions.parentDictCode + '=>' : '=>'} ${codeOptions.dictCode} ===> 失败`
            const logMessage = (node: string) => console.log(`删除 正式环境 数据字典配置 ===> ${codeOptions.dictTypeCode} ${codeOptions.parentDictCode ? '=>' + codeOptions.parentDictCode + '=>' : '=>'} ${codeOptions.dictCode} ===> ${node}`)
            logMessage('开始')
            await safeAwait(instance.delete(`${url}/crm-mdm/v1/dictionary/dictdata?ids=${codeOptions.id}`, {headers}), errorMessage)
            logMessage('结束')
        },

        /**
         * 更新数据字典配置
         * @param codeOptions
         */
        async updateDictCodeOptions(codeOptions: DictCodeOptions) {
            const {url, Jwt} = useServeStore().getServeDetails('prod')
            const methods = codeOptions.id ? 'patch' : 'post'
            console.log(`更新 正式环境 数据字典配置 ===> ${codeOptions.dictTypeCode} ${codeOptions.parentDictCode ? '=>' + codeOptions.parentDictCode + '=>' : '=>'} ${codeOptions.dictCode} ===> 开始`)
            await safeAwait(instance[methods](`${url}/crm-mdm/v1/dictionary/dictdata`, codeOptions, {headers: {Jwt}}), `更新 正式环境 数据字典配置 ===> ${codeOptions.dictTypeCode}  ${codeOptions.parentDictCode ? '=>' + codeOptions.parentDictCode + '=>' : ''}  => ${codeOptions.dictCode} ===> 失败`)
            console.log(`更新 正式环境 数据字典配置 ===> ${codeOptions.dictTypeCode} ${codeOptions.parentDictCode ? '=>' + codeOptions.parentDictCode + '=>' : '=>'} => ${codeOptions.dictCode} ===> 结束`)
        },

        /**
         * 在测试环境新增字典类型及其枚举项。
         * 已存在的类型只新增字典项，不重复创建类型。
         */
        async createDictCodeFromEnum(dictTypeCode: string, raw: string, codeIndex = 1, valueIndex = 2, dictTypeModule = '') {
            const items = parseEnum(raw, codeIndex, valueIndex)
            if (!items.length) {
                throw new Error('未解析到有效的枚举数据，请检查输入格式')
            }

            const {url, Jwt} = useServeStore().getServeDetails('test')
            const headers = {Jwt}
            const ensureResponse = (response: any, message: string) => {
                if (!response || response.data?.success === false) {
                    throw new Error(response?.data?.errorMsg || response?.data?.message || message)
                }
                return response
            }
            const query = qs.stringify({dictTypeCode, page: 1, size: 30, pageNum: 1, pageSize: 30})
            const typeResponse = ensureResponse(
                await instance.get(`${url}/crm-mdm/v1/dictionary/dicttype/findByConditions?${query}`, {headers}),
                '查询数据字典类型失败'
            )
            const records = typeResponse.data?.result?.records || []
            let dictType = records.find((item: DictCode) => item.dictTypeCode === dictTypeCode) as DictCode | undefined

            if (!dictType) {
                if (!dictTypeModule.trim()) {
                    throw new Error('数据字典类型不存在，请先选择系统来源后再创建类型')
                }

                const typePayload: DictCode = {
                    dictTypeCode,
                    dictTypeDesc: null,
                    dictTypeModule: dictTypeModule.trim(),
                    dictTypeModuleName: null,
                    dictTypeName: dictTypeCode,
                    enableStatus: '1',
                    remark: null,
                    tenantCode: ''
                }
                const createdType = ensureResponse(
                    await instance.post(`${url}/crm-mdm/v1/dictionary/dicttype`, typePayload, {headers}),
                    '新增数据字典类型失败'
                )
                dictType = createdType.data?.result || typePayload
            }

            await Promise.all(items.map(item => {
                const payload: DictCodeOptions = {
                    path: dictTypeCode,
                    dictCode: item.dictCode,
                    dictDesc: null,
                    dictSort: item.dictSort,
                    dictTypeCode,
                    dictValue: item.dictValue,
                    ext1: '',
                    ext2: '',
                    parentDictCode: ''
                }
                return instance.post(`${url}/crm-mdm/v1/dictionary/dictdata`, payload, {headers}).then(response => {
                    return ensureResponse(response, `新增字典项 ${item.dictCode} 失败`)
                })
            }))

            return {dictType, items}
        },

        /**
         * 在测试环境复制一个完整的数据字典类型及其字典项。
         * @param sourceDictTypeCode 源字典类型编码
         * @param targetDictTypeCode 新字典类型编码
         * @param targetDictTypeName 新字典类型名称
         * @param targetDictTypeModule 新字典所属系统编码
         */
        async copyDictCode(sourceDictTypeCode: string, targetDictTypeCode: string, targetDictTypeName: string, targetDictTypeModule: string) {
            // 统一清理表单首尾空格，后续请求只使用规范化后的业务字段。
            const sourceCode = sourceDictTypeCode.trim()
            const targetCode = targetDictTypeCode.trim()
            const targetName = targetDictTypeName.trim()
            const targetModule = targetDictTypeModule.trim()

            if (!sourceCode || !targetCode || !targetName || !targetModule) {
                throw new Error('源数据字典、类型编码、类型名称和系统来源均不能为空')
            }
            if (sourceCode === targetCode) {
                throw new Error('新类型编码不能与源类型编码相同')
            }

            const {url, Jwt} = useServeStore().getServeDetails('test')
            const headers = {Jwt}
            // 业务接口即使返回 HTTP 200，也可能通过 success=false 表示失败。
            const ensureResponse = (response: any, message: string) => {
                if (!response || response.data?.success === false) {
                    throw new Error(response?.data?.errorMsg || response?.data?.message || message)
                }
                return response
            }
            // 精确查询单个类型，避免接口模糊匹配导致误判。
            const queryType = async (dictTypeCode: string) => {
                const query = qs.stringify({dictTypeCode, page: 1, size: 30, pageNum: 1, pageSize: 30})
                const response = ensureResponse(
                    await instance.get(`${url}/crm-mdm/v1/dictionary/dicttype/findByConditions?${query}`, {headers}),
                    `查询数据字典类型 ${dictTypeCode} 失败`
                )
                return (response.data?.result?.records || []).find((item: DictCode) => item.dictTypeCode === dictTypeCode) as DictCode | undefined
            }

            // 创建前校验源类型存在且目标编码未占用，防止产生重复类型。
            const sourceType = await queryType(sourceCode)
            if (!sourceType) {
                throw new Error(`源数据字典 ${sourceCode} 不存在`)
            }
            if (await queryType(targetCode)) {
                throw new Error(`类型编码 ${targetCode} 已存在，请更换后重试`)
            }

            const typePayload: DictCode = {
                dictTypeCode: targetCode,
                dictTypeDesc: sourceType.dictTypeDesc,
                dictTypeModule: targetModule,
                dictTypeModuleName: null,
                dictTypeName: targetName,
                enableStatus: sourceType.enableStatus,
                remark: sourceType.remark,
                tenantCode: sourceType.tenantCode || ''
            }
            ensureResponse(
                await instance.post(`${url}/crm-mdm/v1/dictionary/dicttype`, typePayload, {headers}),
                '新增目标数据字典类型失败'
            )

            // 类型创建成功后查询源明细树，再展开为父节点优先的新增顺序。
            const detailQuery = qs.stringify({dictTypeCode: sourceCode, page: 1, size: 10000, pageNum: 1, pageSize: 10000})
            const detailResponse = ensureResponse(
                await instance.get(`${url}/crm-mdm/v1/dictionary/dictdata/findTreeByDictTypeCode?${detailQuery}`, {headers}),
                '查询源数据字典详情失败'
            )
            const sourceItems = this.flattenTreeFlatMapDictCodeOption(detailResponse.data?.result?.records || [])

            // 逐项串行新增，保证子节点提交前其父节点已经存在。
            for (const sourceItem of sourceItems) {
                // 服务端生成新 ID，children 仅用于树形展示，不属于新增接口字段。
                const {id: _id, children: _children, ...item} = sourceItem
                const payload: DictCodeOptions = {
                    ...item,
                    path: String(item.path || sourceCode).replace(sourceCode, targetCode),
                    dictTypeCode: targetCode
                }
                ensureResponse(
                    await instance.post(`${url}/crm-mdm/v1/dictionary/dictdata`, payload, {headers}),
                    `新增字典项 ${sourceItem.dictCode} 失败`
                )
            }

            return {dictType: typePayload, itemCount: sourceItems.length}
        },

        /**
         * 获取数据字典列表（正式和测试）
         * @param params
         */
        async getDictCodeTypeAll(params = {}) {
            const {url: urlTest, Jwt: jwtTest} = useServeStore().getServeDetails('test')
            const {url: urlPro, Jwt: jwtPro} = useServeStore().getServeDetails('prod')
            const requestParams = {
                dictTypeName: "",
                dictTypeCode: "",
                dictTypeModule: "" ,
                page: 1,
                size: 10000,
                ...params,
            }

            const requestParamsToString = qs.stringify(requestParams)
            const headers = {Jwt: jwtTest}
            const headersPao = {Jwt: jwtPro}

            const sendRequest = async (url: string, headers: Record<string, string>) => {
                return safeAwait(instance.get(`${url}/crm-mdm/v1/dictionary/dicttype/findByConditions?${requestParamsToString}`, {headers}))
            }

            const resResultTest = await sendRequest(urlTest, headers)
            const resResultPro = await sendRequest(urlPro, headersPao)

            const testData = resResultTest.data.result.records
            const proData = resResultPro.data.result.records

            this.dictCodeOfTest = testData
            this.filterNewlyAddedData(testData, proData)

        },

        /**
         * 过滤出 新增的数据
         * @param testData
         * @param proData
         */
        filterNewlyAddedData(testData: DictCode[], proData: DictCode[]) {
            const typeCodePro = proData.map((i:DictCode) => i.dictTypeCode )
            this.newlyAddedDictCodeData = testData.filter((i:DictCode) => !typeCodePro.includes(i.dictTypeCode))
        },

        /**
         * 根据所提供的专业字典代码和选项更新字典代码选项
         * @param {DictCodeOptions[]} dictCodeOption1
         * @param {DictCodeOptions[]} dictCodeOption2
         * @param {string[]} dictCodes
         * @return {DictCodeOptions[]}
         */
        filterAndUpdateDictCodeOptions (dictCodeOption1: DictCodeOptions[], dictCodeOption2: DictCodeOptions[], dictCodes: string[]): DictCodeOptions[] {
            return dictCodeOption1.filter((item: DictCodeOptions) => {
                delete item.id;
                const code = `${item.path},${item.dictValue}`;

                const findPro = dictCodeOption2.find((itemPro: DictCodeOptions) => itemPro.path === item.path);
                if (findPro) { // 如果找到赋值id更新
                    item.id = findPro.id;
                } else { // 未找到直接返回
                    return item
                }

                return !dictCodes.includes(code);
            });
        },

        /**
         * 扁平化 测试环境 数据字典详情树
         * @param tree
         */
        flattenTreeFlatMapDictCodeOption (tree: DictCodeOptions[]): DictCodeOptions[] {
            return tree.flatMap(node => [node, ...this.flattenTreeFlatMapDictCodeOption(node.children || [])])
        },

        /**
         * 正式环境 数据字典详情 的 配置编码集合
         * @param tree
         */
        flattenTreeFlatMapProCodes (tree: DictCodeOptions[]): string[] {
            return tree.flatMap(node => [`${node.path},${node.dictValue}` , ...this.flattenTreeFlatMapProCodes(node.children || [])]);
        },


    }
})
