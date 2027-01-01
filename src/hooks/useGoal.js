import { useLocalStorage } from "./useLocalStorage.js";
import { BLOCK } from "../data/plan.js";

// The finish time being aimed for, in seconds. Starts at the block's goal; the Paces page can
// change it after a checkpoint, and the watch plan follows.
export function useGoal() {
  return useLocalStorage(`orca.goal.${BLOCK.id}`, BLOCK.goalSeconds);
}
