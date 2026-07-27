import type { Metadata } from "next";
import { Toaster } from "react-hot-toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "CV Tailorer AI",
  description:
    "Upload your résumé PDF, paste a job description, and tailor only the Summary and Skills sections — your original design stays untouched."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen transition-colors duration-300">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              borderRadius: "12px",
              fontSize: "14px"
            }
          }}
        />
      </body>
    </html>
  );
}
