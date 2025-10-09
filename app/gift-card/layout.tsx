'use client';

import { WorkflowProvider } from '@/contexts/gift-card-workflow-context';

export default function GiftCardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <WorkflowProvider>
      {children}
    </WorkflowProvider>
  );
}