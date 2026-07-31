import { LLMStatus, AISettings } from '../types';

/**
 * Resolves the global LanguageModel API object in modern Chrome
 */
function getLanguageModelAPI(): any {
  if (typeof (globalThis as any).LanguageModel !== 'undefined') {
    return (globalThis as any).LanguageModel;
  }
  if (typeof window !== 'undefined' && (window as any).ai?.languageModel) {
    return (window as any).ai.languageModel;
  }
  return null;
}

/**
 * Test Chrome Built-in LLM Availability
 */
export async function testLLMAvailability(): Promise<LLMStatus> {
  try {
    const LM = getLanguageModelAPI();
    
    if (!LM) {
      return {
        ok: false,
        status: 'unavailable',
        message: '瀏覽器尚未啟用內建語言模型 (LanguageModel API)'
      };
    }

    // Check availability status if method exists
    if (typeof LM.availability === 'function') {
      const avail = await LM.availability();
      if (avail === 'no') {
        return {
          ok: false,
          status: 'unavailable',
          message: '裝置不支援 Chrome 內建 AI (Gemini Nano)'
        };
      }
      if (avail === 'after-download' || avail === 'downloading') {
        return {
          ok: false,
          status: 'downloading',
          message: 'Chrome 本地語言模型正在下載中，請稍後再試'
        };
      }
    }

    // Perform test: await (await LanguageModel.create()).prompt("你好");
    const session = await LM.create();
    const testResult = await session.prompt("你好");
    
    if (typeof testResult === 'string') {
      return {
        ok: true,
        status: 'ready',
        message: '本地語言模型 (Gemini Nano) 準備就緒'
      };
    }

    return {
      ok: false,
      status: 'error',
      message: '語言模型回應格式異常'
    };
  } catch (err: any) {
    const errStr = String(err?.message || err);
    if (errStr.includes('download') || errStr.includes('Downloading')) {
      return {
        ok: false,
        status: 'downloading',
        message: '本地語言模型正在下載模型元件，請稍後再試'
      };
    }
    return {
      ok: false,
      status: 'unavailable',
      message: `無法使用本地語言模型：${errStr}`
    };
  }
}

/**
 * Test Google Gemini API Key and Model connection
 */
export async function testGoogleGeminiAPI(apiKey: string, model: string): Promise<LLMStatus> {
  if (!apiKey || !apiKey.trim()) {
    return {
      ok: false,
      status: 'error',
      message: '請輸入有效的 Google Gemini API Key'
    };
  }

  const targetModel = model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey.trim()}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: '你好' }]
          }
        ]
      })
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMsg = data?.error?.message || `HTTP 錯誤碼: ${response.status}`;
      return {
        ok: false,
        status: 'error',
        message: `Google Gemini API 驗證失敗：${errorMsg}`
      };
    }

    if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
      return {
        ok: true,
        status: 'ready',
        message: `Google Gemini API (${targetModel}) 測試成功！`
      };
    }

    return {
      ok: false,
      status: 'error',
      message: 'API 回傳格式異常，未取得有效回應'
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 'error',
      message: `連線失敗：${err?.message || err}`
    };
  }
}

/**
 * Combined test function based on AISettings
 */
export async function testAISettings(settings: AISettings): Promise<LLMStatus> {
  if (settings.provider === 'google') {
    return await testGoogleGeminiAPI(settings.apiKey, settings.model);
  } else {
    return await testLLMAvailability();
  }
}

/**
 * Generate text using Google Gemini API (supporting SSE streaming)
 */
async function generateWithGoogleGemini(
  apiKey: string,
  model: string,
  fullPrompt: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const targetModel = model || 'gemini-2.5-flash';
  const sseUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:streamGenerateContent?key=${apiKey.trim()}&alt=sse`;

  try {
    const response = await fetch(sseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: fullPrompt }]
          }
        ],
        systemInstruction: {
          parts: [{ text: '你是一位專業的求職面試顧問。請根據求職者履歷與職缺描述，撰寫高質感的自我介紹。' }]
        }
      })
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData?.error?.message || `HTTP Status ${response.status}`);
    }

    if (!response.body) {
      throw new Error('伺服器未回傳資料流');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let fullResult = '';
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || ''; // Keep trailing incomplete line in buffer

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const jsonStr = trimmed.substring(6).trim();
          if (jsonStr === '[DONE]') continue;
          try {
            const parsed = JSON.parse(jsonStr);
            const textChunk = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
            if (textChunk) {
              fullResult += textChunk;
              if (onChunk) onChunk(fullResult);
            }
          } catch (e) {
            // Ignore parse errors on partial frames
          }
        }
      }
    }

    // Process remaining buffer
    if (buffer.trim().startsWith('data: ')) {
      const jsonStr = buffer.trim().substring(6).trim();
      try {
        const parsed = JSON.parse(jsonStr);
        const textChunk = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (textChunk) {
          fullResult += textChunk;
          if (onChunk) onChunk(fullResult);
        }
      } catch (e) {}
    }

    return fullResult;
  } catch (err: any) {
    // Fallback to non-streaming generateContent if stream fail
    const standardUrl = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent?key=${apiKey.trim()}`;
    const fallbackRes = await fetch(standardUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: fullPrompt }] }]
      })
    });
    const fallbackData = await fallbackRes.json();
    if (!fallbackRes.ok) {
      throw new Error(fallbackData?.error?.message || `生成失敗 (${fallbackRes.status})`);
    }
    const text = fallbackData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (onChunk) onChunk(text);
    return text;
  }
}

/**
 * Generates cover letter using active provider in AISettings
 */
export async function generateWithLLM(
  promptTemplate: string,
  jobDescription: string,
  resumeContent: string,
  settings: AISettings,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const fullPrompt = promptTemplate
    .replace('{職位介紹}', jobDescription)
    .replace('{履歷}', resumeContent);

  if (settings.provider === 'google') {
    return await generateWithGoogleGemini(
      settings.apiKey,
      settings.model,
      fullPrompt,
      onChunk
    );
  }

  // Fallback to Built-in Chrome LLM
  const LM = getLanguageModelAPI();
  if (!LM) {
    throw new Error('瀏覽器不支援 LanguageModel API，請至「AI 設定」切換至 Google Gemini API');
  }

  const session = await LM.create({
    systemPrompt: "你是一位專業的求職面試顧問。請根據求職者履歷與職缺描述，撰寫高質感的自我介紹。"
  });

  // Check if promptStreaming exists for real-time streaming
  if (typeof session.promptStreaming === 'function' && onChunk) {
    const stream = session.promptStreaming(fullPrompt);
    let fullResult = '';
    for await (const chunk of stream) {
      if (typeof chunk === 'string') {
        if (chunk.startsWith(fullResult)) {
          fullResult = chunk;
        } else {
          fullResult += chunk;
        }
        onChunk(fullResult);
      }
    }
    return fullResult;
  }

  // Standard prompt call
  const result = await session.prompt(fullPrompt);
  if (onChunk) onChunk(result);
  return result;
}
