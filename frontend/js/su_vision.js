/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 多模态识别页：上传/拖拽图片 → FileReader 转 dataURL →
 * fetch 调用 Edge Function su-ai-vision → 渲染识别结果与站内珍宝匹配
 */
(function su_initVisionPage() {
  // 防御：全站配置缺失则不初始化
  if (!window.su_config || !window.su_config.su_supabaseUrl || !window.su_config.su_supabaseKey) {
    console.error('[su_vision] window.su_config 配置缺失，多模态识别不初始化');
    return;
  }

  const SU_API_URL = window.su_config.su_supabaseUrl + '/functions/v1/su-ai-vision';
  const SU_API_KEY = window.su_config.su_supabaseKey;
  const SU_MAX_SIZE = 4 * 1024 * 1024; // 图片大小上限 4MB

  const su_state = {
    su_dataUrl: '' // 已选图片的 base64 dataURL
  };

  const su_dom = {
    su_dropZone: document.getElementById('su_dropZone'),
    su_fileInput: document.getElementById('su_fileInput'),
    su_uploadEmpty: document.getElementById('su_uploadEmpty'),
    su_previewWrap: document.getElementById('su_previewWrap'),
    su_previewImg: document.getElementById('su_previewImg'),
    su_uploadError: document.getElementById('su_uploadError'),
    su_questionInput: document.getElementById('su_questionInput'),
    su_startBtn: document.getElementById('su_startBtn'),
    su_resultHint: document.getElementById('su_resultHint'),
    su_placeholder: document.getElementById('su_resultPlaceholder'),
    su_loading: document.getElementById('su_resultLoading'),
    su_resultCard: document.getElementById('su_resultCard'),
    su_matchedCard: document.getElementById('su_matchedCard'),
    su_resultError: document.getElementById('su_resultError')
  };

  // 防御：页面关键节点缺失则不初始化
  if (!su_dom.su_dropZone || !su_dom.su_startBtn) {
    console.error('[su_vision] 页面关键节点缺失，多模态识别不初始化');
    return;
  }

  /* ============ 上传区行内错误 ============ */
  const su_showUploadError = (su_text) => {
    su_dom.su_uploadError.hidden = false;
    su_dom.su_uploadError.textContent = su_text;
  };

  const su_hideUploadError = () => {
    su_dom.su_uploadError.hidden = true;
    su_dom.su_uploadError.textContent = '';
  };

  /* ============ 右栏状态切换 ============ */
  const su_setHint = (su_text) => {
    su_dom.su_resultHint.textContent = su_text;
  };

  // 隐藏右栏所有结果面板（切状态前统一清场）
  const su_hideAllPanels = () => {
    su_dom.su_placeholder.hidden = true;
    su_dom.su_loading.hidden = true;
    su_dom.su_resultCard.hidden = true;
    su_dom.su_matchedCard.hidden = true;
    su_dom.su_resultError.hidden = true;
  };

  const su_showPlaceholder = () => {
    su_hideAllPanels();
    su_dom.su_placeholder.hidden = false;
    su_setHint('等待上传图片');
  };

  const su_showLoading = () => {
    su_hideAllPanels();
    su_dom.su_loading.hidden = false;
    su_setHint('识别中…');
  };

  const su_showResultError = (su_text) => {
    su_hideAllPanels();
    su_dom.su_resultError.textContent = su_text;
    su_dom.su_resultError.hidden = false;
    su_setHint('识别失败');
  };

  /* ============ 图片校验与预览 ============ */
  const su_handleFile = (su_file) => {
    su_hideUploadError();
    if (!su_file) return;

    // 只接受图片类型
    if (!su_file.type || !su_file.type.startsWith('image/')) {
      console.error('[su_vision] 文件类型不是图片：', su_file.type);
      su_showUploadError('请选择图片文件（JPG / PNG / WebP）。');
      return;
    }
    // 4MB 大小限制
    if (su_file.size > SU_MAX_SIZE) {
      console.error('[su_vision] 图片超过 4MB 限制：', su_file.size, '字节');
      su_showUploadError('图片超过 4MB 限制，请压缩后重新选择。');
      return;
    }

    const su_reader = new FileReader();
    su_reader.onload = () => {
      su_state.su_dataUrl = String(su_reader.result || '');
      su_dom.su_previewImg.src = su_state.su_dataUrl;
      su_dom.su_uploadEmpty.hidden = true;
      su_dom.su_previewWrap.hidden = false;
      su_dom.su_startBtn.disabled = false;
      su_showPlaceholder();
      console.log('[su_vision] 图片读取成功：', su_file.name, su_file.size, '字节');
    };
    su_reader.onerror = () => {
      console.error('[su_vision] 图片读取失败：', su_reader.error);
      su_showUploadError('图片读取失败，请重新选择。');
    };
    su_reader.readAsDataURL(su_file);
  };

  /* ============ 通用小构件 ============ */
  const su_createBadge = (su_text, su_mod) => {
    const su_badge = document.createElement('span');
    su_badge.className = 'su_result__badge' + (su_mod ? ' ' + su_mod : '');
    su_badge.textContent = su_text;
    return su_badge;
  };

  /* ============ 渲染识别结果卡 ============ */
  const su_renderResult = (su_result) => {
    su_dom.su_resultCard.innerHTML = '';
    su_dom.su_resultCard.hidden = false;

    // 徽章行：是否书画 + 分类 + 朝代
    const su_badges = document.createElement('div');
    su_badges.className = 'su_result__badges';
    const su_isArt = Boolean(su_result.su_is_artwork);
    su_badges.appendChild(su_createBadge(su_isArt ? '书画作品' : '非书画', su_isArt ? 'su_result__badge--yes' : 'su_result__badge--no'));
    if (su_result.su_category_guess) {
      su_badges.appendChild(su_createBadge(su_result.su_category_guess, 'su_result__badge--category'));
    }
    if (su_result.su_dynasty_guess) {
      su_badges.appendChild(su_createBadge(su_result.su_dynasty_guess, 'su_result__badge--dynasty'));
    }

    const su_title = document.createElement('h3');
    su_title.className = 'su_result__title';
    su_title.textContent = su_result.su_title_guess || '未识别出作品名';

    const su_desc = document.createElement('p');
    su_desc.className = 'su_result__desc';
    su_desc.textContent = su_result.su_description || '暂无作品描述。';

    su_dom.su_resultCard.append(su_badges, su_title, su_desc);

    // 关键词标签组
    if (Array.isArray(su_result.su_tags) && su_result.su_tags.length > 0) {
      const su_tags = document.createElement('div');
      su_tags.className = 'su_result__tags';
      su_result.su_tags.forEach((su_tag) => {
        const su_tagItem = document.createElement('span');
        su_tagItem.className = 'su_result__tag';
        su_tagItem.textContent = String(su_tag);
        su_tags.appendChild(su_tagItem);
      });
      su_dom.su_resultCard.appendChild(su_tags);
    }
  };

  /* ============ 渲染站内珍宝匹配卡 ============ */
  const su_renderMatched = (su_matched) => {
    su_dom.su_matchedCard.innerHTML = '';

    const su_flag = document.createElement('p');
    su_flag.className = 'su_matched__flag';
    su_flag.textContent = '站内珍宝匹配';

    const su_link = document.createElement('a');
    su_link.className = 'su_matched__link';
    su_link.href = 'art-detail.html?id=' + encodeURIComponent(su_matched.su_id);

    const su_cover = document.createElement('div');
    su_cover.className = 'su_matched__cover';
    const su_img = document.createElement('img');
    su_img.src = su_matched.su_image || '';
    su_img.alt = su_matched.su_title || '站内珍宝图片';
    su_img.loading = 'lazy';
    su_img.addEventListener('error', () => {
      su_cover.classList.add('su_matched__cover--empty');
      su_img.remove();
    });
    su_cover.appendChild(su_img);

    const su_body = document.createElement('div');
    su_body.className = 'su_matched__body';

    const su_title = document.createElement('h3');
    su_title.className = 'su_matched__title';
    su_title.textContent = su_matched.su_title || '未知珍宝';

    const su_meta = document.createElement('p');
    su_meta.className = 'su_matched__meta';
    su_meta.textContent = [su_matched.su_author, su_matched.su_dynasty].filter(Boolean).join(' · ') || '作者与朝代暂缺';

    const su_more = document.createElement('span');
    su_more.className = 'su_matched__more';
    su_more.textContent = '查看详情 →';

    su_body.append(su_title, su_meta, su_more);
    su_link.append(su_cover, su_body);
    su_dom.su_matchedCard.append(su_flag, su_link);
    su_dom.su_matchedCard.hidden = false;
  };

  /* ============ 主流程：调用识别接口 ============ */
  const su_recognize = async () => {
    if (!su_state.su_dataUrl) {
      su_showUploadError('请先选择要识别的图片。');
      return;
    }

    su_hideUploadError();
    su_dom.su_startBtn.disabled = true;
    su_showLoading();

    // 组装请求体：可选提问非空时才携带 su_question
    const su_body = { su_image: su_state.su_dataUrl };
    const su_question = su_dom.su_questionInput.value.trim();
    if (su_question) {
      su_body.su_question = su_question;
    }
    console.log('[su_vision] 请求 su-ai-vision，su_question：', su_question || '（未填写）');

    try {
      const su_response = await fetch(SU_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + SU_API_KEY
        },
        body: JSON.stringify(su_body)
      });

      if (!su_response.ok) {
        throw new Error('接口响应异常：HTTP ' + su_response.status);
      }

      const su_data = await su_response.json();
      console.log('[su_vision] 服务器返回数据：', su_data);

      if (!su_data || su_data.code !== 0 || !su_data.data || !su_data.data.su_result) {
        throw new Error((su_data && su_data.message) ? su_data.message : '识别服务返回数据异常。');
      }

      // 渲染前统一清场，确保 loading 等其他面板被隐藏
      su_hideAllPanels();
      su_renderResult(su_data.data.su_result);
      su_setHint('识别完成');

      // 站内珍宝匹配：命中则渲染匹配卡，未命中保持隐藏
      if (su_data.data.su_matched) {
        su_renderMatched(su_data.data.su_matched);
        console.log('[su_vision] 站内珍宝匹配：', su_data.data.su_matched);
      } else {
        su_dom.su_matchedCard.hidden = true;
        console.log('[su_vision] 未匹配到站内珍宝');
      }
    } catch (su_err) {
      console.error('[su_vision] 识别失败：', su_err);
      su_showResultError(su_err && su_err.message ? '识别失败：' + su_err.message : '识别失败：网络异常或服务暂不可用，请稍后重试。');
    } finally {
      su_dom.su_startBtn.disabled = false;
    }
  };

  /* ============ 事件接线 ============ */
  // 点击上传区打开文件选择
  su_dom.su_dropZone.addEventListener('click', () => {
    su_dom.su_fileInput.click();
  });

  // 键盘可达性：Enter / 空格同样触发选择
  su_dom.su_dropZone.addEventListener('keydown', (su_evt) => {
    if (su_evt.key === 'Enter' || su_evt.key === ' ') {
      su_evt.preventDefault();
      su_dom.su_fileInput.click();
    }
  });

  // 文件选择变化
  su_dom.su_fileInput.addEventListener('change', (su_evt) => {
    const su_file = su_evt.target.files && su_evt.target.files[0];
    su_handleFile(su_file);
  });

  // 拖拽悬停高亮
  ['dragenter', 'dragover'].forEach((su_type) => {
    su_dom.su_dropZone.addEventListener(su_type, (su_evt) => {
      su_evt.preventDefault();
      su_dom.su_dropZone.classList.add('su_upload--drag');
    });
  });

  // 拖拽离开取消高亮
  ['dragleave', 'drop'].forEach((su_type) => {
    su_dom.su_dropZone.addEventListener(su_type, () => {
      su_dom.su_dropZone.classList.remove('su_upload--drag');
    });
  });

  // 拖放释放：取第一个文件识别
  su_dom.su_dropZone.addEventListener('drop', (su_evt) => {
    su_evt.preventDefault();
    const su_file = su_evt.dataTransfer && su_evt.dataTransfer.files && su_evt.dataTransfer.files[0];
    su_handleFile(su_file);
  });

  // 点击开始识别
  su_dom.su_startBtn.addEventListener('click', () => {
    su_recognize();
  });

  // 初始状态：右栏显示占位提示
  su_showPlaceholder();
  console.log('[su_vision] 多模态识别页初始化完成');
})();
