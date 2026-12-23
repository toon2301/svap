'use client';

import dynamic from 'next/dynamic';

// Dynamicky importované komponenty bez SSR
const ServiceWorker = dynamic(() => import('./ServiceWorker'), { ssr: false });
const OfflineIndicator = dynamic(() => import('./OfflineIndicator'), { ssr: false });
const PushDeviceSync = dynamic(() => import('./PushDeviceSync'), { ssr: false });

export default function ClientComponents() {
  return (
    <>
      <ServiceWorker />
      <OfflineIndicator />
      <PushDeviceSync />
    </>
  );
}
