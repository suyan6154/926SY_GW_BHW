# 接口文档 · 中华珍宝馆（苏妍 24001010926）

> 记录时间：2026-12-07 ｜ 大模型：GLM-5.3-Flash
> 项目 Supabase：`https://zeeaklvrdsqhkgxznkzg.supabase.co`
> 所有测试均以 curl 实测（请求/响应样例均为真实返回，另有截图见报告附录）。

## 1. 通用约定

- **Base URL**：`https://zeeaklvrdsqhkgxznkzg.supabase.co`
- **鉴权头**：REST 接口带 `apikey` 与 `Authorization: Bearer <publishable key>`；管理接口另带 `p_user_id` + `p_token`（登录签发，签名 `su_<id>_<sha256(id|username|su_salt_926)>`，服务端复算校验）
- **统一响应格式**：RPC / Edge Function 类接口统一返回
  `{ "code": 0, "message": "ok", "data": { ... } }`（失败如 `{ "code": 401, "message": "未登录或登录已失效", "data": null }`）
- 列表/详情/搜索为 PostgREST 原生接口（supabase-js 封装），成功返回 JSON 数组/对象，失败返回结构化错误对象；前端在统一封装层处理。

## 2. 接口清单（对照指导书表 2，共 13 个）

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
| 10 | AI 客服问答 | POST | `/functions/v1/su-ai-chat` | Edge Function 多轮对话+检索来源 |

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

## 4. 测试记录

全部接口以 curl 逐个实测，请求与响应记录分散于 `su_database.md` 第 4/10/13/16/17/18/19/20/21 节；关键断言：管理接口错误 token 401、重名/引用冲突 409、分页 count 精确、AI 两个函数 200、用户管理默认密码/重置密码/级联删除收藏。
