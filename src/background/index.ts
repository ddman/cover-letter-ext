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

async function fetchResumeFromUrl(url: string): Promise<{ content: string; nameFromPage?: string }> {
  if (!url || !url.startsWith('http')) {
    throw new Error('請提供有效的 HTTP/HTTPS 履歷網址');
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP Error ${response.status}: 無法讀取該網址`);
  }

  const html = await response.text();
  const content = parseResumeFromHtml(html, url);

  if (!content || content.trim().length < 20) {
    throw new Error('無法擷取履歷內文，請確認網址是否公開或公開權限是否開啟');
  }

  return { content };
}
