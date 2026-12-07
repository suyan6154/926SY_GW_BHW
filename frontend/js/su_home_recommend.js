/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 首页“今日推荐”区：
 * 1. 查询 su_works 中 su_is_recommended = true 的作品（join su_categories 取分类名）；
 * 2. 横向滚动卡片 + 左右箭头（scrollBy 平滑滚动，无自动轮播）；
 * 3. 骨架屏 / 空态 / 失败提示；封面图 error 兜底；整卡链接 art-detail.html?id=x。
 */
(function su_initRecommend() {
  const su_recTrack = document.getElementById('su_recTrack');
  const su_recPrev = document.getElementById('su_recPrev');
  const su_recNext = document.getElementById('su_recNext');
  const su_recEmpty = document.getElementById('su_recEmpty');
  const su_recError = document.getElementById('su_recError');
  const su_recCount = document.getElementById('su_recCount');

  if (!su_recTrack) {
    return;
  }

  if (!window.supabase || !window.su_config) {
    console.error('[su_home] supabase 未加载，无法获取今日推荐');
    if (su_recError) su_recError.hidden = false;
    return;
  }

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_gap = 18; // 与 .su_rec-track 的 gap 保持一致

  /** 渲染加载骨架 */
  function su_renderSkeleton() {
    const su_frag = document.createDocumentFragment();
    for (let su_i = 0; su_i < 4; su_i++) {
      const su_skeleton = document.createElement('div');
      su_skeleton.className = 'su_rec-skeleton';
      const su_cover = document.createElement('div');
      su_cover.className = 'su_rec-skeleton__cover';
      const su_line = document.createElement('div');
      su_line.className = 'su_rec-skeleton__line';
      const su_lineShort = document.createElement('div');
      su_lineShort.className = 'su_rec-skeleton__line su_rec-skeleton__line--short';
      su_skeleton.append(su_cover, su_line, su_lineShort);
      su_frag.appendChild(su_skeleton);
    }
    su_recTrack.innerHTML = '';
    su_recTrack.appendChild(su_frag);
  }

  /** 展示失败提示 */
  function su_showError() {
    su_recTrack.innerHTML = '';
    if (su_recError) su_recError.hidden = false;
  }

  /** 封面图加载失败兜底 */
  function su_bindCoverFallback(su_img, su_cover, su_src) {
    su_img.addEventListener('error', function () {
      console.error('[su_home] 推荐封面图加载失败：', su_src);
      su_img.remove();
      su_cover.classList.add('su_rec-cover--empty');
      const su_icon = document.createElement('i');
      su_icon.className = 'fa-regular fa-image';
      su_icon.setAttribute('aria-hidden', 'true');
      su_cover.appendChild(su_icon);
    });
  }

  /** 渲染推荐卡片 */
  function su_renderWorks(su_works) {
    const su_frag = document.createDocumentFragment();
    su_works.forEach(function (su_work) {
      const su_card = document.createElement('a');
      su_card.className = 'su_rec-card';
      su_card.href = 'art-detail.html?id=' + su_work.su_id;

      const su_cover = document.createElement('div');
      su_cover.className = 'su_rec-cover';

      const su_img = document.createElement('img');
      su_img.src = su_work.su_image || '';
      su_img.alt = su_work.su_title;
      su_img.loading = 'lazy';
      su_bindCoverFallback(su_img, su_cover, su_work.su_image);
      su_cover.appendChild(su_img);

      const su_badge = document.createElement('span');
      su_badge.className = 'su_rec-badge';
      su_badge.textContent = '今日推荐';
      su_cover.appendChild(su_badge);

      const su_body = document.createElement('div');
      su_body.className = 'su_rec-body';

      const su_title = document.createElement('h3');
      su_title.className = 'su_rec-title';
      su_title.textContent = su_work.su_title;

      const su_meta = document.createElement('p');
      su_meta.className = 'su_rec-meta';
      su_meta.textContent = (su_work.su_dynasty || '朝代不详') + ' · ' + (su_work.su_author || '佚名');

      const su_collection = document.createElement('p');
      su_collection.className = 'su_rec-collection';
      const su_pin = document.createElement('i');
      su_pin.className = 'fa-solid fa-location-dot';
      su_pin.setAttribute('aria-hidden', 'true');
      su_collection.appendChild(su_pin);
      su_collection.appendChild(document.createTextNode(su_work.su_collection || '馆藏不详'));

      su_body.append(su_title, su_meta, su_collection);
      su_card.append(su_cover, su_body);
      su_frag.appendChild(su_card);
    });

    su_recTrack.innerHTML = '';
    su_recTrack.appendChild(su_frag);
  }

  /** 箭头横向平滑滚动 */
  function su_scrollTrack(su_direction) {
    const su_card = su_recTrack.querySelector('.su_rec-card');
    const su_step = su_card ? (su_card.offsetWidth + su_gap) * 2 : 280;
    su_recTrack.scrollBy({ left: su_direction * su_step, behavior: 'smooth' });
  }

  if (su_recPrev) {
    su_recPrev.addEventListener('click', function () {
      su_scrollTrack(-1);
    });
  }
  if (su_recNext) {
    su_recNext.addEventListener('click', function () {
      su_scrollTrack(1);
    });
  }

  /** 拉取推荐作品 */
  async function su_loadRecommend() {
    su_renderSkeleton();

    let su_result = null;
    try {
      su_result = await su_client
        .from('su_works')
        .select('su_id, su_title, su_dynasty, su_author, su_image, su_collection, su_categories(su_name)')
        .eq('su_is_recommended', true)
        .order('su_id', { ascending: true });
    } catch (su_err) {
      console.error('[su_home] 今日推荐加载异常：', su_err);
      su_showError();
      return;
    }

    if (su_result.error) {
      console.error('[su_home] 今日推荐查询失败：', su_result.error);
      su_showError();
      return;
    }

    const su_works = su_result.data || [];
    console.log('[su_home] 今日推荐数据：', su_works);

    if (su_recCount) {
      su_recCount.textContent = String(su_works.length);
    }

    if (!su_works.length) {
      su_recTrack.innerHTML = '';
      if (su_recEmpty) su_recEmpty.hidden = false;
      return;
    }

    su_renderWorks(su_works);
  }

  su_loadRecommend();
})();
