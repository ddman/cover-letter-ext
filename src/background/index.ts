import { parseResumeFromHtml } from '../utils/scraper';

chrome.runtime.onInstalled.addListener(() => {
  console.log('[推薦Go] Background Service Worker installed');
});

// Handle messages from Popup or Content Script
chrome.runtime.onMessage.addListener((message: any, _sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) => {
  if (message.action === 'FETCH_RESUME') {
    const { url } = message;
    
    fetchResumeFromUrl(url)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(err => sendResponse({ success: false, error: String(err?.message || err) }));
    
    return true; // Keep message channel open for async response
  }

  if (message.action === 'PING') {
    sendResponse({ success: true, message: 'PONG' });
    return true;
  }
});

async function fetchResumeFromUrl(url: string): Promise<{ content: string }> {
  if (!url || !url.startsWith('http')) {
    throw new Error('請提供有效的 HTTP/HTTPS 履歷網址');
  }

  let htmlContent = '';

  // 1. Try standard cross-origin fetch with browser headers
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (response.ok) {
      htmlContent = await response.text();
    }
  } catch (e) {
    console.warn('[推薦Go] Direct fetch failed, checking active tab fallback:', e);
  }

  let content = parseResumeFromHtml(htmlContent, url);

  // 2. Fallback: If fetched HTML is empty/SPA shell, check if tab with this URL is currently open
  if ((!content || content.trim().length < 20) && typeof chrome !== 'undefined' && chrome.tabs) {
    try {
      const tabs = await chrome.tabs.query({ url: `${url}*` });
      if (tabs && tabs.length > 0 && tabs[0].id) {
        const results = await chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          func: () => document.body ? document.body.innerText : '',
        });
        if (results && results[0] && results[0].result) {
          content = results[0].result;
        }
      }
    } catch (tabErr) {
      console.warn('[推薦Go] Active tab script execution fallback error:', tabErr);
    }
  }

  // Final check
  if (!content || content.trim().length < 20) {
    throw new Error('無法擷取履歷內文。如果是 CakeResume/104/LinkedIn，請確認網址是否設為公開，或在瀏覽器頁籤中打開該履歷後重試。');
  }

  return { content };
}
