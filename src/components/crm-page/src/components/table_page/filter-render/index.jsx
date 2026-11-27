/*
 * @Author: chenlei
 * @Date: 2023-01-05 20:49:31
 * @LastEditors: lei.chen
 * @LastEditTime: 2024-03-05 13:52:04
 * @Description:
 */
import { VXETable } from "vxe-table";
import VxeFormFilterRender from "./components/vxe-render.vue";

// 创建一个以vxeForm筛选的渲染器
VXETable.renderer.add("vxeFormFilterRender", {
  // 不显示底部按钮，使用自定义的按钮
  showFilterFooter: false,
  renderFilter(h, renderOpts, params) {
    return [
      <VxeFormFilterRender
        renderOpts={renderOpts}
        params={params}></VxeFormFilterRender>,
    ];
  },
  // 重置筛选复原方法（当未点击确认时，该选项将被恢复为默认值）
  filterResetMethod({ options, column }) {
    options.forEach((option) => {
      option.data = column.filterRender.props.formData;
    });
  },
});
