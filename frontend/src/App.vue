<script>
export default {
  onLaunch() {},
  onShow() {},
  onHide() {},
}
</script>

<style lang="scss">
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
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum";
}

button {
  margin: 0;
  padding: 0;
  line-height: 1.2;
  background-color: transparent;
  font-size: inherit;
  color: inherit;
}
button::after {
  border: none;
}
</style>
