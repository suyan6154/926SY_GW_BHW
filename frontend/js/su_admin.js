/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 后台管理：鉴权拦截 + 仪表盘（su_fn_stats / ECharts）+ 作品/分类/资讯/用户增删改查
 * 列表查询走 supabase-js 直查（anon 可读），写操作统一走 RPC su_fn_admin_save
 * 用户表 anon 不可读：用户列表走专用 RPC su_fn_admin_list_users（p_user_id/p_token 鉴权）
 */
(function su_initAdminPage() {
  const su_PAGE_SIZE = 8;
  const su_DEBOUNCE_MS = 350;

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  /* ============ DOM 引用 ============ */
  const su_dom = {
    su_gate: document.getElementById('su_gateMask'),
    su_gateTitle: document.getElementById('su_gateTitle'),
    su_gateText: document.getElementById('su_gateText'),
    su_userName: document.getElementById('su_adminUsername'),
    su_logoutBtn: document.getElementById('su_logoutBtn'),
    su_sideBtns: Array.prototype.slice.call(document.querySelectorAll('.su_side-btn')),
    su_viewDashboard: document.getElementById('su_viewDashboard'),
    su_viewEntity: document.getElementById('su_viewEntity'),
    su_statWorks: document.getElementById('su_statWorks'),
    su_statNews: document.getElementById('su_statNews'),
    su_statUsers: document.getElementById('su_statUsers'),
    su_statFavs: document.getElementById('su_statFavs'),
    su_statsError: document.getElementById('su_statsError'),
    su_chartCategory: document.getElementById('su_chartCategory'),
    su_chartNews: document.getElementById('su_chartNews'),
    su_entityTitle: document.getElementById('su_entityTitle'),
    su_addBtn: document.getElementById('su_addBtn'),
    su_searchInput: document.getElementById('su_searchInput'),
    su_listMsg: document.getElementById('su_listMsg'),
    su_tableHead: document.getElementById('su_tableHead'),
    su_tableBody: document.getElementById('su_tableBody'),
    su_pager: document.getElementById('su_pager'),
    su_pagerInfo: document.getElementById('su_pagerInfo'),
    su_modalMask: document.getElementById('su_modalMask'),
    su_modalTitle: document.getElementById('su_modalTitle'),
    su_modalClose: document.getElementById('su_modalClose'),
    su_formFields: document.getElementById('su_formFields'),
    su_formMsg: document.getElementById('su_formMsg'),
    su_entityForm: document.getElementById('su_entityForm'),
    su_cancelBtn: document.getElementById('su_cancelBtn'),
    su_saveBtn: document.getElementById('su_saveBtn')
  };

  /* ============ 鉴权拦截 ============ */
  let su_loginInfo = null;
  try {
    su_loginInfo = JSON.parse(localStorage.getItem('su_login_user') || 'null');
  } catch (su_err) {
    console.error('[su_admin] 解析登录信息失败：', su_err);
    su_loginInfo = null;
  }

  function su_showGate(su_title, su_text) {
    su_dom.su_gateTitle.textContent = su_title;
    su_dom.su_gateText.textContent = su_text;
    su_dom.su_gate.hidden = false;
  }

  if (!su_loginInfo || !su_loginInfo.su_token) {
    su_showGate('请先登录', '即将跳转到登录页…');
    setTimeout(function () {
      window.location.replace('login.html?next=admin.html');
    }, 1500);
    return;
  }

  /** 写接口返回 code===401 时：清除登录态并跳转登录页 */
  function su_handleAuthExpired() {
    localStorage.removeItem('su_login_user');
    su_showGate('登录已失效，请重新登录', '即将跳转到登录页…');
    setTimeout(function () {
      window.location.replace('login.html?next=admin.html');
    }, 1200);
  }

  /* ============ 工具函数 ============ */
  function su_escape(su_val) {
    return String(su_val === null || su_val === undefined ? '' : su_val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function su_formatDateTime(su_val) {
    if (!su_val) return '—';
    return String(su_val).replace('T', ' ').slice(0, 16);
  }

  /** 时间格式化为 YYYY-MM-DD */
  function su_formatDate(su_val) {
    if (!su_val) return '—';
    return String(su_val).replace('T', ' ').slice(0, 10);
  }

  /** 清理搜索关键词中会破坏 .or() 过滤语法的字符 */
  function su_sanitizeKeyword(su_kw) {
    return String(su_kw || '').replace(/[,()%]/g, ' ').trim();
  }

  /* ============ 实体配置（三实体共用一套渲染逻辑） ============ */
  const su_entities = {
    works: {
      su_noun: '作品',
      su_label: '珍宝作品',
      su_addText: '新增作品',
      su_searchPlaceholder: '搜索作品名称或作者',
      su_head: ['ID', '封面', '标题', '分类', '朝代', '作者', '收藏单位', '操作'],
      su_buildQuery(su_kw, su_from, su_to) {
        let su_q = su_client
          .from('su_works')
          .select('*, su_categories(su_name)', { count: 'exact' });
        const su_k = su_sanitizeKeyword(su_kw);
        if (su_k) {
          su_q = su_q.or('su_title.ilike.%' + su_k + '%,su_author.ilike.%' + su_k + '%');
        }
        return su_q.order('su_id').range(su_from, su_to);
      },
      su_cells(su_item) {
        const su_cat = su_item.su_categories;
        const su_catName = su_cat
          ? (Array.isArray(su_cat) ? (su_cat[0] ? su_cat[0].su_name : '') : su_cat.su_name)
          : '';
        return [
          su_escape(su_item.su_id),
          su_item.su_image
            ? '<img class="su_cell-thumb" src="' + su_escape(su_item.su_image) + '" alt="封面">'
            : '<span class="su_cell-dim">—</span>',
          su_escape(su_item.su_title),
          su_catName ? su_escape(su_catName) : '<span class="su_cell-dim">未分类</span>',
          su_escape(su_item.su_dynasty || '—'),
          su_escape(su_item.su_author || '—'),
          su_escape(su_item.su_collection || '—')
        ];
      },
      su_formFields: [
        { su_name: 'su_title', su_label: '作品名称', su_type: 'text', su_required: true, su_placeholder: '请输入作品名称' },
        { su_name: 'su_category_id', su_label: '所属分类', su_type: 'select', su_required: true },
        { su_name: 'su_dynasty', su_label: '朝代', su_type: 'text', su_placeholder: '如：北宋' },
        { su_name: 'su_author', su_label: '作者', su_type: 'text', su_placeholder: '请输入作者' },
        { su_name: 'su_image', su_label: '图片地址', su_type: 'text', su_required: true, su_placeholder: 'images/xxx.jpg 或 https://…' },
        { su_name: 'su_description', su_label: '作品描述', su_type: 'textarea', su_placeholder: '请输入作品描述' },
        { su_name: 'su_background', su_label: '背景故事（可空）', su_type: 'textarea', su_placeholder: '可空' },
        { su_name: 'su_width_mm', su_label: '宽度 mm（可空）', su_type: 'number', su_placeholder: '可空' },
        { su_name: 'su_height_mm', su_label: '高度 mm（可空）', su_type: 'number', su_placeholder: '可空' },
        { su_name: 'su_collection', su_label: '收藏单位（可空）', su_type: 'text', su_placeholder: '可空' }
      ]
    },
    categories: {
      su_noun: '分类',
      su_label: '分类管理',
      su_addText: '新增分类',
      su_searchPlaceholder: '搜索分类名称',
      su_head: ['ID', '分类名称', '图标类名', '排序值', '操作'],
      su_buildQuery(su_kw, su_from, su_to) {
        let su_q = su_client.from('su_categories').select('*', { count: 'exact' });
        const su_k = su_sanitizeKeyword(su_kw);
        if (su_k) {
          su_q = su_q.ilike('su_name', '%' + su_k + '%');
        }
        return su_q.order('su_sort').order('su_id').range(su_from, su_to);
      },
      su_cells(su_item) {
        return [
          su_escape(su_item.su_id),
          su_escape(su_item.su_name),
          su_item.su_icon ? su_escape(su_item.su_icon) : '<span class="su_cell-dim">—</span>',
          su_escape(su_item.su_sort)
        ];
      },
      su_formFields: [
        { su_name: 'su_name', su_label: '分类名称', su_type: 'text', su_required: true, su_placeholder: '请输入分类名称' },
        { su_name: 'su_icon', su_label: '图标类名（可空）', su_type: 'text', su_placeholder: '可空，如 su-icon-shanshui' },
        { su_name: 'su_sort', su_label: '排序值', su_type: 'number', su_default: 0, su_placeholder: '数字越小越靠前' }
      ]
    },
    news: {
      su_noun: '资讯',
      su_label: '资讯管理',
      su_addText: '新增资讯',
      su_searchPlaceholder: '搜索资讯标题',
      su_head: ['ID', '封面', '标题', '分类', '作者', '置顶', '发布时间', '操作'],
      su_buildQuery(su_kw, su_from, su_to) {
        let su_q = su_client.from('su_news').select('*', { count: 'exact' });
        const su_k = su_sanitizeKeyword(su_kw);
        if (su_k) {
          su_q = su_q.ilike('su_title', '%' + su_k + '%');
        }
        return su_q.order('su_published_at', { ascending: false }).order('su_id', { ascending: false }).range(su_from, su_to);
      },
      su_cells(su_item) {
        return [
          su_escape(su_item.su_id),
          su_item.su_cover_image
            ? '<img class="su_cell-thumb" src="' + su_escape(su_item.su_cover_image) + '" alt="封面">'
            : '<span class="su_cell-dim">—</span>',
          su_escape(su_item.su_title),
          su_escape(su_item.su_category || '—'),
          su_escape(su_item.su_author || '—'),
          su_item.su_is_top ? '<span class="su_badge">置顶</span>' : '<span class="su_cell-dim">—</span>',
          su_escape(su_formatDateTime(su_item.su_published_at))
        ];
      },
      su_formFields: [
        { su_name: 'su_title', su_label: '资讯标题', su_type: 'text', su_required: true, su_placeholder: '请输入资讯标题' },
        { su_name: 'su_summary', su_label: '摘要', su_type: 'textarea', su_required: true, su_placeholder: '请输入摘要' },
        { su_name: 'su_category', su_label: '资讯分类', su_type: 'text', su_placeholder: '如：展览' },
        { su_name: 'su_author', su_label: '作者 / 来源', su_type: 'text', su_placeholder: '请输入作者或来源' },
        { su_name: 'su_cover_image', su_label: '封面地址', su_type: 'text', su_placeholder: 'images/xxx.jpg 或 https://…' },
        { su_name: 'su_is_top', su_label: '置顶显示', su_type: 'checkbox' }
      ]
    },
    users: {
      su_noun: '用户',
      su_label: '用户管理',
      su_addText: '新增用户',
      su_searchPlaceholder: '搜索用户名或邮箱',
      su_head: ['ID', '用户名', '邮箱', '头像', '注册时间', '操作'],
      // 用户表 anon 不可读：列表走专用 RPC，p_page 由 offset 换算（1 起）
      su_buildQuery(su_kw, su_from) {
        const su_page = Math.floor(su_from / su_PAGE_SIZE) + 1;
        return su_client.rpc('su_fn_admin_list_users', {
          p_user_id: su_loginInfo.su_id,
          p_token: su_loginInfo.su_token,
          p_kw: String(su_kw || ''),
          p_page: su_page,
          p_size: su_PAGE_SIZE
        }).then(function (su_res) {
          if (su_res.error) {
            console.error('[su_admin] 用户列表查询异常：', su_res.error);
            return { error: su_res.error, data: null, count: 0 };
          }
          console.log('[su_admin] 用户管理 列表返回：', su_res.data);
          const su_result = su_res.data;
          if (!su_result || su_result.code !== 0 || !su_result.data) {
            if (su_result && su_result.code === 401) {
              su_handleAuthExpired();
            }
            console.error('[su_admin] 用户列表接口返回异常：', su_result);
            return {
              error: { message: (su_result && su_result.message) || '用户列表加载失败' },
              data: null,
              count: 0
            };
          }
          return {
            error: null,
            data: su_result.data.su_list || [],
            count: su_result.data.su_total == null ? 0 : su_result.data.su_total
          };
        }).catch(function (su_err) {
          console.error('[su_admin] 用户列表请求发生异常：', su_err);
          return { error: su_err, data: null, count: 0 };
        });
      },
      su_cells(su_item) {
        return [
          su_escape(su_item.su_id),
          su_escape(su_item.su_username || '—'),
          su_item.su_email ? su_escape(su_item.su_email) : '<span class="su_cell-dim">—</span>',
          su_item.su_avatar
            ? '<img class="su_cell-avatar" src="' + su_escape(su_item.su_avatar) + '" alt="头像">'
            : '<span class="su_cell-avatar su_cell-avatar--empty">'
              + su_escape(String(su_item.su_username || '?').slice(0, 1).toUpperCase())
              + '</span>',
          su_escape(su_formatDate(su_item.su_created_at))
        ];
      },
      su_formFields: [
        { su_name: 'su_username', su_label: '用户名', su_type: 'text', su_required: true, su_placeholder: '请输入用户名' },
        { su_name: 'su_email', su_label: '邮箱（可空）', su_type: 'text', su_email: true, su_placeholder: '可空，填写需包含 @' },
        { su_name: 'su_avatar', su_label: '头像地址（可空）', su_type: 'text', su_placeholder: '可空，如 images/xxx.jpg' },
        { su_name: 'su_password', su_label: '密码', su_type: 'password', su_placeholder: '新增留空默认 su123456；编辑留空表示不修改' }
      ]
    }
  };

  /* ============ 页面状态 ============ */
  const su_state = {
    su_view: 'dashboard',
    su_entity: 'works',
    su_page: 1,
    su_total: 0,
    su_totalPages: 1,
    su_kw: '',
    su_items: []
  };

  let su_categoryOptions = [];
  let su_modalAction = 'add';
  let su_modalId = null;
  let su_chartCategory = null;
  let su_chartNews = null;
  let su_searchTimer = null;

  /* ============ 写操作 RPC 封装 ============ */
  async function su_callAdminRpc(su_entity, su_action, su_data) {
    try {
      const su_res = await su_client.rpc('su_fn_admin_save', {
        p_user_id: su_loginInfo.su_id,
        p_token: su_loginInfo.su_token,
        p_entity: su_entity,
        p_action: su_action,
        p_data: su_data
      });
      if (su_res.error) {
        console.error('[su_admin] 写接口请求异常：', su_res.error);
        return { code: -1, message: '网络异常，请稍后重试', data: null };
      }
      console.log('[su_admin] 写接口返回（' + su_entity + '/' + su_action + '）：', su_res.data);
      if (su_res.data && su_res.data.code === 401) {
        su_handleAuthExpired();
        return su_res.data;
      }
      return su_res.data || { code: -1, message: '接口返回为空', data: null };
    } catch (su_err) {
      console.error('[su_admin] 写接口发生异常：', su_err);
      return { code: -1, message: '网络异常，请稍后重试', data: null };
    }
  }

  /* ============ 仪表盘：统计 + 图表 ============ */
  async function su_loadStats() {
    su_dom.su_statsError.hidden = true;
    try {
      const su_res = await su_client.rpc('su_fn_stats');
      if (su_res.error) {
        console.error('[su_admin] 统计接口请求异常：', su_res.error);
        su_showStatsError('统计加载失败，请稍后重试');
        return;
      }
      console.log('[su_admin] 统计接口返回：', su_res.data);
      const su_result = su_res.data;
      if (!su_result || su_result.code !== 0 || !su_result.data) {
        su_showStatsError((su_result && su_result.message) || '统计加载失败，请稍后重试');
        return;
      }
      su_renderStats(su_result.data);
      su_renderCharts(su_result.data);
    } catch (su_err) {
      console.error('[su_admin] 统计加载异常：', su_err);
      su_showStatsError('统计加载失败，请稍后重试');
    }
  }

  function su_showStatsError(su_text) {
    su_dom.su_statsError.textContent = su_text;
    su_dom.su_statsError.hidden = false;
  }

  function su_renderStats(su_stats) {
    su_dom.su_statWorks.textContent = su_stats.works_total == null ? 0 : su_stats.works_total;
    su_dom.su_statNews.textContent = su_stats.news_total == null ? 0 : su_stats.news_total;
    su_dom.su_statUsers.textContent = su_stats.users_total == null ? 0 : su_stats.users_total;
    su_dom.su_statFavs.textContent = su_stats.favorites_total == null ? 0 : su_stats.favorites_total;
  }

  function su_renderCharts(su_stats) {
    if (!window.echarts) {
      console.error('[su_admin] echarts 未加载');
      return;
    }
    const su_catData = su_stats.category_counts || [];
    const su_newsData = su_stats.news_recent || [];

    if (!su_chartCategory) {
      su_chartCategory = window.echarts.init(su_dom.su_chartCategory);
    }
    su_chartCategory.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 42, right: 20, top: 30, bottom: 56 },
      xAxis: {
        type: 'category',
        data: su_catData.map(function (su_d) { return su_d.su_name; }),
        axisLabel: { interval: 0, rotate: 30, color: '#6b6b6b' },
        axisLine: { lineStyle: { color: '#e5e5e5' } }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#8b929e' },
        splitLine: { lineStyle: { color: '#efefef' } }
      },
      series: [{
        name: '作品数量',
        type: 'bar',
        data: su_catData.map(function (su_d) { return su_d.count; }),
        barMaxWidth: 28,
        itemStyle: { color: '#b69a70', borderRadius: [4, 4, 0, 0] }
      }]
    });

    if (!su_chartNews) {
      su_chartNews = window.echarts.init(su_dom.su_chartNews);
    }
    su_chartNews.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 42, right: 24, top: 30, bottom: 34 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: su_newsData.map(function (su_d) { return su_d.day; }),
        axisLabel: { color: '#6b6b6b' },
        axisLine: { lineStyle: { color: '#e5e5e5' } }
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#8b929e' },
        splitLine: { lineStyle: { color: '#efefef' } }
      },
      series: [{
        name: '发布条数',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        data: su_newsData.map(function (su_d) { return su_d.count; }),
        lineStyle: { color: '#70452f', width: 2 },
        itemStyle: { color: '#70452f' },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(182, 154, 112, 0.35)' },
              { offset: 1, color: 'rgba(182, 154, 112, 0.02)' }
            ]
          }
        }
      }]
    });
  }

  window.addEventListener('resize', function () {
    if (su_chartCategory) su_chartCategory.resize();
    if (su_chartNews) su_chartNews.resize();
  });

  /* ============ 分类下拉选项缓存 ============ */
  async function su_loadCategoryOptions() {
    const su_res = await su_client
      .from('su_categories')
      .select('su_id, su_name')
      .order('su_sort')
      .order('su_id');
    if (su_res.error) {
      console.error('[su_admin] 分类选项加载失败：', su_res.error);
      return;
    }
    console.log('[su_admin] 分类选项返回：', su_res.data);
    su_categoryOptions = su_res.data || [];
  }

  /* ============ 列表查询与渲染 ============ */
  async function su_loadList() {
    const su_conf = su_entities[su_state.su_entity];
    su_clearListMsg();
    su_renderSkeleton();

    const su_offset = (su_state.su_page - 1) * su_PAGE_SIZE;
    let su_res;
    try {
      const su_query = su_conf.su_buildQuery(su_state.su_kw, su_offset, su_offset + su_PAGE_SIZE - 1);
      su_res = await su_query;
    } catch (su_err) {
      console.error('[su_admin] 列表查询异常：', su_err);
      su_res = { error: su_err, data: null };
    }

    if (su_res.error) {
      console.error('[su_admin] 列表查询失败：', su_res.error);
      su_state.su_items = [];
      su_state.su_total = 0;
      su_state.su_totalPages = 1;
      su_dom.su_tableBody.innerHTML =
        '<tr><td class="su_cell-error" colspan="' + su_conf.su_head.length + '">列表加载失败，请稍后重试</td></tr>';
      su_renderPager();
      return;
    }

    console.log('[su_admin] ' + su_conf.su_label + ' 列表返回：', su_res.data);
    su_state.su_items = su_res.data || [];
    su_state.su_total = su_res.count == null ? su_state.su_items.length : su_res.count;
    su_state.su_totalPages = Math.max(1, Math.ceil(su_state.su_total / su_PAGE_SIZE));

    // 删除后当前页超出总页数（或已无数据）时回退页码重新查询
    if (su_state.su_total === 0) {
      su_state.su_page = 1;
    } else if (su_state.su_items.length === 0 && su_state.su_page > su_state.su_totalPages) {
      su_state.su_page = su_state.su_totalPages;
      su_loadList();
      return;
    }

    su_renderTable();
    su_renderPager();
  }

  function su_renderSkeleton() {
    const su_cols = su_entities[su_state.su_entity].su_head.length;
    let su_html = '';
    for (let su_r = 0; su_r < 5; su_r++) {
      su_html += '<tr>';
      for (let su_c = 0; su_c < su_cols; su_c++) {
        su_html += '<td><span class="su_skel ' + (su_c % 2 === 0 ? 'su_skel--long' : 'su_skel--short') + '"></span></td>';
      }
      su_html += '</tr>';
    }
    su_dom.su_tableBody.innerHTML = su_html;
  }

  function su_renderTable() {
    const su_conf = su_entities[su_state.su_entity];
    if (!su_state.su_items.length) {
      su_dom.su_tableBody.innerHTML =
        '<tr><td class="su_cell-empty" colspan="' + su_conf.su_head.length + '">暂无数据</td></tr>';
      return;
    }
    let su_html = '';
    su_state.su_items.forEach(function (su_item) {
      su_html += '<tr>';
      su_conf.su_cells(su_item).forEach(function (su_cell) {
        su_html += '<td>' + su_cell + '</td>';
      });
      su_html += '<td class="su_cell-actions">'
        + '<button type="button" class="su_row-btn su_row-btn--edit" data-id="' + su_escape(su_item.su_id) + '">编辑</button>'
        + '<button type="button" class="su_row-btn su_row-btn--del" data-id="' + su_escape(su_item.su_id) + '">删除</button>'
        + '</td></tr>';
    });
    su_dom.su_tableBody.innerHTML = su_html;
  }

  function su_renderTableHead() {
    const su_conf = su_entities[su_state.su_entity];
    su_dom.su_tableHead.innerHTML = '<tr>'
      + su_conf.su_head.map(function (su_h) { return '<th>' + su_escape(su_h) + '</th>'; }).join('')
      + '</tr>';
  }

  function su_buildPageList(su_page, su_tp) {
    if (su_tp <= 7) {
      const su_all = [];
      for (let su_i = 1; su_i <= su_tp; su_i++) su_all.push(su_i);
      return su_all;
    }
    const su_set = [1, su_tp];
    [su_page - 1, su_page, su_page + 1].forEach(function (su_p) {
      if (su_p >= 1 && su_p <= su_tp) su_set.push(su_p);
    });
    const su_sorted = Array.from(new Set(su_set)).sort(function (a, b) { return a - b; });
    const su_list = [];
    su_sorted.forEach(function (su_p, su_idx) {
      if (su_idx > 0 && su_p - su_sorted[su_idx - 1] > 1) su_list.push('...');
      su_list.push(su_p);
    });
    return su_list;
  }

  function su_renderPager() {
    const su_tp = su_state.su_totalPages;
    const su_page = Math.min(su_state.su_page, su_tp);
    let su_html = '<button type="button" class="su_pager-btn" data-page="prev"'
      + (su_page <= 1 ? ' disabled' : '') + '>上一页</button>';
    su_buildPageList(su_page, su_tp).forEach(function (su_p) {
      if (su_p === '...') {
        su_html += '<span class="su_pager-dots">…</span>';
      } else {
        su_html += '<button type="button" class="su_pager-num'
          + (su_p === su_page ? ' su_pager-num--active' : '')
          + '" data-page="' + su_p + '">' + su_p + '</button>';
      }
    });
    su_html += '<button type="button" class="su_pager-btn" data-page="next"'
      + (su_page >= su_tp ? ' disabled' : '') + '>下一页</button>';
    su_dom.su_pager.innerHTML = su_html;
    su_dom.su_pagerInfo.textContent = '共 ' + su_state.su_total + ' 条 · 第 ' + su_page + ' / ' + su_tp + ' 页';
  }

  /* ============ 行内提示 ============ */
  function su_showListMsg(su_text, su_type) {
    su_dom.su_listMsg.textContent = su_text;
    su_dom.su_listMsg.className = 'su_list-msg su_list-msg--' + (su_type === 'error' ? 'error' : 'ok');
    su_dom.su_listMsg.hidden = false;
  }

  function su_clearListMsg() {
    su_dom.su_listMsg.hidden = true;
    su_dom.su_listMsg.textContent = '';
  }

  function su_showFormMsg(su_text, su_type) {
    su_dom.su_formMsg.textContent = su_text;
    su_dom.su_formMsg.className = 'su_form-msg su_form-msg--' + (su_type === 'error' ? 'error' : 'ok');
    su_dom.su_formMsg.hidden = false;
  }

  function su_clearFormMsg() {
    su_dom.su_formMsg.hidden = true;
    su_dom.su_formMsg.textContent = '';
  }

  /* ============ 视图切换 ============ */
  function su_switchView(su_view) {
    if (su_view === su_state.su_view) return;
    su_state.su_view = su_view;
    su_dom.su_sideBtns.forEach(function (su_btn) {
      su_btn.classList.toggle('su_side-btn--active', su_btn.getAttribute('data-view') === su_view);
    });
    const su_isDashboard = su_view === 'dashboard';
    su_dom.su_viewDashboard.hidden = !su_isDashboard;
    su_dom.su_viewEntity.hidden = su_isDashboard;
    if (!su_isDashboard) {
      su_state.su_entity = su_view;
      su_state.su_page = 1;
      su_state.su_kw = '';
      su_dom.su_searchInput.value = '';
      su_applyEntityHead();
      su_loadList();
    }
  }

  function su_applyEntityHead() {
    const su_conf = su_entities[su_state.su_entity];
    su_dom.su_entityTitle.textContent = su_conf.su_label;
    su_dom.su_addBtn.textContent = su_conf.su_addText;
    su_dom.su_searchInput.placeholder = su_conf.su_searchPlaceholder;
    su_renderTableHead();
  }

  /* ============ 弹窗：新增 / 编辑 ============ */
  function su_findItem(su_id) {
    return su_state.su_items.find(function (su_item) {
      return Number(su_item.su_id) === Number(su_id);
    }) || null;
  }

  async function su_openModal(su_action, su_id) {
    const su_conf = su_entities[su_state.su_entity];
    const su_item = su_action === 'update' ? su_findItem(su_id) : null;
    if (su_action === 'update' && !su_item) {
      su_showListMsg('未找到该记录，请刷新后重试', 'error');
      return;
    }
    // works 表单的分类下拉需要分类选项
    if (su_state.su_entity === 'works' && !su_categoryOptions.length) {
      await su_loadCategoryOptions();
    }
    su_modalAction = su_action;
    su_modalId = su_action === 'update' ? su_id : null;
    su_dom.su_modalTitle.textContent = (su_action === 'add' ? '新增' : '编辑') + su_conf.su_noun;
    su_renderFormFields(su_item);
    su_clearFormMsg();
    su_dom.su_saveBtn.disabled = false;
    su_dom.su_saveBtn.textContent = '保 存';
    su_dom.su_modalMask.hidden = false;
  }

  function su_closeModal() {
    su_dom.su_modalMask.hidden = true;
  }

  function su_renderFormFields(su_item) {
    const su_fields = su_entities[su_state.su_entity].su_formFields;
    let su_html = '';
    su_fields.forEach(function (su_f) {
      const su_raw = su_item ? su_item[su_f.su_name] : undefined;
      const su_val = su_raw === null || su_raw === undefined
        ? (su_f.su_default !== undefined ? su_f.su_default : '')
        : su_raw;
      const su_inputId = 'su_f_' + su_f.su_name;
      const su_errId = 'su_fe_' + su_f.su_name;
      su_html += '<div class="su_field">';
      if (su_f.su_type === 'checkbox') {
        su_html += '<label class="su_field-label su_field-label--check">'
          + '<input type="checkbox" id="' + su_inputId + '" name="' + su_f.su_name + '"'
          + (su_val ? ' checked' : '') + '> ' + su_escape(su_f.su_label) + '</label>';
      } else {
        su_html += '<label class="su_field-label" for="' + su_inputId + '">'
          + su_escape(su_f.su_label) + (su_f.su_required ? ' <span class="su_field-req">*</span>' : '')
          + '</label>';
        if (su_f.su_type === 'select') {
          su_html += '<select class="su_field-input" id="' + su_inputId + '" name="' + su_f.su_name + '">'
            + '<option value="">请选择分类</option>';
          su_categoryOptions.forEach(function (su_c) {
            su_html += '<option value="' + su_escape(su_c.su_id) + '"'
              + (String(su_val) === String(su_c.su_id) ? ' selected' : '') + '>'
              + su_escape(su_c.su_name) + '</option>';
          });
          su_html += '</select>';
        } else if (su_f.su_type === 'textarea') {
          su_html += '<textarea class="su_field-input su_field-input--area" id="' + su_inputId
            + '" name="' + su_f.su_name + '" rows="3" placeholder="'
            + su_escape(su_f.su_placeholder || '') + '">'
            + su_escape(su_val) + '</textarea>';
        } else {
          su_html += '<input class="su_field-input" type="' + su_f.su_type + '" id="' + su_inputId
            + '" name="' + su_f.su_name + '" value="' + su_escape(su_val) + '" placeholder="'
            + su_escape(su_f.su_placeholder || '') + '">';
        }
      }
      su_html += '<p class="su_field-error" id="' + su_errId + '"></p></div>';
    });
    su_dom.su_formFields.innerHTML = su_html;
  }

  function su_validateForm() {
    let su_ok = true;
    su_entities[su_state.su_entity].su_formFields.forEach(function (su_f) {
      const su_errEl = document.getElementById('su_fe_' + su_f.su_name);
      const su_input = document.getElementById('su_f_' + su_f.su_name);
      if (!su_errEl || !su_input) return;
      let su_msg = '';
      if (su_f.su_type === 'checkbox') {
        su_errEl.textContent = '';
        return;
      }
      const su_value = String(su_input.value || '').trim();
      if (su_f.su_required && !su_value) {
        su_msg = (su_f.su_type === 'select' ? '请选择' : '请输入') + su_f.su_label.replace(/（.*）$/, '');
      } else if (su_f.su_email && su_value && su_value.indexOf('@') < 0) {
        su_msg = su_f.su_label.replace(/（.*）$/, '') + '格式不正确（需包含 @）';
      } else if (su_f.su_type === 'number' && su_value && isNaN(Number(su_value))) {
        su_msg = su_f.su_label.replace(/（.*）$/, '') + '需为数字';
      }
      su_errEl.textContent = su_msg;
      if (su_msg) su_ok = false;
    });
    return su_ok;
  }

  function su_buildData(su_entity) {
    const su_form = su_dom.su_entityForm;
    if (su_entity === 'works') {
      const su_catVal = su_form.su_category_id.value;
      return {
        su_title: su_form.su_title.value.trim(),
        su_category_id: su_catVal === '' ? null : Number(su_catVal),
        su_dynasty: su_form.su_dynasty.value.trim(),
        su_author: su_form.su_author.value.trim(),
        su_description: su_form.su_description.value.trim(),
        su_background: su_form.su_background.value.trim() || null,
        su_image: su_form.su_image.value.trim(),
        su_width_mm: su_form.su_width_mm.value.trim() === '' ? null : Number(su_form.su_width_mm.value),
        su_height_mm: su_form.su_height_mm.value.trim() === '' ? null : Number(su_form.su_height_mm.value),
        su_collection: su_form.su_collection.value.trim() || null
      };
    }
    if (su_entity === 'categories') {
      return {
        su_name: su_form.su_name.value.trim(),
        su_icon: su_form.su_icon.value.trim() || null,
        su_sort: su_form.su_sort.value.trim() === '' ? 0 : Number(su_form.su_sort.value)
      };
    }
    if (su_entity === 'users') {
      const su_pwd = su_form.su_password.value.trim();
      const su_data = {
        su_username: su_form.su_username.value.trim(),
        su_email: su_form.su_email.value.trim() || null,
        su_avatar: su_form.su_avatar.value.trim() || null
      };
      // 新增：留空传空串，由服务端使用默认密码 su123456；编辑：留空不传（不修改密码）
      if (su_modalAction === 'add' || su_pwd) {
        su_data.su_password = su_pwd;
      }
      return su_data;
    }
    return {
      su_title: su_form.su_title.value.trim(),
      su_summary: su_form.su_summary.value.trim(),
      su_category: su_form.su_category.value.trim(),
      su_author: su_form.su_author.value.trim(),
      su_cover_image: su_form.su_cover_image.value.trim(),
      su_is_top: su_form.su_is_top.checked
    };
  }

  async function su_submitForm() {
    if (!su_validateForm()) return;
    const su_entity = su_state.su_entity;
    const su_data = su_buildData(su_entity);
    if (su_modalAction === 'update') {
      su_data.su_id = Number(su_modalId);
    }

    su_dom.su_saveBtn.disabled = true;
    su_dom.su_saveBtn.textContent = '保存中…';

    const su_res = await su_callAdminRpc(su_entity, su_modalAction, su_data);
    su_dom.su_saveBtn.disabled = false;
    su_dom.su_saveBtn.textContent = '保 存';

    if (su_res.code === 401) return;
    if (su_res.code !== 0) {
      su_showFormMsg(su_res.message || '保存失败，请稍后重试', 'error');
      return;
    }
    su_closeModal();
    su_loadList();
    su_showListMsg('保存成功', 'ok');
  }

  /* ============ 删除 ============ */
  async function su_deleteRow(su_id) {
    const su_conf = su_entities[su_state.su_entity];
    if (!window.confirm('确认删除该' + su_conf.su_noun + '记录吗？删除后不可恢复。')) return;

    const su_res = await su_callAdminRpc(su_state.su_entity, 'delete', { su_id: Number(su_id) });
    if (su_res.code === 401) return;
    if (su_res.code !== 0) {
      let su_msg = su_res.message || '删除失败';
      if (su_state.su_entity === 'categories' && su_res.code === 409) {
        su_msg = '该分类下仍有作品';
      }
      su_showListMsg(su_msg, 'error');
      return;
    }
    su_loadList();
    su_showListMsg('删除成功', 'ok');
  }

  /* ============ 事件绑定 ============ */
  su_dom.su_userName.textContent = su_loginInfo.su_username || su_loginInfo.su_email || '管理员';

  su_dom.su_logoutBtn.addEventListener('click', function () {
    localStorage.removeItem('su_login_user');
    window.location.replace('login.html');
  });

  su_dom.su_sideBtns.forEach(function (su_btn) {
    su_btn.addEventListener('click', function () {
      su_switchView(su_btn.getAttribute('data-view'));
    });
  });

  // 搜索防抖 350ms
  su_dom.su_searchInput.addEventListener('input', function () {
    clearTimeout(su_searchTimer);
    su_searchTimer = setTimeout(function () {
      su_state.su_kw = su_dom.su_searchInput.value.trim();
      su_state.su_page = 1;
      su_loadList();
    }, su_DEBOUNCE_MS);
  });

  su_dom.su_pager.addEventListener('click', function (su_e) {
    const su_btn = su_e.target.closest('button');
    if (!su_btn || su_btn.disabled) return;
    const su_target = su_btn.getAttribute('data-page');
    if (su_target === 'prev') {
      su_state.su_page = Math.max(1, su_state.su_page - 1);
    } else if (su_target === 'next') {
      su_state.su_page = su_state.su_page + 1;
    } else {
      su_state.su_page = Number(su_target);
    }
    su_loadList();
  });

  su_dom.su_tableBody.addEventListener('click', function (su_e) {
    const su_btn = su_e.target.closest('button');
    if (!su_btn) return;
    const su_id = su_btn.getAttribute('data-id');
    if (su_btn.classList.contains('su_row-btn--edit')) {
      su_openModal('update', su_id);
    } else if (su_btn.classList.contains('su_row-btn--del')) {
      su_deleteRow(su_id);
    }
  });

  su_dom.su_addBtn.addEventListener('click', function () {
    su_openModal('add', null);
  });

  su_dom.su_modalClose.addEventListener('click', su_closeModal);
  su_dom.su_cancelBtn.addEventListener('click', su_closeModal);
  su_dom.su_modalMask.addEventListener('click', function (su_e) {
    if (su_e.target === su_dom.su_modalMask) su_closeModal();
  });

  su_dom.su_entityForm.addEventListener('submit', function (su_e) {
    su_e.preventDefault();
    su_submitForm();
  });

  /* ============ 初始化 ============ */
  su_loadCategoryOptions();
  su_loadStats();
})();
