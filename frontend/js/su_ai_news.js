/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * AI 资讯解读：读取当前资讯标题与分类，调用 Edge Function su-ai-chat
 * 生成本条资讯的要点解读与数据来源 chips。
 */
(function su_initAiNews() {
  const su_logTag = '[su_ai_news]';

  /* ============ 防御：依赖缺失则不初始化 ============ */
  if (!window.supabase) {
    console.error(su_logTag + ' window.supabase 不存在，AI 资讯解读不初始化');
    return;
  }
  if (!window.su_config || !window.su_config.su_supabaseUrl || !window.su_config.su_supabaseKey) {
    console.error(su_logTag + ' window.su_config 配置缺失，AI 资讯解读不初始化');
    return;
  }

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_dom = {
    su_content: document.getElementById('su_aiNewsContent'),
    su_reply: document.getElementById('su_aiNewsReply'),
    su_sources: document.getElementById('su_aiNewsSources'),
    su_chips: document.getElementById('su_aiNewsChips'),
    su_error: document.getElementById('su_aiNewsError'),
    su_btn: document.getElementById('su_aiNewsBtn')
  };

  /* ============ 资讯信息读取（来自详情页现有 DOM） ============ */
  function su_getCurrentNewsId() {
    return (new URLSearchParams(location.search).get('id') || '').trim();
  }

  /** 详情骨架态或未渲染时返回 null */
  function su_getNewsInfo() {
    const su_article = document.getElementById('su_detailArticle');
    if (!su_article || su_article.hidden || su_article.classList.contains('su_detail-article--skeleton')) {
      return null;
    }
    const su_titleEl = su_article.querySelector('.su_detail-title');
    const su_chipEl = su_article.querySelector('.su_detail-head .su_chip');
    const su_title = su_titleEl ? su_titleEl.textContent.trim() : '';
    if (!su_title) {
      return null;
    }
    return {
      su_title: su_title,
      su_category: su_chipEl ? su_chipEl.textContent.trim() : ''
    };
  }

  /* ============ 状态渲染 ============ */
  function su_setLoading(su_isLoading) {
    su_dom.su_btn.disabled = su_isLoading;
    if (su_isLoading) {
      su_dom.su_btn.innerHTML =
        'AI 正在研读这条资讯<span class="su_ai_news__dots"><span>.</span><span>.</span><span>.</span></span>';
    } else {
      su_dom.su_btn.textContent = su_dom.su_content.hidden ? '生成 AI 解读' : '重新生成';
    }
  }

  function su_showError(su_text, su_isHint) {
    su_dom.su_error.textContent = su_text;
    su_dom.su_error.classList.toggle('su_ai_news__error--hint', Boolean(su_isHint));
    su_dom.su_error.hidden = false;
  }

  function su_hideError() {
    su_dom.su_error.hidden = true;
    su_dom.su_error.textContent = '';
  }

  /* ============ 数据来源 chips ============ */
  function su_renderSources(su_sources) {
    su_dom.su_chips.innerHTML = '';
    const su_currentId = su_getCurrentNewsId();
    const su_list = Array.isArray(su_sources) ? su_sources : [];
    const su_valid = su_list.filter(function (su_item) {
      if (!su_item || !su_item.su_table || !su_item.su_id || !su_item.su_title) {
        return false;
      }
      // 排除当前资讯自身
      if (su_item.su_table === 'su_news' && String(su_item.su_id) === su_currentId) {
        return false;
      }
      return su_item.su_table === 'su_works' || su_item.su_table === 'su_news';
    });

    console.log(su_logTag + ' 有效数据来源：', su_valid);
    if (su_valid.length === 0) {
      su_dom.su_sources.hidden = true;
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_valid.forEach(function (su_item) {
      const su_link = document.createElement('a');
      su_link.className = 'su_ai_news__chip';
      su_link.href =
        (su_item.su_table === 'su_works' ? 'art-detail.html?id=' : 'news-detail.html?id=') +
        encodeURIComponent(su_item.su_id);
      su_link.textContent = '《' + su_item.su_title + '》· ' + su_item.su_table;
      su_fragment.appendChild(su_link);
    });
    su_dom.su_chips.appendChild(su_fragment);
    su_dom.su_sources.hidden = false;
  }

  /* ============ 请求 AI 解读 ============ */
  async function su_request() {
    if (su_dom.su_btn.disabled) {
      return;
    }

    const su_info = su_getNewsInfo();
    if (!su_info) {
      console.log(su_logTag + ' 资讯尚未加载完成，暂不请求 AI 解读');
      su_showError('资讯加载中，请稍候', true);
      return;
    }

    su_hideError();
    su_setLoading(true);

    const su_question =
      '请简要解读馆内资讯《' + su_info.su_title + '》（' + (su_info.su_category || '未分类') +
      '）：概括要点、涉及时间地点，并介绍与之相关的馆藏作品，150 字以内。';
    console.log(su_logTag + ' 请求 AI 解读，问题：', su_question);

    try {
      const su_result = await su_client.functions.invoke('su-ai-chat', {
        body: {
          su_messages: [{ su_role: 'user', su_content: su_question }]
        }
      });

      console.log(su_logTag + ' 服务器返回的 AI 解读数据：', su_result);

      const su_payload = su_result && su_result.data;
      if (su_result.error || !su_payload || su_payload.code !== 0 || !su_payload.data) {
        console.error(su_logTag + ' AI 解读接口返回异常：', su_result.error || su_payload);
        su_showError('AI 服务暂时不可用，请稍后再试', false);
        return;
      }

      const su_data = su_payload.data || {};
      su_dom.su_reply.textContent = su_data.su_reply || '';
      su_dom.su_content.hidden = !su_data.su_reply;
      su_renderSources(su_data.su_sources);
    } catch (su_err) {
      console.error(su_logTag + ' AI 解读请求失败：', su_err);
      su_showError('AI 服务暂时不可用，请稍后再试', false);
    } finally {
      su_setLoading(false);
    }
  }

  /* ============ 绑定与初始化 ============ */
  if (!su_dom.su_btn) {
    console.error(su_logTag + ' 未找到 AI 解读按钮节点，不初始化');
    return;
  }
  su_dom.su_btn.addEventListener('click', su_request);
  console.log(su_logTag + ' AI 资讯解读组件已初始化');
})();
