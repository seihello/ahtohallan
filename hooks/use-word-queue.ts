"use client";

import { getRandomWords } from "@/lib/neon/get-random-words";
import { recordRecall } from "@/lib/neon/record-recall";
import { RecallStatus, RecallStatusFilter, TagFilter, Word, WordCursor } from "@/lib/types";
import { useCallback, useEffect, useRef, useState } from "react";

const BATCH_SIZE = 40;
const REFILL_THRESHOLD = 10;
const DEFAULT_INTERVAL_MS = 1500;

function createSeed() {
  return Math.random().toString(36).slice(2, 10);
}

type Options = {
  tagFilters: TagFilter[];
  levels: string[];
  recallStatuses: RecallStatusFilter[];
  isEnabled: boolean;
  isBlurEnabled: boolean;
  onWordChange: () => void;
  onRecallRecorded: () => void;
};

export function useWordQueue({
  tagFilters,
  levels,
  recallStatuses,
  isEnabled,
  isBlurEnabled,
  onWordChange,
  onRecallRecorded,
}: Options) {
  const [words, setWords] = useState<Word[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [wordCount, setWordCount] = useState(-1);
  const [isFetching, setIsFetching] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [wasBlurEnabled, setWasBlurEnabled] = useState(isBlurEnabled);
  const [isPlaying, setIsPlaying] = useState(false);
  const [intervalMs, setIntervalMs] = useState(DEFAULT_INTERVAL_MS);
  const [refillRequest, setRefillRequest] = useState(0);
  const seedRef = useRef(createSeed());
  const cursorRef = useRef<WordCursor | null>(null);
  const loadedIdsRef = useRef(new Set<string>());
  const hasMoreRef = useRef(true);
  const generationRef = useRef(0);
  const isFetchingRef = useRef(false);
  const isRecordingRef = useRef(false);
  const callbacksRef = useRef({ onWordChange, onRecallRecorded });

  useEffect(() => {
    callbacksRef.current = { onWordChange, onRecallRecorded };
  });

  useEffect(() => {
    generationRef.current += 1;
    seedRef.current = createSeed();
    cursorRef.current = null;
    loadedIdsRef.current = new Set();
    hasMoreRef.current = true;
    isFetchingRef.current = false;

    setIsFetching(false);
    setCurrentIndex(-1);
    setIsPlaying(false);
    callbacksRef.current.onWordChange();
    setWords([]);
    setWordCount(-1);
  }, [tagFilters, levels, recallStatuses]);

  useEffect(() => {
    if (!isEnabled || isFetchingRef.current || !hasMoreRef.current) return;
    if (words.length - 1 - currentIndex > REFILL_THRESHOLD) return;

    const generation = generationRef.current;
    isFetchingRef.current = true;
    setIsFetching(true);

    getRandomWords({
      tagFilters,
      levels,
      recallStatuses,
      seed: seedRef.current,
      cursor: cursorRef.current,
      limit: BATCH_SIZE,
    }).then(({ words: nextWords, count, cursor, hasMore }) => {
      if (generation !== generationRef.current) return;

      isFetchingRef.current = false;
      setIsFetching(false);
      hasMoreRef.current = hasMore;
      if (cursor) cursorRef.current = cursor;
      if (count > 0) setWordCount(count);

      const freshWords = nextWords.filter((word) => !loadedIdsRef.current.has(word.id));
      freshWords.forEach((word) => loadedIdsRef.current.add(word.id));

      if (freshWords.length === 0) {
        if (hasMore) setRefillRequest((prev) => prev + 1);
        return;
      }

      setWords((prev) => [...prev, ...freshWords]);
    });
  }, [isEnabled, words, currentIndex, refillRequest, tagFilters, levels, recallStatuses]);

  useEffect(() => {
    if (currentIndex >= 0 || words.length === 0) return;

    setIsRevealed(false);
    callbacksRef.current.onWordChange();
    setCurrentIndex(0);
  }, [currentIndex, words.length]);

  const showAnswer = () => {
    setIsRevealed(true);
  };

  const goNext = useCallback(() => {
    if (currentIndex + 1 >= words.length) return;

    setIsRevealed(false);
    callbacksRef.current.onWordChange();
    setCurrentIndex((prev) => prev + 1);
  }, [currentIndex, words.length]);

  const goPrev = () => {
    if (currentIndex <= 0) return;

    setIsRevealed(false);
    callbacksRef.current.onWordChange();
    setCurrentIndex((prev) => prev - 1);
  };

  const selectRecall = async (status: RecallStatus) => {
    const word = words[currentIndex];
    if (!word || isRecordingRef.current) return;

    isRecordingRef.current = true;
    setIsRecording(true);

    recordRecall(word.id, status);
    setWords((prev) => prev.map((item) => (item.id === word.id ? { ...item, recallStatus: status } : item)));
    isRecordingRef.current = false;
    setIsRecording(false);
    callbacksRef.current.onRecallRecorded();

    goNext();
  };

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setTimeout(goNext, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, intervalMs, goNext]);

  if (wasBlurEnabled !== isBlurEnabled) {
    setWasBlurEnabled(isBlurEnabled);
    setIsRevealed(false);
  }

  const isDetailHidden = isBlurEnabled && !isRevealed;
  const isReady = words.length > 0 && currentIndex >= 0;

  return {
    currentWord: isReady ? words[currentIndex] : null,
    currentIndex,
    wordCount,
    isFetching,
    isReady,
    isDetailHidden,
    isPlaying,
    intervalMs,
    isRecallDisabled: !isReady || isRecording,
    canGoPrev: isReady && currentIndex > 0,
    canGoNext: isReady && currentIndex + 1 < words.length,
    progress: wordCount > 0 ? ((currentIndex + 1) / wordCount) * 100 : 0,
    setIntervalMs,
    togglePlaying: () => setIsPlaying((prev) => !prev),
    showAnswer,
    goNext,
    goPrev,
    selectRecall,
  };
}
