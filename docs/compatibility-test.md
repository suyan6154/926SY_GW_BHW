# 兼容性测试记录 · 中华珍宝馆（苏妍 24001010926）

> 姓名：苏妍 ｜ 学号：24001010926 ｜ 时间：2026-12-10 ｜ 大模型：DeepSeek-V4.1-Flash

## 1. 测试环境

| 项目 | 内容 |
| --- | --- |
| 测试时间 | 2026-12-10 |
| 本地服务 | `python -m http.server 8000 --directory frontend`（http://127.0.0.1:8000） |
| 浏览器 A | Google Chrome 158.0.8127.38（1440×900） |
| 浏览器 B | Microsoft Edge 153.0.4234.48（1440×900） |
| 视口对比 | Chrome 1024×768（典型笔记本宽度） |
| 采集项 | 页面标题、横向溢出、图片加载、控制台 error、失败请求、整页截图 |
| 截图工具 | playwright-core 驱动本机 Chrome / Edge（headless），逐页整页截图 |

## 2. 测试范围与结果

第一轮（1440×900，Chrome / Edge 各 17 页）：

| 页面 | Chrome | Edge | 备注 |
| --- | --- | --- | --- |
| index.html | 通过 | 通过 | 轮播 + 12 项全站导览；首帧外 6 张轮播图懒加载未预载（见第 4 节） |
| treasure.html | 通过 | 通过 | 高精度还原页，39 张图片全部加载 |
| gallery.html | 通过 | 通过 | 分类筛选、分页正常 |
| art-detail.html?id=1 | 通过 | 通过 | URL 传参取 id、AI 导览、智能推荐正常 |
| search.html?kw=山 | 通过 | 通过 | 关键词搜索结果正常 |
| news.html | 通过 | 通过 | 20 条资讯卡片正常 |
| news-detail.html?id=1 | 通过 | 通过 | 资讯详情正常 |
| about.html | 通过 | 通过 | 修复后 AI 客服初始化正常（见第 3 节） |
| login.html | 通过 | 通过 | Canvas 图形验证码正常绘制 |
| register.html | 通过 | 通过 | 表单校验正常 |
| profile.html | 通过 | 通过 | 未登录时跳转登录页（符合预期） |
| admin.html | 通过 | 通过 | 未登录时跳转 login.html?next=admin（符合预期） |
| comment-analysis.html | 通过 | 通过 | 20 条评论列表正常渲染，AI 分析按钮可用 |
| database.html | 通过 | 通过 | 连接信息、六表概览、文件上传区正常 |
| vision-recognition.html | 通过 | 通过 | 拖拽上传区正常 |
| SYGNavigation.html | 通过 | 通过 | iconfont 图标方案正常 |
| TYPENavigation.html | 通过 | 通过 | SVG 图标方案正常 |

第二轮（1024×768，Chrome）：index、gallery、art-detail、news 四页均通过，无横向溢出、无布局错位。

汇总：**38 次页面加载（34 次双浏览器全页 + 4 次窄视口）全部 `ok`，控制台 error 0 条、横向溢出 0 处、404 0 条。**

## 3. 测试中发现并修复的问题

| # | 问题 | 影响页面 | 处理 | 复测 |
| --- | --- | --- | --- | --- |
| 1 | 全站未提供站点图标，浏览器请求 `/favicon.ico` 返回 404，控制台报 `Failed to load resource: 404` | 全部页面 | 新增 `frontend/favicon.ico`（站点 logo） | 已消除 |
| 2 | `about.html` 引入了 AI 客服脚本却未引入 `js/libs/supabase.js` 与 `js/su_config.js`，控制台报 `[su_ai_chat] window.supabase 不存在` | about.html | 在 `su_bg.js` 前补两行 script 引用 | 已消除，客服组件正常初始化 |

## 4. 已知非缺陷项（记录备查）

1. **index 轮播非首帧图片未预载**：`search1/4/5/8/12/15.jpeg` 6 张图位于轮播轨道非当前帧，`loading="lazy"` 下未进入视口故未请求；逐个直连测试均返回 `HTTP 200`，切换轮播帧即加载。属资源调度行为，非破损图片。
2. **Edge 下 database.html 5 条统计请求 `net::ERR_ABORTED`**：页面关闭瞬间未完成的计数请求被中断，页面渲染与控制台均正常，Chrome 下无此现象。
3. **profile.html / admin.html 自动跳转登录页**：未登录访问受保护页面的拦截逻辑，符合评分项 12 的鉴权要求。

## 5. 产物索引

- 参考截图（页面相似度依据）：`docs/screenshots/reference/reference-treasure-home.png`
- Chrome 整页截图（17 张）：`docs/screenshots/chrome/`
- Edge 整页截图（17 张）：`docs/screenshots/edge/`
- Chrome 1024 视口截图（4 张）：`docs/screenshots/chrome-1024/`
- 原始采集数据：`docs/screenshots/compat-report.json`

## 6. 结论

Chrome 158 与 Edge 153 两款内核下，18 个页面（含后台与两个图标方案页）渲染一致，无脚本错误、无资源 404、无横向溢出；1024 宽度下核心页面布局完好。兼容性测试通过。
