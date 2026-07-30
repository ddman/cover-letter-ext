# 推薦Go 
## 求職信生成

### 動機
投遞履歷時，都要寫自我推薦，我不想用制式模板，想用履歷中的關鍵字或是相關經歷來跟職務要求的內容做匹配。所以我打算寫一個瀏覽器外掛去產生這段說明。

### 基礎規格

1. 先測試 
```await (await LanguageModel.create()).prompt("你好");```
是否可以執行，這功能先使用瀏覽器內建的遠言模型。如果不行再設定頁面就要告知，並且停止其他步驟。如果是其他狀態 下載中或是不能使用最好也要告知

2. 履歷來源可以請用戶貼上線上公開履歷的網址（目前支援 104、CakeResume、LinkedIn），透過 Background 腳本進行跨域抓取，並將內容正確儲存在本地 storage。

3. 支援的網站暫時支援 104 cake linked，抓取的範例碼，類似
```
function getJobDescription() {
  const hostname = window.location.hostname;

  // 104 人力銀行
  if (hostname.includes("104.com.tw")) {
    const jobDescriptionEl = document.querySelector(".job-description__content");
    if (jobDescriptionEl) return jobDescriptionEl.innerText;
  }

  // LinkedIn
  if (hostname.includes("linkedin.com")) {
    const jobDescriptionEl = document.querySelector("#job-details, .jobs-description");
    if (jobDescriptionEl) return jobDescriptionEl.innerText;
  }

  // CakeResume
  if (hostname.includes("cakeresume.com")) {
    const jobDescriptionEl = document.querySelector('[class*="JobDescription_description"]');
    if (jobDescriptionEl) return jobDescriptionEl.innerText;
  }

  // Fallback: 回歸通用內文清理演算法
  return getCleanMainText();
}
```
4.  網頁上會常駐一個小icon 可能是一隻可愛動物的小圖示放在畫面右邊，，，點下去是主畫面

5. 主畫面會顯示

推薦Go | 履歷維護 | 提示文案

- 推薦Go Tab
    - 是否可以執行本地瀏覽器LLM 
    - 選擇履歷 下拉。 
    - 是否有偵測到網址內的工作內容
    - 上面三個項目都用打勾或是叉叉提示
    - 如果都 OK，即顯示「生成求職信/自我介紹」按鈕
    - 點擊生成後，下方顯示生成結果文字框，並提供「一鍵複製」與「重新生成」按鈕
- 履歷維護Tab
    - 可以抓取多個履歷
    - 每行顯示  名稱｜網址 |抓取icon |預覽icon |刪除icon
    - 最後一行是新增 名稱｜網址 |抓取icon
- 提示文案Tab
    - 可以複寫整個提示，而且可以恢復預設
    - 預設內容是 
```
你是一位專業的求職面試顧問。請根據以下提供資料，為求職者撰寫一份符合該職位需求的「自我介紹」。

### 任務說明
1. 提取【求職者履歷】中的核心技能與專案成就。
2. 比對【目標職位介紹】中的 key requirements 與責任範疇。
3. 撰寫一份結構清晰、具說服力的自我介紹（包含：開場總結、核心優勢與案例、動機與價值匹配）。

---

### 資料區

#### 【目標職位介紹】
"""
{職位介紹}
"""

#### 【求職者履歷】
"""
{履歷}
"""

---

### 輸出要求
* 語言：繁體中文
* 長度：約 300 - 500 字（適合 1-2 分鐘口頭自我介紹）
* 語氣：專業、自信且條理分明

```

### 開發工具
- React
- Vite
- crxjs
- yarn2

