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

## 2026-11-30 14:40:14 | 模型：DeepSeek-V4.1-Flash

安装 mcp：claude mcp add --scope project --transport http supabase
"https://mcp.supabase.com/mcp?project_ref=zeeaklvrdsqhkgxznkzg&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks"。
然后安装 skill：npx skills add supabase/agent-skills。

## 2026-11-30 14:50:55 | 模型：DeepSeek-V4.1-Flash

新增一个新闻列表的设计与实现页面，后台和数据库使用 supabase，cdn 下载到本地，表里有 20 条有意义的模拟数据。
数据库信息在根目录的 database.md 文件中记录。所有操作都在 frontend 目录，不修改任何 backend 目录，使用 supabase mcp。
新闻列表里可以有生成的图片。

## 2026-12-06 22:09:33 | 模型：DeepSeek-V4.1-Flash

我在 frontend 文件夹里新增了新的 html 文件和对应的文件夹，你把两个代表 image 的文件夹合并并且对应代码的位置也需要修改一下，
然后你看看怎么让我新增的文件融入我的项目里。

补充确认：标准整合（不含类名 su_ 化）；iconfont 迁入 frontend/fonts/；删除 front/demo.css 与 front/demo_index.html。

## 2026-12-06 23:15:53 | 模型：DeepSeek-V4.1-Flash

首页可以直接就是首页，不需要在放一个导航了。然后是中华珍宝馆页面。接着是图标页，两个图标页放在一起，可以切换的那种。然后是新闻列表页。

## 2026-12-06 23:20:19 | 模型：DeepSeek-V4.1-Flash

新闻列表页现在布局太乱，容易看不懂，换一个布局，清晰明了一点。

## 2026-12-07 13:30:03 | 模型：DeepSeek-V4.1-Flash

新闻列表的图片太少了，二十条新闻对应六张图片，图片太容易重复了。








## 2026-12-07 13:40:00 | 模型：GLM-5.3-Flash

做 PC 端三级项目：根据《高级网页设计I 三级项目实验指导书》完成项目规划，生成规划文档（spec.md / tasks.md / checklist.md），暂不实际开发。模仿对象：中华珍宝馆网页版（frontend/treasure.html）。Git 仓库：https://github.com/suyan6154/926SY_GW_BHW.git。后端走 Supabase（路径 B）。LLM 功能使用硅基流动 API（deepseek-ai/DeepSeek-V4-Flash）。提示词记录按时间顺序追加。

## 2026-12-07 14:10:00 | 模型：GLM-5.3-Flash

先提交一次 git（规划文档），然后按 tasks.md 阶段 2 推进实际开发：Supabase 建 5 个实体表（su_works / su_categories / su_news / su_users / su_favorites），每表 20 条有意义模拟数据，SQL 按执行顺序追加 su_database.md，接口逐个测试。

## 2026-12-07 14:05:00 | 模型：GLM-5.3-Flash

先提交一次 git（规划文档），然后开始实际开发，按照 tasks.md 阶段 2 推进：Supabase 建表（su_works / su_categories / su_news / su_users / su_favorites），每表 20 条有意义模拟数据，建表与插入 SQL 按执行顺序追加到 su_database.md。
