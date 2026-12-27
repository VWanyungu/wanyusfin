import type { Rule } from "./allocate";
import { q } from "./db";

export type SplitRule = Rule & { id: number };

export const listRules = (uid: string) => q<SplitRule>("SELECT id::int, name, shares, paused FROM split_rules WHERE user_id = $1 ORDER BY id", [uid]);
