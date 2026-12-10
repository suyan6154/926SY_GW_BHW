/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 作品详情页评论区：
 * 1. 读取 URL 参数 id，查询 su_comments（eq su_work_id，order su_id desc）渲染评论列表；
 * 2. 登录状态读 localStorage 键 su_login_user（用户名取 su_username 字段）；
 * 3. 已登录可发表评论（insert 成功后刷新列表），未登录展示提示并跳转 login.html?next=当前详情页。
 */
(function su_initComments() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_LOGIN_KEY = 'su_login_user';
  const su_CONTENT_MAX = 200; // 评论最大字数，与输入框 maxlength 一致

  // 与详情页主逻辑保持一致：从 URL 读取作品 id
  const su_idParam = new URLSearchParams(window.location.search).get('id');
  const su_workId = Number(su_idParam);
  const su_hasWorkId = Boolean(su_idParam) && Number.isInteger(su_workId) && su_workId > 0;

  const su_dom = {
    su_count: document.getElementById('su_commentCount'),
    su_list: document.getElementById('su_commentList'),
    su_editor: document.getElementById('su_commentEditor'),
    su_input: document.getElementById('su_commentInput'),
    su_submit: document.getElementById('su_commentSubmit'),
    su_tip: document.getElementById('su_commentTip'),
    su_loginTip: document.getElementById('su_commentLoginTip'),
    su_loginLink: document.getElementById('su_commentLoginLink')
  };

  /** 读取登录用户，解析失败返回 null */
  function su_getLoginUser() {
    try {
      const su_raw = window.localStorage.getItem(su_LOGIN_KEY);
      return su_raw ? JSON.parse(su_raw) : null;
    } catch (su_err) {
      console.error('解析登录用户信息失败：', su_err);
      return null;
    }
  }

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

  /** 显示行内提示（type: info / success / error） */
  function su_showTip(su_message, su_type) {
    su_dom.su_tip.textContent = su_message;
    su_dom.su_tip.className = 'su_comments-tip' + (su_type ? ' su_comments-tip--' + su_type : '');
    su_dom.su_tip.hidden = false;
  }

  function su_hideTip() {
    su_dom.su_tip.hidden = true;
    su_dom.su_tip.textContent = '';
  }

  /** 渲染评论列表与标题计数 */
  function su_renderComments(su_list) {
    su_dom.su_count.textContent = String(su_list.length);
    su_dom.su_list.innerHTML = '';

    if (!su_list || su_list.length === 0) {
      const su_empty = document.createElement('p');
      su_empty.className = 'su_comments-empty';
      su_empty.textContent = '这件作品还没有评论，快来抢沙发～';
      su_dom.su_list.appendChild(su_empty);
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_list.forEach(function (su_item) {
      const su_card = document.createElement('article');
      su_card.className = 'su_comment';

      const su_head = document.createElement('div');
      su_head.className = 'su_comment-head';
      const su_user = document.createElement('span');
      su_user.className = 'su_comment-user';
      su_user.textContent = su_item.su_username || '匿名用户';
      const su_time = document.createElement('time');
      su_time.className = 'su_comment-time';
      su_time.textContent = su_formatTime(su_item.su_created_at);
      su_head.appendChild(su_user);
      su_head.appendChild(su_time);

      const su_content = document.createElement('p');
      su_content.className = 'su_comment-content';
      su_content.textContent = su_item.su_content || '';

      su_card.appendChild(su_head);
      su_card.appendChild(su_content);
      su_fragment.appendChild(su_card);
    });
    su_dom.su_list.appendChild(su_fragment);
  }

  /** 查询当前作品的评论（最新在前） */
  async function su_loadComments() {
    if (!su_hasWorkId) {
      console.error('评论区缺少有效的作品 id 参数：', su_idParam);
      su_dom.su_count.textContent = '0';
      su_dom.su_list.innerHTML = '';
      const su_empty = document.createElement('p');
      su_empty.className = 'su_comments-empty';
      su_empty.textContent = '评论加载失败：页面地址缺少有效的作品 id 参数。';
      su_dom.su_list.appendChild(su_empty);
      return;
    }

    const su_result = await su_client
      .from('su_comments')
      .select('su_id, su_work_id, su_username, su_content, su_created_at')
      .eq('su_work_id', su_workId)
      .order('su_id', { ascending: false });

    console.log('评论接口返回：', su_result);

    if (su_result.error) {
      console.error('查询评论失败：', su_result.error);
      su_dom.su_list.innerHTML = '';
      const su_empty = document.createElement('p');
      su_empty.className = 'su_comments-empty';
      su_empty.textContent = '评论加载失败，请稍后刷新重试。';
      su_dom.su_list.appendChild(su_empty);
      return;
    }

    su_renderComments(su_result.data || []);
  }

  /** 发表评论：登录校验 → insert → 刷新列表 */
  async function su_submitComment() {
    const su_user = su_getLoginUser();
    if (!su_user) {
      console.log('未登录，无法发表评论');
      su_showTip('请先登录后再发表评论', 'error');
      return;
    }

    const su_content = su_dom.su_input.value.trim();
    if (!su_content) {
      su_showTip('评论内容不能为空', 'error');
      su_dom.su_input.focus();
      return;
    }
    if (su_content.length > su_CONTENT_MAX) {
      su_showTip('评论内容不能超过 ' + su_CONTENT_MAX + ' 字', 'error');
      return;
    }

    su_dom.su_submit.disabled = true;
    su_dom.su_submit.textContent = '发表中…';
    su_hideTip();

    try {
      const su_result = await su_client
        .from('su_comments')
        .insert({
          su_work_id: su_workId,
          // 兼容登录态两种字段名（su_username / username）
          su_username: su_user.su_username || su_user.username || '匿名用户',
          su_content: su_content
        });

      console.log('发表评论接口返回：', su_result);

      if (su_result.error) {
        console.error('发表评论失败：', su_result.error);
        su_showTip('发表失败：' + su_result.error.message, 'error');
        return;
      }

      console.log('评论发表成功');
      su_dom.su_input.value = '';
      su_showTip('评论发表成功', 'success');
      await su_loadComments();
    } catch (su_err) {
      console.error('发表评论请求异常：', su_err);
      su_showTip('网络异常，请稍后重试', 'error');
    } finally {
      su_dom.su_submit.disabled = false;
      su_dom.su_submit.textContent = '发表评论';
    }
  }

  /** 按登录状态切换发表区：已登录展示编辑器，未登录展示提示与登录链接 */
  function su_setupEditor() {
    const su_user = su_getLoginUser();
    if (su_user) {
      console.log('评论区登录用户：', su_user.su_username || su_user.username || su_user.su_id);
      su_dom.su_editor.hidden = false;
      su_dom.su_loginTip.hidden = true;
      return;
    }

    console.log('评论区未检测到登录用户（su_login_user 为空）');
    su_dom.su_editor.hidden = true;
    su_dom.su_loginTip.hidden = false;
    // next 参数整体 encodeURIComponent，保证详情页 id 参数完整带回
    if (su_hasWorkId) {
      su_dom.su_loginLink.href = 'login.html?next=' + encodeURIComponent('art-detail.html?id=' + su_workId);
    } else {
      su_dom.su_loginLink.href = 'login.html';
    }
  }

  su_dom.su_submit.addEventListener('click', su_submitComment);
  // 输入时清除行内错误提示
  su_dom.su_input.addEventListener('input', su_hideTip);

  su_setupEditor();
  su_loadComments();
})();
