/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 关于页：渲染页面目录说明（su_catalog-list）
 */
(function su_initAboutPage() {
  const su_catalog = document.getElementById('su_aboutCatalog');

  /**
   * 页面目录清单；su_link 为空时（详情页）仅展示说明，不生成链接
   */
  const su_pages = [
    { su_name: '首页导航', su_file: 'index.html', su_desc: '项目入口，汇总所有页面导航卡片。' },
    { su_name: '中华珍宝馆', su_file: 'treasure.html', su_desc: '书画珍品展示页：每日推荐、推荐画单与热搜榜。' },
    { su_name: '图标导航页', su_file: 'SYGNavigation.html', su_desc: '底部导航的字体图标版实现。' },
    { su_name: '图标导航页', su_file: 'TYPENavigation.html', su_desc: '底部导航的 SVG 图标版实现。' },
    { su_name: '校园新闻', su_file: 'news.html', su_desc: '从 Supabase 读取新闻，支持分类筛选、关键词搜索与置顶展示。' },
    { su_name: '登录页', su_file: 'login.html', su_desc: '用户登录，成功后写入 su_login_user。' },
    { su_name: '注册页', su_file: 'register.html', su_desc: '新用户注册，写入 su_users 表。' },
    { su_name: '个人中心', su_file: 'profile.html', su_desc: '登录信息、我的收藏与搜索历史，含未登录拦截。' },
    { su_name: '搜索结果', su_file: 'search.html', su_desc: '同时检索珍宝作品与新闻资讯，支持 URL 参数 ?kw=。' },
    { su_name: '关于页', su_file: 'about.html', su_desc: '项目介绍、技术架构、作者信息与页面目录。' },
    { su_name: '作品详情', su_file: 'art-detail.html', su_desc: '按 URL 参数 id 调用接口展示作品详情（详情页，无导航入口）。' },
    { su_name: '新闻详情', su_file: 'news-detail.html', su_desc: '按 URL 参数 id 调用接口展示新闻详情（详情页，无导航入口）。' }
  ];

  function su_renderCatalog() {
    if (!su_catalog) {
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_pages.forEach(function (su_page) {
      const su_item = document.createElement('li');
      su_item.className = 'su_catalog-item';

      const su_name = document.createElement('span');
      su_name.className = 'su_catalog-item__name';
      su_name.textContent = su_page.su_name;

      const su_desc = document.createElement('span');
      su_desc.className = 'su_catalog-item__desc';
      su_desc.textContent = su_page.su_desc;

      su_item.append(su_name);

      if (su_page.su_file) {
        const su_file = document.createElement('a');
        su_file.className = 'su_catalog-item__file';
        su_file.href = su_page.su_file;
        su_file.textContent = su_page.su_file;
        su_item.appendChild(su_file);
      }

      su_item.appendChild(su_desc);
      su_fragment.appendChild(su_item);
    });

    su_catalog.appendChild(su_fragment);
    console.log('[su_about] 页面目录数据：', su_pages);
  }

  su_renderCatalog();
})();
