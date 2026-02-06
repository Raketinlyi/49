'use client';

import { useState, useRef } from 'react';
import { Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAccount, useConnect, useDisconnect } from 'wagmi';
import { useAppKit } from '@reown/appkit/react';
import { Button } from '@/components/ui/button';
import { useMobile } from '@/hooks/use-mobile';
import { connectWalletWithFallback } from '@/lib/wallet/connectFlow';

/**
 * MobileConnectButton - Global mobile wallet connect button
 *
 * On mobile, prefer injected wallets when available and fall back to
 * MetaMask/TrustWallet deep links to avoid WalletConnect/IndexedDB issues
 * in in-app browsers.
 */
export function MobileConnectButton() {
  const { t } = useTranslation();
  const { isMobile } = useMobile();
  const { isConnected } = useAccount();
  const { connectors, connectAsync } = useConnect();
  const { disconnectAsync } = useDisconnect();
  const { open } = useAppKit();
  const [isConnecting, setIsConnecting] = useState(false);
  const openingRef = useRef(false);

  // Only show on mobile when NOT connected
  if (!isMobile || isConnected) return null;

  const handleDeeplinkConnect = async () => {
    if (isConnecting || openingRef.current) return;

    openingRef.current = true;
    setIsConnecting(true);

    try {
      const result = await connectWalletWithFallback({
        isMobile: true,
        connectors,
        connectAsync,
        disconnectAsync,
      });

      if (!result.ok && result.fallback === 'deeplink') {
        window.dispatchEvent(
          new CustomEvent('crazycube:toast', {
            detail: {
              title: 'Open wallet app',
              description: 'If popup is blocked, continue in MetaMask/TrustWallet app.',
              variant: 'default',
            },
          })
        );
      }
    } catch (error) {
      console.warn('Mobile wallet connect failed:', error);
    } finally {
      // Small delay to prevent double-opens
      setTimeout(() => {
        setIsConnecting(false);
        openingRef.current = false;
      }, 500);
    }
  };

  return (
    <div className='fixed top-2 left-1/2 -translate-x-1/2 z-[65] flex flex-col items-center gap-2'>
      <Button
        onClick={handleDeeplinkConnect}
        disabled={isConnecting}
        className='h-10 px-5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-semibold shadow-[0_0_18px_rgba(245,158,11,0.35)]'
      >
        <Wallet className='w-4 h-4 mr-2' />
        {isConnecting
          ? t('wallet.connecting', 'Connecting...')
          : t('wallet.openApp', 'Open Wallet App')}
      </Button>
      <Button
        onClick={async () => {
          if (isConnecting || openingRef.current) return;
          openingRef.current = true;
          setIsConnecting(true);
          try {
            await open();
          } catch (error) {
            console.warn('Mobile wallet list failed:', error);
          } finally {
            setTimeout(() => {
              setIsConnecting(false);
              openingRef.current = false;
            }, 500);
          }
        }}
        disabled={isConnecting}
        variant='outline'
        className='h-9 px-4 rounded-full border-amber-200/60 text-amber-100 bg-black/30 hover:bg-black/50'
      >
        {t('wallet.list', 'Wallet List')}
      </Button>
    </div>
  );
}
