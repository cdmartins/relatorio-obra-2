# Relatório de Obra 2.0

Versão experimental do [Relatório de Obra](https://github.com/cdmartins/relatorio-obra): junta as fotos da obra em um PDF de uma página A4.

Novidades em relação à v1:

- Tela inicial "Novo relatório" com duas opções: **Importar fotos do WhatsApp** e **Escolher outras fotos**.
- Revisão das fotos separadas em **lotes por horário**, com o lote mais recente já marcado (ideia do grupo "Fotos para Relatório de Obra").
- "Detalhes técnicos (para teste)" mostra a data de cada arquivo, para conferir se as fotos encaminhadas viram um lote novo.

Também separa a conversa exportada em **relatórios pelo cabeçalho** (título, dia e data escritos antes das fotos), gera **um ou todos** os PDFs de uma vez e permite **imprimir** direto do app.

O resto continua igual: título em lista, data e dia da semana, até 18 fotos sem corte, PDF gerado no celular, botão Instalar, recebimento pelo Compartilhar do Android e uso sem internet.

Endereço: https://cdmartins.github.io/relatorio-obra-2/

**Planejamento da versão 2.0:** [docs/ESCOPO-V2.md](docs/ESCOPO-V2.md) (análise de viabilidade, solução recomendada, requisitos, telas, arquitetura, plano e testes).

Bibliotecas incluídas: [jsPDF](https://github.com/parallax/jsPDF) 2.5.1 (MIT) em `jspdf.umd.min.js` e [JSZip](https://github.com/Stuk/jszip) 3.10.1 (MIT) em `jszip.min.js`.
