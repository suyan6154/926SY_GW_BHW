/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 登录页：行内正则校验 + Canvas 图形验证码 + Supabase RPC（su_fn_login）
 */
(function su_initLoginPage() {
  // 解析 next 参数（仅允许 admin.html，其余回个人主页，防开放重定向）
  const su_next = new URLSearchParams(window.location.search).get('next') === 'admin.html'
    ? 'admin.html'
    : 'profile.html';
  // 已登录（localStorage 存在 su_login_user）直接跳转目标页
  if (localStorage.getItem('su_login_user')) {
    window.location.replace(su_next);
    return;
  }

  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_usernameRegex = /^[A-Za-z0-9_]{3,16}$/;
  const su_passwordRegex = /^.{6,20}$/;

  const su_dom = {
    su_form: document.getElementById('su_loginForm'),
    su_username: document.getElementById('su_loginUsername'),
    su_usernameError: document.getElementById('su_loginUsernameError'),
    su_password: document.getElementById('su_loginPassword'),
    su_passwordError: document.getElementById('su_loginPasswordError'),
    su_captcha: document.getElementById('su_loginCaptcha'),
    su_captchaError: document.getElementById('su_loginCaptchaError'),
    su_captchaCanvas: document.getElementById('su_captchaCanvas'),
    su_submit: document.getElementById('su_loginSubmit'),
    su_message: document.getElementById('su_loginMessage')
  };

  /* ============ Canvas 图形验证码 ============ */
  const su_captchaState = { su_code: '' };
  // 去掉易混淆的 0/O、1/I/l，降低辨识难度
  const su_captchaChars = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const su_captchaColors = ['#5ad1ff', '#a779ff', '#7dffb2', '#ffd166'];

  function su_randomInt(su_max) {
    return Math.floor(Math.random() * su_max);
  }

  /** 绘制 4 位验证码：渐变背景 + 旋转字符 + 干扰线 + 噪点 */
  function su_drawCaptcha() {
    let su_code = '';
    for (let i = 0; i < 4; i++) {
      su_code += su_captchaChars.charAt(su_randomInt(su_captchaChars.length));
    }
    su_captchaState.su_code = su_code;

    const su_canvas = su_dom.su_captchaCanvas;
    const su_ctx = su_canvas.getContext('2d');
    const su_w = su_canvas.width;
    const su_h = su_canvas.height;

    // 背景
    const su_grad = su_ctx.createLinearGradient(0, 0, su_w, su_h);
    su_grad.addColorStop(0, '#101a33');
    su_grad.addColorStop(1, '#1c2c54');
    su_ctx.fillStyle = su_grad;
    su_ctx.fillRect(0, 0, su_w, su_h);

    // 干扰线
    for (let i = 0; i < 4; i++) {
      su_ctx.strokeStyle = 'rgba(90, 209, 255, ' + (0.18 + Math.random() * 0.2).toFixed(2) + ')';
      su_ctx.lineWidth = 1;
      su_ctx.beginPath();
      su_ctx.moveTo(su_randomInt(su_w), su_randomInt(su_h));
      su_ctx.bezierCurveTo(
        su_randomInt(su_w), su_randomInt(su_h),
        su_randomInt(su_w), su_randomInt(su_h),
        su_randomInt(su_w), su_randomInt(su_h)
      );
      su_ctx.stroke();
    }

    // 字符（随机位置微偏移 + 随机旋转 + 随机颜色）
    for (let i = 0; i < 4; i++) {
      su_ctx.save();
      su_ctx.translate(18 + i * 27 + (Math.random() * 6 - 3), su_h / 2 + (Math.random() * 6 - 3));
      su_ctx.rotate((Math.random() - 0.5) * 0.5);
      su_ctx.font = 'bold ' + (20 + su_randomInt(5)) + 'px "Segoe UI", "Microsoft YaHei", sans-serif';
      su_ctx.textAlign = 'center';
      su_ctx.textBaseline = 'middle';
      su_ctx.fillStyle = su_captchaColors[su_randomInt(su_captchaColors.length)];
      su_ctx.fillText(su_code.charAt(i), 0, 0);
      su_ctx.restore();
    }

    // 噪点
    for (let i = 0; i < 26; i++) {
      su_ctx.fillStyle = 'rgba(233, 238, 252, ' + (0.08 + Math.random() * 0.2).toFixed(2) + ')';
      su_ctx.fillRect(su_randomInt(su_w), su_randomInt(su_h), 1.5, 1.5);
    }
  }

  su_dom.su_captchaCanvas.addEventListener('click', su_drawCaptcha);
  su_drawCaptcha();

  /* ============ 行内校验 ============ */
  function su_setFieldError(su_input, su_errorEl, su_text) {
    su_errorEl.textContent = su_text;
    su_input.classList.toggle('su_input--invalid', Boolean(su_text));
  }

  function su_clearMessage() {
    su_dom.su_message.className = 'su_form-message';
    su_dom.su_message.textContent = '';
  }

  function su_showMessage(su_text, su_type) {
    su_dom.su_message.className = 'su_form-message su_form-message--' + su_type;
    su_dom.su_message.textContent = su_text;
  }

  function su_validateUsername() {
    const su_value = su_dom.su_username.value.trim();
    if (!su_value) {
      su_setFieldError(su_dom.su_username, su_dom.su_usernameError, '请输入用户名');
      return false;
    }
    if (!su_usernameRegex.test(su_value)) {
      su_setFieldError(su_dom.su_username, su_dom.su_usernameError, '用户名需为 3-16 位字母、数字或下划线');
      return false;
    }
    su_setFieldError(su_dom.su_username, su_dom.su_usernameError, '');
    return true;
  }

  function su_validatePassword() {
    const su_value = su_dom.su_password.value;
    if (!su_value) {
      su_setFieldError(su_dom.su_password, su_dom.su_passwordError, '请输入密码');
      return false;
    }
    if (!su_passwordRegex.test(su_value)) {
      su_setFieldError(su_dom.su_password, su_dom.su_passwordError, '密码长度需为 6-20 位');
      return false;
    }
    su_setFieldError(su_dom.su_password, su_dom.su_passwordError, '');
    return true;
  }

  function su_validateCaptcha() {
    const su_value = su_dom.su_captcha.value.trim();
    if (!su_value) {
      su_setFieldError(su_dom.su_captcha, su_dom.su_captchaError, '请输入验证码');
      return false;
    }
    if (su_value.toLowerCase() !== su_captchaState.su_code.toLowerCase()) {
      su_drawCaptcha();
      su_dom.su_captcha.value = '';
      su_setFieldError(su_dom.su_captcha, su_dom.su_captchaError, '验证码不正确，已刷新，请重新输入');
      return false;
    }
    su_setFieldError(su_dom.su_captcha, su_dom.su_captchaError, '');
    return true;
  }

  // 输入时清除对应行内错误与提示消息
  su_dom.su_username.addEventListener('input', function () {
    su_setFieldError(su_dom.su_username, su_dom.su_usernameError, '');
  });
  su_dom.su_password.addEventListener('input', function () {
    su_setFieldError(su_dom.su_password, su_dom.su_passwordError, '');
  });
  su_dom.su_captcha.addEventListener('input', function () {
    su_setFieldError(su_dom.su_captcha, su_dom.su_captchaError, '');
    su_clearMessage();
  });

  /* ============ 提交登录 ============ */
  su_dom.su_form.addEventListener('submit', async function (su_event) {
    su_event.preventDefault();
    su_clearMessage();

    const su_okUser = su_validateUsername();
    const su_okPass = su_validatePassword();
    const su_okCaptcha = su_validateCaptcha();
    if (!(su_okUser && su_okPass && su_okCaptcha)) {
      return;
    }

    su_dom.su_submit.disabled = true;
    su_dom.su_submit.textContent = '登录中…';

    try {
      const su_res = await su_client.rpc('su_fn_login', {
        p_username: su_dom.su_username.value.trim(),
        p_password: su_dom.su_password.value
      });

      if (su_res.error) {
        console.error('[su_login] 登录请求异常：', su_res.error);
        su_showMessage('网络异常，请稍后重试', 'error');
        su_drawCaptcha();
        su_dom.su_captcha.value = '';
        return;
      }

      const su_result = su_res.data;
      console.log('[su_login] 登录接口返回：', su_result);

      if (su_result && su_result.code === 0 && su_result.data) {
        localStorage.setItem('su_login_user', JSON.stringify(su_result.data));
        console.log('[su_login] 登录成功，已写入 localStorage 键 su_login_user：', su_result.data);
        su_showMessage(su_next === 'admin.html' ? '登录成功，正在进入后台管理…' : '登录成功，正在跳转个人主页…', 'success');
        setTimeout(function () {
          window.location.replace(su_next);
        }, 600);
      } else {
        const su_msg = (su_result && su_result.message) || '登录失败，请稍后重试';
        console.log('[su_login] 登录失败：', su_result);
        su_showMessage(su_msg, 'error');
        su_drawCaptcha();
        su_dom.su_captcha.value = '';
      }
    } catch (su_err) {
      console.error('[su_login] 登录发生异常：', su_err);
      su_showMessage('网络异常，请稍后重试', 'error');
      su_drawCaptcha();
      su_dom.su_captcha.value = '';
    } finally {
      su_dom.su_submit.disabled = false;
      su_dom.su_submit.textContent = '登 录';
    }
  });
})();
