import type { IndustryOption } from '../types';

export function formatIndustry(industry: string): string {
  const trimmed = industry.trim();
  if (/^[A-Z0-9_]+$/.test(trimmed) === false) return trimmed;
  const words = trimmed.toLowerCase().split('_').filter(Boolean).join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function buildIndustryOptions(industries: string[]): IndustryOption[] {
  const labels = new Map<string, string>();
  for (const industry of industries) {
    const value = industry.trim();
    if (value !== '' && labels.has(value) === false) labels.set(value, formatIndustry(value));
  }
  return [...labels]
    .map(([value, label]) => ({ value, label }))
    .sort((first, second) => first.label.localeCompare(second.label));
}
