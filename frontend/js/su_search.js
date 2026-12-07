/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 搜索结果页：同时检索 su_works（珍宝作品）与 su_news（新闻资讯）
 * 关键词来源：URL 参数 ?kw= 或顶部输入框（input / 回车触发）
 * 每次搜索把关键词写入 localStorage 的 su_search_history（去重、最新在前、最多 10 条）
 */
(function su_initSearchPage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_historyKey = 'su_search_history';

  const su_dom = {
    su_input: document.getElementById('su_searchInput'),
    su_summary: document.getElementById('su_resultSummary'),
    su_workGrid: document.getElementById('su_workGrid'),
    su_workCount: document.getElementById('su_workCount'),
    su_workEmpty: document.getElementById('su_workEmpty'),
    su_newsList: document.getElementById('su_newsList'),
    su_newsCount: document.getElementById('su_newsCount'),
    su_newsEmpty: document.getElementById('su_newsEmpty'),
    su_globalEmpty: document.getElementById('su_globalEmpty')
  };

  /* ---------- 搜索历史 ---------- */

  function su_getHistory() {
    try {
      const su_raw = localStorage.getItem(su_historyKey);
      const su_list = su_raw ? JSON.parse(su_raw) : [];
      return Array.isArray(su_list) ? su_list : [];
    } catch (su_error) {
      console.error('[su_search] su_search_history 解析失败：', su_error);
      return [];
    }
  }

  function su_saveHistory(su_keyword) {
    try {
      const su_list = su_getHistory().filter(function (su_word) {
        return su_word !== su_keyword;
      });
      const su_next = [su_keyword].concat(su_list).slice(0, 10);
      localStorage.setItem(su_historyKey, JSON.stringify(su_next));
      console.log('[su_search] 搜索历史已更新：', su_next);
    } catch (su_error) {
      console.error('[su_search] su_search_history 写入失败：', su_error);
    }
  }

  /* ---------- 查询 ---------- */

  /** 读取 URL 参数 ?kw= */
  function su_getKeywordFromUrl() {
    return new URLSearchParams(window.location.search).get('kw') || '';
  }

  /** 构造 ilike 的 or 过滤串（过滤会破坏 PostgREST 语法的字符） */
  function su_buildOrFilter(su_columns, su_keyword) {
    const su_safe = su_keyword.replace(/[,()%\\]/g, ' ').trim();
    return su_columns
      .map(function (su_col) {
        return su_col + '.ilike.%' + su_safe + '%';
      })
      .join(',');
  }

  function su_fetchWorks(su_keyword) {
    return su_client
      .from('su_works')
      .select('su_id, su_title, su_dynasty, su_author, su_image, su_collection')
      .or(su_buildOrFilter(['su_title', 'su_author'], su_keyword))
      .order('su_view_count', { ascending: false })
      .limit(12);
  }

  function su_fetchNews(su_keyword) {
    return su_client
      .from('su_news')
      .select('su_id, su_title, su_summary, su_category, su_published_at')
      .or(su_buildOrFilter(['su_title', 'su_summary'], su_keyword))
      .order('su_published_at', { ascending: false })
      .limit(12);
  }

  /* ---------- 渲染 ---------- */

  function su_resetResults() {
    su_dom.su_workGrid.innerHTML = '';
    su_dom.su_newsList.innerHTML = '';
    su_dom.su_workEmpty.hidden = true;
    su_dom.su_newsEmpty.hidden = true;
    su_dom.su_globalEmpty.hidden = true;
  }

  function su_renderSkeleton() {
    su_resetResults();
    su_dom.su_workCount.textContent = '…';
    su_dom.su_newsCount.textContent = '…';

    let su_i;
    for (su_i = 0; su_i < 4; su_i++) {
      const su_card = document.createElement('div');
      su_card.className = 'su_work-card su_work-card--skeleton';
      su_card.innerHTML =
        '<div class="su_skeleton su_skeleton-cover"></div>' +
        '<div class="su_skeleton su_skeleton-line"></div>' +
        '<div class="su_skeleton su_skeleton-line su_skeleton-line--short"></div>';
      su_dom.su_workGrid.appendChild(su_card);
    }

    for (su_i = 0; su_i < 3; su_i++) {
      const su_row = document.createElement('div');
      su_row.className = 'su_news-row su_news-row--skeleton';
      su_row.innerHTML =
        '<div class="su_skeleton su_skeleton-line su_skeleton-line--short"></div>' +
        '<div class="su_skeleton su_skeleton-line"></div>' +
        '<div class="su_skeleton su_skeleton-line su_skeleton-line--short"></div>';
      su_dom.su_newsList.appendChild(su_row);
    }
  }

  function su_formatDate(su_value) {
    if (!su_value) {
      return '';
    }
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(su_value));
  }

  function su_createWorkCard(su_work) {
    const su_card = document.createElement('a');
    su_card.className = 'su_work-card';
    su_card.href = 'art-detail.html?id=' + su_work.su_id;

    const su_cover = document.createElement('div');
    su_cover.className = 'su_work-card__cover';
    const su_img = document.createElement('img');
    su_img.src = su_work.su_image || '';
    su_img.alt = su_work.su_title;
    su_img.loading = 'lazy';
    su_img.addEventListener('error', function () {
      su_cover.classList.add('su_work-card__cover--empty');
      su_img.remove();
    });
    su_cover.appendChild(su_img);

    const su_body = document.createElement('div');
    su_body.className = 'su_work-card__body';

    const su_title = document.createElement('h3');
    su_title.className = 'su_work-card__title';
    su_title.textContent = su_work.su_title;

    const su_meta = document.createElement('p');
    su_meta.className = 'su_work-card__meta';
    su_meta.textContent = (su_work.su_dynasty || '佚名朝代') + ' · ' + (su_work.su_author || '佚名');

    const su_collection = document.createElement('p');
    su_collection.className = 'su_work-card__collection';
    su_collection.textContent = '馆藏：' + (su_work.su_collection || '—');

    su_body.append(su_title, su_meta, su_collection);
    su_card.append(su_cover, su_body);
    return su_card;
  }

  function su_createNewsRow(su_news) {
    const su_row = document.createElement('a');
    su_row.className = 'su_news-row';
    su_row.href = 'news-detail.html?id=' + su_news.su_id;

    const su_head = document.createElement('div');
    su_head.className = 'su_news-row__head';

    const su_tag = document.createElement('span');
    su_tag.className = 'su_news-row__tag';
    su_tag.textContent = su_news.su_category || '资讯';

    const su_date = document.createElement('span');
    su_date.className = 'su_news-row__date';
    su_date.textContent = su_formatDate(su_news.su_published_at);

    const su_title = document.createElement('h3');
    su_title.className = 'su_news-row__title';
    su_title.textContent = su_news.su_title;

    const su_summary = document.createElement('p');
    su_summary.className = 'su_news-row__summary';
    su_summary.textContent = su_news.su_summary || '';

    su_head.append(su_tag, su_date);
    su_row.append(su_head, su_title, su_summary);
    return su_row;
  }

  function su_renderResults(su_works, su_news, su_keyword) {
    su_resetResults();

    su_dom.su_workCount.textContent = su_works.length + ' 件';
    su_dom.su_newsCount.textContent = su_news.length + ' 条';
    su_dom.su_summary.innerHTML = '关键词“<strong></strong>”共找到 ' +
      (su_works.length + su_news.length) + ' 条结果';
    su_dom.su_summary.querySelector('strong').textContent = su_keyword;

    if (su_works.length === 0 && su_news.length === 0) {
      su_dom.su_globalEmpty.textContent = '未找到与“' + su_keyword + '”相关的结果，换个关键词试试吧。';
      su_dom.su_globalEmpty.hidden = false;
      return;
    }

    if (su_works.length === 0) {
      su_dom.su_workEmpty.hidden = false;
    } else {
      const su_workFragment = document.createDocumentFragment();
      su_works.forEach(function (su_work) {
        su_workFragment.appendChild(su_createWorkCard(su_work));
      });
      su_dom.su_workGrid.appendChild(su_workFragment);
    }

    if (su_news.length === 0) {
      su_dom.su_newsEmpty.hidden = false;
    } else {
      const su_newsFragment = document.createDocumentFragment();
      su_news.forEach(function (su_newsItem) {
        su_newsFragment.appendChild(su_createNewsRow(su_newsItem));
      });
      su_dom.su_newsList.appendChild(su_newsFragment);
    }
  }

  function su_renderIdle() {
    su_resetResults();
    su_dom.su_workCount.textContent = '0 件';
    su_dom.su_newsCount.textContent = '0 条';
    su_dom.su_summary.textContent = '输入关键词开始搜索';
    su_dom.su_globalEmpty.textContent = '在上方搜索框输入关键词，同时检索珍宝作品与新闻资讯。';
    su_dom.su_globalEmpty.hidden = false;
  }

  /* ---------- 搜索入口 ---------- */

  async function su_search(su_keyword) {
    const su_kw = su_keyword.trim();

    if (!su_kw) {
      su_renderIdle();
      return;
    }

    su_saveHistory(su_kw);
    su_renderSkeleton();
    console.log('[su_search] 开始搜索：', su_kw);

    const [su_worksRes, su_newsRes] = await Promise.all([
      su_fetchWorks(su_kw),
      su_fetchNews(su_kw)
    ]);

    if (su_worksRes.error) {
      console.error('[su_search] 作品检索失败：', su_worksRes.error);
    }
    if (su_newsRes.error) {
      console.error('[su_search] 新闻检索失败：', su_newsRes.error);
    }

    const su_works = su_worksRes.error ? [] : su_worksRes.data || [];
    const su_news = su_newsRes.error ? [] : su_newsRes.data || [];
    console.log('[su_search] 作品检索结果：', su_works);
    console.log('[su_search] 新闻检索结果：', su_news);

    su_renderResults(su_works, su_news, su_kw);
  }

  let su_timer = 0;

  function su_scheduleSearch(su_keyword) {
    window.clearTimeout(su_timer);
    su_timer = window.setTimeout(function () {
      su_search(su_keyword);
    }, 350);
  }

  function su_bindInput() {
    su_dom.su_input.addEventListener('input', function (su_event) {
      su_scheduleSearch(su_event.target.value);
    });

    su_dom.su_input.addEventListener('keydown', function (su_event) {
      if (su_event.key === 'Enter') {
        su_event.preventDefault();
        window.clearTimeout(su_timer);
        su_search(su_event.target.value);
      }
    });
  }

  function su_init() {
    su_bindInput();
    const su_keyword = su_getKeywordFromUrl();
    if (su_keyword) {
      su_dom.su_input.value = su_keyword;
      su_search(su_keyword);
    } else {
      su_renderIdle();
    }
  }

  su_init();
})();
