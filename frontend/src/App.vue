<script>
export default {
  onLaunch() {},
  onShow() {},
  onHide() {},
}
</script>

<style lang="scss">
@import './styles/fonts.scss';

page {
  background-color: $bg;
  font-family: -apple-system, 'PingFang SC', 'Helvetica Neue', 'Noto Sans SC', sans-serif;
  -webkit-font-smoothing: antialiased;
  color: $text-dark;
}

* { box-sizing: border-box; }

.page-with-tab {
  min-height: 100vh;
  padding-bottom: $page-tab-pad;
  background: $bg;
}

.num {
  font-family: 'Field Num', -apple-system, 'PingFang SC', 'Noto Sans SC', sans-serif;
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
}

/* 内容区：圆角向上压住田野场景 */
.sheet {
  position: relative;
  margin-top: -52rpx;
  padding-top: 8rpx;
  background: $bg;
  border-radius: 52rpx 52rpx 0 0;
}

.card {
  position: relative;
  margin: 24rpx $page-pad-x 0;
  padding: 30rpx;
  background: $card;
  border-radius: $radius-md;
}

/* 深色仪表面板 */
.panel {
  margin: 24rpx $page-pad-x 0;
  padding: 32rpx;
  border-radius: $radius-lg;
  background: $panel;
  color: #fff;
}

.card-title { display: block; font-size: 30rpx; font-weight: 700; color: $text-dark; }
.card-hint  { display: block; margin-top: 6rpx; font-size: 22rpx; color: $text-light; }

.icon-tile {
  width: 68rpx;
  height: 68rpx;
  border-radius: 20rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

/* 前面加 page 提高优先级：开发模式下框架自带的按钮样式加载得更晚，会盖掉单独的 button 选择器 */
page button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8rpx;
  margin: 0;
  padding: 0;
  line-height: 1.2;
  background-color: transparent;
  font-size: inherit;
  color: inherit;
}
page button::after { border: none; }

.btn-primary, .btn-danger {
  width: 100%;
  height: 96rpx;
  border-radius: $radius-md;
  font-size: 32rpx;
  font-weight: 700;
}
.btn-primary {
  background: $panel;
  color: #fff;
}
.btn-danger {
  background: $card;
  color: $color-error;
}
.btn-primary:active, .btn-danger:active { opacity: 0.85; }
.btn-primary[disabled] { opacity: 0.6; }

/* 输入框：登录、改密共用 */
.field {
  display: flex;
  align-items: center;
  gap: 16rpx;
  height: 96rpx;
  padding: 0 24rpx;
  background: $fill;
  border: 2rpx solid $divider;
  border-radius: $radius-sm;
}
.field:focus-within { border-color: $primary-light; background: $card; }
.field-input {
  flex: 1;
  height: 92rpx;
  font-size: 28rpx;
  color: $text-dark;
  background: transparent;
}
.field-eye { padding: 12rpx; margin-right: -12rpx; }

.error-tip {
  display: flex;
  align-items: center;
  gap: 12rpx;
  padding: 18rpx 22rpx;
  border-radius: $radius-sm;
  background: $color-error-soft;
  color: $color-error;
  font-size: 24rpx;
}

@include wide {
  .page-with-tab { padding-left: $sidebar; padding-bottom: 28px; }
  .sheet {
    margin-top: -32px;
    padding: 6px $wide-pad 0;
    border-radius: 32px 32px 0 0;
  }
  .card, .panel { border-radius: 26px; }
  .uni-page-head { left: $sidebar; }
  uni-button, .tab-item, .link, .segment, .metric-tab, .alert-row, .refresh-btn, .date-picker, .field-eye, .step-btn, .retry { cursor: pointer; }
}
</style>
