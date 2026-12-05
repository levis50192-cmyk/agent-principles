# 洗衣機實驗室（2D 卡通 Reels 系列）

直式 1080×1920、30 秒、字幕＋音效配樂、無旁白。Remotion（SVG）製作。

| 集 | 狀態 | 檔案 |
|---|---|---|
| 太空洗衣機：在太空用滾筒洗衣機會怎樣？ | 初版影片 | `space-washer.mp4`、`src/Space.tsx`、`space_audio.py` |
| 太空洗衣機（3D 寫實版，24 秒） | 影片 | `space-washer-3d.mp4`、`src/SpaceReal.tsx`、`space_audio_3d.py`（在 3D 專案以 @remotion/three 渲染） |
| 子彈丟進洗衣機一直脫水會爆炸嗎？ | 示意圖 | `previews/bullet/`、`src/Bullet.tsx` |
| 洗衣機塞滿衛生紙會怎樣？ | 示意圖 | `previews/toilet-paper/`、`src/Paper.tsx` |

`src/Bullet.tsx` 也匯出共用的洗衣機角色與字幕元件，另外兩集都引用它。

## 太空洗衣機的事實依據
- 國際太空站沒有洗衣機；髒衣服打包放進貨運船，隨船進大氣層燒毀。
- 沒有重力時水不會沉到底，會聚成水球。
- 滾筒洗衣機靠衣服被帶高後摔落拍打來洗；微重力下衣服不會掉落。
- 角動量守恆：機身沒固定時，滾筒轉向一邊，機身會往反方向轉。
- 脫水靠旋轉產生的離心效果，不需要重力（NASA 也有利用旋轉做人工重力的洗碗機概念）。

## 解說版樣板（15 秒示範）
`space-washer-explainer.mp4`、`src/Explainer.tsx`：上方固定標題、中間米色紙張主畫面、四格漫畫＋標籤＋印章、下方字幕。換主題只要換內容。

## 卡通角色＋3D 世界（示意圖）
`previews/toon-world/`、`src/toon-world/WasherToon.tsx`：墨線、景深、調色的做法參考 mromidev/claude-animated-shorts（MIT）。

## 互動短劇版（space-washer-skit.mp4）
- `src/toon-world/WasherSkit.tsx`：太空人和洗衣機的互動短劇，30 秒，用 toon-world 管線渲染（Remotion + three，軟體 GL 約 11 秒一格，分兩段渲染再接起來）。
- `src/toon-world/skit_audio.py`：用 numpy 合成的配樂、音效和對話泡泡的嘰喳聲。
