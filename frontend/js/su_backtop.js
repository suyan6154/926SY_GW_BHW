/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 返回顶部按钮（指导书表3-4：滚动监听效果）：
 * window scroll（passive）监听页面滚动，scrollY > 300 时在 AI 客服悬浮球正上方
 * 显示返回顶部按钮（透明度/位移过渡），点击后平滑滚回顶部。
 * 与 window.supabase 无关、不依赖，页面内容不满屏时保持隐藏。
 */
(function () {
  var su_logTag = '[su_backtop]';

  /* ============ 防御：重复加载不重复创建 ============ */
  if (document.getElementById('su_backtop')) {
    console.log(su_logTag + ' 返回顶部按钮已存在，跳过重复初始化');
    return;
  }

  var su_show_threshold = 300; // scrollY 超过该值显示按钮

  /* ============ DOM 构建（44px 圆形按钮，白色上箭头 SVG） ============ */
  var su_btn = document.createElement('button');
  su_btn.type = 'button';
  su_btn.id = 'su_backtop';
  su_btn.className = 'su_backtop';
  su_btn.setAttribute('aria-label', '返回顶部');
  su_btn.title = '返回顶部';
  su_btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<line x1="12" y1="19" x2="12" y2="5"></line>' +
    '<polyline points="5 12 12 5 19 12"></polyline>' +
    '</svg>';

  /* ============ 滚动监听：scrollY > 300 显示，否则隐藏 ============ */
  function su_onScroll() {
    if (window.scrollY > su_show_threshold) {
      su_btn.classList.add('su_backtop_show');
    } else {
      su_btn.classList.remove('su_backtop_show');
    }
  }

  /* ============ 初始化 ============ */
  function su_init() {
    // 再次防御（DOMContentLoaded 后执行时复查一次）
    if (document.getElementById('su_backtop')) {
      console.log(su_logTag + ' 返回顶部按钮已存在，跳过重复初始化');
      return;
    }
    document.body.appendChild(su_btn);

    // 点击平滑滚回顶部
    su_btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // window scroll 被动监听
    window.addEventListener('scroll', su_onScroll, { passive: true });
    su_onScroll();

    console.log(su_logTag + ' 返回顶部按钮初始化完成');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', su_init);
  } else {
    su_init();
  }
})();
