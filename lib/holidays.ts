import {
  addCalendarDays,
  calendarDate,
  dateParts,
  weekday,
  type CalendarDate,
} from "./date-only";

export interface Holiday {
  name: string;
  nameEn: string;
  date: CalendarDate;
  type: "national" | "international" | "religious" | "commercial" | "lent";
  isWeekend?: boolean;
}

// LRU Cache for holidays by year to avoid recalculation and prevent memory leak
// Зберігаємо поточний рік + 2 попередніх + 2 наступних = максимум 5 років
const MAX_CACHE_SIZE = 5;
const holidaysCache = new Map<number, Holiday[]>();

// Діапазон років для точного розрахунку Великодня
export const EASTER_YEAR_MIN = 1900;
export const EASTER_YEAR_MAX = 2100;

// Функція для обчислення православного Великодня за алгоритмом Meeus (Julian calendar)
function getEasterDate(year: number): CalendarDate | null {
  // Validate year range for Easter calculation accuracy
  if (year < EASTER_YEAR_MIN || year > EASTER_YEAR_MAX) {
    console.warn(
      `Easter calculation is only valid for years ${EASTER_YEAR_MIN}-${EASTER_YEAR_MAX}, received: ${year}`,
    );
    return null;
  }

  // Алгоритм для юліанського календаря (православна Пасха)
  const a = year % 4;
  const b = year % 7;
  const c = year % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31) - 1;
  const day = ((d + e + 114) % 31) + 1;

  // Easter is after February, so the century correction applies to this year.
  const offset = Math.floor(year / 100) - Math.floor(year / 400) - 2;
  return addCalendarDays(calendarDate(year, month, day), offset);
}

/**
 * Розрахунок дати відносно Великодня
 * @param year - Рік
 * @param daysOffset - Кількість днів до (від'ємне) або після (додатнє) Великодня
 * @returns Розрахована дата або null, якщо Великдень не може бути розрахований
 * @example
 * // Трійця (49 днів після Великодня)
 * getEasterBasedDate(2025, 49)
 *
 * // Вербна неділя (7 днів до Великодня)
 * getEasterBasedDate(2025, -7)
 */
function getEasterBasedDate(
  year: number,
  daysOffset: number,
): CalendarDate | null {
  const easter = getEasterDate(year);
  if (!easter) return null;

  return addCalendarDays(easter, daysOffset);
}

/**
 * Генерує масив свят для всіх днів Великого посту
 * @param year - Рік
 * @returns Масив Holiday об'єктів для кожного дня посту
 */
function getGreatLentPeriod(year: number): Holiday[] {
  const lentStart = getEasterBasedDate(year, -48); // Понеділок після Прощеної неділі
  const lentEnd = getEasterBasedDate(year, -1); // Субота перед Великоднем (Велика субота)

  // Якщо Великдень не може бути розрахований, повертаємо порожній масив
  if (!lentStart || !lentEnd) return [];

  const lentDays: Holiday[] = [];
  let currentDate = lentStart;

  while (currentDate <= lentEnd) {
    lentDays.push({
      name: "Великий піст",
      nameEn: "Great Lent",
      date: currentDate,
      type: "lent",
    });
    currentDate = addCalendarDays(currentDate, 1);
  }

  return lentDays;
}

function getBlackFriday(year: number): CalendarDate {
  const first = calendarDate(year, 10, 1);
  const fourthThursday = addCalendarDays(
    first,
    ((4 - weekday(first) + 7) % 7) + 21,
  );
  return addCalendarDays(fourthThursday, 1);
}
function getCyberMonday(year: number): CalendarDate {
  return addCalendarDays(getBlackFriday(year), 3);
}
const createDate = calendarDate;

// n-та неділя місяця (month - 0-based, як у calendarDate)
function getNthSunday(year: number, month: number, n: number): CalendarDate {
  const first = calendarDate(year, month, 1);
  return addCalendarDays(first, ((7 - weekday(first)) % 7) + (n - 1) * 7);
}

// Національні свята України
function getNationalHolidays(year: number): Holiday[] {
  return [
    {
      name: "Новий рік",
      nameEn: "New Year's Day",
      date: createDate(year, 0, 1),
      type: "national",
    },
    {
      name: "День праці",
      nameEn: "Labour Day",
      date: createDate(year, 4, 1),
      type: "national",
    },
    {
      name: "День пам'яті та перемоги над нацизмом у Другій світовій війні",
      nameEn: "Day of Remembrance and Victory over Nazism in WWII",
      date: createDate(year, 4, 8),
      type: "national",
    },
    {
      name: "День Конституції України",
      nameEn: "Constitution Day of Ukraine",
      date: createDate(year, 5, 28),
      type: "national",
    },
    {
      name: "День Української Державності",
      nameEn: "Ukrainian Statehood Day",
      date: createDate(year, 6, 15),
      type: "national",
    },
    {
      name: "День незалежності України",
      nameEn: "Independence Day of Ukraine",
      date: createDate(year, 7, 24),
      type: "national",
    },
    {
      name: "День захисників і захисниць України",
      nameEn: "Defenders of Ukraine Day",
      date: createDate(year, 9, 1),
      type: "national",
    },
    {
      name: "День матері",
      nameEn: "Mother's Day",
      date: getNthSunday(year, 4, 2),
      type: "national",
    },
    {
      name: "День батька",
      nameEn: "Father's Day",
      date: getNthSunday(year, 5, 3),
      type: "national",
    },
    {
      name: "День знань",
      nameEn: "Knowledge Day",
      date: createDate(year, 8, 1),
      type: "national",
    },
    {
      name: "День працівників освіти",
      nameEn: "Teachers' Day",
      date: getNthSunday(year, 9, 1),
      type: "national",
    },
    {
      name: "День Збройних Сил України",
      nameEn: "Armed Forces of Ukraine Day",
      date: createDate(year, 11, 6),
      type: "national",
    },
  ];
}

// Фіксовані релігійні свята
function getFixedReligiousHolidays(year: number): Holiday[] {
  return [
    // Січень
    {
      name: "Богоявлення (Водохреще)",
      nameEn: "Epiphany (Theophany)",
      date: createDate(year, 0, 6),
      type: "religious",
    },
    {
      name: "Різдво Христове (за старим стилем)",
      nameEn: "Christmas (Julian calendar)",
      date: createDate(year, 0, 7),
      type: "religious",
    },
    {
      name: "Старий Новий рік (Василя)",
      nameEn: "Old New Year (Saint Basil's Day)",
      date: createDate(year, 0, 14),
      type: "religious",
    },

    // Лютий
    {
      name: "Стрітення Господнє",
      nameEn: "Candlemas",
      date: createDate(year, 1, 2),
      type: "religious",
    },

    // Березень
    {
      name: "Благовіщення",
      nameEn: "Annunciation",
      date: createDate(year, 2, 25),
      type: "religious",
    },

    // Квітень
    {
      name: "Святого Юрія (Георгія) Переможця",
      nameEn: "Saint George's Day",
      date: createDate(year, 3, 23),
      type: "religious",
    },

    // Червень
    {
      name: "Різдво Іоанна Хрестителя (Івана Купала)",
      nameEn: "Nativity of John the Baptist (Ivan Kupala)",
      date: createDate(year, 5, 24),
      type: "religious",
    },
    {
      name: "Апостолів Петра і Павла",
      nameEn: "Saints Peter and Paul Day",
      date: createDate(year, 5, 29),
      type: "religious",
    },

    // Серпень
    {
      name: "Преображення Господнє (Яблучний Спас)",
      nameEn: "Transfiguration (Apple Saviour)",
      date: createDate(year, 7, 6),
      type: "religious",
    },
    {
      name: "Успіння Пресвятої Богородиці",
      nameEn: "Dormition of the Mother of God",
      date: createDate(year, 7, 15),
      type: "religious",
    },

    // Вересень
    {
      name: "Різдво Пресвятої Богородиці",
      nameEn: "Nativity of the Mother of God",
      date: createDate(year, 8, 8),
      type: "religious",
    },
    {
      name: "Воздвиження Хреста Господнього",
      nameEn: "Exaltation of the Holy Cross",
      date: createDate(year, 8, 14),
      type: "religious",
    },

    // Жовтень
    {
      name: "Покрова Пресвятої Богородиці",
      nameEn: "Protection of the Mother of God (Pokrova)",
      date: createDate(year, 9, 1),
      type: "religious",
    },

    // Листопад
    {
      name: "Собор Архистратига Михаїла",
      nameEn: "Synaxis of Archangel Michael",
      date: createDate(year, 10, 8),
      type: "religious",
    },
    {
      name: "Введення в храм Пресвятої Богородиці",
      nameEn: "Presentation of the Mother of God",
      date: createDate(year, 10, 21),
      type: "religious",
    },

    // Грудень
    {
      name: "Святого Миколая",
      nameEn: "Saint Nicholas Day",
      date: createDate(year, 11, 6),
      type: "religious",
    },
    {
      name: "Святвечір",
      nameEn: "Christmas Eve",
      date: createDate(year, 11, 24),
      type: "religious",
    },
    {
      name: "Різдво Христове",
      nameEn: "Christmas",
      date: createDate(year, 11, 25),
      type: "religious",
    },
    {
      name: "Щедрий вечір (Маланки)",
      nameEn: "Generous Evening (Malanka)",
      date: createDate(year, 11, 31),
      type: "religious",
    },
  ];
}

// Рухомі релігійні свята (залежать від дати Великодня)
function getMovableReligiousHolidays(year: number): Holiday[] {
  const easter = getEasterDate(year);

  // Якщо Великдень не може бути розрахований, повертаємо порожній масив
  if (!easter) return [];

  const forgivennessSunday = getEasterBasedDate(year, -49);
  const palmSunday = getEasterBasedDate(year, -7);
  const ascension = getEasterBasedDate(year, 39);
  const trinity = getEasterBasedDate(year, 49);

  const holidays: Holiday[] = [
    {
      name: "Великдень",
      nameEn: "Easter (Pascha)",
      date: easter,
      type: "religious",
    },
  ];

  if (forgivennessSunday)
    holidays.push({
      name: "Прощена неділя",
      nameEn: "Forgiveness Sunday",
      date: forgivennessSunday,
      type: "religious",
    });
  if (palmSunday)
    holidays.push({
      name: "Вербна неділя",
      nameEn: "Palm Sunday",
      date: palmSunday,
      type: "religious",
    });
  if (ascension)
    holidays.push({
      name: "Вознесіння Господнє",
      nameEn: "Ascension Day",
      date: ascension,
      type: "religious",
    });
  if (trinity)
    holidays.push({
      name: "Трійця",
      nameEn: "Pentecost (Trinity)",
      date: trinity,
      type: "religious",
    });

  return holidays;
}

// Міжнародні свята
function getInternationalHolidays(year: number): Holiday[] {
  return [
    {
      name: "День Святого Валентина",
      nameEn: "Valentine's Day",
      date: createDate(year, 1, 14),
      type: "international",
    },
    {
      name: "Міжнародний жіночий день",
      nameEn: "International Women's Day",
      date: createDate(year, 2, 8),
      type: "international",
    },
    {
      name: "Міжнародний день захисту дітей",
      nameEn: "International Children's Day",
      date: createDate(year, 5, 1),
      type: "international",
    },
    {
      name: "Хелловін",
      nameEn: "Halloween",
      date: createDate(year, 9, 31),
      type: "international",
    },
  ];
}

// Комерційні свята
function getCommercialHolidays(year: number): Holiday[] {
  const blackFriday = getBlackFriday(year);
  const cyberMonday = getCyberMonday(year);

  return [
    {
      name: "Розпродаж 11.11",
      nameEn: "Singles' Day sale (11.11)",
      date: createDate(year, 10, 11),
      type: "commercial",
    },
    {
      name: "Чорна п'ятниця",
      nameEn: "Black Friday",
      date: blackFriday,
      type: "commercial",
    },
    {
      name: "Кіберпонеділок",
      nameEn: "Cyber Monday",
      date: cyberMonday,
      type: "commercial",
    },
  ];
}

// Отримати всі свята для конкретного року
export function getHolidaysForYear(year: number): Holiday[] {
  // Check cache first (LRU: move to end if found)
  if (holidaysCache.has(year)) {
    const cached = holidaysCache.get(year)!;
    // Move to end (most recently used)
    holidaysCache.delete(year);
    holidaysCache.set(year, cached);
    return cached;
  }

  const holidays: Holiday[] = [
    ...getNationalHolidays(year),
    ...getFixedReligiousHolidays(year),
    ...getMovableReligiousHolidays(year),
    ...getInternationalHolidays(year),
    ...getCommercialHolidays(year),
    ...getGreatLentPeriod(year),
  ];

  // Evict oldest entry if cache is full
  if (holidaysCache.size >= MAX_CACHE_SIZE) {
    const firstKey = holidaysCache.keys().next().value;
    if (firstKey !== undefined) {
      holidaysCache.delete(firstKey);
    }
  }

  // Cache the result before returning
  holidaysCache.set(year, holidays);
  return holidays;
}

// Index once per year instead of filtering all holidays for every cell.
const holidayIndexes = new Map<number, Map<CalendarDate, Holiday[]>>();
const EMPTY_HOLIDAYS: readonly Holiday[] = Object.freeze([]);
const priorities: Holiday["type"][] = [
  "national",
  "religious",
  "international",
  "commercial",
  "lent",
];
export function getHolidaysForDate(date: CalendarDate): readonly Holiday[] {
  const year = dateParts(date).year;
  let index = holidayIndexes.get(year);
  if (!index) {
    index = new Map();
    for (const holiday of getHolidaysForYear(year)) {
      const entries = index.get(holiday.date) ?? [];
      entries.push(holiday);
      index.set(holiday.date, entries);
    }
    for (const entries of index.values())
      entries.sort(
        (a, b) => priorities.indexOf(a.type) - priorities.indexOf(b.type),
      );
    if (holidayIndexes.size >= MAX_CACHE_SIZE)
      holidayIndexes.delete(holidayIndexes.keys().next().value!);
    holidayIndexes.set(year, index);
  }
  return index.get(date) ?? EMPTY_HOLIDAYS;
}
