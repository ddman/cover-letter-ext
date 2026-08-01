import { LLMStatus, AISettings, ResumeStructuredData, JobStructuredData, AnalysisResult } from '../types';
import { RESUME_ANALYSIS_PROMPT, JD_ANALYSIS_PROMPT, MATCH_AND_COVER_LETTER_PROMPT } from './constants';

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
 * Normalizes model path for Gemini REST endpoints.
 * Handles both "models/gemini-flash-lite-latest" and "gemini-flash-lite-latest".
 */
function formatModelEndpoint(model: string): string {
  const trimmed = (model || 'models/gemini-flash-lite-latest').trim();
  if (trimmed.startsWith('models/')) {
    return trimmed;
  }
  return `models/${trimmed}`;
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

  const targetModel = formatModelEndpoint(model);
  const url = `https://generativelanguage.googleapis.com/v1beta/${targetModel}:generateContent?key=${apiKey.trim()}`;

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
  systemPrompt?: string,
  onChunk?: (chunk: string) => void
): Promise<string> {
  const targetModel = formatModelEndpoint(model);
  const sseUrl = `https://generativelanguage.googleapis.com/v1beta/${targetModel}:streamGenerateContent?key=${apiKey.trim()}&alt=sse`;

  const requestBody: any = {
    contents: [
      {
        role: 'user',
        parts: [{ text: fullPrompt }]
      }
    ],
  };

  if (systemPrompt) {
    requestBody.systemInstruction = {
      parts: [{ text: systemPrompt }]
    };
  }

  try {
    const response = await fetch(sseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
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
      buffer = lines.pop() || '';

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
    const standardUrl = `https://generativelanguage.googleapis.com/v1beta/${targetModel}:generateContent?key=${apiKey.trim()}`;
    const fallbackBody: any = {
      contents: [{ parts: [{ text: fullPrompt }] }]
    };
    if (systemPrompt) {
      fallbackBody.systemInstruction = { parts: [{ text: systemPrompt }] };
    }
    const fallbackRes = await fetch(standardUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fallbackBody)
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
 * Internal: Call LLM for a non-streaming text response (used for JSON analysis steps)
 */
async function callLLMForText(
  prompt: string,
  settings: AISettings,
  systemPrompt?: string
): Promise<string> {
  if (settings.provider === 'google') {
    return await generateWithGoogleGemini(
      settings.apiKey,
      settings.model,
      prompt,
      systemPrompt
    );
  }

  // Built-in Chrome LLM
  const LM = getLanguageModelAPI();
  if (!LM) {
    throw new Error('瀏覽器不支援 LanguageModel API');
  }

  const session = await LM.create({
    systemPrompt: systemPrompt || '你是一位專業的分析助手。請只輸出 JSON 格式。'
  });

  return await session.prompt(prompt);
}

/**
 * Extract JSON from LLM response text that may contain markdown code fences
 */
function extractJSONFromText(text: string): string {
  // Try to extract from ```json ... ``` or ``` ... ``` blocks
  const jsonBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
  if (jsonBlockMatch) {
    return jsonBlockMatch[1].trim();
  }
  // Try to find the first { ... } block
  const braceMatch = text.match(/\{[\s\S]*\}/);
  if (braceMatch) {
    return braceMatch[0].trim();
  }
  return text.trim();
}

/**
 * Generates cover letter using active provider in AISettings (legacy - kept for compatibility)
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
      '你是一位專業的求職面試顧問。請根據求職者履歷與職缺描述，撰寫高質感的自我介紹。',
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

/**
 * Module A: Analyze resume text into structured JSON
 */
export async function analyzeResumeStructure(
  resumeText: string,
  settings: AISettings
): Promise<ResumeStructuredData> {
  const prompt = RESUME_ANALYSIS_PROMPT.replace('{履歷}', resumeText);
  const rawResponse = await callLLMForText(prompt, settings);
  const jsonStr = extractJSONFromText(rawResponse);
  
  try {
    const parsed = JSON.parse(jsonStr);
    return {
      hard_skills: {
        core: parsed.hard_skills?.core || [],
        secondary: parsed.hard_skills?.secondary || [],
      },
      soft_skills: parsed.soft_skills || [],
      education_background: parsed.education_background || '',
      suitable_roles: parsed.suitable_roles || [],
    };
  } catch (e) {
    throw new Error(`履歷結構化分析失敗：AI 回傳非有效 JSON 格式。原始回應：${rawResponse.substring(0, 200)}`);
  }
}

/**
 * Module B: Analyze job description text into structured JSON
 */
export async function analyzeJobDescription(
  jdText: string,
  settings: AISettings
): Promise<JobStructuredData> {
  const prompt = JD_ANALYSIS_PROMPT.replace('{職缺內容}', jdText);
  const rawResponse = await callLLMForText(prompt, settings);
  const jsonStr = extractJSONFromText(rawResponse);

  try {
    const parsed = JSON.parse(jsonStr);
    return {
      job_title: parsed.job_title || '',
      hard_skills_required: {
        must_have: parsed.hard_skills_required?.must_have || [],
        nice_to_have: parsed.hard_skills_required?.nice_to_have || [],
      },
      soft_skills_required: parsed.soft_skills_required || [],
      education_and_exp_required: parsed.education_and_exp_required || '',
    };
  } catch (e) {
    throw new Error(`職缺結構化分析失敗：AI 回傳非有效 JSON 格式。原始回應：${rawResponse.substring(0, 200)}`);
  }
}

/**
 * Module C+D: Match evaluation + Cover letter generation
 */
export async function generateMatchAndCoverLetter(
  resumeData: ResumeStructuredData,
  jobData: JobStructuredData,
  settings: AISettings,
  onChunk?: (chunk: string) => void
): Promise<AnalysisResult> {
  const prompt = MATCH_AND_COVER_LETTER_PROMPT
    .replace('{求職者摘要}', JSON.stringify(resumeData, null, 2))
    .replace('{職缺需求摘要}', JSON.stringify(jobData, null, 2));

  let rawResponse: string;

  if (settings.provider === 'google') {
    rawResponse = await generateWithGoogleGemini(
      settings.apiKey,
      settings.model,
      prompt,
      '你是一位高階 HR 專家與職涯顧問。請嚴格按照指定 JSON 格式輸出，不要包含 markdown 標記。',
      onChunk
    );
  } else {
    const LM = getLanguageModelAPI();
    if (!LM) {
      throw new Error('瀏覽器不支援 LanguageModel API');
    }
    const session = await LM.create({
      systemPrompt: '你是一位高階 HR 專家與職涯顧問。請嚴格按照指定 JSON 格式輸出，不要包含 markdown 標記。'
    });

    if (typeof session.promptStreaming === 'function' && onChunk) {
      const stream = session.promptStreaming(prompt);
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
      rawResponse = fullResult;
    } else {
      rawResponse = await session.prompt(prompt);
      if (onChunk) onChunk(rawResponse);
    }
  }

  const jsonStr = extractJSONFromText(rawResponse);

  try {
    const parsed = JSON.parse(jsonStr);
    return {
      match_evaluation: {
        total_score: parsed.match_evaluation?.total_score || 0,
        max_score: parsed.match_evaluation?.max_score || 20,
        overall_summary: parsed.match_evaluation?.overall_summary || '',
        dimensions: (parsed.match_evaluation?.dimensions || []).map((d: any) => ({
          dimension_name: d.dimension_name || '',
          score: d.score || 0,
          resume_summary: d.resume_summary || '',
          job_requirement: d.job_requirement || '',
          gap_analysis: d.gap_analysis || '',
        })),
      },
      cover_letter: {
        title: parsed.cover_letter?.title || '',
        content: parsed.cover_letter?.content || '',
        highlight_bullets: parsed.cover_letter?.highlight_bullets || [],
      },
    };
  } catch (e) {
    throw new Error(`匹配評估與推薦信生成失敗：AI 回傳非有效 JSON 格式。原始回應：${rawResponse.substring(0, 300)}`);
  }
}
