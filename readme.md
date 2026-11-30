# 苏妍 · 校园信息平台

- 学号：24001010926
- 姓名：苏妍
- 项目类别：自选
- 技术栈：原生 HTML / CSS / JavaScript + Supabase（BaaS）

## 目录结构

```text
.
├── frontend/            前端（原生 HTML / CSS / JavaScript）
│   ├── index.html       首页：项目信息 + 页面导航
│   ├── css/             样式
│   ├── js/              脚本
│   │   └── libs/        本地化的第三方库（supabase-js）
│   ├── fonts/           iconfont 图标文件
│   └── images/          图片资源
├── backend/
│   └── sql/             建表与模拟数据脚本（同步记录到 su_database.md）
├── su_prompt.md         提示词记录（追加写入）
├── su_database.md       数据库变更 SQL 记录（追加写入）
└── AGENTS.md            项目开发规则
```

## 本地运行

```bash
npm install
npm run dev
```

默认访问地址：http://localhost:5173

## 约定

- CSS 类名、JS 变量与函数名、数据库表名及字段命名一律以 `su_` 开头
- 每个文件头部包含注释块：姓名、学号、时间、本次使用的大模型
- 服务器返回的数据与错误信息输出到浏览器控制台
- 新建 HTML 页面后，在首页导航中追加超链接入口（文件名包含 `detail` 的页面除外）
