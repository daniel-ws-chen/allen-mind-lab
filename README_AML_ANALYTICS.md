# AML 4.1 花園數據觀測站｜部署前檢核
1. 本分支為待驗收開發版本。正式站目前不受影響。所有顯示值取自資料庫，未連線時顯示「—」，不灌入任何模擬或歷史點閱。
2. 以獨立 Cloudflare D1 建立 `aml-garden-analytics`，不要使用現有 DB / LOUNGE_DB。官方命令：`npx wrangler d1 create aml-garden-analytics`。取得真實 UUID 後，在現有 wrangler.jsonc 的 d1_databases 陣列追加 binding ANALYTICS_DB、database_name aml-garden-analytics、database_id 真實 UUID；不可覆寫任何現有設定。
3. 使用 `npx wrangler d1 execute aml-garden-analytics --remote --file=worker/analytics-schema.sql` 初始化新庫。確認無其他庫變更。
4. 在 wrangler.jsonc 現有 ratelimits 陣列新增 ANALYTICS_LIMIT，namespace_id 選該帳戶未使用的正整數字串，simple 設定 limit 30 / period 60。CF 平台用來源 IP 做短期限流；D1 不儲存 IP。限流是基本防護，不能保證所有自動流量被排除。可先以 Cloudflare 預覽驗收再部署。
5. `node scripts/test-analytics.mjs`（Node 24+）；執行既有 AML build 與檢核工作流後再合併正式站。確認預覽具備 DB 及 rate binding、未綁定時 API 回 503；來源標頭/GPC 測試；正常瀏覽同一頁兩次、30分鐘內重整不重複計數。測試流量不得寫入正式庫。
6. 計數只適用 sitemap + 文章 manifest 內有公開檔案之頁面，以及明確加入的秘密花園公開首頁和星空會客廳公開入口。其他未核實園區及子站預設排除，需另行查核後加入；私密頁、訪客留言管理、船艦私人區一律不追蹤。文章透過建置時統一插入追蹤腳本，不修改原始文章。
7. 計數口徑：頁面可見2秒後送出，瀏覽器 localStorage 每個頁面30分鐘去重，遵守 DNT/GPC 及公開儀表板的拒絕統計開關（維護用瀏覽器可使用此選項）；清除儲存、多設備或蓄意操縱可造成重複，非獨立訪客。僅記錄日期（臺北）、路徑、種類及加總，不保存個別瀏覽歷程。不回填 GSC 數據。
8. 已有跨館文章以各館均列計；站點總數和文章總數只計一次。歷史移除頁面的計數保留在總量，館藏分析、人氣排行套用目前館藏分類。
9. 完整館藏 /library.html#garden-analytics 提供公開儀表板，主題館藏導入入口。首頁精選仍由編輯決定，人氣榜作為參考，不自動改寫。私人進階管理面板、國別分析與訪客估計不在首批範圍。
10. 正式上線前須更新隱私說明（本分支已準備對應文案），驗證桌面/行動版、全文建置、既有 A 級無障礙要求，並確認 Cloudflare 部署結果。
