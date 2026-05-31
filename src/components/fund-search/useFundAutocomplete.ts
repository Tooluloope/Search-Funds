import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEvent } from 'react';
import { searchFunds } from './api';
import { DEBOUNCE_DELAY, MINIMUM_QUERY_LENGTH, RESULT_LIMIT } from './constants';
import type { ActiveIndexUpdate, Fund, RequestStatus } from './types';

export function useFundAutocomplete() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Fund[]>([]);
  const [total, setTotal] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [status, setStatus] = useState<RequestStatus>('idle');

  const rootRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(-1);
  const isOpenRef = useRef(false);
  const selectedFundRef = useRef<Fund | null>(null);
  const dismissedRef = useRef(false);
  const listboxId = useId();

  const trimmedQuery = query.trim();
  const canSearch = trimmedQuery.length >= MINIMUM_QUERY_LENGTH;
  const hasResults = results.length > 0;
  const isTruncated = total > results.length;
  const canReopen = canSearch && (hasResults || status !== 'idle');

  function setActiveResultIndex(update: ActiveIndexUpdate) {
    const nextIndex = typeof update === 'function' ? update(activeIndexRef.current) : update;
    activeIndexRef.current = nextIndex;
    setActiveIndex(nextIndex);
  }

  function closeResults() {
    dismissedRef.current = true;
    setIsOpen(false);
    setActiveResultIndex(-1);
  }

  function openCurrentResults() {
    dismissedRef.current = false;

    if (canReopen) {
      setIsOpen(true);
    }
  }

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    if (!canSearch) {
      dismissedRef.current = false;
      setResults([]);
      setTotal(0);
      setStatus('idle');
      setIsOpen(false);
      setActiveResultIndex(-1);
      return undefined;
    }

    if (selectedFundRef.current?.name === trimmedQuery) {
      setResults([selectedFundRef.current]);
      setTotal(1);
      setStatus('complete');
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      setStatus('loading');

      try {
        const funds = await searchFunds(trimmedQuery, controller.signal);
        const capped = funds.slice(0, RESULT_LIMIT);

        setResults(capped);
        setTotal(funds.length);
        setStatus('complete');
        setActiveResultIndex(capped.length ? 0 : -1);

        if (!dismissedRef.current) {
          setIsOpen(true);
        }
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }

        setResults([]);
        setTotal(0);
        setStatus('error');
        setActiveResultIndex(-1);

        if (!dismissedRef.current) {
          setIsOpen(true);
        }
      }
    }, DEBOUNCE_DELAY);

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [canSearch, trimmedQuery]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        closeResults();
      }
    };

    const handleDocumentKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape' && isOpenRef.current) {
        closeResults();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleDocumentKeyDown);
    };
  }, []);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) {
      return;
    }

    const activeOption = scrollerRef.current?.querySelector(
      `[data-result-index="${activeIndex}"]`,
    );

    activeOption?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, isOpen]);

  const activeOptionId = useMemo(() => {
    if (activeIndex < 0 || !results[activeIndex]) {
      return undefined;
    }

    return `${listboxId}-option-${results[activeIndex].id}`;
  }, [activeIndex, listboxId, results]);

  function handleClear() {
    selectedFundRef.current = null;
    dismissedRef.current = false;
    setQuery('');
    setResults([]);
    setTotal(0);
    setIsOpen(false);
    setActiveResultIndex(-1);
    setStatus('idle');
    inputRef.current?.focus();
  }

  function handleFocus() {
    if (!dismissedRef.current) {
      openCurrentResults();
    }
  }

  function handleFieldMouseDown(event: MouseEvent<HTMLDivElement>) {
    const target = event.target;

    if (!(target instanceof HTMLElement) || target.closest('button')) {
      return;
    }

    if (target !== inputRef.current) {
      event.preventDefault();
      inputRef.current?.focus();
    }

    openCurrentResults();
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const nextQuery = event.target.value;
    const nextTrimmedQuery = nextQuery.trim();

    selectedFundRef.current = null;
    setQuery(nextQuery);

    if (nextTrimmedQuery.length < MINIMUM_QUERY_LENGTH) {
      dismissedRef.current = false;
      setResults([]);
      setTotal(0);
      setStatus('idle');
      setIsOpen(false);
      setActiveResultIndex(-1);
      return;
    }

    dismissedRef.current = false;

    // Compare against the previous committed trimmed value so whitespace-only edits reuse cached results.
    if (nextTrimmedQuery === trimmedQuery) {
      if (canReopen) {
        setIsOpen(true);
      }

      return;
    }

    setResults([]);
    setTotal(0);
    setStatus('loading');
    setIsOpen(true);
    setActiveResultIndex(-1);
  }

  function selectFund(fund: Fund) {
    selectedFundRef.current = fund;
    dismissedRef.current = true;
    setQuery(fund.name);
    setResults([fund]);
    setTotal(1);
    setIsOpen(false);
    setActiveResultIndex(-1);
    inputRef.current?.focus();
  }

  function handleOptionMouseEnter(index: number) {
    setActiveResultIndex(index);
  }

  function handleBlur(event: FocusEvent<HTMLElement>) {
    if (!(event.relatedTarget instanceof Node) || !rootRef.current?.contains(event.relatedTarget)) {
      closeResults();
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeResults();
      return;
    }

    if (!isOpen) {
      if ((event.key === 'Enter' || event.key === 'ArrowDown') && hasResults) {
        event.preventDefault();
        openCurrentResults();
        setActiveResultIndex((current) => (current >= 0 ? current : 0));
      }

      if (event.key === 'ArrowUp' && hasResults) {
        event.preventDefault();
        openCurrentResults();
        setActiveResultIndex((current) => (current >= 0 ? current : results.length - 1));
      }

      return;
    }

    if (!hasResults) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveResultIndex((current) => (current + 1) % results.length);
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveResultIndex((current) => (current <= 0 ? results.length - 1 : current - 1));
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      const selectionIndex = activeIndexRef.current >= 0 ? activeIndexRef.current : 0;
      const selectedFund = results[selectionIndex];

      if (selectedFund) {
        selectFund(selectedFund);
      }
    }
  }

  return {
    activeIndex,
    activeOptionId,
    handleBlur,
    handleClear,
    handleFieldMouseDown,
    handleFocus,
    handleInputChange,
    handleKeyDown,
    handleOptionMouseEnter,
    inputRef,
    isOpen,
    isTruncated,
    listboxId,
    query,
    results,
    rootRef,
    scrollerRef,
    selectFund,
    status,
    total,
    trimmedQuery,
  };
}
