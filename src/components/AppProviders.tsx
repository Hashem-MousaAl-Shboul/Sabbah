import React, { useMemo } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DialogProvider } from '@/providers/DialogProvider';
import { LanguageProvider } from '@/providers/LanguageProvider';
import { TasbihProvider } from '@/providers/TasbihProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { AdhkarCountsProvider } from '@/providers/AdhkarCountsProvider';
import { FavoritesProvider } from '@/providers/FavoritesProvider';
import { CompassStyleProvider } from '@/providers/CompassStyleProvider';
import { ReciterProvider } from '@/providers/ReciterProvider';
import { QuranProvider } from '@/providers/QuranProvider';
import { QuranAudioProvider } from '@/providers/QuranAudioProvider';
import { AdhanProvider } from '@/providers/AdhanProvider';
import { ScreenRouterProvider } from '@/providers/ScreenRouterProvider';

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
          <ScreenRouterProvider>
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
          </ScreenRouterProvider>
        </LanguageProvider>
      </DialogProvider>
    </QueryClientProvider>
  );
}
