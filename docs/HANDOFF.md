# 專案交接（frac-slice）

## 目標與使用情境
- 產品名稱：**分數磁吸切分盤**（`Fraction Slice`／`frac-slice`），目標族群為台灣小學生（一～六年級）與陪讀家長／老師。
- 核心亮點：原木無印風幾何分數教具（圓餅＋長條雙模式）、1～12 等分切割、拖曳疊合比大小（含靠近磁吸對齊與一鍵疊合）、一鍵等值分數／通分驗證、一鍵假分數裝箱成帶分數（最多 3 盒）、WebAudio 柔和木質磁吸聲、純 JS 向量 A4 剪紙 PDF 產生器與直接列印預覽、無壓力等值配對練習。
- 當前狀態：`v002 · Beta`（已完成 `docs/REVIEW.md` Top 3 與關鍵 Bug 修繕，待日後打磨並通過 Persona QA 後移除 `Beta` 標記）。

## 使用者已確認的偏好、專案例外及原因
- 美學護欄：嚴守 `webapp-kit/docs/TASTE.md`（極簡無印實體教具質感、零 emoji 充當主圖示、統一線條 SVG、數字等寬不抖動、≥ 44px 觸控區、80/20 主畫面克制、0 廣告、0 外部 CDN、100% 離線）。
- R053 分享歸類：帶參數互動工具，分享按鈕放主頁頂列右側，透過 URL `#mode=...&a=...&b=...` 分享。
- PDF 標籤策略：離線零字型依賴故純 JS PDF 採用 Helvetica + 數學分數（`1/2`～`1/12`）；並提供「直接列印預覽」呈現繁中／各語系標題。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css`：主介面、原木無印 design tokens、`@media print` 列印樣式。
- `version.js`：`const RELEASE = 'v002';`；頁首純文字署名顯示 `v002 · Beta by TaiOne`。
- `locales.js`：完整 18 語系翻譯與語系偵測（`?lang=` → 手動 → `navigator.languages[0]` → `en`）。
- `audio.js`：WebAudio 木質磁吸音效合成，無常駐震盪器，切背景自動 `suspend()`。
- `pdf.js`：純 JS 零依賴 PDF 1.4 向量 A4 產生器（`595.28 × 841.89 pt`，含貝茲圓弧、虛線剪裁框、精準 xref 表）。
- `app.js`：核心狀態機、雙盤 SVG 渲染、Pointer Events 拖曳疊合、通分等值、裝箱拆箱、無壓力配對練習、URL Hash 雙向同步、安全 `localStorage`（key: `frac-slice:state:v1`, `schemaVersion: 1`）。
- `site.js` / `sw.js` / `download.js` / `versions.js`：瀏覽器與安裝版快取隔離、`from=webApps` 相容（R037）、GoatCounter（僅限 `https://peterkuo.github.io/frac-slice/`）、`Ctrl+S`/`⌘S` 離線下載、按需載入歷史版本。

## 單檔離線版產生與驗收、授權和素材來源
- `offline.html` 由 `node tools/offline.mjs` 產生，內嵌 CSS、JS 與 MIT `LICENSE` 全文，不含 `site.js`/`download.js`/`versions.js`。
- `icons/app-{180,192,512}.png` 由 `tools/icons.mjs` 原創繪製（2×2 超取樣幾何原木分數盤）。
- 詳見 [docs/RIGHTS.md](RIGHTS.md)。

## 本次更新的通用偏好與範本同步狀態
- 查核日期：2026-12-25。依 `webapp-kit` 最新 `AGENTS.md`、`docs/TASTE.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 首版建立，並保留 `docs/WEBAPP-RULES.md` 快照。
- 強化 `tools/verify.mjs` 與 `tools/history.mjs` 同時放行 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback` 精確白名單（R042＋許願箱）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- 待完成發布與投遞箱登記（發布後更新此段）。

## 本機預覽、測試、建置及發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
在 `C:\projects\webApp\webapp-kit`：
```sh
node tools/stability-lint.mjs frac-slice
node tools/stability-smoke.mjs frac-slice
node tools/publish-app.mjs frac-slice --publish --queue
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/frac-slice`（Public）
- 分支 / Pages：`main` 根目錄 `/`
- 正式網址：`https://peterkuo.github.io/frac-slice/`

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count`（固定路徑 `/frac-slice/`、標題 `frac-slice`，僅正式站連線觸發一次）。
- Google Search Console：尚未逐案設定。

## 已測項目與結果、實機待測項目
- 自動化驗證（2026-12-26，`v002` 修繕驗收）：
  - 依 `docs/REVIEW.md` 完成 Top 3 與 4 項功能 Bug 修繕：
    1. 移除每盤重複分母步進器（`#denDownA/B`、`#denUpA/B`），保留 `1–12` 快選格鈕（熱區 ≥44px）與當前等分數顯示；將 `#language` 收進 `#helpDialog` 消除 390px 手機頂列換行並縮減手機盤面高度。
    2. 移除 `#canvasB` 的 `touch-action: none` 與畫布拖曳監聽（僅保留 `#dragHandleB` 拖曳把手），徹底解除手機盤 B 垂直捲動鎖死。
    3. 修復假分數通分預覽（`renderEquivPanel`）改為多盒並排不截斷；修復混合練習題庫去重（`6/4` 改 `5/2`）、統一圓餅／長條模型避免形狀洩漏答案、回饋對照條改為多盒真實分母不竄改 `1/d` 標記。
    4. 收斂盤 A/B `+` 鈕為淡色底框、點擊等值卡自動平滑捲回 `#trayACard`、`syncHash` 補入 `pa`/`pb` 裝箱狀態且自動語系分享不硬塞 `?lang=`、直接列印預覽補上深色 `1/d` 標籤與虛線剪裁框／180mm 寬度。
    5. 補齊 R098（`#toast` 加上 `popover="manual"` Top Layer 顯示）與 R099（練習計數重置補 Undo）。
  - `node --test tools/verify.mjs`：**15/15 PASS**（已重建 `offline.html`）。
  - `node tools/stability-lint.mjs frac-slice`：**0 error(s), 0 warn(s)**。
  - `node tools/stability-smoke.mjs frac-slice`：**5/5 gates PASS**。
- 自動化驗證（2026-12-25，`v001` 首版）：
  - `node --test tools/verify.mjs`：**15/15 PASS**（含 18 語系完整度、離線單檔白名單、`sw.js` 預快取、`preview.mjs` 放行、GoatCounter 隱私隔離、純 JS PDF 1.4 A4 位元組結構驗證、零孤兒互動控件）。
  - `node tools/stability-lint.mjs frac-slice`：**0 error(s), 0 warn(s)**。
  - `node tools/stability-smoke.mjs frac-slice`：**5/5 gates PASS**。
  - `node tools/knowledge-check.mjs frac-slice`：**0 error(s), 0 warn(s)**。
  - 無頭 Edge 深度互動驗證（1280×800 桌面／390×844 手機）：0 `console.error` / 0 `pageerror` / 0 HTTP ≥400、零水平溢位（含 `zh-TW`/`en`/`de`/`ar` RTL）、疊合比較與等值卡片、假分數 `7/4` 裝箱成 `1 3/4` 與對齊、A4 PDF 生成（20,743 bytes、`%PDF-1.4`..`%%EOF`）、無壓力配對練習、`file://` 實開 `offline.html` 皆通過。
- 視覺截圖複核（Edge）：桌面 `1280×800` 首屏零捲軸完整容納雙盤＋比較橫幅＋底部 4 顆操作鈕；分數磚裝箱後上下排等寬對齊。
- 實機待測：iOS Safari / iPadOS 主畫面獨立啟動、頂部安全區清晰度、Android Chrome 安裝、實體紙張 A4 列印比例確認、iPhone 靜音開關與 WebAudio 體感。

## 已知限制與下一步
- Beta 轉正式版前：依 `webapp-kit/docs/PERSONA-QA.md` 執行 5 角色黑盒假人驗貨、依真人與小學生試用回饋微調磁吸手感與字級、視需要擴充 18 語系母語潤飾，再移除 `Beta` 標記升版發布。

## Wave 3 CSS 回補（v003，2026-12-27）
- 補齊全域 `[hidden] { display: none !important; }`（R105），升版 `v002 -> v003`、同步 `index.html` `#feedback` 連結版號並重建 `offline.html`。
- 驗證：`node --test tools/verify.mjs`、`stability-lint` 0 error、`stability-smoke` 8/8 PASS。
