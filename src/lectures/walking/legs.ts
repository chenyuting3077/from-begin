/** The joint angles of the Open Duck Mini that put its feet and its body where the plan wants them. */
import { HEIGHT, type walk } from './gait';

// positions in the zero pose of the robot's URDF, measured from its base (m)
export const COM = { x: -0.0243, z: 0.036 }, ROLL_Y = 0.035, LEG_X = -0.0351, LIMB = 0.0787, ANKLE = 0.0362;
export const FOOT = { x: -0.0346, y: [0.0894, -0.0918], z: -0.1936 };
export const HIP = HEIGHT - COM.z;

/** Foot `i` seen from the base, and the turn of the hip roll, the thigh and the shank. Thigh and shank are positive backward from straight down. */
export function legPose({ body, feet }: Pick<ReturnType<typeof walk>, 'body' | 'feet'>, i: number) {
  const x = feet[i].x - body.x + COM.x, y = feet[i].y - body.y, z = feet[i].z - HIP, rollY = i ? -ROLL_Y : ROLL_Y;
  const across = FOOT.y[i] - rollY, dy = y - rollY, dz = z + ANKLE, down = Math.sqrt(dy ** 2 + dz ** 2 - across ** 2);
  const dx = x - LEG_X, far = Math.min(Math.hypot(dx, down), 2 * LIMB), bend = Math.sqrt(LIMB ** 2 - far ** 2 / 4);
  const kneeX = dx / 2 - (bend * down) / far, kneeZ = -down / 2 - (bend * dx) / far;
  return { x, y, z, roll: Math.atan2(dz, dy) - Math.atan2(-down, across), thigh: Math.atan2(-kneeX, -kneeZ), shank: Math.atan2(kneeX - dx, kneeZ + down) };
}
