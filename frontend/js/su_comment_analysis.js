/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 评论分析页：
 * 1. 拉取 su_works（su_id/su_title）填充作品筛选下拉，默认"全站评论"；
 * 2. 按筛选范围查询 su_comments（order su_id desc），卡片展示用户名、所属作品、时间与内容；
 * 3. "AI 智能分析"按钮 POST Edge Function su-ai-comment（Authorization Bearer 站点公钥），
 *    渲染 AI 总结、情感分布 ECharts 饼图（正面 #b69a70 / 中性 #9aa0a6 / 负面 #c0674f）、
 *    关键词标签组、改进建议与评论亮点，结果同步 console.log。
 */
(function su_initCommentAnalysis() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  // Edge Function 地址与鉴权头（站点 publishable key）
  const su_AI_URL = window.su_config.su_supabaseUrl + '/functions/v1/su-ai-comment';
  const su_SENTIMENT_COLORS = [
    { su_name: '正面', su_color: '#b69a70' },
    { su_name: '中性', su_color: '#9aa0a6' },
    { su_name: '负面', su_color: '#c0674f' }
  ];

  const su_state = {
    su_works: [],
    su_selectedWorkId: null,
    su_chart: null
  };

  const su_dom = {
    su_select: document.getElementById('su_caWorkSelect'),
    su_scopeName: document.getElementById('su_caScopeName'),
    su_headerCount: document.getElementById('su_caHeaderCount'),
    su_tip: document.getElementById('su_caTip'),
    su_listHint: document.getElementById('su_caListHint'),
    su_list: document.getElementById('su_caList'),
    su_aiButton: document.getElementById('su_caAiButton'),
    su_aiEmpty: document.getElementById('su_caAiEmpty'),
    su_aiResult: document.getElementById('su_caAiResult'),
    su_summary: document.getElementById('su_caSummary'),
    su_aiMeta: document.getElementById('su_caAiMeta'),
    su_pie: document.getElementById('su_caPie'),
    su_pieEmpty: document.getElementById('su_caPieEmpty'),
    su_keywords: document.getElementById('su_caKeywords'),
    su_suggestions: document.getElementById('su_caSuggestions'),
    su_highlights: document.getElementById('su_caHighlights')
  };

  /** 时间格式化：yyyy-mm-dd hh:mm */
  function su_formatTime(su_iso) {
    const su_date = new Date(su_iso);
    if (Number.isNaN(su_date.getTime())) return '';
    const su_pad = function (su_value) {
      return String(su_value).padStart(2, '0');
    };
    return su_date.getFullYear() + '-' + su_pad(su_date.getMonth() + 1) + '-' + su_pad(su_date.getDate())
      + ' ' + su_pad(su_date.getHours()) + ':' + su_pad(su_date.getMinutes());
  }

  /** 显示行内提示（type: loading / error / info） */
  function su_showTip(su_message, su_type) {
    su_dom.su_tip.textContent = su_message;
    su_dom.su_tip.className = 'su_ca-tip' + (su_type ? ' su_ca-tip--' + su_type : '');
    su_dom.su_tip.hidden = false;
  }

  function su_hideTip() {
    su_dom.su_tip.hidden = true;
    su_dom.su_tip.textContent = '';
  }

  /** 在列表容器里渲染一条空态/错误占位 */
  function su_renderListEmpty(su_message) {
    su_dom.su_list.innerHTML = '';
    const su_empty = document.createElement('p');
    su_empty.className = 'su_ca-empty';
    su_empty.textContent = su_message;
    su_dom.su_list.appendChild(su_empty);
  }

  /** 按作品 id 查标题，找不到时回退为 "作品 #id" */
  function su_getWorkTitle(su_workId) {
    const su_work = su_state.su_works.find(function (su_item) {
      return su_item.su_id === su_workId;
    });
    return su_work ? su_work.su_title : '作品 #' + su_workId;
  }

  /* ================= 作品筛选下拉 ================= */

  async function su_loadWorks() {
    const su_result = await su_client
      .from('su_works')
      .select('su_id, su_title')
      .order('su_id', { ascending: true });

    console.log('作品列表接口返回：', su_result);

    if (su_result.error) {
      console.error('查询作品列表失败：', su_result.error);
      su_showTip('作品筛选加载失败：' + su_result.error.message, 'error');
      return;
    }

    su_state.su_works = su_result.data || [];

    const su_fragment = document.createDocumentFragment();
    su_state.su_works.forEach(function (su_work) {
      const su_option = document.createElement('option');
      su_option.value = String(su_work.su_id);
      su_option.textContent = su_work.su_title || '作品 #' + su_work.su_id;
      su_fragment.appendChild(su_option);
    });
    su_dom.su_select.appendChild(su_fragment);
  }

  /* ================= 评论列表 ================= */

  function su_renderComments(su_list) {
    su_dom.su_list.innerHTML = '';

    if (!su_list || su_list.length === 0) {
      su_renderListEmpty('当前范围暂无评论，换一件作品或查看全站评论试试～');
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_list.forEach(function (su_item) {
      const su_card = document.createElement('article');
      su_card.className = 'su_ca-item';

      const su_head = document.createElement('div');
      su_head.className = 'su_ca-item__head';

      const su_user = document.createElement('span');
      su_user.className = 'su_ca-item__user';
      su_user.textContent = su_item.su_username || '匿名用户';

      const su_work = document.createElement('span');
      su_work.className = 'su_ca-item__work';
      su_work.textContent = '《' + su_getWorkTitle(su_item.su_work_id) + '》';

      const su_time = document.createElement('time');
      su_time.className = 'su_ca-item__time';
      su_time.textContent = su_formatTime(su_item.su_created_at);

      su_head.appendChild(su_user);
      su_head.appendChild(su_work);
      su_head.appendChild(su_time);

      const su_content = document.createElement('p');
      su_content.className = 'su_ca-item__content';
      su_content.textContent = su_item.su_content || '';

      su_card.appendChild(su_head);
      su_card.appendChild(su_content);
      su_fragment.appendChild(su_card);
    });
    su_dom.su_list.appendChild(su_fragment);
  }

  async function su_loadComments() {
    su_dom.su_listHint.textContent = '加载中…';
    su_renderListEmpty('评论加载中…');

    let su_query = su_client
      .from('su_comments')
      .select('su_id, su_work_id, su_username, su_content, su_created_at')
      .order('su_id', { ascending: false });

    // 选中的作品非空时按作品过滤，否则查全站
    if (su_state.su_selectedWorkId) {
      su_query = su_query.eq('su_work_id', su_state.su_selectedWorkId);
    }

    const su_result = await su_query;
    console.log('评论列表接口返回：', su_result);

    if (su_result.error) {
      console.error('查询评论失败：', su_result.error);
      su_dom.su_listHint.textContent = '';
      su_renderListEmpty('评论加载失败，请稍后刷新重试。');
      su_showTip('评论加载失败：' + su_result.error.message, 'error');
      return;
    }

    const su_list = su_result.data || [];
    const su_scopeText = su_state.su_selectedWorkId
      ? su_getWorkTitle(su_state.su_selectedWorkId)
      : '全站评论';

    su_dom.su_listHint.textContent = '共 ' + su_list.length + ' 条';
    su_dom.su_scopeName.textContent = '当前范围：' + su_scopeText;
    su_dom.su_headerCount.textContent = String(su_list.length);
    su_renderComments(su_list);
  }

  /* ================= AI 智能分析 ================= */

  /** 渲染情感分布 ECharts 饼图（值为 0 的扇区不展示） */
  function su_renderPie(su_sentiment) {
    const su_data = [
      { su_name: '正面', su_value: Number(su_sentiment.su_pos) || 0, su_color: '#b69a70' },
      { su_name: '中性', su_value: Number(su_sentiment.su_neu) || 0, su_color: '#9aa0a6' },
      { su_name: '负面', su_value: Number(su_sentiment.su_neg) || 0, su_color: '#c0674f' }
    ].filter(function (su_item) {
      return su_item.su_value > 0;
    });

    if (!su_data.length) {
      su_dom.su_pie.hidden = true;
      su_dom.su_pieEmpty.hidden = false;
      return;
    }

    su_dom.su_pie.hidden = false;
    su_dom.su_pieEmpty.hidden = true;

    if (!window.echarts) {
      console.error('echarts 未加载，无法渲染情感分布图');
      su_dom.su_pie.hidden = true;
      su_dom.su_pieEmpty.hidden = false;
      su_dom.su_pieEmpty.textContent = '图表组件加载失败，无法渲染情感分布';
      return;
    }

    // 每次销毁重建实例，确保画布按当前容器实际尺寸初始化（避免 hidden/布局变化导致的偏移与拉伸）
    if (su_state.su_chart) {
      su_state.su_chart.dispose();
      su_state.su_chart = null;
    }
    su_state.su_chart = window.echarts.init(su_dom.su_pie);
    su_state.su_chart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}：{c} 条（{d}%）'
      },
      legend: {
        bottom: 0,
        icon: 'circle',
        itemWidth: 8,
        itemHeight: 8,
        textStyle: { color: '#6b6b6b', fontSize: 12 }
      },
      series: [{
        name: '情感分布',
        type: 'pie',
        radius: ['40%', '66%'],
        center: ['50%', '44%'],
        avoidLabelOverlap: true,
        itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
        label: { color: '#4a4a4a', fontSize: 12, formatter: '{b}\n{c} 条' },
        data: su_data.map(function (su_item) {
          return {
            name: su_item.su_name,
            value: su_item.su_value,
            itemStyle: { color: su_item.su_color }
          };
        })
      }]
    });
    su_state.su_chart.resize();
  }

  /** 渲染标签组或列表类容器；空数据时展示占位文案 */
  function su_fillList(su_container, su_items, su_emptyText) {
    su_container.innerHTML = '';
    if (!su_items || su_items.length === 0) {
      const su_empty = document.createElement('p');
      su_empty.className = 'su_ca-empty';
      su_empty.textContent = su_emptyText;
      su_container.appendChild(su_empty);
      return;
    }
    const su_fragment = document.createDocumentFragment();
    su_items.forEach(function (su_text) {
      const su_node = su_container.tagName === 'UL' ? document.createElement('li') : document.createElement('span');
      su_node.className = su_container.tagName === 'UL' ? '' : 'su_ca-tag';
      su_node.textContent = su_text;
      su_fragment.appendChild(su_node);
    });
    su_container.appendChild(su_fragment);
  }

  /** 渲染 AI 分析结果各区块 */
  function su_renderAnalysis(su_data) {
    const su_analysis = su_data.su_analysis || {};

    // 先显示结果面板再渲染，确保饼图容器已可见（否则 ECharts 初始化时容器宽度为 0，画布会缩成 100px 且偏左）
    su_dom.su_aiEmpty.hidden = true;
    su_dom.su_aiResult.hidden = false;

    su_dom.su_summary.textContent = su_analysis.su_summary || '暂无总结内容';
    su_dom.su_aiMeta.textContent = '本次共分析 ' + (su_data.su_comment_count || 0) + ' 条评论';

    su_renderPie(su_analysis.su_sentiment || {});
    su_fillList(su_dom.su_keywords, su_analysis.su_keywords, '暂无关键词');
    su_fillList(su_dom.su_suggestions, su_analysis.su_suggestions, '暂无改进建议');
    su_fillList(su_dom.su_highlights, su_analysis.su_highlights, '暂无评论亮点');
  }

  async function su_runAnalysis() {
    if (!window.su_config || !window.su_config.su_supabaseUrl) {
      console.error('缺少 supabase 配置，无法调用 AI 分析');
      su_showTip('缺少 supabase 配置，无法调用 AI 分析', 'error');
      return;
    }

    su_dom.su_aiButton.disabled = true;
    su_dom.su_aiButton.textContent = '分析中…';
    su_showTip('AI 正在分析评论，请稍候…', 'loading');

    try {
      const su_response = await fetch(su_AI_URL, {
        method: 'POST',
        headers: {
          'Authorization': 'Bearer ' + window.su_config.su_supabaseKey,
          'apikey': window.su_config.su_supabaseKey,
          'Content-Type': 'application/json'
        },
        // 未选择作品时传 null，表示分析全站评论
        body: JSON.stringify({ su_work_id: su_state.su_selectedWorkId || null })
      });

      const su_payload = await su_response.json();
      console.log('AI 评论分析接口返回：', su_payload);

      if (!su_response.ok) {
        console.error('AI 评论分析请求失败，HTTP 状态：', su_response.status);
        su_showTip('AI 分析失败：' + ((su_payload && su_payload.message) || 'HTTP ' + su_response.status), 'error');
        return;
      }

      if (!su_payload || su_payload.code !== 0 || !su_payload.data) {
        const su_message = (su_payload && su_payload.message) || 'AI 服务返回异常';
        console.error('AI 评论分析返回异常：', su_payload);
        su_showTip('AI 分析失败：' + su_message, 'error');
        return;
      }

      console.log('AI 评论分析结果：', su_payload.data.su_analysis);
      su_hideTip();
      su_renderAnalysis(su_payload.data);
    } catch (su_err) {
      console.error('AI 评论分析请求异常：', su_err);
      su_showTip('网络异常，请稍后重试', 'error');
    } finally {
      su_dom.su_aiButton.disabled = false;
      su_dom.su_aiButton.textContent = 'AI 智能分析';
    }
  }

  /* ================= 事件与初始化 ================= */

  su_dom.su_select.addEventListener('change', function () {
    const su_value = su_dom.su_select.value;
    su_state.su_selectedWorkId = su_value ? Number(su_value) : null;
    console.log('切换评论筛选范围：', su_state.su_selectedWorkId || '全站评论');
    su_hideTip();
    su_loadComments();
  });

  su_dom.su_aiButton.addEventListener('click', su_runAnalysis);

  // 窗口尺寸变化时同步饼图尺寸
  window.addEventListener('resize', function () {
    if (su_state.su_chart) {
      su_state.su_chart.resize();
    }
  });

  // 初始化：先拉作品列表填充下拉，再加载评论；任一步网络异常也不阻断后续加载
  su_loadWorks()
    .then(su_loadComments)
    .catch(function (su_err) {
      console.error('评论分析页初始化失败：', su_err);
      su_showTip('页面初始化失败，请刷新重试', 'error');
    });
})();
