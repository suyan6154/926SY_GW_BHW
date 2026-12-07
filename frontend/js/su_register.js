/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 注册页：行内正则校验 + Canvas 图形验证码 + Supabase RPC（su_fn_register）
 */
(function su_initRegisterPage() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_usernameRegex = /^[A-Za-z0-9_]{3,16}$/;
  const su_passwordRegex = /^.{6,20}$/;
  const su_emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const su_dom = {
    su_form: document.getElementById('su_registerForm'),
    su_username: document.getElementById('su_registerUsername'),
    su_usernameError: document.getElementById('su_registerUsernameError'),
    su_password: document.getElementById('su_registerPassword'),
    su_passwordError: document.getElementById('su_registerPasswordError'),
    su_confirm: document.getElementById('su_registerConfirm'),
    su_confirmError: document.getElementById('su_registerConfirmError'),
    su_email: document.getElementById('su_registerEmail'),
    su_emailError: document.getElementById('su_registerEmailError'),
    su_captcha: document.getElementById('su_registerCaptcha'),
    su_captchaError: document.getElementById('su_registerCaptchaError'),
    su_captchaCanvas: document.getElementById('su_captchaCanvas'),
    su_submit: document.getElementById('su_registerSubmit'),
    su_message: document.getElementById('su_registerMessage')
  };

  /* ============ Canvas 图形验证码（与登录页同一套实现） ============ */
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

  function su_validateConfirm() {
    const su_value = su_dom.su_confirm.value;
    if (!su_value) {
      su_setFieldError(su_dom.su_confirm, su_dom.su_confirmError, '请再次输入密码');
      return false;
    }
    if (su_value !== su_dom.su_password.value) {
      su_setFieldError(su_dom.su_confirm, su_dom.su_confirmError, '两次输入的密码不一致');
      return false;
    }
    su_setFieldError(su_dom.su_confirm, su_dom.su_confirmError, '');
    return true;
  }

  function su_validateEmail() {
    const su_value = su_dom.su_email.value.trim();
    if (!su_value) {
      su_setFieldError(su_dom.su_email, su_dom.su_emailError, '请输入邮箱');
      return false;
    }
    if (!su_emailRegex.test(su_value)) {
      su_setFieldError(su_dom.su_email, su_dom.su_emailError, '请输入正确的邮箱地址');
      return false;
    }
    su_setFieldError(su_dom.su_email, su_dom.su_emailError, '');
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

  // 输入时清除对应行内错误与提示消息；改密码时同步清空确认密码错误
  su_dom.su_username.addEventListener('input', function () {
    su_setFieldError(su_dom.su_username, su_dom.su_usernameError, '');
  });
  su_dom.su_password.addEventListener('input', function () {
    su_setFieldError(su_dom.su_password, su_dom.su_passwordError, '');
  });
  su_dom.su_confirm.addEventListener('input', function () {
    su_setFieldError(su_dom.su_confirm, su_dom.su_confirmError, '');
  });
  su_dom.su_email.addEventListener('input', function () {
    su_setFieldError(su_dom.su_email, su_dom.su_emailError, '');
  });
  su_dom.su_captcha.addEventListener('input', function () {
    su_setFieldError(su_dom.su_captcha, su_dom.su_captchaError, '');
    su_clearMessage();
  });

  /* ============ 提交注册 ============ */
  su_dom.su_form.addEventListener('submit', async function (su_event) {
    su_event.preventDefault();
    su_clearMessage();

    const su_okUser = su_validateUsername();
    const su_okPass = su_validatePassword();
    const su_okConfirm = su_validateConfirm();
    const su_okEmail = su_validateEmail();
    const su_okCaptcha = su_validateCaptcha();
    if (!(su_okUser && su_okPass && su_okConfirm && su_okEmail && su_okCaptcha)) {
      return;
    }

    su_dom.su_submit.disabled = true;
    su_dom.su_submit.textContent = '注册中…';

    try {
      const su_res = await su_client.rpc('su_fn_register', {
        p_username: su_dom.su_username.value.trim(),
        p_password: su_dom.su_password.value,
        p_email: su_dom.su_email.value.trim()
      });

      if (su_res.error) {
        console.error('[su_register] 注册请求异常：', su_res.error);
        su_showMessage('网络异常，请稍后重试', 'error');
        su_drawCaptcha();
        su_dom.su_captcha.value = '';
        return;
      }

      const su_result = su_res.data;
      console.log('[su_register] 注册接口返回：', su_result);

      if (su_result && su_result.code === 0) {
        console.log('[su_register] 注册成功：', su_result.data);
        su_showMessage('注册成功，正在前往登录页…', 'success');
        setTimeout(function () {
          window.location.replace('login.html');
        }, 1200);
      } else {
        // 如用户名或邮箱已存在（code 409），显示服务端 message
        const su_msg = (su_result && su_result.message) || '注册失败，请稍后重试';
        console.log('[su_register] 注册失败：', su_result);
        su_showMessage(su_msg, 'error');
        su_drawCaptcha();
        su_dom.su_captcha.value = '';
      }
    } catch (su_err) {
      console.error('[su_register] 注册发生异常：', su_err);
      su_showMessage('网络异常，请稍后重试', 'error');
      su_drawCaptcha();
      su_dom.su_captcha.value = '';
    } finally {
      su_dom.su_submit.disabled = false;
      su_dom.su_submit.textContent = '注 册';
    }
  });
})();
