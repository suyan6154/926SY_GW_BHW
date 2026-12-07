/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 珍宝列表页（gallery.html）：
 * 1. 分类筛选：读取 su_categories（su_id, su_name, su_sort）渲染“全部 + 分类”横向 tab，
 *    支持 URL 参数 ?cat=分类名 直达，切换时用 history.replaceState 同步 query string；
 * 2. 作品卡片列表：su_works join su_categories(su_name)，Grid 每行 4 个，整卡链接 art-detail.html?id=x；
 * 3. 分页：每页 8 条，.range(offset, offset+7) + count:'exact'，底部分页条 + 总条数；
 * 4. 排序：默认 su_id 升序，?sort=new 按 su_created_at 倒序；
 * 5. 骨架屏（首次与翻页时）、空分类提示、失败提示，数据与错误均输出到控制台。
 */
(function su_initGalleryPage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_PAGE_SIZE = 8; // 每页条数
  const su_MAX_PAGE_BTNS = 7; // 页码条最多展示的数字个数

  const su_dom = {
    su_summary: document.getElementById('su_listSummary'),
    su_sortLatest: document.getElementById('su_sortLatest'),
    su_sortNew: document.getElementById('su_sortNew'),
    su_catBar: document.getElementById('su_catBar'),
    su_grid: document.getElementById('su_grid'),
    su_empty: document.getElementById('su_empty'),
    su_emptyText: document.getElementById('su_emptyText'),
    su_error: document.getElementById('su_error'),
    su_errorText: document.getElementById('su_errorText'),
    su_pager: document.getElementById('su_pager'),
    su_pagerPrev: document.getElementById('su_pagerPrev'),
    su_pagerNext: document.getElementById('su_pagerNext'),
    su_pagerNums: document.getElementById('su_pagerNums'),
    su_pagerInfo: document.getElementById('su_pagerInfo')
  };

  const su_state = {
    su_categories: [], // [{su_id, su_name, su_sort}]
    su_catName: '', // 当前分类名，'' 表示“全部”
    su_sort: '', // '' 默认（su_id 升序）；'new' 最新（su_created_at 倒序）
    su_page: 1,
    su_total: 0,
    su_loading: false,
    su_requestSeq: 0 // 请求序号，防止快速切换时旧响应覆盖新状态
  };

  /* ================= URL 参数与同步 ================= */

  /** 读取 URL 参数：?cat=分类名、?sort=new */
  function su_readParams() {
    const su_params = new URLSearchParams(window.location.search);
    return {
      su_cat: (su_params.get('cat') || '').trim(),
      su_sort: su_params.get('sort') === 'new' ? 'new' : ''
    };
  }

  /** 把当前分类与排序同步到地址栏 query string（不产生历史记录） */
  function su_syncUrl() {
    const su_params = new URLSearchParams();
    if (su_state.su_catName) su_params.set('cat', su_state.su_catName);
    if (su_state.su_sort) su_params.set('sort', su_state.su_sort);
    const su_query = su_params.toString();
    window.history.replaceState(null, '', window.location.pathname + (su_query ? '?' + su_query : ''));
  }

  /* ================= 状态切换 ================= */

  /** 显示骨架屏（首次加载与翻页/切分类时调用） */
  function su_showSkeleton() {
    su_dom.su_grid.hidden = false;
    su_dom.su_grid.innerHTML = '';
    su_dom.su_empty.hidden = true;
    su_dom.su_error.hidden = true;
    su_dom.su_pager.hidden = true;
    su_dom.su_pagerInfo.hidden = true;
    su_dom.su_summary.textContent = '加载中…';

    const su_frag = document.createDocumentFragment();
    for (let su_i = 0; su_i < su_PAGE_SIZE; su_i++) {
      const su_card = document.createElement('div');
      su_card.className = 'su_card su_card--skeleton';
      su_card.setAttribute('aria-hidden', 'true');
      su_card.innerHTML =
        '<span class="su_card-cover su_shimmer"></span>' +
        '<span class="su_skel-line su_shimmer"></span>' +
        '<span class="su_skel-line su_skel-line--short su_shimmer"></span>';
      su_frag.appendChild(su_card);
    }
    su_dom.su_grid.appendChild(su_frag);
  }

  /** 显示失败提示 */
  function su_showError(su_message) {
    su_dom.su_grid.hidden = true;
    su_dom.su_grid.innerHTML = '';
    su_dom.su_empty.hidden = true;
    su_dom.su_pager.hidden = true;
    su_dom.su_pagerInfo.hidden = true;
    su_dom.su_errorText.textContent = su_message;
    su_dom.su_error.hidden = false;
  }

  /** 显示空分类提示 */
  function su_showEmpty(su_message) {
    su_dom.su_grid.hidden = true;
    su_dom.su_grid.innerHTML = '';
    su_dom.su_error.hidden = true;
    su_dom.su_pager.hidden = true;
    su_dom.su_pagerInfo.hidden = true;
    su_dom.su_emptyText.textContent = su_message;
    su_dom.su_empty.hidden = false;
  }

  /* ================= 分类 tab 与排序按钮 ================= */

  function su_renderCatTabs() {
    su_dom.su_catBar.innerHTML = '';
    const su_frag = document.createDocumentFragment();

    const su_allTab = document.createElement('button');
    su_allTab.type = 'button';
    su_allTab.className = 'su_cat-tab' + (su_state.su_catName === '' ? ' su_cat-tab--active' : '');
    su_allTab.dataset.suCat = '';
    su_allTab.textContent = '全部';
    su_frag.appendChild(su_allTab);

    su_state.su_categories.forEach(function (su_cat) {
      const su_tab = document.createElement('button');
      su_tab.type = 'button';
      su_tab.className = 'su_cat-tab' + (su_state.su_catName === su_cat.su_name ? ' su_cat-tab--active' : '');
      su_tab.dataset.suCat = su_cat.su_name;
      su_tab.textContent = su_cat.su_name;
      su_frag.appendChild(su_tab);
    });

    su_dom.su_catBar.appendChild(su_frag);
  }

  function su_renderSortButtons() {
    su_dom.su_sortLatest.classList.toggle('su_sort-btn--active', su_state.su_sort === '');
    su_dom.su_sortNew.classList.toggle('su_sort-btn--active', su_state.su_sort === 'new');
  }

  /* ================= 卡片渲染 ================= */

  /** 浏览量格式化：过万显示“x.x 万” */
  function su_formatViews(su_value) {
    const su_number = Number(su_value) || 0;
    return su_number >= 10000 ? (su_number / 10000).toFixed(1) + ' 万' : String(su_number);
  }

  function su_createCard(su_item) {
    const su_card = document.createElement('a');
    su_card.className = 'su_card';
    su_card.href = 'art-detail.html?id=' + su_item.su_id;

    const su_cover = document.createElement('div');
    su_cover.className = 'su_card-cover';
    const su_img = document.createElement('img');
    su_img.src = su_item.su_image || '';
    su_img.alt = su_item.su_title;
    su_img.loading = 'lazy';
    su_img.addEventListener('error', function () {
      console.error('封面图加载失败：', su_item.su_image);
      su_cover.classList.add('su_card-cover--empty');
      su_img.remove();
      const su_icon = document.createElement('i');
      su_icon.className = 'fa-regular fa-image';
      su_icon.setAttribute('aria-hidden', 'true');
      su_cover.appendChild(su_icon);
    });
    su_cover.appendChild(su_img);

    const su_body = document.createElement('div');
    su_body.className = 'su_card-body';

    const su_title = document.createElement('h3');
    su_title.className = 'su_card-title';
    su_title.textContent = su_item.su_title;

    const su_meta = document.createElement('p');
    su_meta.className = 'su_card-meta';
    su_meta.textContent = (su_item.su_dynasty || '朝代不详') + ' · ' + (su_item.su_author || '佚名');

    const su_foot = document.createElement('div');
    su_foot.className = 'su_card-foot';

    const su_catTag = document.createElement('span');
    su_catTag.className = 'su_card-cat';
    su_catTag.textContent = su_item.su_categories && su_item.su_categories.su_name
      ? su_item.su_categories.su_name
      : '未分类';

    const su_views = document.createElement('span');
    su_views.className = 'su_card-views';
    su_views.innerHTML = '<i class="fa-regular fa-eye" aria-hidden="true"></i><span></span>';
    su_views.querySelector('span').textContent = su_formatViews(su_item.su_view_count);

    su_foot.append(su_catTag, su_views);
    su_body.append(su_title, su_meta, su_foot);
    su_card.append(su_cover, su_body);
    return su_card;
  }

  function su_renderCards(su_list) {
    su_dom.su_grid.innerHTML = '';
    const su_frag = document.createDocumentFragment();
    su_list.forEach(function (su_item) {
      su_frag.appendChild(su_createCard(su_item));
    });
    su_dom.su_grid.appendChild(su_frag);
  }

  /* ================= 分页条 ================= */

  /** 生成页码序列，超出展示上限时用 '…' 折叠 */
  function su_buildPageList(su_current, su_totalPages) {
    if (su_totalPages <= su_MAX_PAGE_BTNS) {
      const su_all = [];
      for (let su_i = 1; su_i <= su_totalPages; su_i++) su_all.push(su_i);
      return su_all;
    }
    const su_pages = [1];
    const su_left = Math.max(2, su_current - 1);
    const su_right = Math.min(su_totalPages - 1, su_current + 1);
    if (su_left > 2) su_pages.push('…');
    for (let su_i = su_left; su_i <= su_right; su_i++) su_pages.push(su_i);
    if (su_right < su_totalPages - 1) su_pages.push('…');
    su_pages.push(su_totalPages);
    return su_pages;
  }

  function su_renderPager() {
    if (su_state.su_total === 0) {
      su_dom.su_pager.hidden = true;
      su_dom.su_pagerInfo.hidden = true;
      return;
    }

    const su_totalPages = Math.max(1, Math.ceil(su_state.su_total / su_PAGE_SIZE));
    su_dom.su_pagerPrev.disabled = su_state.su_page <= 1;
    su_dom.su_pagerNext.disabled = su_state.su_page >= su_totalPages;

    su_dom.su_pagerNums.innerHTML = '';
    su_buildPageList(su_state.su_page, su_totalPages).forEach(function (su_entry) {
      if (su_entry === '…') {
        const su_dots = document.createElement('span');
        su_dots.className = 'su_pager-dots';
        su_dots.textContent = '…';
        su_dom.su_pagerNums.appendChild(su_dots);
        return;
      }
      const su_btn = document.createElement('button');
      su_btn.type = 'button';
      su_btn.className = 'su_pager-num' + (su_entry === su_state.su_page ? ' su_pager-num--active' : '');
      su_btn.dataset.suPage = String(su_entry);
      su_btn.textContent = String(su_entry);
      if (su_entry === su_state.su_page) su_btn.setAttribute('aria-current', 'page');
      su_dom.su_pagerNums.appendChild(su_btn);
    });

    su_dom.su_pagerInfo.textContent =
      '共 ' + su_state.su_total + ' 件 · 第 ' + su_state.su_page + ' / ' + su_totalPages + ' 页';
    su_dom.su_pager.hidden = false;
    su_dom.su_pagerInfo.hidden = false;
  }

  /* ================= 数据查询 ================= */

  async function su_fetchPage() {
    const su_seq = ++su_state.su_requestSeq;
    su_state.su_loading = true;
    su_showSkeleton();

    const su_offset = (su_state.su_page - 1) * su_PAGE_SIZE;
    let su_query = su_client
      .from('su_works')
      .select('su_id, su_title, su_image, su_dynasty, su_author, su_view_count, su_categories(su_name)', {
        count: 'exact'
      })
      .range(su_offset, su_offset + su_PAGE_SIZE - 1);

    // 最新排序加 su_id 倒序作为次级排序，避免创建时间相同（模拟数据同秒插入）时分页不稳定
    su_query = su_state.su_sort === 'new'
      ? su_query.order('su_created_at', { ascending: false }).order('su_id', { ascending: false })
      : su_query.order('su_id', { ascending: true });

    if (su_state.su_catName) {
      const su_cat = su_state.su_categories.find(function (su_item) {
        return su_item.su_name === su_state.su_catName;
      });
      if (su_cat) su_query = su_query.eq('su_category_id', su_cat.su_id);
    }

    const su_result = await su_query;
    console.log('作品列表接口返回：', su_result);

    if (su_seq !== su_state.su_requestSeq) return; // 已有更新的请求，丢弃旧结果

    su_state.su_loading = false;

    if (su_result.error) {
      console.error('查询作品列表失败：', su_result.error);
      su_showError('加载作品列表失败：' + su_result.error.message);
      return;
    }

    su_state.su_total = su_result.count || 0;

    // 页码越界校正（例如切分类后总页数变少）
    const su_totalPages = Math.max(1, Math.ceil(su_state.su_total / su_PAGE_SIZE));
    if (su_state.su_page > su_totalPages) {
      su_state.su_page = su_totalPages;
      return su_fetchPage();
    }

    const su_list = su_result.data || [];
    console.log('当前页作品数：', su_list.length, '总条数：', su_state.su_total);

    su_dom.su_summary.textContent = su_state.su_catName
      ? '分类「' + su_state.su_catName + '」· 共 ' + su_state.su_total + ' 件藏品'
      : '全部分类 · 共 ' + su_state.su_total + ' 件藏品';

    if (su_list.length === 0) {
      su_showEmpty('该分类下暂无藏品，去看看其他分类吧。');
      return;
    }

    su_dom.su_grid.hidden = false;
    su_renderCards(su_list);
    su_renderPager();
  }

  /** 拉取分类列表并校验 ?cat= 参数；失败或分类不存在时返回 false */
  async function su_loadCategories() {
    const su_result = await su_client
      .from('su_categories')
      .select('su_id, su_name, su_sort')
      .order('su_sort', { ascending: true });

    console.log('分类接口返回：', su_result);

    if (su_result.error) {
      console.error('查询分类失败：', su_result.error);
      su_showError('加载分类失败：' + su_result.error.message);
      return false;
    }

    su_state.su_categories = su_result.data || [];

    if (su_state.su_catName) {
      const su_found = su_state.su_categories.some(function (su_item) {
        return su_item.su_name === su_state.su_catName;
      });
      if (!su_found) {
        console.error('URL 参数 cat 对应的分类不存在：', su_state.su_catName);
        su_showError('没有找到名为「' + su_state.su_catName + '」的分类，请从分类栏重新选择。');
        return false;
      }
    }

    su_renderCatTabs();
    return true;
  }

  /* ================= 事件 ================= */

  function su_onCatClick(su_event) {
    const su_tab = su_event.target.closest('.su_cat-tab');
    if (!su_tab || su_state.su_loading) return;
    const su_name = su_tab.dataset.suCat || '';
    if (su_name === su_state.su_catName) return;
    su_state.su_catName = su_name;
    su_state.su_page = 1; // 切分类回到第 1 页
    su_syncUrl();
    su_renderCatTabs();
    su_fetchPage();
  }

  function su_onSortClick(su_event) {
    if (su_state.su_loading) return;
    const su_next = su_event.currentTarget === su_dom.su_sortNew ? 'new' : '';
    if (su_next === su_state.su_sort) return;
    su_state.su_sort = su_next;
    su_state.su_page = 1;
    su_syncUrl();
    su_renderSortButtons();
    su_fetchPage();
  }

  function su_onPagerClick(su_event) {
    if (su_state.su_loading) return;
    const su_totalPages = Math.max(1, Math.ceil(su_state.su_total / su_PAGE_SIZE));

    if (su_event.target.closest('#su_pagerPrev')) {
      if (su_state.su_page > 1) {
        su_state.su_page -= 1;
        su_fetchPage();
      }
      return;
    }
    if (su_event.target.closest('#su_pagerNext')) {
      if (su_state.su_page < su_totalPages) {
        su_state.su_page += 1;
        su_fetchPage();
      }
      return;
    }
    const su_num = su_event.target.closest('.su_pager-num');
    if (su_num) {
      const su_page = Number(su_num.dataset.suPage);
      if (Number.isInteger(su_page) && su_page !== su_state.su_page) {
        su_state.su_page = su_page;
        su_fetchPage();
      }
    }
  }

  async function su_init() {
    const su_params = su_readParams();
    su_state.su_catName = su_params.su_cat;
    su_state.su_sort = su_params.su_sort;

    su_renderSortButtons();

    if (!(await su_loadCategories())) return;
    su_fetchPage();
  }

  su_dom.su_catBar.addEventListener('click', su_onCatClick);
  su_dom.su_sortLatest.addEventListener('click', su_onSortClick);
  su_dom.su_sortNew.addEventListener('click', su_onSortClick);
  su_dom.su_pager.addEventListener('click', su_onPagerClick);

  su_init();
})();
