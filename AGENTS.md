# frac-slice 專案規則

此為獨立的 GitHub Pages Web App（公開倉 `peterkuo/frac-slice`），預設分支 `main`。開工前先讀相鄰的 `../webapp-kit/AGENTS.md` 及其共用章節（`design.md`、`languages.md`、`legal.md`、`publishing.md` 與 `docs/TASTE.md`）。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。一律使用繁體中文（台灣）溝通。

- 接手固定順序：`AGENTS.md` → `docs/HANDOFF.md` → `docs/KNOWLEDGE.md`（必先完整讀完第一層與第二層，絕不擅改真人原話與憲法）→ `docs/RIGHTS.md` 與 Git 狀態。預設嚴格隔離，不讀取其他 App 專案。
- 版本管理：`version.js` 嚴格保持 `const RELEASE = 'v001';`（三位數補零格式），頁首純文字署名顯示 `v001 · Beta by TaiOne`（`dir="ltr"`，不可點擊）。Beta 轉正式版前須依 `webapp-kit/docs/PERSONA-QA.md` 通過黑盒假人驗貨。
- 離線與白名單：`offline.html` 由 `node tools/offline.mjs` 產生，禁止任何外部 CDN／字型／統計；`tools/verify.mjs` 與 `tools/history.mjs` 僅精確放行 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/?...`）。
- Storage 限制：為相容 `tools/history.mjs` 封存隔離改寫，程式碼內**只允許**呼叫 `localStorage.getItem(`、`localStorage.setItem(`、`localStorage.removeItem(`（且必包在 `try/catch` 內），禁止出現其他 `localStorage` 字樣或方法（含註解與 `clear()`）。
- 發布與驗收：交付內容變動後執行 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、以及共用庫 `stability-lint.mjs frac-slice` / `stability-smoke.mjs frac-slice`。公開發布採投遞箱模式：`node tools/publish-app.mjs frac-slice --publish --queue`（避免併發搶 `webApps` 鎖）。

## 本專案特有需求與例外

- 教具定位：台灣小學生（一～六年級）與家長／老師的原木無印風幾何分數教具（圓餅＋長條雙模式，1～12 等分，最多 3 盒假分數裝箱成帶分數）。
- R053 分享歸類：**成果／互動／帶參數設定型工具**，分享按鈕置於主頁頂列右側（只傳遞 URL Hash 片段 `#mode=...&a=...&b=...`，零上傳）。
- A4 剪紙 PDF：採純 JS 零依賴手刻 PDF 1.4 向量產生器（`pdf.js`），因離線零字型包限制，PDF 內文標籤採英文＋標準數學分數符號（如 `1/4`），並並存「直接列印預覽」SVG 模式支援在地語言標題列印。
