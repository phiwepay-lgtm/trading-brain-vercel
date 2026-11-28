import type { Metadata } from 'next';
import './globals.css';
import './workspace.css';

export const metadata: Metadata = {
  title: 'Trading Brain — Your Indicator Workspace',
  description: 'Your edge, organized. A focused workspace for trading indicators, research tools, and your personal trading library.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
