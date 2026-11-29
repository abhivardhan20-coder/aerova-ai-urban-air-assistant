import { parseTime, type Activity } from "@/domain/planner";
import type { Profile } from "@/preferences";

export const defaultActivityDuration = 30;

export function commuteStart(arrival: string) {
  return Math.max(0, parseTime(arrival) - defaultActivityDuration);
}

export function defaultRoutine(profile: Profile): Activity[] {
  const { household, lifestyle, schoolTime, workStart } = profile;
  const routine: Activity[] = [
    { id: "exercise", kind: "exercise", start: 390, duration: 30, flex: 60 },
  ];

  if (household === "children" || household === "multigenerational") {
    routine.push({
      id: "school",
      kind: "school",
      start: commuteStart(schoolTime),
      duration: defaultActivityDuration,
      flex: 0,
    });
  }
  if (lifestyle === "office" || lifestyle === "commuter") {
    routine.push({
      id: "commute",
      kind: "office",
      start: commuteStart(workStart),
      duration: defaultActivityDuration,
      flex: 0,
    });
  }
  if (lifestyle === "outdoor") {
    routine.push({
      id: "outwork",
      kind: "work",
      start: parseTime(workStart),
      duration: 60,
      flex: 60,
    });
  }
  routine.push({
    id: "cooking",
    kind: "cooking",
    start: 1140,
    duration: 30,
    flex: 0,
  });
  return routine;
}

export function sameRoutine(left: Activity[], right: Activity[]) {
  if (left === right) return true;
  if (left.length !== right.length) return false;
  return left.every((activity, index) => {
    const other = right[index];
    return (
      activity.id === other.id &&
      activity.kind === other.kind &&
      activity.start === other.start &&
      activity.duration === other.duration &&
      activity.flex === other.flex
    );
  });
}
