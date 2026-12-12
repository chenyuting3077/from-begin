# From Begin

Robotics 的互動教學網頁，一個主題一個資料夾。

## 使用

需要網路和 Node 22.23.4 以上。

```bash
git clone https://github.com/chenyuting3077/from-begin.git
cd from-begin
npm install
npm run dev
```

用瀏覽器開 http://localhost:4321 。下面的教學連結要先啟動才能開。

## 教學

### MuJoCo 課程

- [mujoco/1-model-and-pd](http://localhost:4321/mujoco/1-model-and-pd/)：第 1 講，用 PD 控制讓機器人的腿停在目標姿勢
- [mujoco/2-integrators](http://localhost:4321/mujoco/2-integrators/)：第 2 講，比較六種數值積分器的能量誤差、精度階數與 stiffness
- [mujoco/3-optimization](http://localhost:4321/mujoco/3-optimization/)：第 3 講，用 KKT 條件與 Newton 法找出機器人站著不動的姿勢
- [mujoco/4-lqr](http://localhost:4321/mujoco/4-lqr/)：第 4 講，用 LQR 算出回授，讓機器人被推也不倒

### 硬體

- [jetson-thor-gpu](http://localhost:4321/jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](public/jetson-thor-gpu/docs/design.md)）

## 引用來源

- MuJoCo 課程：改編自 morrisx28 的 [NTUT MuJoCo course](https://github.com/morrisx28/mujoco_course/tree/53f7390)，機器人參數也來自課程；文字、圖和程式是自己寫的。
- Jetson：見該頁的 Sources。
- 套件：[MuJoCo](https://github.com/google-deepmind/mujoco)（Apache-2.0）、[Three.js](https://github.com/mrdoob/three.js)（MIT）、[KaTeX](https://github.com/KaTeX/KaTeX)（MIT）、[Astro](https://github.com/withastro/astro)（MIT）。
