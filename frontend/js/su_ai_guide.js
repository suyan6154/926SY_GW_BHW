/* 姓名：苏妍 | 学号：24001010926 | 时间：2026-12-07 | 大模型：GLM-5.3-Flash */

'use strict';

/**
 * AI 赏画导览：
 * 1. 点击按钮时从详情页已渲染的 DOM 读取作品标题、朝代、作者、分类；
 * 2. 调用 Supabase Edge Function su-ai-guide 生成 200-300 字赏画导览；
 * 3. 加载中显示打字机式三点动画，失败行内提示，可重复点击重新生成。
 */
(function su_initAiGuide() {
  const su_client = window.supabase.createClient(
    window.su_config.su_supabaseUrl,
    window.su_config.su_supabaseKey
  );

  const su_dom = {
    su_button: document.getElementById('su_aiGuideButton'),
    su_buttonText: document.getElementById('su_aiGuideButtonText'),
    su_result: document.getElementById('su_aiGuideResult'),
    su_status: document.getElementById('su_aiGuideStatus'),
    su_statusText: document.getElementById('su_aiGuideStatusText'),
    su_text: document.getElementById('su_aiGuideText'),
    su_detail: document.getElementById('su_detail'),
    su_infoTitle: document.getElementById('su_infoTitle'),
    su_tagDynasty: document.querySelector('#su_tagDynasty span'),
    su_tagCategory: document.querySelector('#su_tagCategory span'),
    su_metaAuthor: document.getElementById('su_metaAuthor')
  };

  /** 显示行内提示（隐藏结果正文） */
  function su_showStatus(su_message) {
    su_dom.su_statusText.textContent = su_message;
    su_dom.su_status.classList.remove('su_ai-guide__status--loading');
    su_dom.su_status.hidden = false;
    su_dom.su_text.textContent = '';
  }

  /** 显示加载态：打字机式三点动画 */
  function su_showLoading() {
    su_dom.su_result.hidden = false;
    su_dom.su_text.textContent = '';
    su_dom.su_statusText.textContent = 'AI 讲解员正在品读此作';
    su_dom.su_status.classList.add('su_ai-guide__status--loading');
    su_dom.su_status.hidden = false;
  }

  /** 从已渲染的详情 DOM 读取当前作品信息；详情未加载完成时返回 null */
  function su_readWorkInfo() {
    if (su_dom.su_detail.hidden || !su_dom.su_infoTitle.textContent) return null;
    return {
      su_title: su_dom.su_infoTitle.textContent,
      su_dynasty: su_dom.su_tagDynasty ? su_dom.su_tagDynasty.textContent : '',
      su_author: su_dom.su_metaAuthor ? su_dom.su_metaAuthor.textContent : '',
      su_category: su_dom.su_tagCategory ? su_dom.su_tagCategory.textContent : ''
    };
  }

  async function su_generateGuide() {
    const su_info = su_readWorkInfo();

    if (!su_info) {
      console.log('AI 导览：作品详情尚未加载完成');
      su_showStatus('作品信息加载中，请稍候');
      return;
    }

    console.log('AI 导览请求作品信息：', su_info);
    su_dom.su_button.disabled = true;
    su_showLoading();

    try {
      const su_response = await su_client.functions.invoke('su-ai-guide', {
        body: {
          su_title: su_info.su_title,
          su_dynasty: su_info.su_dynasty,
          su_author: su_info.su_author,
          su_category: su_info.su_category
        }
      });
      console.log('AI 导览接口返回：', su_response);

      const su_errorName = su_response.error && su_response.error.name;
      if (su_errorName === 'FunctionsHttpError' || su_errorName === 'FunctionsRelayError') {
        console.error('AI 导览服务调用失败：', su_response.error);
        su_showStatus('AI 服务暂时不可用，请稍后再试');
        return;
      }

      const su_payload = su_response.data;
      if (su_payload && su_payload.code === 0 && su_payload.data && su_payload.data.su_text) {
        console.log('AI 导览生成成功');
        su_dom.su_status.hidden = true;
        su_dom.su_text.textContent = su_payload.data.su_text;
        su_dom.su_buttonText.textContent = '重新生成';
      } else {
        const su_message = su_payload && su_payload.message ? su_payload.message : 'AI 服务暂时不可用，请稍后再试';
        console.error('AI 导览返回异常：', su_payload);
        su_showStatus(su_message);
      }
    } catch (su_err) {
      console.error('AI 导览请求失败：', su_err);
      su_showStatus('AI 服务暂时不可用，请稍后再试');
    } finally {
      su_dom.su_button.disabled = false;
    }
  }

  su_dom.su_button.addEventListener('click', su_generateGuide);
})();
