/** The pose that the controller holds, and the program that the reader can download. */
export const CALF_LIMIT = -3.3;
/** Joint angles in actuator order: thigh, calf, wheel of the left leg, then of the right leg. */
export const TARGET = [1.27, -2.127, 0, 1.27, -2.127, 0];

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
