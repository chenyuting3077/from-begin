# From Begin

Robotics 的互動教學網頁，一個主題一個資料夾。

## 使用

需要 Node 22.23.4 以上。字型和 Jetson 頁的 Three.js 從 CDN 載入，需要網路。

```bash
npm install
npm run dev      # 開發，改檔案會即時更新
npm run build    # 檢查型別並輸出到 dist/
npm run preview  # 看 dist/ 的結果
```

## 教學

### MuJoCo 課程

- [mujoco/1-model-and-pd](src/lectures/model-and-pd/text.mdx)：第 1 講，用 PD 控制讓機器人的腿停在目標姿勢
- [mujoco/2-integrators](src/lectures/integrators/text.mdx)：第 2 講，比較六種數值積分器的能量誤差、精度階數與 stiffness

### 硬體

- [jetson-thor-gpu](public/jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](public/jetson-thor-gpu/docs/design.md)）

## 引用來源

- MuJoCo 課程各頁改編自 morrisx28 的 [NTUT MuJoCo course](https://github.com/morrisx28/mujoco_course)（commit [`53f7390`](https://github.com/morrisx28/mujoco_course/tree/53f7390)）：主題、順序、符號、測試系統，以及 [pineapple_v0](https://github.com/morrisx28/mujoco_course/blob/53f7390/robot/pineapple_v0/bipedwheel.xml) 的質量、尺寸和限制來自課程，原內容的權利屬於課程作者。文字、圖和程式是自己寫的，不含課程的 3D 模型檔與作業解答；本 repo 與課程沒有隸屬關係。
- Jetson 頁的資料來源列在該頁的 Sources。
- 使用的套件：[MuJoCo](https://github.com/google-deepmind/mujoco)（Apache-2.0）、[Three.js](https://github.com/mrdoob/three.js)（MIT）、[KaTeX](https://github.com/KaTeX/KaTeX)（MIT）、[Astro](https://github.com/withastro/astro)（MIT）。
