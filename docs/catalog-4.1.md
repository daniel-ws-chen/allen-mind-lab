# AML 4.1 館藏管理及上架流程

## 資料分工
- `data/articles-manifest.json` 仍為原創文章內容、專業館別、閱讀路徑、精選及原始網址的唯一來源。
- `data/catalog-registry.json` 為永久館藏識別及已公開非文章資源的唯一登錄表。瀏覽器使用 `aml-catalog.js` 合併兩者。搜尋相容舊索引，載入失敗保有原搜尋及原文章館藏。
- 過往未能從 manifest 或既有搜尋索引證實歷史篇號的文章，使用 ART-Lnnn 舊藏識別碼；這不是歷史第 n 篇。確認篇號後只能補 legacyNumber 或別名，不能改主識別碼。已明確記錄的歷史篇號使用 ART-nnnn；LOG-nnn 保留其對應的 ART 別名。
- DIA／SE／COM／TOOL／EDU／EXP 分別為跨站共讀／外部投稿／動漫／工具／學習／公開體驗。不得重用或改配已使用之識別碼。不同類型的入口頁、版本、跨館分類不另計為作品。LOG 仍包含在原創文章歷史數目；不得重複加總。
- 公開登錄不包括私人、受保護空間或未授權稿件。作者國籍、資料及權益揭露須獲同意；不要提交私密內容或暫存稿至公開 GitHub。
- 閱讀統計以既有網址及歷史計數為準。本版新增作品存量統計，並未回填或變更瀏覽事件、計數 API、收藏儲存鍵或推薦規則；未納入歷史追蹤的作品不宣稱有點閱數。

## 新增作品
1. 新原創文章仍依既有發布流程更新文章、manifest、RSS 和 sitemap。確認歷史篇號後，在 catalog registry 的 articleIdentities 登錄 slug、永久 id、legacyNumber（如已證實）及 aliases；航行日誌用 LOG 編碼並保留 ART 別名。
2. 非文章資源確認公開 URL、標題及作品型態後，在 publicRecords 增加唯一 id、kind、title、url、domains、summary；日期、合法作者署名與 aliases 視需要加入。已授權星海投稿才可新增 guest／SE-001 起，文末加 AML 觀點回應；共讀延續 DIA 序列。
3. 登錄時確認域別與原有 manifest halls 相容，多重領域不新增第二件作品。保留舊網址及別名；新增公開作品才更新 sitemap 及必要入口。
4. `node scripts/check-catalog.cjs`：確認所有文章均有永久 ID、編碼/別名/URL 唯一、來源及搜尋整合。完成靜態、手機、鍵盤、SEO、公開部署查核，才更新正式版本紀錄。
5. 不修改已存在的收藏、歷史流量及文章編號。若重分類，調整 domains／manifest，不更改作品 ID。新增未登錄文章臨時以 ART-S-slug 顯示「待確認」，不可作正式永久編碼。
