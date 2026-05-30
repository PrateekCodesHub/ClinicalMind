import type { AppProps } from 'next/app';
import { Toaster } from 'react-hot-toast';
import '@/styles/globals.css';

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <Component {...pageProps} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#051A3E',
            color: '#fff',
            borderRadius: '12px',
            fontSize: '13px',
            fontFamily: 'Inter, sans-serif',
            padding: '12px 16px',
          },
          success: { iconTheme: { primary: '#006C47', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#BA1A1A', secondary: '#fff' } },
        }}
      />
    </>
  );
}
