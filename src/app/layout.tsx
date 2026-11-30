import type { Metadata } from "next";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { ThemeProvider } from "@/components/ThemeProvider";

export const metadata: Metadata = {
  title: "HIPE — The Career Builder | University Management System",
  description:
    "HIPE (The Career Builder / Le Bâtisseur des Carrières) — University ERP for Academics, Grading, Admissions, and Mobile Money Finance",
  icons: {
    icon: "/hipe-logo.jpg",
    shortcut: "/hipe-logo.jpg",
    apple: "/hipe-logo.jpg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider afterSignOutUrl="/">
      <html lang="en" suppressHydrationWarning>
        <body className="font-sans">
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <ToastContainer
              position="bottom-right"
              autoClose={3500}
              theme="colored"
            />
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
