import type { DayCurriculum } from '../../types/curriculum';
import { stage1Days } from './stage1';
import { stage2Days } from './stage2';
import { stage3Days } from './stage3';
import { stage4Days } from './stage4';
import { stage5Days } from './stage5';
import { stage6Days } from './stage6';
import { stage7Days } from './stage7';
import { stage8Days } from './stage8';
import { stage9Days } from './stage9';
import { stage10Days } from './stage10';

export const CURRICULUM: DayCurriculum[] = [
  ...stage1Days,
  ...stage2Days,
  ...stage3Days,
  ...stage4Days,
  ...stage5Days,
  ...stage6Days,
  ...stage7Days,
  ...stage8Days,
  ...stage9Days,
  ...stage10Days,
];

export function getDayCurriculum(dayNumber: number): DayCurriculum {
  return (
    CURRICULUM.find((d) => d.dayNumber === dayNumber) ?? CURRICULUM[0]
  );
}
