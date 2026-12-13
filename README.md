# Robotics From Begin

Robotics 的互動教學網頁，一個主題一個資料夾。

## 使用

直接用瀏覽器開 https://chenyuting3077.github.io/robotics-from-begin/ 。

在自己的電腦執行需要 Node 22.23.4 以上，啟動後開 http://localhost:4321 ：

```bash
git clone https://github.com/chenyuting3077/robotics-from-begin.git
cd robotics-from-begin
npm install
npm run dev
```

## 教學

### MuJoCo 課程

- [mujoco/1-model-and-pd](https://chenyuting3077.github.io/robotics-from-begin/mujoco/1-model-and-pd/)：第 1 講，用 PD 控制讓機器人的腿停在目標姿勢
- [mujoco/2-integrators](https://chenyuting3077.github.io/robotics-from-begin/mujoco/2-integrators/)：第 2 講，比較六種數值積分器的能量誤差、精度階數與 stiffness
- [mujoco/3-optimization](https://chenyuting3077.github.io/robotics-from-begin/mujoco/3-optimization/)：第 3 講，用 KKT 條件與 Newton 法找出機器人站著不動的姿勢
- [mujoco/4-lqr](https://chenyuting3077.github.io/robotics-from-begin/mujoco/4-lqr/)：第 4 講，用 LQR 算出回授，讓機器人被推也不倒
- [mujoco/5-walking](https://chenyuting3077.github.io/robotics-from-begin/mujoco/5-walking/)：第 5 講，規劃雙足機器人什麼時候踏、踏在哪裡，以及身體怎麼跟著移動
- [mujoco/6-reference-motion](https://chenyuting3077.github.io/robotics-from-begin/mujoco/6-reference-motion/)：第 6 講，用逆向運動學把走路規劃換成每個關節的角度，存成 reference motion
- [mujoco/7-mpc](https://chenyuting3077.github.io/robotics-from-begin/mujoco/7-mpc/)：第 7 講，用 MPC 往前預測並遵守限制，讓機器人被推也不會滾下桌

### 硬體

- [jetson-thor-gpu](https://chenyuting3077.github.io/robotics-from-begin/jetson-thor-gpu/index.html)：Jetson AGX Thor GPU 的 top view 放大與 3D 爆炸圖、算力計算機、LLM roofline 估算（[設計取捨](public/jetson-thor-gpu/docs/design.md)）

## 引用來源

- MuJoCo 課程：改編自 morrisx28 的 [NTUT MuJoCo course](https://github.com/morrisx28/mujoco_course/tree/53f7390)，機器人參數也來自課程；文字、圖和程式是自己寫的。
- Jetson：見該頁的 Sources。
- 第 5、6 講的機器人模型：[Open Duck Mini](https://github.com/apirrone/Open_Duck_Mini)（Apache-2.0），[改過的地方](public/open-duck-mini/README.md)。
- 套件：[MuJoCo](https://github.com/google-deepmind/mujoco)（Apache-2.0）、[Three.js](https://github.com/mrdoob/three.js)（MIT）、[KaTeX](https://github.com/KaTeX/KaTeX)（MIT）、[Astro](https://github.com/withastro/astro)（MIT）。
