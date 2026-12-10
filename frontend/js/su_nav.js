/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 首页导航清单（首页本身不再作为导航项）。
 * 新增 HTML 页面后，在这里追加一项即可自动出现在首页导航中；
 * 需要把多个页面合成一个入口时，用 su_links 列出组内链接。
 */
const su_pages = [
  {
    su_title: '中华珍宝馆',
    su_file: 'treasure.html',
    su_desc: '书画珍品展示页，包含每日推荐、推荐画单与热搜榜。',
    su_tags: ['设计', '展示']
  },
  {
    su_title: '珍宝列表',
    su_file: 'gallery.html',
    su_desc: '数据驱动的藏品列表页，支持分类筛选、排序与分页，卡片可进入详情。',
    su_tags: ['Supabase', '列表', '分页']
  },
  {
    su_title: '馆内资讯',
    su_file: 'news.html',
    su_desc: '从 Supabase 读取馆内展览与馆藏资讯，支持分类筛选、关键词搜索与置顶展示。',
    su_tags: ['Supabase', '列表']
  },
  {
    su_title: '搜索结果页',
    su_file: 'search.html',
    su_desc: '跨珍宝作品与新闻资讯的关键词检索，支持搜索历史记录。',
    su_tags: ['搜索', 'localStorage']
  },
  {
    su_title: '登录页',
    su_file: 'login.html',
    su_desc: '表单正则校验 + canvas 图形验证码，登录态保持（token 存本地）。',
    su_tags: ['RPC', 'canvas 验证码']
  },
  {
    su_title: '注册页',
    su_file: 'register.html',
    su_desc: '用户名唯一性校验、邮箱格式校验与图形验证码，注册接口实测通过。',
    su_tags: ['表单校验', 'RPC']
  },
  {
    su_title: '数据库连接',
    su_file: 'database.html',
    su_desc: 'Supabase 连接信息、表数据概览与文件上传 AI 知识库问答。',
    su_tags: ['Storage', 'RAG']
  },
  {
    su_title: '评论分析',
    su_file: 'comment-analysis.html',
    su_desc: '珍宝评论列表与 AI 情感分析，ECharts 图表可视化。',
    su_tags: ['LLM', 'ECharts']
  },
  {
    su_title: '多模态识别',
    su_file: 'vision-recognition.html',
    su_desc: '上传图片经多模态大模型识别内容并匹配站内珍宝。',
    su_tags: ['Qwen3-VL', '多模态']
  },
  {
    su_title: '个人中心',
    su_file: 'profile.html',
    su_desc: '登录态展示、我的收藏与搜索历史，未登录自动跳转登录页。',
    su_tags: ['鉴权', '收藏']
  },
  {
    su_title: '关于页',
    su_file: 'about.html',
    su_desc: '项目概况、技术架构与页面目录说明。',
    su_tags: ['静态']
  },
  {
    su_title: '后台管理',
    su_file: 'admin.html',
    su_desc: '登录鉴权 + ECharts 仪表盘，珍宝/分类/资讯/用户四实体的增删改查、搜索与分页。',
    su_tags: ['鉴权', 'ECharts', 'CRUD']
  }
];

const su_navGrid = document.getElementById('su_navGrid');
const su_pageCount = document.getElementById('su_pageCount');

/** 分类标签 */
function su_createTags(su_tags) {
  const su_tagsEl = document.createElement('span');
  su_tagsEl.className = 'su_card__tags';
  su_tags.forEach(function (su_tag) {
    const su_tagEl = document.createElement('span');
    su_tagEl.className = 'su_tag';
    su_tagEl.textContent = su_tag;
    su_tagsEl.appendChild(su_tagEl);
  });
  return su_tagsEl;
}

/**
 * 渲染页面导航卡片
 */
function su_renderNav() {
  su_pages.forEach(function (su_page, su_index) {
    const su_isGroup = Array.isArray(su_page.su_links);
    const su_card = document.createElement(su_isGroup ? 'div' : 'a');
    su_card.className = 'su_card' + (su_isGroup ? ' su_card--group' : '');
    if (!su_isGroup) {
      su_card.href = su_page.su_file;
    }

    const su_indexEl = document.createElement('span');
    su_indexEl.className = 'su_card__index';
    su_indexEl.textContent = String(su_index + 1).padStart(2, '0');

    const su_titleEl = document.createElement('h3');
    su_titleEl.className = 'su_card__title';
    su_titleEl.textContent = su_page.su_title;

    const su_descEl = document.createElement('p');
    su_descEl.className = 'su_card__desc';
    su_descEl.textContent = su_page.su_desc;

    su_card.append(su_indexEl, su_titleEl, su_descEl, su_createTags(su_page.su_tags));

    if (su_isGroup) {
      const su_linksEl = document.createElement('div');
      su_linksEl.className = 'su_card__links';
      su_page.su_links.forEach(function (su_link) {
        const su_linkEl = document.createElement('a');
        su_linkEl.className = 'su_card__link';
        su_linkEl.href = su_link.su_file;
        su_linkEl.textContent = su_link.su_title;
        su_linksEl.appendChild(su_linkEl);
      });
      su_card.appendChild(su_linksEl);
    } else {
      const su_arrowEl = document.createElement('span');
      su_arrowEl.className = 'su_card__arrow';
      su_arrowEl.textContent = '→';
      su_card.appendChild(su_arrowEl);
    }

    su_navGrid.appendChild(su_card);
  });

  su_pageCount.textContent = su_pages.length;
}

su_renderNav();
console.log('[su_nav] 页面导航数据：', su_pages);
