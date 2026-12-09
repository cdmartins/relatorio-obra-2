# Relatório de Obra 2.0: escopo funcional e técnico

> Documento de planejamento. Nada aqui foi implementado ainda, exceto o protótipo já existente neste repositório (descrito na seção A.6).
> Data: 07/12/2026.

## Resumo

**O problema:** o pai trabalha a partir dos grupos de WhatsApp da obra. Para usar o app hoje, ele precisa sair do WhatsApp e procurar as fotos na galeria, onde as imagens de todos os grupos ficam misturadas.

**A limitação que define tudo:** com várias fotos selecionadas numa conversa, o WhatsApp oferece apenas **Encaminhar**, que mostra só contatos e grupos do próprio WhatsApp. Nenhum app de terceiros, seja PWA ou nativo, aparece nessa lista. Além disso, nenhum app consegue ler as mensagens de um grupo sem violar as regras do WhatsApp ou a privacidade do usuário.

**A saída recomendada:** manter a PWA e trocar "encontrar as fotos no celular" por **"o WhatsApp entrega as fotos ao app"**, usando um recurso oficial do próprio WhatsApp: **Exportar conversa → Incluir mídia**. O fluxo fica assim:

1. O pai encaminha as fotos para o grupo exclusivo "Fotos para Relatório de Obra", como já sabe fazer.
2. No grupo exclusivo, ele toca em ⋮ → Mais → **Exportar conversa** → **Incluir mídia** → escolhe **Relatório 2**.
3. O app recebe as fotos e o texto da conversa, separa por horário de encaminhamento e mostra **só os lotes novos desde o último relatório**.

Esse caminho é tecnicamente plausível, mas **depende de um teste no celular do pai** (Etapa 1), porque o formato exato da exportação no Android varia entre versões do WhatsApp. Se falhar, o plano já prevê duas alternativas em ordem: (B) seletor de fotos com lotes por horário, que já está prototipado, e (C) um pequeno app Android complementar que lista só as imagens recentes do WhatsApp.

---

## A. Diagnóstico da versão atual

Repositório analisado: `cdmartins/relatorio-obra` (v1). Também foi analisado o protótipo deste repositório (`relatorio-obra-2`).

### A.1 Arquitetura existente

- **PWA estática**, sem servidor e sem etapa de build, hospedada no GitHub Pages.
- **Um único `index.html`** com HTML, CSS e JavaScript juntos, organizado em blocos comentados: Títulos, Data, Layout, Fotos, Prévia, PDF, Compartilhamento e Instalação.
- **`sw.js`** (service worker) com duas funções:
  1. Cache do app para uso offline. A estratégia é "rede primeiro, cópia guardada se não houver rede".
  2. Recebimento das fotos do **Compartilhar** do Android: recebe o `POST` em `./compartilhar`, guarda os arquivos no Cache Storage (`fotos-compartilhadas`) e redireciona para `./?compartilhado=1`. Ao abrir, a página lê os arquivos guardados.
- **`manifest.webmanifest`** com `display: standalone`, ícones 192/512 e `share_target` (`POST`, `multipart/form-data`, campo `fotos`, `image/*`).
- **jsPDF 2.5.1** incluído no repositório (`jspdf.umd.min.js`), para funcionar sem internet.

### A.2 Tecnologias utilizadas

| Item | Uso |
|---|---|
| HTML/CSS/JS puro | Interface e lógica, sem framework |
| jsPDF 2.5.1 (MIT) | Geração do PDF A4 |
| Canvas | Reduz e recomprime cada foto em JPEG (qualidade 0,85, cerca de 220 dpi no tamanho impresso) |
| Service Worker + Cache Storage | Offline e entrega das fotos compartilhadas |
| Web Share Target | Aparecer no "Compartilhar" do Android |
| Web Share API (`navigator.share`) | Botão "Enviar pelo WhatsApp" do PDF |
| `beforeinstallprompt` | Botão "Instalar" |
| localStorage | Lista de títulos e último título usado |
| Google Fonts (Archivo) | Fonte da interface; sem internet, cai para a fonte do sistema |

### A.3 Funcionalidades implementadas

- Seleção de fotos pelo seletor do sistema, com limite de 18 e aviso quando passa.
- Remoção individual de fotos.
- Título escolhido numa lista editável (adicionar e remover), salva no aparelho. Padrões: "RDO/RAD MECÂNICO" e "RDO/RAD".
- Data preenchida com o dia atual, editável, com o dia da semana calculado.
- Título do PDF no formato `TÍTULO - dd/mm/aa - Dia-da-semana`, centralizado no topo.
- **Layout automático:** testa todas as formas de quebrar a sequência de fotos em fileiras (2^(n−1) combinações, no máximo 131.072 com 18 fotos) e escolhe a que maximiza a **média geométrica das áreas**. Assim todas as fotos ficam grandes ao mesmo tempo, sem cortar nem distorcer, em retrato ou paisagem.
- Prévia ao vivo da folha A4.
- PDF de **uma única página A4**. O nome do arquivo segue o título, com "/" trocado por "-".
- Depois de gerar: **Enviar pelo WhatsApp** (folha de compartilhamento do Android) e **Salvar PDF no celular**. Se o título, a data ou as fotos mudarem, o PDF gerado é descartado.
- Recebimento de fotos pelo Compartilhar do Android.
- Funcionamento offline depois da primeira abertura.
- Botão Instalar (Android) e instrução de instalação (iPhone).

### A.4 Componentes reaproveitáveis (sem reescrever)

| Componente | Situação |
|---|---|
| Algoritmo de layout (`montarLayout`) | Testado com 1, 5, 13 e 18 fotos. Reaproveitar sem mudança. |
| Geração do PDF (`criarPDF`, `jpeg`) | Reaproveitar sem mudança. |
| Títulos, data e dia da semana | Reaproveitar sem mudança. |
| Prévia A4 | Reaproveitar sem mudança. |
| Recebimento pelo Compartilhar (`sw.js`) | Reaproveitar, ampliando os tipos aceitos (ver C). |
| Envio e salvamento do PDF | Reaproveitar sem mudança. |
| Instalação (manifest e botão) | Reaproveitar sem mudança. |

### A.5 Limitações identificadas

1. **O WhatsApp não compartilha várias fotos com outros apps.** Testado no aparelho: com várias fotos selecionadas aparece apenas "Encaminhar". O Share Target funciona, mas o WhatsApp não o aciona para várias fotos de uma vez.
2. **O seletor de fotos mistura tudo.** A pasta "WhatsApp Images" junta as fotos de todos os grupos, e a PWA não consegue abrir o seletor já filtrado por pasta ou por grupo.
3. **As fotos ficam só na memória.** Se o Android fechar o app (ao trocar para o WhatsApp, por exemplo), as fotos escolhidas se perdem. Não existe rascunho salvo.
4. **Conflito de cache entre v1 e v2.** As duas versões estão no mesmo domínio (`cdmartins.github.io`). O `sw.js` da v1 apaga **todas** as caixas de cache que não são as dele quando é atualizado, o que inclui as da v2. **Decisão: a v1 não será alterada.** A v2 se protege sozinha: ao abrir com internet, verifica se o próprio cache existe e, se sumiu, guarda tudo de novo.
5. **Arquivo único e grande.** O `index.html` tem cerca de 660 linhas na v2, o que dificulta a manutenção e os testes.
6. **Não há testes automatizados no repositório.** Os testes foram feitos manualmente e com Playwright fora do repositório.
7. **HEIC** (formato padrão de alguns celulares) não é aberto pelo navegador: o app avisa, mas não converte.
8. **Memória em celulares simples:** 18 fotos grandes são decodificadas ao mesmo tempo para a prévia e o PDF.

### A.6 O protótipo atual deste repositório (v2 experimental)

Já existe um protótipo **do caminho B** (seletor de fotos com lotes por horário):

- Tela "Novo relatório" com **Importar fotos do WhatsApp** e **Escolher outras fotos**.
- Instruções curtas antes do seletor (Álbuns → WhatsApp Images).
- Tela "Confira as fotos" com **lotes por horário** (intervalo maior que 10 minutos separa lotes), com o lote mais recente pré-marcado.
- "Detalhes técnicos" mostrando a data de cada arquivo, para validar as hipóteses no aparelho.

**Resultado do primeiro uso real:** o botão abriu o seletor de fotos comum do Android. Isso era esperado, porque uma PWA não consegue abrir o WhatsApp nem uma pasta específica. O protótipo continua útil como alternativa B, mas **sozinho não resolve o objetivo principal** de manter o WhatsApp no centro do fluxo.

### A.7 Pontos que precisam de melhoria

- Rascunho persistente (fotos e campos) que sobreviva ao fechamento do app.
- Separar o código em módulos (layout, PDF, importação, rascunho).
- Proteção da v2 contra a limpeza de cache da v1 (sem alterar a v1).
- Testes automatizados versionados no repositório.
- Detecção de fotos duplicadas.

---

## B. Análise de viabilidade

Legenda: ✅ possível · ⚠️ possível com limitações · ❌ não é possível da forma desejada.

### Antes das alternativas: o que o WhatsApp e o Android permitem

| Pergunta | Resposta |
|---|---|
| Uma PWA ou app nativo pode aparecer em **Encaminhar** do WhatsApp? | ❌ Encaminhar lista apenas conversas do WhatsApp. |
| O WhatsApp compartilha **várias** fotos com outro app pelo Compartilhar do sistema? | ❌ Observado no aparelho do pai: com várias selecionadas, só "Encaminhar". Com **uma** foto aberta, ⋮ → Compartilhar funciona. |
| Um app pode **ler as mensagens** de um grupo? | ❌ Só por meios não oficiais (cliente "WhatsApp Web" automatizado), que violam os termos e podem bloquear o número. Fora de escopo. |
| A API oficial do WhatsApp lê os grupos dos quais o número pessoal participa? | ❌ A API para empresas funciona com um número próprio do "robô". |
| O WhatsApp entrega o conteúdo de uma conversa a outro app de forma oficial? | ⚠️ **Sim, por "Exportar conversa"**. No Android, com "Incluir mídia", a ajuda do WhatsApp diz que as mídias mais recentes vão como anexos pela folha de compartilhamento do sistema. Em outras versões e plataformas a exportação sai como um `.zip` com `_chat.txt` e as mídias. **Precisa ser confirmado no aparelho.** |
| As fotos recebidas ficam acessíveis no armazenamento? | ✅ Com "Visibilidade de mídia" ligada (padrão), ficam em `Android/media/com.whatsapp/WhatsApp/Media/WhatsApp Images/`, todas misturadas. |
| As fotos **enviadas ou encaminhadas** pelo próprio usuário aparecem na galeria? | ⚠️ Quando o WhatsApp guarda cópia, ela fica na subpasta `Sent/`, que tem um arquivo `.nomedia`. Galeria e seletor de fotos ignoram essa pasta. Se o encaminhamento cria cópia nova ou reaproveita o arquivo original **não está documentado: teste no aparelho**. |
| Uma PWA pode listar arquivos de uma pasta sozinha? | ❌ Só recebe o que o usuário escolhe no seletor ou compartilha. O File System Access API (`showDirectoryPicker`) não existe no Chrome para Android. |
| Uma PWA pode abrir o seletor já filtrado na pasta do WhatsApp? | ❌ `<input type="file">` não permite escolher a pasta inicial. |
| Um app nativo pode listar só as imagens recentes do WhatsApp? | ✅ Com a permissão `READ_MEDIA_IMAGES` (Android 13+) e consulta ao MediaStore, filtrando a pasta "WhatsApp Images" por data. Ele **não sabe de qual grupo** veio cada foto. Na Google Play, essa permissão só é aceita quando o seletor do sistema não basta, mas para instalação direta (APK) a regra da loja não se aplica. |
| Photo Picker do Android | ✅ Seletor do sistema sem pedir permissão, presente no Android 11+ por atualização do sistema e oferecido a apps nativos desde o Android 4.4 por meio do Google Play services. Não filtra por pasta de origem nem por grupo. |
| Storage Access Framework (SAF) | ⚠️ Permite escolher arquivos ou uma pasta (`ACTION_OPEN_DOCUMENT_TREE`) com permissão persistente. O acesso a `Android/media/com.whatsapp` pelo SAF varia por versão e fabricante: **testar**. Mesmo funcionando, não informa o grupo. |

**Conclusão:** nenhuma tecnologia identifica **de qual grupo** veio uma foto a partir do armazenamento. A única fonte oficial que liga fotos a uma conversa é a **exportação de conversa**, porque ela contém a conversa escolhida e o texto com data, hora e nome de cada anexo.

### Alternativa 1: continuar somente com PWA

**Como funcionaria:**
- **1A, principal:** o pai encaminha as fotos para o grupo exclusivo e exporta essa conversa com mídia para o app, que recebe tudo pelo Share Target.
- **1B, alternativa:** seletor de fotos do sistema, com o app agrupando por horário (o protótipo atual).

| | |
|---|---|
| Vantagens | Reaproveita quase tudo. Sem loja, sem APK e sem custo. Atualiza sozinha. Não pede permissões. Funciona offline. |
| Desvantagens | 1A acrescenta o passo "Exportar conversa" (cerca de 4 toques) e depende do formato que o WhatsApp usa. 1B ainda exige escolher as fotos no seletor. |
| Limitações | A exportação inclui apenas as mídias **mais recentes** da conversa (por isso o grupo exclusivo, pequeno, é essencial). O formato pode mudar com atualizações do WhatsApp. |
| Complexidade | **Baixa a média.** Descompactar o `.zip` com JSZip (formato confirmado na Etapa 1), ler o `.txt` da conversa e casar os anexos. |
| Impacto para o usuário | 1A: continua no WhatsApp do começo ao fim e o app já abre com o lote certo. 1B: precisa navegar no seletor. |

### Alternativa 2: aplicativo Android nativo

**Como funcionaria:** um app em Kotlin com tela própria listando as imagens do WhatsApp das últimas horas, lidas do MediaStore com `READ_MEDIA_IMAGES`, agrupadas por horário. Também receberia o Compartilhar e a exportação de conversa por intents. O layout e o PDF seriam reescritos em Kotlin (PdfDocument) ou rodariam numa WebView.

| | |
|---|---|
| Vantagens | Mostra "fotos do WhatsApp de hoje" sem o usuário navegar em pastas. Mais controle sobre arquivos. |
| Desvantagens | Reescrever ou embutir layout e PDF. Exige Android Studio, assinatura e distribuição. Na Google Play, a permissão de fotos provavelmente seria negada para este uso. Fora da loja, a instalação por APK assusta o usuário ("fontes desconhecidas"). |
| Limitações | **Continua sem saber o grupo de origem.** Pastas com `.nomedia` (como `Sent/`) não aparecem no MediaStore. |
| Complexidade | **Alta.** |
| Impacto para o usuário | Um pouco melhor que 1B, porém **pior que 1A** no objetivo de manter o WhatsApp no centro, e com instalação mais difícil. |

### Alternativa 3: manter a PWA e criar um pequeno componente Android

**Como funcionaria:** um APK mínimo, por exemplo uma Trusted Web Activity (TWA) que abre a própria PWA em tela cheia, mais uma tela nativa de "fotos recentes do WhatsApp" que entrega os arquivos à PWA. Todo o layout e o PDF continuam na PWA.

| | |
|---|---|
| Vantagens | Reaproveita a PWA inteira. A parte nativa é pequena (1 tela e 1 permissão). |
| Desvantagens | Dois projetos para manter. Mesmas questões de permissão e distribuição da Alternativa 2. |
| Limitações | Também **não identifica o grupo**. A TWA exige o arquivo Digital Asset Links em `/.well-known/assetlinks.json` na **raiz** do domínio. Num site de projeto do GitHub Pages, isso significa criar também o repositório `cdmartins.github.io` só para hospedar esse arquivo. |
| Complexidade | **Média.** |
| Impacto para o usuário | Bom, se o caminho 1A falhar no aparelho. |

### Alternativa 4 (referência): contato robô pela API oficial do WhatsApp

O pai encaminharia as fotos para um contato "Relatório", responderia o título e receberia o PDF. É o mais natural para ele, porque usa o próprio Encaminhar. Por outro lado, exige um número exclusivo, conta empresarial na Meta, um servidor e um custo por mensagem: desde 01/10/2026 a Meta cobra as respostas enviadas dentro da janela de atendimento. **Fica fora do escopo da 2.0** por custo e complexidade e só deve ser reconsiderada se 1A e 3 falharem.

### Quadro comparativo

| Critério | 1A Exportar conversa | 1B Seletor + lotes | 2 Nativo | 3 PWA + nativo | 4 Robô |
|---|---|---|---|---|---|
| WhatsApp no centro do fluxo | ✅ | ❌ | ⚠️ | ⚠️ | ✅ |
| Separa as fotos do grupo certo | ✅ (pela conversa) | ⚠️ (por horário) | ⚠️ (por horário) | ⚠️ (por horário) | ✅ |
| Reaproveita o código atual | ✅ | ✅ | ❌ | ✅ | ⚠️ |
| Custo | Zero | Zero | Zero | Zero | Mensal |
| Complexidade | Baixa/média | Baixa (pronto) | Alta | Média | Alta |
| Permissões | Nenhuma | Nenhuma | Fotos | Fotos | Nenhuma no celular |
| Risco principal | Formato da exportação | Usabilidade | Distribuição e permissão | Distribuição | Custo e manutenção |

---

## C. Proposta de solução

**Arquitetura escolhida: Alternativa 1 (somente PWA), com 1A como fluxo principal e 1B como alternativa dentro do mesmo app.** A Alternativa 3 fica reservada para o caso de a Etapa 1 provar que 1A não funciona no aparelho.

Motivo: é a única opção que mantém o pai dentro do WhatsApp, identifica as fotos **pela conversa** (e não por adivinhação de horário), reaproveita todo o código, não pede permissões e não custa nada.

### C.1 Fluxo completo (1A)

**Uma única vez (configuração, feita pelo filho):**
1. Criar no WhatsApp do pai o grupo **"Fotos para Relatório de Obra"**, só com ele. Alternativa: usar a conversa "Você" (mensagem para si mesmo).
2. Instalar o app **Relatório 2** pelo botão Instalar.
3. Fixar o grupo exclusivo no topo da lista de conversas.

**Todo dia:**

| # | Onde | O que o pai faz | O que acontece por trás |
|---|---|---|---|
| 1 | Grupo da obra | Seleciona as fotos importantes → **Encaminhar** → "Fotos para Relatório de Obra" | Nada muda: é o gesto que ele já conhece. |
| 2 | Grupo exclusivo | ⋮ → **Mais** → **Exportar conversa** → **Incluir mídia** | O WhatsApp prepara o texto da conversa e as mídias recentes. |
| 3 | Folha de compartilhamento | Toca em **Relatório 2** | O Android entrega ao app (Share Target) o `_chat.txt` e as imagens, ou um `.zip`. O service worker guarda tudo no Cache Storage e abre o app. |
| 4 | App: "Fotos recebidas" | Confere o lote marcado e toca **Continuar** | O app lê o `_chat.txt`, acha as linhas de anexo (data, hora e nome do arquivo), casa com as imagens recebidas, agrupa por horário de envio e **pré-marca os lotes enviados depois do último relatório**. |
| 5 | App: "Relatório" | Confere título e data → **Gerar PDF** | Layout e PDF atuais, sem mudança. |
| 6 | App | **Enviar pelo WhatsApp** → escolhe o destino | `navigator.share` com o PDF. |
| 7 | App | (automático) | Grava a data e hora do último anexo usado. Na próxima exportação, os lotes antigos aparecem desmarcados. |

**Por que não é preciso "limpar" o grupo exclusivo:** o app lembra até onde já usou (passo 7). Mesmo assim, recomenda-se limpar a conversa de vez em quando, porque a exportação inclui só as mídias **mais recentes** e um grupo enorme pode deixar fotos de fora.

### C.2 Fluxo alternativo (1B), no mesmo app

Na tela inicial, **"Escolher fotos do celular"** abre o seletor do sistema. A tela "Confira as fotos" agrupa por horário do arquivo, como o protótipo já faz. Serve para os responsáveis de obra que tiram as próprias fotos e para quando a exportação falhar.

### C.3 Fluxo de contingência (se a Etapa 1 reprovar 1A)

Componente Android complementar (Alternativa 3): tela nativa "Fotos do WhatsApp de hoje", lida do MediaStore e entregue à PWA. Só será planejado em detalhe se necessário.

### C.4 Seleções por mensagem (regra atualizada em 07/12/2026)

No grupo exclusivo, o padrão é **mensagem / grupo de fotos / mensagem / grupo de fotos**:

```
RDO/RAD PINTOR 1          ← mensagem (abre o relatório)
Segunda-feira
07/12/26
[foto] [foto] [foto]      ← fotos desse relatório
Mecânico 2                ← nova mensagem (abre outro relatório)
[foto] [foto]
```

- **Toda mensagem de texto abre um relatório.** As fotos que vêm depois dela, até a próxima mensagem, entram nele. A mensagem não precisa ter formato fixo.
- **Legendas de fotos são ignoradas**: não abrem relatório e não mudam o título.
- São ignorados também: mensagens apagadas, avisos do sistema ("Você criou este grupo"), vídeos, áudios e figurinhas.
- **Título:** o texto da mensagem, sem a data e sem o dia da semana. É comparado com a lista fixa ignorando maiúsculas, acentos, hífens, barras e o "RDO/RAD" do começo: "Pintor 1", "RDO/RAD - Pintor 1" e "rdo/rad pintor 1" viram **RDO/RAD PINTOR 1**. Sem correspondência, fica como foi escrito.
- **Data:** se a mensagem tiver uma data (dd/mm/aa ou dd/mm/aaaa), vale ela. Senão, vale o dia em que a mensagem foi enviada. O dia da semana é sempre calculado pela data; se o dia escrito não bater, o cartão avisa.
- Mensagem sem nenhuma foto depois dela não vira relatório. Fotos antes da primeira mensagem vão para o cartão "Fotos sem mensagem antes".
- Como qualquer mensagem separa os grupos, o grupo exclusivo deve ter só as mensagens de título e as fotos.
- **O que for mudado na tela do relatório fica guardado nele:** título, data e fotos removidas ou adicionadas passam a valer no cartão, no "Gerar todos" e ao abrir o relatório de novo. Dar título às "Fotos sem mensagem antes" faz esse grupo entrar no "Gerar todos".
- Ao abrir um relatório com mais de 18 fotos, a tela de escolha já vem com as 18 primeiras enviadas marcadas.
- A tela "Escolha o relatório" lista os relatórios do mais novo para o mais antigo e marca "PDF já gerado ✓". Depois de gerar, "Escolher outro relatório" volta para a lista; na tela do relatório há "← Voltar aos relatórios".
- **Máximo de 18 fotos por relatório.** Com mais de 18, o cartão mostra "toque para escolher 18" e o relatório **não entra no "Gerar todos"** até o usuário escolher as 18, que ficam guardadas.
- Depois de gerar: **Enviar pelo WhatsApp**, **Salvar PDF no celular** e **Imprimir**. Em lote: **Enviar todos**, **Salvar todos** e **Imprimir todos** (uma página A4 por relatório).

---

## D. Escopo funcional da versão 2.0

### D.1 Objetivo geral

Permitir que o pai gere o relatório fotográfico A4 **sem sair do fluxo do WhatsApp para procurar fotos**, aproveitando o gesto que ele já conhece (encaminhar).

### D.2 Objetivos específicos

1. Importar as fotos de um grupo exclusivo do WhatsApp pela exportação de conversa.
2. Mostrar automaticamente só o lote novo, separado por horário de envio.
3. Manter a montagem, o layout e o PDF atuais.
4. Não perder as fotos se o app for fechado no meio do caminho.
5. Manter a importação pela galeria como alternativa.

### D.3 Requisitos funcionais

| ID | Requisito | Prioridade |
|---|---|---|
| RF01 | Receber pelo Compartilhar do Android a exportação de conversa do WhatsApp: imagens, `_chat.txt` (como arquivo ou como texto) e, se vier, `.zip` | Essencial |
| RF02 | Ler o `_chat.txt` e extrair data, hora e nome do arquivo de cada anexo de imagem, aceitando os formatos de data pt-BR do WhatsApp (dd/mm/aaaa, hh:mm) | Essencial |
| RF03 | Casar cada linha de anexo com o arquivo de imagem recebido de mesmo nome. Imagens sem linha correspondente entram num lote "Sem horário" | Essencial |
| RF04 | Agrupar as imagens em lotes por horário de envio (intervalo maior que 10 minutos separa lotes) | Essencial |
| RF05 | Pré-marcar os lotes enviados **depois do último relatório gerado**. Se não houver registro, pré-marcar o lote mais recente | Essencial |
| RF06 | Marcar e desmarcar fotos e lotes inteiros, com contagem visível e limite de 18 | Essencial (já existe) |
| RF07 | Tela de montagem: ver, remover e adicionar fotos (galeria ou nova exportação), com contagem | Essencial (já existe) |
| RF08 | Título em lista editável, data de hoje editável e dia da semana automático | Essencial (já existe) |
| RF09 | Gerar PDF A4 de uma página com o layout atual, prévia, salvar e compartilhar | Essencial (já existe) |
| RF10 | Gravar data e hora do último anexo usado ao gerar o PDF | Essencial |
| RF11 | Salvar rascunho (fotos e campos) automaticamente e oferecer "Continuar relatório anterior" ao abrir | Essencial |
| RF12 | Ignorar fotos duplicadas (mesmo conteúdo) recebidas na mesma importação ou já presentes no relatório | Importante |
| RF13 | Importar pela galeria com agrupamento por horário do arquivo (alternativa 1B) | Importante (já prototipado) |
| RF14 | Tela de ajuda ilustrada: "Como exportar o grupo de relatórios" | Importante |
| RF15 | Ignorar vídeos, áudios, figurinhas e documentos da exportação, informando a quantidade ignorada | Importante |
| RF16 | Modo "Detalhes técnicos", oculto, para diagnosticar formatos de exportação | Desejável |
| RF17 | Separar a conversa em relatórios por mensagem (mensagem / grupo de fotos), ignorando legendas, e preencher título e data ao escolher (seção C.4) | Essencial (implementado) |
| RF18 | Botão "Gerar todos os PDFs": um PDF por seleção com cabeçalho, com "Enviar todos pelo WhatsApp", "Salvar todos no celular" e "Imprimir todos". Seleção com mais de 18 fotos fica de fora até o usuário escolher as 18 | Importante (implementado) |
| RF19 | Botão "Imprimir" depois de gerar o PDF (e "Imprimir todos"), pela impressão do Android, com a folha A4 igual à do PDF (uma página por relatório) | Importante (implementado) |
| RF20 | Na tela do relatório, link "← Voltar aos relatórios" quando a conversa tem seleções | Importante (implementado) |

### D.4 Requisitos não funcionais

| ID | Requisito |
|---|---|
| RNF01 | No máximo **3 telas** do recebimento ao PDF: Fotos recebidas → Relatório → Enviar |
| RNF02 | Botões com pelo menos 56 px de altura, texto mínimo de 17 px, alto contraste, tudo em português |
| RNF03 | No máximo 2 ações principais por tela, com um botão verde de "seguir" sempre no mesmo lugar |
| RNF04 | Funcionar sem internet depois da instalação, inclusive importar e gerar o PDF |
| RNF05 | Nenhuma foto ou dado sai do celular: sem servidor e sem envio a terceiros |
| RNF06 | Nenhuma permissão do Android solicitada pela PWA |
| RNF07 | Gerar o PDF de 18 fotos em menos de 10 s num celular intermediário |
| RNF08 | Compatível com Chrome para Android 76+ (Share Target) e Android 8+ |
| RNF09 | Rascunho limitado a cerca de 50 MB no IndexedDB, com fotos reduzidas a no máximo 2000 px |
| RNF10 | Código separado em módulos ES nativos, ainda sem etapa de build |

### D.5 Regras de negócio

- **RN01:** máximo de 18 fotos por relatório, sempre numa única página A4.
- **RN02:** a ordem das fotos no PDF segue o horário de envio (do mais antigo para o mais novo).
- **RN03:** lista fixa de títulos: RDO/RAD PINTOR, RDO/RAD PINTOR 1, RDO/RAD PINTOR 2, RDO/RAD PINTOR 3, RDO/RAD MECÂNICO, RDO/RAD MECÂNICO 1 e RDO/RAD MECÂNICO 2. Ao atualizar o app, ela substitui listas antigas salvas nos celulares (controle por `VERSAO_TITULOS`). Continua editável no aparelho.
- **RN04:** a data padrão é a de hoje, e o dia da semana é sempre calculado a partir da data escolhida.
- **RN05:** um lote é um conjunto de fotos com no máximo 10 minutos entre fotos vizinhas.
- **RN06:** "lote novo" é o enviado depois do último anexo usado num PDF gerado neste aparelho.
- **RN07:** fotos duplicadas (mesmo conteúdo) entram uma única vez.
- **RN08:** o PDF gerado é descartado se título, data ou fotos mudarem antes de enviar.
- **RN09:** um relatório é o conjunto de fotos enviadas depois de uma mensagem de texto, até a próxima mensagem. Legendas são ignoradas (seção C.4).

### D.6 Fluxos principais

1. **Importar do WhatsApp (1A):** Exportar conversa → Relatório 2 → Fotos recebidas → Relatório → Gerar → Enviar.
2. **Importar da galeria (1B):** Abrir app → Escolher fotos do celular → seletor → Confira as fotos → Relatório → Gerar → Enviar.
3. **Retomar rascunho:** Abrir app → "Continuar relatório de hoje (12 fotos)" → Relatório.
4. **Novo relatório:** Relatório → "Começar novo relatório" → descarta o rascunho (com confirmação na própria página).

### D.7 Tratamento de erros

| Situação | Mensagem ao usuário | Comportamento |
|---|---|---|
| Exportação sem nenhuma imagem | "Não chegou nenhuma foto. Confira se escolheu **Incluir mídia** ao exportar." | Mostra a ajuda ilustrada |
| Chegou o texto mas faltam imagens | "Chegaram 6 de 9 fotos. As outras podem ser antigas demais para a exportação." | Importa as disponíveis |
| Chegou `.zip` corrompido | "Não foi possível abrir o arquivo da conversa. Tente exportar de novo." | Nada é importado |
| Mais de 18 fotos no lote novo | "O lote tem 23 fotos. Marque até 18." | Pré-marca as 18 mais recentes |
| Formato de data não reconhecido | (nenhuma mensagem) | Usa o horário dos arquivos; se não houver, um lote único "Fotos recebidas" |
| Arquivo HEIC ou ilegível | "2 fotos não puderam ser abertas." | Segue com as demais |
| Pouco espaço ou memória | "O celular está sem espaço para guardar o rascunho." | Continua sem rascunho |
| App fechado no meio | Ao reabrir: "Continuar relatório de hoje?" | Restaura do IndexedDB |
| Envio cancelado | (nenhuma mensagem) | Mantém o PDF pronto |

### D.8 Permissões necessárias

**PWA:** nenhuma permissão do Android. Ela recebe apenas o que o usuário compartilha ou escolhe. O armazenamento local (Cache Storage e IndexedDB) não pede permissão.

**Somente na contingência (Alternativa 3):** `READ_MEDIA_IMAGES` (Android 13+) ou `READ_EXTERNAL_STORAGE` (Android 12 e anteriores), justificadas ao usuário numa tela antes do pedido.

---

## E. Proposta de interface

Princípio: **uma decisão por tela**, um botão verde grande embaixo, textos curtos e o nome das coisas igual ao que aparece no WhatsApp.

### Tela 0: Início (ao abrir o app pelo ícone)

- **Título:** "Novo relatório".
- Se houver rascunho, um cartão no topo: **"Continuar relatório de hoje · 12 fotos"**.
- Dois cartões grandes:
  - **Fotos do grupo de relatórios.** Subtítulo: "Veja como mandar do WhatsApp". Abre a Tela 0A.
  - **Escolher fotos do celular.** Abre o seletor do sistema (1B).
- Rodapé discreto: "Ajuda".

### Tela 0A: Como mandar do WhatsApp (ajuda ilustrada, também acessível pela Ajuda)

- 4 passos, cada um com um desenho simples da tela do WhatsApp:
  1. No grupo da obra, segure uma foto, marque as outras e toque em **Encaminhar**.
  2. Escolha **Fotos para Relatório de Obra**.
  3. Abra esse grupo, toque em **⋮ → Mais → Exportar conversa → Incluir mídia**.
  4. Escolha **Relatório 2**.
- Botão: **"Abrir o WhatsApp"**, um link `whatsapp://` que abre o app (sem garantia de abrir o grupo certo).

### Tela 1: Fotos recebidas (abre sozinha depois da exportação)

- Título: **"Chegaram 9 fotos novas"**.
- Lotes com cabeçalho "Hoje, 14:32 · 9 fotos" e botão "Marcar todas / Desmarcar todas".
- Lotes antigos ficam **recolhidos** em "Fotos de relatórios anteriores (24)", que abre ao tocar.
- Cada miniatura tem um círculo de marcação grande e o horário.
- Barra fixa embaixo: "9 fotos marcadas · máximo 18" e botão verde **"Continuar com 9 fotos"**.

### Tela 2: Relatório (a tela atual, sem mudanças de fundo)

- Título (lista), Data (com dia da semana), Fotos (miniaturas com ×, "Adicionar mais fotos"), Prévia A4.
- Botão verde **"Gerar PDF"**. Depois de gerado: **"Enviar pelo WhatsApp"** (verde) e "Salvar PDF no celular".
- Link superior: "← Começar novo relatório".

### Tela 3: Pronto (mensagem de sucesso depois do envio)

- "Relatório enviado ✓" e o botão **"Fazer outro relatório"**.

---

## F. Arquitetura técnica

### F.1 Estrutura de pastas sugerida

```
relatorio-obra-2/
├── index.html                 # só a estrutura das telas
├── manifest.webmanifest       # share_target ampliado (imagens, texto e zip)
├── sw.js                      # cache offline + recebimento do compartilhamento
├── css/
│   └── app.css
├── js/
│   ├── app.js                 # navegação entre telas e estado
│   ├── layout.js              # montarLayout (sem mudança)
│   ├── pdf.js                 # criarPDF e jpeg (sem mudança)
│   ├── titulos.js             # lista de títulos, data e dia da semana
│   ├── importar-whatsapp.js   # leitura do _chat.txt, casamento de anexos, zip
│   ├── lotes.js               # agrupamento por horário e "lote novo"
│   ├── rascunho.js            # IndexedDB: salvar e restaurar
│   └── duplicadas.js          # hash SHA-256 (crypto.subtle)
├── vendor/
│   ├── jspdf.umd.min.js       # 2.5.1, MIT
│   └── jszip.min.js           # MIT: a exportação chega em .zip (confirmado na Etapa 1)
├── icons/
├── tests/                     # Playwright: fluxos e amostras de exportação
│   ├── amostras/              # _chat.txt anonimizados de exemplo
│   └── fluxos.spec.js
└── docs/
    └── ESCOPO-V2.md
```

### F.2 Tecnologias recomendadas

- Manter HTML, CSS e **JavaScript com módulos ES nativos** (`<script type="module">`), sem framework e sem build. O service worker passa a guardar a lista de módulos.
- **jsPDF 2.5.1**, mantido.
- **JSZip**: necessário, porque a Etapa 1 confirmou que a exportação chega em `.zip`.
- **IndexedDB** para o rascunho (Blobs das fotos já reduzidas e os campos).
- **Playwright** para testes automatizados no repositório.

### F.3 Componentes reaproveitados

Layout, PDF, títulos, data, prévia, envio e salvamento do PDF, instalação e a base do service worker (seção A.4). Da v2 atual: tela de lotes, navegação com o botão Voltar e "Detalhes técnicos".

### F.4 Componentes novos

| Componente | Função |
|---|---|
| `share_target` ampliado | `accept` passa a incluir `image/*`, `text/plain`, `application/zip` e `.txt`; o campo `text` também é lido, caso o WhatsApp mande a conversa como texto |
| `importar-whatsapp.js` | Detecta exportação, lê o `_chat.txt` com expressão regular tolerante (dd/mm/aa ou dd/mm/aaaa, com ou sem vírgula, "(arquivo anexado)" ou "<anexado: …>"), casa nomes `IMG-AAAAMMDD-WA####.jpg` |
| `lotes.js` | Agrupamento por horário (já existe) + marcação de "novo" a partir do último uso |
| `rascunho.js` | Salva a cada mudança; restaura ao abrir; apaga ao começar novo relatório |
| `duplicadas.js` | SHA-256 de cada arquivo para ignorar repetidas |
| Tela de ajuda ilustrada | Desenhos simples (SVG) dos passos no WhatsApp |

### F.5 Estratégia de armazenamento

| Dado | Onde | Duração |
|---|---|---|
| Arquivos recebidos pelo Compartilhar | Cache Storage `relatorio2-fotos` | Apagados assim que a página os lê |
| Rascunho (fotos reduzidas e campos) | IndexedDB `relatorio2` | Até gerar o PDF e começar outro, ou 7 dias |
| Títulos, último título, último anexo usado | localStorage com prefixo `r2_` | Permanente no aparelho |
| App (HTML, JS, ícones, jsPDF) | Cache Storage `relatorio2-vN` | Até a próxima versão |

Nenhum dado vai para servidor.

### F.6 Integração Android/PWA

Não é necessária na solução recomendada. Toda a integração acontece pelo **Share Target** (Android → PWA) e pelo **Web Share** (PWA → WhatsApp).

Na contingência (Alternativa 3): uma TWA com android-browser-helper abre a PWA. Uma Activity nativa lista o MediaStore filtrado pela pasta "WhatsApp Images" e pela data, e entrega os arquivos à PWA pelo mesmo Share Target (intent `ACTION_SEND_MULTIPLE` para a TWA). A distribuição seria por APK assinado, instalado uma vez pelo filho.

---

## G. Plano de desenvolvimento

Cada etapa só começa depois que a anterior cumpre o critério de conclusão.

### Etapa 1: Preparação e prova de conceito (prioridade máxima)

1. **Proteção de cache na v2:** a v1 não é alterada; a v2 refaz o próprio cache se ele for apagado.
2. **Diagnóstico de exportação na v2:** ampliar o `share_target` para aceitar tudo e criar uma tela que só **lista o que chegou** (nomes, tipos, tamanhos e as 20 primeiras linhas do texto).
3. **Testes no celular do pai** (com o filho junto):
   - T1: exportar o grupo exclusivo com mídia → **o Relatório 2 aparece na lista?** O que chega: arquivos soltos, `.zip` ou texto?
   - T2: as linhas do `_chat.txt` trazem data, hora e nome de arquivo dos anexos? Em que formato?
   - T3: das fotos encaminhadas, quantas chegam?
   - T4: no protótipo 1B, as fotos encaminhadas aparecem como lote novo nos "Detalhes técnicos"?

**Critério de conclusão:** T1 a T3 respondidos com prints. **Decisão registrada neste documento:** seguir com 1A, ou acionar a contingência (Alternativa 3).

### Etapa 2: Importação das fotos

- `importar-whatsapp.js` com amostras reais (anonimizadas) da Etapa 1 em `tests/amostras/`.
- `lotes.js` com a regra de "lote novo".
- `duplicadas.js`.
- `rascunho.js`.

**Critério:** os testes automatizados passam com as amostras reais. Importar a mesma exportação duas vezes não duplica fotos. Fechar e reabrir o app recupera o rascunho.

### Etapa 3: Nova interface

- Telas 0, 0A, 1 e 3. A Tela 2 é reaproveitada.
- Ajuda ilustrada com os passos do WhatsApp.
- Separação do código em módulos.

**Critério:** o fluxo 1A completo exige no máximo 3 toques dentro do app, do recebimento ao "Gerar PDF", com um lote novo de até 18 fotos. Os textos foram revisados pelo filho.

### Etapa 4: Integração com o gerador de PDF

- Ligar as fotos importadas ao layout e ao PDF existentes, com a ordem por horário de envio.
- Gravar o "último anexo usado" ao gerar.

**Critério:** o PDF sai igual ao da v1 (mesmo layout, mesmo título), com as fotos em ordem cronológica.

### Etapa 5: Testes no Android

- Celular do pai e pelo menos mais um aparelho de outra marca ou versão do Android.
- Todos os cenários da seção H.

**Critério:** todos os cenários essenciais aprovados nos dois aparelhos.

### Etapa 6: Validação com o usuário

- O pai faz 3 relatórios reais, em dias diferentes, **sem ajuda**, com o filho só observando e anotando.

**Critério:** os 3 relatórios concluídos sem ajuda, cada um em menos de 3 minutos depois de encaminhar as fotos. Dificuldades anotadas e corrigidas.

### Etapa 7: Publicação da versão 2.0

- Atualizar o README, a mensagem de instrução para os grupos e o número de versão do cache.
- Decidir o destino da v1: manter, ou redirecionar para a v2.

**Critério:** v2 publicada, instalada no celular do pai e usada por uma semana sem incidentes.

### Prioridades

| Prioridade | Itens |
|---|---|
| P0 | Etapa 1 (decide a arquitetura), RF01–RF05, RF10, RF11 |
| P1 | RF12–RF15, ajuda ilustrada, módulos |
| P2 | RF16, Tela 3, contingência (somente se a Etapa 1 reprovar 1A) |

---

## H. Testes e validação

| # | Cenário | Como testar | Resultado esperado |
|---|---|---|---|
| H1 | Encaminhar várias fotos | Encaminhar 9 fotos do grupo da obra para o grupo exclusivo e exportar | As 9 fotos chegam ao app num lote "novo" pré-marcado |
| H2 | Dois envios no mesmo dia | Encaminhar 5 fotos às 9h e 6 às 15h, exportar às 15h05 | Dois lotes. Se o relatório das 9h já foi gerado, só o das 15h fica marcado |
| H3 | Mais de 18 fotos | Encaminhar 23 fotos e exportar | Aviso "marque até 18", com as 18 mais recentes pré-marcadas |
| H4 | Exportação sem mídia | Escolher "Sem mídia" ao exportar | Mensagem explicando "Incluir mídia" e a ajuda ilustrada |
| H5 | Grupo com vídeo, áudio e figurinha | Encaminhar 1 vídeo, 1 áudio e 4 fotos | Só as 4 fotos entram, com aviso "3 itens ignorados" |
| H6 | Importação pela galeria | Escolher 7 fotos pelo seletor | Lotes por horário do arquivo e montagem normal |
| H7 | Seleção e remoção | Desmarcar 2 fotos na Tela 1 e remover 1 na Tela 2 | Contagens corretas em todas as telas e na prévia |
| H8 | Duplicadas | Exportar o mesmo grupo duas vezes seguidas sem gerar PDF | Nenhuma foto repetida |
| H9 | Duplicada entre origens | A mesma foto pela exportação e pela galeria | Entra uma única vez |
| H10 | Interrupção inesperada | Importar, ir para o WhatsApp, fechar o app pela lista de apps recentes e abrir de novo | "Continuar relatório de hoje" com as mesmas fotos, título e data |
| H11 | Celular reiniciado | Igual ao H10, reiniciando o celular | Rascunho recuperado |
| H12 | Offline | Modo avião → exportar → importar → gerar PDF | Tudo funciona. O envio pelo WhatsApp fica na fila do próprio WhatsApp |
| H13 | PDF | Gerar com 1, 5, 13 e 18 fotos misturando retrato e paisagem | Sempre 1 página A4, fotos sem corte, título correto e nome do arquivo correto |
| H14 | Data alterada | Mudar a data para sexta-feira | Título e nome do arquivo com "Sexta-feira" |
| H15 | Atualização do app | Publicar uma nova versão com o app instalado | Abre a nova versão sem perder títulos nem rascunho |
| H16 | v1 e v2 juntas | Usar as duas no mesmo celular | Uma não apaga os dados da outra |
| H17 | Usuário com pouca familiaridade | O pai faz o fluxo completo sem ajuda, observado | Concluído em menos de 3 minutos, sem perguntas. Anotar onde hesitou |
| H18 | Texto grande do Android | Fonte do sistema no máximo | Nada corta nem sobrepõe, e os botões continuam visíveis |

---

## Hipóteses a confirmar no aparelho (registro da Etapa 1)

Teste feito em 07/12/2026 num Android 10, Chrome 158, com um grupo de teste e 2 fotos.

| Hipótese | Status | Observação |
|---|---|---|
| A exportação "Incluir mídia" oferece o Relatório 2 na folha de compartilhamento | ✅ Confirmada | Apareceu na lista depois de reinstalar o app |
| A exportação chega como arquivos soltos (não `.zip`) | ❌ Chega como `.zip` | Um único `Conversa do WhatsApp com <grupo>.zip` (`application/zip`) contendo `Conversa do WhatsApp com <grupo>.txt` e as fotos `IMG-AAAAMMDD-WA####.jpg`. O JSZip abre sem problema. O WhatsApp também manda campos de texto (título/assunto) junto |
| O `_chat.txt` traz data, hora e nome dos anexos | ✅ Confirmada | Formato: `dd/mm/aaaa hh:mm - Nome: IMG-AAAAMMDD-WA####.jpg (arquivo anexado)` |
| Todas as fotos encaminhadas recentemente vêm na exportação | ✅ Neste teste | 2 de 2. Repetir com um lote maior (cerca de 15 fotos) na Etapa 5 |
| Fotos encaminhadas criam arquivo novo na galeria | Não testado | Deixou de ser necessário: o caminho 1A não depende disso |

**Decisão da Etapa 1:** seguir com o **caminho 1A (Exportar conversa)** como fluxo principal. A contingência (Alternativa 3) não é necessária por enquanto.

## Fontes consultadas

- WhatsApp: [How to export your chat history](https://whatsapp.com/faq/en/android/23756533) (Android: "Incluir mídia" envia as mídias mais recentes como anexos pela folha de compartilhamento) · [Como encontrar arquivos de mídia](https://faq.whatsapp.com/1436677150190242/?cms_platform=android) · [How to stop WhatsApp from saving media](https://whatsapp.com/faq/en/android/30031687)
- Chrome Developers: [Receiving shared data with the Web Share Target API](https://developer.chrome.com/docs/capabilities/web-apis/web-share-target) · [Web Share Target em Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity/web-share-target)
- Android Developers: [Photo picker](https://developer.android.com/about/versions/13/features/photopicker) · [Photo Picker Everywhere (backport)](https://android-developers.googleblog.com/2023/04/photo-picker-everywhere.html)
- Google Play: [Política de permissões de fotos e vídeos](https://support.google.com/googleplay/android-developer/answer/14115180)
- Meta: [Preços da WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing) (cobrança de mensagens de serviço desde 01/10/2026)
- Observações de campo deste projeto: o WhatsApp mostra só "Encaminhar" com várias fotos selecionadas, e "Mídia, links e docs" também não oferece Compartilhar para várias.
