/*
 * @Author: chenlei
 * @Date: 2022-01-14 13:50:47
 * @LastEditors: yzr
 * @LastEditTime: 2023-03-01 14:22:26
 * @Description:
 */

const defaultConfig = [
  {
    type: "form-input",
    controlType: {
      text: {
        controlTitle: "文本",
        oldType: "input",
      },
      email: {
        controlTitle: "邮箱",
      },
      phone: {
        controlTitle: "手机",
      },
      password: {
        controlTitle: "密码",
      },
      textarea: {
        controlTitle: "多行文本",
      },
    },
  },
  {
    type: "form-upload",
    controlType: {
      image: {
        controlTitle: "图片上传",
        accept: "image/*",
        oldType: "upload",
      },
      file: {
        controlTitle: "文件上传",
        oldType: "fileUpload",
        accept:
          ".doc,.docx,.xml,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      },
    },
    dimensionType: {
      single: {
        dimensionTitle: "单",
      },
      muilt: {
        dimensionTitle: "多",
      },
    },
    text: "点击上传",
  },
  //
  
  {
    type: "form-select",
    controlTitle: "下拉框",
    isSupportDict: true,
    dimensionType: {
      single: {
        dimensionTitle: "单",
        oldType: "select",
      },
      muilt: {
        dimensionTitle: "多",
        oldType: "multi_select",
      },
    },
  },
  {
    type: "form-tree-select",
    controlTitle: "树形下拉框",
    dimensionType: {
      single: {
        dimensionTitle: "单",
        oldType: "FormSelectTreeNew",
      },
      muilt: {
        dimensionTitle: "多",
        oldType: "FormSelectTreeNewMultiple",
      },
    },
  },
  {
    type: "form-input-number",
    controlTitle: "数字输入框",
    oldType: "inputNumber",
  },
  {
    type: "form-radio",
    controlTitle: "单选框",
    isSupportDict: true,
    oldType: "radio",
  },
  {
    type: "form-checkbox",
    controlTitle: "复选框",
    isSupportDict: true,
    oldType: "checkbox",
  },
  {
    type: "form-switch",
    controlTitle: "开关",
    oldType: "switch",
  },
  {
    type: "form-cascader",
    controlTitle: "多级联动",
    oldType: "cascader",
  },
  {
    type: "form-datapicker",
    controlType: {
      date: {
        controlTitle: "日期选择器",
        format: "YYYY-MM-DD",
        oldType: "DatePicker",
      },
      dataRange: {
        controlTitle: "日期范围选择器",
        format: "YYYY-MM-DD",
      },
      time: {
        controlTitle: "时间选择器",
        format: "YYYY-MM-DD HH:mm:ss",
        oldType: "TimePicker",
      },
      timeRange: {
        controlTitle: "时间范围选择器",
        format: "YYYY-MM-DD HH:mm:ss",
      },
      year: {
        controlTitle: "年选择器",
        format: "YYYY",
      },
      month: {
        controlTitle: "月选择器",
        format: "YYYY-MM",
      },
    },
  },
  {
    type: "form-rich-text",
    controlTitle: "富文本",
    oldType: "FormEdit",
  },
  {
    type: "form-header",
    controlTitle: "标题",
    oldType: "formHeader",
  },
  {
    type: "custom",
    controlTitle: "自定义控件",
  },
];

function getControls() {
  let _type = [];
  let data = defaultConfig;
  data.forEach((item) => {
    let {
      type,
      oldType,
      controlType,
      isSupportDict,
      dimensionType,
      controlTitle,
      ...props
    } = item;
    let types = controlType ? Object.keys(controlType) : [];
    let dimensions = dimensionType ? Object.keys(dimensionType) : [];

    if (types && types.length) {
      types.forEach((typeKey) => {
        let { controlTitle, ...controlProps } = item.controlType[typeKey];
        let tmp: any = {};
        // 维度
        if (dimensions && dimensions.length) {
          dimensions.forEach((dimension) => {
            let { dimensionTitle, ...dimensionProps } =
              item.dimensionType[dimension];
            let title = `${controlTitle}(${dimensionTitle})`;
            tmp = {
              type: item.type,
              controlType: `${item.type}@${typeKey}@${dimension}`,
              desc: title,
              isSupportDict,
              props: {
                type: `${typeKey}@${dimension}`,
                ...controlProps,
                ...dimensionProps,
              },
            };
            // 兼容老系统
            if (item.dimensionType[dimension].oldType) {
              tmp.oldType = item.dimensionType[dimension].oldType;
            }
            _type.push(tmp);
          });
        }
        // 类型
        else {
          tmp = {
            type: item.type,
            controlType: `${item.type}@${typeKey}`,
            desc: controlTitle,
            oldType,
            isSupportDict,
            props: {
              type: typeKey,
              ...controlProps,
            },
          };

          // 兼容老系统
          if (item.controlType[typeKey].oldType) {
            tmp.oldType = item.controlType[typeKey].oldType;
          }

          _type.push(tmp);
        }
      });
    } else {
      _type.push({
        type: item.type,
        controlType: item.type,
        desc: item.controlTitle,
        oldType,
        isSupportDict,
        props: {
          ...props,
        },
      });
    }
  });

  return _type;
}

const controls = getControls();
export const getControlOptions = function () {
  let options = [];
  controls.forEach((item) => {
    options.push({
      ...item,
      label: item.desc,
      value: item.controlType,
    });
  });
  return options;
};

const getControlMaps = function () {
  let components = new Map();
  controls.forEach((item) => {
    if (!components.has(item.controlType)) {
      components.set(item.controlType, item);
    }
  });
  return components;
};

export const controlMaps = getControlMaps();

export default controls;
