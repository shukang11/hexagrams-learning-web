import { animalOf } from "./stem-branch-tables";
import { branchOf, stemOf, type BranchName, type StemName } from "./ganzhi";

export interface ShanghaiWall {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export interface Pillar {
  stem: StemName;
  branch: BranchName;
  name: string;
}

export interface ZhanShi {
  wall: ShanghaiWall;
  month: Pillar;
  day: Pillar;
  hour: Pillar;
  animal: string;
}

function wallPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  const value = parts.find((part) => part.type === type)?.value;
  if (value == null || !/^\d+$/.test(value)) {
    throw new Error(`上海墙钟缺少 ${type}`);
  }
  return Number(value);
}

function shanghaiWall(instant: Date): ShanghaiWall {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(instant);
  return {
    year: wallPart(parts, "year"),
    month: wallPart(parts, "month"),
    day: wallPart(parts, "day"),
    hour: wallPart(parts, "hour"),
    minute: wallPart(parts, "minute"),
    second: wallPart(parts, "second"),
  };
}

function pillarOf(name: string): Pillar {
  if ([...name].length !== 2) {
    throw new Error(`干支柱必须是两个字，收到 ${name}`);
  }
  const chars = [...name];
  const stem = stemOf(chars[0]!).name;
  const branch = branchOf(chars[1]!).name;
  return { stem, branch, name: stem + branch };
}

export async function zhanShiOf(instant: Date): Promise<ZhanShi> {
  if (!(instant instanceof Date) || Number.isNaN(instant.getTime())) {
    throw new Error("占时必须是有效的 Date");
  }
  const wall = shanghaiWall(instant);
  const { Solar } = (await import("lunar-typescript")) as typeof import("lunar-typescript");
  const lunar = Solar.fromYmdHms(wall.year, wall.month, wall.day, wall.hour, wall.minute, wall.second).getLunar();
  const day = pillarOf(lunar.getDayInGanZhiExact());
  return {
    wall,
    month: pillarOf(lunar.getMonthInGanZhiExact()),
    day,
    hour: pillarOf(lunar.getTimeInGanZhi()),
    animal: animalOf(day.branch),
  };
}
