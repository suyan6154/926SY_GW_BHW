/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 中华珍宝馆首页（treasure.html）数据驱动增强（渐进增强，不破坏静态兜底）：
 * 1. 拉取 su_works 渲染每日推荐（.daily-track）与热搜榜（.hotlist-track）
 * 2. 每日推荐"换一批"随机重排（复用同一渲染函数）
 * 3. 顶部搜索框回车 / 图片搜索按钮跳转 search.html?kw=
 * 4. 顶部快捷按钮（收藏和画单 / 消息 / 个人中心）点击跳转
 */
(function su_initTreasurePage() {
  /* ---------- 顶部搜索框 ---------- */
  const su_searchInput = document.querySelector('.search input');
  const su_imageSearchButton = document.querySelector('.image-search');

  function su_goSearch() {
    if (!su_searchInput) {
      return;
    }
    const su_kw = su_searchInput.value.trim();
    if (!su_kw) {
      console.log('[su_treasure] 搜索关键词为空，不跳转');
      return;
    }
    console.log('[su_treasure] 搜索跳转：', su_kw);
    window.location.href = 'search.html?kw=' + encodeURIComponent(su_kw);
  }

  if (su_searchInput) {
    su_searchInput.addEventListener('keydown', function (su_event) {
      if (su_event.key === 'Enter') {
        su_event.preventDefault();
        su_goSearch();
      }
    });
  }
  if (su_imageSearchButton) {
    su_imageSearchButton.addEventListener('click', su_goSearch);
  }

  /* ---------- 顶部快捷按钮跳转 ---------- */
  const su_utilityMap = {
    '收藏和画单': 'profile.html',
    '消息': 'news.html',
    '个人中心': 'profile.html'
  };
  document.querySelectorAll('.utilities .utility').forEach(function (su_button) {
    const su_href = su_utilityMap[su_button.getAttribute('aria-label')];
    if (su_href) {
      su_button.addEventListener('click', function () {
        window.location.href = su_href;
      });
    }
  });

  /* ---------- 数据 ---------- */
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_dailyTrack = document.querySelector('.daily-track');
  const su_hotlistTrack = document.querySelector('.hotlist-track');

  /* 渲染前克隆保留末尾"点击查看更多"卡，重渲染时挂回末尾（href 已指向 search.html） */
  const su_dailyMoreClone = su_dailyTrack && su_dailyTrack.querySelector('.daily-more')
    ? su_dailyTrack.querySelector('.daily-more').cloneNode(true)
    : null;
  const su_hotMoreClone = su_hotlistTrack && su_hotlistTrack.querySelector('.album-more-hot')
    ? su_hotlistTrack.querySelector('.album-more-hot').cloneNode(true)
    : null;

  function su_escapeHtml(su_value) {
    return String(su_value == null ? '' : su_value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ---------- 每日推荐 ---------- */

  /** 优先取 su_is_recommended=true，不足 7 张按 su_id 补齐 */
  function su_pickDaily(su_all) {
    const su_recommended = su_all.filter(function (su_work) {
      return su_work.su_is_recommended;
    });
    const su_rest = su_all.filter(function (su_work) {
      return !su_work.su_is_recommended;
    }).sort(function (su_a, su_b) {
      return su_a.su_id - su_b.su_id;
    });
    return su_recommended.concat(su_rest).slice(0, 7);
  }

  function su_renderDaily(su_works) {
    if (!su_dailyTrack) {
      return;
    }
    const su_cards = su_works.map(function (su_work, su_index) {
      const su_narrow = (su_index === 3 || su_index === 5) ? ' daily-card-narrow' : '';
      return '<a class="daily-card' + su_narrow + '" href="art-detail.html?id=' + su_work.su_id + '">' +
        '<img src="' + su_escapeHtml(su_work.su_image) + '" alt="' + su_escapeHtml(su_work.su_title) + '">' +
        '<span class="daily-card-copy">' +
        '<span class="daily-card-artist">' + su_escapeHtml(su_work.su_dynasty) + ' ' + su_escapeHtml(su_work.su_author) + '</span>' +
        '<strong class="daily-card-name">' + su_escapeHtml(su_work.su_title) + '</strong>' +
        '</span></a>';
    });
    let su_html = su_cards.join('');
    if (su_dailyMoreClone) {
      su_html += su_dailyMoreClone.outerHTML;
    }
    su_dailyTrack.innerHTML = su_html;
    /* innerHTML 替换子元素不影响内联脚本持有的轨道元素引用，同步刷新箭头状态 */
    if (typeof updateDailyButtons === 'function') {
      updateDailyButtons();
    }
  }

  function su_shuffle(su_list) {
    const su_copy = su_list.slice();
    for (let su_i = su_copy.length - 1; su_i > 0; su_i--) {
      const su_j = Math.floor(Math.random() * (su_i + 1));
      const su_tmp = su_copy[su_i];
      su_copy[su_i] = su_copy[su_j];
      su_copy[su_j] = su_tmp;
    }
    return su_copy;
  }

  /* ---------- 热搜榜 ---------- */

  /** 按 su_view_count 降序取前 15，第 6、10 名加 VIP 角标（与原版位置一致） */
  function su_renderHotlist(su_all) {
    if (!su_hotlistTrack) {
      return;
    }
    const su_top = su_all.slice()
      .sort(function (su_a, su_b) {
        return (su_b.su_view_count || 0) - (su_a.su_view_count || 0);
      })
      .slice(0, 15);
    const su_cards = su_top.map(function (su_work, su_index) {
      const su_rank = su_index + 1;
      const su_vip = (su_rank === 6 || su_rank === 10) ? '<span class="vip-badge">VIP</span>' : '';
      return '<article class="hotlist-card">' +
        '<a href="art-detail.html?id=' + su_work.su_id + '">' +
        '<span class="hotlist-image">' +
        '<img src="' + su_escapeHtml(su_work.su_image) + '" alt="' + su_escapeHtml(su_work.su_title) + '">' +
        su_vip +
        '</span>' +
        '<strong>#' + su_rank + ' ' + su_escapeHtml(su_work.su_title) + '</strong>' +
        '</a></article>';
    });
    let su_html = su_cards.join('');
    if (su_hotMoreClone) {
      su_html += su_hotMoreClone.outerHTML;
    }
    su_hotlistTrack.innerHTML = su_html;
    if (typeof updateHotlistButtons === 'function') {
      updateHotlistButtons();
    }
  }

  /* ---------- 加载（fetch 成功才替换静态兜底内容） ---------- */

  su_client
    .from('su_works')
    .select('su_id,su_title,su_dynasty,su_author,su_image,su_view_count,su_is_recommended')
    .then(function (su_result) {
      if (su_result.error) {
        console.error('[su_treasure] su_works 查询失败，保留静态内容：', su_result.error);
        return;
      }
      console.log('[su_treasure] su_works 数据：', su_result.data);
      const su_all = su_result.data || [];
      if (!su_all.length) {
        console.error('[su_treasure] su_works 无数据，保留静态内容');
        return;
      }
      su_renderDaily(su_pickDaily(su_all));
      su_renderHotlist(su_all);

      /* 换一批：对每日推荐随机重排再渲染（增强原有按钮，原滚动逻辑保留） */
      const su_refreshButton = document.querySelector('.daily-refresh');
      if (su_refreshButton) {
        su_refreshButton.addEventListener('click', function () {
          su_renderDaily(su_shuffle(su_pickDaily(su_all)));
        });
      }
    })
    .catch(function (su_error) {
      console.error('[su_treasure] 数据加载失败，保留静态内容：', su_error);
    });
})();
