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

  /* 放大/还原按钮的内联 SVG（描边风格，与面板细线条视觉协调） */
  var su_svg_max =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/>' +
    '</svg>';
  var su_svg_restore =
    '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/>' +
    '</svg>';

  var su_history = []; // { su_role: 'user'|'assistant', su_content: '...' }
  var su_sending = false;
  var su_welcome_shown = false;

  var su_el_ball = null;
  var su_el_panel = null;
  var su_el_msgs = null;
  var su_el_input = null;
  var su_el_send = null;
  var su_el_close = null;
  var su_el_max = null;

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
    var su_btns = document.createElement('div');
    su_btns.className = 'su_ai_btns';

    // 放大/还原切换按钮（关闭× 左侧）
    su_el_max = document.createElement('button');
    su_el_max.type = 'button';
    su_el_max.className = 'su_ai_max';
    su_el_max.innerHTML = su_svg_max;
    su_el_max.setAttribute('aria-label', '放大对话');

    su_el_close = document.createElement('button');
    su_el_close.type = 'button';
    su_el_close.className = 'su_ai_close';
    su_el_close.textContent = '×';
    su_el_close.setAttribute('aria-label', '关闭客服面板');

    su_btns.appendChild(su_el_max);
    su_btns.appendChild(su_el_close);
    su_head.appendChild(su_title);
    su_head.appendChild(su_btns);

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
    su_el_max.addEventListener('click', su_toggleMax);
    document.addEventListener('keydown', function (su_evt) {
      if (su_evt.key === 'Escape') su_exitMax(); // ESC 仅退出全屏，不关闭面板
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

  /* ============ 全屏放大 / 还原 ============ */
  function su_toggleMax() {
    var su_is_max = su_el_panel.classList.toggle('su_ai_panel--max');
    su_el_max.innerHTML = su_is_max ? su_svg_restore : su_svg_max;
    su_el_max.setAttribute('aria-label', su_is_max ? '还原对话' : '放大对话');
    su_scrollBottom();
  }

  function su_exitMax() {
    if (!su_el_panel.classList.contains('su_ai_panel--max')) return;
    su_toggleMax();
  }

  /* ============ 数据来源行（仅 assistant 回复、su_sources 非空时） ============ */
  function su_appendSources(su_bubble, su_sources) {
    if (!Array.isArray(su_sources) || su_sources.length === 0) return; // 契约未生效或无来源，静默跳过
    var su_row = document.createElement('div');
    su_row.className = 'su_ai_source';
    su_row.appendChild(document.createTextNode('🔎 数据来源：'));
    su_sources.forEach(function (su_src) {
      if (!su_src || !su_src.su_page) return;
      var su_link = document.createElement('a');
      su_link.className = 'su_ai_source_link';
      su_link.href = su_src.su_page; // 同窗口跳转
      su_link.textContent = su_src.su_label || su_src.su_page;
      su_row.appendChild(su_link);
    });
    if (su_row.childNodes.length > 1) {
      if (su_bubble.nextSibling) su_el_msgs.insertBefore(su_row, su_bubble.nextSibling);
      else su_el_msgs.appendChild(su_row);
    }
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
          var su_sources = su_data.data.su_sources; // 契约未生效时为 undefined
          su_history.push({ su_role: 'assistant', su_content: su_reply }); // 来源不进历史
          su_loading.textContent = su_reply;
          su_appendSources(su_loading, su_sources);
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
