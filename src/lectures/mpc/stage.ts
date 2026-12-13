/** Connects the sections of the MPC lecture to their figures. */
import { runStage } from '../../lib/stage';
import { matrixFigure } from './matrixPanel';
import { afterFigure, aheadFigure, planFigure, replanFigure, softFigure, squareFigure } from './panels';
import { createRobotPanel } from './robotPanel';

const LAST = 9;
let robot: Awaited<ReturnType<typeof createRobotPanel>> | undefined, section = 1;
runStage(
  ['robotPanel', 'planPanel', 'squarePanel', 'matrixPanel', 'replanPanel', 'aheadPanel', 'afterPanel', 'softPanel', 'robotPanel'],
  { robotPanel: passed => robot?.draw(passed), planPanel: planFigure(), squarePanel: squareFigure(), matrixPanel: matrixFigure(), replanPanel: replanFigure(), aheadPanel: aheadFigure(), afterPanel: afterFigure(), softPanel: softFigure() },
  n => {
    section = n;
    document.getElementById('goal')!.hidden = n === LAST;
    document.getElementById('last')!.hidden = n !== LAST;
    if (n === 1 || n === LAST) robot?.open(n === LAST);
  },
);
robot = await createRobotPanel();
robot.open(section === LAST);
