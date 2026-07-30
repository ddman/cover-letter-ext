import { LLMStatus } from '../types';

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
 * Rule 1: Test await (await LanguageModel.create()).prompt("你好")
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

    // Perform actual required test: await (await LanguageModel.create()).prompt("你好");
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
 * Generates cover letter using built-in LanguageModel API with formatted prompt
 */
export async function generateWithLLM(
  promptTemplate: string,
  jobDescription: string,
  resumeContent: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const fullPrompt = promptTemplate
    .replace('{職位介紹}', jobDescription)
    .replace('{履歷}', resumeContent);

  const LM = getLanguageModelAPI();
  if (!LM) {
    throw new Error('瀏覽器不支援 LanguageModel API');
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
        // Handle both cumulative chunks (starting with fullResult) and incremental delta tokens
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
