# From Begin

Robotics 的互動教學網頁，一個主題一個資料夾。

## 使用

直接用瀏覽器開 `index.html`，不用建置。字型與 Three.js 從 CDN 載入，需要網路。

```bash
open index.html      # macOS
xdg-open index.html  # Linux
```

## 教學

### MuJoCo 課程

- [mujoco/1-model-and-pd](mujoco/1-model-and-pd/index.html)：第 1 講，用 PD 控制讓機器人的腿停在目標姿勢
- [mujoco/2-integrators](mujoco/2-integrators/index.html)：第 2 講，比較六種數值積分器的能量誤差、精度階數與 stiffness

### 硬體

- [jetson-thor-gpu](jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](jetson-thor-gpu/docs/design.md)）
