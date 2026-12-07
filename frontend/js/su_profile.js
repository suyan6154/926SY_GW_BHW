/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 个人中心：登录拦截、用户信息、我的收藏（Supabase）、搜索历史（localStorage）
 * 依赖 localStorage 键：su_login_user / su_favorites / su_search_history
 */
(function su_initProfilePage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_keys = {
    su_user: 'su_login_user',
    su_favorites: 'su_favorites',
    su_history: 'su_search_history'
  };

  const su_dom = {
    su_gate: document.getElementById('su_loginGate'),
    su_content: document.getElementById('su_profileContent'),
    su_avatar: document.getElementById('su_avatar'),
    su_username: document.getElementById('su_username'),
    su_email: document.getElementById('su_email'),
    su_userMeta: document.getElementById('su_userMeta'),
    su_logoutBtn: document.getElementById('su_logoutBtn'),
    su_favGrid: document.getElementById('su_favGrid'),
    su_favCount: document.getElementById('su_favCount'),
    su_favEmpty: document.getElementById('su_favEmpty'),
    su_historyList: document.getElementById('su_historyList'),
    su_historyEmpty: document.getElementById('su_historyEmpty'),
    su_historyClear: document.getElementById('su_historyClear')
  };

  const su_state = {
    su_works: []
  };

  /* ---------- localStorage 读取 ---------- */

  function su_getLoginUser() {
    try {
      const su_raw = localStorage.getItem(su_keys.su_user);
      return su_raw ? JSON.parse(su_raw) : null;
    } catch (su_error) {
      console.error('[su_profile] su_login_user 解析失败：', su_error);
      return null;
    }
  }

  function su_getFavoriteIds() {
    try {
      const su_raw = localStorage.getItem(su_keys.su_favorites);
      const su_list = su_raw ? JSON.parse(su_raw) : [];
      if (!Array.isArray(su_list)) {
        return [];
      }
      return su_list
        .map(Number)
        .filter(function (su_id) {
          return !Number.isNaN(su_id);
        });
    } catch (su_error) {
      console.error('[su_profile] su_favorites 解析失败：', su_error);
      return [];
    }
  }

  function su_saveFavoriteIds(su_ids) {
    localStorage.setItem(su_keys.su_favorites, JSON.stringify(su_ids));
    console.log('[su_profile] 收藏列表已更新：', su_ids);
  }

  function su_getHistory() {
    try {
      const su_raw = localStorage.getItem(su_keys.su_history);
      const su_list = su_raw ? JSON.parse(su_raw) : [];
      return Array.isArray(su_list) ? su_list : [];
    } catch (su_error) {
      console.error('[su_profile] su_search_history 解析失败：', su_error);
      return [];
    }
  }

  /* ---------- 用户信息 ---------- */

  function su_renderLetterAvatar(su_name) {
    const su_letter = document.createElement('span');
    su_letter.className = 'su_avatar__letter';
    su_letter.textContent = su_name ? su_name.charAt(0) : '苏';
    su_dom.su_avatar.innerHTML = '';
    su_dom.su_avatar.appendChild(su_letter);
  }

  function su_renderAvatar(su_user) {
    if (su_user.su_avatar) {
      const su_img = document.createElement('img');
      su_img.src = su_user.su_avatar;
      su_img.alt = su_user.su_username || '用户头像';
      su_img.addEventListener('error', function () {
        console.log('[su_profile] 头像加载失败，改用姓名首字母占位');
        su_renderLetterAvatar(su_user.su_username);
      });
      su_dom.su_avatar.innerHTML = '';
      su_dom.su_avatar.appendChild(su_img);
    } else {
      su_renderLetterAvatar(su_user.su_username);
    }
  }

  function su_renderUser(su_user) {
    su_renderAvatar(su_user);
    su_dom.su_username.textContent = su_user.su_username || '未命名用户';
    su_dom.su_email.textContent = su_user.su_email || '未绑定邮箱';
    const su_uid = su_user.su_id === undefined || su_user.su_id === null ? '—' : su_user.su_id;
    su_dom.su_userMeta.textContent = '注册信息：用户 ID ' + su_uid + ' · 当前状态：已登录';
  }

  /* ---------- 我的收藏 ---------- */

  function su_createCover(su_work) {
    const su_cover = document.createElement('div');
    su_cover.className = 'su_fav-card__cover';
    const su_img = document.createElement('img');
    su_img.src = su_work.su_image || '';
    su_img.alt = su_work.su_title;
    su_img.loading = 'lazy';
    su_img.addEventListener('error', function () {
      su_cover.classList.add('su_fav-card__cover--empty');
      su_img.remove();
    });
    su_cover.appendChild(su_img);
    return su_cover;
  }

  function su_renderFavorites() {
    su_dom.su_favGrid.innerHTML = '';
    su_dom.su_favCount.textContent = su_state.su_works.length + ' 件作品';

    if (su_state.su_works.length === 0) {
      su_dom.su_favEmpty.hidden = false;
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_state.su_works.forEach(function (su_work) {
      const su_card = document.createElement('a');
      su_card.className = 'su_fav-card';
      su_card.href = 'art-detail.html?id=' + su_work.su_id;

      const su_body = document.createElement('div');
      su_body.className = 'su_fav-card__body';

      const su_title = document.createElement('h3');
      su_title.className = 'su_fav-card__title';
      su_title.textContent = su_work.su_title;

      const su_meta = document.createElement('p');
      su_meta.className = 'su_fav-card__meta';
      su_meta.textContent = (su_work.su_dynasty || '佚名朝代') + ' · ' + (su_work.su_author || '佚名');

      const su_collection = document.createElement('p');
      su_collection.className = 'su_fav-card__collection';
      su_collection.textContent = '馆藏：' + (su_work.su_collection || '—');

      const su_remove = document.createElement('button');
      su_remove.type = 'button';
      su_remove.className = 'su_fav-card__remove';
      su_remove.textContent = '取消收藏';
      su_remove.addEventListener('click', function (su_event) {
        su_event.preventDefault();
        su_event.stopPropagation();
        su_removeFavorite(su_work.su_id);
      });

      su_body.append(su_title, su_meta, su_collection, su_remove);
      su_card.append(su_createCover(su_work), su_body);
      su_fragment.appendChild(su_card);
    });
    su_dom.su_favGrid.appendChild(su_fragment);
  }

  function su_removeFavorite(su_id) {
    su_state.su_works = su_state.su_works.filter(function (su_work) {
      return su_work.su_id !== su_id;
    });
    su_saveFavoriteIds(su_state.su_works.map(function (su_work) {
      return su_work.su_id;
    }));
    su_renderFavorites();
    console.log('[su_profile] 已取消收藏作品：', su_id);
  }

  async function su_loadFavorites() {
    const su_ids = su_getFavoriteIds();
    if (su_ids.length === 0) {
      console.log('[su_profile] 收藏列表为空');
      su_dom.su_favEmpty.hidden = false;
      return;
    }

    const su_response = await su_client
      .from('su_works')
      .select('su_id, su_title, su_dynasty, su_author, su_image, su_collection')
      .in('su_id', su_ids)
      .order('su_id', { ascending: true });

    if (su_response.error) {
      console.error('[su_profile] 收藏作品查询失败：', su_response.error);
      su_dom.su_favEmpty.hidden = false;
      su_dom.su_favEmpty.textContent = '收藏加载失败，请稍后重试。';
      return;
    }

    console.log('[su_profile] 服务器返回的收藏作品：', su_response.data);
    su_state.su_works = su_response.data || [];
    su_renderFavorites();
  }

  /* ---------- 搜索历史 ---------- */

  function su_renderHistory() {
    const su_list = su_getHistory();
    su_dom.su_historyList.innerHTML = '';
    su_dom.su_historyEmpty.hidden = su_list.length > 0;

    su_list.forEach(function (su_word) {
      const su_chip = document.createElement('button');
      su_chip.type = 'button';
      su_chip.className = 'su_history-chip';
      su_chip.textContent = su_word;
      su_chip.addEventListener('click', function () {
        window.location.href = 'search.html?kw=' + encodeURIComponent(su_word);
      });
      su_dom.su_historyList.appendChild(su_chip);
    });
  }

  function su_clearHistory() {
    localStorage.removeItem(su_keys.su_history);
    console.log('[su_profile] 搜索历史已清空');
    su_renderHistory();
  }

  /* ---------- 初始化 ---------- */

  function su_init() {
    const su_user = su_getLoginUser();

    if (!su_user) {
      su_dom.su_content.hidden = true;
      su_dom.su_gate.hidden = false;
      console.log('[su_profile] 未检测到登录用户（su_login_user 为空），1.5 秒后跳转 login.html');
      setTimeout(function () {
        window.location.href = 'login.html';
      }, 1500);
      return;
    }

    console.log('[su_profile] 当前登录用户：', su_user);
    su_renderUser(su_user);

    su_dom.su_logoutBtn.addEventListener('click', function () {
      localStorage.removeItem(su_keys.su_user);
      console.log('[su_profile] 已退出登录，即将跳转 login.html');
      window.location.href = 'login.html';
    });

    su_dom.su_historyClear.addEventListener('click', su_clearHistory);

    su_renderHistory();
    su_loadFavorites();
  }

  su_init();
})();
