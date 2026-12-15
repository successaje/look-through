"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { useState } from "react";
import { LensProvider } from "@/lib/lens-context";
import { WalletProvider } from "@/lib/wallet/context";
import { WalletModal } from "@/components/wallet/wallet-modal";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 10_000, refetchOnWindowFocus: true, retry: 1 },
        },
      }),
  );
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange={false}>
      <QueryClientProvider client={client}>
        <LensProvider>
          <WalletProvider>
            {children}
            <WalletModal />
          </WalletProvider>
        </LensProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
