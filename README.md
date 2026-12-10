# Jetson Thor GPU 爆炸圖

Jetson AGX Thor GPU 的英文互動教學頁：從模組一路放大到 SM 子分區的 top view（另有 3D 爆炸圖）、各精度算力計算機、LLM roofline 估算。

## 使用

直接用瀏覽器開 `index.html`，不用建置。3D 用 Three.js，從 CDN 載入，需要網路。

```bash
xdg-open index.html
```

## 內容

- [index.html](index.html)：整個網站（Three.js 3D 爆炸圖＋算力計算機＋roofline）
- [docs/design.md](docs/design.md)：放大動畫與套件選擇的理由
