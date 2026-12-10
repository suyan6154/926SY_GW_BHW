/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 数据库连接页：
 * A 连接信息（URL / 项目 ID / Key 掩码展示 / REST 连接测试）
 * B 六表数据概览（supabase-js count:'exact' 统计）
 * C 文件上传（su_ai_files 表）与 AI 知识库问答（Edge Function su-ai-chat）
 */
(function su_initDatabasePage() {
  const SU_LOG_TAG = '[su_database]';
  const SU_MAX_FILE_SIZE = 10 * 1024 * 1024; // 上传文件大小上限：10MB（PDF/DOCX 体积较大）
  const SU_ALLOWED_EXT = ['txt', 'md', 'csv', 'json', 'pdf', 'docx']; // 允许上传的扩展名
  const SU_STAT_TABLES = ['su_works', 'su_categories', 'su_news', 'su_users', 'su_favorites', 'su_comments'];
  const SU_AI_ERROR_TEXT = '小珍暂时走神了，请稍后再问。';

  /* ============ 防御：依赖缺失则不初始化 ============ */
  if (!window.supabase || !window.su_config) {
    console.error(SU_LOG_TAG + ' window.supabase 或 su_config 缺失，数据库连接页不初始化');
    return;
  }

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_dom = {
    su_connUrl: document.getElementById('su_connUrl'),
    su_connProjectId: document.getElementById('su_connProjectId'),
    su_connKey: document.getElementById('su_connKey'),
    su_connState: document.getElementById('su_connState'),
    su_testBtn: document.getElementById('su_testBtn'),
    su_statGrid: document.getElementById('su_statGrid'),
    su_fileInput: document.getElementById('su_fileInput'),
    su_uploadBtn: document.getElementById('su_uploadBtn'),
    su_uploadTip: document.getElementById('su_uploadTip'),
    su_fileCount: document.getElementById('su_fileCount'),
    su_fileList: document.getElementById('su_fileList'),
    su_aiInput: document.getElementById('su_aiInput'),
    su_aiAskBtn: document.getElementById('su_aiAskBtn'),
    su_aiMsgs: document.getElementById('su_aiMsgs')
  };

  /* ============ A 连接信息 ============ */

  /** 从 Supabase URL 提取项目 ID（子域名） */
  function su_getProjectId() {
    try {
      return new URL(window.su_config.su_supabaseUrl).hostname.split('.')[0];
    } catch (su_err) {
      console.error(SU_LOG_TAG + ' 解析项目 ID 失败：', su_err);
      return '--';
    }
  }

  /** 渲染连接信息（Key 仅显示前 12 位 + 密文） */
  function su_renderConnInfo() {
    const su_projectId = su_getProjectId();
    su_dom.su_connUrl.textContent = window.su_config.su_supabaseUrl;
    su_dom.su_connProjectId.textContent = su_projectId;
    su_dom.su_connKey.textContent = window.su_config.su_supabaseKey.slice(0, 12) + '••••••••••••';
    console.log(SU_LOG_TAG + ' 连接信息：', {
      su_url: window.su_config.su_supabaseUrl,
      su_projectId: su_projectId
    });
  }

  /** 测试连接：HEAD 请求 REST 接口 su_works?limit=1，统计响应延迟 */
  async function su_testConnection() {
    su_dom.su_testBtn.disabled = true;
    su_dom.su_connState.className = 'su_db-conn__state';
    su_dom.su_connState.textContent = '测试中…';

    const su_start = performance.now();
    try {
      const su_response = await fetch(window.su_config.su_supabaseUrl + '/rest/v1/su_works?limit=1', {
        method: 'HEAD',
        headers: {
          apikey: window.su_config.su_supabaseKey,
          Authorization: 'Bearer ' + window.su_config.su_supabaseKey
        }
      });
      const su_cost = Math.round(performance.now() - su_start);
      console.log(SU_LOG_TAG + ' 测试连接返回状态：', su_response.status, '延迟：', su_cost, 'ms');
      if (su_response.ok) {
        su_dom.su_connState.textContent = '连接成功 · 延迟 ' + su_cost + ' ms';
        su_dom.su_connState.classList.add('su_db-conn__state--ok');
      } else {
        su_dom.su_connState.textContent = '连接失败 · HTTP ' + su_response.status;
        su_dom.su_connState.classList.add('su_db-conn__state--fail');
      }
    } catch (su_err) {
      console.error(SU_LOG_TAG + ' 测试连接失败：', su_err);
      su_dom.su_connState.textContent = '连接失败 · 网络异常';
      su_dom.su_connState.classList.add('su_db-conn__state--fail');
    } finally {
      su_dom.su_testBtn.disabled = false;
    }
  }

  /* ============ B 数据概览 ============ */

  /** 创建单个统计卡片，返回行数元素 */
  function su_createStatCard(su_table) {
    const su_item = document.createElement('div');
    su_item.className = 'su_db-stat';

    const su_name = document.createElement('span');
    su_name.className = 'su_db-stat__name';
    su_name.textContent = su_table;

    const su_count = document.createElement('strong');
    su_count.className = 'su_db-stat__count';
    su_count.textContent = '--';

    su_item.append(su_name, su_count);
    su_dom.su_statGrid.appendChild(su_item);
    return su_count;
  }

  /** 逐表统计行数（head:true 只取 count，不拉取数据）；su_users 受 RLS 保护，改走 su_fn_stats 统计 RPC */
  async function su_loadStats() {
    for (const su_table of SU_STAT_TABLES) {
      const su_countEl = su_createStatCard(su_table);
      if (su_table === 'su_users') {
        const su_stats = await su_client.rpc('su_fn_stats');
        const su_obj = Array.isArray(su_stats.data) ? (su_stats.data[0] ?? {}) : (su_stats.data ?? {});
        const su_d = su_obj.data ?? su_obj;
        console.log(SU_LOG_TAG + ' su_users 行数统计（RPC）：', su_d.users_total);
        su_countEl.textContent = String(su_d.users_total ?? '--');
        continue;
      }
      const su_response = await su_client
        .from(su_table)
        .select('*', { count: 'exact', head: true });
      if (su_response.error) {
        console.error(SU_LOG_TAG + ' 统计 ' + su_table + ' 失败：', su_response.error);
        continue;
      }
      console.log(SU_LOG_TAG + ' ' + su_table + ' 行数统计：', su_response.count);
      su_countEl.textContent = String(su_response.count);
    }
  }

  /* ============ C 文件上传 ============ */

  /** 时间格式化（东八区，含时分） */
  function su_formatDate(su_value) {
    return new Intl.DateTimeFormat('zh-CN', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(su_value));
  }

  /** 文件大小格式化 */
  function su_formatSize(su_bytes) {
    if (!Number(su_bytes) || su_bytes < 1024) return su_bytes + ' B';
    return (su_bytes / 1024).toFixed(1) + ' KB';
  }

  /** 显示上传提示信息 */
  function su_showUploadTip(su_text, su_isError) {
    su_dom.su_uploadTip.hidden = false;
    su_dom.su_uploadTip.textContent = su_text;
    su_dom.su_uploadTip.classList.toggle('su_db-upload__tip--error', Boolean(su_isError));
  }

  /** FileReader 读取文本的 Promise 封装 */
  function su_readFileAsText(su_file) {
    return new Promise(function (su_resolve, su_reject) {
      const su_reader = new FileReader();
      su_reader.onload = function () {
        su_resolve(String(su_reader.result || ''));
      };
      su_reader.onerror = function () {
        su_reject(su_reader.error || new Error('文件读取失败'));
      };
      su_reader.readAsText(su_file);
    });
  }

  /** FileReader 读取二进制 ArrayBuffer 的 Promise 封装（PDF/DOCX 解析用） */
  function su_readFileAsArrayBuffer(su_file) {
    return new Promise(function (su_resolve, su_reject) {
      const su_reader = new FileReader();
      su_reader.onload = function () {
        su_resolve(su_reader.result);
      };
      su_reader.onerror = function () {
        su_reject(su_reader.error || new Error('文件读取失败'));
      };
      su_reader.readAsArrayBuffer(su_file);
    });
  }

  /** 用本地 pdf.js 提取 PDF 全文（逐页拼接文本） */
  async function su_extractPdfText(su_file) {
    if (!window.pdfjsLib) {
      throw new Error('pdf.js 库未加载');
    }
    // worker 与主库同目录（本地文件，禁止 CDN）
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/libs/pdf.worker.min.js';
    const su_buffer = await su_readFileAsArrayBuffer(su_file);
    const su_doc = await window.pdfjsLib.getDocument({ data: su_buffer }).promise;
    let su_text = '';
    for (let su_page = 1; su_page <= su_doc.numPages; su_page += 1) {
      const su_pageObj = await su_doc.getPage(su_page);
      const su_textContent = await su_pageObj.getTextContent();
      su_text += su_textContent.items.map(function (su_item) {
        return su_item.str || '';
      }).join(' ') + '\n';
    }
    console.log(SU_LOG_TAG + ' PDF 解析完成：' + su_doc.numPages + ' 页，' + su_text.length + ' 字');
    return su_text;
  }

  /** 用本地 mammoth 提取 DOCX 全文（纯文本） */
  async function su_extractDocxText(su_file) {
    if (!window.mammoth) {
      throw new Error('mammoth 库未加载');
    }
    const su_buffer = await su_readFileAsArrayBuffer(su_file);
    const su_result = await window.mammoth.extractRawText({ arrayBuffer: su_buffer });
    console.log(SU_LOG_TAG + ' DOCX 解析完成：' + (su_result.value || '').length + ' 字');
    return String(su_result.value || '');
  }

  /** 校验扩展名与大小，返回错误文案（空串表示通过） */
  function su_validateFile(su_file) {
    const su_ext = (su_file.name.split('.').pop() || '').toLowerCase();
    if (!SU_ALLOWED_EXT.includes(su_ext)) {
      return '仅支持 ' + SU_ALLOWED_EXT.join(' / ') + ' 格式文件';
    }
    if (su_file.size > SU_MAX_FILE_SIZE) {
      return '文件大小不能超过 10MB（当前 ' + su_formatSize(su_file.size) + '）';
    }
    return '';
  }

  /** 上传文件：读取文本后写入 su_ai_files 表 */
  async function su_uploadFile() {
    const su_file = su_dom.su_fileInput.files && su_dom.su_fileInput.files[0];
    if (!su_file) {
      su_showUploadTip('请先选择要上传的文件。', true);
      return;
    }

    const su_invalid = su_validateFile(su_file);
    if (su_invalid) {
      console.error(SU_LOG_TAG + ' 文件校验未通过：', su_invalid);
      su_showUploadTip(su_invalid, true);
      return;
    }

    su_dom.su_uploadBtn.disabled = true;
    su_showUploadTip('正在上传「' + su_file.name + '」…', false);
    try {
      // 按扩展名分支：PDF/DOCX 走本地解析库提取文本，其余按纯文本读取
      const su_ext = (su_file.name.split('.').pop() || '').toLowerCase();
      let su_content = '';
      if (su_ext === 'pdf') {
        su_content = await su_extractPdfText(su_file);
      } else if (su_ext === 'docx') {
        su_content = await su_extractDocxText(su_file);
      } else {
        su_content = await su_readFileAsText(su_file);
      }
      if (!su_content.trim()) {
        su_showUploadTip('「' + su_file.name + '」解析后没有可用的文本内容（可能是扫描件或空文档）。', true);
        return;
      }
      const su_response = await su_client.from('su_ai_files').insert({
        su_filename: su_file.name,
        su_mime: su_file.type || 'text/plain',
        su_size: su_file.size,
        su_content: su_content,
        su_storage_path: null
      });
      if (su_response.error) {
        console.error(SU_LOG_TAG + ' 文件上传失败：', su_response.error);
        su_showUploadTip('上传失败：' + su_response.error.message, true);
        return;
      }
      console.log(SU_LOG_TAG + ' 文件上传返回：', su_response);
      su_showUploadTip('「' + su_file.name + '」上传成功。', false);
      su_dom.su_fileInput.value = '';
      await su_loadFiles();
    } catch (su_err) {
      console.error(SU_LOG_TAG + ' 文件读取/上传异常：', su_err);
      su_showUploadTip('上传异常，请重试。', true);
    } finally {
      su_dom.su_uploadBtn.disabled = false;
    }
  }

  /** 渲染单条文件行：文件名 / 大小 / 时间 / 内容前 60 字 */
  function su_createFileRow(su_item) {
    const su_row = document.createElement('div');
    su_row.className = 'su_db-file';

    const su_head = document.createElement('div');
    su_head.className = 'su_db-file__head';

    const su_name = document.createElement('span');
    su_name.className = 'su_db-file__name';
    su_name.textContent = su_item.su_filename || '未命名文件';

    const su_meta = document.createElement('span');
    su_meta.className = 'su_db-file__meta';
    su_meta.textContent = su_formatSize(su_item.su_size) + ' · ' +
      (su_item.su_created_at ? su_formatDate(su_item.su_created_at) : '--');

    su_head.append(su_name, su_meta);

    const su_preview = document.createElement('p');
    su_preview.className = 'su_db-file__preview';
    const su_text = String(su_item.su_content || '').replace(/\s+/g, ' ').trim();
    su_preview.textContent = su_text
      ? su_text.slice(0, 60) + (su_text.length > 60 ? '…' : '')
      : '（暂无内容）';

    su_row.append(su_head, su_preview);
    return su_row;
  }

  /** 读取并渲染已上传文件列表（按 su_id 倒序） */
  async function su_loadFiles() {
    const su_response = await su_client
      .from('su_ai_files')
      .select('*')
      .order('su_id', { ascending: false });

    su_dom.su_fileList.innerHTML = '';
    if (su_response.error) {
      console.error(SU_LOG_TAG + ' 文件列表加载失败：', su_response.error);
      su_dom.su_fileCount.textContent = '';
      const su_failed = document.createElement('p');
      su_failed.className = 'su_db-files__empty';
      su_failed.textContent = '文件列表加载失败，请稍后重试。';
      su_dom.su_fileList.appendChild(su_failed);
      return;
    }

    console.log(SU_LOG_TAG + ' 服务器返回的文件列表：', su_response.data);
    const su_files = su_response.data || [];
    su_dom.su_fileCount.textContent = '共 ' + su_files.length + ' 个';

    if (su_files.length === 0) {
      const su_empty = document.createElement('p');
      su_empty.className = 'su_db-files__empty';
      su_empty.textContent = '还没有上传文件，先传一个 .txt / .md / .csv / .json 试试。';
      su_dom.su_fileList.appendChild(su_empty);
      return;
    }

    const su_fragment = document.createDocumentFragment();
    su_files.forEach(function (su_item) {
      su_fragment.appendChild(su_createFileRow(su_item));
    });
    su_dom.su_fileList.appendChild(su_fragment);
  }

  /* ============ C AI 知识库问答 ============ */

  /** 对话区滚动到底部 */
  function su_scrollBottom() {
    su_dom.su_aiMsgs.scrollTop = su_dom.su_aiMsgs.scrollHeight;
  }

  /** 追加一条对话气泡 */
  function su_appendBubble(su_role, su_text) {
    const su_bubble = document.createElement('div');
    su_bubble.className = 'su_db-ai__bubble ' +
      (su_role === 'user' ? 'su_db-ai__bubble--user' : 'su_db-ai__bubble--bot');
    su_bubble.textContent = su_text;
    su_dom.su_aiMsgs.appendChild(su_bubble);
    su_scrollBottom();
    return su_bubble;
  }

  /** 追加加载中气泡（三点动画） */
  function su_appendLoading() {
    const su_bubble = document.createElement('div');
    su_bubble.className = 'su_db-ai__bubble su_db-ai__bubble--bot';
    const su_dots = document.createElement('span');
    su_dots.className = 'su_db-ai__dots';
    su_dots.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));
    su_bubble.appendChild(su_dots);
    su_dom.su_aiMsgs.appendChild(su_bubble);
    su_scrollBottom();
    return su_bubble;
  }

  /** 渲染来源标签（渲染逻辑参考 js/su_ai_chat.js 的 su_sources 处理） */
  function su_appendSources(su_bubble, su_sources) {
    if (!Array.isArray(su_sources) || su_sources.length === 0) return;
    const su_row = document.createElement('div');
    su_row.className = 'su_db-ai__source';
    su_row.appendChild(document.createTextNode('🔎 数据来源：'));
    su_sources.forEach(function (su_src) {
      if (!su_src || !su_src.su_page) return;
      const su_link = document.createElement('a');
      su_link.className = 'su_db-ai__source-link';
      su_link.href = su_src.su_page;
      su_link.textContent = su_src.su_label || su_src.su_page;
      su_row.appendChild(su_link);
    });
    if (su_row.childNodes.length > 1) {
      if (su_bubble.nextSibling) su_dom.su_aiMsgs.insertBefore(su_row, su_bubble.nextSibling);
      else su_dom.su_aiMsgs.appendChild(su_row);
      su_scrollBottom();
    }
  }

  /** 向 Edge Function su-ai-chat 发起知识库问答（fetch 直连，单条用户消息） */
  async function su_askAi() {
    const su_question = su_dom.su_aiInput.value.trim();
    if (!su_question) return;

    su_dom.su_aiInput.value = '';
    su_dom.su_aiAskBtn.disabled = true;
    su_appendBubble('user', su_question);
    const su_loading = su_appendLoading();

    try {
      const su_response = await fetch(window.su_config.su_supabaseUrl + '/functions/v1/su-ai-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: window.su_config.su_supabaseKey,
          Authorization: 'Bearer ' + window.su_config.su_supabaseKey
        },
        body: JSON.stringify({
          su_messages: [{ su_role: 'user', su_content: su_question }]
        })
      });
      const su_data = await su_response.json();
      console.log(SU_LOG_TAG + ' su-ai-chat 接口返回：', su_data);
      if (su_data && su_data.code === 0 && su_data.data && su_data.data.su_reply) {
        su_loading.textContent = su_data.data.su_reply;
        su_appendSources(su_loading, su_data.data.su_sources);
      } else {
        console.error(SU_LOG_TAG + ' 接口返回异常：', su_data);
        su_loading.textContent = SU_AI_ERROR_TEXT;
      }
    } catch (su_err) {
      console.error(SU_LOG_TAG + ' 调用 su-ai-chat 失败：', su_err);
      su_loading.textContent = SU_AI_ERROR_TEXT;
    } finally {
      su_dom.su_aiAskBtn.disabled = false;
      su_dom.su_aiInput.focus();
    }
  }

  /* ============ 事件接线 ============ */
  su_dom.su_testBtn.addEventListener('click', function () {
    su_testConnection();
  });
  su_dom.su_uploadBtn.addEventListener('click', function () {
    su_uploadFile();
  });
  su_dom.su_aiAskBtn.addEventListener('click', function () {
    su_askAi();
  });
  su_dom.su_aiInput.addEventListener('keydown', function (su_event) {
    if (su_event.key === 'Enter') su_askAi();
  });

  /* ============ 初始化 ============ */
  su_renderConnInfo();
  su_appendBubble('bot', '知识库问答已就绪，上传文件后即可向我提问文件内容～');
  su_loadStats();
  su_loadFiles();
  console.log(SU_LOG_TAG + ' 数据库连接页初始化完成');
})();
