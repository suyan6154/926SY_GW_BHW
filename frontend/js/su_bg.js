/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash */

'use strict';

/**
 * 首页 canvas 背景动画：漂浮粒子 + 近距离连线 + 鼠标轻微排斥
 */
(function su_initBackground() {
  const su_canvas = document.getElementById('su_canvas');
  if (!su_canvas || !su_canvas.getContext) {
    return;
  }

  const su_ctx = su_canvas.getContext('2d');
  const su_colors = ['#5ad1ff', '#a779ff', '#8ef0d2'];
  const su_linkDistance = 132;
  const su_pointerDistance = 118;
  const su_reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const su_particles = [];
  const su_pointer = { su_x: -9999, su_y: -9999, su_active: false };

  let su_width = 0;
  let su_height = 0;
  let su_dpr = 1;
  let su_lastTime = 0;
  let su_resizePending = false;

  function su_random(min, max) {
    return Math.random() * (max - min) + min;
  }

  /** 按窗口尺寸与像素比设置画布 */
  function su_measure() {
    su_dpr = Math.min(window.devicePixelRatio || 1, 2);
    su_width = window.innerWidth;
    su_height = window.innerHeight;
    su_canvas.width = Math.round(su_width * su_dpr);
    su_canvas.height = Math.round(su_height * su_dpr);
    su_canvas.style.width = su_width + 'px';
    su_canvas.style.height = su_height + 'px';
    su_ctx.setTransform(su_dpr, 0, 0, su_dpr, 0, 0);
  }

  /** 依据屏幕面积生成粒子 */
  function su_createParticles() {
    const su_total = Math.max(34, Math.min(120, Math.round((su_width * su_height) / 19000)));
    su_particles.length = 0;
    for (let su_i = 0; su_i < su_total; su_i++) {
      su_particles.push({
        su_x: su_random(0, su_width),
        su_y: su_random(0, su_height),
        su_vx: su_random(-0.22, 0.22),
        su_vy: su_random(-0.22, 0.22),
        su_radius: su_random(0.9, 2.4),
        su_color: su_colors[su_i % su_colors.length]
      });
    }
  }

  /** 绘制粒子之间的连线 */
  function su_drawLinks() {
    for (let su_i = 0; su_i < su_particles.length; su_i++) {
      const su_a = su_particles[su_i];
      for (let su_j = su_i + 1; su_j < su_particles.length; su_j++) {
        const su_b = su_particles[su_j];
        const su_dx = su_a.su_x - su_b.su_x;
        const su_dy = su_a.su_y - su_b.su_y;
        const su_distance = Math.hypot(su_dx, su_dy);
        if (su_distance >= su_linkDistance) {
          continue;
        }
        const su_alpha = (1 - su_distance / su_linkDistance) * 0.4;
        su_ctx.strokeStyle = 'rgba(112, 196, 255, ' + su_alpha.toFixed(3) + ')';
        su_ctx.lineWidth = 1;
        su_ctx.beginPath();
        su_ctx.moveTo(su_a.su_x, su_a.su_y);
        su_ctx.lineTo(su_b.su_x, su_b.su_y);
        su_ctx.stroke();
      }
    }
  }

  /** 绘制粒子本体 */
  function su_drawParticles() {
    for (let su_i = 0; su_i < su_particles.length; su_i++) {
      const su_particle = su_particles[su_i];
      su_ctx.beginPath();
      su_ctx.fillStyle = su_particle.su_color;
      su_ctx.globalAlpha = 0.75;
      su_ctx.arc(su_particle.su_x, su_particle.su_y, su_particle.su_radius, 0, Math.PI * 2);
      su_ctx.fill();
      su_ctx.globalAlpha = 1;
    }
  }

  /** 更新粒子位置 */
  function su_updateParticles(su_step) {
    for (let su_i = 0; su_i < su_particles.length; su_i++) {
      const su_particle = su_particles[su_i];

      if (su_pointer.su_active) {
        const su_dx = su_particle.su_x - su_pointer.su_x;
        const su_dy = su_particle.su_y - su_pointer.su_y;
        const su_distance = Math.hypot(su_dx, su_dy);
        if (su_distance > 0.01 && su_distance < su_pointerDistance) {
          const su_force = (1 - su_distance / su_pointerDistance) * 0.9;
          su_particle.su_x += (su_dx / su_distance) * su_force * su_step;
          su_particle.su_y += (su_dy / su_distance) * su_force * su_step;
        }
      }

      su_particle.su_x += su_particle.su_vx * su_step;
      su_particle.su_y += su_particle.su_vy * su_step;

      if (su_particle.su_x < 0 || su_particle.su_x > su_width) {
        su_particle.su_vx *= -1;
        su_particle.su_x = Math.min(Math.max(su_particle.su_x, 0), su_width);
      }
      if (su_particle.su_y < 0 || su_particle.su_y > su_height) {
        su_particle.su_vy *= -1;
        su_particle.su_y = Math.min(Math.max(su_particle.su_y, 0), su_height);
      }
    }
  }

  /** 单帧绘制 */
  function su_drawFrame(su_step) {
    su_ctx.clearRect(0, 0, su_width, su_height);
    su_updateParticles(su_step);
    su_drawLinks();
    su_drawParticles();
  }

  /** 动画循环 */
  function su_loop(su_time) {
    const su_step = Math.min((su_time - su_lastTime) / 16.67 || 1, 3);
    su_lastTime = su_time;
    su_drawFrame(su_step);
    window.requestAnimationFrame(su_loop);
  }

  /** 窗口尺寸变化 */
  function su_handleResize() {
    if (su_resizePending) {
      return;
    }
    su_resizePending = true;
    window.requestAnimationFrame(function () {
      su_resizePending = false;
      su_measure();
      su_createParticles();
      if (su_reduceMotion) {
        su_drawFrame(1);
      }
    });
  }

  /** 鼠标位置（用于轻微排斥） */
  function su_handlePointerMove(su_event) {
    su_pointer.su_x = su_event.clientX;
    su_pointer.su_y = su_event.clientY;
    su_pointer.su_active = true;
  }

  function su_handlePointerLeave() {
    su_pointer.su_active = false;
  }

  su_measure();
  su_createParticles();

  if (su_reduceMotion) {
    su_drawFrame(1);
    return;
  }

  window.addEventListener('resize', su_handleResize);
  window.addEventListener('pointermove', su_handlePointerMove, { passive: true });
  window.addEventListener('pointerleave', su_handlePointerLeave);
  window.requestAnimationFrame(function (su_time) {
    su_lastTime = su_time;
    su_loop(su_time);
  });

  console.log('[su_bg] 背景粒子动画已启动，粒子数：', su_particles.length);
})();
