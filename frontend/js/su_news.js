/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-06 | 大模型：DeepSeek-V4.1-Flash */

'use strict';

/**
 * 校园新闻列表：从 Supabase 读取 su_news 表，分区渲染（置顶要闻 + 全部新闻）
 */
(function su_initNewsPage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_state = {
    su_all: [],
    su_category: '全部',
    su_keyword: ''
  };

  const su_dom = {
    su_topSection: document.getElementById('su_topSection'),
    su_topGrid: document.getElementById('su_topGrid'),
    su_list: document.getElementById('su_list'),
    su_filterBar: document.getElementById('su_filterBar'),
    su_search: document.getElementById('su_searchInput'),
    su_total: document.getElementById('su_totalCount'),
    su_resultCount: document.getElementById('su_resultCount'),
    su_tip: document.getElementById('su_stateTip')
  };

  /** 日期格式化（东八区） */
  function su_formatDate(su_value) {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(new Date(su_value));
  }

  /** 阅读量格式化 */
  function su_formatViews(su_value) {
    const su_number = Number(su_value) || 0;
    return su_number >= 10000 ? (su_number / 10000).toFixed(1) + ' 万' : String(su_number);
  }

  function su_showTip(su_text, su_isError) {
    su_dom.su_tip.hidden = false;
    su_dom.su_tip.textContent = su_text;
    su_dom.su_tip.classList.toggle('su_state-tip--error', Boolean(su_isError));
  }

  function su_hideTip() {
    su_dom.su_tip.hidden = true;
  }

  /** 封面图（带加载失败兜底） */
  function su_createCover(su_item, su_className) {
    const su_cover = document.createElement('div');
    su_cover.className = su_className;
    const su_image = document.createElement('img');
    su_image.src = su_item.su_cover_image || '';
    su_image.alt = su_item.su_title;
    su_image.loading = 'lazy';
    su_image.addEventListener('error', function () {
      su_cover.classList.add('su_cover--empty');
      su_image.remove();
    });
    su_cover.appendChild(su_image);
    return su_cover;
  }

  /** 元信息：作者 / 日期 / 阅读量 */
  function su_createMeta(su_item, su_className) {
    const su_meta = document.createElement('div');
    su_meta.className = su_className;
    [su_item.su_author, su_formatDate(su_item.su_published_at), su_formatViews(su_item.su_view_count) + ' 次阅读']
      .forEach(function (su_text) {
        const su_metaItem = document.createElement('span');
        su_metaItem.textContent = su_text;
        su_meta.appendChild(su_metaItem);
      });
    return su_meta;
  }

  /** 分类标签 */
  function su_createChip(su_item) {
    const su_chip = document.createElement('span');
    su_chip.className = 'su_chip';
    su_chip.textContent = su_item.su_category;
    return su_chip;
  }

  /** 包装为详情页跳转链接 */
  function su_wrapLink(su_node, su_item) {
    const su_link = document.createElement('a');
    su_link.className = 'su_row-link';
    su_link.href = 'news-detail.html?id=' + encodeURIComponent(su_item.su_id);
    su_link.appendChild(su_node);
    return su_link;
  }

  /** 置顶要闻卡片 */
  function su_createTopCard(su_item) {
    const su_card = document.createElement('article');
    su_card.className = 'su_top-card';

    const su_body = document.createElement('div');
    su_body.className = 'su_top-card__body';

    const su_head = document.createElement('div');
    su_head.className = 'su_top-card__head';
    su_head.append(su_createChip(su_item));

    const su_title = document.createElement('h3');
    su_title.className = 'su_top-card__title';
    su_title.textContent = su_item.su_title;

    const su_summary = document.createElement('p');
    su_summary.className = 'su_top-card__summary';
    su_summary.textContent = su_item.su_summary;

    su_body.append(su_head, su_title, su_summary, su_createMeta(su_item, 'su_top-card__meta'));

    const su_cover = su_createCover(su_item, 'su_top-card__cover');
    const su_flag = document.createElement('span');
    su_flag.className = 'su_top-card__flag';
    su_flag.textContent = '置顶';
    su_cover.appendChild(su_flag);

    su_card.append(su_cover, su_body);
    return su_card;
  }

  /** 列表行 */
  function su_createRow(su_item) {
    const su_row = document.createElement('article');
    su_row.className = 'su_row';

    const su_body = document.createElement('div');
    su_body.className = 'su_row__body';

    const su_head = document.createElement('div');
    su_head.className = 'su_row__head';
    su_head.append(su_createChip(su_item));

    const su_title = document.createElement('h3');
    su_title.className = 'su_row__title';
    su_title.textContent = su_item.su_title;

    const su_summary = document.createElement('p');
    su_summary.className = 'su_row__summary';
    su_summary.textContent = su_item.su_summary;

    su_body.append(su_head, su_title, su_summary, su_createMeta(su_item, 'su_row__meta'));

    su_row.append(su_createCover(su_item, 'su_row__cover'), su_body);
    return su_row;
  }

  /** 骨架屏 */
  function su_renderSkeleton() {
    su_dom.su_topSection.hidden = true;
    su_dom.su_list.innerHTML = '';
    su_dom.su_resultCount.textContent = '';
    for (let su_i = 0; su_i < 5; su_i++) {
      const su_row = document.createElement('div');
      su_row.className = 'su_row su_row--skeleton';
      su_row.innerHTML = '<div class="su_skeleton su_row__cover"></div>' +
        '<div class="su_row__body">' +
        '<div class="su_skeleton su_skeleton--sm"></div>' +
        '<div class="su_skeleton"></div>' +
        '<div class="su_skeleton su_skeleton--lg"></div>' +
        '</div>';
      su_dom.su_list.appendChild(su_row);
    }
  }

  /** 分类筛选按钮 */
  function su_renderFilters() {
    const su_categories = ['全部'];
    su_state.su_all.forEach(function (su_item) {
      if (!su_categories.includes(su_item.su_category)) {
        su_categories.push(su_item.su_category);
      }
    });

    su_dom.su_filterBar.innerHTML = '';
    su_categories.forEach(function (su_category) {
      const su_button = document.createElement('button');
      su_button.type = 'button';
      su_button.className = 'su_filter' + (su_category === su_state.su_category ? ' su_filter--active' : '');
      su_button.textContent = su_category;
      su_button.setAttribute('role', 'tab');
      su_button.setAttribute('aria-selected', String(su_category === su_state.su_category));
      su_button.addEventListener('click', function () {
        su_state.su_category = su_category;
        su_renderFilters();
        su_renderList();
      });
      su_dom.su_filterBar.appendChild(su_button);
    });
  }

  /** 按分类与关键词过滤 */
  function su_getVisibleNews() {
    const su_keyword = su_state.su_keyword.trim().toLowerCase();
    return su_state.su_all.filter(function (su_item) {
      const su_matchCategory = su_state.su_category === '全部' || su_item.su_category === su_state.su_category;
      const su_matchKeyword = !su_keyword ||
        su_item.su_title.toLowerCase().includes(su_keyword) ||
        su_item.su_summary.toLowerCase().includes(su_keyword);
      return su_matchCategory && su_matchKeyword;
    });
  }

  /** 渲染分区列表 */
  function su_renderList() {
    const su_visible = su_getVisibleNews();
    const su_topNews = su_visible.filter(function (su_item) {
      return su_item.su_is_top;
    });
    const su_normalNews = su_visible.filter(function (su_item) {
      return !su_item.su_is_top;
    });

    su_dom.su_topGrid.innerHTML = '';
    su_dom.su_list.innerHTML = '';
    su_dom.su_resultCount.textContent = '共 ' + su_visible.length + ' 条';

    if (su_visible.length === 0) {
      su_dom.su_topSection.hidden = true;
      su_showTip('没有符合条件的新闻，试试更换分类或关键词。');
      return;
    }

    su_hideTip();

    su_dom.su_topSection.hidden = su_topNews.length === 0;
    su_topNews.forEach(function (su_item) {
      su_dom.su_topGrid.appendChild(su_wrapLink(su_createTopCard(su_item), su_item));
    });

    if (su_normalNews.length === 0) {
      const su_empty = document.createElement('p');
      su_empty.className = 'su_list__empty';
      su_empty.textContent = '该筛选条件下的新闻均为置顶内容。';
      su_dom.su_list.appendChild(su_empty);
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_normalNews.forEach(function (su_item) {
      su_fragment.appendChild(su_wrapLink(su_createRow(su_item), su_item));
    });
    su_dom.su_list.appendChild(su_fragment);
  }

  /** 从 Supabase 读取新闻数据 */
  async function su_loadNews() {
    su_renderSkeleton();
    const su_response = await su_client
      .from('su_news')
      .select('su_id, su_title, su_summary, su_category, su_author, su_cover_image, su_is_top, su_view_count, su_published_at')
      .order('su_is_top', { ascending: false })
      .order('su_published_at', { ascending: false });

    if (su_response.error) {
      console.error('[su_news] 新闻数据加载失败：', su_response.error);
      su_dom.su_list.innerHTML = '';
      su_dom.su_total.textContent = '0';
      su_showTip('新闻加载失败，请稍后重试。', true);
      return;
    }

    console.log('[su_news] 服务器返回的新闻数据：', su_response.data);
    su_state.su_all = su_response.data || [];
    su_dom.su_total.textContent = String(su_state.su_all.length);

    su_renderFilters();
    su_renderList();
  }

  su_dom.su_search.addEventListener('input', function (su_event) {
    su_state.su_keyword = su_event.target.value;
    su_renderList();
  });

  su_loadNews();
})();
