# 星種培育艙整合驗收

Starseed-Lab.zip 保存 Allen 驗收的 Sites 原型 d135bdefeaeb4f215479f800052a440ce063eb7a。README.md 只描述封存原型。整合基準為 7c0054e9c1bd8e0f54b27a0151c3fcb84462ce72。

星種室建立星種後才會出現培育艙入口。培育艙透過 record.js 唯讀使用原有紀錄，沒有星種時回到星種室。以識別碼決定花色、葉形及五種花語，現有收藏和收藏時間影響葉脈。培育操作不改寫任何資料。收藏移除不影響生命階段。

暫用 evolution.js 的 growth 0.06、0.18、0.60 作為萌芽、孕蕾、初綻門檻，初綻約需 15 至 33 天。依裝置時鐘計算，不儲存永久解鎖旗標。匯出前重新核對當下星種與成熟度。分享需裝置允許，否則改下載 PNG。沒有跨網域同步。若需立即驗收成熟效果，使用隔離瀏覽器測試資料，不要修改讀者紀錄。

在有 Playwright 的環境執行 node build-dist.mjs，再開 python3 -m http.server 8765 --bind 127.0.0.1 -d dist。以 node .github/tests/starseed-cabin.cjs 驗證四階段、下載尺寸、跨頁收藏及資料不變性。可設定 AML_TEST_BASE 指向分支預覽。回退時撤回整合提交即可，無需變更本機資料。
