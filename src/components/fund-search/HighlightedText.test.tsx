import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HighlightedText } from './HighlightedText';

describe('HighlightedText', () => {
  it('renders plain text when the query is empty', () => {
    const { container } = render(<HighlightedText text="OTC Bridge Fund" query="" />);

    expect(container.querySelector('mark')).toBeNull();
    expect(container.textContent).toBe('OTC Bridge Fund');
  });

  it('bolds the matching substring', () => {
    const { container } = render(<HighlightedText text="OTC Bridge Fund" query="OTC" />);
    const marks = container.querySelectorAll('mark');

    expect(marks).toHaveLength(1);
    expect(marks[0].textContent).toBe('OTC');
    // The full text is preserved around the highlight.
    expect(container.textContent).toBe('OTC Bridge Fund');
  });

  it('matches case-insensitively while preserving original casing', () => {
    const { container } = render(<HighlightedText text="Otsego Growth" query="ots" />);
    const marks = container.querySelectorAll('mark');

    expect(marks).toHaveLength(1);
    // Query is lower-case, but the rendered match keeps the source casing.
    expect(marks[0].textContent).toBe('Ots');
  });

  it('bolds every occurrence when the query matches multiple times', () => {
    const { container } = render(<HighlightedText text="abcabc" query="bc" />);
    const marks = container.querySelectorAll('mark');

    expect(marks).toHaveLength(2);
    expect([...marks].map((mark) => mark.textContent)).toEqual(['bc', 'bc']);
    expect(container.textContent).toBe('abcabc');
  });

  it('does not alter text when nothing matches', () => {
    const { container } = render(<HighlightedText text="Blue Ocean" query="zzz" />);

    expect(container.querySelector('mark')).toBeNull();
    expect(container.textContent).toBe('Blue Ocean');
  });
});
