// Немецкие тексты: те же ключи, что в ru.ts и его частях. Полнота проверяется тестом (i18n.test.ts).
import { deUi } from "./de.ui";
import { deStory1 } from "./de.story1";
import { deStory2 } from "./de.story2";
import { deSchool } from "./de.school";
import { deShop } from "./de.shop";
import { deDrive } from "./de.drive";
import { deBuddy } from "./de.buddy";
import { deAct3 } from "./de.act3";
import { deAct4 } from "./de.act4";
import { deModes } from "./de.modes";
import { deExtra } from "./de.extra";

export const de: Record<string, string> = {
  ...deUi,
  ...deStory1,
  ...deStory2,
  ...deSchool,
  ...deAct3,
  ...deShop,
  ...deModes,
  ...deDrive,
  ...deBuddy,
  ...deAct4,
  ...deExtra,
};
