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

## 2026-12-07 14:20:00 | 模型：GLM-5.3-Flash

开始阶段三前台页面开发。treasure.html 页面保持现状不再改动，补齐其他页面：art-detail.html（作品详情，URL 传参取 id 调详情接口）、news-detail.html（新闻详情）、login.html、register.html、profile.html（个人中心）、search.html（搜索结果）、about.html（关于页），并在 index.html 追加新页面导航入口（detail 页除外）。所有类名/变量/函数 su_ 前缀，数据用 supabase 接口驱动，资源全部本地。

## 2026-12-07 16:06:49 | 模型：GLM-5.3-Flash

在 frontend/ 目录开发个人中心、搜索结果、关于页三个页面，共创建 6 个文件：
1. profile.html + css/su_profile.css + js/su_profile.js：检查 localStorage 的 su_login_user 做登录拦截（未登录 1.5 秒后跳 login.html）；头像（su_avatar 为空用姓名首字母圆形占位）、用户名、邮箱、注册信息；退出登录清空 su_login_user；我的收藏读 su_favorites 数组用 supabase .in('su_id', ids) 查 su_works 渲染卡片，点击跳 art-detail.html?id=x，可取消收藏（更新 localStorage），空态提示；搜索历史读 su_search_history 渲染，点击跳 search.html?kw=词，可一键清空。
2. search.html + css/su_search.css + js/su_search.js：URL 参数 ?kw= 或输入框搜索（input/回车触发）；同时查 su_works（su_title/su_author ilike）与 su_news（su_title/su_summary ilike），分"珍宝作品"与"新闻资讯"两组渲染；每次搜索关键词写入 su_search_history（去重、最新在前、截断 10 条）；结果计数、空结果提示、骨架屏；视觉风格与 treasure.html 一致（浅色 #f1f1f1、品牌色 #b69a70），页脚 苏妍 · 24001010926 · 2026-12-07。
3. about.html + js/su_about.js（复用 su_main.css，少量补充样式内联）：项目介绍、技术架构（HTML5/CSS3/原生 JS/Supabase）、作者信息（苏妍 24001010926）、页面目录说明，页脚同上。
要求：所有 CSS 类名、JS 变量、函数、id 一律 su_ 前缀；禁止 CDN 在线引用，supabase 本地引入 js/libs/supabase.js + js/su_config.js；数据与错误 console.log/console.error 输出；顶部页头都有返回首页 index.html 链接；node --check 校验三个 JS；不修改 su_nav.js、index.html、news.js 等其他已有文件。

## 2026-12-07 15:00:00 | 模型：GLM-5.3-Flash

在 frontend/ 目录开发中华珍宝馆的作品详情页：创建 art-detail.html、css/su_art_detail.css、js/su_art_detail.js。页面加载后用 URL 参数取 id，用 supabase 查 su_works（select('*, su_categories(su_name)')）展示大图、标题、朝代、作者、分类、馆藏、尺寸、简介、创作背景、浏览量；同分类 neq su_id limit 4 做相关推荐；收藏状态存 localStorage（键 su_favorites，JSON 数组）；canvas 实现 2 倍局部放大镜（mousemove 触发）；加载中显示骨架屏，无 id/非法 id/查询失败显示错误提示并给返回链接。视觉风格与 treasure.html 一致（#f1f1f1 背景、白卡片、#b69a70/#70452f 品牌色、10px 圆角 topbar），类名/变量/函数一律 su_ 前缀，文件名含 detail 不加入导航，页脚'苏妍 · 24001010926 · 2026-12-07'。

## 2026-12-07 15:10:00 | 模型：GLM-5.3-Flash

在 frontend/ 目录开发新闻详情页：新建 news-detail.html、css/su_news_detail.css、js/su_news_detail.js，URL 参数取 id 查 su_news 单条，正文用 su_summary 按句号/换行拆段展示，含大封面（失败兜底）、分类 chip、标题、作者/日期/阅读量、置顶标记、相关新闻（同分类 neq 当前 id，limit 5，点击跳详情）、骨架屏与失败提示，页脚“苏妍 · 24001010926 · 2026-12-07”；并最小改动 su_news.js：列表行/置顶卡片可点击跳转 news-detail.html?id=x（补 su_row-link 类）。视觉风格与 news.html 一致，全部 su_ 前缀。

## 2026-12-07 16:40:00 | 模型：GLM-5.3-Flash

在 frontend/ 目录开发登录页和注册页，共创建 5 个文件：
1. login.html + css/su_auth.css + js/su_login.js：用户名（/^[A-Za-z0-9_]{3,16}$/）、密码（6-20 位）正则行内红字提示（不用 alert）；自绘 canvas 图形验证码（4 位随机字母数字 + 干扰线 + 噪点，点击刷新，提交校验且不区分大小写）；提交调用 supabase RPC su_fn_login(p_username, p_password)；成功把 data 存 localStorage 键 su_login_user 并跳 profile.html，失败显示服务端 message；已登录访问登录页直接跳 profile.html；提供“去注册”链接；页脚 苏妍 · 24001010926 · 2026-12-07。
2. register.html + js/su_register.js（共用 su_auth.css）：用户名/密码同上、确认密码一致校验、邮箱（/^[^\s@]+@[^\s@]+\.[^\s@]+$/）+ 同套 canvas 验证码；提交调用 RPC su_fn_register(p_username, p_password, p_email)；先用 curl 实测注册接口确认响应结构，用户名冲突（code 409）显示 message；注册成功提示后跳 login.html；提供“去登录”链接。
要求：所有 CSS 类名、JS 变量、函数、id 一律 su_ 前缀；禁止 CDN 在线引用，图标用本地 fontawesome，supabase 引入 js/libs/supabase.js + js/su_config.js；数据与错误 console.log/console.error 输出；PC 端页头/主体/页脚布局，表单自定义 CSS 放外部文件 su_auth.css；视觉风格与 su_main.css 一致；node --check 校验 JS；不修改 su_nav.js、index.html 等其他已有文件。

## 2026-12-07 17:00:00 | 模型：GLM-5.3-Flash

重新规划并重做阶段三：treasure.html 允许修改但视觉效果必须保持还原度不变——作品内容改为 Supabase 数据驱动（su_works）、条目可点击跳转 art-detail.html?id=x、接入搜索入口 search.html；珍宝馆为网站主线，校园新闻模块保留为次要栏目。收藏功能在 art-detail 详情页已有，treasure 页保持视觉不变。

## 2026-12-07 | 模型：GLM-5.3-Flash

在 frontend/ 改造 treasure.html（数据驱动、可点击、有功能，视觉还原度完全不变，不改 CSS、不改 DOM 结构与类名，只改链接目标与注入数据渲染）：
1. 新建 frontend/js/su_treasure_data.js（IIFE）：fetch su_works（select su_id,su_title,su_dynasty,su_author,su_image,su_view_count,su_is_recommended，console.log 输出）；每日推荐（.daily-track）优先取 su_is_recommended=true，不足 7 张按 su_id 补齐，渲染与原静态完全一致的作品卡 DOM（第 4、6 张加 daily-card-narrow），末尾保留 .daily-more 卡改 href=search.html；热搜榜（.hotlist-track）按 su_view_count 降序取前 15 渲染（第 6、10 名加 vip-badge），末尾保留 .album-more-hot 卡改 href=search.html；换一批（.daily-refresh）对每日推荐随机重排复用同一渲染函数；渐进增强：fetch 失败 console.error 并保留静态兜底内容不动；脚本放在页面原有轮播内联 script 之后加载。
2. 修改 treasure.html 链接：每日推荐 7 卡→art-detail.html?id=8/16/17/18/15/19/20；热搜榜 15 卡→id=1..15（按千里江山图/溪山行旅图/早春图/簪花仕女图/富春山居图/明沈周山水/集王圣教序/清明上河图/永乐宫三清殿壁画/芥子园画传初集五卷/真草千字文/韩熙载夜宴图/曹全碑/多宝塔碑/兰亭序）；推荐画单 15 张 album-entry→对应代表作品 id；所有"点击查看更多"与区块标题链接→search.html；section-nav：绘画馆→search.html?kw=山水、书法馆→search.html?kw=楷、所有分馆→about.html、推荐画单/新发图/拾英→search.html、展览→news.html、会员→login.html；顶部 utilities 收藏和画单/个人中心→profile.html、消息→news.html（包 a 或加 click 跳转，外观不变）；搜索框回车或图片搜索按钮→search.html?kw=关键词（空不跳转）；</body> 前按顺序引入 js/libs/supabase.js、js/su_config.js、js/su_treasure_data.js。
3. 头部注释时间更新为 2026-12-07、大模型 GLM-5.3-Flash；node --check 校验新 JS；grep 验证 11.html 引用清零、未改动 style 内容。
