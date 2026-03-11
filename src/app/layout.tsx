import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SABECO - Material Usage & Pricing",
  description: "Dashboard tính định mức kỹ thuật nguyên vật liệu cho các nhà máy bia",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
