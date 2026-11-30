# 提示词记录（追加写入，禁止覆盖）

## 2026-11-30 14:21:53 | 模型：DeepSeek-V4.1-Flash

在当前项目根目录创建 AGENTS.md，写入以下规则。

### 项目结构与技术栈
- 前端：frontend/ 目录
  - 原生 HTML、CSS、JavaScript
  - 目录结构：frontend/ 下建 css/、js/、fonts/、images/ 子目录；
    fonts/ 存放 iconfont 图标文件（如果有）
  - 后台和数据库使用 supabase，cdn 下载到本地，每个表里有 20 条有意义的模拟数据。
    所有修改的文件都在 frontend 目录，使用 supabase mcp。

### 命名与注释
- CSS 类名、JS 变量名、JS 函数名、数据库表名（及字段相关命名）一律以 su_ 开头
- 每个文件头部包含注释块：
  姓名：苏妍 | 学号：24001010926 |
  时间：yyyy-mm-dd | 大模型：{本次使用的大模型名称}

### 记录文件（一律追加写入，禁止覆盖已有内容）
- su_prompt.md（项目根目录）：所有 css 类名、id 名、js 变量都以 su_ 开始；
  所有的提示词都在执行之前写入文件 su_prompt.md，以附加的方式写入，不覆盖之前的内容，
  写入的内容包括时间、使用的模型、提示词内容。同时把每次新增的提示词都放入该文件。
- su_database.md：每次建表、改表或插入数据后，按执行顺序追加对应 SQL 语句
  （含测试数据的 INSERT）。

### 前端约定
- 服务器返回的数据和错误信息输出到浏览器控制台（console.log / console.error）；
- 新建 HTML 页面后，在 frontend/index.html 中追加超链接入口；文件名包含 detail 的页面除外。

## 2026-11-30 14:26:46 | 模型：DeepSeek-V4.1-Flash

初始化项目。
请初始化本项目：
1、git init + .gitignore（排除 node_modules、.env）+ 首次提交
2、按 AGENTS.md 规则创建前后端目录骨架、安装依赖、
3、创建前端首页 index.html，包括姓名苏妍、学号24001010926、项目名称、项目类别（自选、模仿），
   所有完成的 html 页面的超链接。有 canvas 背景动画。主体是页面链接导航。页面美观。
4、创建 readme.md，在根目录下，包括学号24001010926、姓名苏妍。

补充确认：项目名称＝苏妍 · 校园信息平台；项目类别＝自选；后端目录采用 backend/sql 存放建表脚本。

