# From Begin

Robotics 的互動教學網頁，一個主題一個資料夾。

## 使用

需要 Node 22.23.4 以上。字型、Three.js 和 MuJoCo 從 CDN 載入，需要網路。

```bash
npm install
npm run dev      # 開發，改檔案會即時更新
npm run build    # 檢查型別並輸出到 dist/
npm run preview  # 看 dist/ 的結果
```

## 教學

### MuJoCo 課程

- [mujoco/1-model-and-pd](public/mujoco/1-model-and-pd/index.html)：第 1 講，用 PD 控制讓機器人的腿停在目標姿勢
- [mujoco/2-integrators](src/lectures/integrators/text.mdx)：第 2 講，比較六種數值積分器的能量誤差、精度階數與 stiffness

### 硬體

- [jetson-thor-gpu](public/jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](public/jetson-thor-gpu/docs/design.md)）
