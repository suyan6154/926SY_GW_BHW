# 中华珍宝馆 · 中国书画珍品展示网站

- 姓名：苏妍
- 学号：24001010926

## 项目概况

本项目为《高级网页设计 I》三级项目，模仿中华珍宝馆网页版制作的 PC 端书画珍品展示网站：`index.html` 为站点首页（珍品轮播 + 全站导览），`treasure.html` 为高精度还原中华珍宝馆网页版的门面页面，其余页面为数据驱动的功能页，涵盖作品浏览、搜索、资讯、账号体系与后台管理（前台 11 页 + 后台管理页 1 页）。

## 技术架构

- 前端：原生 HTML5 / CSS3 / JavaScript（ES6+），不使用框架
- 后端 / 数据库：Supabase（PostgreSQL + RLS 行级安全 + RPC + Edge Function）
- 图表：ECharts（本地引入 `js/libs/echarts.min.js`）
- 图标：iconfont（本地 `fonts/`）、FontAwesome / Lucide（本地 `vendor/`，非在线 CDN）
- LLM：硅基流动 DeepSeek-V4-Flash，经 Supabase Edge Function 代理调用（AI 赏画导览 / AI 客服 / 智能推荐）

## 页面清单

| 文件 | 层级 | 功能 |
| --- | --- | --- |
| index.html | 一级首页 | 站点首页：珍品推荐轮播、全站导览入口 |
| treasure.html | 前台 | 高精度还原页：每日推荐、推荐画单、热搜榜（不得修改） |
| gallery.html | 二级列表 | 珍宝列表：书画作品浏览、分类筛选与分页 |
| art-detail.html | 三级详情 | 作品详情：URL 传参取 id、大图欣赏、AI 赏画导览、智能推荐 |
| search.html | 前台 | 搜索结果：作品关键词搜索 |
| news.html | 二级列表 | 馆内资讯列表 |
| news-detail.html | 三级详情 | 资讯详情、AI 资讯解读 |
| about.html | 前台 | 关于项目：选题说明与页面导航 |
| login.html | 前台 | 登录（Canvas 图形验证码） |
| register.html | 前台 | 注册 |
| profile.html | 前台 | 个人中心：收藏、浏览记录等 |
| admin.html | 后台 | 后台管理：四实体增删改查 + ECharts 仪表盘 |

## 本地运行

```bash
python -m http.server 8000 --directory frontend
```

浏览器访问：

- 站点首页：http://localhost:8000/index.html
- 高精度还原页：http://localhost:8000/treasure.html

## 发布链接

- GitHub 仓库：https://github.com/suyan6154/926SY_GW_BHW
- 在线访问（GitHub Pages）：https://suyan6154.github.io/926SY_GW_BHW/
- 子页面示例：https://suyan6154.github.io/926SY_GW_BHW/frontend/treasure.html

## 测试账号

- 账号：`su_yan01`
- 密码：`test123456`

## 目录结构

```text
.
├── frontend/                     前端（原生 HTML / CSS / JavaScript）
│   ├── index.html                首页（珍品轮播 + 全站导览）
│   ├── treasure.html             高精度还原页（中华珍宝馆网页版）
│   ├── gallery.html              珍宝列表页
│   ├── art-detail.html           作品详情页
│   ├── search.html               搜索结果页
│   ├── news.html                 馆内资讯列表页
│   ├── news-detail.html          资讯详情页
│   ├── about.html                关于项目页
│   ├── login.html / register.html 登录 / 注册页
│   ├── profile.html              个人中心页
│   ├── admin.html                后台管理页
│   ├── comment-analysis.html     评论分析页（AI 情感分析 + ECharts）
│   ├── database.html             数据库连接页（文件知识库 + 六表概览）
│   ├── vision-recognition.html   多模态识别页（图片识别 + 站内匹配）
│   ├── css/                      样式文件（含统一入口 suyan.css）
│   ├── js/                       脚本文件（libs/ 含本地 supabase-js、ECharts、pdf.js、mammoth）
│   ├── fonts/                    iconfont 图标文件
│   ├── images/                   图片资源
│   ├── vendor/                   本地化的 FontAwesome / Lucide 资源
│   └── favicon.ico               站点图标
├── docs/
│   ├── compatibility-test.md     兼容性测试记录（Chrome / Edge / 1024 视口）
│   └── screenshots/              参考截图与运行截图（reference / chrome / edge / chrome-1024）
├── 24001010926-苏妍.sql          数据库导出文件（建表 + RLS + RPC + 测试数据）
├── su_prompt.md                  提示词记录（追加写入，含时间/模型/提示词）
├── su_database.md                数据库变更 SQL 记录（追加写入）
├── su_api.md                     接口文档（路径、参数、请求与响应示例）
└── AGENTS.md                     项目开发规则（命名/目录/代码风格约定）
```

## 记录文件与提交物

| 指导书提交物 | 本项目文件 | 说明 |
| --- | --- | --- |
| 提示词记录 | `su_prompt.md` | 55 条，按时间追加，含时间、模型、提示词全文 |
| 接口文档 | `su_api.md` | 14 个接口，含请求参数与响应示例 |
| 数据库文档 | `su_database.md` | 按执行顺序的建表 / RPC / 测试数据 SQL |
| 数据库导出 | `24001010926-苏妍.sql` | 可据此完整重建数据库 |
| 参考截图 | `docs/screenshots/reference/` | 中华珍宝馆原站截图（页面相似度依据） |
| 运行截图与测试记录 | `docs/screenshots/` + `docs/compatibility-test.md` | Chrome / Edge / 1024 视口逐页截图与兼容性结论 |
| 项目说明 | `README.md` + `AGENTS.md` | 置于根目录 |
| 演示视频 | 学号-姓名.mp4 | 1–3 分钟，本人语音讲解 |
| 项目报告 | 学号-姓名.pdf / .docx | 按《三级项目报告》模板撰写 |
| 源码包 | 学号-姓名.zip | 不含 node_modules、.env 与本地临时文件 |
