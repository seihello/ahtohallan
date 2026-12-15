"use server";

import { sql } from "@/lib/neon/db";
import { RecallStatusFilter, SearchOptions, Word } from "@/lib/types";

const ALL_RECALL_STATUSES: RecallStatusFilter[] = ["know", "seen", "new", "untouched"];

const DEFAULT_LIMIT = 40;

export async function getRandomWords(
  options: SearchOptions & { limit?: number }
): Promise<{ words: Word[]; count: number }> {
  const tagFilters = options.tagFilters ?? [];
  const andTags = tagFilters.filter((filter) => filter.mode === "and").map((filter) => filter.tag);
  const orTags = tagFilters.filter((filter) => filter.mode === "or").map((filter) => filter.tag);
  const levels = (options.levels ?? []).map(Number).filter(Number.isInteger);
  const excludeIds = options.excludeIds ?? [];
  const recallStatuses = options.recallStatuses ?? [];
  const limit = options.limit ?? DEFAULT_LIMIT;
  const isPrioritized = recallStatuses.length > 0 && recallStatuses.length < ALL_RECALL_STATUSES.length;

  const rows = (await sql`
    WITH filtered AS (
      SELECT * FROM words
      WHERE (cardinality(${andTags}::text[]) = 0 OR tags @> ${andTags}::text[])
        AND (cardinality(${orTags}::text[]) = 0 OR tags && ${orTags}::text[])
        AND (cardinality(${levels}::int[]) = 0 OR level = ANY(${levels}::int[]))
        AND (
          cardinality(${recallStatuses}::text[]) = 0
          OR COALESCE(recall_status, 'untouched') = ANY(${recallStatuses}::text[])
        )
    )
    SELECT
      f.id,
      f.names,
      f.meanings,
      f.sentences,
      f.collocations,
      f.synonyms,
      f.pronunciations,
      COALESCE(f.level, 0) AS level,
      f.tags,
      f.recall_status AS "recallStatus",
      (SELECT count(*)::int FROM filtered) AS count
    FROM filtered f
    WHERE NOT (f.id = ANY(${excludeIds}::text[]))
    ORDER BY
      CASE
        WHEN NOT ${isPrioritized} THEN 0
        WHEN f.recall_status IS NULL THEN 0
        WHEN f.recall_status = 'new' THEN 1
        WHEN f.recall_status = 'seen' THEN 2
        ELSE 3
      END,
      random()
    LIMIT ${limit}
  `) as (Word & { count: number })[];

  if (rows.length === 0) {
    return { words: [], count: 0 };
  }

  return {
    words: rows.map(({ count, ...word }) => word),
    count: rows[0].count,
  };
}
