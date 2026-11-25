import React, { useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DialogProvider } from '@/hooks/useDialog';
import { LanguageProvider } from '@/hooks/useLanguageStore';
import { TasbihProvider } from '@/hooks/useTasbihStore';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { AdhkarCountsProvider } from '@/hooks/useAdhkarCountsStore';
import { FavoritesProvider } from '@/hooks/useFavoritesStore';
import { CompassStyleProvider } from '@/hooks/useCompassStyleStore';
import { ReciterProvider } from '@/hooks/useReciterStore';
import { QuranProvider } from '@/hooks/useQuranStore';
import { QuranAudioProvider } from '@/hooks/useQuranAudio';
import { AdhanProvider } from '@/hooks/useAdhanStore';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const queryClient = useMemo(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 1000 * 60 * 10,
            retry: 2,
          },
        },
      }),
    []
  );

  return (
    <QueryClientProvider client={queryClient}>
      <DialogProvider>
        <LanguageProvider>
          <TasbihProvider>
            <ThemeProvider>
              <AdhkarCountsProvider>
                <FavoritesProvider>
                  <CompassStyleProvider>
                    <ReciterProvider>
                      <QuranProvider>
                        <QuranAudioProvider>
                          <AdhanProvider>{children}</AdhanProvider>
                        </QuranAudioProvider>
                      </QuranProvider>
                    </ReciterProvider>
                  </CompassStyleProvider>
                </FavoritesProvider>
              </AdhkarCountsProvider>
            </ThemeProvider>
          </TasbihProvider>
        </LanguageProvider>
      </DialogProvider>
    </QueryClientProvider>
  );
}
