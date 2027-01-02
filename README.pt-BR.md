<p align="center">
  <img src="docs/images/cover.png" width="100%" alt="Session flows — fluxos multiagente para o DeepSeek Harness" />
</p>

# Fluxos entre sessões

Um plugin para o **DeepSeek Harness (DSH)** que transforma sessões reais de
agentes em um time que conversa, divide trabalho e acompanha o andamento pelo
próprio DSH.

Em vez de copiar contexto entre chats, cada agente continua na sua sessão, com
a história e o workspace dele. O fluxo só liga essas sessões, define papéis e
permite que elas se peçam coisas — sem criar um novo orquestrador por fora.

> Documentação em inglês: [docs/DETAIL.en.md](docs/DETAIL.en.md) ·
> [Documentação em chinês](docs/DETAIL.zh.md)
>
> English README: [README.md](README.md)

## A ideia

- Um **fluxo** é um time de contatos. Cada contato é uma sessão real do DSH.
- O plugin injeta no contexto de cada sessão o objetivo do fluxo e as
  ferramentas para falar com os outros contatos.
- Os agentes podem **perguntar, avisar e pedir ações** uns aos outros. Quem
  recebe responde na própria sessão; quem perguntou pode esperar a resposta.
- O **Grupo** é uma sala visual do fluxo: mostra quem está fazendo o quê, sem
  ser mais um modelo. As mensagens continuam acontecendo nas sessões reais.
- O **chat do contato** é a visão do usuário sobre uma sessão: abas por sessão,
  não lidas, aviso de resposta, fila e origem de cada mensagem.
- A **criação com IA** monta uma proposta de fluxo a partir de um objetivo e das
  sessões que já existem; nada é salvo nem criado sem revisão.

### O que dá para fazer

- Fluxos com contatos, papéis, instruções e apelidos por sessão.
- Mesma sessão em mais de um fluxo, com fluxo ativo por sessão.
- Chat do contato com abas roláveis por sessão, status, não lidas, aviso
  “Resposta em …”, sessão na prévia do contato e fila como “Na fila (N)”.
- Grupo virtual com status dos contatos, aprovações pendentes e feed curto.
- Ferramentas de fluxo nos agentes: `session_flow_ask`, `session_flow_send`,
  `session_flow_action` e `session_flow_status`.
- Pedidos de ação com confirmação do usuário; a sessão de destino continua
  usando as aprovações nativas do DSH.
- Geração de fluxo com IA a partir de sessões existentes.
- **Notificações no celular** (opcionais) pela PWA: permissões do DSH,
  autorizações do Session flows e respostas de contatos a mensagens que você
  enviou pelo app — com controle por categoria e por fluxo.

## Tecnologias

| Camada | O que usa |
|---|---|
| Runtime | DeepSeek Harness `0.3.0-rc.2` e `0.4.0-rc.2` |
| Plugin | Cordis (host) + DSH Web client |
| Backend | JavaScript ESM em Node.js, APIs de sessões/agentes/workspaces do DSH, SSE |
| UI | Plugin de cliente Web do DSH, React e CSS |
| Dados | Fluxos em JSON na pasta do perfil; estado de atividade/pedidos/push em `.state` |
| Acesso remoto (opcional) | DSH Web, Tailscale Serve/MagicDNS e pareamento por Remote connection |
| Notificações (opcional) | Web Push com [`web-push`](https://github.com/web-push-libs/web-push); chaves VAPID geradas para o perfil |
| Automação no Windows (opcional) | PowerShell + wrappers `.cmd` |

A única dependência npm de terceiros em runtime é o `web-push`, usado pelas
notificações opcionais no celular. Rode `npm install` na pasta do plugin depois
de clonar ou atualizar. A IA de geração de fluxo usa o modelo configurado no
DSH; os agentes continuam usando o modelo de cada sessão.

## Instalação

Requisitos: DeepSeek Harness `0.3.0-rc.2` ou `0.4.0-rc.2`. O plugin mantém a
compatibilidade do diretório do workspace para as duas linhas.
O host DSH Web precisa rodar em uma versão de Node aceita pelo DSH instalado.
No DSH `0.4.0-rc.2`, `engines.node` é `^24.22.3 || >=26.13.1`. Um Node fora da
faixa pode fazer `npx @deepseek-ai/dsh web` falhar ao resolver o pacote.

```bash
git clone https://github.com/tiagobandeira/dsh-session-flows.git
cd dsh-session-flows
npm install
```

No DSH, abra **Plugins → Add plugin**, aponte para a pasta deste repositório,
habilite o plugin e procure **Fluxos** na barra lateral.

O pacote ainda não está publicado no npm; a instalação é pelo clone/local.

Instalar ou habilitar o plugin não inicia, substitui nem envolve o host do DSH.
Habilitá-lo em um perfil DSH Web em execução acrescenta o painel Fluxos e a rota
PWA `/session-flows-app/` ao mesmo host; a interface normal do DSH Web continua
funcionando. A ação explícita **Ativar dispositivo remoto**, descrita abaixo, só
substitui um host local-only depois da confirmação do usuário.

Use **Fluxos → Abrir PWA** para ver o link, o QR para o celular e o status do
proxy local (Android). O QR só abre a rota da PWA; não tem token de login e não
substitui o pareamento do DSH. Se você já publica o DSH Web (Tailscale ou um
proxy reverso), não precisa do script mobile: o mesmo botão funciona nesse
host. Se você usa normalmente o DSH Desktop, é necessário um host Web separado
para o celular; o helper opcional do Windows no
**[tutorial de Web e mobile](docs/WEB-MOBILE.pt.md)** sobe esse host e fecha o
Desktop, porque Desktop e Web não devem operar as mesmas sessões ao mesmo
tempo. Se seus fluxos ficarem em outra pasta, ajuste `flowsDir` na configuração
do plugin.
No DSH Desktop, **Abrir PWA** fica desabilitado com a mensagem de que só
funciona na versão Web do DSH.
Se este host DSH Web foi iniciado só em loopback, use **Ativar dispositivo
remoto** no mesmo painel. Com o Tailscale conectado, o Windows substitui o host
atual por uma nova instância HTTPS depois da confirmação, abre a nova janela
HTTPS e desconecta a aba antiga. Se o Tailscale não estiver instalado ou
conectado, o diálogo avisa e leva ao tutorial sem reiniciar nada. No Linux/macOS
o diálogo mostra os comandos. Você não precisa abrir a pasta do plugin nem
rodar `start-mobile`; essa ação é separada da instalação do plugin.
O caminho HTTPS também exige **HTTPS Certificates** ativado no admin do Tailscale
(DNS); sem isso o Serve falha e o host atual continua rodando.
A ação aparece quando o painel é aberto no endereço de loopback (por exemplo
`http://127.0.0.1:3080`); ela fica intencionalmente oculta numa página acessada
remotamente. No host HTTPS remoto, o painel oferece **Desativar dispositivo
remoto**; ao confirmar, ele encerra esse host e o Tailscale Serve continua
configurado.
No diálogo de confirmação, **Não perguntar novamente** guarda a escolha neste
navegador: as ativações seguintes pulam o aviso quando o Tailscale está pronto.
**Criar atalho no Desktop** (Windows) cria um atalho que inicia o host HTTPS
direto com o mesmo perfil; o Tailscale Serve precisa continuar configurado, e o
host local deve estar fechado antes de usar o atalho. Limpar os dados do site no
navegador restaura o aviso.
A PWA autônoma do Session flows pode ser usada no navegador por HTTP na tailnet;
instalar e usar offline continuam exigindo HTTPS (ou localhost). O uso local não
precisa de Tailscale.

## Uso rápido

1. Crie um fluxo e adicione contatos. Cada contato aponta para uma sessão real.
2. Ajuste papel, apelido e instruções; salve.
3. Ative o fluxo. Cada sessão passa a receber o prompt do fluxo e as ferramentas.
4. Abra um contato no chat do plugin ou clique em um contato/mensagem no Grupo.
5. Use o chat, ou peça ao agente para chamar outro contato. Ações pedidas por
   agentes aparecem para sua confirmação no painel.

Detalhes de cada recurso: **[DETAIL.pt.md](docs/DETAIL.pt.md)**.

## Web e mobile

O plugin é voltado ao cliente Web do DSH. Os scripts em
**[scripts/windows](scripts/windows/)** são um helper opcional do Windows para
quem usa primeiro o Desktop: eles sobem o host Web (usando o DSH Desktop
instalado), configuram Tailscale Serve e ajudam a abrir a interface no celular.

Nenhum script é necessário para a interface padrão do DSH Web nem para um host
DSH Web que já esteja público. O guia explica o que cada um faz, os comandos
manuais para outros sistemas e como usar a conta DeepSeek e o pareamento do DSH
com segurança:
**[docs/WEB-MOBILE.pt.md](docs/WEB-MOBILE.pt.md)**.
Se você já está usando o DSH Web, não rode `start-mobile`; o trabalho dele é
subir um host Web separado no cenário “Desktop primeiro”. Use **Abrir PWA** no
plugin. O `restart-mobile` reinicia esse host de propósito e interrompe as
sessões Web atuais.

A **PWA do Session flows** é um companheiro mobile-first servido pelo plugin em
`/session-flows-app/`. Ela também abre no navegador do PC, mas o layout continua
sendo o mobile; um layout específico para PC fica para depois.

No celular, a PWA pode ativar **notificações** em
**Configurações → Notificações**: permissões do DSH, autorizações do Session
flows e respostas concluídas de contatos a mensagens enviadas pela PWA. Exige
HTTPS e um host ligado e desperto; o alvo principal é o Google Chrome no
Android, e iPhone/iPad exige iOS 16.4+ e instalação na Tela de Início. Os avisos
mostram só o tipo, o contato e o fluxo — sem conteúdo das mensagens nem
argumentos de ferramentas — e som, vibração e cor seguem as configurações do
celular. Veja o
[tutorial Web e mobile](docs/WEB-MOBILE.pt.md#notificações-push-no-celular-opcional).

## Segurança

- O plugin não aprova ações por conta própria: um `session_flow_action` precisa
  da sua confirmação no painel, e a sessão de destino ainda pode pedir a
  aprovação nativa do DSH.
- Ações que alteram o workspace continuam sujeitas às ferramentas e permissões
  do próprio DSH.
- A IA de fluxo só propõe contatos a partir de sessões existentes; ela não cria
  sessões nem salva o fluxo sem sua revisão.
- O Grupo é uma visualização; não existe um modelo escondido lendo ou resumindo
  as conversas.
- Credenciais, modelos e arquivos de fluxo pertencem ao seu perfil DSH. Nada
  disso é incluído neste repositório.
- As assinaturas de push e as preferências por aparelho ficam em
  `<flowsDir>/.state/push.json` (permissão só para o dono) no host. O host só
  aceita endpoints de serviços de push de navegador e envia avisos genéricos;
  texto de mensagens e argumentos de ferramentas nunca são incluídos. O aviso é
  suprimido no aparelho que já está vendo a tela correspondente.

Para acesso remoto, prefira **Tailscale Serve** (dentro da sua tailnet) e o
pareamento por **Settings → Remote connection** do DSH; não use Funnel, port
forwarding nem exponha o host Web à internet. O tutorial traz o checklist
completo.

## Limites atuais

- O Grupo é visão geral: ainda não permite escolher membros nem responder por
  ele. Clique em uma mensagem abre a conversa de origem.
- A criação com IA exige sessões existentes; o plugin não cria sessões novas.
- O plugin é de cliente Web; não é uma tela nativa do Desktop.
- Suporta DSH `0.3.0-rc.2` e `0.4.0-rc.2`; versões novas do DSH podem mudar APIs
  usadas pelo plugin. Veja o
  [guia de compatibilidade com o DSH](docs/DSH-COMPATIBILITY.pt.md) para as
  superfícies revisadas e o checklist de lançamento.
- O Grupo evita conteúdo longo e markdown; a conversa completa fica no chat do
  contato.
- As notificações no celular exigem HTTPS na origem da PWA e um host ligado e
  desperto. A v1 cobre permissões do DSH, autorizações do Session flows e
  respostas de contatos a mensagens iniciadas pela PWA; não inclui perguntas ao
  usuário, notificações personalizadas de agentes, histórico de notificações,
  horário de silêncio, aprovações nativas dentro da PWA nem sincronização de
  preferências entre aparelhos.

## Idiomas

A interface Web segue o locale do DSH e tem textos em português, inglês e
chinês. O prompt que o plugin injeta nos agentes, as descrições das ferramentas
e os cabeçalhos das mensagens de fluxo ainda estão em português; o gerador de
fluxo por IA segue o idioma do objetivo informado. Para usuários de outros
idiomas, isso pode influenciar o idioma ou o tom das respostas.

## Contribuindo

Projeto inicial, mantido por uma pessoa, sem CI. Issues são bem-vindas; PRs
diretos não são aceitos, a não ser que resolvam uma issue aceita. `main` guarda
a versão estável inicial e `dev` é a branch de integração do trabalho aceito.
Forks para uso pessoal ou empresarial são permitidos sob MIT. Leia
[CONTRIBUTING.md](CONTRIBUTING.md).

## Documentação

- [Detalhes em português](docs/DETAIL.pt.md)
- [Details in English](docs/DETAIL.en.md)
- [Documentação em chinês](docs/DETAIL.zh.md)
- [Como rodar o DSH Web e acessar pelo celular](docs/WEB-MOBILE.pt.md)
- [Compatibilidade com o DSH e checklist de revisão](docs/DSH-COMPATIBILITY.pt.md)
- [Changelog](CHANGELOG.md)

## Capturas

As capturas usam os fluxos de exemplo do desenvolvimento. A imagem do desktop
mostra o painel do plugin dentro do DSH. As imagens do celular mostram a PWA do
Session flows, um companheiro mobile-first; ela também abre no navegador do PC,
mas mantém o layout mobile. A interface da PWA está em português.

### Desktop

<img src="docs/images/session-flows-desktop.png" alt="Session flows no desktop: contatos, abas de sessão e conversa">

### Celular (PWA)

| Conversas | Chat do contato |
| --- | --- |
| <img src="docs/images/session-flows-mobile-contacts.jpg" width="280" alt="PWA do Session flows: lista de conversas no celular"> | <img src="docs/images/session-flows-mobile-chat.jpg" width="280" alt="PWA do Session flows: chat do contato no celular"> |

| Grupo | Explorar |
| --- | --- |
| <img src="docs/images/session-flows-mobile-group.jpg" width="280" alt="PWA do Session flows: atividade do grupo no celular"> | <img src="docs/images/session-flows-mobile-explore.jpg" width="280" alt="PWA do Session flows: modelos do Explorar no celular"> |

## Licença

MIT. Use, copie, modifique e distribua, inclusive em projetos pessoais ou
comerciais, mantendo o aviso de copyright e de permissão. Sem garantia:
veja [LICENSE](LICENSE).
