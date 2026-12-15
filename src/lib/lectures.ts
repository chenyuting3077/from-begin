/** The lectures of the MuJoCo course, in order. */
export const lectures = [
  { slug: '1-model-and-pd', title: 'Meet MuJoCo', summary: 'MJCF, the simulation loop and joint-space PD control, on a wheeled biped you can tune live.' },
  { slug: '2-integrators', title: 'Numerical integrators', summary: 'Six explicit and implicit methods on the same system: energy drift, order of accuracy and stiffness.' },
  { slug: '3-optimization', title: 'Constrained optimization', summary: 'The KKT conditions, Newton’s method and line search, used to find a standing pose for the biped.' },
  { slug: '4-lqr', title: 'LQR', summary: 'Linearize, solve the Riccati equation and balance the biped. Then push it.' },
  { slug: '5-walking', title: 'Walking', summary: 'Plan when and where a biped steps, where the ground pushes and how the body moves.' },
  { slug: '6-reference-motion', title: 'Reference motion', summary: 'Turn the plan into joint angles with inverse kinematics, and save the walk.' },
  { slug: '7-mpc', title: 'MPC', summary: 'Plan ahead inside the limits, do the first step and plan again, so the biped stays on its table.' },
];
