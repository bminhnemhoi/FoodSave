import { Montserrat } from "next/font/google";
import localFont from "next/font/local";

/**
 * Chữ hiển thị cho tiêu đề marketing (DESIGN-SYSTEM §4.1): Bricolage Grotesque (SIL OFL 1.1).
 */
export const displayFont = localFont({
  src: "./fonts/bricolage-grotesque-800-opsz56.woff2",
  weight: "800",
  style: "normal",
  variable: "--font-bricolage",
  display: "swap",
});

/**
 * Montserrat (SIL OFL, hỗ trợ đầy đủ tiếng Việt) — phông hình học tương đồng trực tiếp với
 * cặp Gotham + GalanoGrotesque trên foodbanking.org/vi (trọng lượng 400–800).
 */
export const gfnFont = Montserrat({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-gfn",
  display: "swap",
});
