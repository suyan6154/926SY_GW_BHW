/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 智能推荐区块：
 * 1. 等待详情渲染完成（URL su_id + #su_infoTitle 非空，轮询最多 8 秒）；
 * 2. 从已渲染 DOM 读取当前作品分类名与朝代，查询 su_works（联表 su_categories(su_name)）；
 * 3. 候选 = 排除当前作品；权重排序：分类相同 > 朝代相同 > 浏览量降序，同权重内随机；
 * 4. 每批展示 4 张卡片，"换一批"继续取下一批，取尽后重新洗牌全量候选再来一轮。
 */
(function su_initRecommend() {
  const su_PAGE = 4; // 每批展示数量
  const su_WAIT_MAX = 8000; // 等待详情渲染上限（毫秒）
  const su_WAIT_STEP = 200; // 轮询间隔（毫秒）

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_dom = {
    su_grid: document.getElementById('su_rec2Grid'),
    su_button: document.getElementById('su_rec2Button'),
    su_hint: document.getElementById('su_rec2Hint')
  };

  let su_candidates = [];
  let su_pointer = 0;

  /** Fisher-Yates 洗牌：提供同权重随机与"换一批"重洗 */
  function su_shuffle(su_list) {
    for (let su_i = su_list.length - 1; su_i > 0; su_i -= 1) {
      const su_j = Math.floor(Math.random() * (su_i + 1));
      const su_tmp = su_list[su_i];
      su_list[su_i] = su_list[su_j];
      su_list[su_j] = su_tmp;
    }
    return su_list;
  }

  /** 先随机打散再稳定排序：分类相同 > 朝代相同 > 浏览量降序，平局保留随机顺序 */
  function su_sortCandidates() {
    su_shuffle(su_candidates);
    su_candidates.sort(function (su_a, su_b) {
      return (su_b.su_catMatch - su_a.su_catMatch)
        || (su_b.su_dynMatch - su_a.su_dynMatch)
        || ((su_b.su_view_count || 0) - (su_a.su_view_count || 0));
    });
    su_pointer = 0;
  }

  /** 读取当前作品上下文：URL su_id + 已渲染的分类/朝代文本 */
  function su_readContext() {
    const su_idParam = new URLSearchParams(window.location.search).get('id');
    const su_id = Number(su_idParam);
    const su_titleEl = document.getElementById('su_infoTitle');
    if (!su_idParam || !Number.isInteger(su_id) || su_id <= 0) return null;
    if (!su_titleEl || !su_titleEl.textContent.trim()) return null;

    const su_categoryEl = document.querySelector('#su_tagCategory span');
    const su_dynastyEl = document.querySelector('#su_tagDynasty span');
    return {
      su_id: su_id,
      su_category: su_categoryEl ? su_categoryEl.textContent.trim() : '',
      su_dynasty: su_dynastyEl ? su_dynastyEl.textContent.trim() : ''
    };
  }

  /** 轮询等待详情渲染完成，最多 8 秒 */
  function su_waitContext() {
    return new Promise(function (su_resolve) {
      const su_startedAt = Date.now();
      const su_timer = window.setInterval(function () {
        const su_context = su_readContext();
        if (su_context) {
          window.clearInterval(su_timer);
          su_resolve(su_context);
          return;
        }
        if (Date.now() - su_startedAt >= su_WAIT_MAX) {
          window.clearInterval(su_timer);
          su_resolve(null);
        }
      }, su_WAIT_STEP);
    });
  }

  /** 拉取候选作品（排除当前 id）并计算匹配权重 */
  async function su_loadCandidates(su_context) {
    const su_result = await su_client
      .from('su_works')
      .select('su_id, su_title, su_dynasty, su_author, su_image, su_category_id, su_view_count, su_categories(su_name)')
      .neq('su_id', su_context.su_id);

    console.log('智能推荐接口返回：', su_result);

    if (su_result.error) {
      console.error('查询智能推荐候选失败：', su_result.error);
      throw su_result.error;
    }

    su_candidates = (su_result.data || []).map(function (su_item) {
      const su_catName = su_item.su_categories && su_item.su_categories.su_name
        ? su_item.su_categories.su_name
        : '';
      return {
        su_id: su_item.su_id,
        su_title: su_item.su_title,
        su_dynasty: su_item.su_dynasty,
        su_author: su_item.su_author,
        su_image: su_item.su_image,
        su_view_count: su_item.su_view_count,
        su_catMatch: !!su_catName && su_catName === su_context.su_category,
        su_dynMatch: !!su_item.su_dynasty && su_item.su_dynasty === su_context.su_dynasty
      };
    });

    console.log('智能推荐候选数量：', su_candidates.length);
  }

  /** 显示行内提示并停用"换一批" */
  function su_showHint(su_message) {
    su_dom.su_grid.innerHTML = '';
    su_dom.su_hint.textContent = su_message;
    su_dom.su_hint.hidden = false;
    su_dom.su_button.disabled = true;
  }

  /** 渲染一批推荐卡片 */
  function su_renderBatch(su_batch) {
    su_dom.su_grid.innerHTML = '';
    const su_fragment = document.createDocumentFragment();

    su_batch.forEach(function (su_item) {
      const su_card = document.createElement('a');
      su_card.className = 'su_rec2-card';
      su_card.href = 'art-detail.html?id=' + su_item.su_id;

      const su_thumb = document.createElement('span');
      su_thumb.className = 'su_rec2-thumb';
      const su_image = document.createElement('img');
      su_image.src = su_item.su_image || '';
      su_image.alt = su_item.su_title || '推荐作品';
      su_image.loading = 'lazy';
      su_image.addEventListener('error', function () {
        console.error('智能推荐图片加载失败：', su_item.su_image);
        su_image.remove();
      });
      su_thumb.appendChild(su_image);

      const su_name = document.createElement('strong');
      su_name.className = 'su_rec2-name';
      su_name.textContent = su_item.su_title || '未命名作品';

      const su_meta = document.createElement('span');
      su_meta.className = 'su_rec2-meta';
      su_meta.textContent = (su_item.su_dynasty || '朝代不详') + ' · ' + (su_item.su_author || '佚名');

      su_card.appendChild(su_thumb);
      su_card.appendChild(su_name);
      su_card.appendChild(su_meta);
      su_fragment.appendChild(su_card);
    });

    su_dom.su_grid.appendChild(su_fragment);
  }

  /** 取下一批：顺序取批；剩余不足一批时重新洗牌全量候选再来一轮 */
  function su_nextBatch() {
    if (su_candidates.length <= su_PAGE) {
      return su_shuffle(su_candidates.slice());
    }
    if (su_candidates.length - su_pointer < su_PAGE) {
      su_sortCandidates();
    }
    const su_batch = su_candidates.slice(su_pointer, su_pointer + su_PAGE);
    su_pointer += su_PAGE;
    return su_batch;
  }

  function su_showBatch() {
    su_dom.su_hint.hidden = true;
    su_renderBatch(su_nextBatch());
  }

  async function su_init() {
    su_dom.su_button.addEventListener('click', function () {
      if (!su_candidates.length) return;
      su_showBatch();
    });

    const su_context = await su_waitContext();
    if (!su_context) {
      console.error('智能推荐：等待详情渲染超时或缺少有效的作品 id');
      su_showHint('暂时无法获取当前作品信息，智能推荐不可用。');
      return;
    }

    try {
      await su_loadCandidates(su_context);
    } catch (su_err) {
      console.error('智能推荐加载失败：', su_err);
      su_showHint('智能推荐加载失败，请稍后刷新重试。');
      return;
    }

    if (!su_candidates.length) {
      su_showHint('暂无可推荐的其他作品。');
      return;
    }

    su_dom.su_button.disabled = false;
    su_showBatch();
  }

  su_init();
})();
