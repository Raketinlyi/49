'use client';

import { useState, useEffect } from 'react';

export function useMobile() {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });
  const [isTelegram, setIsTelegram] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    return /Telegram/i.test(navigator.userAgent || '');
  });
  const [isMetaMaskBrowser, setIsMetaMaskBrowser] = useState(() => {
    if (typeof navigator === 'undefined') return false;
    return /MetaMask/i.test(navigator.userAgent || '');
  });

  useEffect(() => {
    const checkDevice = () => {
      // SIMPLE CHECK - only by screen size
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;

      // Mobile device = narrow screen (less than 768px width)
      const isMobileDevice = screenWidth < 768;

      setIsMobile(isMobileDevice);
      if (typeof navigator !== 'undefined') {
        const ua = navigator.userAgent || '';
        setIsTelegram(/Telegram/i.test(ua));
        setIsMetaMaskBrowser(/MetaMask/i.test(ua));
      }
    };

    // Perform check on load and when window size changes
    checkDevice();
    window.addEventListener('resize', checkDevice);

    // Clean up listener on unmount
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  return { isMobile, isTelegram, isMetaMaskBrowser };
}

// Convenience alias to match older import signature
export const useIsMobile = useMobile;
