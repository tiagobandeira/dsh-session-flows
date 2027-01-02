# Compatibilidade com o DSH

O Session flows usa APIs do DeepSeek Harness (DSH) tanto no plugin de Host
quanto no cliente Web. O DSH muda rápido, então este documento registra:

- as versões do DSH declaradas e testadas;
- as superfícies do DSH das quais o plugin depende;
- o roteiro de revisão para quando o DSH lançar uma versão nova.

Versão em inglês: [DSH-COMPATIBILITY.md](DSH-COMPATIBILITY.md).

## Versões suportadas

O manifesto declara:

```json
{
  "engines": {
    "dsh": "^0.3.0-rc.2 || ^0.4.0-rc.2"
  }
}
```

| Linha do DSH | API do diretório do workspace | Situação |
| --- | --- | --- |
| `0.3.0-rc.2` | `Workspace.path` | Suportada diretamente; testes de compatibilidade e smoke test ao vivo |
| `0.4.0-rc.2` | `workspaceRegistry.environments.mainDirectory(defaultEnvironmentId)` | Suportada diretamente; API conferida no pacote `dsh-workspace` instalado, testes de compatibilidade e smoke test ao vivo |

A faixa declarada aceita versões posteriores das linhas `0.3` e `0.4`. Uma
versão só é registrada como revisada para um lançamento específico do DSH no
histórico abaixo. Linhas novas de versão menor ou maior do DSH exigem uma nova
avaliação.

## Última revisão

- **Data:** 2027-01-01
- **DSH alvo:** `0.4.0-rc.2`
- **Instalação conferida:** o pacote `@deepseek-ai/dsh` em execução informou
  `0.4.0-rc.2`; o contrato do serviço de workspace foi lido na mesma instalação.
- **Guias de upgrade revisados:** de `v0.4.0-alpha.1` até `v0.4.0-rc.2`.
- **Mudança relevante:** `v0.4.0-alpha.1/workspace-environment`. Ela removeu
  `Workspace.path` e passou o diretório para o ambiente padrão do workspace. O
  plugin foi atualizado com um helper de compatibilidade e testes.
- **Validação ao vivo:** hosts Web DSH `0.3.0-rc.2` e `0.4.0-rc.2` isolados
  (`DSH_HOME` temporário, outras portas) carregaram o bundle `0.2.0`. Nos dois,
  as rotas de fluxos, catálogo e PWA do plugin responderam; o catálogo devolveu
  o diretório do workspace de teste; e um fluxo apontando para esse diretório
  encontrou o workspace (a sonda informou `session-not-found` para a sessão
  ausente). O DSH 0.3 usou `Workspace.path`; o DSH 0.4 usou
  `environments.mainDirectory`.
- **Outros guias:** as demais entradas não mudaram uma superfície listada
  abaixo. Mudanças de timer, APIs novas de agente e mudanças de
  workspace-follow/UI não são usadas diretamente por este plugin.
- **Notificações push:** o notificador de push também lê os eventos de sessão
  `approval/asked`, `approval/decided`, `turn/start` e `turn/end`. O par de
  auditoria de aprovação foi confirmado nos pacotes instalados do DSH
  `0.4.0-rc.2` e no pacote publicado
  `@deepseek-ai/dsh-user-approval@0.3.0-rc.2`. A entrega Web Push em aparelho
  físico não é coberta pelos testes automatizados nem pelo host isolado.

## Superfícies do DSH usadas

Ao ler os guias de upgrade do DSH, trate como relevante qualquer mudança em um
item abaixo. Procure também pelos nomes dos símbolos antes e depois da mudança.

### Manifesto e composição do cliente

| Superfície | Onde o plugin usa |
| --- | --- |
| `engines.dsh` | `package.json` |
| `dsh.bundle.patch` | `package.json`, `cordis.patch.yml` |
| `dsh.client.platform` e `dsh.client.immediately` | `package.json` |
| `dsh.client.inject`: `@deepseek-ai/dsh-client-locale`, `@deepseek-ai/dsh-client-ui-layout`, `@deepseek-ai/dsh-client-ui-sidebar`, `@deepseek-ai/dsh-client-ui-workspace` | `package.json`, `client.js` |

### Serviços e callbacks do Host

| Superfície | Onde o plugin usa |
| --- | --- |
| Serviços injetados: `agents`, `connection`, `sessionController`, `sessionQuery`, `webServer`, `workspaceRegistry` | `index.js` (`export const inject`) |
| Serviços opcionais: `agentPresets`, `llm`, `agentDefaultModel` | `lib/flow-admin.js`, `lib/ai-flow.js`, `lib/explore.js` |
| `workspaceRegistry.list()`, `.get(id)` | `lib/workspace.js`, `lib/flow-admin.js` |
| `Workspace.id`, `.title`, `.sessionIds`, `.getSessionHeaders()` | `lib/flow-admin.js`, `lib/resolve.js`, `lib/targets.js`, `lib/explore.js` |
| `Workspace.defaultEnvironmentId`, `workspaceRegistry.environments.mainDirectory(id)` | `lib/workspace.js` |
| `Workspace.path` legado | Fallback de `lib/workspace.js` para o DSH 0.3 |
| `sessionController.list`, `.state`, `.events`, `.create`, `.rename`, `.prompt`, `.updateQueue` | `index.js`, `lib/conversation.js`, `lib/flow-admin.js`, `lib/flow-requests.js`, `lib/explore.js` |
| `sessionQuery.readTitleSnapshots(ids, signal)` | `index.js`, `lib/resolve.js`, `lib/flow-admin.js`, `lib/explore.js` |
| `agents.get(id)`, `agents.list()` | `index.js`, `lib/agent-tools.js`, `lib/prompts.js` |
| Status do agente, entrada pendente e campos de inbox lidos do estado da sessão/agente | `index.js`, `lib/conversation.js`, `lib/flow-requests.js` |
| `agent.ctx.systemPrompt.section({ name, order, text, interpolate, replacement, retirement })` | `lib/prompts.js` |
| `agent.ctx.tools.register(tool)` | `lib/agent-tools.js` |
| `connection.allowsRemoteAuthorities` | `index.js` |

### Eventos e payloads

| Superfície | Onde o plugin usa |
| --- | --- |
| `agent/created`, `agent/disposed` | `index.js` |
| `api-session/status` | `index.js` |
| `session/event` com `user/message`, `assistant/message`, `session/title`, `tool/call`, `tool/result`, `turn/start`, `turn/end`, `approval/asked`, `approval/decided` | `index.js`, `lib/flow-requests.js`, `lib/conversation.js`, `lib/push-notifier.js` |
| `agent/inbox/inserted`, `agent/inbox/claimed`, `agent/inbox/discarded` | `index.js` |

### Web Host e processo

| Superfície | Onde o plugin usa |
| --- | --- |
| `webServer.register({ kind: 'prefix', path, auth, handler })` | `index.js`; rotas do plugin `/api/session-flows` (`auth: 'required'`) e `/session-flows-app` (`auth: 'anonymous'`) |
| `webServer.getOrigin()` | `index.js`, `lib/remote-activation.js` |
| Upgrade de WebSocket no proxy de borda do PWA | `edge-proxy.js`; encaminha para o host do DSH |
| Argumentos do DSH Web preservados na ativação remota: porta, perfil, host, `--public-url`, `--trusted-host`, `--no-open` | `lib/remote-args.js`, `lib/remote-activation-runner.mjs`, `lib/remote-launcher.js` |
| Variáveis `DSH_HOME`, `DSH_PROFILE`, `DSH_PROFILE_DIR` | `lib/storage.js`, `index.js`, `lib/remote-launcher.js` |
| Variáveis `DSH_WEB_URL`, `DSH_INSTALL_DIR`, `DSH_NODE_EXECUTABLE`, `ELECTRON_RUN_AS_NODE` | `index.js`, `lib/remote-activation.js`, `lib/remote-activation-runner.mjs`, `lib/remote-launcher.js`, `scripts/windows/start-mobile.ps1` |

As rotas próprias `/api/session-flows`, o formato dos arquivos de fluxo, o build
do PWA e a variável própria `DSH_SESSION_FLOWS_EDGE_PORT` não são APIs do DSH.

### Extensões do cliente Web

| Superfície | Onde o plugin usa |
| --- | --- |
| `ctx.locale.register(namespace, locale, dictionary)` e `ctx.locale.bind(namespace)` | `client.js` |
| `ctx.slots.inject(name, callback)` e `ctx.slots.register(definition, component)` | `client.js` |
| Slots: `main`, `sidebar.panellist`, `sidebar.panellist.trailing` | `client.js` |
| `ctx.uiWorkspace.openSession(sessionId)` | `client.js` |
| Module loader do cliente Web e externals de React usados pelo bundle | `client.js` |

## Revisando uma versão nova do DSH

### Quando revisar

Revise quando o DSH publicar um release candidate ou uma versão estável, ou
antes de um lançamento do Session flows. É obrigatório revisar pelo menos uma
vez para cada linha menor do DSH antes de declarar suporte. Builds nightly e de
desenvolvimento não precisam de revisão, a não ser que um usuário relato uma
regressão.

A revisão é sobre as superfícies do DSH listadas acima, não sobre perseguir cada
lançamento do plugin. Uma versão do DSH sem guia de upgrade aplicável ainda
pode exigir um smoke test rápido antes de atualizar o registro de versão
suportada.

### Checklist

1. **Registre a versão alvo.** Leia a versão da instalação em execução
   (`DSH_INSTALL_DIR/package.json` e a versão de runtime do Host). Não use um
   lockfile nem uma cópia em `node_modules` do perfil para identificar a versão
   em execução.
2. **Liste os guias de upgrade aplicáveis.** Leia
   `<instalação do DSH>/docs/upgrade-guide/README.md`. Nesse índice, `v<T>`
   descreve as mudanças ao sair da versão `T`; ele não é a versão alvo. Junte as
   entradas entre a última versão revisada e a alvo.
3. **Leia só os guias que tocam as superfícies acima.** Cada guia informa o
   pacote, serviço, evento, slot, comando, configuração ou dado persistido que
   mudou. Se nenhum for aplicável, registre isso e rode o smoke test.
4. **Procure cada símbolo alterado no plugin.** Comece por `index.js`,
   `client.js`, `lib/`, `package.json`, `cordis.patch.yml` e `scripts/`.
   Confira os nomes antigos e novos; uma API removida pode ser lida
   indiretamente.
5. **Preserve as linhas suportadas quando possível.** O DSH 0.4 mudou o
   diretório do workspace. O plugin mantém um helper que prefere a API de
   ambiente e cai para `workspace.path`. Não apague o caminho de uma linha
   anterior sem uma quebra de compatibilidade deliberada.
6. **Atualize `engines.dsh` só depois de o código e os testes passarem.** Adicione
   a linha nova à união quando ela estiver realmente suportada. Use a versão alvo
   exata, incluindo o sufixo de pré-lançamento, como limite inferior daquela
   linha.
7. **Rode as verificações automáticas.**

   ```bash
   npm test
   ```

   Os testes de workspace usam os dois formatos, o do DSH 0.3 e o do 0.4.
8. **Faça um smoke test manual no host DSH Web.** Abra o Session flows; liste
   workspaces e sessões; crie ou edite um fluxo; abra o chat de um contato; crie
   uma sessão real do DSH se essa área mudou; confira a rota do PWA se o Web
   Host mudou. Não abra dois hosts sobre os mesmos dados do DSH ao mesmo tempo.
   Para a ativação remota, teste a partir de um host de loopback, porque a ação
   fica intencionalmente oculta numa página remota.
9. **Atualize o registro e a documentação do usuário.**
   - Adicione uma entrada ao `CHANGELOG.md`.
   - Atualize a tabela de versões suportadas e o registro da última revisão
     neste arquivo e na versão em inglês.
   - Atualize as referências de versão do DSH nos READMEs e no guia de
     Web/mobile quando o suporte mudar.
10. **Faça o commit da revisão.** Mantenha juntos a mudança de código, os
    testes, os guias e a entrada do changelog para que a próxima revisão veja o
    que foi conferido.

### Modelo para registrar a revisão

```text
DSH revisado: X.Y.Z
Guias revisados: ...
Superfícies do plugin afetadas: ...
Decisão: compatível / código atualizado / suporte removido
Testes: npm test + cenários manuais ...
```

## Limites

- Os testes automáticos são isolados do host do DSH. Eles exercitam os ramos de
  compatibilidade de workspace do plugin, não uma sessão completa da interface
  do DSH.
- Os testes de push usam um serviço de push falso e um armazenamento temporário.
  Cobrem persistência de assinatura, filtragem, presença, cancelamento de
  aprovação e remoção de assinatura expirada, mas não a entrega real por
  FCM/APNs, a exibição pelo sistema operacional nem um celular físico.
- O plugin ainda não tem CI. Os smoke tests do Host e da interface Web são
  manuais.
- O `npm test` usa o test runner do Node com isolamento em processo. Use a versão
  do Node exigida pelo DSH (`^24.22.3 || >=26.13.1`).
