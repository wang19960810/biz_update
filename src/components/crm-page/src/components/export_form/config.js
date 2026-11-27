/** @desc 导入模块Api */
export const InterfaceApis = {
    /** 查询单个字典api*/
    dictCodeApi: '/crm-mdm/v1/dictionary/dictdata/findTreeByDictTypeCode',
    /** 下载模版api*/
    downloadTemplateApi: '/v1/importTemplate/importTemplate/findDetailByBusinessCode',
    /** 上传api*/
    uploadApi: '/v1/uploadController/uploadOss',
    /** 确认上传api*/
    sureUploadApi: '/v1/importTask/importTask',
    /** 确认上传详情查询api*/
    sureUploadEditApi: '/v1/importTask/importTask/findDetailByTaskCode',
    /** websocketUrl的api*/
    websocketUrlApi: '/v1/ie/websocket/findServer',
    /** 下载文件的api*/
    downloadFileApi: '/crm-upload/v1/downloadController/download',
    /** 查询文件信息列表Api*/
    uploadFileApi: '/crm-upload/v1/upload/uploadFile/findByObjectNames',
    /** 导出Api*/
    exportApi: '/v1/exportTask/exportTask',
    /** 导出详情查询api*/
    exportDetailApi: '/v1/exportTask/exportTask/findDetailByTaskCode',
};

/** @desc 导出阶段主任务类型集合 */
export const ExportMainStageTypes = ['start', 'running', 'combine', 'upload', 'end'];

/** @desc 导出阶段子任务类型集合 */
export const ExportSonStageTypes = ['start', 'running', 'upload', 'end'];
