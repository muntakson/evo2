import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'
import { Navigation } from '@/components/Navigation'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'EVO2 Variant Effect Prediction Portal',
  description: 'Predict pathogenicity of single nucleotide variants using the EVO2 7B model',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          <div className="min-h-screen flex flex-col">
            <Navigation />
            <main className="flex-1 container mx-auto px-4 py-8">
              {children}
            </main>
            <footer className="border-t py-6 text-center text-sm text-muted-foreground">
              <div>EVO2 Variant Effect Prediction Portal | Powered by Arc Institute EVO2 Model</div>
              <div className="mt-2">
                <a
                  href="https://stiweb3.iotok.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary transition-colors"
                >
                  사단법인 나눔과기술
                </a>
              </div>
            </footer>
          </div>
        </Providers>
      </body>
    </html>
  )
}
