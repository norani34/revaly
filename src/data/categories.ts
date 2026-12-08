import type { Category } from '../api/types';
import type { IconName } from '../components/ui/Icon';
import { asset } from '../lib/asset';

/**
 * Resource categories listed in the project presentation / System Design §1:
 * laptops & computers, books, calculators, laboratory equipment,
 * engineering tools, study supplies, accessories.
 * Hierarchy (parent_category_id) is To Confirm — all top-level for now.
 */
export const CATEGORIES: Category[] = [
  { category_id: 'cat_laptops', name: 'Laptops & computers', parent_category_id: null },
  { category_id: 'cat_books', name: 'Books', parent_category_id: null },
  { category_id: 'cat_calculators', name: 'Calculators', parent_category_id: null },
  { category_id: 'cat_lab', name: 'Lab equipment', parent_category_id: null },
  { category_id: 'cat_engineering', name: 'Engineering tools', parent_category_id: null },
  { category_id: 'cat_supplies', name: 'Study supplies', parent_category_id: null },
  { category_id: 'cat_accessories', name: 'Accessories', parent_category_id: null },
];

/** Visual identity per category: a photo + an icon (one palette — no per-category colours). */
export const CATEGORY_ART: Record<string, { img: string; icon: IconName }> = {
  cat_laptops: { img: asset('/img/laptop-topdown.jpg'), icon: 'laptop' },
  cat_books: { img: asset('/img/books-stack.jpg'), icon: 'book' },
  cat_calculators: { img: asset('/img/calc-scientific.jpg'), icon: 'calculator' },
  cat_lab: { img: asset('/img/lab-microscopes.jpg'), icon: 'flask' },
  cat_engineering: { img: asset('/img/eng-arduino.jpg'), icon: 'tool' },
  cat_supplies: { img: asset('/img/sup-pencilcase.jpg'), icon: 'pencil' },
  cat_accessories: { img: asset('/img/acc-headphones.jpg'), icon: 'headphones' },
};

export const LAPTOP_CATEGORY = 'cat_laptops';
