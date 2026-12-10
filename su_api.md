# 接口文档 · 中华珍宝馆（苏妍 24001010926）

> 记录时间：2026-12-07（2026-12-10 增补评论、情感分析、多模态识别、文件知识库 4 个接口）｜ 大模型：GLM-5.3-Flash
> 项目 Supabase：`https://zeeaklvrdsqhkgxznkzg.supabase.co`
> 所有测试均以 curl 实测（请求/响应样例均为真实返回，另有截图见报告附录）。

## 1. 通用约定

- **Base URL**：`https://zeeaklvrdsqhkgxznkzg.supabase.co`
- **鉴权头**：REST 接口带 `apikey` 与 `Authorization: Bearer <publishable key>`；管理接口另带 `p_user_id` + `p_token`（登录签发，签名 `su_<id>_<sha256(id|username|su_salt_926)>`，服务端复算校验）
- **统一响应格式**：RPC / Edge Function 类接口统一返回
  `{ "code": 0, "message": "ok", "data": { ... } }`（失败如 `{ "code": 401, "message": "未登录或登录已失效", "data": null }`）
- 列表/详情/搜索为 PostgREST 原生接口（supabase-js 封装），成功返回 JSON 数组/对象，失败返回结构化错误对象；前端在统一封装层处理。

## 2. 接口清单（对照指导书表 2，共 14 个）

| # | 接口 | 方法 | 路径 | 说明 |
|---|------|------|------|------|
| 1 | 作品列表 | GET | `/rest/v1/su_works?select=...&range=0-7` | 分页列表（count=exact 返回 total，含分类联表） |
| 2 | 作品详情 | GET | `/rest/v1/su_works?su_id=eq.1&select=*` | 按 id 返回单条完整数据 |
| 3 | 搜索 | GET | `/rest/v1/su_works?or=(su_title.ilike.*kw*,su_author.ilike.*kw*)` | 关键词过滤并分页 |
| 4 | 登录 | POST | `/rest/v1/rpc/su_fn_login` | 返回 token 与用户信息 |
| 5 | 注册 | POST | `/rest/v1/rpc/su_fn_register` | 校验用户名唯一性 |
| 6 | 管理新增/修改/删除 | POST | `/rest/v1/rpc/su_fn_admin_save` | **需携带 token**；entity=works/categories/news/users |
| 7 | 用户列表（后台） | POST | `/rest/v1/rpc/su_fn_admin_list_users` | **需携带 token**；搜索+分页 |
| 8 | 统计 | POST | `/rest/v1/rpc/su_fn_stats` | 仪表盘图表数据 |
| 9 | AI 赏画导览 | POST | `/functions/v1/su-ai-guide` | Edge Function 代理 LLM |
| 10 | AI 客服问答 | POST | `/functions/v1/su-ai-chat` | Edge Function 多轮对话+检索来源（v7 起同时检索文件知识库） |
| 11 | 评论列表 / 新增 | GET / POST | `/rest/v1/su_comments?su_work_id=eq.1` | 详情页评论；RLS 允许 anon 读与插 |
| 12 | AI 评论情感分析 | POST | `/functions/v1/su-ai-comment` | 按作品或全站分析评论，返回总结/情感分布/关键词/建议 |
| 13 | 多模态图片识别 | POST | `/functions/v1/su-ai-vision` | base64 图片识别书画，并匹配站内珍宝 |
| 14 | 文件知识库（AI 检索源） | GET / POST | `/rest/v1/su_ai_files` | 数据库连接页上传解析后的文本入库，供 AI 客服检索 |

## 3. 请求与响应示例（真实实测记录）

### 3.1 作品列表（分页，第 1 页 8 条）

```bash
curl "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_works?select=su_id,su_title,su_dynasty,su_author,su_image&order=su_id&limit=8" \
  -H "apikey: <publishable key>" -H "Authorization: Bearer <publishable key>"
```

响应（节选）：`[{"su_id":1,"su_title":"千里江山图","su_dynasty":"北宋","su_author":"王希孟","su_image":"images/search1.jpeg"}, …]`

### 3.2 作品详情

```bash
curl "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_works?su_id=eq.1&select=*" -H "apikey: …"
```

响应（节选）：`[{"su_id":1,"su_title":"千里江山图","su_category_id":8,"su_dynasty":"北宋","su_author":"王希孟","su_description":"…","su_background":"…","su_image":"images/search1.jpeg","su_width_mm":518,"su_height_mm":255,"su_collection":"故宫博物院","su_view_count":3862,"su_is_recommended":true}]`

### 3.3 搜索（kw=山）

```bash
curl "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_works?or=(su_title.ilike.*山*,su_author.ilike.*山*)&select=su_id,su_title"
```

响应：`[{"su_id":1,"su_title":"千里江山图"}, {"su_id":2,"su_title":"溪山行旅图"}, {"su_id":5,"su_title":"富春山居图"}]`

### 3.4 登录

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/rpc/su_fn_login" \
  -H "Content-Type: application/json" -H "apikey: …" \
  -d '{"p_username":"su_yan01","p_password":"test123456"}'
```

响应：`{"code":0,"message":"ok","data":{"su_id":24,"su_username":"su_yan01","su_email":"suyan01@test.com","su_avatar":"images/su_avatar_default.png","su_token":"su_24_0de3634d…c72ebc"}}`
错误示例：`{"code":401,"message":"用户名或密码错误","data":null}`

### 3.5 注册

请求 `{"p_username":"su_new01","p_password":"pass123456","p_email":"n@t.com"}` → `{"code":0,…,"data":{"su_id":25}}`；重名 → `{"code":409,"message":"用户名已存在","data":null}`

### 3.6 管理写接口（增删改，需 token）

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/rpc/su_fn_admin_save" \
  -H "Content-Type: application/json" -H "apikey: …" \
  -d '{"p_user_id":24,"p_token":"su_24_0de3634d…","p_entity":"works","p_action":"add","p_data":{"su_title":"示例作品","su_category_id":1,"su_dynasty":"清","su_author":"苏妍","su_description":"…","su_image":"images/day1.jpeg"}}'
```

响应：`{"code":0,"message":"ok","data":{"su_id":41}}`
未登录：`{"code":401,"message":"未登录或登录已失效","data":null}`
分类引用保护：`{"code":409,"message":"该分类下仍有 10 件作品，无法删除","data":null}`

### 3.7 用户列表（后台，需 token）

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/rpc/su_fn_admin_list_users" \
  -d '{"p_user_id":24,"p_token":"su_24_…","p_kw":"","p_page":1,"p_size":8}'
```

响应：`{"code":0,"message":"ok","data":{"su_total":22,"su_list":[{"su_id":24,"su_username":"su_yan01","su_email":"…","su_avatar":"…","su_created_at":"…"}, …]}}`（不含密码哈希）

### 3.8 统计（仪表盘）

请求 `{}` → `{"code":0,"message":"ok","data":{"works_total":40,"news_total":20,"users_total":22,"favorites_total":20,"category_counts":[{"su_name":"山水画","count":10},…],"dynasty_counts":[{"su_dynasty":"北宋","count":13},…],"news_recent":[{"day":"2026-12-01","count":0},…]}}`

### 3.9 AI 赏画导览

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/functions/v1/su-ai-guide" \
  -H "Content-Type: application/json" -H "apikey: …" -H "Authorization: Bearer …" \
  -d '{"su_title":"千里江山图","su_dynasty":"北宋","su_author":"王希孟","su_category":"山水画"}'
```

响应：`{"code":0,"message":"ok","data":{"su_text":"《千里江山图》卷，北宋王希孟所作，以青绿重色绘就绵亘山河…"}}`（约 300 字）

### 3.10 AI 客服（多轮 + 数据来源）

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/functions/v1/su-ai-chat" \
  -d '{"su_messages":[{"su_role":"user","su_content":"千里江山图是谁画的？"}]}'
```

响应：`{"code":0,"message":"ok","data":{"su_reply":"…王希孟…","su_sources":[{"su_page":"gallery.html","su_label":"珍宝库 su_works：《千里江山图》《千里江山图·青绿中段摹本》《千里江山图·卷尾段摹本》（共 3 条）"}]}}`

### 3.11 评论列表 / 新增（详情页评论区）

```bash
# 列表：按作品取评论
curl "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_comments?su_work_id=eq.1&select=*&order=su_created_at&limit=50" \
  -H "apikey: …" -H "Authorization: Bearer …"
```

响应（节选）：`[{"su_id":1,"su_work_id":1,"su_username":"su_yan01","su_content":"青绿山水太震撼了，十八岁的王希孟能画出这样的传世之作，绝对是天才少年！","su_created_at":"2026-12-01T06:51:06.434495+00:00"}, …]`（每件作品 5 条，共 20 条）

```bash
# 新增：登录用户发表评论
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_comments" \
  -H "Content-Type: application/json" -H "apikey: …" -H "Authorization: Bearer …" \
  -d '{"su_work_id":1,"su_username":"su_yan01","su_content":"现场看长卷，气韵比图片更强。"}'
```

响应：`201` + 新插入行数组；未登录（未带 key）→ `401 {"code":"42501","message":"new row violates row-level security policy"}`。

### 3.12 AI 评论情感分析

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/functions/v1/su-ai-comment" \
  -H "Content-Type: application/json" -H "apikey: …" -H "Authorization: Bearer …" \
  -d '{"su_work_id":null}'
```

`su_work_id` 传 `null` 表示分析全站评论；传作品 id 则只分析该作品下的评论（服务端 limit 200 条）。

响应：`{"code":0,"message":"ok","data":{"su_comment_count":20,"su_analysis":{"su_summary":"观众普遍认可青绿山水的艺术成就…","su_sentiment":{"su_pos":9,"su_neu":11,"su_neg":0},"su_keywords":["青绿山水","矿物颜料","长卷","细节放大",…共 10 个],"su_suggestions":[…共 4 条],"su_highlights":[…]}}}`

失败示例：`{"code":502,"message":"AI 分析失败","data":null}`（LLM 不可用；前端在页面内提示并保持原状）

### 3.13 多模态图片识别

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/functions/v1/su-ai-vision" \
  -H "Content-Type: application/json" -H "apikey: …" -H "Authorization: Bearer …" \
  -d '{"su_image":"data:image/jpeg;base64,…","su_question":"这幅画出自哪个朝代？"}'
```

- `su_image`：base64 dataURL，前端限制 ≤4MB；`su_question` 可选，不传则只做识别。
- 服务端模型为硅基流动 `Qwen/Qwen3-VL-8B-Instruct`，输出严格 JSON 后再与 `su_works` 标题双向匹配。

响应：`{"code":0,"message":"ok","data":{"su_result":{"su_is_artwork":true,"su_title_guess":"溪山行旅图","su_category_guess":"山水画","su_dynasty_guess":"北宋","su_description":"巨峰壁立、飞瀑一线，典型的北宋全景式山水构图…","su_tags":["北宋","山水","范宽","绢本"]},"su_matched":{"su_id":2,"su_title":"溪山行旅图","su_author":"范宽","su_dynasty":"北宋","su_image":"images/search2.jpg"}}}`

未匹配到站内作品时 `data.su_matched` 为 `null`（前端隐藏匹配卡）。

### 3.14 文件知识库（上传 / 列表 / AI 问答）

```bash
# 上传：前端先用 pdf.js / mammoth 提取文本，再写入 su_ai_files
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_ai_files" \
  -H "Content-Type: application/json" -H "apikey: …" -H "Authorization: Bearer …" \
  -d '{"su_filename":"馆藏说明.txt","su_mime":"text/plain","su_size":1280,"su_content":"《千里江山图》为北宋王希孟所绘…","su_storage_path":null}'
```

```bash
# 列表：按时间倒序
curl "https://zeeaklvrdsqhkgxznkzg.supabase.co/rest/v1/su_ai_files?select=*&order=su_id.desc" -H "apikey: …"
```

问答复用 AI 客服接口（`su-ai-chat` v7 起检索源包含 su_ai_files，命中后注入文件正文前 800 字，来源标记 `su_page=database.html`）：

```bash
curl -X POST "https://zeeaklvrdsqhkgxznkzg.supabase.co/functions/v1/su-ai-chat" \
  -d '{"su_messages":[{"su_role":"user","su_content":"我上传的馆藏说明里，千里江山图的作者是谁？"}]}'
```

响应：`{"code":0,"message":"ok","data":{"su_reply":"…王希孟…","su_sources":[{"su_page":"database.html","su_label":"文件知识库 su_ai_files：《馆藏说明.txt》"}]}}`

## 4. 测试记录

全部接口以 curl 逐个实测，请求与响应记录分散于 `su_database.md` 第 4/10/13/16/17/18/19/20/21 节；关键断言：管理接口错误 token 401、重名/引用冲突 409、分页 count 精确、AI 函数均返回 200、用户管理默认密码/重置密码/级联删除收藏。

2026-12-10 新增接口实测（详见 `su_database.md` 第 19、20 节）：

- `su-ai-comment`：全站 20 条评论 → `su_comment_count=20`、情感 9 正 / 11 中 / 0 负、关键词 10 个、建议 4 条，HTTP 200；
- `su-ai-vision`：`day3.jpg`（约 280KB）识别为《溪山行旅图》北宋山水，站内匹配 `su_id=2`，HTTP 200；
- `su_ai_files`：上传 `.txt` / `.pdf` / `.docx` 均在浏览器端提取文本成功（PDF 英文、DOCX 中文），入库后 AI 客服可检索到文件来源，测试行已清理；
- `su_comments`：列表按 `su_work_id` 过滤、新增返回 201、未带 key 返回 401（RLS 拦截）。
