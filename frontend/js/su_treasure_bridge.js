/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * treasure.html 静态门面桥接脚本：
 * 页面内所有死链（href 指向不存在的 11.html#...）由本脚本在运行时改写为真实链接，
 * treasure.html 本身除引入本文件外不做任何改动。
 * 幂等：只处理仍指向 11.html 的链接，改写后重复执行自动跳过。
 */

(function () {
  var su_started = false;
  var su_works_cache = []; // 一次性拉取的 su_works 缓存（su_id, su_title）
  var su_logTag = '[su_treasure_bridge]';

  // section-nav 分馆文本 → 目标链接（分类名取自 su_categories 现有数据）
  var su_nav_targets = {
    '绘画馆': 'gallery.html?cat=山水画',
    '书法馆': 'gallery.html?cat=书法',
    '所有分馆': 'gallery.html',
    '推荐画单': 'gallery.html',
    '新发图': 'gallery.html?sort=new',
    '展览': 'gallery.html',
    '拾英': 'gallery.html?sort=new',
    '会员': 'login.html'
  };

  var su_fallback = 'gallery.html';

  /**
   * 动态注入一个 <script>（treasure.html 未引入 supabase / su_config，只能由本脚本加载）
   */
  function su_loadScript(su_src) {
    return new Promise(function (su_resolve, su_reject) {
      var su_el = document.createElement('script');
      su_el.src = su_src;
      su_el.onload = function () {
        console.log(su_logTag + ' 依赖加载完成：' + su_src);
        su_resolve();
      };
      su_el.onerror = function () {
        su_reject(new Error('依赖加载失败：' + su_src));
      };
      document.head.appendChild(su_el);
    });
  }

  function su_loadDependencies() {
    var su_tasks = [];
    if (!window.supabase) su_tasks.push(su_loadScript('js/libs/supabase.js'));
    if (!window.su_config) su_tasks.push(su_loadScript('js/su_config.js'));
    if (su_tasks.length === 0) return Promise.resolve();
    console.log(su_logTag + ' 页面未引入依赖，开始动态加载...');
    return Promise.all(su_tasks);
  }

  /**
   * 动态注入全局 AI 客服组件（css + js），treasure.html 本身零改动；
   * 组件脚本内部自带 window.supabase 缺失防御
   */
  function su_injectAiChat() {
    var su_link = document.createElement('link');
    su_link.rel = 'stylesheet';
    su_link.href = 'css/su_ai_chat.css?v=20261207c';
    document.head.appendChild(su_link);

    var su_chat = document.createElement('script');
    su_chat.src = 'js/su_ai_chat.js?v=20261207b';
    document.body.appendChild(su_chat);

    console.log(su_logTag + ' AI 客服已注入 treasure 页');
  }

  /**
   * 动态注入返回顶部按钮组件（css + js），treasure.html 本身零改动；
   * 组件脚本内部自带重复加载防御（document.getElementById('su_backtop')）
   */
  function su_injectBacktop() {
    var su_link = document.createElement('link');
    su_link.rel = 'stylesheet';
    su_link.href = 'css/su_backtop.css?v=20261207';
    document.head.appendChild(su_link);

    var su_top = document.createElement('script');
    su_top.src = 'js/su_backtop.js';
    document.body.appendChild(su_top);

    console.log(su_logTag + ' 返回顶部已注入 treasure 页');
  }

  /**
   * 动态注入公共页脚组件（js/su_footer.js），treasure.html 本身零改动；
   * 组件脚本内部自带防重复防御（querySelector('.su_footer') 存在则跳过）
   */
  function su_injectFooter() {
    var su_footer = document.createElement('script');
    su_footer.src = 'js/su_footer.js?v=20261210';
    document.body.appendChild(su_footer);

    console.log(su_logTag + ' 公共页脚已注入 treasure 页');
  }

  /**
   * 一次性拉取 su_works 全部作品（su_id, su_title）缓存到内存
   */
  function su_fetchWorks() {
    var su_client = window.supabase.createClient(window.su_config.su_supabaseUrl, window.su_config.su_supabaseKey);
    return su_client
      .from('su_works')
      .select('su_id, su_title')
      .order('su_id', { ascending: true })
      .then(function (su_res) {
        if (su_res.error) {
          console.error(su_logTag + ' su_works 拉取失败：', su_res.error);
          return;
        }
        su_works_cache = su_res.data || [];
        console.log(su_logTag + ' su_works 拉取成功，共 ' + su_works_cache.length + ' 条：', su_works_cache);
      });
  }

  /**
   * 静态文本规范化：去 "#数字 " 前缀、去（…）括号内容、去结尾省略号（··· / …）、去空白
   */
  function su_normalizeTitle(su_text) {
    var su_s = String(su_text || '');
    su_s = su_s.replace(/^#\d+\s*/, '');
    su_s = su_s.replace(/（[^）]*）/g, '');
    su_s = su_s.replace(/\([^)]*\)/g, '');
    su_s = su_s.replace(/[·・•…]+$/g, '');
    su_s = su_s.replace(/\s+/g, '');
    return su_s;
  }

  /**
   * 标题匹配：完全相等 → 双向 includes → 去首字比较（错别字，如 策石平远图/窠石平远图）
   * → 前 3 字 + 长度启发式（如 永乐宫三清殿壁画/永乐宫三清殿朝元图）
   */
  function su_matchWork(su_rawTitle) {
    var su_norm = su_normalizeTitle(su_rawTitle);
    if (!su_norm) return null;
    var su_i;
    var su_w;
    for (su_i = 0; su_i < su_works_cache.length; su_i++) {
      su_w = su_works_cache[su_i];
      if (su_w.su_title === su_norm) return su_w;
    }
    for (su_i = 0; su_i < su_works_cache.length; su_i++) {
      su_w = su_works_cache[su_i];
      if (!su_w.su_title) continue;
      if (su_w.su_title.indexOf(su_norm) >= 0 || su_norm.indexOf(su_w.su_title) >= 0) return su_w;
    }
    for (su_i = 0; su_i < su_works_cache.length; su_i++) {
      su_w = su_works_cache[su_i];
      if (su_norm.length >= 2 && su_w.su_title && su_w.su_title.length >= 2 && su_norm.slice(1) === su_w.su_title.slice(1)) return su_w;
    }
    for (su_i = 0; su_i < su_works_cache.length; su_i++) {
      su_w = su_works_cache[su_i];
      if (su_w.su_title && su_norm.slice(0, 3) !== '' && su_norm.slice(0, 3) === su_w.su_title.slice(0, 3) && Math.abs(su_norm.length - su_w.su_title.length) <= 2) return su_w;
    }
    return null;
  }

  /**
   * 改写单个链接并记录日志
   */
  function su_apply(su_a, su_target, su_desc) {
    su_a.setAttribute('href', su_target);
    console.log(su_logTag + ' ' + su_desc + ' → ' + su_target);
  }

  /**
   * 遍历页面所有仍指向 11.html 的链接并按规则改写
   */
  function su_rewriteLinks() {
    var su_links = document.querySelectorAll('a[href*="11.html"]');
    console.log(su_logTag + ' 待改写死链数量：' + su_links.length);

    Array.prototype.forEach.call(su_links, function (su_a) {
      var su_target = su_fallback;

      var su_daily = su_a.closest('.daily-card');
      var su_hot = su_a.closest('.hotlist-card');
      var su_album = su_a.closest('.album-entry') || su_a.closest('.album-more');
      var su_nav = su_a.closest('.section-nav');

      if (su_daily) {
        // 每日推荐卡片：按卡片标题匹配 su_works → art-detail.html?id=x
        var su_nameEl = su_daily.querySelector('.daily-card-name');
        var su_raw = su_nameEl ? su_nameEl.textContent : '';
        var su_hit = su_matchWork(su_raw);
        if (su_hit) {
          su_target = 'art-detail.html?id=' + su_hit.su_id;
          su_apply(su_a, su_target, '每日推荐「' + su_raw.trim() + '」匹配 su_id=' + su_hit.su_id);
        } else {
          su_apply(su_a, su_target, '每日推荐「' + su_raw.trim() + '」未匹配到作品，回退');
        }
        return;
      }

      if (su_hot) {
        // 热搜榜卡片：按 strong 文本（含 #序号 前缀）匹配 su_works
        var su_strong = su_hot.querySelector('strong');
        var su_hotRaw = su_strong ? su_strong.textContent : '';
        var su_hotHit = su_matchWork(su_hotRaw);
        if (su_hotHit) {
          su_target = 'art-detail.html?id=' + su_hotHit.su_id;
          su_apply(su_a, su_target, '热搜榜「' + su_hotRaw.trim() + '」匹配 su_id=' + su_hotHit.su_id);
        } else {
          su_apply(su_a, su_target, '热搜榜「' + su_hotRaw.trim() + '」未匹配到作品，回退');
        }
        return;
      }

      if (su_album) {
        // 推荐画单条目与“点击查看更多” → 画单页
        var su_albumTitle = su_album.querySelector('.album-entry-title') || su_album.querySelector('span');
        var su_albumName = su_albumTitle ? su_albumTitle.textContent.trim() : su_a.textContent.trim();
        su_apply(su_a, su_target, '画单入口「' + su_albumName + '」');
        return;
      }

      if (su_nav) {
        // section-nav 分馆导航：按去空白后的链接文本映射
        var su_key = su_a.textContent.replace(/\s+/g, '');
        su_target = su_nav_targets[su_key] || su_fallback;
        su_apply(su_a, su_target, '分馆导航「' + su_key + '」' + (su_nav_targets[su_key] ? '' : '（无映射，回退）'));
        return;
      }

      // 其余死链（分区标题“每日推荐›/热搜榜›”、全部推荐/全部推荐画单/全部榜单等）→ 画廊页
      su_apply(su_a, su_target, '分区入口「' + su_a.textContent.replace(/\s+/g, ' ').trim() + '」');
    });
  }

  /* ============ 顶栏功能接线（搜索框 / 工具图标，不改动 treasure.html 结构） ============ */
  function su_wireTopbar() {
    // 搜索框：回车跳搜索结果页；相机按钮同样进入搜索页
    var su_searchInput = document.querySelector('.search input[type="search"]');
    if (su_searchInput) {
      su_searchInput.addEventListener('keydown', function (su_evt) {
        if (su_evt.key === 'Enter') {
          var su_kw = su_searchInput.value.trim();
          window.location.href = su_kw ? 'search.html?kw=' + encodeURIComponent(su_kw) : 'search.html';
        }
      });
    }
    var su_imageSearch = document.querySelector('.image-search');
    if (su_imageSearch) {
      su_imageSearch.addEventListener('click', function () {
        window.location.href = 'search.html';
      });
    }

    // 三横线菜单按钮 → 关于页
    var su_menuButton = document.querySelector('.menu-button');
    if (su_menuButton) {
      su_menuButton.addEventListener('click', function () {
        window.location.href = 'about.html';
      });
      console.log(su_logTag + ' 顶栏「菜单」已接线 → about.html');
    }

    // 右侧工具图标：按 aria-label 分发到对应功能页
    var su_utils = document.querySelectorAll('.utility');
    Array.prototype.forEach.call(su_utils, function (su_btn) {
      var su_label = su_btn.getAttribute('aria-label') || '';
      var su_target = '';
      if (su_label === '收藏和画单') {
        su_target = 'profile.html';
      } else if (su_label === '消息') {
        su_target = 'news.html';
      } else if (su_label === '个人中心') {
        su_target = localStorage.getItem('su_login_user') ? 'profile.html' : 'login.html';
      }
      if (!su_target) return;
      su_btn.addEventListener('click', function () {
        window.location.href = su_target;
      });
      console.log(su_logTag + ' 顶栏「' + su_label + '」已接线 → ' + su_target);
    });
  }

  function su_start() {
    if (su_started) return;
    su_started = true;
    try {
      su_wireTopbar();
    } catch (su_e) {
      console.error(su_logTag + ' 顶栏接线异常：', su_e);
    }
    su_loadDependencies()
      .then(function () {
        su_injectBacktop(); // 依赖就绪后注入返回顶部按钮
        su_injectAiChat(); // 依赖就绪后注入 AI 客服资源
        su_injectFooter(); // 依赖就绪后注入公共页脚
        if (!window.supabase || !window.su_config) {
          throw new Error('依赖加载不完整：window.supabase 或 window.su_config 缺失');
        }
        return su_fetchWorks();
      })
      .then(function () {
        su_rewriteLinks();
      })
      .catch(function (su_err) {
        console.error(su_logTag + ' 初始化失败，仍按回退规则改写静态链接：', su_err);
        try {
          su_rewriteLinks();
        } catch (su_e) {
          console.error(su_logTag + ' 改写过程出现异常：', su_e);
        }
      });
  }

  // defer + DOMContentLoaded 双保险
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', su_start);
  } else {
    su_start();
  }
})();
