import type { DevelopmentNeedVersion } from "../../../development/types";
import type { TrainingVersion } from "../../../training/types";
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

/** Training Tracking also lists requirements still waiting for their first training (NO_TRAINING). */
export const isNeedRow = (row: TrainingVersion | DevelopmentNeedVersion): row is DevelopmentNeedVersion => !("trainingId" in row);

/**
 * The DataTable noun for Training Tracking. A requirement waiting for training is not a training, so the count named
 * "26 training" when the No training yet filter showed 26 requirements (live check 6 Dec 2026). Pass the training
 * DataTable pins after a save too: it is counted even when the filter no longer matches it.
 */
export const trainingListNoun = (rows: readonly (TrainingVersion | DevelopmentNeedVersion)[]) => {
  const waiting = rows.filter(isNeedRow).length;
  return !waiting ? msg("trainings") : waiting === rows.length ? msg("requirements") : msg("rows");
};
