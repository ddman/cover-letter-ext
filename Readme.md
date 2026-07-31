# 推薦Go - AI 求職信與自我介紹生成器 (Chrome Extension)

> 運用瀏覽器內建本地 LLM (Gemini Nano)，自動比對個人履歷與目標職位說明 (JD)，快速生成個人化、高品質的自我介紹與求職信。

---

## 💡 開發動機

投遞履歷時，求職者往往需要為每個職位撰寫客製化的自我推薦與求職信。使用制式模板容易缺乏針對性，而手動比對職缺關鍵字與個人經歷既耗時又繁瑣。

**推薦Go** 專為解決此痛點而生，透過 Chrome 瀏覽器內建的本地語言模型（Prompt API），在保護隱私且完全免費的前提下，自動解析目標網頁的職位要求與使用者的線上履歷，秒級生成精準匹配的自我介紹！

---

## 🌟 核心功能說明

### 1. 🦝 網頁常駐吉祥物圖示 (Floating Mascot Widget)
- 頁面右下角常駐可愛吉祥物小圖示，點擊即可流暢開啟/關閉側邊抽屜（Drawer）選單。
- 亦可直接透過 Chrome 擴充功能選單（Popup）點擊開啟。

### 2. ⚡ 推薦Go Tab (主功能與生成器)
- **環境與狀態檢測**：
  - 🟢 **本地 LLM 狀態**：自動測試瀏覽器 `LanguageModel` / `window.ai` 支援度（準備就緒 / 下載中 / 不支援）。
  - 📄 **履歷選取狀態**：檢測是否已選取目標履歷。
  - 🎯 **職位說明 (JD) 偵測**：自動偵測當前開啟網頁的職缺內容。
- **一鍵生成與串流輸出**：
  - 三項檢測全數通過後，解鎖「生成求職信/自我介紹」按鈕。
  - 支援 AI 實時串流文字輸出，生成速度極快。
- **操作快捷鍵**：提供「一鍵複製」文字與「重新生成」功能。

### 3. 📄 履歷維護 Tab (多履歷管理)
- **多履歷儲存**：可新增並管理多份線上履歷（例如：軟體工程師履歷、產品經理履歷）。
- **後台跨域抓取**：透過 Service Worker 跨域抓取履歷網址內容（支援 **104 人力銀行**、**CakeResume**、**LinkedIn** 及通用網頁內文解析）。
- **完整管理介面**：提供名稱與網址設定、手動重新抓取、內文預覽 Modal、刪除與新增功能。

### 4. 📝 提示文案 Tab (自訂 Prompt 範本)
- **自訂 AI Prompt 範本**：可依個人喜好調整 AI 角色設定、寫作風格與格式要求。
- **動態變數替換**：預設支援 `{職位介紹}` 與 `{履歷}` 兩大動態預留位置。
- **一鍵恢復預設**：若調校不滿意，可隨時還原為最佳化的預設面試顧問提示詞。

---

## 🛠️ 技術棧與工具

- **前端框架**：React 19, TypeScript
- **建置工具**：Vite 8, `@crxjs/vite-plugin` (Manifest V3)
- **套件管理**：Yarn 4 (Berry)
- **圖示庫**：Lucide React
- **AI 引擎**：Chrome Built-in AI (`LanguageModel` / Prompt API)

---

## 🚀 開發與安裝指南

### 1. 系統需求與 Chrome 本地 AI 設定
使用本擴充功能前，需使用支援內建 AI 的 Chrome 瀏覽器（建議 Chrome 127+ 或 Chrome Dev/Canary）：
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
