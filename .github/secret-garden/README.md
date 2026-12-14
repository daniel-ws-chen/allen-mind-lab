# AML 4.0 祕密花園｜Phase 0 復原紀錄

2026-12-14 · feature/aml-4-secret-garden · 等待 Allen 確認方向

## 復原結論

- AML 基準為 origin/main 的 05ccc9c1c2715a3a12ee1fa8aff0831caa1162e6。正式首頁 index.html 的 .aml-event-horizon 與線上回應均連至 [舊站 #rift](https://aml-garden-40-preview.alivelake16387.chatgpt.site/#rift)。未改入口、主分支、正式路徑或部署設定。
- Sites 儲存版本 1–10 逐筆對應原型 Git 的 10 個提交，版本 10 部署成功，原始碼 main 位於 6293e1526f3b3cf6d62c2d3b4c16424a9d20fad5。畫面及程式標示「祕密基地 α 07」，本文件沿稱 α0.7。它與 AML 主站是兩個獨立 Git 歷史。
- 已把這版所有 9 個公開檔原樣保存於 [alpha-07/dist](alpha-07/dist)，共 959,997 bytes。逐檔核對預覽站一致。原庫只有這些直接執行的 HTML、CSS、JS、WebP 和一個 Sites 主機設定。沒有另一套框架源碼或建置依賴。主機設定只留於工作區備份，避免把舊專案綁定帶入 AML。
- [SHA256SUMS](alpha-07/SHA256SUMS) 驗證公開檔。[history.txt](alpha-07/history.txt) 依序記下各次提交及檔案增刪。第 9 版有 closet.js、manager.webp、stats.webp，第 10 版改用 irrigation.js 並移除兩張圖。舊版內容仍可由歷史備份取回，請勿用舊檔直接覆蓋新版。
- 完整歷史與快照另存雲端工作區，未放入公開 GitHub。請下載異地保存，工作區不保證永久保留。
  - /workspace/AML-garden-history.bundle，SHA-256 為 a894a5880a124ec9509218376429d3ac37a32888eab09da7f2b1fe2ffbdf5f34
  - /workspace/AML-garden-v10.zip，SHA-256 為 9bd2dfd15b762a61de44ed9685189cbe4cb4afd2c034a0379a82683cb4ad8bd6
- 中斷範圍。原型遠端 main 未超前於第 10 版。AML 工作區有既有 build-dist.mjs 排除清單差異、未追蹤 .gitignore、AGENTS.md、package.json、package-lock.json，未納入本次提交。現工作區無原型舊工作樹或 stash。無法從遠端證明另一個 Work 工作階段沒有未提交修改。未取得該環境的暫存檔、對話筆記、分層圖稿、瀏覽器個人資料。若日後找回，先唯讀另存，再以第 10 版為基準逐檔比對。不得假定這些已移轉。

## 介面與資料盤點

index.html 含星空、書單和共用函式。secret.js 處理黑洞、觀測站與溫室。irrigation.js 記錄閱讀，garden.js 處理三盆、名稱、時間、匯入匯出。兩份 CSS 和 nebula、world、xier 三張 WebP 採相對路徑。舊腳本依賴載入順序及共用全域變數。#rift 會聚焦入口並計入一次敲門。原型為純前端，沒有花園帳號同步。

| 來源及 localStorage 鍵 | 實際語意與相容性 |
|---|---|
| AML 的 amlMyAmlV1 | my-aml.js 及 reading-paths-myaml.js 的 saved、recent 儲存八種閱讀路徑 ID，最近五條。讀寫會過濾 ID 並重建物件，直接塞文章 slug 或新增欄位會丟資料。 |
| amlRecentArticlesV1 | aml-site.js 寫入最近五篇的 path、title，依路徑去重，移除項目不清段落。開啟不代表主動收藏。 |
| amlReadingV1: 加 /articles/slug | index 和 hash 只用來恢復段落，讀到文末會清除。 |
| amlManagementSelfStudyV1、amlPbsSelfStudyV1、amlDisabilitySelfStudyV1 | 正式自學閱讀、練習及總測驗。花園不得寫入。 |
| 預覽的 aml:garden:2 | pots 長度三，空值或 kind、date、nick，selected 為 0–2。kind 依序為好奇、留白、勇氣。日期是 UTC+8 日序，非毫秒。舊版以經過日數分為星種、新葉、花期。 |
| aml:dawn:v1 | 舊單株後備值，儲存新版時會移除此鍵，先封存再測。 |
| aml:library:1 | 明確標記的閱讀索引陣列，非收藏。opened 為暫存。固定使用 [book-slugs.json](alpha-07/book-slugs.json) 的 0–11 順序，已核對 12 個唯一 slug 均存在於主站 118 篇 manifest。 |
| aml:leaf、aml:fern | open、grown 代表舊版探索旗標，原生備份不含這兩項。 |

### 文章收藏與星光

目前 My AML 沒有可直接沿用的文章收藏集合。下一期先由 My AML 擁有唯一的文章收藏資料，花園只讀取其投影。建議新增獨立且有版本的文章收藏儲存鍵，存 slug 和首次自主收藏時間。文章資訊由 data/articles-manifest.json 取用。canonical、articlePath 正規化去除 .html、查詢及片段後查表，拒絕非本站或不存在的文章。改名建立別名表，未能配對的項目保留待核對。

兩個介面共用新增、取消、查詢及變更通知。同頁通知與跨分頁 storage 事件都要測試，重複操作冪等，寫入失敗不得顯示已保存。取消收藏即移除當前星光，年輪是否留存匿名摘要需另確認。星光可早於星種，閱讀、開啟、停留或完成測驗都不自動轉成星光。禁止另存第二份可修改的星光文章清單。

## 外站備份及移轉風險

兩個網域的 localStorage 互不相通。只有使用者原本的瀏覽器設定檔能讀出原紀錄。本次未匯入任何人的資料，請保留原站及其網站資料。

1. 在原裝置原瀏覽器進入黑洞花園，按「備份花園」。保留原始 JSON 和離線副本。格式為 version 等於 AML-garden-1、pots、reads。若需要保留 selected、探索旗標和舊單株值，另在原站以瀏覽器儲存空間工具唯讀抄存上表五鍵，包含不存在的狀態。切勿把暱稱或閱讀紀錄提交 Git。
2. 原型限制 32,000 bytes，檢查三格、kind 整數 0–2、日序及閱讀索引。舊匯入會覆蓋三盆、合併足跡並自動選第一個非空盆，且分次寫入，可能只寫入部分資料。禁止直接在有紀錄的瀏覽器試還原。
3. 未來建議以本機檔案進行預檢，先顯示來源、落差和衝突。確認書單版本後再轉 slug。未知版本、異常日期或無法配對的項目先隔離。足跡只可作為舊紀錄，不能回填假時間或變成珍藏。
4. 三盆與一星種衝突。建議由本人選一株延續，其餘保存在唯讀舊版紀念檔。也可保留全份備份，另從空花園開始。已有目標星種時先停止並請本人決定。不要自動合併個體或採第一盆。先備份目標、試算、確認、一次寫入並讀回驗證，失敗恢復原值。同一份重匯不可重複增加紀錄。
5. 若原站資料已清除且無備份，Git 無法復原個人花園。可還原原型供體驗，個人狀態須另建。無會員時只可保證每個瀏覽器設定檔一星種，無法跨裝置識別同一人，共用裝置亦有隱私風險。

## 回歸方案與下一步

- 原則為一人、一星種、一座花園。個體差異來自個體特質、自主珍藏及時間沉澱。保留舊版作參照，將三盆、固定三型和兩天花期與新版模型分離。無積分競逐、每日任務、枯萎、排行及多星種蒐集。專屬花語、生命年輪、分享紀念卡均延後。分享前需明示內容，預設不帶個人閱讀史。
- 建議下一期先定稿資料契約、舊檔預檢與衝突測試，經 Allen 確認再實作 My AML 單一文章收藏。其後才建立 /secret-garden/ 獨立 HTML、模組腳本與容器限定樣式。沿用 #rift 深連結及鍵盤焦點，支援減少動畫、手機、低效能與無儲存權限。不得將原型腳本直接併入 aml-site.js。
- 同源可共享文章收藏，亦會擴大程式讀寫主站儲存的權限。透過小型資料介面隔離，禁止清空整個 localStorage，匯入字串用純文字呈現。沿用 build-dist.mjs 和 wrangler.jsonc 的靜態資產流程，不使用 D1、會員或付費服務。先用獨立本機埠，再用已批准的隔離測試站與虛構資料。正式入口需另行核准，保留舊站匯出窗口。回退時先恢復原外站連結，保留新舊資料，勿執行降版覆寫。

## 還原與驗收

此目錄在 .github 下，建置排除，勿複製至正式網站 dist。以空目錄還原完整歷史，明確指定 main。只需現版時可直接使用快照。

```sh
git clone -b main /workspace/AML-garden-history.bundle /tmp/aml-garden-check
git -C /tmp/aml-garden-check fsck --full
(cd .github/secret-garden/alpha-07 && sha256sum -c SHA256SUMS)
diff -qr /tmp/aml-garden-check/dist .github/secret-garden/alpha-07/dist
python3 -m http.server 8767 --bind 127.0.0.1 --directory /tmp/aml-garden-check/dist
```

在另一終端從 AML 根目錄執行 node .github/secret-garden/restore-smoke.cjs，需 Playwright 與 Chromium。測試只用隔離瀏覽器和虛構 JSON，不使用真實個資。完成後停止伺服器。Phase 0 已驗證 Git 還原、公開檔相符、390 與 1280 寬度可從 #rift 進入並完成匯入及匯出往返。尚未在原使用者裝置驗證，未實作正式移轉。

## Phase 1｜文章珍藏與星光的單一資料來源

2026-12-14，開發分支基準 039f926fa2b88209d8515f9ae9372dbbb8f5e64a。以上 Phase 0 描述保留為歷史盤點。本期只加入主動珍藏及 My AML 清單，未啟用花園、星種、年輪或舊資料移轉。

- article-keepsakes.js 匯出 createCollection(manifest)。文章頁共用 aml-site.js 的 manifest 請求，接受同一文章的乾淨網址或 .html 路徑，忽略查詢與片段。My AML 依 manifest 顯示標題與日期。
- 每篇使用一個 localStorage 鍵 amlArticleSavedV1: 加 slug，值為十進位 Unix 毫秒字串。不同文章可由不同分頁獨立更新。同篇同時寫入以最後成功寫入為準。移除後重加視為新一次珍藏。沒有取消紀錄、歷史年輪或額外星光副本。
- 未來花園使用 list() 取得由新到舊的 slug、title、articlePath、savedAt，使用 subscribe(refresh) 接收同頁、跨頁與返回頁面通知，卸載時呼叫回傳的取消訂閱函式。savedAt(slug) 回傳時間或 null。只有明確使用者操作才可呼叫 setSaved(slug, boolean)。同一狀態重送不改時間。
- 只讀取已登錄 slug。舊 slug 不再列出但鍵保留，仍需日後建立改名對照。無網路時目錄可能無法載入。儲存遭阻擋時保留閱讀功能。清除瀏覽器資料會失去珍藏，尚無跨裝置同步。外站 α0.7 無法讀取本站珍藏。
- 建置後用 8765 埠服務 dist，執行 node .github/tests/keepsakes.cjs。回退時撤回 Phase 1 的程式變更即可，保留珍藏鍵與所有既有資料。

## Phase 2｜祕密基地與星光觀測站

2026-12-14，基準 76b54766。獨立入口 /secret-garden/#rift，#arrival 為曦兒場景，#stars 為觀測站。只在開發分支測試，沒有修改主站黑洞或外站原型。noindex 只用於搜尋引擎，並非存取控制。

三張 WebP 依 α0.7 原檔複製。為了先驗證同源珍藏，這版從黑洞直接進入曦兒場景，也可從頁尾直達觀測站。尚未移入多次敲門、問答、舊遊戲、三盆、星種演化與匯入機制。保留原始快照供比較。

觀測站透過 article-keepsakes.js 的 createCollection、list、subscribe 顯示珍藏，每篇一星，標題可用鍵盤選取與開啟。星位僅供視覺排列，沒有分數或成長含義。目錄讀取與儲存錯誤有重試入口。跨網域、跨瀏覽器不會同步。

在 AML 根目錄執行 node build-dist.mjs 後用 python3 -m http.server 8765 --bind 127.0.0.1 --directory dist 提供測試站。另一終端執行 node .github/tests/garden-phase2.cjs，需 Playwright、Chromium 和 @axe-core/playwright。使用同一來源開啟文章末尾的珍藏按鈕，再回到觀測站。測試覆蓋 320、390、768、1280 寬度，390 和 1280 另檢查三個場景的 axe 規則。

若要回退，撤回 Phase 2 提交並重新建置，毋須清除瀏覽器或修改文章珍藏。未經確認不要合併至 main。

## Phase 3｜星種誕生與視覺原型

2026-12-14，基準 3aa74001。從曦兒場景或星光觀測站前往 /secret-garden/#seed。進入時只讀取資料。無珍藏也可以主動迎接星種，未迎接時仍可珍藏及觀看星光。

- 每個來源與瀏覽器設定檔共用一筆 localStorage 的 amlGardenSeedV1，包含隨機 128 位元 id（32 個十六進位字元）、bornAt（毫秒）和 name（去除頭尾空白後最多 16 個 Unicode 碼點）。名稱可留空，不用作識別。個體外觀由 id 推導，色相、水滴輪廓、傾斜角、光脈與周圍微光只用於表達差異，沒有稀有度。名字與時間不影響外觀。
- Web Locks 支援環境會將同來源的建立與改名操作排隊。無此 API 時改為讀取後寫入，極短的同時操作可能由最後一次寫入決定。遇到無法解析的紀錄，停止建立與覆寫。未提供重新抽取、清除、跨裝置同步、舊版移轉或個人備份。清除網站儲存會丟失星種。
- 本期沒有時間演化或依文章內容修改星種。建議下一階段先確立哪些初始特質永久保留、哪些特質能受文章主題與時間影響，以及取消珍藏的規則。不可把停留時間、連續登入或篇數當成成長門檻。
- 使用 Phase 2 的本機測試站，執行 node .github/tests/garden-phase3.cjs。涵蓋並發建立、名稱長度、重載、跨分頁、異常紀錄、寫入失敗與 axe 掃描。回退程式時保留 amlGardenSeedV1，Phase 2 不會讀寫此鍵。

## Phase 4｜光葉與館藏色彩

2026-12-14，基準 a2fa57ab。觀測站與星種室共用 catalog.js 載入的 manifest 及 Phase 1 珍藏介面。evolution.js 只做顯示計算，不寫入時間、文章清單、分數或歷史。移除本期提交可回到 Phase 3，無須改資料。

- 個體保留原來的輪廓、光脈、名稱與底色。從 id 取第六個位元組作為個體參數。八片光葉從一開始就存在。以誕生後天數 d 算出舒展比例 d/(d+τ)，τ 依個體落在 10 到 22 天。以整小時為精度，每分鐘在畫面可見時重算，離線期間也計入。文字描述分段，不解鎖獎勵。
- 每個有珍藏的館別在光葉上顯色。跨館文章均分權重，色澤依館內珍藏持有天數 t 的 t/(t+14) 加權平均。先珍藏、後誕生也採原始珍藏日期。取消後依現況重新調色，不影響舒展比例。若重加，持有時間重新計算。沒有收藏、目錄或儲存失效時保留本色。視覺參數屬初版提案，可調整。
- 受裝置時鐘影響，負時差歸零。調早系統時間會暫時顯得較年輕，恢復時鐘後重算。尚未建立生命年輪，也未保存已取消的珍藏。
- 在 8765 埠提供建置後的 dist，執行 node .github/tests/garden-phase4.cjs。使用固定星種與模擬時間核對初生、14 天、90 天、跨分頁取消、未送出的名字、時鐘倒退、目錄重試、鍵盤跳轉。
