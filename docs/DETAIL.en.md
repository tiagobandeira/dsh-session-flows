# Session flows

This plugin adds the **Session flows** panel to DeepSeek Harness. It reads JSON
flow definitions, resolves real sessions, shows live status, lets you switch
sessions, displays a compact conversation with an in-chat composer, injects a
flow prompt into each agent's context, gives agents flow tools for asynchronous
agent-to-agent conversations, and shows unread-message and pending-request
notifications.

## PWA shortcut

The panel header has **Open PWA**. It shows the link to the PWA route of this
DSH Web host (`/session-flows-app/`), a locally generated QR for the phone, and
whether the local Android proxy is running. The QR has no login token and is not
the DSH pairing QR. Installing the plugin does not start or stop the DSH host. If the host
is accessed through a public address known to DSH, the QR uses it; otherwise the
dialog shows the local link and warns that the phone cannot reach it.
In DSH Desktop, this button is disabled and says it only works in the DSH Web
version.
For a local-only DSH Web host, the panel also offers **Enable remote device**.
It verifies Tailscale before changing anything. If Tailscale is
missing or not connected, it shows an error with a tutorial link and leaves the
current host running. On Windows, after confirmation, it replaces the host with
an HTTPS instance and opens the new window; the old tab disconnects.
The warning can remember "don't ask again" in the browser, and on Windows it can
create a Desktop shortcut that starts the HTTPS host directly next time.
When the remote HTTPS host is active, the panel offers **Disable remote device**
instead; after confirmation it stops that host. The PWA can be used in a
browser over plain HTTP on a private tailnet, but installing it still requires
HTTPS.

## Contact chat

- The session selector is a set of **scrollable tabs**; each tab shows the session
  name, a status dot, and the unread count.
- Opening a contact selects the session with unread items; otherwise it keeps the
  last used session.
- If a reply arrives in another session, a **Reply in <session>** notice with
  **View** switches to that tab.
- Received messages show the contact and origin session
  (`From agent › session`); other messages show **You** or the contact.
- The contact list preview includes the unread session name or the last used
  session.
- The queue appears as **Queued (N)** next to the text field only when it has
  items; the field placeholder includes the current session name.

## Where the flows live

Flow JSON files live in `session-flows/` inside the active profile directory
(for example, `~/.dsh/profiles/desktop/session-flows/`). The panel shows the
exact path. This directory is separate from the installed package, so updating
or removing the plugin does not delete the user's flows.

On first activation, the plugin creates an empty folder if it does not exist.
The reference file remains in the package at `examples/exemplo.json`; copy it,
adjust the IDs, and save it into the flows folder. Select **Refresh** in the
panel after editing a JSON file.

## Creating and editing flows

The panel has **New flow** and **Edit flow**. A contact represents an agent in
the flow: it has a name, role, persona, and one or more real DSH sessions.

- To use an existing agent, select its DSH session. The same agent can appear in
  different flows with its own contact and persona in each flow.
- To create a new contact, create a DSH session in a workspace. It is a real DSH
  session with a title in the sidebar; the plugin can use an existing DSH agent
  preset as its base. The contact persona is injected by the plugin into the flow
  prompt; the plugin does not create a new DSH preset per contact.
- When a session belongs to several flows, the active flow is the last one used
  by the plugin chat or by a message received from another agent. The prompt and
  flow tools of that session follow the active flow.
- The form can also copy a contact from another flow, including its name,
  persona, and sessions.
- The existing-session picker filters by workspace and searches by title. Each
  session bound to a contact has an editable **alias** in the flow, used by the
  contact session selector and by agent-to-agent messages; the real DSH title is
  the fallback.
- **Create with AI** describes the goal and asks the configured model for a
  proposal with a name, instructions, contacts, and existing session choices. The
  proposal is loaded into the editor for review and is not saved automatically;
  AI does not create new sessions.
- When a session is finishing an operation that needs approval, its contact shows
  **awaiting approval** and the detail explains that the real session must be
  opened to approve the operation. The state is refreshed by passive session
  state reads.
- Requests that may change files or another workspace's state use
  `session_flow_action`. The agent builds the request and the Flows panel opens a
  confirmation with source, target, workspace, and text; the message is sent only
  after **Allow and send**. The target session may still require its own DSH
  approval; it then shows **awaiting approval** and the real session must be
  opened.

## Virtual group room

Each flow has a **Group** entry in the panel. It is not an agent or a DSH
session; it is a monitoring room where the person can see what contacts are doing
without opening every conversation.

- The entry shows a compact flow summary (contacts, working, waiting, checking).
- At the top of the room are profile circles with each contact's short state
  (free, working, waiting, approval, permission, checking), with a colored ring.
- When a DSH session awaits approval, a banner appears below the circles with the
  contact name and an **Open** button. The same applies to an action awaiting
  permission.
- The feed below is message-shaped and chronological: actor avatar, an
  "origin → target" or "contact · state" header, a short plain-text summary
  (markdown stripped and truncated), and time. The full conversation remains in
  the contact chat; clicking the message opens it.
- The feed groups messages by day with separators ("Today", "Yesterday", or the
  date), opens at the latest message, and follows the bottom when new messages
  arrive. If you are reading older history, a subtle new-messages notice appears
  at the bottom; clicking it jumps to the end.
- Agents publish short, human status notes with `session_flow_status` (up to 280
  characters), for example at start, blocker, handoff, or completion.
- Clicking a circle, the banner, or a message opens the contact chat.
- The group is a light view: it has no LLM, receives no turn, and does not inject
  context into every agent.
- Operational state comes from passive DSH reads (`running` and `pendingInput`):
  it refreshes when the panel opens, on session events, and periodically. Sessions
  without a live agent are not read. If the read fails, the contact shows
  **checking** instead of staying **busy**.

The group initially covers every contact in the flow. Selecting members and
replying to a specific activity with a message mention are future work.

## Format

Each `.json` file describes one flow:

```json
{
  "name": "Form button",
  "instructions": "Extra flow instructions.",
  "agents": [
    {
      "name": "Frontend",
      "role": "Implements the layout and submission.",
      "sessions": [
        {
          "label": "color and layout",
          "workspace": "C:\\path\\to\\workspace",
          "session": "session-id"
        }
      ]
    }
  ]
}
```

- `name` is required.
- `instructions` is the extra instruction shared by the flow and can be edited in
  the panel.
- `agents` needs at least one agent, with unique names.
- Each agent may have `role` and `instructions`; those instructions belong to the
  agent and are not shown to other participants.
- Each agent needs at least one session in `sessions`.
- Each session requires `workspace` and `session`; `label` is the optional alias
  for that session in this flow and is the text the contact selector prefers.
- A session may be bound to only one agent within a flow.
- An invalid file appears in the panel's error list without hiding other flows.
- The `workspace` must be registered in DSH, and the session must belong to it.
  Missing sessions appear as unavailable.

The `label` is used in the UI when the session has no DSH title yet. When a real
title exists, it is shown.

## Sessions, status, and conversation

- Each contact can have multiple sessions. The selector shows the real title; the
  last chosen session for that contact is remembered in this browser.
- **Open session** opens the native DSH conversation.
- Free/busy status comes from the session's Agent. Sessions that are not loaded
  yet appear free.
- The panel conversation is compact and interactive: it shows the latest text
  messages from the user and assistant plus flow cards (requests, replies, and
  sends made by flow tools). Reasoning, ordinary tool calls, attachments, and
  internal context messages are not shown.
- Assistant answers and flow messages render as Markdown (headings, emphasis,
  lists, code blocks, tables, and links). Code blocks show the language and offer
  a copy button. User messages remain plain text.
- On narrow screens the panel uses a conversation layout: the contact list is
  the home screen and, once a contact is open, the conversation fills the area
  with a compact header, session selector, and fixed composer. The flow selector
  and instructions live on the Contacts screen; the workspace is hidden in that
  conversation view; the queue is available through the **Queue** button, which
  opens a sheet over the conversation. The pending counter remains on the session
  selector.
- The active session's next-turn queue is shown; messages sent by the plugin can
  be cancelled while they are still pending.
- The composer at the bottom of the conversation sends a normal user message to
  the open session. It uses the same next-turn queue and does not interrupt a
  running turn.
- Typing `@` opens a list of the other agents and sessions in the flow. The
  mention is an instruction to the current agent: it decides whether to use
  `session_flow_ask` or `session_flow_send` to talk to the mentioned participant.
  The mention alone sends nothing. When the participant has more than one
  session, the mention includes the session label the agent should use.
- Composer drafts are kept per session in this tab. After an ambiguous send
  failure, repeating the same attempt uses the same identifier, so DSH does not
  duplicate the message.

## Flow prompt and extra instructions

- Each loaded agent participating in a flow receives an **additive** system-prompt
  section. It does not replace the DSH base prompt.
- The section names the flow, the agent's role, the agent's own instructions (if
  present in the JSON), the other participants and their roles, the session
  labels of each participant that has more than one session, and the flow's extra
  instructions.
- The prompt also tells agents that flow messages arrive as user messages with
  the header `[Fluxo "..." — de "..." para "..."]` and replies arrive as
  `[Fluxo "..." — resposta de "..." para "..."]`.
- The prompt tells agents to use `session_flow_ask` for queries and requests that
  need an answer, `session_flow_send` for one-way sends, including when the user
  mentions the target with `@`. It also says explicitly that an agent may ask
  other participants for information, review, or artifacts whenever needed,
  without waiting for a mention and without asking the user to relay the
  conversation. The agent should respond concisely and write messages from the
  user's intent without copying raw text or loading another session's history.
- The prompt is registered on the Agent's own context. When an agent is created or
  loaded, the section is available for its next step. Existing live agents receive
  changes after you save the field or use **Refresh**.
- The **Extra flow instructions** field in the panel writes its value to the flow
  JSON and preserves the other fields. The text applies to every agent in the flow
  on its next step.
- Unsaved drafts are kept in this browser tab. If the file changed elsewhere,
  saving shows the current file version and asks how to proceed instead of
  overwriting silently.
- Manual JSON edits take effect when an agent is created or when the panel is
  refreshed.

## Agent-to-agent tools and asynchronous replies

- Every loaded agent participating in a flow receives `session_flow_ask`,
  `session_flow_send`, and `session_flow_action`, restricted to the flow's
  participants. Sessions outside a flow do not receive these tools.
- `session_flow_ask` sends a question or a request that needs an answer. The
  message enters the target's next-turn queue without interrupting the current
  turn. The tool returns only the acceptance; the answer arrives later as a new
  flow message in the origin session.
- `session_flow_send` sends a one-way instruction or notice. There is no
  automatic reply; when a result is needed, the agent must use
  `session_flow_ask`.
- `session_flow_action` is the action/mutation request. It sends nothing before
  the user confirms in the Flows panel; after approval, the message proceeds like
  an ask and the target's answer returns as a new flow message. The tool does not
  bypass the target session's own DSH approval.
- `session_flow_ask` and `session_flow_action` accept `wait: true`. In that mode
  the tool waits for the target's answer inside the current turn and the answer is
  not queued as a separate message. This is the mode for chaining (B asks C before
  answering A). Without `wait`, B's turn may end before C answers, closing the
  request A was waiting for.
- `session_flow_status` publishes a short status note in the Group feed. It is for
  the person watching; it is not a reply to another agent and does not call tools.
- The calling agent writes a concise, technical, self-contained message with the
  relevant context, constraints, and expected result. It is not a copy of the
  user's raw prompt.
- The target answers using its own context and reasoning. Only the last final text
  of its turn is returned; the target's session history is not copied to the
  origin. To check something, ask the agent itself instead of reading its history.
- The answer enters the origin session's queue as a flow message. You can keep
  talking to the current agent while waiting; when the answer arrives, the current
  agent is resumed and can use it.
- The target must be another agent in the flow. When it has more than one session,
  the caller specifies the session label; the labels are listed in the agent's
  prompt.
- The panel shows flow cards with origin and destination: the request received
  by the target, the send made by the tool in the origin session, and the reply
  that returns. The technical header remains in the message text.
- If the target's turn ends without text, the origin receives a short reply
  saying there was no textual answer.

## In-chat composer and queue

- The composer sits inside the selected session and sends the message as a normal
  user message. It gets no flow header and the agent treats it like any other DSH
  message.
- Sending uses the next-turn queue (`queue`), not steering. If the session is busy,
  the message waits; if it is idle, it may start a new turn. A cold agent is
  loaded when needed.
- The session queue shows pending messages. Only plugin-sent messages can be
  cancelled from the panel, and only while still queued. Cancelling a pending
  message does not interrupt a running turn.
- Messages sent by the composer, by flow tools, and automatic replies all use the
  queue. Flow messages carry the header
  `[Fluxo "..." — de "..." para "..."]`; replies carry
  `[Fluxo "..." — resposta de "..." para "..."]`.

## Notifications and unread messages

- A flow message generated by a tool creates an unread notification for the
  receiving session: the request arrives unread at the target and the reply
  arrives unread at the origin.
- The contact shows the total unread messages across its sessions. The session
  selector shows per-session totals. The unread badge updates when a flow message
  is sent, answered, discarded, or read.
- The origin contact and session also show how many requests are waiting for an
  answer. The waiting counter is separate from the unread counter.
- When you open a session with unread messages, the conversation shows a **New
  message** divider above the first unread flow message.
- Read state is marked when the active session is visible in the panel. The unread
  count stops including those messages; the divider remains visible during that
  view until you switch sessions.
- Only flow messages are counted. User messages and the current agent's normal
  answers are not included.
- The panel item in the sidebar shows the total number of unread notifications.
  In the expanded sidebar the number appears beside the name; in the collapsed
  rail it becomes a badge on the icon.
- Unread notification metadata is stored in
  `session-flows/.state/notifications.json` inside the active profile directory.
  Only ids, sessions, sender, recipient, and time are written; message text stays
  in the sessions' history.
- Requests waiting for an answer are stored in
  `session-flows/.state/requests.json`. When the plugin loads, the Host reloads
  that ledger, looks for the matching turn in the target session's history, and
  routes the final answer back. If the request is not in the target yet, it is
  queued again with the same id. The reply delivery also reuses the reply id,
  and DSH treats it idempotently; a restart in the middle does not duplicate the
  message. While a request is pending, the ledger also stores the request text and
  the final answer, needed to re-queue and recover it; those fields are removed
  when delivery finishes.

## Limits of this stage

Session archive state is not checked yet. Recovery reads a bounded number of
history pages from the target; very old answers outside that window may need
manual intervention. The queue preview comes from the loaded Agent; a session
without a live Agent has no readable queue yet. The active flow of a shared
session lives in memory and falls back to the first flow in alphabetical order
after a Host restart. Plugin chat and agent-to-agent messages renew that choice.
