import { SiteSelectorConfig, GoogleModelOption } from '../types';

/**
 * Google Gemini 模型選擇維護表 (後續可在此輕鬆增刪模型選項)
 */
export const GOOGLE_MODEL_CONFIGS: GoogleModelOption[] = [
  {
    value: 'models/gemini-flash-lite-latest',
    label: 'models/gemini-flash-lite-latest (極速輕量：回應速度最快)',
    description: '最新輕量 Flash-Lite 模型，適合高效提取與回應',
    isDefault: true,
  },
  {
    value: 'models/gemini-flash-latest',
    label: 'models/gemini-flash-latest (標準推薦：平衡速度與高階推理)',
    description: '最新 Flash 模型，綜合性能與品質最佳',
  },
  {
    value: 'gemini-2.5-flash',
    label: 'gemini-2.5-flash (2.5 世代 Flash 模型)',
    description: '高效能快取與長文字產出',
  },
  {
    value: 'gemini-2.5-pro',
    label: 'gemini-2.5-pro (2.5 世代 Pro 旗艦模型)',
    description: '深層邏輯思考與複雜對比',
  },
];

export const SITE_SELECTOR_CONFIGS: SiteSelectorConfig[] = [
  {
    hostname: '104.com.tw',
    siteName: '104 人力銀行',
    selectors: {
      title: 'h1, .job-header__title, [data-qa-id="job-title"]',
      description: '.job-description__content, .job-description, [data-qa-id="job-description"]',
      requirement: '.job-requirement, .job-requirement__content, [data-qa-id="job-requirement"]',
      other: '.job-condition, .job-condition__content, [data-qa-id="job-condition"]',
    },
  },
  {
    hostname: 'linkedin.com',
    siteName: 'LinkedIn',
    selectors: {
      title: 'h1.t-24, .job-details-jobs-unified-top-card__job-title, h1',
      description: '#job-details, .jobs-description, .jobs-box__html-content',
      requirement: '#job-details, .jobs-description',
    },
  },
  {
    hostname: 'cakeresume.com',
    siteName: 'CakeResume',
    selectors: {
      title: 'h1, [class*="JobTitle"]',
      description: '[class*="JobDescription_description"], [class*="JobDescription_wrapper"], .job-description',
      requirement: '[class*="JobRequirement"], [class*="JobDescription_description"]',
    },
  },
];

export const RESUME_ANALYSIS_PROMPT = `你是一位專業的 HR 顧問與履歷分析專家。請將以下【求職者履歷原文】進行結構化提取，統一輸出為簡潔的 JSON 格式。

### 要求
- 只輸出純 JSON，不要包含任何多餘說明或 markdown 標記
- hard_skills.core: 列出求職者最擅長、有實戰佐證的 3-6 項主要技能
- hard_skills.secondary: 列出輔助性或提及但非核心的技能
- soft_skills: 每一項都附帶一句簡短佐證（例如「跨部門溝通協調 — 主導過 5 人跨團隊專案」）
- education_background: 最高學歷、科系、總年資與主要產業經驗，用一句話概述
- suitable_roles: 根據技能組合推薦 2-4 個最適合的職稱

### 輸出格式
{
  "hard_skills": {
    "core": ["主要實戰技能1", "主要實戰技能2"],
    "secondary": ["輔助技能1", "次要工具2"]
  },
  "soft_skills": ["軟實力1與簡短佐證", "軟實力2與簡短佐證"],
  "education_background": "最高學歷、科系、總年資與主要產業經驗",
  "suitable_roles": ["適合職稱1", "適合職能2"]
}

### 求職者履歷原文
"""
{履歷}
"""`;

export const JD_ANALYSIS_PROMPT = `你是一位專業的 HR 顧問與職缺分析專家。請將以下【職缺內容】進行結構化提取，統一輸出為簡潔的 JSON 格式。

### 要求
- 只輸出純 JSON，不要包含任何多餘說明或 markdown 標記
- job_title: 職缺名稱與核心目標
- hard_skills_required.must_have: 從職缺中提取明確要求的必備技能
- hard_skills_required.nice_to_have: 提取「加分」或「有經驗更佳」的技能
- soft_skills_required: 提取要求的特質、協作模式、工作態度
- education_and_exp_required: 學歷要求、科系門檻與所需年資

### 輸出格式
{
  "job_title": "職缺名稱與核心目標",
  "hard_skills_required": {
    "must_have": ["必備技能1", "必備技能2"],
    "nice_to_have": ["加分技能1"]
  },
  "soft_skills_required": ["要求的特質1", "要求的協作模式2"],
  "education_and_exp_required": "學歷要求、科系門檻與所需年資"
}

### 職缺內容
"""
{職缺內容}
"""`;

export const MATCH_AND_COVER_LETTER_PROMPT = `你是一位高階 HR 專家與職涯顧問。請依據已結構化的【求職者摘要】與【職缺需求摘要】，進行匹配評估並撰寫推薦信。

### 階段 C：匹配評分
對照兩者內容進行評分（1分:不符、2分:落差大、3分:部分符合、4分:高度符合、5分:完美符合）。
請輸出對比表格（包含：評估維度、履歷現狀、職缺要求、得分 1-5、評估理由）與總得分（滿分 20）。

評估維度為固定四項：硬技能、軟實力、學歷與背景、職務定位。

### 階段 D：推薦信撰寫
根據 C 評估出的高分項目與強項，以求職者口吻撰寫 300-500 字的客製化 Cover Letter，強調與該職缺最匹配的硬技能成果與軟實力。

### 輸出要求
- 只輸出純 JSON，不要包含任何多餘說明或 markdown 標記
- 語言：繁體中文

### 輸出格式
{
  "match_evaluation": {
    "total_score": 0,
    "max_score": 20,
    "overall_summary": "整體匹配度摘要",
    "dimensions": [
      {
        "dimension_name": "維度名稱",
        "score": 0,
        "resume_summary": "履歷現狀",
        "job_requirement": "職缺要求",
        "gap_analysis": "評估理由"
      }
    ]
  },
  "cover_letter": {
    "title": "推薦信標題",
    "content": "推薦信內文",
    "highlight_bullets": ["亮點1", "亮點2", "亮點3"]
  }
}

### 求職者摘要（已解析）
{求職者摘要}

### 職缺需求摘要（已解析）
{職缺需求摘要}`;
