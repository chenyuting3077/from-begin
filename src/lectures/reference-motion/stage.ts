/** Connects the sections of the reference motion lecture to their figures. */
import { runStage } from '../../lib/stage';
import { dampingFigure, forwardFigure, frameFigure, inverseFigure, stepsFigure, stuckFigure } from './panels';
import { createRobotPanel } from './robotPanel';
import { turnFigure } from './turnPanel';

const robot = createRobotPanel();
runStage(
  ['robotPanel', 'framePanel', 'forwardPanel', 'inversePanel', 'stepsPanel', 'stuckPanel', 'dampPanel', 'robotPanel', 'robotPanel', 'turnPanel', 'robotPanel'],
  { robotPanel: robot.draw, framePanel: frameFigure(), forwardPanel: forwardFigure(), inversePanel: inverseFigure(), stepsPanel: stepsFigure(), stuckPanel: stuckFigure(), dampPanel: dampingFigure(), turnPanel: turnFigure() },
  section => {
    if (section === 1) robot.open('goal');
    if (section === 8) robot.open('goals');
    if (section === 9) robot.open('whole');
    if (section === 11) robot.open('saved');
  },
);
