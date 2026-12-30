# Tetris-AI

原生瀏覽器俄羅斯方塊遊戲，第一版提供人工遊戲模式、可重現的方塊序列及完整的遊戲規則。

## 第一版功能

- 10 × 20 基本棋盤
- 七種 Tetromino 與 7-bag 方塊產生
- 左移、右移、順時針與逆時針旋轉
- 加速下降與直接落下
- 消除行數、分數及等級
- 暫停、重新開始與遊戲結束
- 下一方塊預覽與落點影子
- 可設定 Random Seed
- Canvas 2D 繪製
- 不使用大型前端框架或第三方執行套件

AI 自動遊戲與 Web Worker 預留於第二階段；第一版人工遊戲已可以完整操作。

## 專案結構

```text
Tetris-AI/
├── index.html
├── styles/
│   └── main.css
├── src/
│   ├── app.js
│   ├── config/
│   ├── core/
│   ├── input/
│   ├── renderer/
│   └── ui/
├── tests/
└── package.json
```

主要模組：

- `src/core/board.js`：棋盤、碰撞、合併與消行。
- `src/core/tetromino.js`：方塊形狀、旋轉與顏色。
- `src/core/pieceBag.js`：可設定種子的 7-bag 機制。
- `src/core/gameState.js`：遊戲狀態、重力、計分、暫停與重置。
- `src/input/keyboardController.js`：鍵盤操作、自訂按鍵重複，以及視窗失焦／背景分頁時清除按鍵狀態。
- `src/renderer/canvasRenderer.js`：Canvas 遊戲畫面與下一方塊預覽。
- `src/ui/uiController.js`：分數、等級、消行及狀態介面。

遊戲核心不依賴 Canvas、DOM 或瀏覽器 API，適合單元測試及未來的 AI 模組重用。

## 執行方式

專案使用 ES Modules，建議透過本機 HTTP 伺服器執行：

```bash
npm start
```

然後開啟 `http://localhost:4173`。

也可以部署至任何靜態網站空間，例如 GitHub Pages。所有資源皆使用相對路徑，無需後端或資料庫。

## 測試

使用 Node.js 原生測試執行：

```bash
npm test
```

目前測試涵蓋棋盤邊界、方塊形狀與旋轉、7-bag 隨機序列、消行計分、移動、落下、暫停、Random Seed 重現，以及鍵盤重複輸入與失焦清理。

## 鍵盤操作

| 按鍵 | 功能 |
|---|---|
| ← / → | 左右移動 |
| ↑ / X | 順時針旋轉 |
| Z | 逆時針旋轉 |
| ↓ | 加速下降 |
| Space | 直接落下 |
| P | 暂停／繼續 |

左右移動與加速下降在初次按下時立即執行，之後由遊戲以 150ms 間隔重複。原生鍵盤 repeat 事件會忽略；視窗失焦或分頁進入背景時，所有按住狀態與重複計時器會清除，重新聚焦不會恢復原本按鍵。

## Random Seed

畫面右側的 `Random Seed` 欄位可輸入任意文字。種子變更或重新開始時會重置方塊序列，使相同種子產生相同的遊戲序列。

## 開發進度

- [x] 專案結構與靜態頁面
- [x] 方塊與棋盤核心
- [x] 移動、旋轉、碰撞與直接落下
- [x] 消行、計分、等級與遊戲結束
- [x] 人工鍵盤操作
- [x] 下一方塊與 Canvas 繪製
- [x] 核心模組測試
- [ ] AI 自動遊戲與 Web Worker
- [ ] AI 多步搜尋與演算法優化
- [ ] 完整 GitHub Pages 部署流程
