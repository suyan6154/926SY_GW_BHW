/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 全局 AI 客服悬浮组件（小珍）：
 * 右下角悬浮球 + 对话面板，通过 supabase Edge Function su-ai-chat 进行多轮问答。
 */
(function () {
  var su_logTag = '[su_ai_chat]';

  /* ============ 防御：依赖缺失则不初始化 ============ */
  if (!window.supabase) {
    console.error(su_logTag + ' window.supabase 不存在，AI 客服组件不初始化');
    return;
  }
  if (!window.su_config || !window.su_config.su_supabaseUrl || !window.su_config.su_supabaseKey) {
    console.error(su_logTag + ' window.su_config 配置缺失，AI 客服组件不初始化');
    return;
  }

  var su_client = window.supabase.createClient(window.su_config.su_supabaseUrl, window.su_config.su_supabaseKey);

  /* ============ 常量与状态 ============ */
  var su_welcome = '您好，我是馆内 AI 客服小珍 🏛 关于珍宝列表、资讯展览、收藏与账号的问题都可以问我～';
  var su_error_text = '小珍暂时走神了，请稍后再问';
  var su_history_max = 8; // su_history 最多保留并随请求发送的条数

  var su_history = []; // { su_role: 'user'|'assistant', su_content: '...' }
  var su_sending = false;
  var su_welcome_shown = false;
  var su_fullscreen = false;

  var su_el_ball = null;
  var su_el_panel = null;
  var su_el_msgs = null;
  var su_el_input = null;
  var su_el_send = null;
  var su_el_close = null;
  var su_el_expand = null;

  /* ============ DOM 构建 ============ */
  function su_buildDom() {
    // 悬浮球（白色对话气泡 SVG）
    su_el_ball = document.createElement('button');
    su_el_ball.type = 'button';
    su_el_ball.className = 'su_ai_ball';
    su_el_ball.setAttribute('aria-label', 'AI 客服小珍');
    su_el_ball.innerHTML =
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="#ffffff" aria-hidden="true">' +
      '<path d="M12 3C6.99 3 2.93 6.36 2.93 10.5c0 2.05.94 3.9 2.47 5.24-.1 1.2-.63 2.28-1.5 2.99-.28.23-.12.69.24.69 1.72-.06 3.27-.74 4.4-1.72.98.28 2.05.44 3.18.44h.28c5.01 0 9.07-3.36 9.07-7.5S17.01 3 12 3z"/>' +
      '</svg>';

    // 面板
    su_el_panel = document.createElement('div');
    su_el_panel.className = 'su_ai_panel';

    var su_head = document.createElement('div');
    su_head.className = 'su_ai_head';
    var su_title = document.createElement('div');
    su_title.className = 'su_ai_title';
    su_title.textContent = '小珍 · AI 客服';
    su_el_expand = document.createElement('button');
    su_el_expand.type = 'button';
    su_el_expand.className = 'su_ai_expand';
    su_el_expand.textContent = '⛶';
    su_el_expand.title = '全屏';
    su_el_expand.setAttribute('aria-label', 'su_expandChat');
    su_el_close = document.createElement('button');
    su_el_close.type = 'button';
    su_el_close.className = 'su_ai_close';
    su_el_close.textContent = '×';
    su_el_close.setAttribute('aria-label', '关闭客服面板');
    var su_actions = document.createElement('div');
    su_actions.className = 'su_ai_actions';
    su_actions.appendChild(su_el_expand);
    su_actions.appendChild(su_el_close);
    su_head.appendChild(su_title);
    su_head.appendChild(su_actions);

    su_el_msgs = document.createElement('div');
    su_el_msgs.className = 'su_ai_msgs';

    var su_foot = document.createElement('div');
    su_foot.className = 'su_ai_foot';
    su_el_input = document.createElement('input');
    su_el_input.type = 'text';
    su_el_input.className = 'su_ai_input';
    su_el_input.placeholder = '输入想问的问题…';
    su_el_send = document.createElement('button');
    su_el_send.type = 'button';
    su_el_send.className = 'su_ai_send';
    su_el_send.textContent = '发送';
    su_foot.appendChild(su_el_input);
    su_foot.appendChild(su_el_send);

    su_el_panel.appendChild(su_head);
    su_el_panel.appendChild(su_el_msgs);
    su_el_panel.appendChild(su_foot);

    document.body.appendChild(su_el_ball);
    document.body.appendChild(su_el_panel);
  }

  /* ============ 事件接线 ============ */
  function su_wire() {
    su_el_ball.addEventListener('click', su_togglePanel);
    su_el_close.addEventListener('click', function () {
      su_el_panel.classList.remove('su_ai_open');
    });
    su_el_expand.addEventListener('click', su_toggleFullscreen);
    document.addEventListener('keydown', function (su_evt) {
      if (su_evt.key === 'Escape' && su_fullscreen) su_setFullscreen(false);
    });
    su_el_send.addEventListener('click', su_send);
    su_el_input.addEventListener('keydown', function (su_evt) {
      if (su_evt.key === 'Enter') su_send();
    });
  }

  function su_togglePanel() {
    var su_open = su_el_panel.classList.toggle('su_ai_open');
    if (su_open) {
      su_showWelcome();
      su_scrollBottom();
    }
  }

  /* ============ 全屏切换 ============ */
  function su_setFullscreen(su_on) {
    su_fullscreen = !!su_on;
    su_el_panel.classList.toggle('su_ai_chat--fullscreen', su_fullscreen);
    su_el_expand.textContent = su_fullscreen ? '⧉' : '⛶';
    su_el_expand.title = su_fullscreen ? '还原' : '全屏';
    su_el_expand.setAttribute('aria-label', su_fullscreen ? 'su_restoreChat' : 'su_expandChat');
  }

  function su_toggleFullscreen() {
    su_setFullscreen(!su_fullscreen);
  }

  function su_showWelcome() {
    if (su_welcome_shown) return;
    su_welcome_shown = true;
    su_appendBubble('assistant', su_welcome); // 本地写死的欢迎语，不算接口消息
  }

  /* ============ 气泡渲染 ============ */
  function su_appendBubble(su_role, su_text) {
    var su_bubble = document.createElement('div');
    su_bubble.className = 'su_ai_bubble ' + (su_role === 'user' ? 'su_ai_bubble_user' : 'su_ai_bubble_bot');
    su_bubble.textContent = su_text;
    su_el_msgs.appendChild(su_bubble);
    su_scrollBottom();
    return su_bubble;
  }

  /* ============ 来源渲染：只在当轮气泡内，不进入对话历史 ============ */
  function su_renderSources(su_bubble, su_sources) {
    if (!su_sources || !su_sources.length) return;
    var su_box = document.createElement('div');
    su_box.className = 'su_ai_sources';

    var su_title = document.createElement('div');
    su_title.className = 'su_ai_sources_title';
    su_title.textContent = '📚 数据来源';
    su_box.appendChild(su_title);

    var su_list = document.createElement('div');
    su_list.className = 'su_ai_sources_list';

    su_sources.forEach(function (su_src) {
      if (!su_src) return;
      var su_is_news = su_src.su_table === 'su_news';
      var su_chip = document.createElement('a');
      su_chip.className = 'su_ai_source_chip';
      su_chip.target = '_self';
      su_chip.href = (su_is_news ? 'news-detail.html' : 'art-detail.html') + '?id=' + encodeURIComponent(su_src.su_id);
      su_chip.textContent = '《' + (su_src.su_title || '未知') + '》· ' + (su_is_news ? 'su_news' : 'su_works');
      su_list.appendChild(su_chip);
    });

    su_box.appendChild(su_list);
    su_bubble.appendChild(su_box);
  }

  function su_appendLoading() {
    var su_bubble = document.createElement('div');
    su_bubble.className = 'su_ai_bubble su_ai_bubble_bot';
    var su_dots = document.createElement('span');
    su_dots.className = 'su_ai_dots';
    su_dots.appendChild(document.createElement('i'));
    su_dots.appendChild(document.createElement('i'));
    su_dots.appendChild(document.createElement('i'));
    su_bubble.appendChild(su_dots);
    su_el_msgs.appendChild(su_bubble);
    su_scrollBottom();
    return su_bubble;
  }

  function su_scrollBottom() {
    if (su_el_msgs) su_el_msgs.scrollTop = su_el_msgs.scrollHeight;
  }

  /* ============ 发送与接口调用 ============ */
  function su_send() {
    var su_text = su_el_input.value.trim();
    if (!su_text) return; // 输入为空不发
    if (su_sending) return; // 请求期间禁止重复发送

    su_sending = true;
    su_el_send.disabled = true;
    su_el_input.value = '';

    su_history.push({ su_role: 'user', su_content: su_text });
    su_appendBubble('user', su_text);
    var su_loading = su_appendLoading();

    var su_payload = su_history.slice(-su_history_max);
    console.log(su_logTag + ' 请求 su-ai-chat，su_messages：', su_payload);

    Promise.resolve(
      su_client.functions.invoke('su-ai-chat', { body: { su_messages: su_payload } })
    )
      .then(function (su_res) {
        console.log(su_logTag + ' 接口返回：', su_res);
        if (su_res && su_res.error) throw su_res.error;
        var su_data = su_res && su_res.data;
        if (su_data && su_data.code === 0 && su_data.data && su_data.data.su_reply) {
          var su_reply = su_data.data.su_reply;
          var su_sources = su_data?.data?.su_sources || null; // 旧版响应无 su_sources 时不渲染来源
          su_history.push({ su_role: 'assistant', su_content: su_reply });
          su_loading.textContent = su_reply;
          if (su_sources && su_sources.length) su_renderSources(su_loading, su_sources);
        } else {
          console.error(su_logTag + ' 接口返回异常：', su_res);
          su_loading.textContent = su_error_text;
        }
      })
      .catch(function (su_err) {
        console.error(su_logTag + ' 调用 su-ai-chat 失败：', su_err);
        su_loading.textContent = su_error_text;
      })
      .then(function () {
        su_scrollBottom();
        su_sending = false;
        su_el_send.disabled = false;
        su_el_input.focus();
      });
  }

  /* ============ 初始化 ============ */
  function su_init() {
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', su_init);
      return;
    }
    try {
      su_buildDom();
      su_wire();
      console.log(su_logTag + ' AI 客服组件初始化完成');
    } catch (su_e) {
      console.error(su_logTag + ' 初始化异常：', su_e);
    }
  }

  su_init();
})();
