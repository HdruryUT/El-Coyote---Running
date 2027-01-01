import { useLocalStorage } from "./useLocalStorage.js";
import { BLOCK } from "../data/plan.js";

// The finish time being aimed for, in seconds. Starts at the block's goal; the Paces page can
// change it after a checkpoint, and the watch plan follows.
export function useGoal() {
  const [goal, setGoal] = useLocalStorage(`orca.goal.${BLOCK.id}`, BLOCK.goalSeconds);
  return [goal > 3600 ? goal : BLOCK.goalSeconds, setGoal];
}
