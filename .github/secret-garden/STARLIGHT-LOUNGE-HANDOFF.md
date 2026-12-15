# 星空會客廳留言功能啟用交接
目前為未啟用的前端與 API；只有明確標示的主人迎賓便利貼，沒有假訪客留言或 localStorage 多人資料。獨立訪客簿已取消，星球整合為留言選填欄位。
1. 於 Cloudflare 建立獨立 D1，例如 aml-starlight-lounge。不可使用感染管制 DB。
2. 使用新 DB 執行 worker/lounge-schema.sql。如已手動建立舊版表，先查 PRAGMA table_info(lounge_notes)，僅在缺少 planet 時執行 ALTER TABLE lounge_notes ADD COLUMN planet TEXT CHECK(planet IS NULL OR planet IN ('earth','mars','moon','other')); 不刪除舊資料表或資料。
3. 將新 D1 的實際 ID 加入 wrangler.jsonc，binding 為 LOUNGE_DB；保留既有 DB 不變。
4. 設定獨立 Workers rate-limit binding LOUNGE_LIMIT（例如每 60 秒 5 次，使用未占用 namespace ID）；未設定時 POST 一律拒絕。IP 只用於 Cloudflare 限流，不寫入留言資料庫。
5. 部署後驗證 GET、POST、無效輸入、跨來源拒絕、限流、pending 不公開及審核後公開。確認行動版焦點與星種隱藏入口與留言板按鈕。
6. 審核先以 Cloudflare D1 控制台操作：SELECT id,nickname,message FROM lounge_notes WHERE status='pending'; 逐筆確認後 UPDATE lounge_notes SET status='approved' WHERE id='實際ID'; 拒絕設 rejected，個資或不適當內容應刪除。未審核不公開。定期清除過期 pending/rejected，建議 30 天內。自選星球只是趣味標記，不是真實地理位置。
7. 尚未取得 Cloudflare 管理權限，未建立資料庫、綁定、執行 migration 或正式端到端測試。請勿宣稱已正式開放多人留言。
