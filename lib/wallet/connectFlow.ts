import type { Connector } from 'wagmi';
import { connectInjected } from '@/lib/wallet/connectInjected';
import { openMobileWalletDeepLinks } from '@/lib/wallet/deepLinks';

type ConnectAsync = (args: { connector: Connector }) => Promise<unknown>;
type DisconnectAsync = () => Promise<unknown>;

export interface ConnectFlowResult {
  ok: boolean;
  fallback: 'none' | 'deeplink';
}

export interface ConnectFlowOptions {
  isMobile: boolean;
  connectors: readonly Connector[];
  connectAsync: ConnectAsync;
  disconnectAsync: DisconnectAsync;
}

const isConnectorBusyError = (error: unknown): boolean => {
  const code = (error as { code?: number | string })?.code;
  const message = String((error as { message?: string })?.message ?? '').toLowerCase();
  return (
    code === -32002 ||
    code === 'CONNECTOR_NOT_READY' ||
    message.includes('connector not ready') ||
    message.includes('already processing')
  );
};

const isIndexedDbError = (error: unknown): boolean => {
  const message = String((error as { message?: string })?.message ?? '').toLowerCase();
  return (
    message.includes('idbdatabase') ||
    message.includes('indexeddb') ||
    message.includes('database connection is closing')
  );
};

const isNoInjectedConnectorError = (error: unknown): boolean => {
  const message = String((error as { message?: string })?.message ?? '').toLowerCase();
  return message.includes('no injected connector');
};

const isUserRejectedError = (error: unknown): boolean => {
  const message = String((error as { message?: string })?.message ?? '').toLowerCase();
  return (
    message.includes('user rejected') ||
    message.includes('rejected the request') ||
    message.includes('denied the request')
  );
};

const hasInjectedProvider = (): boolean => {
  if (typeof window === 'undefined') return false;
  return typeof (window as Window & { ethereum?: unknown }).ethereum !== 'undefined';
};

const isLikelyMobileUa = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /android|iphone|ipod|mobile|telegram/i.test(ua);
};

export async function connectWalletWithFallback({
  isMobile,
  connectors,
  connectAsync,
  disconnectAsync,
}: ConnectFlowOptions): Promise<ConnectFlowResult> {
  const treatAsMobile = isMobile || isLikelyMobileUa();
  if (treatAsMobile && !hasInjectedProvider()) {
    openMobileWalletDeepLinks();
    return { ok: false, fallback: 'deeplink' };
  }

  try {
    await connectInjected(connectors, connectAsync, disconnectAsync);
    return { ok: true, fallback: 'none' };
  } catch (error) {
    if (
      treatAsMobile &&
      !isUserRejectedError(error) &&
      (isConnectorBusyError(error) ||
        isIndexedDbError(error) ||
        isNoInjectedConnectorError(error))
    ) {
      openMobileWalletDeepLinks();
      return { ok: false, fallback: 'deeplink' };
    }
    throw error;
  }
}
