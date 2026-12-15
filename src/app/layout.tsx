import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeX — Сургалт & Тэмцээн",
  description: "Код бичиж суралцаж, бусадтай тэмцэж, өөрийн аватар үүсгээх платформ.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="mn">
      <body>{children}</body>
    </html>
  );
}
