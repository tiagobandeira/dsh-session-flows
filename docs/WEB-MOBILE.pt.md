# Rodando o DSH Web e usando pelo celular

> English: [WEB-MOBILE.md](WEB-MOBILE.md)

Este guia é **opcional**. O plugin funciona em qualquer DSH Web; aqui está o
caminho testado no Windows com **Tailscale Serve** e o pareamento do DSH, que é
o jeito mais seguro de abrir a interface no celular sem expor sua máquina à
internet.

## Se você já usa DSH Web

Se você já roda DSH Web e consegue acessá-lo pelo celular por HTTPS, **não**
precisa do helper do Windows nem dos scripts deste guia. Instale o plugin no
perfil que já está rodando e abra o painel; use **Abrir PWA** para o link, o QR
para o celular e o status do proxy local (Android). A PWA é uma rota do host
existente (`/session-flows-app/`), não um servidor separado. O QR só abre essa
rota; não tem token de login e não substitui o fluxo oficial de pareamento do
DSH.

O helper abaixo é para o caso “Desktop primeiro”: você usa normalmente o DSH
Desktop e quer um host Web separado para o celular. Ele sobe esse host,
configura Tailscale Serve e precisa fechar o Desktop, porque Desktop e Web não
devem operar as mesmas sessões ao mesmo tempo. Instalar o plugin nunca exige
esse helper.
No DSH Desktop, **Abrir PWA** fica desabilitado e informa que só funciona na
versão Web.
Não rode `start-mobile` enquanto você já estiver usando o DSH Web. Ele não é um
botão de ativar mobile no host atual: ele sobe um host Web separado. Se já
existe um processo do DeepSeek Harness rodando, o helper se recusa a iniciar.
Use **Abrir PWA** para um host já público, ou **Ativar dispositivo remoto** para
fazer o handoff de um host local-only. Apenas o `restart-mobile` reinicia
intencionalmente o host Web atual, e isso interrompe as sessões Web dele.

### Ativando o acesso remoto a partir de um host Web local

Se o host DSH Web foi iniciado só em loopback, abra **Ativar dispositivo
remoto** no plugin. A ação primeiro verifica o Tailscale. Se o Tailscale não
estiver instalado, não estiver conectado ou o MagicDNS não estiver disponível, o
diálogo avisa e aponta para este tutorial; o host atual não é reiniciado.

Se o Tailscale estiver pronto, o diálogo avisa que o host atual será
substituído. Depois da confirmação, o Windows executa o helper, configura o
Tailscale Serve (com UAC), para o host atual e inicia um novo host DSH Web com
`--public-url` e `--trusted-host`. O DSH abre a nova janela HTTPS e a aba antiga
desconecta. O helper funciona para um host iniciado tanto pelo DSH Desktop
quanto via npm/Node, porque reutiliza o comando de inicialização atual. No
Linux/macOS o diálogo mostra os comandos para executar em vez de rodá-los
automaticamente. Instalar o plugin continua não iniciando nem reiniciando o
host.
A ação aparece somente quando o painel é aberto no endereço de loopback; ela
fica intencionalmente oculta numa página acessada remotamente, para o host não
ser reiniciado a partir do celular.
No aviso, **Não perguntar novamente** lembra a escolha neste navegador, então os
cliques seguintes pulam o aviso quando o Tailscale está pronto. **Criar atalho
no Desktop** (Windows) cria um atalho que inicia o host HTTPS direto com o mesmo
perfil; o Tailscale Serve precisa continuar configurado, e o host local deve
estar fechado antes de usá-lo. Limpar os dados do site restaura o aviso.

## O que você precisa

- DeepSeek Harness `0.3.0-rc.2` ou `0.4.0-rc.2` (a instalação Desktop no Windows
  só é usada pelo helper opcional).
- Tailscale instalado e conectado no PC, com MagicDNS.
- O plugin instalado no perfil `web` (se você usa o Web para o celular, não é o
  mesmo perfil do Desktop).
- Conta DeepSeek conectada no DSH, com um modelo da rota da conta selecionado
  nas sessões dos agentes.

Os scripts em [`scripts/windows`](../scripts/windows/) são um atalho para
Windows. Em Linux/macOS, use os comandos manuais ao final.

## Segurança: duas camadas diferentes

Não confunda estas duas coisas:

1. **Conta DeepSeek** — autentica o uso dos modelos e da IA. No DSH, entre na
   conta e escolha um modelo da rota `deepseek-account`. Evite a rota
   `deepseek-official` sem API key; ela falha com `MISSING_CREDENTIAL`.
2. **Pareamento do DSH** — autoriza seu navegador/celular a abrir o host Web. No
   Web, abra **Settings → Remote connection** e gere o QR code ou aprove o
   pedido de pareamento. O celular entra por esse pareamento.

O Tailscale Serve só publica o host dentro da sua tailnet. Não use Tailscale
Funnel, não faça port forwarding e não abra a porta do DSH no roteador.

## Início rápido no Windows

1. Instale o plugin no perfil `web` (**Plugins → Add plugin** apontando para a
   pasta do repositório).
2. Feche o DeepSeek Harness Desktop por completo, inclusive o ícone na bandeja.
   Desktop e host Web não devem operar as mesmas sessões ao mesmo tempo.
3. Conecte o Tailscale no PC.
4. Rode [`scripts/windows/start-mobile.cmd`](../scripts/windows/start-mobile.cmd).
   Ele:
   - sobe o host Web com `--profile web` em `127.0.0.1:3080`;
   - configura `tailscale serve --bg --yes http://127.0.0.1:3098` (proxy de
     borda que normaliza a navegação `Sec-Fetch-Site` do PWA Android, via UAC);
   - descobre o nome MagicDNS e passa `--public-url` e `--trusted-host`;
   - imprime as URLs do DSH Web e do PWA Session flows e o comando para parar.
5. No PC, abra a URL tokenizada que o terminal imprimiu. No Web, abra
   **Settings → Remote connection** e crie o QR code do seu celular. No painel
   **Fluxos**, **Abrir PWA** mostra o link da PWA, o QR da PWA para o celular e
   o status do proxy local (Android). O QR da PWA é só um atalho para
   `/session-flows-app/`; ele não substitui o QR de pareamento.
6. No celular, abra `https://<máquina>.<tailnet>.ts.net/`, faça o pareamento e
   abra **Fluxos** na barra lateral.
   Ou escaneie o QR de **Abrir PWA** no plugin; ele abre
   `/session-flows-app/` diretamente. Se o celular ainda não estiver pareado,
   faça o pareamento dentro da PWA.
   Para o **app Session flows no Android**, instale a partir da rota pública no
   origin padrão: `https://<máquina>.<tailnet>.ts.net/session-flows-app/`.
   Sem login, a raiz `/` é a página de login do DSH, não o PWA; a rota registra
   o service worker e mostra o card "Aplicativo" antes do pareamento. O DSH Web
   continua no root com o PWA dele.
   Pareie dentro do app instalado (aprove em **Settings → Remote connection →
   Pairing requests** no PC).
7. Para parar, rode
   [`scripts/windows/stop-mobile.cmd`](../scripts/windows/stop-mobile.cmd).
   Para reiniciar, `restart-mobile.cmd`.

O script usa `start-mobile.ps1` e `tailscale-serve.ps1` na mesma pasta; mantenha
os arquivos juntos.

### Modo LAN e HTTP

- `start-mobile.cmd -AllowLan` escuta em HTTP na rede local. Use só em rede
  confiável.
- `start-mobile.cmd -NoHttps` tenta o fallback HTTP pelo IP do Tailscale. O
  tráfego continua criptografado pelo Tailscale, mas a instalação completa do
  PWA precisa de HTTPS.
- O caminho recomendado é o padrão: Tailscale Serve + HTTPS + pareamento.

## O que o script faz por baixo

O host Web precisa escutar apenas no loopback e ser publicado pelo Tailscale:

```powershell
tailscale serve --bg --yes http://127.0.0.1:3098
tailscale status --json
```

O nome retornado em `Self.DNSName` é o host MagicDNS. O host Web é iniciado com
os flags equivalentes a:

```text
--profile web --host 127.0.0.1 --port 3080
--public-url https://<máquina>.<tailnet>.ts.net/
--trusted-host <máquina>.<tailnet>.ts.net
```

O `start-mobile.ps1` encontra a instalação Desktop, usa o `bin.js` do DSH com
`ELECTRON_RUN_AS_NODE=1` e faz essa sequência. Em Linux/macOS, use o comando de
host Web da sua instalação do DSH com os mesmos flags e rode o `tailscale serve`
manualmente.

## Conta, modelos e agentes

- Faça login na conta DeepSeek no DSH (Models/Account) e escolha o modelo da
  conta nas sessões que serão usadas pelos agentes.
- A geração de fluxo com IA usa o modelo configurado no DSH e cai para a rota
  `deepseek-account` se a padrão não tiver credencial; isso **não** troca o
  modelo das sessões dos agentes.
- Se aparecer `MISSING_CREDENTIAL: no API key for provider route
  "deepseek-official"`, troque o modelo da sessão para uma rota com conta
  autenticada ou configure `DEEPSEEK_API_KEY` no DSH. A chave não vai para este
  repositório.

## Segurança no dia a dia

- Use o pareamento por **Remote connection**; não compartilhe a URL tokenizada
  do terminal.
- Deixe o Tailscale Serve restrito aos seus dispositivos; não use Funnel.
- Não rode o Desktop e o host Web ao mesmo tempo contra as mesmas sessões.
- Fluxos, `.state`, credenciais e `.tailscale-serve.json` ficam no perfil do
  usuário. Não commite isso.
- Pedidos de ação feitos por agentes passam pela sua confirmação no painel; a
  sessão de destino ainda pode pedir aprovação nativa do DSH.
- Feche a sessão/o host Web quando não estiver usando, especialmente em
  máquinas compartilhadas.

## Problemas comuns

| Sintoma | O que verificar |
|---|---|
| “Tailscale is not connected” | Conecte o cliente Tailscale no PC e tente de novo. |
| Porta em uso | Rode `stop-mobile.cmd` antes; o script informa o PID. |
| “Close DeepSeek Harness completely” | Feche o Desktop e o ícone na bandeja. |
| QR não funciona | Abra o Web no PC, entre em **Settings → Remote connection** e gere/aprove o pareamento. |
| “Ativar dispositivo remoto” diz que o Tailscale está ausente/desconectado | Instale e conecte o Tailscale no PC e no celular, confirme o MagicDNS e tente novamente. O host atual não foi reiniciado. |
| A aba local desconecta depois de ativar o dispositivo remoto | Esperado: a ação substitui o host por uma nova instância HTTPS. Use a nova janela que abrir. |
| PWA não instala | O PWA precisa de HTTPS; use o caminho Tailscale Serve, não `-NoHttps`/`-AllowLan`. |
| App instalado abre a raiz/Forbidden | Instale pela rota `/session-flows-app/`; o DSH Web na raiz é outro PWA. Confirme o edge proxy 3098 em 443. |
| App instalado no Android dá 403 mesmo no 443 | O DSH rejeita navegação com `Sec-Fetch-Site: cross-site`; o `start-mobile` precisa do edge proxy 3098 em 443 e o Host precisa recarregar o plugin. |
| App instalado não mantém a sessão | Pareie dentro do app; cookies do navegador e do app instalado são separados. |
| Modelo falha com credencial | Selecione uma rota da conta DeepSeek ou configure a API key no DSH. |
| O plugin não aparece | Confirme que ele foi instalado no perfil `web` e habilitado; abra **Fluxos**. |
