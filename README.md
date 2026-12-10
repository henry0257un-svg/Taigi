# 講看看｜台語語音輸入法

07 長輩友善版。台語錄音 → 台羅拼音 → 漢字候選 → 複製。

## 上傳到 GitHub
1. 解壓縮 ZIP。
2. 在 GitHub 建立空白儲存庫，例如 taigi-input。
3. 點 Add file → Upload files，把解壓縮後的所有檔案與資料夾一起拖入。
4. 確認 docs、scripts、tests 和 README.md 出現在儲存庫根目錄，再按 Commit changes。

## 讓網站可以連線使用
在儲存庫 Settings → Pages，Source 選 Deploy from a branch，Branch 選 main，資料夾選 /docs，按 Save。
等待 GitHub 顯示網站網址後，用 iPhone Safari 或 Windows 瀏覽器開啟。
GitHub Pages 是否可啟用取決於帳號方案和儲存庫可見性，以設定頁面顯示為準。
不要直接雙擊 HTML 測試錄音。正式使用需要 HTTPS。

## 目前功能
- 大字與可再放大的字級，記住閱讀設定。
- 依操作狀態更新下一步提示，提供國語朗讀提示。
- 錄音、回放、轉圈動畫、等待秒數、停止辨識。
- 漢字候選、可修改草稿、複製與貼上教學。
- 重新錄音與清除前詢問確認。

## 使用條件與限制
不需要付費 AI API 或金鑰。第一次下載模型約 247 MB，需要網路。
模型與部分程式從 Hugging Face 和 jsDelivr 載入，尚不保證完全離線。
錄音與辨識在使用者裝置處理。最多錄音 15 秒。
iPhone 已回報 4.7 秒錄音辨識約 24.3 秒，5.4 秒錄音約 21.1 秒，準確度仍不穩定。
拼音選字對部分長輩仍需協助。國語朗讀依裝置支援而定。

## 檔案
- docs/：可直接託管的網站全部檔案。
- scripts/：模型相容性處理工具。
- tests/：漢字候選測試，可用 node tests/hanzi.test.mjs 執行。
- TECHNICAL-NOTES.md：開發紀錄及第三方來源。

範例錄音限非商業用途，模型與詞典各自有授權條款，詳見網站來源說明與 docs 內的授權檔案。
