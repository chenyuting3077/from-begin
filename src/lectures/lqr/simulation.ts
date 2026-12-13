/** The whole robot in MuJoCo: the legs hold the pose of lecture 3, a controller drives the wheels. */
import type { MainModule } from '@mujoco/mujoco';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import type { Pose } from '../../lib/robotScene';
import { solveStanding } from '../optimization/standing';
import { DT, MAX_TORQUE } from './pendulum';

const KP = 150, KD = 3, PUSH_SECONDS = 0.1, { sin, cos, atan2, max, min } = Math;
/** Standing pose (base position, roll, pitch, yaw, joints) and the motor torques that hold it. */
const solution = solveStanding(0.3).path.at(-1)!.z, q = solution.slice(0, 12), standing = solution.slice(12, 18);
/** The XML lists the right leg first; lecture 3 and the actuators list the left leg first. */
const JOINT = [3, 4, 5, 0, 1, 2], LEFT_WHEEL = 8, RIGHT_WHEEL = 5;

/** `period` is the time between two commands, in seconds. */
export function createSim(mj: MainModule, { xml = robotXml(true), period = DT } = {}) {
  const model = mj.MjModel.from_xml_string(xml), hold = Math.round(period / TIMESTEP);
  let data = new mj.MjData(model), steps = 0, torque = 0, force = 0, forceEnd = 0, start = 0;
  const axle = (i: number) => (data.xpos[3 * LEFT_WHEEL + i] + data.xpos[3 * RIGHT_WHEEL + i]) / 2;
  const sim = {
    /** Gives the wheel torque for a state. Null switches the controller off. */
    control: null as ((state: number[]) => number) | null,
    get time() { return steps * TIMESTEP; },
    get torque() { return torque; },
    get pose(): Pose { return { pos: data.xpos, quat: data.xquat }; },
    /** Position, tilt and their speeds, as in the cart-pole model. */
    get state() {
      const [w, x, y, z] = data.qpos.slice(3, 7), tilt = atan2(2 * (w * y - x * z), 1 - 2 * (x * x + y * y)) - q[4], rate = data.qvel[4];
      return [axle(0) - start, tilt, data.qvel[0] - rate * (data.qpos[2] - axle(2)), rate];
    },
    restart() {
      data.delete();
      data = new mj.MjData(model);
      steps = torque = force = 0;
      [q[0], q[1], q[2], cos(q[4] / 2), 0, sin(q[4] / 2), 0].forEach((v, i) => { data.qpos[i] = v; });
      q.slice(6).forEach((v, i) => { data.qpos[7 + JOINT[i]] = v; });
      mj.mj_forward(model, data);
      start = axle(0);
    },
    /** Pushes the body forward for a moment. */
    push(newtons: number) { force = newtons; forceEnd = steps + PUSH_SECONDS / TIMESTEP; },
    step() {
      if (steps % hold === 0) torque = sim.control ? max(-MAX_TORQUE, min(MAX_TORQUE, sim.control(sim.state))) : 0;
      JOINT.forEach((j, i) => {
        data.ctrl[i] = i % 3 === 2 ? torque / 2 : standing[i] + KP * (q[6 + i] - data.qpos[7 + j]) - KD * data.qvel[6 + j];
      });
      data.xfrc_applied[6] = steps < forceEnd ? force : 0;
      mj.mj_step(model, data);
      steps++;
    },
  };
  sim.restart();
  return sim;
}
