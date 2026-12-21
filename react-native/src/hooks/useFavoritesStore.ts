import { createContext, useContext } from 'react';

export interface FavoritesContextValue {
  favorites: string[];
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function useFavoritesStore(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavoritesStore must be used inside FavoritesProvider');
  }
  return ctx;
}
