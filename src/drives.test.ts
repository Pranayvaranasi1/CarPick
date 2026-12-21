import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  describeEvery,
  describePerMonth,
  electricWeek,
  fillUps,
  loadChargeDays,
  loadDrives,
  milesByDay,
  saveChargeDays,
  saveDrives,
  weeklyMiles,
  type Drive,
} from "./drives";
import { Listing } from "./listing";
import { loadListings, saveListings } from "./listingStore";

const weekdays = [0, 1, 2, 3, 4];
/** Finish line: Work 15 miles each way on weekdays, School 8 miles on Tue and Thu. */
const work: Drive = { id: "w", name: "Work", milesEachWay: 15, days: weekdays };
const school: Drive = {
  id: "s",
  name: "School",
  milesEachWay: 8,
  days: [1, 3],
};

describe("my drives", () => {
  it("adds up 182 miles a week", () => {
    expect(milesByDay([work, school])).toEqual([30, 46, 30, 46, 30, 0, 0]);
    expect(weeklyMiles([work, school])).toBe(182);
  });

  it("works out how often a gas car needs filling", () => {
    // 14 gallons × 28 mpg × 7/8 = 343 miles a tank; 182 a week is 26 a day.
    const fill = fillUps(182, 28, 14, 3.2)!;
    expect(fill.rangeMiles).toBe(343);
    expect(fill.everyDays).toBeCloseTo(13.19, 1);
    expect(describeEvery(fill.everyDays)).toBe("every 13 days");
    expect(describePerMonth(fill.perMonth)).toBe("about 2½ times a month");
    expect(fill.gasPerWeek).toBe(21);
    expect(fillUps(0, 28, 14, 3.2)).toBeNull();
  });

  it("fills up more often when Work drops to 3 days", () => {
    const fewer = { ...work, days: [0, 2, 4] };
    expect(weeklyMiles([fewer, school])).toBe(122);
    expect(fillUps(122, 28, 14, 3.2)!.everyDays).toBeGreaterThan(
      fillUps(182, 28, 14, 3.2)!.everyDays,
    );
  });
});

describe("electricWeek", () => {
  const daily = milesByDay([work, school]);

  it("gets through the week charging every night", () => {
    expect(electricWeek(daily, [0, 1, 2, 3, 4, 5, 6], 250)).toEqual({
      enough: true,
      lowestMiles: 204,
      lowestDay: 1,
    });
  });

  it("runs out when it can only charge on Sunday and the range is short", () => {
    const week = electricWeek(daily, [6], 150);
    expect(week.enough).toBe(false);
    expect(week.runsOutOn).toBe(3); // Thursday: 30 + 46 + 30 + 46 = 152 miles
    expect(week.shortBy).toBe(2);
  });

  it("gets through on Sunday charging alone with enough range", () => {
    const week = electricWeek(daily, [6], 250);
    expect(week).toMatchObject({ enough: true, lowestMiles: 68, lowestDay: 4 });
  });

  it("runs out eventually with no charging days at all", () => {
    expect(electricWeek(daily, [], 300).enough).toBe(false);
  });
});

describe("drives in storage", () => {
  const items = new Map<string, string>();
  beforeEach(() => {
    items.clear();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("keeps the drives, charging days and each car's tank size after a refresh", () => {
    saveDrives([work, school]);
    saveChargeDays([5, 6]);
    saveListings([
      new Listing("a", "Toyota", "Camry", 2019, 18000, 35000).with({
        tankGallons: 15.8,
      }),
      new Listing("b", "Toyota", "Camry", 2020, 20000, 30000),
    ]);
    expect(loadDrives()).toEqual([work, school]);
    expect(loadChargeDays()).toEqual([5, 6]);
    const [a, b] = loadListings();
    expect(a.tankGallons).toBe(15.8);
    expect(b.tankGallons).toBeUndefined();
  });

  it("starts with charging every day and no drives", () => {
    expect(loadChargeDays()).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(loadDrives()).toEqual([]);
  });
});
