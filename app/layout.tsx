import type { Metadata } from "next";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
import "./globals.css";

// Font Awesome kendi <style>'ını çalışma anında eklemeye çalışır; Next zaten
// CSS'i derlediği için kapatılmazsa ikonlar ilk karede dev boyutta görünür.
config.autoAddCss = false;

export const metadata: Metadata = {
  title: "App Screenshot Studio — iPhone, iPad, Android mağaza görselleri",
  description:
    "App Store ve Google Play için ekran görüntüsü üret. iPhone, iPad, Android telefon ve Android tablet çerçeveleri. Kayıt yok, filigran yok, her şey tarayıcında çalışır.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
