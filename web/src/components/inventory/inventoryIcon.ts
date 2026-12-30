import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
  faBoxArchive,
  faBoxesStacked,
  faBoxOpen,
  faBriefcase,
  faCarRear,
  faCarSide,
  faCartShopping,
  faDumpster,
  faHammer,
  faUser,
} from '@fortawesome/free-solid-svg-icons';

const ICONS: Record<string, IconDefinition> = {
  player: faUser,
  otherplayer: faUser,
  newdrop: faBoxOpen,
  drop: faBoxOpen,
  trunk: faCarRear,
  glovebox: faCarSide,
  shop: faCartShopping,
  crafting: faHammer,
  container: faBriefcase,
  dumpster: faDumpster,
  policeevidence: faBoxArchive,
};

export const inventoryIcon = (type: string) => ICONS[type] ?? faBoxesStacked;
