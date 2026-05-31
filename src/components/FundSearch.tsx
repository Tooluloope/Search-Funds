import { HighlightedText } from './fund-search/HighlightedText';
import { MINIMUM_QUERY_LENGTH } from './fund-search/constants';
import { CloseIcon, SearchIcon } from './fund-search/icons';
import { useFundAutocomplete } from './fund-search/useFundAutocomplete';

export function FundSearch() {
  const {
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
  } = useFundAutocomplete();

  const hasResults = results.length > 0;
  const shouldShowPanel = isOpen && trimmedQuery.length >= MINIMUM_QUERY_LENGTH;

  return (
    <section className="fund-search" onBlur={handleBlur} ref={rootRef}>
      <div className="fund-search__field" onMouseDown={handleFieldMouseDown}>
        <SearchIcon />
        <input
          ref={inputRef}
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-controls={shouldShowPanel ? listboxId : undefined}
          aria-expanded={shouldShowPanel}
          aria-label="Search for securities"
          autoComplete="off"
          className="fund-search__input"
          onChange={handleInputChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder="Search for securities"
          role="combobox"
          type="text"
          value={query}
        />
        {query ? (
          <button
            aria-label="Clear search"
            className="fund-search__clear"
            onClick={handleClear}
            type="button"
          >
            <CloseIcon />
          </button>
        ) : null}
      </div>

      {shouldShowPanel ? (
        <div className="fund-search__results" role="presentation">
          <div
            className="fund-search__scroller"
            id={listboxId}
            ref={scrollerRef}
            role="listbox"
          >
            <div className="fund-search__row fund-search__row--header" role="presentation">
              <div>Name</div>
              <div>Ticker</div>
              <div>Exchange</div>
            </div>

            {status === 'loading' ? (
              <div className="fund-search__message" role="status">
                Loading securities
              </div>
            ) : null}

            {status === 'error' ? (
              <div className="fund-search__message" role="status">
                Unable to load securities
              </div>
            ) : null}

            {status === 'complete' && !hasResults ? (
              <div className="fund-search__message" role="status">
                No matching securities
              </div>
            ) : null}

            {results.map((fund, index) => {
              const isActive = index === activeIndex;
              const optionId = `${listboxId}-option-${fund.id}`;

              return (
                <button
                  aria-selected={isActive}
                  className="fund-search__row fund-search__row--option"
                  data-result-index={index}
                  id={optionId}
                  key={fund.id}
                  onClick={() => selectFund(fund)}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => handleOptionMouseEnter(index)}
                  role="option"
                  tabIndex={-1}
                  type="button"
                >
                  <span>
                    <HighlightedText text={fund.name} query={trimmedQuery} />
                  </span>
                  <span>
                    <HighlightedText text={fund.ticker} query={trimmedQuery} />
                  </span>
                  <span>{fund.exchange}</span>
                </button>
              );
            })}
          </div>

          {status === 'complete' && hasResults && isTruncated ? (
            <div aria-live="polite" className="fund-search__footer" role="status">
              Showing first {results.length} of {total.toLocaleString()} matches — keep typing to
              narrow.
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
