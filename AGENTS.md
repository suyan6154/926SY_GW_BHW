# AGENTS.md

姓名：苏妍 | 学号：24001010926 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash

## 项目结构与技术栈

- 前端：`frontend/` 目录
  - 原生 HTML、CSS、JavaScript（不使用框架）
  - 目录结构：`frontend/` 下建 `css/`、`js/`、`fonts/`、`images/` 子目录
  - `fonts/` 存放 iconfont 图标文件（如果有）
- 后台和数据库使用 supabase，第三方库一律下载到本地（禁止 CDN 在线引用），每个表里有 20 条有意义的模拟数据
- 所有修改的文件都在 `frontend/` 目录，使用 supabase mcp

## 目录约定

```text
project/
├── frontend/            # 前端源码（唯一存放页面与资源的位置）
│   ├── index.html       # 首页（站点入口：轮播 + 推荐 + 全站导览）
│   ├── treasure.html    # 高精度还原页（不得修改）
│   ├── *.html           # 业务页面，英文命名，列表/详情成对出现
│   ├── css/             # 样式，suyan.css 为统一入口，其余按页面拆分
│   ├── js/              # 脚本，libs/ 放本地第三方库（supabase.js、echarts.min.js）
│   ├── fonts/           # iconfont 字体与配套 CSS
│   ├── images/          # 图片素材，全部英文命名
│   └── vendor/          # 本地化图标库（FontAwesome / Lucide），非在线 CDN
├── su_prompt.md         # 提示词记录（只追加）
├── su_database.md       # 数据库变更记录（只追加）
├── su_api.md            # 接口文档
├── 24001010926-苏妍.sql  # 数据库导出文件（可完整重建）
└── AGENTS.md            # 本规则文件
```

- 页面、目录、图片文件名一律英文或英文+数字，禁止中文文件名
- 前端资源分类存放，不在根目录散落 css/js/图片

## 代码风格约定

- JavaScript 使用 ES6+（`const`/`let`、箭头函数、模板字符串、`async/await`），文件首行 `'use strict';`
- 统一 2 空格缩进，语句结尾加分号，字符串优先单引号（HTML 属性用双引号）
- 命名：CSS 类名用 BEM 风格且带 `su_` 前缀（如 `su_card__title`）；JS 变量/函数用 `su_` + 小驼峰（如 `su_loadList`）；常量全大写下划线分隔
- 注释使用中文，文件头注释固定格式见上；复杂逻辑上方写一行说明，不写无意义注释
- DOM 操作只用 `querySelector` / `classList` / `dataset`，事件统一 `addEventListener`，不使用内联 `onclick`
- 接口请求统一封装（`fetch` 或 supabase-js），响应与错误一律 `console.log` / `console.error`
- 不使用 Vue / React / jQuery / Bootstrap 等框架与任何在线 CDN 资源

## 命名与注释

- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 `su_` 开头
- 每个文件头部包含注释块：

```text
姓名：苏妍 | 学号：24001010926 | 时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}
```

## 记录文件（一律追加写入，禁止覆盖已有内容）

- `su_prompt.md`（项目根目录）：所有 CSS 类名、id 名、JS 变量都以 `su_` 开头，
  所有的提示词都在执行之前写入文件 `su_prompt.md`，以附加的方式写入，不覆盖之前的内容，
  写入的内容包括时间、使用的模型、提示词内容。同时把每次新增的提示词都放入该文件。
- `su_database.md`：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句
  （含测试数据的 INSERT）。

## 前端约定

- 服务器返回的数据和错误信息输出到浏览器控制台（`console.log` / `console.error`）
- 新建 HTML 页面后，在 `frontend/index.html` 中追加超链接入口；文件名包含 `detail` 的页面除外
