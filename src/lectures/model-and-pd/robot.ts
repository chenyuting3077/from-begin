/** The wheeled biped: its MJCF, its limits and the pose that the controller holds. */
export const TIMESTEP = 0.005, CALF_LIMIT = -3.3, MAX_TORQUE = 23.7;
/** Joint angles in actuator order: thigh, calf, wheel of the left leg, then of the right leg. */
export const TARGET = [1.27, -2.127, 0, 1.27, -2.127, 0];

const leg = (s: string, y: number, thigh: string, calf: string, wheel: string) => `
<body name="${s}_thigh_link" pos="-0.0341458 ${y * .085} 0.0485">
 <inertial ${thigh}/><joint name="${s}_thigh_joint" range="0 2.1"/>
 <geom type="box" size="0.04 0.0175 0.125" pos="0 ${y * .0175} -0.104"/>
 <body name="${s}_calf_link" pos="6.23304e-05 ${y * .0383} -0.18">
  <inertial ${calf}/><joint name="${s}_calf_joint" range="-3.3 0"/>
  <geom type="box" size="0.025 0.0118 0.065" pos="0 ${y * .0118} -0.04"/>
  <geom type="cylinder" size="0.03 0.015" pos="0 ${y * .00255} -0.18" quat="0.707388 ${-y * .706825} 0 0"/>
  <body name="${s}_wheel_link" pos="0 ${y * .04255} -0.18">
   <inertial ${wheel}/><joint name="${s}_wheel_joint" actuatorfrcrange="-3.69 3.69"/>
   <geom type="cylinder" size="0.07 0.0115" pos="0 ${-y * .01} 0" quat="0.707388 ${-y * .706825} 0 0" priority="1" condim="6" friction="0.8 0.02 0.01"/>
  </body></body></body>`;
const RIGHT = leg('R', -1,
  'pos="-0.00116866 -0.0168014 -0.141575" quat="0.694626 -0.0171555 0.0223094 0.71882" mass="0.79" diaginertia="0.00401836 0.00364268 0.00052296"',
  'pos="-0.0001318 -0.0152534 -0.11185" quat="0.706227 -0.0114844 0.0119533 0.707791" mass="0.624823" diaginertia="0.00520652 0.00517913 0.000193779"',
  'pos="-6.2331e-05 0.00898741 -1.05886e-08" quat="0.707107 0 0 0.707107" mass="0.3" diaginertia="0.000934 0.00048 0.00048"');
const LEFT = leg('L', 1,
  'pos="-0.00111964 0.0168014 -0.141576" quat="0.71882 0.0223094 -0.0171555 0.694626" mass="0.79" diaginertia="0.00401836 0.00364268 0.00052296"',
  'pos="-9.65115e-05 0.0152581 -0.111914" quat="0.707119 0.0120204 -0.0115411 0.706899" mass="0.624823" diaginertia="0.00521172 0.00518528 0.000193726"',
  'pos="-8.11407e-10 -0.00898741 2.81785e-10" quat="0.707107 0 0 0.707107" mass="0.3" diaginertia="0.000934 0.00048 0.00048"');
const each = (f: (name: string, part: string) => string) => ['L', 'R'].flatMap(s => ['thigh', 'calf', 'wheel'].map(p => f(`${s}_${p}`, p))).join('');
/** MJCF of the robot, with its base welded to the world or free. */
export const robotXml = (free: boolean) => `<mujoco><compiler angle="radian" autolimits="true"/>
<option cone="elliptic" impratio="100" timestep="${TIMESTEP}"/>
<default><geom friction="0.4" margin="0.001" condim="1"/><joint axis="0 1 0" damping="0.1" armature="0.01" frictionloss="0.2"/></default>
<worldbody>
<light pos="0 0 3"/>
<geom name="floor" type="plane" size="0 0 0.05" friction="1 0.005 0.0001" margin="0" condim="3"/>
<body name="base_link" pos="0 -0.0762001 0.8">${free ? '<freejoint/>' : ''}
 <site name="imu"/>
 <inertial pos="-0.03497 7.1375E-05 0.055169" mass="2.327" diaginertia="0.010702 0.010715 0.014614"/>
 <geom type="box" size="0.1085 0.082 0.07" pos="-0.036 0 0.058"/>
 <body name="battery"><inertial pos="-0.0775 -1.96e-05 0.055503" mass="0.68" diaginertia="0.001214 0.000415 0.000978"/></body>
 ${RIGHT}${LEFT}</body></worldbody>
<actuator>${each((n, p) => `\n <motor name="${n}" joint="${n}_joint" ctrlrange="${p === 'wheel' ? '-15 15' : '-23.7 23.7'}"/>`)}</actuator>
<sensor>
${each(n => ` <jointpos name="${n}_pos" joint="${n}_joint"/>\n`)}${each(n => ` <jointvel name="${n}_vel" joint="${n}_joint"/>\n`)}${each(n => ` <jointactuatorfrc name="${n}_torque" joint="${n}_joint"/>\n`)} <framequat name="imu_quat" objtype="site" objname="imu"/>
 <gyro name="imu_gyro" site="imu"/>
 <accelerometer name="imu_acc" site="imu"/>
 <framepos name="frame_pos" objtype="site" objname="imu"/>
 <framelinvel name="frame_lin_vel" objtype="site" objname="imu"/>
 <frameangvel name="frame_ang_vel" objtype="site" objname="imu"/>
</sensor></mujoco>`;
/** The Python program of section 5. */
export const script = (kp: string, kd: string) => `import time

import mujoco
import mujoco.viewer
import numpy as np

KP, KD = ${kp}, ${kd}
# thigh, calf, wheel: left leg, then right leg
Q_TARGET = np.array([1.27, -2.127, 0.0] * 2)

model = mujoco.MjModel.from_xml_path("pineapple_v0.xml")
data = mujoco.MjData(model)

with mujoco.viewer.launch_passive(model, data) as viewer:
    while viewer.is_running():
        start = time.time()

        q, dq = data.sensordata[:6], data.sensordata[6:12]
        data.ctrl[:] = KP * (Q_TARGET - q) - KD * dq
        mujoco.mj_step(model, data)
        viewer.sync()

        elapsed = time.time() - start
        time.sleep(max(0, model.opt.timestep - elapsed))
`;
