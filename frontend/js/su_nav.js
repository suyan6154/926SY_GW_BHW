/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-11-30 | 大模型：DeepSeek-V4.1-Flash */

'use strict';

/**
 * 已完成页面清单。
 * 新增 HTML 页面后，在这里追加一项即可自动出现在首页导航中。
 */
const su_pages = [
  {
    su_title: '首页',
    su_file: 'index.html',
    su_desc: '项目入口页，展示课程项目信息与全部已完成页面的导航入口。',
    su_tags: ['导航', '入口']
  }
];

const su_navGrid = document.getElementById('su_navGrid');
const su_pageCount = document.getElementById('su_pageCount');

/**
 * 渲染页面导航卡片
 */
function su_renderNav() {
  su_pages.forEach(function (su_page, su_index) {
    const su_card = document.createElement('a');
    su_card.className = 'su_card';
    su_card.href = su_page.su_file;

    const su_indexEl = document.createElement('span');
    su_indexEl.className = 'su_card__index';
    su_indexEl.textContent = String(su_index + 1).padStart(2, '0');

    const su_titleEl = document.createElement('h3');
    su_titleEl.className = 'su_card__title';
    su_titleEl.textContent = su_page.su_title;

    const su_descEl = document.createElement('p');
    su_descEl.className = 'su_card__desc';
    su_descEl.textContent = su_page.su_desc;

    const su_tagsEl = document.createElement('span');
    su_tagsEl.className = 'su_card__tags';
    su_page.su_tags.forEach(function (su_tag) {
      const su_tagEl = document.createElement('span');
      su_tagEl.className = 'su_tag';
      su_tagEl.textContent = su_tag;
      su_tagsEl.appendChild(su_tagEl);
    });

    const su_arrowEl = document.createElement('span');
    su_arrowEl.className = 'su_card__arrow';
    su_arrowEl.textContent = '→';

    su_card.append(su_indexEl, su_titleEl, su_descEl, su_tagsEl, su_arrowEl);
    su_navGrid.appendChild(su_card);
  });

  const su_hintCard = document.createElement('div');
  su_hintCard.className = 'su_card su_card--hint';
  su_hintCard.textContent = '更多页面开发中…';
  su_navGrid.appendChild(su_hintCard);

  su_pageCount.textContent = su_pages.length;
}

su_renderNav();
console.log('[su_nav] 页面导航数据：', su_pages);
