import type { CareerEventDef } from '../../engine/types';
import { ACADEMY_YOUTH_EVENTS } from './academyAndYouth';
import { DRESSING_ROOM_EVENTS } from './dressingRoom';
import { MANAGER_TACTICS_EVENTS } from './managerAndTactics';
import { TRANSFERS_AGENT_EVENTS } from './transfersAndAgent';
import { MONEY_SPONSORS_EVENTS } from './moneyAndSponsors';
import { MEDIA_ABUSE_EVENTS } from './mediaAndAbuse';
import { FAMILY_LIFE_EVENTS } from './familyAndLife';
import { INJURIES_SETBACKS_EVENTS } from './injuriesAndSetbacks';
import { INTERNATIONAL_EVENTS } from './internationalDuty';
import { RIVAL_VETERAN_EVENTS } from './rivalAndVeteran';

export const ALL_EVENTS: CareerEventDef[] = [
  ...ACADEMY_YOUTH_EVENTS,
  ...DRESSING_ROOM_EVENTS,
  ...MANAGER_TACTICS_EVENTS,
  ...TRANSFERS_AGENT_EVENTS,
  ...MONEY_SPONSORS_EVENTS,
  ...MEDIA_ABUSE_EVENTS,
  ...FAMILY_LIFE_EVENTS,
  ...INJURIES_SETBACKS_EVENTS,
  ...INTERNATIONAL_EVENTS,
  ...RIVAL_VETERAN_EVENTS,
];

export const EVENT_BY_ID: Record<string, CareerEventDef> = Object.fromEntries(
  ALL_EVENTS.map((e) => [e.id, e]),
);
