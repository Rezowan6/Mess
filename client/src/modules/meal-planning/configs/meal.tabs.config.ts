import type { IMealType } from "../types/mealPlanning.types";

export const mealTabs: {
  key: IMealType;
  label: string;
  disabled?: boolean | undefined;
}[] = [
  {
    key: "breakfast",
    label: "Breakfast",
  },
  {
    key: "lunch",
    label: "Lunch",
  },
  {
    key: "dinner",
    label: "Dinner",
  },
  // todo: pore ai ta implement korbo currently guest meal on korar system nai ta ai ta temporary commit kore rak hoice
  // {
  //   key: "guestMeal",
  //   label: "Guest",
  // },
];
