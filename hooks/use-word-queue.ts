"use client";

import { getRandomWords } from "@/lib/neon/get-random-words";
import { recordRecall } from "@/lib/neon/record-recall";
import { RecallStatus, RecallStatusFilter, TagFilter, Word } from "@/lib/types";
import { useCallback, useEffect, useRef, useState } from "react";

const BATCH_SIZE = 40;
const REFILL_THRESHOLD = 10;
const DEFAULT_INTERVAL_MS = 1500;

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
  const [isDetailHidden, setIsDetailHidden] = useState(isBlurEnabled);
  const [isPlaying, setIsPlaying] = useState(false);
  const [intervalMs, setIntervalMs] = useState(DEFAULT_INTERVAL_MS);
  const isFetchingRef = useRef(false);
  const isRecordingRef = useRef(false);
  const callbacksRef = useRef({ onWordChange, onRecallRecorded });

  useEffect(() => {
    callbacksRef.current = { onWordChange, onRecallRecorded };
  });

  const showAnswer = () => {
    setIsDetailHidden(false);
  };

  const goNext = useCallback(() => {
    if (currentIndex + 1 >= words.length) return;

    setIsDetailHidden(isBlurEnabled);
    callbacksRef.current.onWordChange();
    setCurrentIndex((prev) => prev + 1);
  }, [currentIndex, words.length, isBlurEnabled]);

  const goPrev = () => {
    if (currentIndex <= 0) return;

    setIsDetailHidden(isBlurEnabled);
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
    setIsDetailHidden(isBlurEnabled);
  }, [isBlurEnabled]);

  useEffect(() => {
    if (!isEnabled || isFetchingRef.current) return;
    if (words.length - 1 - currentIndex > REFILL_THRESHOLD) return;
    if (wordCount >= 0 && words.length >= wordCount) return;

    isFetchingRef.current = true;
    setIsFetching(true);

    getRandomWords({
      tagFilters,
      levels,
      recallStatuses,
      excludeIds: words.map((word) => word.id),
      limit: BATCH_SIZE,
    }).then(({ words: nextWords, count }) => {
      isFetchingRef.current = false;
      setIsFetching(false);

      if (nextWords.length === 0) return;

      setWords((prev) => [...prev, ...nextWords]);
      setWordCount(count);

      if (currentIndex < 0) {
        setIsDetailHidden(isBlurEnabled);
        callbacksRef.current.onWordChange();
        setCurrentIndex(0);
      }
    });
  }, [isEnabled, words, currentIndex, wordCount, isBlurEnabled, tagFilters, levels, recallStatuses]);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setTimeout(goNext, intervalMs);

    return () => window.clearTimeout(timer);
  }, [isPlaying, intervalMs, goNext]);

  useEffect(() => {
    setCurrentIndex(-1);
    setIsDetailHidden(false);
    setIsPlaying(false);
    callbacksRef.current.onWordChange();
    setWords([]);
    setWordCount(-1);
  }, [tagFilters, levels, recallStatuses]);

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
