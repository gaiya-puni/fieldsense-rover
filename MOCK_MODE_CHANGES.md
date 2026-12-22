# 前端 Mock 模式改动记录

这个文件记录的是为了让同学在没有小车、没有后端的情况下，也能只打开前端优化界面而加入的模拟数据模式。

## 涉及文件

只动了前端这两个文件：

- `frontend/src/utils/config.js`
- `frontend/src/utils/api.js`

## 1. config.js 具体行号

文件：`frontend/src/utils/config.js`

新增位置：

```js
4: // MOCK MODE: true 表示不用连接小车/后端，前端直接使用模拟数据。
5: // 给同学优化界面时可改成 true；连接真实小车时改回 false。
6: export const USE_MOCK = false
```

使用方法：

- `USE_MOCK = false`：真实小车模式，继续访问 `http://192.168.0.100:8000`
- `USE_MOCK = true`：模拟数据模式，不需要小车开机，也不需要后端

## 2. api.js 具体行号

文件：`frontend/src/utils/api.js`

### 第 1 行

原来只导入 `BASE_URL, TIMEOUT`，现在多导入了 `USE_MOCK`：

```js
1: import { BASE_URL, TIMEOUT, USE_MOCK } from './config'
```

### 第 37 行

原来的真实接口对象从 `api` 改名成了 `realApi`：

```js
37: const realApi = {
```

这样做是为了后面可以在真实接口和模拟接口之间切换。

### 第 85-255 行

这是新增的模拟数据代码块：

```js
85: // MOCK MODE: delete this block and USE_MOCK in config.js when mock data is no longer needed.
86-190: 模拟阈值、时间格式、模拟传感器数据、历史数据、统计数据、CSV 导出数据
191-255: const mockApi = { ... }
```

这个 `mockApi` 覆盖了前端目前用到的接口：

- `login`
- `changePassword`
- `getLatest`
- `getStatus`
- `getTrend`
- `getHistory`
- `getStats`
- `getExportUrl`
- `getThresholds`
- `updateThresholds`

Mock 模式登录账号：

```text
admin / admin123
```

### 第 257 行

最后这一行根据 `USE_MOCK` 自动选择接口来源：

```js
257: export const api = USE_MOCK ? mockApi : realApi
```

## 给同学优化界面时怎么开

打开：

```text
frontend/src/utils/config.js
```

把第 6 行改成：

```js
export const USE_MOCK = true
```

然后运行：

```powershell
cd C:\Users\Administrator\Desktop\car\app\frontend
npm run dev:h5
```

前端就可以不连接小车直接显示数据。

## 连接真实小车时怎么关

打开：

```text
frontend/src/utils/config.js
```

把第 6 行改回：

```js
export const USE_MOCK = false
```

这样就会继续请求真实后端：

```text
http://192.168.0.100:8000
```

## 以后想彻底删除 Mock 模式

删除下面这些内容：

1. `frontend/src/utils/config.js` 第 4-6 行

```js
// MOCK MODE: true 表示不用连接小车/后端，前端直接使用模拟数据。
// 给同学优化界面时可改成 true；连接真实小车时改回 false。
export const USE_MOCK = false
```

2. `frontend/src/utils/api.js` 第 85-255 行

从这一行开始：

```js
// MOCK MODE: delete this block and USE_MOCK in config.js when mock data is no longer needed.
```

一直删到：

```js
}
```

也就是 `mockApi` 结束的位置。

3. `frontend/src/utils/api.js` 第 1 行改回：

```js
import { BASE_URL, TIMEOUT } from './config'
```

4. `frontend/src/utils/api.js` 第 37 行改回：

```js
export const api = {
```

5. 删除 `frontend/src/utils/api.js` 第 257 行：

```js
export const api = USE_MOCK ? mockApi : realApi
```

删完以后，前端就只剩真实小车后端模式。
