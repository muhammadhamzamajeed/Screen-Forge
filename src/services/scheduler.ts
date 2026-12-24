/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { AutomationRule } from '../types/screenforge';

export function buildMinuteKey(now: Date): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function findDueRules(rules: AutomationRule[], now: Date): { rule: AutomationRule; triggerKey: string }[] {
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const currentTime = `${hh}:${mm}`;
  const currentDay = now.getDay();
  const triggerKey = buildMinuteKey(now);

  return rules
    .filter(
      (rule) =>
        rule.enabled &&
        rule.time === currentTime &&
        rule.days.includes(currentDay) &&
        rule.lastTriggeredKey !== triggerKey
    )
    .map((rule) => ({ rule, triggerKey }));
}
