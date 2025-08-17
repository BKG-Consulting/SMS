import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "../providers";

// Use system fonts instead of Google Fonts to avoid network issues
const systemFonts = {
  sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
  mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'Liberation Mono', 'Courier New', 'monospace']
};

export const metadata: Metadata = {
   title: {
    template: "Dual Dimension Consulting | %s",
    default: "Dual Dimension Consulting",
  },
  description:
    "Dual Dimension Consulting is a leading consulting firm specializing in Quality Management Systems and ISMS implementation. We help businesses achieve ISO certifications and enhance their operational efficiency.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="antialiased" style={{ fontFamily: systemFonts.sans.join(', ') }}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
