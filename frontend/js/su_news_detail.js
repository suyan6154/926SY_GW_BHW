/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 新闻详情页：按 URL 参数 id 读取 su_news 单条，渲染正文段落与同分类相关新闻
 */
(function su_initNewsDetailPage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_fields = 'su_id, su_title, su_summary, su_category, su_author, su_cover_image, su_is_top, su_view_count, su_published_at';

  const su_dom = {
    su_tip: document.getElementById('su_stateTip'),
    su_article: document.getElementById('su_detailArticle'),
    su_relatedSection: document.getElementById('su_relatedSection'),
    su_relatedList: document.getElementById('su_relatedList')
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

  /** 显示状态提示（可附带返回新闻列表链接） */
  function su_showTip(su_text, su_isError, su_withBackLink) {
    su_dom.su_tip.hidden = false;
    su_dom.su_tip.textContent = su_text;
    su_dom.su_tip.classList.toggle('su_state-tip--error', Boolean(su_isError));
    if (su_withBackLink) {
      const su_backLink = document.createElement('a');
      su_backLink.className = 'su_state-tip__link';
      su_backLink.href = 'news.html';
      su_backLink.textContent = '← 返回新闻列表';
      su_dom.su_tip.appendChild(document.createElement('br'));
      su_dom.su_tip.appendChild(su_backLink);
    }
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
    su_image.addEventListener('error', function () {
      su_cover.classList.add('su_cover--empty');
      su_image.remove();
    });
    su_cover.appendChild(su_image);
    return su_cover;
  }

  /** 摘要拆分为正文段落（按换行与句号切分） */
  function su_splitParagraphs(su_summary) {
    const su_sentences = String(su_summary || '')
      .split(/\n+/)
      .flatMap(function (su_part) {
        return su_part.split('。');
      })
      .map(function (su_part) {
        return su_part.trim();
      })
      .filter(Boolean)
      .map(function (su_part) {
        return /[。！？.!?；;]$/.test(su_part) ? su_part : su_part + '。';
      });
    return su_sentences.length > 0 ? su_sentences : ['暂无正文内容。'];
  }

  /** 分类标签 */
  function su_createChip(su_item) {
    const su_chip = document.createElement('span');
    su_chip.className = 'su_chip';
    su_chip.textContent = su_item.su_category;
    return su_chip;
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

  /** 渲染详情正文 */
  function su_renderDetail(su_item) {
    su_dom.su_article.innerHTML = '';
    su_dom.su_article.hidden = false;

    const su_cover = su_createCover(su_item, 'su_detail-cover');
    if (su_item.su_is_top) {
      const su_flag = document.createElement('span');
      su_flag.className = 'su_detail-flag';
      su_flag.textContent = '置顶';
      su_cover.appendChild(su_flag);
    }

    const su_head = document.createElement('div');
    su_head.className = 'su_detail-head';
    su_head.appendChild(su_createChip(su_item));

    const su_title = document.createElement('h2');
    su_title.className = 'su_detail-title';
    su_title.textContent = su_item.su_title;

    const su_body = document.createElement('div');
    su_body.className = 'su_detail-body';
    su_splitParagraphs(su_item.su_summary).forEach(function (su_text) {
      const su_paragraph = document.createElement('p');
      su_paragraph.className = 'su_detail-paragraph';
      su_paragraph.textContent = su_text;
      su_body.appendChild(su_paragraph);
    });

    su_dom.su_article.append(su_cover, su_head, su_title, su_createMeta(su_item, 'su_detail-meta'), su_body);
  }

  /** 相关新闻行（行式卡片，点击跳详情） */
  function su_createRelatedRow(su_item) {
    const su_link = document.createElement('a');
    su_link.className = 'su_related-row';
    su_link.href = 'news-detail.html?id=' + encodeURIComponent(su_item.su_id);

    const su_body = document.createElement('div');
    su_body.className = 'su_related-row__body';

    const su_head = document.createElement('div');
    su_head.className = 'su_related-row__head';
    su_head.appendChild(su_createChip(su_item));

    const su_title = document.createElement('h3');
    su_title.className = 'su_related-row__title';
    su_title.textContent = su_item.su_title;

    su_body.append(su_head, su_title, su_createMeta(su_item, 'su_related-row__meta'));

    su_link.append(su_createCover(su_item, 'su_related-row__cover'), su_body);
    return su_link;
  }

  /** 详情骨架屏 */
  function su_renderSkeleton() {
    su_dom.su_article.hidden = false;
    su_dom.su_article.classList.add('su_detail-article--skeleton');
    su_dom.su_article.innerHTML =
      '<div class="su_skeleton su_detail-cover"></div>' +
      '<div class="su_skeleton su_skeleton--sm"></div>' +
      '<div class="su_skeleton su_skeleton--lg"></div>' +
      '<div class="su_skeleton"></div>' +
      '<div class="su_skeleton su_skeleton--md"></div>';
  }

  /** 相关新闻骨架屏 */
  function su_renderRelatedSkeleton() {
    su_dom.su_relatedSection.hidden = false;
    su_dom.su_relatedList.innerHTML = '';
    for (let su_i = 0; su_i < 3; su_i++) {
      const su_row = document.createElement('div');
      su_row.className = 'su_related-row su_related-row--skeleton';
      su_row.innerHTML = '<div class="su_skeleton su_related-row__cover"></div>' +
        '<div class="su_related-row__body">' +
        '<div class="su_skeleton su_skeleton--sm"></div>' +
        '<div class="su_skeleton su_skeleton--lg"></div>' +
        '</div>';
      su_dom.su_relatedList.appendChild(su_row);
    }
  }

  /** 加载同分类相关新闻 */
  async function su_loadRelated(su_item) {
    if (!su_item.su_category) {
      su_dom.su_relatedSection.hidden = true;
      return;
    }

    su_renderRelatedSkeleton();
    const su_response = await su_client
      .from('su_news')
      .select(su_fields)
      .eq('su_category', su_item.su_category)
      .neq('su_id', su_item.su_id)
      .order('su_published_at', { ascending: false })
      .limit(5);

    if (su_response.error) {
      console.error('[su_news_detail] 相关新闻加载失败：', su_response.error);
      su_dom.su_relatedSection.hidden = true;
      return;
    }

    console.log('[su_news_detail] 服务器返回的相关新闻数据：', su_response.data);
    const su_related = su_response.data || [];
    if (su_related.length === 0) {
      su_dom.su_relatedSection.hidden = true;
      return;
    }

    su_dom.su_relatedList.innerHTML = '';
    const su_fragment = document.createDocumentFragment();
    su_related.forEach(function (su_relatedItem) {
      su_fragment.appendChild(su_createRelatedRow(su_relatedItem));
    });
    su_dom.su_relatedList.appendChild(su_fragment);
  }

  /** 按 id 加载新闻详情 */
  async function su_loadDetail() {
    const su_rawId = new URLSearchParams(location.search).get('id');
    const su_id = su_rawId === null ? '' : su_rawId.trim();
    if (!su_id) {
      console.error('[su_news_detail] 无效的新闻 id：', su_rawId);
      su_dom.su_article.hidden = true;
      su_dom.su_relatedSection.hidden = true;
      su_showTip('新闻 id 无效，无法查看详情。', true, true);
      return;
    }

    su_renderSkeleton();
    const su_response = await su_client
      .from('su_news')
      .select(su_fields)
      .eq('su_id', su_id)
      .maybeSingle();

    if (su_response.error) {
      console.error('[su_news_detail] 新闻详情加载失败：', su_response.error);
      su_dom.su_article.hidden = true;
      su_showTip('新闻详情加载失败，请稍后重试。', true, true);
      return;
    }

    console.log('[su_news_detail] 服务器返回的新闻详情数据：', su_response.data);
    if (!su_response.data) {
      su_dom.su_article.hidden = true;
      su_showTip('未找到该新闻，可能已被删除或 id 不存在。', false, true);
      return;
    }

    su_hideTip();
    su_dom.su_article.classList.remove('su_detail-article--skeleton');
    su_renderDetail(su_response.data);
    su_loadRelated(su_response.data);
  }

  su_loadDetail();
})();
