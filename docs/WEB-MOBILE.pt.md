# Rodando o DSH Web e usando pelo celular

> English: [WEB-MOBILE.md](WEB-MOBILE.md)

Este guia é **opcional**. O plugin funciona em qualquer DSH Web; aqui está o
caminho testado no Windows com **Tailscale Serve** e o pareamento do DSH, que é
o jeito mais seguro de abrir a interface no celular sem expor sua máquina à
internet.

## Modos de acesso

| Modo | Como abrir | Tailscale/HTTPS | PWA do Session flows |
| --- | --- | --- | --- |
| Local no PC | `npx @deepseek-ai/dsh web` → `http://127.0.0.1:3080` | Tailscale não é necessário | Instalável no PC |
| HTTP pela tailnet | `npx @deepseek-ai/dsh web --host <IP-do-Tailscale>` → `http://<IP>:3080` | Tailscale conectado; sem Serve/HTTPS | Use no navegador; instalar e usar offline exigem HTTPS |
| HTTPS pelo Tailscale | **Ativar dispositivo remoto** ou `start-mobile` | Serve + HTTPS Certificates | Instalável |

O plugin e as mensagens entre os agentes rodam dentro do host DSH; o Tailscale só
publica esse host para outros dispositivos. O uso só no PC não precisa de
Tailscale. A rota `/session-flows-app/` pode ser aberta no navegador em qualquer
um dos modos; instalar como app (service worker/offline) exige HTTPS ou
localhost. A tabela resume os caminhos; os detalhes estão abaixo.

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
O caminho HTTPS exige **HTTPS Certificates** no admin do Tailscale; sem isso o
Serve falha e o host atual continua rodando (veja a seção abaixo). A primeira
janela HTTPS pode abrir antes de o cliente carregar; se aparecer incompleta,
recarregue uma vez.
A ação aparece somente quando o painel é aberto no endereço de loopback; ela
fica intencionalmente oculta numa página acessada remotamente, para o host não
ser reiniciado a partir do celular.
No aviso, **Não perguntar novamente** lembra a escolha neste navegador, então os
cliques seguintes pulam o aviso quando o Tailscale está pronto. **Criar atalho
no Desktop** (Windows) cria um atalho que inicia o host HTTPS direto com o mesmo
perfil; o Tailscale Serve precisa continuar configurado, e o host local deve
estar fechado antes de usá-lo. Limpar os dados do site restaura o aviso.

### Desativar o dispositivo remoto

Quando o host HTTPS remoto está ativo, **Ativar dispositivo remoto** fica oculto
e o painel oferece **Desativar dispositivo remoto**. Ao confirmar, esse host DSH
Web é encerrado; a aba atual e os dispositivos conectados perdem o acesso. O
Tailscale Serve continua configurado, mas sem host atrás. Para usar o DSH
localmente de novo, inicie o host local (por exemplo, `npx @deepseek-ai/dsh web`).
O botão aparece no host remoto HTTPS iniciado por esse fluxo (inclusive pelo
atalho do Desktop).

## Notificações push no celular (opcional)

A PWA pode avisar o celular quando o host emite um destes eventos:

- **Permissão do DSH necessária** — uma ferramenta pede sua permissão. Ao tocar,
  o aviso abre o DSH Web.
- **Autorização do Session flows pendente** — um agente pede para agir por meio
  de outro contato. Ao tocar, abre **Aprovações**.
- **Resposta de contato concluída** — resposta a uma mensagem que você enviou
  pela PWA. Ao tocar, abre aquela conversa.

Para ativar:

1. Atualize o plugin e rode `npm install` na pasta do plugin uma vez (isso
   instala o `web-push`). Reinicie o host DSH Web para carregar o novo código do
   host; instalar ou habilitar o plugin não reinicia o host sozinho.
2. Abra a PWA por **HTTPS** (necessário para service worker e Web Push) e pareie
   este aparelho, se preciso.
3. Abra **Configurações → Notificações**, ligue **Notificações neste aparelho**
   e permita notificações no pedido do navegador/Android.
4. Use **Enviar notificação de teste** e ajuste as três categorias e os
   interruptores por fluxo. A primeira ativação mostra uma mensagem única
   **Notificações ativadas** com **Escolher fluxos** / **Agora não**; os fluxos
   também podem ser silenciados pelo sino no drawer, e o fluxo atual mostra
   **silenciado** no cabeçalho do app.

Silenciar um fluxo desliga todas as três categorias daquele fluxo, incluindo
permissões do DSH e autorizações do Session flows. As preferências ficam no
host por aparelho; desligar as notificações mantém a assinatura do navegador e
as preferências para religar depois.

Comportamento e limites:

- **Alvo principal: Google Chrome no Android.** No iPhone/iPad, o Web Push exige
  iOS 16.4 ou mais novo e a PWA adicionada à Tela de Início; abra pelo novo
  ícone e siga as instruções em **Notificações**. O caminho de iOS existe, mas
  não foi testado em aparelho nesta versão.
- As notificações são geradas pelo **host**: mantenha o host DSH Web rodando e o
  PC desperto. Com o host parado, não há eventos nem avisos.
- O aviso mostra só o **tipo, o contato/agente e o fluxo**. Conteúdo das
  mensagens, prompts e argumentos de ferramentas não são incluídos.
- O host suprime o aviso no aparelho que já está vendo a tela correspondente (a
  conversa, a aba Aprovações daquele fluxo, ou a aba Aprovações quando uma
  permissão do DSH pertence àquele fluxo).
- Som, vibração e cor seguem as configurações do celular/sistema/navegador. O
  modo silencioso e o Não perturbe podem suprimi-los; o DeepSeek e o Session
  flows não conseguem forçar cor de destaque nem vibração no modo silencioso.
- A entrega é de melhor esforço: celular dormindo, otimização de bateria ou
  permissão do sistema ausente podem atrasar ou descartar avisos. Se o serviço de
  push rejeitar uma assinatura como expirada, o host a remove; a PWA passa a
  mostrar o aparelho como desligado até as notificações serem ativadas de novo.
- As configurações são por aparelho e não são sincronizadas entre aparelhos. A
  v1 não inclui perguntas ao usuário, notificações personalizadas de agentes,
  histórico de notificações, horário de silêncio nem aprovações nativas dentro
  da PWA.

## O que você precisa

- DeepSeek Harness `0.3.0-rc.2` ou `0.4.0-rc.2` (a instalação Desktop no Windows
  só é usada pelo helper opcional).
- Para acesso remoto: Tailscale instalado e conectado no PC e no celular, com
  MagicDNS.
- Para o caminho HTTPS do plugin e para instalar a PWA no celular:
  **HTTPS Certificates** ativado no admin do Tailscale (DNS).
- O plugin instalado no perfil `web` (se você usa o Web para o celular, não é o
  mesmo perfil do Desktop).
- Conta DeepSeek conectada no DSH, com um modelo da rota da conta selecionado
  nas sessões dos agentes.
- Para o modo local no PC, Tailscale e HTTPS não são necessários.

O host DSH Web usa a versão de Node exigida pelo DSH instalado. No DSH
`0.4.0-rc.2`, o `engines.node` é `^24.22.3 || >=26.13.1`.

Os scripts em [`scripts/windows`](../scripts/windows/) são um atalho para
Windows. Em Linux/macOS, use os comandos manuais ao final.

## Habilitar HTTPS no Tailscale

O botão **Ativar dispositivo remoto** (e o caminho HTTPS do helper) usa
**Tailscale Serve**. O tailnet precisa ter **HTTPS Certificates** ativado:

1. Abra o admin console do Tailscale. No Windows, clique com o botão direito no
   ícone do Tailscale na bandeja, abra o perfil/conta e escolha o admin console;
   também é possível abrir o admin do Tailscale pelo navegador.
2. Entre na sua conta e vá em **DNS → HTTPS Certificates**.
3. Ative a opção e aguarde alguns segundos.

Sem essa opção, o comando `tailscale serve` falha, o botão mostra erro e o host
atual continua rodando. O `start-mobile` pode cair para HTTP pela tailnet, mas a
instalação da PWA continua exigindo HTTPS. Veja a documentação oficial
[Enabling HTTPS](https://tailscale.com/docs/how-to/set-up-https-certificates).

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
3. Conecte o Tailscale no PC. Para o caminho HTTPS, ative HTTPS Certificates no
   admin (veja acima); sem isso o `start-mobile` pode cair para HTTP pela tailnet.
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
   O host aberto por **Ativar dispositivo remoto** também pode ser encerrado
   pelo botão **Desativar dispositivo remoto** no painel HTTPS.

O script usa `start-mobile.ps1` e `tailscale-serve.ps1` na mesma pasta; mantenha
os arquivos juntos.

### Modos HTTP (sem TLS)

- `start-mobile.cmd -AllowLan` escuta em HTTP na rede local. Use só em rede
  confiável.
- `start-mobile.cmd -NoHttps` usa HTTP pelo IP do Tailscale. O tráfego continua
  criptografado pelo Tailscale, mas não há TLS entre o navegador e o DSH.
- Para um host iniciado manualmente com `npx`, use o IP da tailnet como endereço
  de escuta:

  ```powershell
  tailscale ip -4
  npx @deepseek-ai/dsh web --host <IP-do-Tailscale> --port 3080
  ```

  Abra `http://<IP-do-Tailscale>:3080` no PC e no celular conectado à mesma
  tailnet. O DSH, o painel e a rota `/session-flows-app/` funcionam no navegador.
  Instalar a PWA, usar service worker e usar offline continuam exigindo HTTPS
  (ou localhost).
- **Ativar dispositivo remoto** não se aplica a esse host; ele é o handoff de um
  host localhost para HTTPS. No host HTTPS remoto, use **Desativar dispositivo
  remoto** para encerrá-lo.
- O tráfego continua dentro da tailnet; não use Tailscale Funnel nem exponha
  essa porta fora dela. O caminho recomendado para instalar a PWA no celular
  continua sendo o padrão: Tailscale Serve + HTTPS + pareamento.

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
| Porta em uso | Pare o host atual: use **Desativar dispositivo remoto** no painel HTTPS ou rode `stop-mobile.cmd` antes; o script informa o PID. |
| “Close DeepSeek Harness completely” | Feche o Desktop e o ícone na bandeja. |
| QR não funciona | Abra o Web no PC, entre em **Settings → Remote connection** e gere/aprove o pareamento. |
| “Ativar dispositivo remoto” diz que o Tailscale está ausente/desconectado | Instale e conecte o Tailscale no PC e no celular, confirme o MagicDNS e tente novamente. O host atual não foi reiniciado. |
| “Ativar dispositivo remoto” não aparece | Esperado fora do loopback, inclusive no PWA e no host HTTPS remoto. No host remoto use **Desativar dispositivo remoto**; para ativar, volte a um host local em 127.0.0.1. |
| “Não foi possível configurar o Tailscale Serve” | Confirme o Tailscale conectado, o MagicDNS e **HTTPS Certificates** ativado no admin (DNS), e aceite o UAC. O host atual continua rodando. |
| A aba local desconecta depois de ativar o dispositivo remoto | Esperado: a ação substitui o host por uma nova instância HTTPS. Use a nova janela que abrir. |
| A nova janela HTTPS abre incompleta | Recarregue uma vez; o cliente pode abrir antes de os módulos terminarem de carregar. |
| O host remoto não tem terminal | Use **Desativar dispositivo remoto** no painel HTTPS, ou `stop-mobile.cmd`/encerre o processo na porta 3080. |
| PWA não instala em HTTP pela tailnet | Instalação, service worker e offline exigem HTTPS (ou localhost). O DSH, o painel e a PWA aberta no navegador funcionam nesse modo. |
| PWA não instala | Precisa de HTTPS; use o caminho Tailscale Serve/HTTPS, não `-NoHttps`/`-AllowLan`. |
| App instalado abre a raiz/Forbidden | Instale pela rota `/session-flows-app/`; o DSH Web na raiz é outro PWA. Confirme o edge proxy 3098 em 443. |
| App instalado no Android dá 403 mesmo no 443 | O DSH rejeita navegação com `Sec-Fetch-Site: cross-site`. Atualize o plugin, reinicie o host DSH Web e confirme que o Tailscale Serve em 443 aponta para o edge proxy 3098. |
| Refresh dentro da PWA instalada mostra Forbidden | Uma navegação reenviada pelo service worker usa `Sec-Fetch-Dest: empty` e pode manter `Sec-Fetch-Site: cross-site`, forma que proxies antigos não normalizavam. Atualize o plugin e reinicie o host DSH Web; depois recarregue a PWA uma vez para instalar o service worker v8. Se o app ficar preso na página 403, limpe o cache do Chrome no Android uma vez (cookies/pareamento são mantidos). |
| App instalado não mantém a sessão | Pareie dentro do app; cookies do navegador e do app instalado são separados. |
| Modelo falha com credencial | Selecione uma rota da conta DeepSeek ou configure a API key no DSH. |
| O plugin não aparece | Confirme que ele foi instalado no perfil `web` e habilitado; abra **Fluxos**. |
