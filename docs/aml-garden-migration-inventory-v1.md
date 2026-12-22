# AML 花園移民｜第二輪資產與相依性盤點

盤點依據：GitHub `main` 原始碼，2026-12-19；僅程式碼唯讀檢視，未存取 Cloudflare 帳號、D1 資料或正式 API。

## 資產範圍

| 類別 | 原始碼線索 | 備份／移民策略 |
| --- | --- | --- |
| 靜態文章、海報、圖檔 | 儲存庫 HTML、`articles/`、`images/`、`assets/` | 完整 Git bundle + 檔案校驗碼；以 `build-dist.mjs` 重建靜態輸出 |
| 建置流程 | `build-dist.mjs`、`wrangler.jsonc` | 版本化保存並在乾淨環境驗證建置 |
| Worker API | `worker/index.js` | 逐一列出路由與 Cloudflare 專屬 API，移民時重寫適配層 |
| 星空留言 | `worker/lounge.js`、`worker/lounge-admin.js`、`worker/lounge-featured.js`、`worker/lounge-schema.sql` | D1 `LOUNGE_DB` 匯出／加密／隔離還原；測試審核權限 |
| 感染管制試辦資料 | `worker/index.js` | D1 `DB` 獨立備份與還原；先複查存取控制 |
| Sera.Phina 會談演練 | `worker/interview-lab.js`、`worker/interview-cases.js` | 盤點儲存位置、外部服務與金鑰，測試隔離部署 |
| Cloudflare 特定功能 | `wrangler.jsonc`、Worker 原始碼 | D1、Access、郵件綁定、速率限制及靜態資產綁定需另行適配 |
| 網域與 DNS | Cloudflare 控制台（尚未驗證） | 匯出 DNS 記錄清冊；不得於測試時更改正式網域 |

## 重要技術發現

1. `worker/index.js` 將 `/api/starlight-lounge/admin/*` 交給管理模組、`/api/starlight-lounge/*` 交給留言模組、`/api/sera-phina/interview/*` 交給會談模組。
2. `/api/infection-control/health` 以 D1 `DB` 做連線檢查；`/api/infection-control/state/{workspaceId}` 允許 GET 與 PUT。
3. 在 `worker/index.js` 的感染管制狀態路由中，未看到明確的登入／授權驗證。**需優先確認是否有 Cloudflare Access 或其他上游保護；未確認前不可認定端點安全，也不可直接認定資料已外洩。**
4. 星空留言公開 POST 具有 Origin、Content-Type、請求大小及 rate-limit 檢查；管理模組另驗證 Cloudflare Access JWT。仍須以測試確認實際部署設定。
5. `build-dist.mjs` 會排除 Worker、部署設定與部分開發檔案，因此**公開站點的 `dist` 不等於完整災難復原備份**。
6. GitHub 儲存庫為公開，因此任何 D1 備份、私人留言、存取憑證、個資或密鑰都不可提交到這裡。

## 下一輪待確認（需管理者控制台／獨立環境）

- [ ] GitHub 2FA、分支保護、Actions 權限與金鑰輪替政策。
- [ ] Cloudflare 2FA、Access 應用程式覆蓋範圍、Worker 路由與安全設定。
- [ ] D1 兩個資料庫的備份頻率、PITR／匯出能力、資料量與保留期。
- [ ] 感染管制試辦 API 是否受上游 Access 保護；若無，先提出最小權限補強方案，未授權不得改動正式服務。
- [ ] Sera.Phina 會談模組是否儲存個資、使用何種 API 金鑰／第三方服務。
- [ ] 獨立加密備份存放位置、保留期限及離線還原驗收。

## 建議復原順序

1. 先恢復唯讀靜態文章、圖片與導覽。
2. 在隔離環境恢復 D1 schema 與資料。
3. 驗證身份授權後才啟用留言審核、會談及感染管制 API。
4. 確認郵件、速率限制與監測，再考慮正式網域切換。

> 本文件僅為盤點；未產生可下載的備份、未執行 D1 匯出、未改動正式系統。
