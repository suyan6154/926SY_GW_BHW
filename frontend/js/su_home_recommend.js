/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 首页“珍品推荐”区（轮播图）：
 * 1. 查询 su_works 中 su_is_recommended = true 的作品（join su_categories 取分类名，按 su_id 升序）；
 * 2. 轮播图：track translateX + 0.5s ease 过渡，克隆首尾 slide 实现无缝循环；
 *    自动播放约 4 秒，悬停暂停 / 移出恢复，左右箭头手动切换，底部指示点点击跳转（当前高亮）；
 * 3. 骨架屏 / 空态提示卡 / 失败提示；封面图 error 兜底；整卡链接 art-detail.html?id=x。
 */
(function su_initRecommend() {
  const su_recViewport = document.getElementById('su_recViewport');
  const su_recTrack = document.getElementById('su_recTrack');
  const su_recPrev = document.getElementById('su_recPrev');
  const su_recNext = document.getElementById('su_recNext');
  const su_recDots = document.getElementById('su_recDots');
  const su_recEmpty = document.getElementById('su_recEmpty');
  const su_recError = document.getElementById('su_recError');
  const su_recCount = document.getElementById('su_recCount');

  const su_autoInterval = 4000; // 自动播放间隔（毫秒）
  const su_slideDuration = 500; // 与 CSS 过渡时长保持一致

  if (!su_recViewport || !su_recTrack) {
    return;
  }

  if (!window.supabase || !window.su_config) {
    console.error('[su_home] supabase 未加载，无法获取今日推荐');
    su_showError();
    return;
  }

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  // 轮播状态：su_index 为逻辑下标（过渡中可能临时为 -1 或 su_total，落到克隆 slide 上）
  let su_total = 0;
  let su_index = 0;
  let su_isMoving = false;
  let su_autoTimer = null;
  let su_moveTimer = null;
  const su_prefersReducedMotion = window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** 渲染加载骨架（单屏骨架 slide） */
  function su_renderSkeleton() {
    const su_slide = document.createElement('div');
    su_slide.className = 'su_rec-slide su_rec-slide--skeleton';

    const su_media = document.createElement('div');
    su_media.className = 'su_rec-skeleton__cover';

    const su_body = document.createElement('div');
    su_body.className = 'su_rec-skeleton__body';
    const su_lineTitle = document.createElement('div');
    su_lineTitle.className = 'su_rec-skeleton__line su_rec-skeleton__line--title';
    const su_line = document.createElement('div');
    su_line.className = 'su_rec-skeleton__line';
    const su_lineShort = document.createElement('div');
    su_lineShort.className = 'su_rec-skeleton__line su_rec-skeleton__line--short';
    su_body.append(su_lineTitle, su_line, su_lineShort);

    su_slide.append(su_media, su_body);
    su_recTrack.innerHTML = '';
    su_recTrack.appendChild(su_slide);
  }

  /** 展示失败提示 */
  function su_showError() {
    su_recTrack.innerHTML = '';
    su_recViewport.hidden = true;
    if (su_recDots) su_recDots.hidden = true;
    if (su_recError) su_recError.hidden = false;
  }

  /** 展示空态提示卡 */
  function su_showEmpty() {
    su_recTrack.innerHTML = '';
    su_recViewport.hidden = true;
    if (su_recDots) su_recDots.hidden = true;
    if (su_recEmpty) su_recEmpty.hidden = false;
  }

  /** 取分类名（join 结果可能为对象或数组） */
  function su_getCategoryName(su_work) {
    const su_cat = su_work.su_categories;
    if (!su_cat) {
      return '';
    }
    if (Array.isArray(su_cat)) {
      return (su_cat[0] && su_cat[0].su_name) || '';
    }
    return su_cat.su_name || '';
  }

  /** 封面图加载失败兜底 */
  function su_bindCoverFallback(su_img) {
    su_img.addEventListener('error', function () {
      console.error('[su_home] 推荐封面图加载失败：', su_img.src);
      const su_cover = su_img.parentElement;
      if (!su_cover) {
        return;
      }
      su_img.remove();
      su_cover.classList.add('su_rec-cover--empty');
      const su_icon = document.createElement('i');
      su_icon.className = 'fa-regular fa-image';
      su_icon.setAttribute('aria-hidden', 'true');
      su_cover.appendChild(su_icon);
    });
  }

  /** 构建单个 slide（左侧大封面 + 右侧信息，整卡链接详情页） */
  function su_buildSlide(su_work) {
    const su_slide = document.createElement('a');
    su_slide.className = 'su_rec-slide';
    su_slide.href = 'art-detail.html?id=' + su_work.su_id;

    // 左侧大封面
    const su_media = document.createElement('div');
    su_media.className = 'su_rec-media';

    const su_cover = document.createElement('div');
    su_cover.className = 'su_rec-cover';

    const su_img = document.createElement('img');
    su_img.src = su_work.su_image || '';
    su_img.alt = su_work.su_title;
    su_img.loading = 'lazy';
    su_cover.appendChild(su_img);

    const su_badge = document.createElement('span');
    su_badge.className = 'su_rec-badge';
    su_badge.textContent = '今日推荐';
    su_cover.appendChild(su_badge);
    su_media.appendChild(su_cover);

    // 右侧信息
    const su_body = document.createElement('div');
    su_body.className = 'su_rec-body';

    const su_kicker = document.createElement('p');
    su_kicker.className = 'su_rec-kicker';
    su_kicker.textContent = (su_work.su_dynasty || '朝代不详') + ' · '
      + (su_getCategoryName(su_work) || '未分类');

    const su_title = document.createElement('h3');
    su_title.className = 'su_rec-title';
    su_title.textContent = su_work.su_title;

    const su_author = document.createElement('p');
    su_author.className = 'su_rec-meta';
    su_author.textContent = '作者：' + (su_work.su_author || '佚名');

    const su_collection = document.createElement('p');
    su_collection.className = 'su_rec-collection';
    const su_pin = document.createElement('i');
    su_pin.className = 'fa-solid fa-location-dot';
    su_pin.setAttribute('aria-hidden', 'true');
    su_collection.appendChild(su_pin);
    su_collection.appendChild(document.createTextNode(su_work.su_collection || '馆藏不详'));

    const su_btn = document.createElement('span');
    su_btn.className = 'su_rec-btn';
    const su_btnText = document.createElement('span');
    su_btnText.textContent = '查看详情';
    const su_btnIcon = document.createElement('i');
    su_btnIcon.className = 'fa-solid fa-arrow-right';
    su_btnIcon.setAttribute('aria-hidden', 'true');
    su_btn.append(su_btnText, su_btnIcon);

    su_body.append(su_kicker, su_title, su_author, su_collection, su_btn);
    su_slide.append(su_media, su_body);
    return su_slide;
  }

  /** 设置 track 位移（su_animate 为 false 时跳过过渡，用于克隆边界复位） */
  function su_setPosition(su_animate) {
    if (su_animate === false) {
      su_recTrack.classList.add('su_rec-track--no-transition');
    }
    su_recTrack.style.transform = 'translateX(' + (-(su_index + 1) * 100) + '%)';
    if (su_animate === false) {
      void su_recTrack.offsetWidth; // 强制回流，保证下一次过渡生效
      su_recTrack.classList.remove('su_rec-track--no-transition');
    }
    su_updateDots();
  }

  /** 过渡结束：解除过渡锁并处理克隆边界复位（无缝循环） */
  function su_settle() {
    window.clearTimeout(su_moveTimer);
    su_moveTimer = null;
    su_isMoving = false;
    if (su_total && su_index === -1) {
      su_index = su_total - 1;
      su_setPosition(false);
    } else if (su_total && su_index === su_total) {
      su_index = 0;
      su_setPosition(false);
    }
  }

  su_recTrack.addEventListener('transitionend', function (su_evt) {
    if (su_evt.target === su_recTrack && su_evt.propertyName === 'transform') {
      su_settle();
    }
  });

  /** 切换到指定 slide（带过渡锁，防止连点错位） */
  function su_goTo(su_target) {
    if (su_isMoving || !su_total) {
      return;
    }
    su_isMoving = true;
    su_index = su_target;
    su_setPosition(true);
    // 兜底：transitionend 未触发时（动画被禁用/打断）也能复位
    su_moveTimer = window.setTimeout(su_settle, su_slideDuration + 80);
  }

  /** 渲染底部指示点 */
  function su_renderDots() {
    if (!su_recDots) {
      return;
    }
    su_recDots.innerHTML = '';
    if (su_total <= 1) {
      su_recDots.hidden = true;
      return;
    }
    su_recDots.hidden = false;
    for (let su_i = 0; su_i < su_total; su_i++) {
      const su_dot = document.createElement('button');
      su_dot.type = 'button';
      su_dot.className = 'su_rec-dot';
      su_dot.setAttribute('aria-label', '跳转到第 ' + (su_i + 1) + ' 个推荐珍品');
      su_dot.addEventListener('click', function () {
        su_restartAuto();
        su_goTo(su_i);
      });
      su_recDots.appendChild(su_dot);
    }
    su_updateDots();
  }

  /** 同步指示点高亮 */
  function su_updateDots() {
    if (!su_recDots || su_total <= 1) {
      return;
    }
    const su_active = ((su_index % su_total) + su_total) % su_total;
    Array.prototype.forEach.call(su_recDots.children, function (su_dot, su_i) {
      su_dot.classList.toggle('su_rec-dot--active', su_i === su_active);
    });
  }

  /** 启动自动播放（约 4 秒切换，循环） */
  function su_startAuto() {
    if (su_total <= 1 || su_prefersReducedMotion) {
      return;
    }
    su_stopAuto();
    su_autoTimer = window.setInterval(function () {
      su_goTo(su_index + 1);
    }, su_autoInterval);
  }

  /** 停止自动播放（悬停暂停） */
  function su_stopAuto() {
    if (su_autoTimer) {
      window.clearInterval(su_autoTimer);
      su_autoTimer = null;
    }
  }

  /** 重置自动播放计时（手动操作 / 移出后从头计时） */
  function su_restartAuto() {
    su_stopAuto();
    su_startAuto();
  }

  // 悬停暂停自动播放，移出恢复
  su_recViewport.addEventListener('mouseenter', su_stopAuto);
  su_recViewport.addEventListener('mouseleave', su_restartAuto);

  // 左右箭头手动切换
  if (su_recPrev) {
    su_recPrev.addEventListener('click', function () {
      su_restartAuto();
      su_goTo(su_index - 1);
    });
  }
  if (su_recNext) {
    su_recNext.addEventListener('click', function () {
      su_restartAuto();
      su_goTo(su_index + 1);
    });
  }

  /** 渲染轮播 slide（克隆首尾实现无缝循环） */
  function su_renderWorks(su_works) {
    su_total = su_works.length;
    su_index = 0;
    su_isMoving = false;

    const su_frag = document.createDocumentFragment();
    su_works.forEach(function (su_work) {
      su_frag.appendChild(su_buildSlide(su_work));
    });
    su_recTrack.innerHTML = '';
    su_recTrack.appendChild(su_frag);

    const su_realSlides = Array.prototype.slice.call(su_recTrack.children);
    const su_firstClone = su_realSlides[0].cloneNode(true);
    const su_lastClone = su_realSlides[su_total - 1].cloneNode(true);
    su_firstClone.classList.add('su_rec-slide--clone');
    su_lastClone.classList.add('su_rec-slide--clone');
    su_firstClone.setAttribute('aria-hidden', 'true');
    su_lastClone.setAttribute('aria-hidden', 'true');
    su_firstClone.tabIndex = -1;
    su_lastClone.tabIndex = -1;
    su_recTrack.appendChild(su_firstClone);
    su_recTrack.insertBefore(su_lastClone, su_recTrack.firstChild);

    // 克隆节点不复制事件监听，封面图兜底需在克隆后统一绑定
    Array.prototype.forEach.call(
      su_recTrack.querySelectorAll('.su_rec-cover img'),
      su_bindCoverFallback
    );

    su_renderDots();
    su_setPosition(false);
    su_startAuto();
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
      su_showEmpty();
      return;
    }

    su_renderWorks(su_works);
  }

  su_loadRecommend();
})();
