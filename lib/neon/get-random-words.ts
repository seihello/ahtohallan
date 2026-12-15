"use server";

import { sql } from "@/lib/neon/db";
import { RecallStatusFilter, SearchOptions, Word, WordBatch, WordCursor } from "@/lib/types";

const ALL_RECALL_STATUSES: RecallStatusFilter[] = ["know", "seen", "new", "untouched"];

const DEFAULT_LIMIT = 40;

const FIRST_BUCKET = -1;

const FIRST_HASH = "";

type Options = SearchOptions & {
  seed: string;
  cursor?: WordCursor | null;
  limit?: number;
};

export async function getRandomWords(options: Options): Promise<WordBatch> {
  const tagFilters = options.tagFilters ?? [];
  const andTags = tagFilters.filter((filter) => filter.mode === "and").map((filter) => filter.tag);
  const orTags = tagFilters.filter((filter) => filter.mode === "or").map((filter) => filter.tag);
  const levels = (options.levels ?? []).map(Number).filter(Number.isInteger);
  const recallStatuses = options.recallStatuses ?? [];
  const limit = options.limit ?? DEFAULT_LIMIT;
  const isPrioritized = recallStatuses.length > 0 && recallStatuses.length < ALL_RECALL_STATUSES.length;
  const cursorBucket = options.cursor?.bucket ?? FIRST_BUCKET;
  const cursorHash = options.cursor?.hash ?? FIRST_HASH;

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
    ),
    ordered AS (
      SELECT
        f.*,
        CASE
          WHEN NOT ${isPrioritized} THEN 0
          WHEN f.recall_status IS NULL THEN 0
          WHEN f.recall_status = 'new' THEN 1
          WHEN f.recall_status = 'seen' THEN 2
          ELSE 3
        END AS bucket,
        md5(f.id || ${options.seed}) AS hash
      FROM filtered f
    )
    SELECT
      o.id,
      o.names,
      o.meanings,
      o.sentences,
      o.collocations,
      o.synonyms,
      o.pronunciations,
      COALESCE(o.level, 0) AS level,
      o.tags,
      o.recall_status AS "recallStatus",
      o.bucket,
      o.hash,
      (SELECT count(*)::int FROM filtered) AS count
    FROM ordered o
    WHERE (o.bucket, o.hash) > (${cursorBucket}::int, ${cursorHash}::text)
    ORDER BY o.bucket, o.hash
    LIMIT ${limit}
  `) as (Word & WordCursor & { count: number })[];

  if (rows.length === 0) {
    return { words: [], count: 0, cursor: null, hasMore: false };
  }

  const last = rows[rows.length - 1];

  return {
    words: rows.map(({ count, bucket, hash, ...word }) => word),
    count: rows[0].count,
    cursor: { bucket: last.bucket, hash: last.hash },
    hasMore: rows.length === limit,
  };
}
