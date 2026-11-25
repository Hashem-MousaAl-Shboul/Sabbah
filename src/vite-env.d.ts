/// <reference types="vite/client" />

declare module '@/data/quran-uthmani.json' {
  const data: Record<string, [number, string, number, number][]>;
  export default data;
}

declare module '@/data/quran-tafsir.json' {
  const data: Record<string, string[]>;
  export default data;
}

declare module '../../firebase-applet-config.json' {
  const config: {
    projectId: string;
    appId: string;
    apiKey: string;
    authDomain: string;
    firestoreDatabaseId: string;
    storageBucket: string;
    messagingSenderId: string;
    measurementId?: string;
    oAuthClientId?: string;
    recaptchaSiteKey?: string;
  };
  export default config;
}
