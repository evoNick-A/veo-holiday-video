
export enum Theme {
  Halloween = 'Halloween',
  Thanksgiving = 'Thanksgiving',
  Christmas = 'Christmas',
  Custom = 'Custom',
}

export enum AssetState {
  EMPTY,
  LOADING,
  LOADED,
  ERROR,
}

export type Asset = {
  state: AssetState;
  url: string | null;
  error: string | null;
  file?: File | null;
};
