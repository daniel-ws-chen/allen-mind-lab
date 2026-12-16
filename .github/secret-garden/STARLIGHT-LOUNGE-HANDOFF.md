# 星空會客廳｜管理與通知交接
## 正式留言板
2026-12-16 已建立獨立 D1 aml-starlight-lounge、執行 worker/lounge-schema.sql，設定 LOUNGE_DB、LOUNGE_LIMIT。正式部署 4f68f3b 成功，測試留言寫入 pending，未公開，後設 rejected。感染管制 DB 不變。不要再次建立資料庫、刪資料或使用感染管制 DB。
## 艦長審核室
網址 https://allenmindlab.com/api/starlight-lounge/admin/
程式已準備，未完成 Access 設定時一律 403，不能讀取資料庫。只在正式網站的指定管理路徑增加 Access，不要保護整個網站或 /api/starlight-lounge/notes。
1. Cloudflare Zero Trust → Access 控制 → Applications → Add self-hosted application。僅保護 allenmindlab.com/api/starlight-lounge/admin 及其子路徑；以實際 Access 設定介面確認兩者均受保護。允許艦長唯一認可的電郵地址，使用一次性 PIN 或已核准登入方式；不要設定 Everyone、Bypass 或其他允許對象。
2. 取得該應用程式 AUD 及團隊 issuer (https://<team>.cloudflareaccess.com)。在 allen-mind-lab Worker 的生產環境執行時變數與機密（非建置變數） 設定 LOUNGE_ACCESS_ISSUER、LOUNGE_ACCESS_AUD、LOUNGE_ADMIN_EMAIL。優先以 secrets 持久保存，不將電郵、憑證、API key 寫入 GitHub。
3. 先用無登入瀏覽器測試公開留言 GET 正常、管理頁/API 403 或 Access 登入提示；登入艦長帳號，再測試待審、核准、拒絕、跨來源拒絕、登出後無法存取。非艦長帳號不得讀取或寫入。程式額外驗證 RSA 簽章、issuer、aud、exp、email、host；不信任單純 Access header。執行 node scripts/test-lounge-admin.mjs 可驗證本機安全分支。不要自動核准真實訪客留言。
## 電郵通知
預留 Cloudflare Email Service 的 LOUNGE_MAIL binding。只對新成功存入的留言通知；固定收件人、寄件人、標題與登入網址，不寄送未審留言原文或個資，不接受訪客指定收件人；通知失敗不影響留言，記錄警告（不記錄內容）。未配置時不寄信；沒有歷史補寄或保證投遞。
1. 確認已驗證通知收件地址且寄件網域可寄出，勿任意改 MX/DNS 或升級付費。
2. 確認後在 wrangler.jsonc 增加 send_email binding name LOUNGE_MAIL，限制寄件地址，並由執行時機密固定使用已驗證收件人，避免將個人信箱寫入 GitHub。Worker settings 設 LOUNGE_NOTIFY_FROM/LOUNGE_NOTIFY_TO，避免公開秘密，正式部署後以非公開工程留言測試一次收件。
3. Cloudflare 官方說明：https://developers.cloudflare.com/email-service/configuration/send-bindings/ 及 https://developers.cloudflare.com/workers/configuration/cloudflare-access/
## 管理 fallback
可在獨立 D1 console 查詢 SELECT id,nickname,message FROM lounge_notes WHERE status='pending'; 經艦長確認後按 ID 更新 approved 或 rejected。勿在公開頁面貼入管理資訊；定期處理過期資料。

## 精選星光與歷史留言
主板固定兩則主人留言、最多兩則精選、最新六則未精選的已公開留言；更多星光每頁六則。歷史留言不因展示而刪除。已公開標籤可勾選或取消精選，資料庫限兩個欄位；拒絕或退回待審自動移除精選。首次經授權的精選操作會建立獨立 lounge_featured 表和清理 trigger，不需手動遷移原留言表；未建立表前讀取照常運作。本機執行 node scripts/test-lounge-featured.mjs（Node 22.13+）驗證。