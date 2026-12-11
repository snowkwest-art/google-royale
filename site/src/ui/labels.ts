// Russian UI labels (NFR-007). Problem statements stay in English, as in the cards.
import type { Format, Week } from '../content/types';
import type { DayKey } from '../domain/calendar';
import type { Outcome, Status, Verdict } from '../domain/types';

export const FORMAT_LABEL: Record<Format, string> = { solo: 'соло', group: 'группа', timed: 'на таймер' };
export const STATUS_LABEL: Record<Status, string> = { todo: 'не начата', clean: 'чисто', hint: 'с подсказкой', unsolved: 'не решил' };
export const OUTCOME_BUTTON: Record<Outcome, string> = { clean: 'Чисто', hint: 'С подсказкой', unsolved: 'Не решил' };
export const MODE_LABEL: Record<Week['mode'], string> = { new: 'новые задачи', 'resolve-only': 'только перерешивание' };
export const DAY_LABEL: Record<DayKey, string> = { mon: 'Пн', tue: 'Вт', wed: 'Ср', thu: 'Чт', fri: 'Пт' };
export const SCOPE_LABEL = { plan: 'план', 'pool-1': 'пул 1', 'pool-2': 'пул 2', 'pool-3': 'пул 3', ladder: 'ступени' } as const;

// System design (TASK-006): its own words for the same three outcomes (Q2), and the kind of task by level.
export const SD_OUTCOME_BUTTON: Record<Outcome, string> = { clean: 'Уверенно', hint: 'С пробелами', unsolved: 'Не вышло' };
export const SD_STATUS_LABEL: Record<Status, string> = { todo: 'не начата', clean: 'уверенно', hint: 'с пробелами', unsolved: 'не вышло' };
export const SD_LEVEL_LABEL = { L0: 'компонент', L1: 'приложение', L2: 'система' } as const;
export const SD_TIER_LABEL = { mandatory: 'обязательная', extra: 'доп.' } as const;
export const VERDICT_LABEL: Record<Verdict, string> = {
  accepted: 'Принято', wrong: 'Неверный ответ', tle: 'Превышено время', runtime: 'Ошибка выполнения', compile: 'Ошибка компиляции',
};
export const VERDICT_SHORT: Record<Verdict, string> = {
  accepted: 'принято', wrong: 'неверный ответ', tle: 'превышено время', runtime: 'ошибка выполнения', compile: 'ошибка компиляции',
};
