import { CakeSlice, Coffee, CupSoda, LayoutGrid, Sandwich, UtensilsCrossed } from 'lucide-react';

const ICONS = [
  [/^all$/i, LayoutGrid],
  [/cold|juice|shake|drink|beverage|soda|tea/i, CupSoda],
  [/coffee|hot/i, Coffee],
  [/dessert|cake|sweet|bakery|brownie|pastry/i, CakeSlice],
  [/snack|sandwich|burger|roll|bite/i, Sandwich],
];

/** The picture for a menu category, used wherever dishes are picked. */
export const categoryIcon = (name) => ICONS.find(([test]) => test.test(name))?.[1] ?? UtensilsCrossed;
