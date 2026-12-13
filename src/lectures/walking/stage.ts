/** Connects the sections of the walking lecture to their figures. */
import { $ } from '../../lib/dom';
import { runStage } from '../../lib/stage';
import { aheadFigure, fallFigure, pushFigure, swingFigure, timingFigure } from './panels';
import { createWalkPanel } from './walkPanel';

const TEST = 7, walking = createWalkPanel();
runStage(
  ['walkPanel', 'timingPanel', 'fallPanel', 'pushPanel', 'aheadPanel', 'swingPanel', 'walkPanel'],
  { walkPanel: walking.draw, timingPanel: timingFigure(), fallPanel: fallFigure(), pushPanel: pushFigure(), aheadPanel: aheadFigure(), swingPanel: swingFigure() },
  section => {
    $('test').hidden = section !== TEST;
    if (section === 1 || section === TEST) walking.open(section === TEST);
  },
);
