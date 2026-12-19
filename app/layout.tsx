import "./globals.css";

export const metadata = {
  title: "GitXRay",
  description: "See inside any GitHub repository.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
