/** Connects the sections of the walking lecture to their figures. */
import { $ } from '../../lib/dom';
import { runStage } from '../../lib/stage';
import { aheadFigure, fallFigure, pushFigure, speedFigure, swingFigure, timingFigure } from './panels';
import { areaFigure } from './areaPanel';
import { wheelFigure } from './wheelPanel';
import { createWalkPanel } from './walkPanel';

const TEST = 10, walking = createWalkPanel();
runStage(
  ['walkPanel', 'timingPanel', 'fallPanel', 'speedPanel', 'pushPanel', 'areaPanel', 'aheadPanel', 'wheelPanel', 'swingPanel', 'walkPanel'],
  { walkPanel: walking.draw, timingPanel: timingFigure(), fallPanel: fallFigure(), speedPanel: speedFigure(), pushPanel: pushFigure(), areaPanel: areaFigure(), aheadPanel: aheadFigure(), wheelPanel: wheelFigure(), swingPanel: swingFigure() },
  section => {
    $('test').hidden = section !== TEST;
    if (section === 1 || section === TEST) walking.open(section === TEST);
  },
);
