import type { StakeholderId } from '../../../schema/types.js';
import type { ExecutiveExpression } from './featureFight.js';

import featureFightRoomArt from '../../assets/art/feature-fight-room.webp';
import cfoGuarded from '../../assets/art/portraits/cfo-guarded.png';
import cfoReceptive from '../../assets/art/portraits/cfo-receptive.png';
import engGuarded from '../../assets/art/portraits/eng-guarded.png';
import engReceptive from '../../assets/art/portraits/eng-receptive.png';
import riskGuarded from '../../assets/art/portraits/risk-guarded.png';
import riskReceptive from '../../assets/art/portraits/risk-receptive.png';
import salesGuarded from '../../assets/art/portraits/sales-guarded.png';
import salesReceptive from '../../assets/art/portraits/sales-receptive.png';

export { featureFightRoomArt };

export const EXECUTIVE_PORTRAITS: Record<
  StakeholderId,
  Record<ExecutiveExpression, string>
> = {
  cfo: {
    receptive: cfoReceptive,
    guarded: cfoGuarded,
  },
  eng: {
    receptive: engReceptive,
    guarded: engGuarded,
  },
  sales: {
    receptive: salesReceptive,
    guarded: salesGuarded,
  },
  risk: {
    receptive: riskReceptive,
    guarded: riskGuarded,
  },
};
