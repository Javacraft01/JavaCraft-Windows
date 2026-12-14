# JavaCraft - Minecraft 1.20.4 Browser TEST

A Pen created on CodePen.

Original URL: [https://codepen.io/Javacraft01/pen/MYpRpoW](https://codepen.io/Javacraft01/pen/MYpRpoW).

JavaCraft is one of the free browser-based Minecraft games that requires no download.
“JavaCraft Trial Version”
## JavaCraft para Windows 10 (Electron)

Este projeto inclui uma configuração Electron para gerar um aplicativo Windows `.exe`.
A compilação é feita no Windows via GitHub Actions (workflow manual `Build JavaCraft for Windows`).

Saídas esperadas:
- Instalador `JavaCraft Setup ... .exe`
- Versão portátil `JavaCraft ... .exe`

Para compilar localmente em um PC com Node.js 20 instalado:
1. Abra o terminal nesta pasta.
2. Execute `npm install`.
3. Execute `npm run dist`.
4. Os executáveis serão criados na pasta `release`.

O jogo continua carregando os recursos externos que já eram usados pela versão de navegador, portanto precisa de internet para esses recursos.
