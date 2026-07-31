# 推薦Go (cover-letter-ext) - AI Agent 開發指南與專案規範

本檔案專為 AI Agent (如 Antigravity, Claude, Copilot, Cursor 等) 設計，提供 `cover-letter-ext` 專案的系統架構、模組職責、數據流、關鍵規格與開發約定。

---

## 📌 專案總覽與架構說明

本專案是一個基於 **Chrome Extension Manifest V3** 的瀏覽器擴充套件，採用 React 19 + TypeScript + Vite (`crxjs`) 建置。

### 數據流與通訊模型

```mermaid
graph TD
    ContentScript[Content Script: Mascot Widget] -->|Message: Open UI / Extract JD| MainApp[React UI Container]
    Popup[Extension Popup] -->|Inject/Open| MainApp
    MainApp -->|Chrome Storage API| Storage[(chrome.storage.local)]
    MainApp -->|chrome.runtime.sendMessage| Background[Background Service Worker]
    Background -->|Fetch & Parse HTML| RemoteResume[線上履歷網站 104/CakeResume/LinkedIn]
    MainApp -->|Prompt API| BuiltInLLM[Chrome Built-in LLM Gemini Nano]
```

---

## 📁 目錄結構與模組職責

```
src/
├── manifest.json            # Chrome MV3 擴充功能配置檔
├── background/
│   └── index.ts             # Service Worker: 處理跨域抓取履歷 (FETCH_RESUME) 與頁籤備援執行
├── content/
│   └── index.tsx            # Content Script: 於目標網頁注入 Floating Mascot Widget 並監控 UI
├── popup/
│   ├── index.html           # Chrome Extension Action Standard Popup HTML
│   └── index.tsx            # Standard Popup 進入點
├── components/
│   ├── MainApp.tsx          # 擴充功能主應用程式（頁籤切換與 Modal 抽屜控制器）
│   ├── TabRecommendGo.tsx   # 「推薦Go」主頁籤：三項狀態檢測、LLM 呼叫與生成結果控制
│   ├── TabResumeManager.tsx # 「履歷維護」頁籤：多履歷 CRUD、網址抓取與預覽
│   ├── TabPromptEditor.tsx  # 「提示文案」頁籤：Prompt 範本編輯與恢復預設
│   ├── ResumePreviewModal.tsx # 履歷內文預覽對話框
│   └── MascotLogo.tsx       # 常駐可愛吉祥物 SVG 圖示
├── utils/
│   ├── llm.ts               # Chrome 本地 Prompt API 封裝 (狀態測試、Prompt / Stream 生成)
│   ├── scraper.ts           # 職位描述 (JD) 與履歷解析器 (104, CakeResume, LinkedIn & Fallback 演算法)
│   ├── storage.ts           # chrome.storage.local 持久化資料讀寫 API
│   └── constants.ts         # 預設 Prompt 範本與系統常數
├── types/                   # TypeScript 型別定義 (LLMStatus, ResumeItem, StorageData 等)
└── styles/                  # 樣式定義
```

---

## 🛠️ 核心規格與技術細節

### 1. Chrome 本地 LLM API 呼叫約定 (`src/utils/llm.ts`)
- **API 檢測點**：優先存取 `globalThis.LanguageModel`，降級相容 `window.ai.languageModel`。
- **可用性測試**：
  - 先呼叫 `LM.availability()`（可能回傳 `'readily'`, `'no'`, `'after-download'`, `'downloading'`）。
  - 執行真實測試：`await (await LanguageModel.create()).prompt("你好")` 以判定 LLM 能否正確響應。
- **生成與串流**：
  - 優先使用 `session.promptStreaming(fullPrompt)` 實現即時打字效果，並處理分塊 token 串接邏輯。

### 2. 網頁數據擷取與解析約定 (`src/utils/scraper.ts`)
- **目標職位內容 (JD) 擷取**：
  - `getJobDescription()` 針對 104 (`.job-description__content`), LinkedIn (`#job-details`), CakeResume (`[class*="JobDescription_description"]`) DOM selector 進行精確提純。
  - 通用網頁使用 `getCleanMainText()` 自動過濾 `<script>`, `<style>`, `<nav>`, `<header>`, `<footer>` 並提取 `<main>` / `<article>` 內容。
- **履歷內容 (Resume) 解析**：
  - 後台 `fetchResumeFromUrl` 透過 Service Worker 發起跨域 Fetch。
  - 多階降級提取機制：DOMParser 精確 Selector -> 無 DOM 純字串解析 (`parseHtmlStringWithoutDOM`) -> Next.js / JSON-LD / `__INITIAL_STATE__` JSON 數據抽離 (`extractTextFromJsonState`) -> 當前開啟頁籤內文腳本執行 (`chrome.scripting.executeScript`)。

### 3. Prompt 模板與變數約定 (`src/utils/constants.ts`)
- 所有 Prompt 模板均包含兩個關鍵替換 Token：
  - `{職位介紹}`：帶入當前頁面擷取到的 JD 文字。
  - `{履歷}`：帶入使用者選擇的履歷解析文字。
- 修改或擴充 Prompt 功能時，必須確保此代換機制運作正常。

### 4. Storage 結構 (`src/utils/storage.ts`)
`chrome.storage.local` 數據結構如下：
```typescript
interface StorageData {
  resumes: ResumeItem[];      // 履歷清單 (id, name, url, content, updatedAt)
  selectedResumeId: string;   // 目前選擇的履歷 ID
  promptTemplate: string;     // 自訂 Prompt 範本
}
```

---

## ⚙️ AI Agent 修改代碼規範與檢查清單 (Checklist)

1. **型別檢查**：
   - 任何修改完成後，務必執行 `yarn build`（內部會執行 `tsc`）驗證是否有 TypeScript 型別錯誤。
2. **無障礙與備援 (Fallback)**：
   - 修改 Scraper 或 LLM API 時，切勿移除現有的 Fallback 降級機制（例如 `getCleanMainText` 或 Service Worker 頁籤內文執行備援）。
3. **組件設計**：
   - 維持現有極致質感 UI 設計語彙。修改選單或 Drawer 時需確保 Content Script 注入畫面不影響原目標網頁的 CSS layout。
4. **與使用者溝通**：
   - 當向使用者回報變更時，標明相應的程式碼檔案鏈結與更新重點。
