<script>
import Form from '../../form';

export default {
  extends: Form,
  data() {
    return {

    };
  },
  methods: {
    getSelectOptions() {
      const a = 1;
      return new Promise((resolve, reject) => {
        const sino = [
          { label: '标准商品', value: 1 },
          { label: '礼包商品', value: 2 },
          { label: '范围商品', value: 3 },
        ];
        setTimeout(() => {
          if (a === 1) {
            resolve(sino);
          } else {
            reject(new Error('22'));
          }
        }, 1000);
      });
    },
    async optins(name) {
      const rule = this.fApi.getRule(name);
      if (rule.options.length === 0 || rule.refresh) {
        rule.props.loading = true;
        const res = await this.getSelectOptions();
        rule.options = res;
        rule.props.loading = false;
      }
    },
    // 设置表单数据
    ajaxSetDataFn() {
      this.fApi.setValue({});
    },
  },
};
</script>
