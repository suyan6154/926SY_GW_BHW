/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-10 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * 全站公共页脚组件：向页面末尾注入三段式页脚（品牌段 / 快速导航段 / 版权段）；
 * 11 个业务页以 <script defer> 引入，treasure 页由 su_treasure_bridge 运行时注入；
 * 登录/注册/个人中心/admin 页共用同一页脚，链接段无需按文件名做特殊处理；
 * 幂等：已存在 .su_footer 时跳过，防止脚本重复加载产生重复页脚
 */
(() => {
  // 防重复：页面已有 .su_footer 则直接结束
  if (document.querySelector('.su_footer')) {
    console.log('su_footer 页面已有页脚，跳过渲染');
    return;
  }

  // 快速导航数据：站内四链接 + 外部 GitHub 仓库（新窗口打开）
  const SU_NAV_LINKS = [
    { su_text: '首页', su_href: 'index.html', su_external: false },
    { su_text: '珍宝列表', su_href: 'gallery.html', su_external: false },
    { su_text: '馆内资讯', su_href: 'news.html', su_external: false },
    { su_text: '关于本站', su_href: 'about.html', su_external: false },
    { su_text: 'GitHub 仓库', su_href: 'https://github.com/suyan6154/926SY_GW_BHW.git', su_external: true }
  ];

  // 构建单个导航链接（外链补充 target="_blank" 与 rel 安全属性）
  const su_buildLink = (su_item) => {
    const su_a = document.createElement('a');
    su_a.href = su_item.su_href;
    su_a.textContent = su_item.su_text;
    if (su_item.su_external) {
      su_a.target = '_blank';
      su_a.rel = 'noopener noreferrer';
    }
    return su_a;
  };

  // 构建品牌段：站徽 + 站名 + 一句简介
  const su_buildBrand = () => {
    const su_brand = document.createElement('div');
    su_brand.className = 'su_footer__brand';

    const su_head = document.createElement('div');
    su_head.className = 'su_footer__head';
    const su_logo = document.createElement('img');
    su_logo.className = 'su_footer__logo';
    su_logo.src = 'images/su_logo.png';
    su_logo.alt = '中华珍宝馆站徽';
    const su_name = document.createElement('p');
    su_name.className = 'su_footer__name';
    su_name.textContent = '中华珍宝馆 · 中国书画珍品展示';
    su_head.appendChild(su_logo);
    su_head.appendChild(su_name);

    const su_desc = document.createElement('p');
    su_desc.className = 'su_footer__desc';
    su_desc.textContent = '精选中国历代书画珍品的高清线上展示平台。';

    su_brand.appendChild(su_head);
    su_brand.appendChild(su_desc);
    return su_brand;
  };

  // 构建链接段：快速导航标题 + 站内/外链接列表
  const su_buildLinks = () => {
    const su_box = document.createElement('div');
    su_box.className = 'su_footer__links';

    const su_title = document.createElement('p');
    su_title.className = 'su_footer__title';
    su_title.textContent = '快速导航';

    const su_nav = document.createElement('nav');
    su_nav.className = 'su_footer__nav';
    su_nav.setAttribute('aria-label', '页脚快速导航');
    SU_NAV_LINKS.forEach((su_item) => {
      su_nav.appendChild(su_buildLink(su_item));
    });

    su_box.appendChild(su_title);
    su_box.appendChild(su_nav);
    return su_box;
  };

  // 构建版权段
  const su_buildCopy = () => {
    const su_copy = document.createElement('p');
    su_copy.className = 'su_footer__copy';
    su_copy.textContent = '© 2026 苏妍 24001010926 · 大连东软信息学院《高级网页设计I》三级项目';
    return su_copy;
  };

  // 渲染入口：footer.su_footer > div.su_footer-inner（三段），追加到 body 末尾
  const su_renderFooter = () => {
    const su_footer = document.createElement('footer');
    su_footer.className = 'su_footer';

    const su_inner = document.createElement('div');
    su_inner.className = 'su_footer-inner';
    su_inner.appendChild(su_buildBrand());
    su_inner.appendChild(su_buildLinks());
    su_inner.appendChild(su_buildCopy());

    su_footer.appendChild(su_inner);
    document.body.appendChild(su_footer);
    console.log('su_footer 页脚渲染完成');
  };

  su_renderFooter();
})();
