import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Runway",
  description: "See if your money lasts through co-op.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-CA">
      <body>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
