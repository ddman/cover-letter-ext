# 推薦Go - AI 求職信與自我介紹生成器 (Chrome Extension)

> 運用瀏覽器內建本地 LLM (Gemini Nano) 與雲端 Google Gemini API，自動比對個人履歷與目標職位說明 (JD)，快速生成個人化、高品質的匹配分析與求職推薦信。

---

## 📸 軟體介面預覽

| 推薦Go 主頁面 (匹配分析與生成) | AI 服務與模型設定 | 履歷維護與解析 |
| :---: | :---: | :---: |
| ![推薦Go 主頁面](images/screenshot_01.png) | ![AI 服務與模型設定](images/screenshot_02.png) | ![履歷維護與解析](images/screenshot_03.png) |

---

## 💡 開發動機

投遞履歷時，求職者往往需要為每個職位撰寫客製化的自我推薦與求職信。使用制式模板容易缺乏針對性，而手動比對職缺關鍵字與個人經歷既耗時又繁瑣。

**推薦Go** 專為解決此痛點而生，透過 Chrome 瀏覽器內建的本地語言模型 (Gemini Nano) 或雲端 Google Gemini API，在保護隱私、高效率的前提下，自動解析目標網頁的職位要求與使用者的線上履歷，秒級生成精準匹配的自我介紹與求職信！

---

## 🌟 核心功能說明

### 1. 🦝 網頁常駐吉祥物圖示 (Floating Mascot Widget)
- 頁面右下角常駐可愛吉祥物小圖示，點擊即可流暢開啟/關閉側邊抽屜（Drawer）選單。
- 亦可直接透過 Chrome 擴充功能選單（Popup）點擊開啟。

### 2. ⚡ 推薦Go Tab (主功能與生成器)
- **三項狀態檢核清單**：
  - 🟢 **AI 引擎狀態**：自動檢測 Google Gemini API 或本地 `LanguageModel` / `window.ai` 準備狀態。
  - 📄 **履歷選取狀態**：檢測是否已選取並完成 AI 結構化解析之履歷。
  - 🎯 **職位說明 (JD) 偵測**：自動偵測當前開啟網頁的職缺內容文字。
- **一鍵生成與匹配評分報告**：
  - 狀態全數通過後，提供「一鍵生成匹配分析與推薦信」按鈕。
  - 即時提供匹配評分報告（例如 17/20 高度匹配）與 AI 串流輸出內容。
- **快捷操作**：支援「一鍵複製」與「重新生成」。

### 3. ⚙️ AI 設定 Tab (雙 AI 引擎切換)
- **多提供者支援**：可自由選擇 **Google Gemini API**（推薦，反應極快）或 **瀏覽器內建 AI** (Chrome 本地 Prompt API / Gemini Nano)。
- **模型選擇與 Key 管理**：支援 Flash / Flash-Lite 等模型選擇，並可儲存與測試 API Key 狀態。

### 4. 📄 履歷維護 Tab (多履歷管理與 AI 解析)
- **多履歷儲存**：可新增並管理多份線上履歷（如：軟體工程師履歷、產品經理履歷）。
- **後台跨域抓取**：透過 Service Worker 跨域抓取履歷網址內容（支援 **104 人力銀行**、**CakeResume**、**LinkedIn** 及通用網頁內文解析）。
- **完整管理介面**：提供網址抓取、AI 結構化解析、內文預覽 Modal、刪除與新增功能。

---

## 🛠️ 技術棧與工具

- **前端框架**：React 19, TypeScript
- **建置工具**：Vite 8, `@crxjs/vite-plugin` (Manifest V3)
- **套件管理**：Yarn 4 (Berry)
- **圖示庫**：Lucide React
- **AI 引擎**：Google Gemini API / Chrome Built-in AI (`LanguageModel` / Prompt API)

---

## 🚀 開發與安裝指南

### 1. 系統需求與 Chrome 本地 AI 設定
使用本擴充功能前，可選擇填入 Google Gemini API Key，或使用支援內建 AI 的 Chrome 瀏覽器（建議 Chrome 127+ 或 Chrome Dev/Canary）：
1. 開啟 `chrome://flags/#optimization-guide-on-device-model` 並設為 **Enabled BypassPerfRequirement**。
2. 開啟 `chrome://flags/#prompt-api-for-gemini-nano` 並設為 **Enabled**。
3. 重啟 Chrome 瀏覽器，並於 `chrome://components` 確保 **Optimization Guide On Device Model** 已下載完成。

### 2. 本地開發與建置步驟

```bash
# 1. 安裝專案依賴
yarn install

# 2. 啟動開發模式 (Live Reload & Watch)
yarn dev

# 3. 建置生產版本 (TypeScript 檢查 + Vite 打包)
yarn build
```

### 3. 載入至 Chrome 瀏覽器
1. 開啟 Chrome 瀏覽器，前往 `chrome://extensions/`。
2. 開啟右上角 **「開發者模式」 (Developer mode)**。
3. 點擊 **「載入未打包項目」 (Load unpacked)**。
4. 選擇本專案產出的 `dist` 資料夾即可完成載入。
