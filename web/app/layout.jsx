import './globals.css';

export const metadata = {
  title: 'Krikbuzz Live',
  description: 'Live cricket match centre with AI',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <div className="mx-auto max-w-md min-h-screen flex flex-col">{children}</div>
      </body>
    </html>
  );
}
