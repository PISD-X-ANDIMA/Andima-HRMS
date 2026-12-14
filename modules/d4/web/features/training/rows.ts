import type { DevelopmentNeedVersion } from "../../../development/types";
import type { TrainingVersion } from "../../../training/types";
import { trainingSessionKey } from "../../../shared/rules";
import { msg } from "../../../shared/text";
import { trainingDecision, type Snapshot } from "../../data/selectors";

/**
 * Same rule as Development Requirement (interview 13 Nov 2026, 1:08:36): a training HR has nothing left to do on leaves
 * the default list; its record stays on its detail and history pages. That is a Completed training whose result is
 * decided, and a Cancelled one, whose requirement already asks for a new training. A Completed training still waiting
 * for HR's follow-up or reassessment stays listed.
 */
export const isTrainingArchived = (snapshot: Snapshot, record: TrainingVersion) =>
  record.status === "Cancelled" || (record.status === "Completed" && !trainingDecision(snapshot, record));

/** Two or more trainings of one session (same activity and date), shown as one row of Training Tracking. */
export type TrainingSession = { readonly key: string; readonly activity: string; readonly date: string; readonly members: readonly TrainingVersion[] };
type ListRow = TrainingVersion | DevelopmentNeedVersion | TrainingSession;

/** Training Tracking also lists requirements still waiting for their first training (NO_TRAINING). */
export const isNeedRow = (row: ListRow): row is DevelopmentNeedVersion => "needId" in row;
export const isSessionRow = (row: ListRow): row is TrainingSession => "members" in row;

/**
 * The same training for many people filled the list with identical rows, one per person (user, 6 Dec 2026). Trainings
 * of one session become one row; a session with a single training stays a plain row, so an employee's own list and the
 * rows Katalon opens after searching a name do not change. Group after filtering: a row holds the trainings that matched.
 */
export function groupSessions(items: readonly TrainingVersion[]): (TrainingVersion | TrainingSession)[] {
  const sessions = new Map<string, TrainingVersion[]>();
  for (const item of items) {
    const key = trainingSessionKey(item);
    sessions.set(key, [...(sessions.get(key) ?? []), item]);
  }
  // One employee with two requirements on the same training is still one person, not a session (review 6 Dec 2026).
  return [...sessions].flatMap(([key, members]): (TrainingVersion | TrainingSession)[] => sessionPeople(members) < 2 ? members : [{ key, activity: members[0].activity.trim(), date: members[0].date, members }]);
}

/** How many people a session holds: one employee may join it for two requirements. */
export const sessionPeople = (members: readonly Pick<TrainingVersion, "employeeId">[]) => new Set(members.map((item) => item.employeeId)).size;

/** Page by person, keeping every requirement and its own result together. */
export function sessionParticipants(members: readonly TrainingVersion[]) {
  const grouped = new Map<string, TrainingVersion[]>();
  for (const item of members) {
    const records = grouped.get(item.employeeId);
    if (records) records.push(item);
    else grouped.set(item.employeeId, [item]);
  }
  return Array.from(grouped, ([employeeId, records]) => ({ employeeId, records }));
}

/** Every visible training of a session, whatever the list filters: the participants a session row or a detail page names. */
export const sessionMembers = (items: readonly TrainingVersion[], of: Pick<TrainingVersion, "activity" | "date">) => {
  const key = trainingSessionKey(of);
  return items.filter((item) => trainingSessionKey(item) === key);
};

/**
 * The DataTable noun for Training Tracking. A requirement waiting for training is not a training, so the count named
 * "26 training" when the No training yet filter showed 26 requirements (live check 6 Dec 2026). A session row holds
 * several trainings, so a list with one counts rows too. Pass the training DataTable pins after a save: it is counted
 * even when the filter no longer matches it.
 */
export const trainingListNoun = (rows: readonly ListRow[]) => {
  const waiting = rows.filter(isNeedRow).length;
  return rows.some(isSessionRow) ? msg("rows") : !waiting ? msg("trainings") : waiting === rows.length ? msg("requirements") : msg("rows");
};
