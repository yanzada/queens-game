import './globals.css';

export const metadata = {
  title: 'Queens - Puzzle de Lógica',
  description:
    'Jogo de lógica inspirado no Queens do LinkedIn. Coloque rainhas no tabuleiro seguindo as regras!',
  viewport: 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no',
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
