type HighlightPart = {
  isMatch: boolean;
  value: string;
};

type HighlightedTextProps = {
  query: string;
  text: string;
};

export function HighlightedText({ text, query }: HighlightedTextProps) {
  if (!query) {
    return text;
  }

  const normalizedText = text.toLocaleLowerCase();
  const normalizedQuery = query.toLocaleLowerCase();
  const parts: HighlightPart[] = [];
  let cursor = 0;
  let matchIndex = normalizedText.indexOf(normalizedQuery);

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push({ value: text.slice(cursor, matchIndex), isMatch: false });
    }

    const matchEnd = matchIndex + query.length;
    parts.push({ value: text.slice(matchIndex, matchEnd), isMatch: true });
    cursor = matchEnd;
    matchIndex = normalizedText.indexOf(normalizedQuery, cursor);
  }

  if (cursor < text.length) {
    parts.push({ value: text.slice(cursor), isMatch: false });
  }

  return parts.map((part, index) =>
    part.isMatch ? (
      <mark key={`${part.value}-${index}`}>{part.value}</mark>
    ) : (
      <span key={`${part.value}-${index}`}>{part.value}</span>
    ),
  );
}
