import type { MainModule, MjModel } from '@mujoco/mujoco';
import { TARGET, TIMESTEP, robotXml } from './robot';

/** World position and orientation of every body, as flat arrays. */
export interface Pose { pos: ArrayLike<number>; quat: ArrayLike<number> }

/** The robot in MuJoCo, with a PD controller on its joints. */
export function createSim(mj: MainModule) {
  const welded = mj.MjModel.from_xml_string(robotXml(false)), loose = mj.MjModel.from_xml_string(robotXml(true));
  let model = welded, data = new mj.MjData(welded), steps = 0;
  const use = (m: MjModel) => { data.delete(); model = m; data = new mj.MjData(m); };
  const sim = {
    kp: 0, kd: 0,
    get time() { return steps * TIMESTEP; },
    get free() { return model === loose; },
    get calf(): number { return data.sensordata[1]; },
    get torque(): ArrayLike<number> { return data.actuator_force; },
    get pose(): Pose { return { pos: data.xpos, quat: data.xquat }; },
    get com(): number[] { return [...data.subtree_com.slice(3, 6)]; },

    restart() { use(welded); steps = 0; mj.mj_forward(model, data); },

    /** Frees the base without changing the joint angles and velocities. */
    release() {
      const q = [...data.qpos], v = [...data.qvel];
      use(loose);
      // A free joint puts 7 numbers for the body in front of qpos, and 6 in front of qvel.
      q.forEach((x, i) => { data.qpos[7 + i] = x; });
      v.forEach((x, i) => { data.qvel[6 + i] = x; });
      mj.mj_forward(model, data);
    },

    step() {
      const s = data.sensordata, ctrl = data.ctrl;
      TARGET.forEach((q, i) => { ctrl[i] = sim.kp * (q - s[i]) - sim.kd * s[6 + i]; });
      mj.mj_step(model, data);
      steps++;
    },

    targetPose(): Pose {
      const d = new mj.MjData(welded);
      TARGET.forEach((q, i) => { d.qpos[i] = q; });
      mj.mj_kinematics(welded, d);
      const pose = { pos: [...d.xpos], quat: [...d.xquat] };
      d.delete();
      return pose;
    },
  };
  sim.restart();
  return sim;
}
