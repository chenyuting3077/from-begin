# 設計取捨

## 放大動畫

- 鏡頭沿 van Wijk & Nuij (2003) 的最佳平移＋縮放路徑移動，與 d3.interpolateZoom 同一套公式；縮放是對數尺度，看起來等速。路徑公式見 [d3-interpolate/zoom](https://d3js.org/d3-interpolate/zoom)。
- 時長依路徑長度 S 計算（S × 900 ms，限制在 0.7–1.3 s）。一般 UI 動畫建議 100–500 ms（[NN/g](https://nngroup.com/articles/animation-duration)），但大幅縮放需要更長的時間。
- 上層在動作中段（p = 0.3–0.6）淡入，疊在不透明的方塊上；下層到 p = 0.75 之後才淡出，這時它大多已移出畫面。這樣避免兩層同時半透明重疊（[Material choreography](https://m2.material.io/design/motion/choreography.html)）。
- 連跳多層時只有第一步加速、最後一步減速，中間等速串接，不會一頓一頓。
- 這條路徑不適合中途換目標（[Reach & North 2018](https://arxiv.org/pdf/1801.09358)），所以縮放進行中會鎖住鏡頭操作。
- 縮放結束時，把縮小的上層換回原尺寸、鏡頭同比例換算，畫面完全相同，不會跳動。

## 語言與套件

- 純 HTML + JS 單一檔案，不需建置：artifact 與 GitHub 都能直接開，CSP 只允許幾個 CDN。
- Three.js r170 從 jsDelivr 用 import map 載入。gzip 後約 170 kB；Babylon.js 約 1.4 MB，且多半是用不到的遊戲引擎功能（[比較](https://www.utsubo.com/blog/threejs-vs-babylonjs-vs-playcanvas-comparison)）。
- 沒用 React Three Fiber：頁面沒有其他 React 元件，多一層執行環境卻沒有好處。
- 沒用 camera-controls 或 GSAP：camera-controls 的轉場不是 van Wijk 路徑，GSAP 只用得到補間；自己寫約 15 行。
- 沒用 TypeScript：單頁、程式約 400 行，加入型別要多一個建置步驟，不划算。
