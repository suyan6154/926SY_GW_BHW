/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 作品详情页：
 * 1. 从 URL 参数读取作品 id，查询 su_works（含 su_categories 分类名）展示详情；
 * 2. 同分类相关推荐（neq 当前 id，limit 4）；
 * 3. 收藏状态存 localStorage（键 su_favorites）；
 * 4. canvas 实现 2 倍局部放大镜（mousemove 触发）；
 * 5. 骨架屏加载、错误提示与返回链接。
 */
(function su_initArtDetail() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_FAV_KEY = 'su_favorites';
  const su_LENS = 180; // 放大镜直径（px）
  const su_ZOOM = 2; // 放大倍数

  let su_work = null;
  let su_imageReady = false;

  const su_dom = {
    su_loading: document.getElementById('su_loading'),
    su_error: document.getElementById('su_error'),
    su_errorText: document.getElementById('su_errorText'),
    su_detail: document.getElementById('su_detail'),
    su_stage: document.getElementById('su_stage'),
    su_mainImage: document.getElementById('su_mainImage'),
    su_magnifier: document.getElementById('su_magnifier'),
    su_stageHint: document.querySelector('#su_stage .su_stage-hint span'),
    su_infoTitle: document.getElementById('su_infoTitle'),
    su_tagDynasty: document.querySelector('#su_tagDynasty span'),
    su_tagCategory: document.querySelector('#su_tagCategory span'),
    su_tagCollection: document.querySelector('#su_tagCollection span'),
    su_metaAuthor: document.getElementById('su_metaAuthor'),
    su_metaSize: document.getElementById('su_metaSize'),
    su_metaCollection: document.getElementById('su_metaCollection'),
    su_metaViews: document.getElementById('su_metaViews'),
    su_favButton: document.getElementById('su_favButton'),
    su_favIcon: document.getElementById('su_favIcon'),
    su_favText: document.getElementById('su_favText'),
    su_textDescription: document.getElementById('su_textDescription'),
    su_textBackground: document.getElementById('su_textBackground'),
    su_relatedGrid: document.getElementById('su_relatedGrid')
  };

  /** 显示错误提示（隐藏骨架屏与详情） */
  function su_showError(su_message) {
    su_dom.su_errorText.textContent = su_message;
    su_dom.su_loading.hidden = true;
    su_dom.su_detail.hidden = true;
    su_dom.su_error.hidden = false;
  }

  /** 浏览量格式化：过万显示“x.x 万” */
  function su_formatViews(su_value) {
    const su_number = Number(su_value) || 0;
    return su_number >= 10000 ? (su_number / 10000).toFixed(1) + ' 万' : String(su_number);
  }

  /** 尺寸格式化：宽 × 高 mm */
  function su_formatSize(su_item) {
    if (su_item.su_width_mm && su_item.su_height_mm) {
      return su_item.su_width_mm + ' × ' + su_item.su_height_mm + ' mm（宽 × 高）';
    }
    return '尺寸不详';
  }

  /* ================= 收藏（localStorage） ================= */

  /** 读取收藏列表，异常或格式错误时返回空数组 */
  function su_readFavorites() {
    try {
      const su_raw = window.localStorage.getItem(su_FAV_KEY);
      if (!su_raw) return [];
      const su_parsed = JSON.parse(su_raw);
      if (!Array.isArray(su_parsed)) return [];
      return su_parsed.map(Number).filter(function (su_value) {
        return Number.isInteger(su_value);
      });
    } catch (su_err) {
      console.error('解析收藏数据失败：', su_err);
      return [];
    }
  }

  /** 保存收藏列表 */
  function su_writeFavorites(su_list) {
    try {
      window.localStorage.setItem(su_FAV_KEY, JSON.stringify(su_list));
      console.log('收藏列表已更新：', su_list);
    } catch (su_err) {
      console.error('保存收藏数据失败：', su_err);
    }
  }

  function su_isFavorite(su_id) {
    return su_readFavorites().indexOf(su_id) >= 0;
  }

  /** 按收藏状态渲染按钮外观 */
  function su_renderFavorite() {
    if (!su_work) return;
    const su_active = su_isFavorite(su_work.su_id);
    su_dom.su_favButton.classList.toggle('su_fav-button--active', su_active);
    su_dom.su_favButton.setAttribute('aria-pressed', su_active ? 'true' : 'false');
    su_dom.su_favIcon.className = su_active ? 'fa-solid fa-heart' : 'fa-regular fa-heart';
    su_dom.su_favText.textContent = su_active ? '已收藏' : '加入收藏';
  }

  /** 切换收藏状态 */
  function su_toggleFavorite() {
    if (!su_work) return;
    const su_list = su_readFavorites();
    const su_index = su_list.indexOf(su_work.su_id);
    if (su_index >= 0) {
      su_list.splice(su_index, 1);
    } else {
      su_list.push(su_work.su_id);
    }
    su_writeFavorites(su_list);
    su_renderFavorite();
  }

  /* ================= 详情渲染 ================= */

  function su_renderWork(su_item) {
    const su_categoryName = su_item.su_categories && su_item.su_categories.su_name
      ? su_item.su_categories.su_name
      : '未分类';

    document.title = su_item.su_title + ' - 中华珍宝馆';
    su_dom.su_infoTitle.textContent = su_item.su_title;
    su_dom.su_tagDynasty.textContent = su_item.su_dynasty || '朝代不详';
    su_dom.su_tagCategory.textContent = su_categoryName;
    su_dom.su_tagCollection.textContent = su_item.su_collection || '馆藏不详';
    su_dom.su_metaAuthor.textContent = su_item.su_author || '佚名';
    su_dom.su_metaSize.textContent = su_formatSize(su_item);
    su_dom.su_metaCollection.textContent = su_item.su_collection || '不详';
    su_dom.su_metaViews.textContent = su_formatViews(su_item.su_view_count) + ' 次浏览';
    su_dom.su_textDescription.textContent = su_item.su_description || '暂无简介。';
    su_dom.su_textBackground.textContent = su_item.su_background || '暂无创作背景资料。';

    su_imageReady = false;
    su_dom.su_mainImage.src = su_item.su_image || '';
    su_dom.su_mainImage.alt = su_item.su_title;
    if (su_dom.su_mainImage.complete && su_dom.su_mainImage.naturalWidth > 0) {
      su_imageReady = true;
    }

    su_renderFavorite();
    su_dom.su_loading.hidden = true;
    su_dom.su_detail.hidden = false;
  }

  /* ================= 相关推荐 ================= */

  function su_renderRelated(su_list) {
    su_dom.su_relatedGrid.innerHTML = '';

    if (!su_list || su_list.length === 0) {
      const su_tip = document.createElement('p');
      su_tip.className = 'su_related-empty';
      su_tip.textContent = '该分类下暂无其他作品。';
      su_dom.su_relatedGrid.appendChild(su_tip);
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_list.forEach(function (su_item) {
      const su_card = document.createElement('a');
      su_card.className = 'su_related-card';
      su_card.href = 'art-detail.html?id=' + su_item.su_id;

      const su_thumb = document.createElement('div');
      su_thumb.className = 'su_related-thumb';
      const su_image = document.createElement('img');
      su_image.src = su_item.su_image || '';
      su_image.alt = su_item.su_title;
      su_image.loading = 'lazy';
      su_image.addEventListener('error', function () {
        console.error('相关推荐图片加载失败：', su_item.su_image);
        su_image.remove();
      });
      su_thumb.appendChild(su_image);

      const su_body = document.createElement('div');
      su_body.className = 'su_related-body';
      const su_name = document.createElement('strong');
      su_name.className = 'su_related-name';
      su_name.textContent = su_item.su_title;
      const su_meta = document.createElement('span');
      su_meta.className = 'su_related-meta';
      su_meta.textContent = (su_item.su_dynasty || '朝代不详') + ' · ' + (su_item.su_author || '佚名')
        + ' · ' + su_formatViews(su_item.su_view_count) + ' 次浏览';
      su_body.appendChild(su_name);
      su_body.appendChild(su_meta);

      su_card.appendChild(su_thumb);
      su_card.appendChild(su_body);
      su_fragment.appendChild(su_card);
    });
    su_dom.su_relatedGrid.appendChild(su_fragment);
  }

  async function su_loadRelated() {
    const su_result = await su_client
      .from('su_works')
      .select('su_id, su_title, su_image, su_dynasty, su_author, su_view_count')
      .eq('su_category_id', su_work.su_category_id)
      .neq('su_id', su_work.su_id)
      .limit(4);

    console.log('相关推荐接口返回：', su_result);

    if (su_result.error) {
      console.error('查询相关推荐失败：', su_result.error);
      su_dom.su_relatedGrid.innerHTML = '';
      const su_tip = document.createElement('p');
      su_tip.className = 'su_related-empty';
      su_tip.textContent = '相关推荐加载失败，请稍后刷新重试。';
      su_dom.su_relatedGrid.appendChild(su_tip);
      return;
    }

    su_renderRelated(su_result.data);
  }

  /* ================= canvas 放大镜（2 倍） ================= */

  /** 在放大镜中绘制鼠标位置附近的 2 倍局部图像 */
  function su_drawMagnifier(su_offsetX, su_offsetY) {
    const su_img = su_dom.su_mainImage;
    if (!su_imageReady || !su_img.naturalWidth) return;

    const su_stageW = su_dom.su_stage.clientWidth;
    const su_stageH = su_dom.su_stage.clientHeight;
    const su_displayW = su_img.clientWidth || su_stageW;
    const su_displayH = su_img.clientHeight || su_stageH;
    const su_scaleX = su_img.naturalWidth / su_displayW;
    const su_scaleY = su_img.naturalHeight / su_displayH;

    // 放大 2 倍：放大镜内 1px 对应画面上 0.5px，即源区域宽为 LENS/2 的画面像素
    const su_regionW = (su_LENS / su_ZOOM) * su_scaleX;
    const su_regionH = (su_LENS / su_ZOOM) * su_scaleY;

    const su_sourceX = Math.min(
      Math.max(su_offsetX * su_scaleX - su_regionW / 2, 0),
      Math.max(su_img.naturalWidth - su_regionW, 0)
    );
    const su_sourceY = Math.min(
      Math.max(su_offsetY * su_scaleY - su_regionH / 2, 0),
      Math.max(su_img.naturalHeight - su_regionH, 0)
    );

    const su_ctx = su_dom.su_magnifier.getContext('2d');
    su_ctx.clearRect(0, 0, su_LENS, su_LENS);
    su_ctx.drawImage(su_img, su_sourceX, su_sourceY, su_regionW, su_regionH, 0, 0, su_LENS, su_LENS);

    // 放大镜跟随鼠标，但不超出画面范围
    const su_lensX = Math.min(Math.max(su_offsetX - su_LENS / 2, 0), su_stageW - su_LENS);
    const su_lensY = Math.min(Math.max(su_offsetY - su_LENS / 2, 0), su_stageH - su_LENS);
    su_dom.su_magnifier.style.transform = 'translate(' + su_lensX + 'px, ' + su_lensY + 'px)';
  }

  function su_setupMagnifier() {
    su_dom.su_stage.addEventListener('mousemove', function (su_event) {
      if (!su_imageReady) return;
      su_dom.su_magnifier.hidden = false;
      su_dom.su_stage.classList.add('su_stage--zooming');
      const su_rect = su_dom.su_stage.getBoundingClientRect();
      su_drawMagnifier(su_event.clientX - su_rect.left, su_event.clientY - su_rect.top);
    });

    su_dom.su_stage.addEventListener('mouseleave', function () {
      su_dom.su_magnifier.hidden = true;
      su_dom.su_stage.classList.remove('su_stage--zooming');
    });
  }

  /* ================= 主图加载监听 ================= */

  su_dom.su_mainImage.addEventListener('load', function () {
    su_imageReady = true;
  });

  su_dom.su_mainImage.addEventListener('error', function () {
    su_imageReady = false;
    console.error('作品大图加载失败：', su_dom.su_mainImage.src);
    su_dom.su_stageHint.textContent = '图片加载失败，请稍后重试';
  });

  /* ================= 详情加载 ================= */

  async function su_loadWork() {
    const su_idParam = new URLSearchParams(window.location.search).get('id');
    const su_id = Number(su_idParam);

    if (!su_idParam || !Number.isInteger(su_id) || su_id <= 0) {
      console.error('无效的作品 id 参数：', su_idParam);
      su_showError('页面地址缺少有效的作品 id 参数（例如 art-detail.html?id=1），请从珍宝馆列表重新进入。');
      return;
    }

    const su_result = await su_client
      .from('su_works')
      .select('*, su_categories(su_name)')
      .eq('su_id', su_id)
      .maybeSingle();

    console.log('作品详情接口返回：', su_result);

    if (su_result.error) {
      console.error('查询作品详情失败：', su_result.error);
      su_showError('加载作品详情失败：' + su_result.error.message);
      return;
    }

    if (!su_result.data) {
      su_showError('没有找到 id 为 ' + su_id + ' 的作品，它可能已被移除，请返回珍宝馆浏览其他作品。');
      return;
    }

    su_work = su_result.data;
    su_renderWork(su_work);
    su_loadRelated();
  }

  su_dom.su_favButton.addEventListener('click', su_toggleFavorite);
  su_setupMagnifier();
  su_loadWork();
})();
