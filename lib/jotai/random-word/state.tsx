import { RecallStatusFilter, TagFilter } from "@/lib/types";
import { atom } from "jotai";

export const tagFiltersState = atom<TagFilter[]>([]);

export const selectedLevelsState = atom<string[]>([]);

export const recallStatusesState = atom<RecallStatusFilter[]>([]);

export const headwordOnlyState = atom(false);

export const blurEnabledState = atom(true);
