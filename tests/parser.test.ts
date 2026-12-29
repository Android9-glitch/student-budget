import { describe, expect, it } from 'vitest';
import { parseQuickInput } from '../src/core/parser';
import { createDefaultShortcuts } from '../src/data/defaults';

describe('parseQuickInput', () => {
  it('parses comma-separated student expenses with auto-categories', () => {
    const shortcuts = createDefaultShortcuts('2026-05-01');
    const result = parseQuickInput('хлеб 40, молоко 90, кофе 150', shortcuts);

    expect(result.unparsed).toHaveLength(0);
    expect(result.items).toHaveLength(3);

    expect(result.items[0]).toMatchObject({
      name: 'Хлеб',
      price: 40,
      category: 'food',
      subCategory: 'groceries',
    });
    expect(result.items[1]).toMatchObject({
      name: 'Молоко',
      price: 90,
      category: 'food',
      subCategory: 'groceries',
    });
    expect(result.items[2]).toMatchObject({
      name: 'Кофе',
      price: 150,
      category: 'food',
      subCategory: 'snacks_coffee',
      shortcutId: 'sc_coffee',
    });
  });

  it('handles decimal commas, newlines, and leading prices', () => {
    const result = parseQuickInput('молоко 89,50\n65 метро; пицца 450.5 ₽');
    expect(result.unparsed).toHaveLength(0);
    expect(result.items).toHaveLength(3);
    expect(result.items[0].price).toBe(89.5);
    expect(result.items[1]).toMatchObject({ name: 'Метро', price: 65, category: 'transport' });
    expect(result.items[2]).toMatchObject({
      name: 'Пицца',
      price: 450.5,
      category: 'food',
      subCategory: 'cafe_delivery',
    });
  });

  it('keeps malformed segments in unparsed without throwing', () => {
    const result = parseQuickInput('кофе 150, просто текст, , хлеб -50, чай 0');
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Кофе');
    expect(result.unparsed).toEqual(['просто текст', 'хлеб -50', 'чай 0']);
  });
});
