/*
 * @Author: chenlei
 * @Date: 2021-10-19 11:47:29
 * @LastEditors: NeveSto
 * @LastEditTime: 2022-10-11 11:26:36
 * @Description:
 */
/**
 * 下载文件
 * @params file Object
 */
export const download = (file, fileName) => {
  const content = file;
  // const blob = new Blob(content) // 构造一个blob对象来处理数据
  // 对于<a>标签，只有 Firefox 和 Chrome（内核） 支持 download 属性
  // IE10以上支持blob但是依然不支持download
  if ("download" in document.createElement("a")) {
    // 支持a标签download的浏览器
    const link = document.createElement("a"); // 创建a标签
    link.download = fileName; // a标签添加属性
    link.style.display = "none";
    link.href = file;
    document.body.appendChild(link);
    link.click(); // 执行下载
    URL.revokeObjectURL(link.href); // 释放url
    document.body.removeChild(link); // 释放标签
  }
};

/**
 * 触发 window.resize
 */
export function triggerWindowResizeEvent() {
  const event = document.createEvent("HTMLEvents");
  event.initEvent("resize", true, true);
  event.eventType = "message";
  window.dispatchEvent(event);
}

/**
 * 判断一个节点是否在另一个节点内部
 * @param  node1 判断的节点
 * @param  node2 范围节点
 */
export function isFatcher(node1, node2) {
  while (node1.parentNode) {
    // eslint-disable-next-line no-param-reassign
    node1 = node1.parentNode;
    if (node1.parentNode === node2) return true;
  }
  return false;
}

/**
 * 获取uuid
 * @param {Number} len 获取的uuid长度
 * @param {Number} radixs 基数2，10，16
 */
export function getUuid(len, radixs) {
  const chars =
    "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz".split("");
  const uuid = [];
  const radix = radixs || chars.length;
  if (len) {
    for (let i = 0; i < len; i += 1)
      uuid[i] = chars[0 | (Math.random() * radix)]; // eslint-disable-line no-bitwise
  } else {
    let r;
    // requires these characters
    uuid[8] = "-";
    uuid[13] = "-";
    uuid[18] = "-";
    uuid[23] = "-";
    uuid[14] = "4";
    // Fill in random data.  At i==19 set the high bits of clock sequence as
    for (let i = 0; i < 36; i += 1) {
      if (!uuid[i]) {
        r = 0 | (Math.random() * 16); // eslint-disable-line no-bitwise
        uuid[i] = chars[i === 19 ? (r & 0x3) | 0x8 : r]; // eslint-disable-line no-bitwise
      }
    }
  }
  return uuid.join("");
}

/**
 * 判断数据是否为空
 */
export function isEmpty(value) {
  if (value == null) {
    // 等同于 value === undefined || value === null
    return true;
  }
  const type = Object.prototype.toString.call(value).slice(8, -1);
  switch (type) {
    case "String":
      return !value;
    case "Array":
      return !value.length;
    case "Object":
      return Object.keys(value).length === 0; // 普通对象使用 for...in 判断，有 key 即为 false
    default:
      return false; // 其他对象均视作非空
  }
}

/**
 * @description 对象数组去重
 * @param {arr} 数据源（数组）
 * @param {key} 键
*/
export function duplicate(arr, key) {
  if (key) {
    const hash = {};
    const result = arr.reduce((item, next) => {
      // eslint-disable-next-line no-unused-expressions
      hash[next[key]] ? '' : (hash[next[key]] = true && item.push(next));
      return item;
    }, []);
    return result;
  // eslint-disable-next-line no-else-return
  } else {
    const x = new Set(arr);
    return [...x];
  }
}

//获得年月日时分秒
//传入日期//例：2020-10-27T14:36:23
export function timeFormatSeconds(time, type) {
  var d = new Date();
  // time=time.toString();
  if(time)
  {
      if(time.indexOf('T')==-1)
      {
          try {
              time=time.replace(/-/g,"/"); //为了兼容IE
          } catch (error) {
              // console.error('timeFormatSeconds==',error)
          }
      } 
      d = new Date(time);
  }
  var year = d.getFullYear();
  var month = d.getMonth() + 1;
  var day = d.getDate();
  var hours = d.getHours();
  var min = d.getMinutes();
  var seconds = d.getSeconds();

  if (month < 10) month = '0' + month;
  if (day < 10) day = '0' + day;
  if (hours < 0) hours = '0' + hours;
  if (min < 10) min = '0' + min;
  if (seconds < 10) seconds = '0' + seconds;

  var res = "";
  switch (type) {
      case 1:
          res = (year + '-' + month + '-' + day + ' ' + hours + ':' + min);
          break;
      case 2:
          res = (year + '-' + month + '-' + day);
          break;

      default:
          res = (year + '-' + month + '-' + day + ' ' + hours + ':' + min + ':' + seconds);
          break;
  }
 
  return res;
}
