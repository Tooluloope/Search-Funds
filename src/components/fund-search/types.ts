export type Fund = {
  exchange: string;
  id: string;
  name: string;
  ticker: string;
};

export type RequestStatus = 'idle' | 'loading' | 'complete' | 'error';

export type ActiveIndexUpdate = number | ((current: number) => number);
