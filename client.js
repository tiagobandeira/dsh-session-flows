window.__ModuleLoader__.load({
  id: '@local/dsh-session-flows',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useMemo, useRef, useState } = React

    const NS = 'sessionFlows'
    const PANEL_ID = 'session-flows'
    const API_URL = '/api/session-flows'
    const EVENTS_PATH = `${API_URL}/events`
    const CONVERSATION_PATH = `${API_URL}/conversation`
    const INSTRUCTIONS_PATH = `${API_URL}/instructions`
    const FLOWS_PATH = `${API_URL}/flows`
    const CATALOG_PATH = `${API_URL}/catalog`
    const ACTIVITY_PATH = `${API_URL}/activity`
    const SESSIONS_PATH = `${API_URL}/sessions`
    const GENERATE_PATH = `${API_URL}/generate`
    const PWA_STATUS_PATH = `${API_URL}/pwa-status`
    const PWA_QR_PATH = `${API_URL}/pwa-qr`
    const REMOTE_STATUS_PATH = `${API_URL}/remote-status`
    const REMOTE_ACTIVATE_PATH = `${API_URL}/remote-activate`
    const REMOTE_DISABLE_PATH = `${API_URL}/remote-disable`
    const ACTIONS_DECIDE_PATH = `${API_URL}/actions/decide`
    const PROMPT_PATH = `${API_URL}/prompt`
    const QUEUE_PATH = `${API_URL}/queue`
    const NOTIFICATIONS_PATH = `${API_URL}/notifications`
    const NOTIFICATIONS_READ_PATH = `${API_URL}/notifications/read`
    const STORAGE_KEY = 'dsh.sessionFlows.activeSessions.v1'
    const FLOW_SELECTION_STORAGE_KEY = 'dsh.sessionFlows.selection.v1'
    const DRAFT_STORAGE_KEY = 'dsh.sessionFlows.instructionDrafts.v1'
    const CHAT_DRAFT_STORAGE_KEY = 'dsh.sessionFlows.chatDrafts.v1'
    const REMOTE_DONT_ASK_KEY = 'dsh.sessionFlows.remoteDontAsk.v1'
    const MAX_INSTRUCTIONS_LENGTH = 100_000
    const MAX_MESSAGE_LENGTH = 32_000

    const MESSAGES = {
      zh: {
        panel: '流程',
        sidebarUnread: '未读通知：{count}',
        eyebrow: '工作流',
        title: '会话间流程',
        subtitle: '跨工作区的会话工作流。',
        refresh: '刷新',
        refreshing: '正在刷新…',
        loading: '正在加载流程…',
        loadError: '无法加载流程',
        retry: '重试',
        flow: '流程',
        contacts: '联系人',
        contactDetails: '联系人详情',
        sessions: '会话',
        workspace: '工作区',
        sessionId: '会话 ID',
        noRole: '无描述',
        untitledSession: '未命名会话',
        selectContact: '选择一个联系人',
        selectContactHint: '从所选流程中选择一个联系人，查看其会话。',
        emptyTitle: '未找到流程',
        emptyHint: '使用“新建流程”创建流程，或将 .json 文件添加到流程文件夹，然后选择刷新。',
        errorsTitle: '已忽略部分文件',
        folder: '流程文件夹',
        file: '文件',
        general: '常规',
        networkError: '无法连接到 Harness。',
        unauthenticated: '当前浏览器会话未登录。请重新加载 Harness 后重试。',
        httpError: '服务器返回了错误。',
        responseError: '插件响应格式无效。',
        back: '返回联系人',
        close: '关闭',
        newFlow: '新建流程',
        editFlow: '编辑流程',
        cancel: '取消',
        editFlowBlocked: '请先解决指令冲突，再编辑流程。',
        catalogError: '无法加载工作区和会话。请刷新面板后再试。',
        catalogLoading: '正在加载工作区和会话…',
        finishSessionDraft: '请先创建或取消这个新的 DSH 会话，再保存流程。',
        discardFlowChanges: '放弃未保存的流程更改？',
        sessionTitleNotApplied: '会话已创建，但标题无法应用到 DSH。',
        createWithAi: '用 AI 创建',
        aiHint: '描述流程目标。AI 会提出联系人、人设并从现有会话中选择；保存前请检查。它不会创建新会话。',
        aiPlaceholder: '例如：开发表单的流程，包含后端、前端和经理。',
        aiGenerate: '生成流程',
        aiGenerating: '正在生成…',
        aiReplace: '用 AI 生成的流程替换编辑器中的当前内容？',
        aiApplied: '已应用 AI 建议的流程。请检查并保存。',
        aiObjectiveRequired: '请描述流程目标。',
        aiObjectiveTooLong: '目标描述过长。',
        aiSessionsRequired: '没有可供 AI 选择的会话。',
        aiInvalidProposal: 'AI 返回了无效的建议。请重试。',
        aiUnavailable: '此 Host 中 AI 不可用。',
        aiGenerationFailed: '无法用 AI 生成流程。',
        flowEditorHint: '流程选择联系人和工作流说明。联系人由名称、人设和一个或多个 DSH 会话组成。',
        flowName: '流程名称',
        addContact: '添加联系人',
        removeContact: '删除联系人',
        noContacts: '还没有联系人。',
        contactName: '联系人名称',
        contactRole: '角色',
        contactPersona: '人设 / 说明',
        contactSessions: 'DSH 会话',
        sessionAlias: '流程中的会话别名',
        pickSession: '选择 DSH 会话',
        pickSessionHint: '按工作区筛选，并按标题搜索会话。',
        allWorkspaces: '所有工作区',
        searchSession: '搜索会话…',
        sessionCount: '会话：{count}',
        noSessionResults: '未找到会话。',
        add: '添加',
        noContactSessions: '还没有会话。',
        removeSession: '移除会话',
        addSession: '添加会话',
        newSession: '新建 DSH 会话…',
        newSessionTitle: 'DSH 会话标题',
        newSessionWorkspace: '工作区',
        newSessionPreset: 'DSH 代理预设（可选）',
        defaultPreset: 'DSH 默认',
        newSessionHint: '在工作区创建真实的 DSH 会话。标题显示在 DSH 侧栏；预设只定义新代理的基础，联系人的人设保存在流程中。',
        createSession: '创建会话',
        creatingSession: '正在创建会话…',
        sessionCreateFailed: '无法创建 DSH 会话。',
        saveFlow: '保存流程',
        savingFlow: '正在保存…',
        flowSaveFailed: '无法保存流程。',
        flowIdInvalid: '流程文件名无效。',
        workspaceRequired: '请选择一个工作区。',
        copyContact: '复用其他流程的联系人',
        copyContactPlaceholder: '选择联系人…',
        copyContactAction: '添加副本',
        noCopyCandidates: '没有可复用的联系人。',
        contactSelected: '已选择联系人：{name}',
        missingTitle: '未找到流程文件夹',
        missingHint: '请确认该文件夹存在且可读。下方显示预期路径。',
        noValidTitle: '没有有效的流程',
        noValidHint: '请修正上面的错误，然后选择刷新。',
        errUnknown: '此文件中有未知错误。',
        errFileTooLarge: '文件超过 1 MiB 的限制。',
        errFileRead: '无法读取文件。',
        errInvalidJson: 'JSON 无效。请检查逗号、引号和花括号。',
        errInvalidJsonAt: 'JSON 在行 {line}、列 {column} 处无效。请检查逗号、引号和花括号。',
        errRootNotObject: '文件根必须是 JSON 对象。',
        errNameInvalid: '"name" 为必填项，且必须是非空文本。',
        errInstructionsInvalid: '"instructions" 必须是文本。',
        errAgentsInvalid: '"agents" 必须至少包含一个联系人。',
        errAgentInvalid: '联系人 {agent} 必须是对象。',
        errAgentNameInvalid: '联系人 {agent} 需要非空的 "name"。',
        errAgentNameDuplicate: '联系人 {agent} 重复使用了名称 "{name}"。',
        errAgentRoleInvalid: '联系人 {agent} 的 "role" 必须是文本。',
        errAgentInstructionsInvalid: '联系人 {agent} 的 "instructions" 必须是文本。',
        errAgentSessionsInvalid: '联系人 {agent} 的 "sessions" 至少需要一个会话。',
        errSessionInvalid: '联系人 {agent} 的会话 {session} 必须是对象。',
        errSessionWorkspaceInvalid: '联系人 {agent} 的会话 {session} 需要非空的 "workspace"。',
        errSessionIdInvalid: '联系人 {agent} 的会话 {session} 需要非空的 "session"。',
        errSessionLabelInvalid: '联系人 {agent} 的会话 {session} 的 "label" 必须是文本。',
        errSessionDuplicate: '联系人 {agent} 的会话 {session} 重复了已绑定到另一个联系人的会话。',
        errWorkspaceNotFound: '在 DSH 中未找到工作区。',
        errSessionNotFound: '在工作区中未找到该会话。',
        session: '会话',
        openNativeSession: '打开会话',
        statusFree: '空闲',
        statusBusy: '忙碌',
        statusApproval: '等待批准',
        approvalNotice: '此会话正在 DSH 中等待批准。打开真实会话并批准操作，流程才能继续。',
        actionDialogTitle: '确认操作请求？',
        actionDialogIntro: '一个代理请求在另一个会话中执行操作。',
        actionFlow: '流程',
        actionSource: '来源',
        actionTarget: '目标',
        actionRequest: '请求内容',
        actionWarning: '允许后，请求会发送到目标会话，目标代理可能修改其工作区中的文件。目标会话仍可能在 DSH 中要求自己的批准；如果发生，请打开真实会话批准。',
        actionAllow: '允许并发送',
        actionDeny: '拒绝',
        actionSending: '正在发送…',
        actionDecisionFailed: '无法记录决定。',
        actionExpired: '此请求已过期。',
        group: '群组',
        groupHint: '轻量查看每个联系人正在做什么。点击联系人打开对话。',
        groupSummary: '{total} 个联系人 · {working} 工作中 · {waiting} 等待中',
        groupWorking: '工作中',
        groupAnswering: '正在回复 {name}',
        groupAnsweringUnknown: '正在准备回复',
        groupWaitingReply: '等待 {name} 的回复',
        groupWaitingReplyUnknown: '等待回复',
        groupActionPermission: '等待你的许可',
        groupActivity: '最近活动',
        groupActivityHint: '点击打开联系人',
        groupActivityLoading: '正在加载活动…',
        groupActivityError: '无法加载活动。',
        groupActivityEmpty: '此流程尚无活动。',
        groupNoStatus: '暂无最近活动。',
        groupOpenContact: '打开与 {name} 的对话',
        groupActivityAsk: '{actor} 询问了 {target}',
        groupActivityReply: '{actor} 回复了 {target}',
        groupActivitySend: '{actor} 向 {target} 发送了消息',
        groupActivityAction: '{actor} 向 {target} 请求操作',
        groupActivityActionDenied: '{actor} 对 {target} 的操作被拒绝',
        groupActivityActionCancelled: '{actor} 对 {target} 的操作已取消',
        groupActivityStatus: '{actor} 的状态',
        groupActivityGeneric: '{actor} 的活动',
        statusChecking: '检查中…',
        groupShortApproval: '批准',
        groupShortPermission: '许可',
        groupShortAnswering: '回复中',
        groupShortWaiting: '等待中',
        groupShortChecking: '检查中',
        groupShortWorking: '工作中',
        groupShortFree: '空闲',
        groupSummaryContacts: '{count} 个联系人',
        groupSummaryWorking: '{count} 工作中',
        groupSummaryWaiting: '{count} 等待中',
        groupSummaryChecking: '{count} 检查中',
        groupApprovalBanner: '{name} 正在等待你的批准',
        groupPermissionBanner: '{name} 有一个操作等待你的许可',
        groupUpdatedAt: '更新于 {time}',
        groupOpen: '打开',
        statusWaiting: '等待回复',
        statusUnavailable: '不可用',
        conversation: '对话',
        queue: '队列',
        you: '你',
        chatMessage: '发送给会话的消息',
        chatPlaceholder: '输入消息… 使用 @ 提及。',
        chatPlaceholderSession: '发送到 {session} 的消息… 使用 @ 提及。',
        replyInSession: '{session} 中有回复',
        view: '查看',
        queueCount: '队列中 ({count})',
        chatHint: '使用 @ 提及其他代理，让它查询或发送；不加 @ 时消息发送到当前会话。',
        chatSend: '发送',
        chatSending: '正在发送…',
        chatSent: '消息已发送。',
        chatMentions: '流程参与者',
        codeCopy: '复制',
        codeCopied: '已复制',
        codeBlock: '代码',
        chatSessionNotFound: '该会话已不可用。',
        newMessage: '新消息',
        newMessages: '新消息',
        today: '今天',
        yesterday: '昨天',
        unreadCount: '未读：{count}',
        pendingCount: '等待：{count}',
        pendingShort: '等待 {count}',
        flowMessageFrom: '流程：来自 {from}，发往 {to}',
        flowMessageReply: '回复：来自 {from}，发往 {to}',
        flowReceivedFrom: '来自 {agent} › {session}',
        flowReplyReceivedFrom: '来自 {agent} 的回复 › {session}',
        flowSentTo: '发送给 {agent} › {session}',
        noMessages: '暂无消息。',
        queueEmpty: '队列为空。',
        loadingConversation: '正在加载对话…',
        conversationError: '无法加载对话。',
        partialHistory: '仅显示最近的消息。',
        compactConversation: '最近消息',
        sessionNotAvailableHint: '请修正流程 JSON 中的工作区或会话 ID。',
        noSession: '此联系人未配置会话。',
        liveConnecting: '正在连接实时更新…',
        liveReconnecting: '实时更新不可用，正在重新连接…',
        queueUnavailable: '队列不可用。',
        queueNonText: '包含非文本内容。',
        queueCancel: '取消',
        queueCancelling: '正在取消…',
        queueCancelError: '无法从队列移除消息。',
        queueCancelGone: '消息已不在队列中。',
        queueCancelNotManaged: '该消息不是由面板发送的。',
        flowInstructions: '流程额外说明',
        flowInstructionsHint: '应用于此流程中所有代理的系统提示词，不会替换基础提示词。修改保存到流程 JSON。',
        save: '保存',
        discard: '放弃',
        saving: '正在保存…',
        saved: '说明已保存。',
        saveError: '无法保存说明。',
        unsaved: '有未保存的更改。',
        unsavedShort: '未保存',
        savedShort: '已保存',
        errorShort: '错误',
        conflictShort: '冲突',
        saveConflict: '说明已在其他标签页或编辑器中更改。',
        saveConflictHint: '请与文件的当前版本比较，并选择要保留的内容。',
        currentFileInstructions: '文件中的当前版本',
        useServerVersion: '使用文件版本',
        overwriteFile: '仍然保存',
        flowNotFound: '流程文件夹中已不存在该流程。',
        saveTooLarge: '说明将使流程文件超过 1 MiB 的限制。',
        forbiddenAction: '服务器拒绝了该操作。请重新加载页面后重试。',
        saveWriteFailed: '无法写入流程 JSON。',
        sendError: '无法发送消息。',
        sendEmpty: '消息不能为空。',
        sendTooLong: '消息超过 32,000 字符的限制。',
        sendNoModel: '会话尚未选择模型。',
        sendBusy: '会话暂时无法接受消息。',
        sendUncertain: '无法确认发送结果。请重试；同一消息不会重复发送。',
        queueCancelled: '消息已从队列移除。',
        pwaOpen: '打开 PWA',
        pwaTitle: '打开 Session Flows',
        pwaDescription: 'PWA 由当前 DSH Web 主机在 /session-flows-app/ 提供。',
        pwaOpenPc: '在此电脑打开',
        pwaCopy: '复制链接',
        pwaCopied: '链接已复制。',
        pwaCopyFailed: '无法复制。请选择链接手动复制。',
        pwaLinkLabel: 'PWA 链接',
        pwaQrLabel: '在手机上打开 PWA 的二维码',
        pwaQrUnavailable: '二维码未加载。请刷新此页面或重启 Host。',
        pwaLocalWarning: '当前是本地地址。要在手机使用，请通过公共 HTTPS 地址（例如 Tailscale）访问 DSH Web，或配置该访问方式。',
        pwaPublicAccess: '检测到公共 DSH Web 地址。',
        pwaLocalAccess: 'DSH Web 仅在本地：手机无法访问此地址。',
        pwaStatus: '状态',
        pwaRouteActive: '此主机上的 PWA 路由已启用。',
        pwaProxyActive: '本地 Android 代理已在端口 {port} 上运行。',
        pwaProxyInactive: '本地 Android 代理未运行。',
        pwaProxyUnknown: '本地 Android 代理：状态不可用。',
        pwaStatusFailed: '无法读取完整的主机状态。',
        pwaPairingNote: '二维码只打开 PWA。手机首次访问仍使用 DSH 官方配对流程。',
        pwaClose: '关闭',
        pwaWebOnly: '打开 PWA 仅适用于 DSH Web 版本。',
        remoteEnable: '启用远程设备',
        remoteDisable: '停用远程设备',
        remoteDisableTitle: '停用远程设备？',
        remoteDisableBody: '这将停止远程 DSH Web 主机。当前标签页和已连接的设备将失去访问。Tailscale Serve 配置会保留；如需继续在本地使用 DSH，请从终端或桌面快捷方式重新启动 DSH Web。',
        remoteDisableWorking: '正在停止远程 DSH Web 主机…',
        remoteDisableDone: '远程主机正在停止。此页面将断开，可以关闭窗口。',
        remoteDisableError: '无法确认停止请求。如果主机仍在运行，请重试。',
        remoteTitle: '启用远程设备',
        remoteChecking: '正在检查 Tailscale...',
        remoteTailscaleMissing: '未找到 Tailscale。请先在电脑和手机上安装并连接 Tailscale。',
        remoteTailscaleDisconnected: '已安装 Tailscale，但尚未连接。请先连接电脑和手机。',
        remoteTailscaleNoDns: 'Tailscale 已连接，但 MagicDNS 不可用。',
        remoteTailscaleUnavailable: '无法检查 Tailscale。请检查安装并按照教程操作。',
        remoteTailscaleCancelled: 'Tailscale 权限请求已取消。',
        remoteTailscaleSetupFailed: '无法配置 Tailscale Serve。请确认 Tailscale 已连接，然后重试。',
        remoteAlreadyActive: '此主机已启用远程访问。',
        remoteWarningTitle: '重启 Web 主机？',
        remoteWarning: '此操作将停止当前 DSH Web 主机，并使用 Tailscale 和 HTTPS 启动新实例。当前标签页会断开，并自动打开新的 HTTPS 窗口。流程和会话仍保留在同一配置中。',
        remoteSetupUac: 'Windows 可能会请求 Tailscale Serve 的权限。',
        remoteAddressChange: '本地地址（{url}）将不再使用；新窗口将在 Tailscale 网络的 HTTPS 地址打开。',
        remoteDontAskAgain: '不再询问',
        remoteCreateShortcut: '在桌面创建快捷方式，直接启动 HTTPS',
        remoteShortcutNote: '桌面快捷方式会使用同一配置启动 HTTPS 实例，Tailscale Serve 会保持已配置。使用它之前请关闭本地主机。',
        remoteConfirm: '重启并打开 HTTPS',
        remoteCancel: '取消',
        remoteClose: '关闭',
        remoteConfiguring: '正在配置 Tailscale... 如出现 Windows 权限请求，请确认。',
        remoteRestarting: '正在重启 DSH Web 服务器... 新的 HTTPS 窗口会自动打开。',
        remoteActivating: '正在启用远程访问...',
        remoteErrorTitle: '无法启用远程访问',
        remoteErrorKept: '当前主机仍在运行。没有重启任何内容。',
        remoteErrorStart: '新实例未能就绪。请重试或按照教程操作。',
        remoteShortcutFailed: '无法创建桌面快捷方式。当前主机仍在运行。取消勾选该选项后重试，或按照教程操作。',
        remoteManualIntro: '在此系统上，请运行以下命令，通过 Tailscale 提供 DSH Web：',
        remoteManualStop: '请先停止当前 DSH Web 主机。',
        remoteTutorial: '在 GitHub 打开教程',
        remoteRetry: '再次检查',
        remoteStatusFailed: '无法读取当前状态。',
        remoteTutorialUrl: 'https://github.com/tiagobandeira/dsh-session-flows/blob/dev/docs/WEB-MOBILE.md',
      },
      en: {
        panel: 'Flows',
        sidebarUnread: 'Unread notifications: {count}',
        eyebrow: 'Workflow',
        title: 'Session flows',
        subtitle: 'Cross-workspace workflows between sessions.',
        refresh: 'Refresh',
        refreshing: 'Refreshing…',
        loading: 'Loading flows…',
        loadError: 'Could not load flows',
        retry: 'Try again',
        flow: 'Flow',
        contacts: 'Contacts',
        contactDetails: 'Contact details',
        sessions: 'Sessions',
        workspace: 'Workspace',
        sessionId: 'Session ID',
        noRole: 'No description',
        untitledSession: 'Untitled session',
        selectContact: 'Select a contact',
        selectContactHint: 'Choose a contact from the selected flow to see its sessions.',
        emptyTitle: 'No flows found',
        emptyHint: 'Create a flow with "New flow", or add .json files to the flows folder and select Refresh.',
        errorsTitle: 'Some files were skipped',
        folder: 'Flows folder',
        file: 'File',
        general: 'General',
        networkError: 'Could not reach the Harness.',
        unauthenticated: 'This browser session is not signed in. Reload the Harness and try again.',
        httpError: 'The server returned an error.',
        responseError: 'The plugin response has an unexpected shape.',
        back: 'Back to contacts',
        close: 'Close',
        newFlow: 'New flow',
        editFlow: 'Edit flow',
        cancel: 'Cancel',
        editFlowBlocked: 'Resolve the instructions conflict before editing the flow.',
        catalogError: 'Could not load workspaces and sessions. Refresh the panel and try again.',
        catalogLoading: 'Loading workspaces and sessions…',
        finishSessionDraft: 'Create or cancel this new DSH session before saving the flow.',
        discardFlowChanges: 'Discard unsaved flow changes?',
        sessionTitleNotApplied: 'The session was created, but its title could not be applied in DSH.',
        createWithAi: 'Create with AI',
        aiHint: 'Describe the flow goal. AI proposes contacts, personas, and selects existing sessions; review before saving. It does not create new sessions.',
        aiPlaceholder: 'Example: a flow to build forms with backend, frontend, and manager.',
        aiGenerate: 'Generate flow',
        aiGenerating: 'Generating…',
        aiReplace: 'Replace the current editor content with the AI-generated flow?',
        aiApplied: 'Applied the AI-suggested flow. Review and save.',
        aiObjectiveRequired: 'Describe the flow goal.',
        aiObjectiveTooLong: 'The goal description is too long.',
        aiSessionsRequired: 'No sessions are available for AI to choose.',
        aiInvalidProposal: 'AI returned an invalid proposal. Try again.',
        aiUnavailable: 'AI is not available in this Host.',
        aiGenerationFailed: 'Could not generate the flow with AI.',
        flowEditorHint: 'A flow selects its contacts and workflow instructions. A contact has a name, persona, and one or more DSH sessions.',
        flowName: 'Flow name',
        addContact: 'Add contact',
        removeContact: 'Remove contact',
        noContacts: 'No contacts yet.',
        contactName: 'Contact name',
        contactRole: 'Role',
        contactPersona: 'Persona / instructions',
        contactSessions: 'DSH sessions',
        sessionAlias: 'Session alias in the flow',
        pickSession: 'Choose a DSH session',
        pickSessionHint: 'Filter by workspace and search by session title.',
        allWorkspaces: 'All workspaces',
        searchSession: 'Search sessions…',
        sessionCount: 'Sessions: {count}',
        noSessionResults: 'No sessions found.',
        add: 'Add',
        noContactSessions: 'No sessions yet.',
        removeSession: 'Remove session',
        addSession: 'Add session',
        newSession: 'New DSH session…',
        newSessionTitle: 'DSH session title',
        newSessionWorkspace: 'Workspace',
        newSessionPreset: 'DSH agent preset (optional)',
        defaultPreset: 'DSH default',
        newSessionHint: 'Creates a real DSH session in the workspace. The title appears in the DSH sidebar; the preset only sets the new agent base, while the contact persona stays in the flow.',
        createSession: 'Create session',
        creatingSession: 'Creating session…',
        sessionCreateFailed: 'Could not create the DSH session.',
        saveFlow: 'Save flow',
        savingFlow: 'Saving…',
        flowSaveFailed: 'Could not save the flow.',
        flowIdInvalid: 'Invalid flow file name.',
        workspaceRequired: 'Select a workspace.',
        copyContact: 'Reuse a contact from another flow',
        copyContactPlaceholder: 'Select a contact…',
        copyContactAction: 'Add copy',
        noCopyCandidates: 'No contacts available to copy.',
        contactSelected: 'Contact selected: {name}',
        missingTitle: 'Flows folder not found',
        missingHint: 'Check that the folder exists and is readable. The expected path is shown below.',
        noValidTitle: 'No valid flows',
        noValidHint: 'Fix the errors above and select Refresh.',
        errUnknown: 'Unknown error in this file.',
        errFileTooLarge: 'The file exceeds the 1 MiB limit.',
        errFileRead: 'The file could not be read.',
        errInvalidJson: 'Invalid JSON. Check commas, quotes, and braces.',
        errInvalidJsonAt: 'Invalid JSON at line {line}, column {column}. Check commas, quotes, and braces.',
        errRootNotObject: 'The file root must be a JSON object.',
        errNameInvalid: '"name" is required and must be non-empty text.',
        errInstructionsInvalid: '"instructions" must be text.',
        errAgentsInvalid: '"agents" must list at least one contact.',
        errAgentInvalid: 'Contact {agent} must be an object.',
        errAgentNameInvalid: 'Contact {agent} needs a non-empty "name".',
        errAgentNameDuplicate: 'Contact {agent} repeats the name "{name}".',
        errAgentRoleInvalid: 'The "role" of contact {agent} must be text.',
        errAgentInstructionsInvalid: 'The "instructions" of contact {agent} must be text.',
        errAgentSessionsInvalid: 'Contact {agent} needs at least one session in "sessions".',
        errSessionInvalid: 'Session {session} of contact {agent} must be an object.',
        errSessionWorkspaceInvalid: 'Session {session} of contact {agent} needs a non-empty "workspace".',
        errSessionIdInvalid: 'Session {session} of contact {agent} needs a non-empty "session".',
        errSessionLabelInvalid: 'The "label" of session {session} of contact {agent} must be text.',
        errSessionDuplicate: 'Session {session} of contact {agent} repeats a session already bound to another contact.',
        errWorkspaceNotFound: 'The workspace was not found in DSH.',
        errSessionNotFound: 'The session was not found in the workspace.',
        session: 'Session',
        openNativeSession: 'Open session',
        statusFree: 'free',
        statusBusy: 'busy',
        statusApproval: 'awaiting approval',
        approvalNotice: 'This session is waiting for your approval in DSH. Open the real session and approve the operation so the flow can continue.',
        actionDialogTitle: 'Approve action request?',
        actionDialogIntro: 'An agent asks to perform an action in another session.',
        actionFlow: 'Flow',
        actionSource: 'Source',
        actionTarget: 'Target',
        actionRequest: 'Request',
        actionWarning: 'If allowed, the request is sent to the target session, whose agent may modify files in its workspace. The target session may still require its own approval in DSH; if that happens, open the real session to approve.',
        actionAllow: 'Allow and send',
        actionDeny: 'Deny',
        actionSending: 'Sending…',
        actionDecisionFailed: 'Could not record the decision.',
        actionExpired: 'This request has expired.',
        group: 'Group',
        groupHint: 'A light view of what each contact is doing. Click a contact to open the conversation.',
        groupSummary: '{total} contacts · {working} working · {waiting} waiting',
        groupWorking: 'Working',
        groupAnswering: 'Answering {name}',
        groupAnsweringUnknown: 'Preparing a reply',
        groupWaitingReply: 'Waiting for {name}',
        groupWaitingReplyUnknown: 'Waiting for a reply',
        groupActionPermission: 'Waiting for your permission',
        groupActivity: 'Recent activity',
        groupActivityHint: 'Click to open the contact',
        groupActivityLoading: 'Loading activity…',
        groupActivityError: 'Could not load activity.',
        groupActivityEmpty: 'No activity in this flow yet.',
        groupNoStatus: 'No recent activity.',
        groupOpenContact: 'Open conversation with {name}',
        groupActivityAsk: '{actor} asked {target}',
        groupActivityReply: '{actor} replied to {target}',
        groupActivitySend: '{actor} sent a message to {target}',
        groupActivityAction: '{actor} requested an action from {target}',
        groupActivityActionDenied: '{actor} had an action denied by {target}',
        groupActivityActionCancelled: '{actor} action to {target} was cancelled',
        groupActivityStatus: '{actor} status',
        groupActivityGeneric: '{actor} activity',
        statusChecking: 'checking…',
        groupShortApproval: 'approval',
        groupShortPermission: 'permission',
        groupShortAnswering: 'replying',
        groupShortWaiting: 'waiting',
        groupShortChecking: 'checking',
        groupShortWorking: 'working',
        groupShortFree: 'free',
        groupSummaryContacts: '{count} contacts',
        groupSummaryWorking: '{count} working',
        groupSummaryWaiting: '{count} waiting',
        groupSummaryChecking: '{count} checking',
        groupApprovalBanner: '{name} is waiting for your approval',
        groupPermissionBanner: '{name} has an action waiting for your permission',
        groupUpdatedAt: 'updated {time}',
        groupOpen: 'Open',
        statusWaiting: 'awaiting reply',
        statusUnavailable: 'unavailable',
        conversation: 'Conversation',
        queue: 'Queue',
        you: 'You',
        chatMessage: 'Message to the session',
        chatPlaceholder: 'Write a message… Use @ to mention.',
        chatPlaceholderSession: 'Message in {session}… Use @ to mention.',
        replyInSession: 'Reply in {session}',
        view: 'View',
        queueCount: 'Queued ({count})',
        chatHint: 'Use @ to mention another agent and ask it to check or send. Without @, the message goes to the current session.',
        chatSend: 'Send',
        chatSending: 'Sending…',
        chatSent: 'Message sent.',
        chatMentions: 'Flow participants',
        codeCopy: 'Copy',
        codeCopied: 'Copied',
        codeBlock: 'Code',
        chatSessionNotFound: 'The session is no longer available.',
        newMessage: 'New message',
        newMessages: 'New messages',
        today: 'Today',
        yesterday: 'Yesterday',
        unreadCount: 'Unread: {count}',
        pendingCount: 'Waiting: {count}',
        pendingShort: 'waiting {count}',
        flowMessageFrom: 'Flow: from {from} to {to}',
        flowMessageReply: 'Reply from {from} to {to}',
        flowReceivedFrom: 'From {agent} › {session}',
        flowReplyReceivedFrom: 'Reply from {agent} › {session}',
        flowSentTo: 'To {agent} › {session}',
        noMessages: 'No messages yet.',
        queueEmpty: 'Nothing queued.',
        loadingConversation: 'Loading conversation…',
        conversationError: 'Could not load the conversation.',
        partialHistory: 'Showing the most recent messages.',
        compactConversation: 'Recent messages',
        sessionNotAvailableHint: 'Fix the workspace or session ID in the flow JSON.',
        noSession: 'This contact has no configured session.',
        liveConnecting: 'Connecting live updates…',
        liveReconnecting: 'Live updates unavailable. Reconnecting…',
        queueUnavailable: 'Queue unavailable.',
        queueNonText: 'Includes non-text content.',
        queueCancel: 'Cancel',
        queueCancelling: 'Cancelling…',
        queueCancelError: 'Could not remove the message from the queue.',
        queueCancelGone: 'The message is no longer queued.',
        queueCancelNotManaged: 'The message was not sent by the panel.',
        flowInstructions: 'Extra flow instructions',
        flowInstructionsHint: 'Applied to the system prompt of every agent in this flow without replacing the base prompt. Saved to the flow JSON.',
        save: 'Save',
        discard: 'Discard',
        saving: 'Saving…',
        saved: 'Instructions saved.',
        saveError: 'Could not save the instructions.',
        unsaved: 'Unsaved changes.',
        unsavedShort: 'Unsaved',
        savedShort: 'Saved',
        errorShort: 'Error',
        conflictShort: 'Conflict',
        saveConflict: 'The instructions changed in another tab or editor.',
        saveConflictHint: 'Compare with the current file version and choose what to keep.',
        currentFileInstructions: 'Current file version',
        useServerVersion: 'Use file version',
        overwriteFile: 'Save anyway',
        flowNotFound: 'The flow no longer exists in the folder.',
        saveTooLarge: 'The instructions would make the flow file exceed the 1 MiB limit.',
        forbiddenAction: 'The server refused the action. Reload the page and try again.',
        saveWriteFailed: 'Could not write the flow JSON.',
        sendError: 'Could not send the message.',
        sendEmpty: 'The message is empty.',
        sendTooLong: 'The message exceeds the 32,000-character limit.',
        sendNoModel: 'The session has no model selected yet.',
        sendBusy: 'The session did not accept the message now.',
        sendUncertain: 'Could not confirm the send. Try again; the same message will not be duplicated.',
        queueCancelled: 'Message removed from the queue.',
        pwaOpen: 'Open PWA',
        pwaTitle: 'Open Session Flows',
        pwaDescription: 'The PWA is served by this same DSH Web host at /session-flows-app/.',
        pwaOpenPc: 'Open on this computer',
        pwaCopy: 'Copy link',
        pwaCopied: 'Link copied.',
        pwaCopyFailed: 'Could not copy. Select the link and copy it manually.',
        pwaLinkLabel: 'PWA link',
        pwaQrLabel: 'QR code to open the PWA on your phone',
        pwaQrUnavailable: 'The QR did not load. Refresh this page or restart the Host.',
        pwaLocalWarning: 'This is a local address. To use the phone, open DSH Web through a public HTTPS address such as Tailscale, or configure that exposure.',
        pwaPublicAccess: 'Public DSH Web address detected.',
        pwaLocalAccess: 'DSH Web is local: the phone cannot reach this address.',
        pwaStatus: 'Status',
        pwaRouteActive: 'PWA route active on this host.',
        pwaProxyActive: 'Local Android proxy active on port {port}.',
        pwaProxyInactive: 'Local Android proxy is not running.',
        pwaProxyUnknown: 'Local Android proxy: status unavailable.',
        pwaStatusFailed: 'Could not read the full host status.',
        pwaPairingNote: 'The QR opens the PWA. The first phone access still uses the official DSH pairing flow.',
        pwaClose: 'Close',
        pwaWebOnly: 'Opening the PWA only works in the DSH Web version.',
        remoteEnable: 'Enable remote device',
        remoteDisable: 'Disable remote device',
        remoteDisableTitle: 'Disable remote device?',
        remoteDisableBody: 'This stops the remote DSH Web host. This tab and the connected devices will lose access. Tailscale Serve stays configured; to use DSH locally again, start DSH Web from the terminal or the Desktop shortcut.',
        remoteDisableWorking: 'Stopping the remote DSH Web host…',
        remoteDisableDone: 'The remote host is stopping. This page will disconnect; you can close the window.',
        remoteDisableError: 'Could not confirm the stop request. If the host is still running, try again.',
        remoteTitle: 'Enable remote device',
        remoteChecking: 'Checking Tailscale...',
        remoteTailscaleMissing: 'Tailscale was not found. Install and connect Tailscale on both the PC and the phone first.',
        remoteTailscaleDisconnected: 'Tailscale is installed but not connected. Connect the PC and the phone first.',
        remoteTailscaleNoDns: 'Tailscale is connected, but MagicDNS is not available.',
        remoteTailscaleUnavailable: 'Could not inspect Tailscale. Check the installation and follow the tutorial.',
        remoteTailscaleCancelled: 'The Tailscale permission request was cancelled.',
        remoteTailscaleSetupFailed: 'Could not configure Tailscale Serve. Make sure Tailscale is connected and try again.',
        remoteAlreadyActive: 'Remote access is already active on this host.',
        remoteWarningTitle: 'Restart the Web host?',
        remoteWarning: 'This stops the current DSH Web host and starts a new instance with Tailscale and HTTPS. The current tab will disconnect and a new HTTPS window will open automatically. Flows and sessions remain in the same profile.',
        remoteSetupUac: 'Windows may ask for permission for Tailscale Serve.',
        remoteAddressChange: 'The local address ({url}) will no longer be used; the new window opens at your tailnet HTTPS address.',
        remoteDontAskAgain: "Don't ask again",
        remoteCreateShortcut: 'Create a Desktop shortcut to start directly over HTTPS',
        remoteShortcutNote: 'The Desktop shortcut starts an HTTPS instance with the same profile; Tailscale Serve stays configured. Close the local host before using it.',
        remoteConfirm: 'Restart and open HTTPS',
        remoteCancel: 'Cancel',
        remoteClose: 'Close',
        remoteConfiguring: 'Configuring Tailscale... Confirm the Windows permission prompt if it appears.',
        remoteRestarting: 'Restarting the DSH Web server... The new HTTPS window will open automatically.',
        remoteActivating: 'Enabling remote access...',
        remoteErrorTitle: 'Could not enable remote access',
        remoteErrorKept: 'The current host is still running. Nothing was restarted.',
        remoteErrorStart: 'The new instance did not become ready. Try again or follow the tutorial.',
        remoteShortcutFailed: 'Could not create the Desktop shortcut. The current host is still running. Uncheck the option and try again, or follow the tutorial.',
        remoteManualIntro: 'On this system, run the commands below to serve DSH Web through Tailscale:',
        remoteManualStop: 'Stop the current DSH Web host first.',
        remoteTutorial: 'Open the tutorial on GitHub',
        remoteRetry: 'Check again',
        remoteStatusFailed: 'Could not read the current state.',
        remoteTutorialUrl: 'https://github.com/tiagobandeira/dsh-session-flows/blob/dev/docs/WEB-MOBILE.md',
      },
      pt: {
        panel: 'Fluxos',
        sidebarUnread: 'Notificações não lidas: {count}',
        eyebrow: 'Fluxo de trabalho',
        title: 'Fluxos entre sessões',
        subtitle: 'Fluxos de trabalho entre sessões de workspaces diferentes.',
        refresh: 'Atualizar',
        refreshing: 'Atualizando…',
        loading: 'Carregando fluxos…',
        loadError: 'Não foi possível carregar os fluxos',
        retry: 'Tentar novamente',
        flow: 'Fluxo',
        contacts: 'Contatos',
        contactDetails: 'Detalhes do contato',
        sessions: 'Sessões',
        workspace: 'Workspace',
        sessionId: 'ID da sessão',
        noRole: 'Sem descrição',
        untitledSession: 'Sessão sem título',
        selectContact: 'Selecione um contato',
        selectContactHint: 'Escolha um contato do fluxo selecionado para ver as sessões.',
        emptyTitle: 'Nenhum fluxo encontrado',
        emptyHint: 'Crie um fluxo pelo botão Novo fluxo, ou adicione arquivos .json à pasta de fluxos e clique em Atualizar.',
        errorsTitle: 'Alguns arquivos foram ignorados',
        folder: 'Pasta dos fluxos',
        file: 'Arquivo',
        general: 'Geral',
        networkError: 'Não foi possível falar com o Harness.',
        unauthenticated: 'A sessão deste navegador não está autenticada. Recarregue o Harness e tente novamente.',
        httpError: 'O servidor respondeu com um erro.',
        responseError: 'A resposta do plugin não tem o formato esperado.',
        back: 'Voltar aos contatos',
        close: 'Fechar',
        newFlow: 'Novo fluxo',
        editFlow: 'Editar fluxo',
        cancel: 'Cancelar',
        editFlowBlocked: 'Resolva o conflito das instruções antes de editar o fluxo.',
        catalogError: 'Não foi possível carregar workspaces e sessões. Atualize o painel e tente de novo.',
        catalogLoading: 'Carregando workspaces e sessões…',
        finishSessionDraft: 'Crie ou cancele esta nova sessão DSH antes de salvar o fluxo.',
        discardFlowChanges: 'Descartar as alterações não salvas do fluxo?',
        sessionTitleNotApplied: 'A sessão foi criada, mas o título não pôde ser aplicado no DSH.',
        createWithAi: 'Criar com IA',
        aiHint: 'Descreva o objetivo do fluxo. A IA propõe contatos, personas e escolhe sessões existentes; revise antes de salvar. Ela não cria sessões novas.',
        aiPlaceholder: 'Ex.: fluxo para desenvolver formulários com backend, frontend e gerente.',
        aiGenerate: 'Gerar fluxo',
        aiGenerating: 'Gerando…',
        aiReplace: 'Substituir o conteúdo atual do editor pelo fluxo gerado pela IA?',
        aiApplied: 'Fluxo sugerido pela IA aplicado. Revise e salve.',
        aiObjectiveRequired: 'Descreva o objetivo do fluxo.',
        aiObjectiveTooLong: 'O objetivo é longo demais.',
        aiSessionsRequired: 'Não há sessões disponíveis para a IA escolher.',
        aiInvalidProposal: 'A IA devolveu uma proposta inválida. Tente novamente.',
        aiUnavailable: 'A IA não está disponível neste Host.',
        aiGenerationFailed: 'Não foi possível gerar o fluxo com IA.',
        flowEditorHint: 'O fluxo escolhe os contatos e as instruções do trabalho. Um contato tem nome, persona e uma ou mais sessões DSH.',
        flowName: 'Nome do fluxo',
        addContact: 'Adicionar contato',
        removeContact: 'Remover contato',
        noContacts: 'Nenhum contato ainda.',
        contactName: 'Nome do contato',
        contactRole: 'Papel',
        contactPersona: 'Persona / instruções',
        contactSessions: 'Sessões DSH',
        sessionAlias: 'Apelido da sessão no fluxo',
        pickSession: 'Escolher sessão DSH',
        pickSessionHint: 'Filtre por workspace e busque pelo título da sessão.',
        allWorkspaces: 'Todos os workspaces',
        searchSession: 'Buscar sessões…',
        sessionCount: 'Sessões: {count}',
        noSessionResults: 'Nenhuma sessão encontrada.',
        add: 'Adicionar',
        noContactSessions: 'Nenhuma sessão ainda.',
        removeSession: 'Remover sessão',
        addSession: 'Adicionar sessão',
        newSession: 'Nova sessão DSH…',
        newSessionTitle: 'Título da sessão DSH',
        newSessionWorkspace: 'Workspace',
        newSessionPreset: 'Preset de agente do DSH (opcional)',
        defaultPreset: 'Padrão do DSH',
        newSessionHint: 'Cria uma sessão real do DSH no workspace. O título aparece na barra lateral do DSH; o preset só define a base do novo agente, enquanto a persona do contato fica no fluxo.',
        createSession: 'Criar sessão',
        creatingSession: 'Criando sessão…',
        sessionCreateFailed: 'Não foi possível criar a sessão DSH.',
        saveFlow: 'Salvar fluxo',
        savingFlow: 'Salvando…',
        flowSaveFailed: 'Não foi possível salvar o fluxo.',
        flowIdInvalid: 'Nome de arquivo de fluxo inválido.',
        workspaceRequired: 'Selecione um workspace.',
        copyContact: 'Reutilizar contato de outro fluxo',
        copyContactPlaceholder: 'Selecione um contato…',
        copyContactAction: 'Adicionar cópia',
        noCopyCandidates: 'Nenhum contato disponível para copiar.',
        contactSelected: 'Contato selecionado: {name}',
        missingTitle: 'Pasta de fluxos não encontrada',
        missingHint: 'Verifique se a pasta existe e pode ser lida. O caminho esperado é mostrado abaixo.',
        noValidTitle: 'Nenhum fluxo válido',
        noValidHint: 'Corrija os erros acima e clique em Atualizar.',
        errUnknown: 'Erro desconhecido neste arquivo.',
        errFileTooLarge: 'O arquivo excede o limite de 1 MiB.',
        errFileRead: 'Não foi possível ler o arquivo.',
        errInvalidJson: 'JSON inválido. Verifique vírgulas, aspas e chaves.',
        errInvalidJsonAt: 'JSON inválido na linha {line}, coluna {column}. Verifique vírgulas, aspas e chaves.',
        errRootNotObject: 'A raiz do arquivo deve ser um objeto JSON.',
        errNameInvalid: '"name" é obrigatório e deve ser um texto não vazio.',
        errInstructionsInvalid: '"instructions" deve ser um texto.',
        errAgentsInvalid: '"agents" deve ser uma lista com pelo menos um contato.',
        errAgentInvalid: 'O contato {agent} deve ser um objeto.',
        errAgentNameInvalid: 'O contato {agent} precisa de um "name" não vazio.',
        errAgentNameDuplicate: 'O contato {agent} repete o nome "{name}".',
        errAgentRoleInvalid: 'O "role" do contato {agent} deve ser um texto.',
        errAgentInstructionsInvalid: 'As "instructions" do contato {agent} devem ser um texto.',
        errAgentSessionsInvalid: 'O contato {agent} precisa de pelo menos uma sessão em "sessions".',
        errSessionInvalid: 'A sessão {session} do contato {agent} deve ser um objeto.',
        errSessionWorkspaceInvalid: 'A sessão {session} do contato {agent} precisa de um "workspace" não vazio.',
        errSessionIdInvalid: 'A sessão {session} do contato {agent} precisa de um "session" não vazio.',
        errSessionLabelInvalid: 'O "label" da sessão {session} do contato {agent} deve ser um texto.',
        errSessionDuplicate: 'A sessão {session} do contato {agent} repete uma sessão já ligada a outro contato.',
        errWorkspaceNotFound: 'O workspace não foi encontrado no DSH.',
        errSessionNotFound: 'A sessão não foi encontrada no workspace.',
        session: 'Sessão',
        openNativeSession: 'Abrir sessão',
        statusFree: 'livre',
        statusBusy: 'ocupado',
        statusApproval: 'aguardando aprovação',
        approvalNotice: 'Esta sessão está aguardando sua aprovação no DSH. Abra a sessão real e aprove a operação para o fluxo continuar.',
        actionDialogTitle: 'Confirmar pedido de ação?',
        actionDialogIntro: 'Um agente pede para executar uma ação em outra sessão.',
        actionFlow: 'Fluxo',
        actionSource: 'Origem',
        actionTarget: 'Destino',
        actionRequest: 'Pedido',
        actionWarning: 'Ao permitir, o pedido será enviado à sessão de destino, cujo agente poderá alterar arquivos no workspace dela. A sessão de destino ainda pode pedir aprovação própria no DSH; se isso acontecer, abra a sessão real para aprovar.',
        actionAllow: 'Permitir e enviar',
        actionDeny: 'Negar',
        actionSending: 'Enviando…',
        actionDecisionFailed: 'Não foi possível registrar a decisão.',
        actionExpired: 'Este pedido expirou.',
        group: 'Grupo',
        groupHint: 'Visão leve do que cada contato está fazendo. Clique em um contato para abrir a conversa.',
        groupSummary: '{total} contatos · {working} trabalhando · {waiting} aguardando',
        groupWorking: 'Trabalhando',
        groupAnswering: 'Respondendo a {name}',
        groupAnsweringUnknown: 'Preparando resposta',
        groupWaitingReply: 'Aguardando resposta de {name}',
        groupWaitingReplyUnknown: 'Aguardando resposta',
        groupActionPermission: 'Aguardando sua permissão',
        groupActivity: 'Atividade recente',
        groupActivityHint: 'Clique para abrir o contato',
        groupActivityLoading: 'Carregando atividades…',
        groupActivityError: 'Não foi possível carregar as atividades.',
        groupActivityEmpty: 'Ainda não há atividades neste fluxo.',
        groupNoStatus: 'Sem atividade recente.',
        groupOpenContact: 'Abrir conversa com {name}',
        groupActivityAsk: '{actor} perguntou a {target}',
        groupActivityReply: '{actor} respondeu a {target}',
        groupActivitySend: '{actor} enviou uma mensagem a {target}',
        groupActivityAction: '{actor} pediu uma ação a {target}',
        groupActivityActionDenied: '{actor} teve uma ação negada para {target}',
        groupActivityActionCancelled: 'A ação de {actor} para {target} foi cancelada',
        groupActivityStatus: 'Status de {actor}',
        groupActivityGeneric: 'Atividade de {actor}',
        statusChecking: 'verificando…',
        groupShortApproval: 'aprovação',
        groupShortPermission: 'permissão',
        groupShortAnswering: 'respondendo',
        groupShortWaiting: 'aguardando',
        groupShortChecking: 'verificando',
        groupShortWorking: 'trabalhando',
        groupShortFree: 'livre',
        groupSummaryContacts: '{count} contatos',
        groupSummaryWorking: '{count} trabalhando',
        groupSummaryWaiting: '{count} aguardando',
        groupSummaryChecking: '{count} verificando',
        groupApprovalBanner: '{name} espera sua aprovação',
        groupPermissionBanner: '{name} tem uma ação aguardando sua permissão',
        groupUpdatedAt: 'atualizado {time}',
        groupOpen: 'Abrir',
        statusWaiting: 'aguardando resposta',
        statusUnavailable: 'indisponível',
        conversation: 'Conversa',
        queue: 'Fila',
        you: 'Você',
        chatMessage: 'Mensagem para a sessão',
        chatPlaceholder: 'Digite sua mensagem… Use @ para mencionar.',
        chatPlaceholderSession: 'Mensagem em {session}… Use @ para mencionar.',
        replyInSession: 'Resposta em {session}',
        view: 'Ver',
        queueCount: 'Na fila ({count})',
        chatHint: 'Use @ para mencionar outro agente e pedir que ele consulte ou envie. Sem @, a mensagem vai para a sessão atual.',
        chatSend: 'Enviar',
        chatSending: 'Enviando…',
        chatSent: 'Mensagem enviada.',
        chatMentions: 'Participantes do fluxo',
        codeCopy: 'Copiar',
        codeCopied: 'Copiado',
        codeBlock: 'Código',
        chatSessionNotFound: 'A sessão não está mais disponível.',
        newMessage: 'Nova mensagem',
        newMessages: 'Novas mensagens',
        today: 'Hoje',
        yesterday: 'Ontem',
        unreadCount: 'Não lidas: {count}',
        pendingCount: 'Aguardando: {count}',
        pendingShort: 'aguard. {count}',
        flowMessageFrom: 'Fluxo: de {from} → para {to}',
        flowMessageReply: 'Resposta de {from} → para {to}',
        flowReceivedFrom: 'De {agent} › {session}',
        flowReplyReceivedFrom: 'Resposta de {agent} › {session}',
        flowSentTo: 'Para {agent} › {session}',
        noMessages: 'Sem mensagens.',
        queueEmpty: 'Nada na fila.',
        loadingConversation: 'Carregando conversa…',
        conversationError: 'Não foi possível carregar a conversa.',
        partialHistory: 'Mostrando as mensagens mais recentes.',
        compactConversation: 'Últimas mensagens',
        sessionNotAvailableHint: 'Corrija o workspace ou o ID da sessão no JSON do fluxo.',
        noSession: 'Este contato não tem sessão configurada.',
        liveConnecting: 'Conectando atualizações em tempo real…',
        liveReconnecting: 'Tempo real indisponível. Tentando reconectar…',
        queueUnavailable: 'Fila indisponível.',
        queueNonText: 'Inclui conteúdo não textual.',
        queueCancel: 'Cancelar',
        queueCancelling: 'Cancelando…',
        queueCancelError: 'Não foi possível remover a mensagem da fila.',
        queueCancelGone: 'A mensagem já saiu da fila.',
        queueCancelNotManaged: 'A mensagem não foi enviada pelo painel.',
        flowInstructions: 'Instruções extras do fluxo',
        flowInstructionsHint: 'Aplicadas ao prompt do sistema de todos os agentes deste fluxo, sem substituir o prompt-base. Salvas no JSON do fluxo.',
        save: 'Salvar',
        discard: 'Descartar',
        saving: 'Salvando…',
        saved: 'Instruções salvas.',
        saveError: 'Não foi possível salvar as instruções.',
        unsaved: 'Alterações não salvas.',
        unsavedShort: 'Não salvo',
        savedShort: 'Salvo',
        errorShort: 'Erro',
        conflictShort: 'Conflito',
        saveConflict: 'As instruções mudaram em outra aba ou editor.',
        saveConflictHint: 'Compare com a versão atual do arquivo e escolha o que manter.',
        currentFileInstructions: 'Versão atual no arquivo',
        useServerVersion: 'Usar versão do arquivo',
        overwriteFile: 'Salvar mesmo assim',
        flowNotFound: 'O fluxo não existe mais na pasta.',
        saveTooLarge: 'As instruções deixariam o arquivo do fluxo acima de 1 MiB.',
        forbiddenAction: 'O servidor recusou a ação. Recarregue a página e tente novamente.',
        saveWriteFailed: 'Não foi possível gravar o JSON do fluxo.',
        sendError: 'Não foi possível enviar a mensagem.',
        sendEmpty: 'A mensagem está vazia.',
        sendTooLong: 'A mensagem excede o limite de 32.000 caracteres.',
        sendNoModel: 'A sessão ainda não tem modelo selecionado.',
        sendBusy: 'A sessão não aceitou a mensagem agora.',
        sendUncertain: 'Não foi possível confirmar o envio. Tente novamente; a mesma mensagem não será duplicada.',
        queueCancelled: 'Mensagem removida da fila.',
        pwaOpen: 'Abrir PWA',
        pwaTitle: 'Abrir Session Flows',
        pwaDescription: 'A PWA é servida por este mesmo host DSH Web em /session-flows-app/.',
        pwaOpenPc: 'Abrir neste computador',
        pwaCopy: 'Copiar link',
        pwaCopied: 'Link copiado.',
        pwaCopyFailed: 'Não foi possível copiar. Selecione o link e copie manualmente.',
        pwaLinkLabel: 'Link da PWA',
        pwaQrLabel: 'QR para abrir a PWA no celular',
        pwaQrUnavailable: 'O QR não carregou. Atualize esta página ou reinicie o Host.',
        pwaLocalWarning: 'Este endereço é local. Para o celular, acesse o DSH Web por um endereço HTTPS público, como o Tailscale, ou configure essa exposição.',
        pwaPublicAccess: 'Endereço público do DSH Web detectado.',
        pwaLocalAccess: 'DSH Web local: o celular não alcança este endereço.',
        pwaStatus: 'Status',
        pwaRouteActive: 'Rota da PWA ativa neste host.',
        pwaProxyActive: 'Proxy local (Android) ativo na porta {port}.',
        pwaProxyInactive: 'Proxy local (Android) não está rodando.',
        pwaProxyUnknown: 'Proxy local (Android): status indisponível.',
        pwaStatusFailed: 'Não foi possível consultar o status completo do host.',
        pwaPairingNote: 'O QR abre a PWA. O primeiro acesso do celular continua usando o pareamento oficial do DSH.',
        pwaClose: 'Fechar',
        pwaWebOnly: 'Abrir a PWA só funciona na versão Web do DSH.',
        remoteEnable: 'Ativar dispositivo remoto',
        remoteDisable: 'Desativar dispositivo remoto',
        remoteDisableTitle: 'Desativar dispositivo remoto?',
        remoteDisableBody: 'Isto encerra o host DSH Web remoto. Esta aba e os dispositivos conectados perderão o acesso. O Tailscale Serve continua configurado; para usar o DSH localmente de novo, inicie o DSH Web pelo terminal ou pelo atalho do Desktop.',
        remoteDisableWorking: 'Encerrando o host DSH Web remoto…',
        remoteDisableDone: 'O host remoto está sendo encerrado. Esta página vai desconectar; você pode fechar a janela.',
        remoteDisableError: 'Não foi possível confirmar o pedido de encerramento. Se o host continuar ativo, tente novamente.',
        remoteTitle: 'Ativar dispositivo remoto',
        remoteChecking: 'Verificando o Tailscale...',
        remoteTailscaleMissing: 'O Tailscale não foi encontrado. Instale e conecte o Tailscale no PC e no celular primeiro.',
        remoteTailscaleDisconnected: 'O Tailscale está instalado, mas não conectado. Conecte o PC e o celular primeiro.',
        remoteTailscaleNoDns: 'O Tailscale está conectado, mas o MagicDNS não está disponível.',
        remoteTailscaleUnavailable: 'Não foi possível verificar o Tailscale. Verifique a instalação e siga o tutorial.',
        remoteTailscaleCancelled: 'A permissão do Tailscale foi cancelada.',
        remoteTailscaleSetupFailed: 'Não foi possível configurar o Tailscale Serve. Verifique se o Tailscale está conectado e tente novamente.',
        remoteAlreadyActive: 'O acesso remoto já está ativo neste host.',
        remoteWarningTitle: 'Reiniciar o host Web?',
        remoteWarning: 'Esta ação para o host DSH Web atual e inicia uma nova instância com Tailscale e HTTPS. A aba atual será desconectada e uma nova janela HTTPS será aberta automaticamente. Fluxos e sessões continuam no mesmo perfil.',
        remoteSetupUac: 'O Windows pode pedir permissão para o Tailscale Serve.',
        remoteAddressChange: 'O endereço local ({url}) deixa de ser usado; a nova janela abre no endereço HTTPS da sua tailnet.',
        remoteDontAskAgain: 'Não perguntar novamente',
        remoteCreateShortcut: 'Criar atalho no Desktop para iniciar direto no HTTPS',
        remoteShortcutNote: 'O atalho no Desktop inicia uma instância HTTPS com o mesmo perfil; o Tailscale Serve continua configurado. Feche o host local antes de usá-lo.',
        remoteConfirm: 'Reiniciar e abrir HTTPS',
        remoteCancel: 'Cancelar',
        remoteClose: 'Fechar',
        remoteConfiguring: 'Configurando o Tailscale... Confirme o pedido de permissão do Windows se ele aparecer.',
        remoteRestarting: 'Reiniciando o servidor DSH Web... A nova janela HTTPS abrirá automaticamente.',
        remoteActivating: 'Ativando acesso remoto...',
        remoteErrorTitle: 'Não foi possível ativar o acesso remoto',
        remoteErrorKept: 'O host atual continua ativo. Nada foi reiniciado.',
        remoteErrorStart: 'A nova instância não ficou pronta. Tente novamente ou siga o tutorial.',
        remoteShortcutFailed: 'Não foi possível criar o atalho no Desktop. O host atual continua ativo. Desmarque a opção e tente novamente, ou siga o tutorial.',
        remoteManualIntro: 'Neste sistema, execute os comandos abaixo para disponibilizar o DSH Web via Tailscale:',
        remoteManualStop: 'Pare o host DSH Web atual antes de iniciar o novo.',
        remoteTutorial: 'Abrir tutorial no GitHub',
        remoteRetry: 'Verificar novamente',
        remoteStatusFailed: 'Não foi possível consultar o estado atual.',
        remoteTutorialUrl: 'https://github.com/tiagobandeira/dsh-session-flows/blob/dev/docs/WEB-MOBILE.pt.md',
      },
    }

    const CSS = String.raw`
      .sfp-page {
        box-sizing: border-box;
        width: 100%;
        max-width: 100%;
        min-width: 0;
        height: 100%;
        min-height: 100%;
        overflow: auto;
        padding: calc(var(--dsh-frame-top-clearance, 0px) + 24px) clamp(16px, 3vw, 40px) 32px;
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 1.45;
      }
      .sfp-shell {
        width: 100%;
        max-width: 1180px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .sfp-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
      }
      .sfp-heading { min-width: 0; }
      .sfp-heading-row {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        min-width: 0;
      }
      .sfp-heading-icon {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
      }
      .sfp-heading-icon svg { display: block; }
      .sfp-heading-copy { min-width: 0; }
      .sfp-eyebrow {
        display: block;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.08em;
        text-transform: uppercase;
      }
      .sfp-title {
        margin: 4px 0 6px;
        font-size: 22px;
        font-weight: 650;
        line-height: 1.25;
        letter-spacing: -0.01em;
      }
      .sfp-subtitle {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sfp-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 36px;
        padding: 0 13px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-weight: 550;
        cursor: pointer;
        transition: background-color 120ms ease, border-color 120ms ease, opacity 120ms ease;
      }
      .sfp-button:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .sfp-button:disabled { opacity: 0.55; cursor: default; }
      .sfp-button-spinner {
        width: 13px;
        height: 13px;
        border-width: 2px;
      }
      .sfp-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px 20px;
      }
      .sfp-instructions {
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-instructions > summary {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 11px 14px;
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        font-weight: 650;
        cursor: pointer;
        list-style: none;
      }
      .sfp-instructions > summary::-webkit-details-marker { display: none; }
      .sfp-instructions > summary::before {
        content: '';
        flex: none;
        width: 6px;
        height: 6px;
        border-right: 1.5px solid var(--dsw-alias-label-secondary);
        border-bottom: 1.5px solid var(--dsw-alias-label-secondary);
        transform: rotate(-45deg);
        transition: transform 120ms ease;
      }
      .sfp-instructions[open] > summary::before {
        transform: rotate(45deg);
      }
      .sfp-instructions-summary-status {
        margin-left: 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
      }
      .sfp-instructions-summary-status[data-kind="unsaved"] { color: var(--dsw-alias-state-warn-primary); }
      .sfp-instructions-summary-status[data-kind="saved"] { color: var(--dsw-alias-state-success-primary); }
      .sfp-instructions-summary-status[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
      .sfp-instructions[open] > summary {
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .sfp-instructions-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px 14px;
      }
      .sfp-instructions-hint {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .sfp-textarea {
        box-sizing: border-box;
        width: 100%;
        min-height: 104px;
        padding: 10px 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 12px;
        line-height: 1.5;
        resize: vertical;
      }
      .sfp-instructions-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .sfp-instructions-status {
        font-size: 12px;
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-instructions-status[data-kind="saved"] { color: var(--dsw-alias-state-success-primary); }
      .sfp-instructions-status[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
      .sfp-instructions-conflict {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-base);
      }
      .sfp-instructions-current {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sfp-instructions-current-text {
        max-height: 160px;
        margin: 0;
        padding: 8px 10px;
        overflow: auto;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
        font-size: 11px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .sfp-compose-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .sfp-composer .sfp-select {
        width: 100%;
        min-width: 0;
      }
      .sfp-button-small {
        min-height: 32px;
        padding: 0 9px;
        border-radius: 7px;
        font-size: 11px;
      }
      .sfp-flow-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: min(260px, 100%);
      }
      .sfp-field-label {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        font-weight: 600;
      }
      .sfp-select {
        min-width: 220px;
        min-height: 40px;
        padding: 0 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        cursor: pointer;
      }
      .sfp-folder {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
        max-width: min(560px, 100%);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-folder-label { flex: none; font-weight: 600; }
      .sfp-folder-path {
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
      }
      .sfp-layout {
        display: grid;
        grid-template-columns: minmax(210px, 250px) minmax(0, 1fr);
        gap: 14px;
        align-items: start;
      }
      .sfp-card {
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 14px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-sidebar {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 10px;
      }
      .sfp-section-label {
        margin: 6px 8px 8px;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.06em;
        text-transform: uppercase;
      }
      .sfp-contact {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        padding: 9px 8px;
        border: 1px solid transparent;
        border-radius: 10px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .sfp-contact:hover { background: var(--dsw-alias-bg-layer-2); }
      .sfp-contact[aria-pressed="true"] {
        border-color: var(--dsw-alias-border-l1);
        background: var(--dsw-alias-bg-layer-2);
        box-shadow: inset 2px 0 0 var(--dsw-alias-brand-primary);
      }
      .sfp-avatar {
        display: flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 34px;
        height: 34px;
        border-radius: 50%;
        background: var(--dsw-alias-label-primary);
        color: var(--dsw-alias-bg-base);
        font-size: 12px;
        font-weight: 650;
      }
      .sfp-avatar-large {
        width: 44px;
        height: 44px;
        font-size: 15px;
      }
      .sfp-contact-text {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .sfp-contact-name,
      .sfp-contact-role {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-contact-name { font-weight: 600; }
      .sfp-contact-role {
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .sfp-contact-name-row,
      .sfp-contact-role-row {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
      }
      .sfp-contact-name { flex: 0 1 auto; min-width: 0; }
      .sfp-contact-role { flex: 1 1 auto; min-width: 0; }
      .sfp-unread-badge {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        min-width: 18px;
        height: 18px;
        padding: 0 5px;
        border-radius: 999px;
        background: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-bg-base);
        font-size: 10px;
        font-weight: 700;
        line-height: 1;
      }
      .sfp-pending-badge {
        flex: none;
        padding: 1px 6px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 999px;
        color: var(--dsw-alias-label-secondary);
        font-size: 10px;
        line-height: 1.4;
        white-space: nowrap;
      }
      .sfp-contact > .sfp-status { align-self: center; }
      .sfp-contact-session {
        overflow: hidden;
        color: var(--dsw-alias-label-tertiary);
        font-size: 11px;
        line-height: 1.35;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-detail {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-height: 220px;
        padding: 20px;
        container-type: inline-size;
      }
      .sfp-detail-head {
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .sfp-detail-copy {
        flex: 1;
        min-width: 0;
      }
      .sfp-detail-name {
        margin: 0;
        font-size: 18px;
        line-height: 1.3;
      }
      .sfp-detail-role {
        margin: 4px 0 0;
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-status {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex: none;
        font-size: 11px;
        font-weight: 650;
        white-space: nowrap;
      }
      .sfp-status-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: currentColor;
      }
      .sfp-status-free { color: var(--dsw-alias-state-success-primary); }
      .sfp-status-busy { color: var(--dsw-alias-state-warn-primary); }
      .sfp-status-approval { color: var(--dsw-alias-state-business-primary); }
      .sfp-status-waiting { color: var(--dsw-alias-label-secondary); }
      .sfp-status-checking { color: var(--dsw-alias-label-secondary); }
      .sfp-status-unavailable { color: var(--dsw-alias-state-error-primary); }
      .sfp-detail-head > .sfp-status { margin-left: auto; }
      .sfp-approval-notice {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin: 10px 14px 0;
        padding: 10px 12px;
        border: 1px solid var(--dsw-alias-state-business-primary);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-approval-text {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 12px;
        line-height: 1.5;
      }
      .sfp-action-overlay {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgb(0 0 0 / 55%);
      }
      .sfp-action-dialog {
        display: flex;
        flex-direction: column;
        gap: 10px;
        box-sizing: border-box;
        width: min(560px, 100%);
        max-height: calc(100dvh - 32px);
        padding: 16px;
        overflow: auto;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 14px;
        background: var(--dsw-alias-bg-base);
        box-shadow: 0 18px 48px rgb(0 0 0 / 40%);
      }
      .sfp-action-intro,
      .sfp-action-warning {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.5;
      }
      .sfp-action-warning { color: var(--dsw-alias-state-warn-primary); }
      .sfp-action-meta {
        display: grid;
        grid-template-columns: max-content minmax(0, 1fr);
        gap: 6px 10px;
        margin: 0;
        font-size: 12px;
        line-height: 1.5;
      }
      .sfp-action-meta dt {
        color: var(--dsw-alias-label-secondary);
        font-weight: 600;
      }
      .sfp-action-meta dd {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .sfp-action-request-label {
        margin: 0;
        font-size: 12px;
        font-weight: 600;
      }
      .sfp-action-request-text {
        max-height: 200px;
        margin: 0;
        padding: 10px 12px;
        overflow: auto;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 12px;
        line-height: 1.5;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .sfp-action-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .sfp-group-contact {
        margin-bottom: 8px;
        border-bottom: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px 10px 0 0;
      }
      .sfp-group-avatar {
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-brand-primary);
      }
      .sfp-group-room {
        display: flex;
        flex-direction: column;
        gap: 12px;
        overflow-y: auto;
        padding: 16px;
      }
      .sfp-group-head {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        flex-wrap: wrap;
      }
      .sfp-group-head-copy {
        flex: 1;
        min-width: 0;
      }
      .sfp-group-head-copy .sfp-panel-title { margin: 0; }
      .sfp-group-summary {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        white-space: nowrap;
      }
      .sfp-group-board {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 10px;
      }
      .sfp-group-card {
        display: flex;
        flex-direction: column;
        gap: 7px;
        min-width: 0;
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .sfp-group-card:hover { background: var(--dsw-alias-bg-layer-2); }
      .sfp-group-card:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .sfp-group-card-head {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .sfp-group-card-copy {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .sfp-group-card-name,
      .sfp-group-card-role {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-group-card-name { font-size: 12px; }
      .sfp-group-card-role {
        color: var(--dsw-alias-label-secondary);
        font-size: 10px;
      }
      .sfp-group-state {
        flex: none;
        padding: 2px 7px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 600;
        white-space: nowrap;
      }
      .sfp-group-state-free { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); }
      .sfp-group-state-working { background: var(--dsw-alias-state-business-secondary); color: var(--dsw-alias-label-primary); }
      .sfp-group-state-waiting { background: var(--dsw-alias-state-warn-secondary); color: var(--dsw-alias-label-primary); }
      .sfp-group-state-approval { background: var(--dsw-alias-state-business-primary); color: var(--dsw-alias-label-foreground); }
      .sfp-group-state-answering { background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); }
      .sfp-group-card-status {
        display: -webkit-box;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.45;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 3;
      }
      .sfp-group-card-time {
        color: var(--dsw-alias-label-tertiary);
        font-size: 10px;
      }
      .sfp-group-feed {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .sfp-group-feed-head {
        display: flex;
        align-items: baseline;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sfp-group-feed-title { margin: 0; font-size: 13px; }
      .sfp-group-feed-hint { color: var(--dsw-alias-label-secondary); font-size: 11px; }
      .sfp-group-feed-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .sfp-group-event {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        align-items: start;
        gap: 8px;
        width: 100%;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .sfp-group-event:hover:not(:disabled) { background: var(--dsw-alias-bg-layer-2); }
      .sfp-group-event:disabled { cursor: default; }
      .sfp-group-event-time {
        color: var(--dsw-alias-label-tertiary);
        font-size: 10px;
        white-space: nowrap;
      }
      .sfp-group-event-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .sfp-group-event-head {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
      }
      .sfp-group-event-text {
        display: -webkit-box;
        overflow: hidden;
        font-size: 12px;
        line-height: 1.45;
        -webkit-box-orient: vertical;
        -webkit-line-clamp: 2;
        overflow-wrap: anywhere;
      }
      .sfp-group-event-open {
        color: var(--dsw-alias-label-tertiary);
        font-size: 16px;
        line-height: 1;
      }
      .sfp-group-room {
        height: min(78dvh, 820px);
        min-height: 420px;
        overflow: hidden;
      }
      .sfp-group-head { align-items: center; }
      .sfp-group-flow-name {
        margin: 3px 0 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 13px;
        overflow-wrap: anywhere;
      }
      .sfp-group-people {
        display: flex;
        flex: none;
        gap: 16px;
        align-items: flex-start;
        padding: 2px 2px 6px;
        overflow-x: auto;
      }
      .sfp-group-person {
        display: flex;
        flex: 0 0 auto;
        flex-direction: column;
        align-items: center;
        gap: 5px;
        min-width: 58px;
        padding: 4px;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        cursor: pointer;
      }
      .sfp-group-person:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; border-radius: 10px; }
      .sfp-group-person-avatar {
        width: 48px;
        height: 48px;
        border: 3px solid var(--dsw-alias-label-tertiary);
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
      }
      .sfp-group-person-free .sfp-group-person-avatar { border-color: var(--dsw-alias-state-success-primary); }
      .sfp-group-person-free .sfp-group-person-label { color: var(--dsw-alias-state-success-primary); }
      .sfp-group-person-working .sfp-group-person-avatar,
      .sfp-group-person-answering .sfp-group-person-avatar { border-color: var(--dsw-alias-state-warn-primary); }
      .sfp-group-person-working .sfp-group-person-label,
      .sfp-group-person-answering .sfp-group-person-label { color: var(--dsw-alias-state-warn-primary); }
      .sfp-group-person-approval .sfp-group-person-avatar,
      .sfp-group-person-permission .sfp-group-person-avatar { border-color: var(--dsw-alias-state-business-primary); }
      .sfp-group-person-approval .sfp-group-person-label,
      .sfp-group-person-permission .sfp-group-person-label { color: var(--dsw-alias-state-business-primary); }
      .sfp-group-person-waiting .sfp-group-person-avatar,
      .sfp-group-person-unknown .sfp-group-person-avatar { border-color: var(--dsw-alias-label-tertiary); }
      .sfp-group-person-waiting .sfp-group-person-label,
      .sfp-group-person-unknown .sfp-group-person-label { color: var(--dsw-alias-label-secondary); }
      .sfp-group-person-label {
        max-width: 70px;
        overflow: hidden;
        font-size: 11px;
        line-height: 1.25;
        text-align: center;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-group-banners {
        display: flex;
        flex: none;
        flex-direction: column;
        gap: 8px;
      }
      .sfp-group-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 11px 14px;
        border: 1px solid var(--dsw-alias-state-business-primary);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-group-banner-permission { border-color: var(--dsw-alias-state-warn-primary); }
      .sfp-group-banner-text {
        flex: 1;
        min-width: 0;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.4;
        overflow-wrap: anywhere;
      }
      .sfp-group-banner-button {
        flex: none;
        padding: 8px 18px;
        border: 0;
        border-radius: 8px;
        background: var(--dsw-alias-state-business-primary);
        color: #fff;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .sfp-group-banner-button:hover {
        background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 86%, #000);
      }
      .sfp-group-banner-button:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .sfp-group-feed {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 10px;
        min-height: 0;
        overflow-y: auto;
        padding: 2px 2px 0;
      }
      .sfp-group-messages {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin: auto 0 0;
        padding: 0;
        list-style: none;
      }
      .sfp-group-date {
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        margin: 4px 0 0;
        color: var(--dsw-alias-label-tertiary);
        font-size: 10px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .sfp-group-date::before,
      .sfp-group-date::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--dsw-alias-border-l1);
      }
      .sfp-group-new {
        position: sticky;
        bottom: 6px;
        align-self: center;
        z-index: 2;
        min-height: 30px;
        padding: 4px 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 999px;
        background: var(--dsw-alias-bg-layer-2);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
        font: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .sfp-group-new:hover { background: var(--dsw-alias-bg-layer-1); }
      .sfp-group-new:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .sfp-group-message {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        width: 100%;
        padding: 0;
        border: 0;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .sfp-group-message:disabled { cursor: default; }
      .sfp-group-message-avatar {
        width: 32px;
        height: 32px;
        font-size: 11px;
      }
      .sfp-group-message-bubble {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
        padding: 9px 12px 7px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-group-message:hover:not(:disabled) .sfp-group-message-bubble { background: var(--dsw-alias-bg-layer-2); }
      .sfp-group-message-meta {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        line-height: 1.35;
        overflow-wrap: anywhere;
      }
      .sfp-group-message-text {
        font-size: 13px;
        line-height: 1.45;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
      }
      .sfp-group-message-time {
        align-self: flex-end;
        color: var(--dsw-alias-label-tertiary);
        font-size: 10px;
        white-space: nowrap;
      }
      .sfp-session-row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 10px;
      }
      .sfp-session-control {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 6px;
        min-width: min(220px, 100%);
      }
      .sfp-session-select { width: 100%; min-width: 0; }
      .sfp-session-tabs-row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .sfp-session-tabs {
        display: flex;
        flex: 1;
        align-items: center;
        gap: 2px;
        min-width: 0;
        overflow-x: auto;
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .sfp-session-tab {
        display: inline-flex;
        flex: 0 0 auto;
        align-items: center;
        gap: 6px;
        padding: 8px 10px;
        border: 0;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .sfp-session-tab:hover { color: var(--dsw-alias-label-primary); }
      .sfp-session-tab.is-selected {
        border-bottom-color: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-label-primary);
        font-weight: 600;
      }
      .sfp-session-tab:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: -2px;
      }
      .sfp-session-dot {
        flex: none;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--dsw-alias-label-tertiary);
      }
      .sfp-session-dot-free { background: var(--dsw-alias-state-success-primary); }
      .sfp-session-dot-busy { background: var(--dsw-alias-state-warn-primary); }
      .sfp-session-dot-approval { background: var(--dsw-alias-state-business-primary); }
      .sfp-session-dot-waiting,
      .sfp-session-dot-checking,
      .sfp-session-dot-unavailable { background: var(--dsw-alias-label-tertiary); }
      .sfp-session-tab-title {
        max-width: 190px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-session-open { flex: none; }
      .sfp-session-reply-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-session-reply-text {
        flex: 1;
        min-width: 0;
        font-size: 12px;
        font-weight: 600;
        overflow-wrap: anywhere;
      }
      .sfp-session-reply-view { flex: none; }
      .sfp-workspace-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-detail-body {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
        align-items: start;
      }
      .sfp-panel {
        display: flex;
        flex-direction: column;
        min-width: 0;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 11px;
        background: var(--dsw-alias-bg-base);
      }
      .sfp-conversation {
        min-height: 220px;
        max-height: min(58vh, 620px);
      }
      .sfp-queue-panel { max-height: min(58vh, 620px); }
      .sfp-queue-panel.is-empty { display: none; }
      .sfp-queue-chip {
        align-self: flex-start;
        padding: 6px 12px;
        border-radius: 10px;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .sfp-panel-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .sfp-panel-title {
        margin: 0;
        font-size: 13px;
        font-weight: 650;
      }
      .sfp-panel-meta {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-messages {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 18px;
        min-width: 0;
        width: 100%;
        max-width: 100%;
        min-height: 0;
        padding: 16px 18px 14px;
        overflow-x: hidden;
        overflow-y: auto;
      }
      .sfp-message {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        width: 100%;
        max-width: 100%;
        padding: 0;
        border: none;
        border-radius: 0;
        background: transparent;
      }
      .sfp-message-user {
        align-self: flex-end;
        max-width: min(84%, 640px);
        padding: 10px 14px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 16px 16px 4px 16px;
        background: var(--dsw-alias-bg-layer-2);
      }
      .sfp-message-assistant {
        align-self: stretch;
        width: 100%;
      }
      .sfp-message-flow {
        align-self: stretch;
        max-width: 100%;
        padding: 11px 14px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-left: 3px solid var(--dsw-alias-brand-primary);
        border-radius: 14px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-message-flow-outgoing {
        align-self: flex-end;
        max-width: min(90%, 700px);
        background: var(--dsw-alias-bg-layer-2);
        border-left: 1px solid var(--dsw-alias-border-l1);
        border-right: 3px solid var(--dsw-alias-brand-primary);
      }
      .sfp-new-message {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 2px 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
      }
      .sfp-new-message::before,
      .sfp-new-message::after {
        content: '';
        flex: 1;
        height: 1px;
        background: var(--dsw-alias-border-l1);
      }
      .sfp-message-author {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 600;
        line-height: 1.4;
      }
      .sfp-message-text {
        font-size: 14px;
        line-height: 1.55;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }
      .sfp-markdown {
        min-width: 0;
        width: 100%;
        max-width: 100%;
        overflow-wrap: anywhere;
        word-break: break-word;
        font-family: var(--dsw-font-family, system-ui, sans-serif);
        font-size: var(--dsh-content-font-size, 14px);
        line-height: calc(24px + var(--dsh-content-font-delta, 0px));
        color: var(--dsw-alias-label-primary);
      }
      .sfp-message-flow .sfp-markdown {
        font-size: 13px;
        line-height: 1.6;
      }
      .sfp-markdown > :first-child { margin-top: 0 !important; }
      .sfp-markdown > :last-child { margin-bottom: 0 !important; }
      .sfp-markdown strong { font-weight: 600; }
      .sfp-markdown h1,
      .sfp-markdown h2,
      .sfp-markdown h3,
      .sfp-markdown h4,
      .sfp-markdown h5,
      .sfp-markdown h6 {
        margin: 20px 0 10px;
      }
      .sfp-markdown h1 { font: var(--dsw-font-markdown-h1, 600 20px/1.35 system-ui, sans-serif); }
      .sfp-markdown h2 { font: var(--dsw-font-markdown-h2, 600 17px/1.35 system-ui, sans-serif); }
      .sfp-markdown h3 { font: var(--dsw-font-markdown-h3, 600 15px/1.35 system-ui, sans-serif); }
      .sfp-markdown h4,
      .sfp-markdown h5,
      .sfp-markdown h6 { font: var(--dsw-font-markdown-h4, 600 14px/1.35 system-ui, sans-serif); }
      .sfp-markdown p { margin: 12px 0; }
      .sfp-markdown p,
      .sfp-markdown li,
      .sfp-markdown a,
      .sfp-markdown code {
        overflow-wrap: anywhere;
        word-break: break-word;
      }
      .sfp-markdown table {
        display: block;
        max-width: 100%;
        overflow-x: auto;
      }
      .sfp-markdown a {
        color: var(--dsw-alias-link, var(--dsw-alias-brand-primary));
        font-weight: 500;
        text-decoration: none;
        transition: color var(--ds-transition-duration, 120ms) ease;
      }
      .sfp-markdown a:hover {
        text-decoration: underline dotted;
        text-underline-offset: 3px;
      }
      .sfp-markdown a:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
      .sfp-markdown ul,
      .sfp-markdown ol {
        margin: 10px 0;
        padding-left: 22px;
      }
      .sfp-markdown li { margin: 4px 0; }
      .sfp-markdown li::marker { color: var(--dsw-alias-label-secondary); }
      .sfp-markdown li > :first-child { margin-top: 0 !important; }
      .sfp-markdown li > :last-child { margin-bottom: 0 !important; }
      .sfp-markdown li > p { margin: 6px 0; }
      .sfp-md-task { list-style: none; }
      .sfp-md-task input[type="checkbox"] {
        margin: 0 8px 0 0;
        vertical-align: -2px;
        accent-color: var(--dsw-alias-label-secondary);
      }
      .sfp-markdown blockquote {
        margin: 12px 0;
        padding-left: 14px;
        border-left: 2px solid var(--dsw-alias-label-secondary);
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-markdown hr {
        height: 1px;
        margin: 20px 0;
        border: none;
        background: var(--dsw-alias-border-l2);
      }
      .sfp-markdown :not(pre) > code {
        font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Consolas, monospace);
        font-size: 0.875em;
        background: var(--dsw-alias-markdown-inline-code, var(--dsw-alias-bg-layer-2));
        border: 0.5px solid var(--dsw-alias-border-l1);
        border-radius: var(--dsw-radius-sm, 4px);
        padding: 1px 5px;
      }
      .sfp-markdown pre {
        overflow: auto;
        margin: 0;
      }
      .sfp-markdown img {
        display: block;
        max-width: 100%;
        height: auto;
        margin: 10px 0;
        border-radius: var(--dsw-radius-md, 10px);
      }
      .sfp-md-code {
        margin: 12px 0;
        overflow: hidden;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: var(--dsw-radius-lg, 12px);
        background: var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2));
      }
      .sfp-md-code-banner {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 7px 12px;
        border-bottom: 1px solid var(--dsw-alias-border-l1);
        background: var(--dsw-alias-markdown-code-block-banner, var(--dsw-alias-bg-layer-2));
      }
      .sfp-md-code-lang {
        min-width: 0;
        overflow: hidden;
        color: var(--dsw-alias-label-secondary);
        font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Consolas, monospace);
        font-size: 11px;
        line-height: 18px;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .sfp-md-code-copy {
        flex: none;
        padding: 2px 4px;
        border: 0;
        border-radius: var(--dsw-radius-sm, 4px);
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
      .sfp-md-code-copy:hover {
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
      }
      .sfp-md-code pre {
        padding: 14px 16px;
        overflow-x: auto;
        background: transparent;
        font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Consolas, monospace);
        font-size: 12px;
        line-height: 1.65;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .sfp-md-code code { font: inherit; }
      .sfp-md-table-scroll {
        max-width: 100%;
        margin: 12px 0;
        overflow-x: auto;
      }
      .sfp-md-table-scroll table {
        width: 100%;
        min-width: max-content;
        border-collapse: collapse;
      }
      .sfp-md-table-scroll th,
      .sfp-md-table-scroll td {
        max-width: 320px;
        padding: 8px 12px;
        border-bottom: 0.5px solid var(--dsw-alias-border-l2);
        text-align: left;
        vertical-align: top;
      }
      .sfp-md-table-scroll th {
        border-bottom-color: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2));
        font-weight: 600;
      }
      .sfp-message-note {
        margin: 0;
        padding: 8px 12px;
        border-top: 1px solid var(--dsw-alias-border-l1);
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-history-note {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-empty-line {
        margin: 0;
        padding: 14px 12px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .sfp-chat-composer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border-top: 1px solid var(--dsw-alias-border-l1);
      }
      .sfp-chat-box {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        padding: 9px 10px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: var(--dsw-radius-lg, 16px);
        background: var(--dsw-alias-bg-base);
        transition: border-color 120ms ease, box-shadow 120ms ease;
      }
      .sfp-chat-box:focus-within {
        border-color: var(--dsw-alias-brand-primary);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
      }
      .sfp-mention-wrap {
        position: relative;
        display: flex;
        flex: 1;
        min-width: 0;
      }
      .sfp-mention-list {
        position: absolute;
        right: 0;
        bottom: calc(100% + 6px);
        left: 0;
        z-index: 5;
        display: flex;
        flex-direction: column;
        gap: 2px;
        max-height: 200px;
        margin: 0;
        padding: 4px;
        overflow: auto;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-1));
        box-shadow: 0 8px 24px rgb(0 0 0 / 18%);
        list-style: none;
      }
      .sfp-mention-option {
        display: flex;
        flex-direction: column;
        gap: 2px;
        width: 100%;
        padding: 7px 8px;
        border: 0;
        border-radius: 7px;
        background: transparent;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
      }
      .sfp-mention-option:hover,
      .sfp-mention-option.is-active { background: var(--dsw-alias-bg-layer-2); }
      .sfp-mention-name { font-weight: 600; }
      .sfp-mention-session {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-chat-input {
        min-height: 44px;
        max-height: 160px;
        padding: 0;
        border: 0;
        border-radius: 0;
        background: transparent;
        font-size: 14px;
        line-height: 1.5;
        resize: none;
      }
      .sfp-chat-composer .sfp-chat-input:focus-visible { outline: none; }
      .sfp-send-button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 34px;
        height: 34px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: var(--dsw-alias-brand-primary);
        color: var(--dsw-alias-bg-base);
        cursor: pointer;
        transition: opacity 120ms ease, transform 120ms ease;
      }
      .sfp-send-button:hover:not(:disabled) { opacity: 0.88; }
      .sfp-send-button:active:not(:disabled) { transform: scale(0.96); }
      .sfp-send-button:disabled { opacity: 0.4; cursor: default; }
      .sfp-send-button:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      .sfp-send-spinner {
        width: 14px;
        height: 14px;
        border-width: 2px;
        border-color: color-mix(in srgb, currentColor 35%, transparent);
        border-top-color: currentColor;
      }
      .sfp-composer-error {
        margin: 0;
        color: var(--dsw-alias-state-error-primary);
        font-size: 11px;
      }
      .sfp-composer-notice {
        margin: 0;
        color: var(--dsw-alias-state-success-primary);
        font-size: 11px;
      }
      .sfp-queue-list {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 8px;
        min-height: 0;
        margin: 0;
        padding: 10px;
        overflow: auto;
        list-style: none;
      }
      .sfp-queue-item {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-1);
        font-size: 12px;
        overflow-wrap: anywhere;
      }
      .sfp-queue-text {
        min-width: 0;
        white-space: pre-wrap;
      }
      .sfp-queue-feedback {
        margin: 8px 12px 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-queue-feedback[data-kind="error"] { color: var(--dsw-alias-state-error-primary); }
      .sfp-queue-feedback[data-kind="success"] { color: var(--dsw-alias-state-success-primary); }
      .sfp-inline-state {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        padding: 16px 12px;
        color: var(--dsw-alias-label-secondary);
      }
      @container (min-width: 560px) {
        .sfp-detail-body {
          grid-template-columns: minmax(0, 1fr) minmax(190px, 230px);
        }
      }
      .sfp-code {
        padding: 2px 5px;
        border-radius: 5px;
        background: var(--dsw-alias-bg-layer-2);
        font-family: ui-monospace, "Cascadia Code", Consolas, monospace;
        font-size: 11px;
        overflow-wrap: anywhere;
      }
      .sfp-state {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
        padding: 24px;
      }
      .sfp-state-title {
        margin: 0;
        font-size: 15px;
      }
      .sfp-state-body {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-errors {
        padding: 14px 16px;
        border-left: 3px solid var(--dsw-alias-state-error-primary);
        border-radius: 0 12px 12px 0;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-errors-title {
        margin: 0;
        font-size: 13px;
        font-weight: 650;
      }
      .sfp-error-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
        margin: 8px 0 0;
        padding-left: 18px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
      }
      .sfp-error-file {
        color: var(--dsw-alias-label-primary);
        font-weight: 600;
      }
      .sfp-loading {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 16px 2px;
        color: var(--dsw-alias-label-secondary);
      }
      .sfp-spinner {
        width: 14px;
        height: 14px;
        border: 2px solid var(--dsw-alias-border-l2);
        border-top-color: var(--dsw-alias-brand-primary);
        border-radius: 50%;
        animation: sfp-spin 0.8s linear infinite;
      }
      @keyframes sfp-spin { to { transform: rotate(360deg); } }
      .sfp-live-note {
        margin: 0;
        padding: 8px 10px;
        border-left: 3px solid var(--dsw-alias-state-warn-primary);
        border-radius: 0 8px 8px 0;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-state-warn-primary);
        font-size: 12px;
      }
      .sfp-back-button { align-self: flex-start; }
      .sfp-icon-button {
        display: inline-flex;
        flex: none;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        padding: 0;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 50%;
        background: transparent;
        color: var(--dsw-alias-label-primary);
        cursor: pointer;
      }
      .sfp-icon-button:hover { background: var(--dsw-alias-bg-layer-2); }
      .sfp-sr-only {
        position: absolute;
        width: 1px;
        height: 1px;
        padding: 0;
        margin: -1px;
        overflow: hidden;
        clip: rect(0, 0, 0, 0);
        white-space: nowrap;
        border: 0;
      }
      .sfp-contact:focus-visible,
      .sfp-icon-button:focus-visible,
      .sfp-button:focus-visible,
      .sfp-select:focus-visible,
      .sfp-textarea:focus-visible,
      .sfp-instructions > summary:focus-visible {
        outline: 2px solid var(--dsw-alias-brand-primary);
        outline-offset: 2px;
      }
      @media (prefers-reduced-motion: reduce) {
        .sfp-spinner { animation: none; }
      }
      @media (pointer: coarse) {
        .sfp-textarea,
        .sfp-select,
        .sfp-input { font-size: 16px; }
        .sfp-button-small { min-height: 40px; }
      }
      .sfp-button-primary {
        border-color: transparent;
        background: var(--dsw-alias-state-business-primary);
        color: #fff;
      }
      .sfp-button-primary:hover:not(:disabled) {
        background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 86%, #000);
      }
      .sfp-toolbar-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 10px;
        min-width: 0;
        margin-left: auto;
      }
      .sfp-input {
        box-sizing: border-box;
        width: 100%;
        min-height: 40px;
        padding: 8px 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 12px;
        line-height: 1.5;
      }
      .sfp-input:focus-visible {
        outline: 2px solid var(--dsw-alias-state-business-primary);
        outline-offset: 1px;
      }
      .sfp-editor {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px;
      }
      .sfp-ai-panel {
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-ai-panel > summary {
        padding: 10px 12px;
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        font-weight: 650;
        cursor: pointer;
        list-style: none;
      }
      .sfp-ai-panel > summary::-webkit-details-marker { display: none; }
      .sfp-ai-panel > summary::before {
        content: '';
        display: inline-block;
        width: 6px;
        height: 6px;
        margin: 0 8px 2px 0;
        border-right: 1.5px solid var(--dsw-alias-label-secondary);
        border-bottom: 1.5px solid var(--dsw-alias-label-secondary);
        transform: rotate(-45deg);
      }
      .sfp-ai-panel[open] > summary::before { transform: rotate(45deg); }
      .sfp-ai-panel[open] > summary {
        border-bottom: 1px solid var(--dsw-alias-border-l1);
      }
      .sfp-ai-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
      }
      .sfp-editor-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
      }
      .sfp-editor-hint {
        margin: 6px 0 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.5;
      }
      .sfp-editor-form {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .sfp-editor-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .sfp-editor-field .sfp-select { width: 100%; min-width: 0; }
      .sfp-editor-contacts {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .sfp-editor-contacts-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .sfp-editor-contact {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-base);
      }
      .sfp-editor-contact-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .sfp-editor-contact-number {
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.04em;
        text-transform: uppercase;
      }
      .sfp-editor-sessions {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .sfp-editor-session-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin: 0;
        padding: 0;
        list-style: none;
      }
      .sfp-editor-session {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-editor-session-alias {
        display: flex;
        flex: 1 1 220px;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }
      .sfp-editor-session-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        overflow-wrap: anywhere;
      }
      .sfp-editor-session-copy strong {
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        font-weight: 600;
      }
      .sfp-editor-session-select { width: 100%; min-width: 0; }
      .sfp-editor-session-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .sfp-editor-new-session {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-base);
      }
      .sfp-session-picker {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 10px;
        background: var(--dsw-alias-bg-layer-1);
      }
      .sfp-session-picker-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .sfp-session-picker-filters {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .sfp-session-picker-count {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
      }
      .sfp-session-picker-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 260px;
        margin: 0;
        padding: 0;
        overflow: auto;
        list-style: none;
      }
      .sfp-session-picker-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 8px;
        background: var(--dsw-alias-bg-base);
      }
      .sfp-session-picker-copy {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 11px;
        overflow-wrap: anywhere;
      }
      .sfp-session-picker-copy strong {
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        font-weight: 600;
      }
      .sfp-editor-bottom {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .sfp-editor-actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 8px;
      }
      .sfp-editor-copy {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .sfp-editor-copy-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .sfp-editor-copy-row .sfp-select { flex: 1 1 220px; min-width: 0; }
      .sfp-editor-error {
        margin: 0;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-state-error-primary);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-state-error-primary);
        font-size: 12px;
        line-height: 1.5;
        white-space: pre-wrap;
      }
      .sfp-editor-notice {
        margin: 0;
        padding: 8px 10px;
        border: 1px solid var(--dsw-alias-state-warn-primary);
        border-radius: 8px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-state-warn-primary);
        font-size: 12px;
        line-height: 1.5;
      }
      @media (max-width: 760px) {
        .sfp-page {
          padding: calc(var(--dsh-frame-top-clearance, 0px) + 12px) 12px 18px;
        }
        .sfp-shell { gap: 12px; }
        .sfp-eyebrow,
        .sfp-subtitle { display: none; }
        .sfp-heading-row { align-items: center; gap: 10px; }
        .sfp-heading-icon {
          width: 32px;
          height: 32px;
          border-radius: 10px;
        }
        .sfp-title { margin: 0; font-size: 20px; }
        .sfp-folder { display: none; }
        .sfp-layout { grid-template-columns: minmax(0, 1fr); }
        .sfp-flow-field { width: 100%; min-width: 0; }
        .sfp-select { width: 100%; min-width: 0; }
        .sfp-detail { padding: 16px; }
        .sfp-page.sfp-mobile-chat {
          height: 100%;
          padding: 0;
          overflow: hidden;
        }
        .sfp-mobile-chat .sfp-shell {
          height: 100%;
          gap: 0;
        }
        .sfp-mobile-chat .sfp-header,
        .sfp-mobile-chat .sfp-live-note,
        .sfp-mobile-chat .sfp-toolbar,
        .sfp-mobile-chat .sfp-instructions,
        .sfp-mobile-chat .sfp-errors { display: none; }
        .sfp-mobile-chat .sfp-layout {
          display: flex;
          flex: 1;
          gap: 0;
          height: 100%;
          min-height: 0;
        }
        .sfp-mobile-chat .sfp-detail {
          flex: 1;
          height: 100%;
          min-height: 0;
          padding: 0;
          border: 0;
          border-radius: 0;
          gap: 0;
          background: var(--dsw-alias-bg-base);
        }
        .sfp-mobile-chat .sfp-detail-body {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 0;
          min-height: 0;
          position: relative;
        }
        .sfp-mobile-chat .sfp-conversation {
          flex: 1;
          min-height: 0;
          max-height: none;
          border: 0;
          border-radius: 0;
        }
        .sfp-mobile-chat .sfp-conversation > .sfp-panel-head { display: none; }
        .sfp-mobile-chat .sfp-queue-panel { display: none; }
        .sfp-mobile-queue-toggle {
          align-self: flex-start;
          margin: 8px 12px 0;
          padding: 4px 10px;
          border: 1px solid var(--dsw-alias-border-l1);
          border-radius: 999px;
          background: var(--dsw-alias-bg-layer-1);
          color: var(--dsw-alias-label-secondary);
          font: inherit;
          font-size: 12px;
          cursor: pointer;
        }
        .sfp-mobile-chat .sfp-queue-panel.is-open {
          display: flex;
          position: absolute;
          right: 8px;
          bottom: 8px;
          left: 8px;
          z-index: 20;
          max-height: min(72%, 520px);
          border: 1px solid var(--dsw-alias-border-l2);
          border-radius: 14px;
          background: var(--dsw-alias-bg-layer-1);
          box-shadow: 0 12px 32px rgb(0 0 0 / 35%);
        }
        .sfp-mobile-chat .sfp-queue-close {
          width: 30px;
          height: 30px;
          font-size: 18px;
          line-height: 1;
        }
        .sfp-mobile-chat .sfp-messages { padding: 12px 12px 14px; }
        .sfp-mobile-chat .sfp-shell,
        .sfp-mobile-chat .sfp-layout,
        .sfp-mobile-chat .sfp-detail,
        .sfp-mobile-chat .sfp-detail-body,
        .sfp-mobile-chat .sfp-conversation,
        .sfp-mobile-chat .sfp-messages {
          min-width: 0;
          width: 100%;
          max-width: 100%;
          box-sizing: border-box;
        }
        .sfp-mobile-chat .sfp-messages { overflow-x: hidden; overflow-y: auto; }
        .sfp-mobile-chat .sfp-markdown,
        .sfp-mobile-chat .sfp-markdown * {
          min-width: 0;
          max-width: 100%;
          overflow-wrap: anywhere;
          word-break: break-word;
        }
        .sfp-mobile-chat .sfp-markdown pre { overflow-x: auto; }
        .sfp-chat-top {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-bottom: 1px solid var(--dsw-alias-border-l1);
        }
        .sfp-chat-top .sfp-detail-head {
          flex: 1;
          min-width: 0;
        }
        .sfp-chat-top .sfp-avatar {
          width: 34px;
          height: 34px;
          font-size: 12px;
        }
        .sfp-chat-top .sfp-detail-name { font-size: 16px; }
        .sfp-chat-top .sfp-detail-role { font-size: 11px; }
        .sfp-chat-top .sfp-status { font-size: 10px; }
        .sfp-mobile-chat .sfp-session-row {
          flex-wrap: nowrap;
          align-items: center;
          gap: 8px;
          padding: 8px 10px;
          border-bottom: 1px solid var(--dsw-alias-border-l1);
        }
        .sfp-mobile-chat .sfp-session-tabs-row { gap: 6px; }
        .sfp-mobile-chat .sfp-session-tab { padding: 8px; }
        .sfp-mobile-chat .sfp-session-tab-title { max-width: 150px; }
        .sfp-mobile-chat .sfp-session-control {
          flex: 1;
          gap: 0;
          min-width: 0;
        }
        .sfp-mobile-chat .sfp-session-control > .sfp-field-label { display: none; }
        .sfp-mobile-chat .sfp-session-row .sfp-open-session {
          width: 36px;
          min-height: 36px;
          padding: 0;
          border-radius: 50%;
        }
        .sfp-mobile-chat .sfp-open-label { display: none; }
        .sfp-mobile-chat .sfp-workspace-line { display: none; }
        .sfp-mobile-chat .sfp-approval-notice { margin: 8px 12px 0; }
        .sfp-mobile-chat .sfp-chat-composer { padding: 10px 12px; }
        .sfp-mobile-chat .sfp-group-room {
          height: 100%;
          max-height: none;
          min-height: 0;
          padding: 12px;
          gap: 12px;
        }
        .sfp-mobile-chat .sfp-group-summary { white-space: normal; }
        .sfp-editor { padding: 12px; }
        .sfp-editor-head { flex-direction: column; }
        .sfp-editor-actions { justify-content: stretch; }
        .sfp-editor-actions .sfp-button { flex: 1 1 auto; }
        .sfp-editor-copy-row { flex-direction: column; align-items: stretch; }
        .sfp-session-picker-filters { grid-template-columns: minmax(0, 1fr); }
        .sfp-action-overlay { padding: 12px; }
        .sfp-action-dialog { max-height: calc(100dvh - 24px); }
        .sfp-action-meta { grid-template-columns: minmax(0, 1fr); }
      }
    `

    function FlowGlyph({ size = 18 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M6.1 4.2h4.8a3.2 3.2 0 0 1 3.2 3.2v1.2a3.2 3.2 0 0 1-3.2 3.2H8.4L7.2 13.8v-2H6.1a3.2 3.2 0 0 1-3.2-3.2V7.4a3.2 3.2 0 0 1 3.2-3.2Z',
        stroke: 'currentColor',
        strokeWidth: '1.6',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M14.7 12h4.5a3.2 3.2 0 0 1 3.2 3.2v1.2a3.2 3.2 0 0 1-3.2 3.2h-1.1v2l-1.5-2h-1.9a3.2 3.2 0 0 1-3.2-3.2v-1.2a3.2 3.2 0 0 1 3.2-3.2Z',
        stroke: 'currentColor',
        strokeWidth: '1.6',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function SendIcon({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M12 19V5M6.5 10.5 12 5l5.5 5.5',
        stroke: 'currentColor',
        strokeWidth: '1.8',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function BackIcon({ size = 18 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M15 5 8 12l7 7',
        stroke: 'currentColor',
        strokeWidth: '1.8',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function RefreshIcon({ size = 14 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M20 11a8 8 0 1 0-2.35 5.65M20 5v6h-6',
        stroke: 'currentColor',
        strokeWidth: '1.7',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function ExternalIcon({ size = 14 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M14 5h5v5M19 5l-9 9M11 7H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-5',
        stroke: 'currentColor',
        strokeWidth: '1.7',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function PwaIcon({ size = 14 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('circle', { cx: '12', cy: '12', r: '9', stroke: 'currentColor', strokeWidth: '1.7' }),
      h('path', {
        d: 'M3 12h18M12 3c3.5 3.8 3.5 14.2 0 18M12 3c-3.5 3.8-3.5 14.2 0 18',
        stroke: 'currentColor',
        strokeWidth: '1.5',
        strokeLinecap: 'round',
      }))
    }

    function RemoteIcon({ size = 14 }) {
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        'aria-hidden': true,
        focusable: 'false',
      },
      h('path', {
        d: 'M4 9a12 12 0 0 1 16 0M7 13a8 8 0 0 1 10 0M10 17a3 3 0 0 1 4 0',
        stroke: 'currentColor',
        strokeWidth: '1.7',
        strokeLinecap: 'round',
      }),
      h('circle', { cx: '12', cy: '20', r: '1.2', fill: 'currentColor' }))
    }

    function initials(name) {
      const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean)
      if (parts.length === 0) return '?'
      if (parts.length === 1) return Array.from(parts[0])[0]?.toLocaleUpperCase() ?? '?'
      const first = Array.from(parts[0])[0] ?? ''
      const last = Array.from(parts[parts.length - 1])[0] ?? ''
      return `${first}${last}`.toLocaleUpperCase()
    }

    function errorMessage(error, t) {
      if (error.kind === 'http') return `${t('httpError')} (HTTP ${error.status})`
      if (error.kind === 'auth') return t('unauthenticated')
      if (error.kind === 'forbidden') return t('forbiddenAction')
      if (error.kind === 'network') return t('networkError')
      return t('responseError')
    }

    const HOST_ERROR_KEYS = {
      'file-too-large': 'errFileTooLarge',
      'file-read-error': 'errFileRead',
      'invalid-json': 'errInvalidJson',
      'root-not-object': 'errRootNotObject',
      'name-invalid': 'errNameInvalid',
      'instructions-invalid': 'errInstructionsInvalid',
      'agents-invalid': 'errAgentsInvalid',
      'agent-invalid': 'errAgentInvalid',
      'agent-name-invalid': 'errAgentNameInvalid',
      'agent-name-duplicate': 'errAgentNameDuplicate',
      'agent-role-invalid': 'errAgentRoleInvalid',
      'agent-instructions-invalid': 'errAgentInstructionsInvalid',
      'agent-sessions-invalid': 'errAgentSessionsInvalid',
      'session-invalid': 'errSessionInvalid',
      'session-workspace-invalid': 'errSessionWorkspaceInvalid',
      'session-id-invalid': 'errSessionIdInvalid',
      'session-label-invalid': 'errSessionLabelInvalid',
      'session-duplicate': 'errSessionDuplicate',
      'workspace-not-found': 'errWorkspaceNotFound',
      'session-not-found': 'errSessionNotFound',
    }

    function flowErrorText(t, error) {
      if (error.code === 'invalid-json' && error.params?.line !== undefined) {
        return t('errInvalidJsonAt', error.params)
      }
      const key = HOST_ERROR_KEYS[error.code] ?? 'errUnknown'
      return t(key, error.params ?? {})
    }

    function flowSaveErrorText(t, error) {
      if (error?.kind === 'validation' && typeof error.message === 'string') return error.message
      if (error?.code === 'flow-invalid' && Array.isArray(error.issues) && error.issues.length > 0) {
        return flowErrorText(t, error.issues[0])
      }
      if (error?.code === 'flow-not-found') return t('flowNotFound')
      if (
        error?.code === 'instructions-too-long'
        || error?.code === 'flow-too-large'
        || error?.code === 'request-too-large'
      ) return t('saveTooLarge')
      if (error?.code === 'flow-write-failed') return t('saveWriteFailed')
      if (error?.code === 'flow-id-invalid') return t('flowIdInvalid')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      return t('flowSaveFailed')
    }

    function sessionCreateErrorText(t, error) {
      if (error?.code === 'workspace-required') return t('workspaceRequired')
      if (error?.code === 'workspace-not-found') return t('errWorkspaceNotFound')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      return t('sessionCreateFailed')
    }

    function aiGenerationErrorText(t, error) {
      if (error?.code === 'objective-required') return t('aiObjectiveRequired')
      if (error?.code === 'objective-too-long') return t('aiObjectiveTooLong')
      if (error?.code === 'sessions-required') return t('aiSessionsRequired')
      if (error?.code === 'ai-invalid-proposal') return t('aiInvalidProposal')
      if (error?.code === 'ai-unavailable') return t('aiUnavailable')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      return t('aiGenerationFailed')
    }

    function actionDecisionErrorText(t, error) {
      if (error?.code === 'action-not-found') return t('actionExpired')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      return t('actionDecisionFailed')
    }

    function selectionKey(flowId, agentName) {
      return `${flowId}\u0000${agentName}`
    }

    function readStoredFlag(key) {
      try {
        return localStorage.getItem(key) === '1'
      } catch {
        return false
      }
    }

    function writeStoredFlag(key, value) {
      try {
        if (value) localStorage.setItem(key, '1')
        else localStorage.removeItem(key)
      } catch {
        // Storage may be unavailable; the toggle still works for this modal.
      }
    }

    function readStoredSelections() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY)
        const parsed = stored === null ? {} : JSON.parse(stored)
        return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
      } catch {
        return {}
      }
    }

    function writeStoredSelections(selections) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(selections))
      } catch {
        // Browser storage may be unavailable; the current session still works.
      }
    }

    function readStoredFlowSelection() {
      try {
        const stored = localStorage.getItem(FLOW_SELECTION_STORAGE_KEY)
        const parsed = stored === null ? {} : JSON.parse(stored)
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return { flowId: null, agentName: null, group: false }
        }
        return {
          flowId: typeof parsed.flowId === 'string' && parsed.flowId !== '' ? parsed.flowId : null,
          agentName: typeof parsed.agentName === 'string' && parsed.agentName !== '' ? parsed.agentName : null,
          group: parsed.group === true,
        }
      } catch {
        return { flowId: null, agentName: null, group: false }
      }
    }

    function writeStoredFlowSelection(selection) {
      try {
        localStorage.setItem(FLOW_SELECTION_STORAGE_KEY, JSON.stringify({
          flowId: typeof selection?.flowId === 'string' ? selection.flowId : null,
          agentName: typeof selection?.agentName === 'string' ? selection.agentName : null,
          group: selection?.group === true,
        }))
      } catch {
        // Browser storage may be unavailable; the current session still works.
      }
    }

    function readStoredInstructionDrafts() {
      try {
        const stored = sessionStorage.getItem(DRAFT_STORAGE_KEY)
        const parsed = stored === null ? {} : JSON.parse(stored)
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const drafts = {}
        for (const [flowId, value] of Object.entries(parsed)) {
          if (typeof value === 'string') {
            drafts[flowId] = { value, baseline: value }
          } else if (
            value !== null
            && typeof value === 'object'
            && !Array.isArray(value)
            && typeof value.value === 'string'
            && typeof value.baseline === 'string'
          ) {
            drafts[flowId] = { value: value.value, baseline: value.baseline }
          }
        }
        return drafts
      } catch {
        return {}
      }
    }

    function writeStoredInstructionDrafts(drafts) {
      try {
        sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(drafts))
      } catch {
        // Draft preservation is best-effort in this browser tab.
      }
    }

    function removeStoredInstructionDraft(flowId) {
      const drafts = readStoredInstructionDrafts()
      if (!(flowId in drafts)) return
      delete drafts[flowId]
      writeStoredInstructionDrafts(drafts)
    }

    function normalizeChatDraft(value) {
      if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
      const text = typeof value.text === 'string' ? value.text : ''
      const requestId = typeof value.requestId === 'string' ? value.requestId : ''
      return { text, requestId }
    }

    function readStoredChatDrafts() {
      try {
        const stored = sessionStorage.getItem(CHAT_DRAFT_STORAGE_KEY)
        const parsed = stored === null ? {} : JSON.parse(stored)
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const drafts = {}
        for (const [sessionId, value] of Object.entries(parsed)) {
          const draft = normalizeChatDraft(value)
          if (draft !== null) drafts[sessionId] = draft
        }
        return drafts
      } catch {
        return {}
      }
    }

    function writeStoredChatDrafts(drafts) {
      try {
        sessionStorage.setItem(CHAT_DRAFT_STORAGE_KEY, JSON.stringify(drafts))
      } catch {
        // Draft preservation is best-effort in this browser tab.
      }
    }

    function readStoredChatDraft(sessionId) {
      return readStoredChatDrafts()[sessionId] ?? { text: '', requestId: '' }
    }

    function writeStoredChatDraft(sessionId, value) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      const draft = normalizeChatDraft(value)
      if (draft === null) return
      const drafts = readStoredChatDrafts()
      if (draft.text === '' && draft.requestId === '') {
        delete drafts[sessionId]
      } else {
        drafts[sessionId] = draft
      }
      writeStoredChatDrafts(drafts)
    }

    function newChatRequestId() {
      const crypto = globalThis.crypto
      if (typeof crypto?.randomUUID === 'function') {
        return `session-flows:chat:${crypto.randomUUID()}`
      }
      return `session-flows:chat:${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
    }

    function sessionDisplayTitle(session, t, sessionTitles) {
      if (typeof session?.label === 'string' && session.label.trim() !== '') return session.label.trim()
      const title = typeof session?.title === 'string' && session.title.trim() !== ''
        ? session.title.trim()
        : sessionTitles?.get(session?.session)
      if (typeof title === 'string' && title.trim() !== '') return title.trim()
      return t('untitledSession')
    }

    function sessionOptionLabel(session, t, sessionTitles) {
      const title = sessionDisplayTitle(session, t, sessionTitles)
      return session.available === false ? `${title} (${t('statusUnavailable')})` : title
    }

    function sessionOptionLabelWithCounts(session, t, unread, pending, sessionTitles) {
      const base = sessionOptionLabel(session, t, sessionTitles)
      const metrics = []
      if (unread > 0) metrics.push(t('unreadCount', { count: unread }))
      if (pending > 0) metrics.push(t('pendingCount', { count: pending }))
      return metrics.length === 0 ? base : `${base} (${metrics.join(' · ')})`
    }

    function sessionErrorText(t, session) {
      if (session === null) return t('noSession')
      if (typeof session?.error === 'string' && session.error !== '') {
        return flowErrorText(t, { code: session.error })
      }
      return t('errSessionNotFound')
    }

    function sessionStatus(session) {
      if (!session || session.available === false) return 'unavailable'
      const pending = Array.isArray(session.pendingInput) ? session.pendingInput : []
      if (session.statusStale === true) {
        return pending.includes('approval') ? 'approval' : 'checking'
      }
      if (pending.includes('approval')) return 'approval'
      if (pending.length > 0) return 'waiting'
      return session.status === 'running' ? 'busy' : 'free'
    }

    function sessionStatusLabel(t, status) {
      return status === 'busy'
        ? t('statusBusy')
        : status === 'approval'
          ? t('statusApproval')
          : status === 'waiting'
            ? t('statusWaiting')
        : status === 'unavailable'
          ? t('statusUnavailable')
          : status === 'checking'
            ? t('statusChecking')
          : t('statusFree')
    }

    function StatusBadge({ t, status }) {
      const label = sessionStatusLabel(t, status)
      return h('span', { className: `sfp-status sfp-status-${status}` },
        h('span', { className: 'sfp-status-dot', 'aria-hidden': true }),
        label)
    }

    function groupAgentState(agent, flow, pendingRequests, actionRequests, t) {
      const agentBySession = new Map()
      for (const participant of flow.agents) {
        for (const session of participant.sessions) {
          agentBySession.set(session.session, participant.name)
        }
      }
      const sessionIds = new Set(agent.sessions.map(session => session.session))
      if (agent.sessions.some(session => (
        Array.isArray(session.pendingInput) && session.pendingInput.includes('approval')
      ))) {
        return { key: 'approval', short: t('groupShortApproval'), label: t('statusApproval') }
      }
      if (actionRequests.some(action => (
        sessionIds.has(action.sourceSessionId) || sessionIds.has(action.targetSessionId)
      ))) {
        return { key: 'permission', short: t('groupShortPermission'), label: t('groupActionPermission') }
      }
      if (agent.sessions.some(session => session.status === 'running' && session.statusStale !== true)) {
        return { key: 'working', short: t('groupShortWorking'), label: t('groupWorking') }
      }
      const answering = pendingRequests.find(request => sessionIds.has(request.targetSessionId))
      if (answering !== undefined) {
        const from = agentBySession.get(answering.sourceSessionId)
        return {
          key: 'answering',
          short: t('groupShortAnswering'),
          label: from === undefined ? t('groupAnsweringUnknown') : t('groupAnswering', { name: from }),
        }
      }
      const waiting = pendingRequests.find(request => sessionIds.has(request.sourceSessionId))
      if (waiting !== undefined) {
        const to = agentBySession.get(waiting.targetSessionId)
        return {
          key: 'waiting',
          short: t('groupShortWaiting'),
          label: to === undefined ? t('groupWaitingReplyUnknown') : t('groupWaitingReply', { name: to }),
        }
      }
      if (agent.sessions.some(session => session.statusStale === true)) {
        return { key: 'unknown', short: t('groupShortChecking'), label: t('statusChecking') }
      }
      if (agent.sessions.some(session => Array.isArray(session.pendingInput) && session.pendingInput.length > 0)) {
        return { key: 'waiting', short: t('groupShortWaiting'), label: t('statusWaiting') }
      }
      return { key: 'free', short: t('groupShortFree'), label: t('statusFree') }
    }

    function groupAgentStates(flow, notifications, t) {
      const states = new Map()
      let working = 0
      let waiting = 0
      let checking = 0
      for (const agent of flow.agents) {
        const state = groupAgentState(
          agent,
          flow,
          Array.isArray(notifications?.pending) ? notifications.pending : [],
          Array.isArray(notifications?.actions) ? notifications.actions : [],
          t,
        )
        states.set(agent.name, state)
        if (state.key === 'working') working += 1
        else if (state.key === 'unknown') checking += 1
        else if (state.key !== 'free') waiting += 1
      }
      return { states, working, waiting, checking, total: flow.agents.length }
    }

    function groupSummaryText(t, groupStates) {
      const parts = [t('groupSummaryContacts', { count: groupStates.total })]
      if (groupStates.working > 0) parts.push(t('groupSummaryWorking', { count: groupStates.working }))
      if (groupStates.waiting > 0) parts.push(t('groupSummaryWaiting', { count: groupStates.waiting }))
      if (groupStates.checking > 0) parts.push(t('groupSummaryChecking', { count: groupStates.checking }))
      return parts.join(' · ')
    }

    function groupStateStatus(state) {
      if (state.key === 'free') return 'free'
      if (state.key === 'approval' || state.key === 'permission') return 'approval'
      if (state.key === 'waiting') return 'waiting'
      if (state.key === 'unknown') return 'checking'
      return 'busy'
    }

    function GroupStatusBadge({ t, state }) {
      const status = groupStateStatus(state)
      return h('span', { className: `sfp-status sfp-status-${status}`, title: state.label },
        h('span', { className: 'sfp-status-dot', 'aria-hidden': true }),
        state.short ?? state.label)
    }

    function groupActivitySummary(t, event) {
      const actor = event.actorAgent || event.actor
      const target = event.targetAgent || event.target
      if (event.kind === 'ask') return t('groupActivityAsk', { actor, target })
      if (event.kind === 'reply') return t('groupActivityReply', { actor, target })
      if (event.kind === 'send') return t('groupActivitySend', { actor, target })
      if (event.kind === 'action') return t('groupActivityAction', { actor, target })
      if (event.kind === 'action-denied') return t('groupActivityActionDenied', { actor, target })
      if (event.kind === 'action-cancelled') return t('groupActivityActionCancelled', { actor, target })
      if (event.kind === 'status') return t('groupActivityStatus', { actor })
      return t('groupActivityGeneric', { actor })
    }

    function formatActivityTime(timestamp) {
      const date = new Date(timestamp)
      if (!Number.isFinite(date.getTime())) return ''
      return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    }

    function activityDateKey(timestamp) {
      const date = new Date(timestamp)
      if (!Number.isFinite(date.getTime())) return ''
      return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    }

    function formatActivityDate(t, timestamp, now = Date.now()) {
      const date = new Date(timestamp)
      if (!Number.isFinite(date.getTime())) return ''
      const current = new Date(now)
      const todayStart = new Date(current.getFullYear(), current.getMonth(), current.getDate()).getTime()
      const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
      const dayDiff = Math.round((todayStart - dateStart) / 86_400_000)
      if (dayDiff === 0) return t('today')
      if (dayDiff === 1) return t('yesterday')
      return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    }

    function summarizeGroupText(text, limit = 160) {
      let summary = typeof text === 'string' ? text : ''
      if (summary === '') return ''
      summary = summary
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`([^`]*)`/g, '$1')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/^\s{0,3}>\s?/gm, '')
        .replace(/^\s{0,3}(?:[-*+]|\d+\.)\s+/gm, '')
        .replace(/(\*\*|__)(.*?)\1/g, '$2')
        .replace(/(\*|_)(.*?)\1/g, '$2')
        .replace(/~~(.*?)~~/g, '$1')
        .replace(/<\/?[^>]+>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
      if (summary.length <= limit) return summary
      const cut = summary.slice(0, limit)
      const boundary = cut.lastIndexOf(' ')
      const trimmed = (boundary > Math.floor(limit * 0.55) ? cut.slice(0, boundary) : cut).trimEnd()
      return `${trimmed}…`
    }

    function groupEventAgentName(event, role) {
      const direct = role === 'actor' ? event?.actorAgent : event?.targetAgent
      if (typeof direct === 'string' && direct.trim() !== '') return direct.trim()
      const label = role === 'actor' ? event?.actor : event?.target
      if (typeof label !== 'string') return ''
      const separator = label.indexOf(' — ')
      return (separator > 0 ? label.slice(0, separator) : label).trim()
    }

    function splitFlowLabel(label) {
      const text = typeof label === 'string' ? label : ''
      const separator = text.indexOf(' — ')
      return separator > 0
        ? { agent: text.slice(0, separator).trim(), session: text.slice(separator + 3).trim() }
        : { agent: text.trim(), session: '' }
    }

    function flowMessageAuthor(t, flow) {
      if (flow?.outgoing === true) {
        const to = splitFlowLabel(flow.to)
        return t('flowSentTo', { agent: to.agent, session: to.session })
      }
      const from = splitFlowLabel(flow?.from)
      return flow?.reply === true
        ? t('flowReplyReceivedFrom', { agent: from.agent, session: from.session })
        : t('flowReceivedFrom', { agent: from.agent, session: from.session })
    }

    function updateSessionStatus(data, sessionId, running, pendingInput, stale = false, checkedAt = undefined) {
      if (data === null) return data
      let changed = false
      const flows = data.flows.map((flow) => {
        let flowChanged = false
        const agents = flow.agents.map((agent) => {
          let agentChanged = false
          const sessions = agent.sessions.map((session) => {
            if (session.session !== sessionId || session.available === false) return session
            const nextStatus = running ? 'running' : 'idle'
            const nextPending = Array.isArray(pendingInput)
              ? pendingInput
              : (Array.isArray(session.pendingInput) ? session.pendingInput : [])
            const nextStale = stale === true
            if (
              session.status === nextStatus
              && JSON.stringify(session.pendingInput ?? []) === JSON.stringify(nextPending)
              && session.statusStale === nextStale
            ) return session
            changed = true
            agentChanged = true
            flowChanged = true
            return {
              ...session,
              status: nextStatus,
              pendingInput: nextPending,
              statusStale: nextStale,
              ...(checkedAt === undefined ? {} : { statusCheckedAt: checkedAt }),
            }
          })
          return agentChanged ? { ...agent, sessions } : agent
        })
        return flowChanged ? { ...flow, agents } : flow
      })
      return changed ? { ...data, flows } : data
    }

    function conversationErrorText(t, error) {
      if (error.kind === 'auth') return t('unauthenticated')
      if (error.kind === 'forbidden') return t('forbiddenAction')
      if (error.kind === 'notFound') return t('errSessionNotFound')
      if (error.kind === 'network') return t('networkError')
      if (error.kind === 'http') return `${t('httpError')} (HTTP ${error.status})`
      return t('conversationError')
    }

    function fetchJson(pathname, options = {}) {
      const { signal, method = 'GET', headers, body } = options
      return fetch(pathname, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...headers,
        },
        cache: 'no-store',
        credentials: 'same-origin',
        ...(body === undefined ? {} : { body }),
        signal,
      }).then(async (response) => {
        if (!response.ok) {
          let payload = null
          try {
            payload = await response.json()
          } catch {
            payload = null
          }
          const code = typeof payload?.error === 'string' ? payload.error : undefined
          if (response.status === 401) throw { kind: 'auth', code }
          if (response.status === 403) {
            throw { kind: code === 'forbidden' ? 'forbidden' : 'auth', code }
          }
          if (response.status === 404) throw { kind: 'notFound', code }
          throw {
            kind: 'http',
            status: response.status,
            code,
            ...(typeof payload?.currentInstructions === 'string'
              ? { currentInstructions: payload.currentInstructions }
              : {}),
            ...(Array.isArray(payload?.issues) ? { issues: payload.issues } : {}),
          }
        }
        try {
          return await response.json()
        } catch {
          throw { kind: 'response' }
        }
      }).catch((error) => {
        if (
          error
          && (error.kind === 'auth'
            || error.kind === 'forbidden'
            || error.kind === 'http'
            || error.kind === 'response'
            || error.kind === 'notFound')
        ) throw error
        if (error?.name === 'AbortError') throw error
        throw { kind: 'network' }
      })
    }

    function fetchFlows(signal) {
      return fetchJson(API_URL, { signal }).then((payload) => {
        if (
          !payload
          || typeof payload.directory !== 'string'
          || !Array.isArray(payload.flows)
          || !Array.isArray(payload.errors)
          || typeof payload.missing !== 'boolean'
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function fetchCatalog(signal) {
      return fetchJson(CATALOG_PATH, { signal }).then((payload) => {
        if (
          !payload
          || typeof payload.catalogError !== 'boolean'
          || (payload.catalog !== null && typeof payload.catalog !== 'object')
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function fetchFlowActivity(flowId, signal) {
      const query = new URLSearchParams({ flowId })
      return fetchJson(`${ACTIVITY_PATH}?${query.toString()}`, { signal }).then((payload) => {
        if (!payload || !Array.isArray(payload.events)) throw { kind: 'response' }
        return payload
      })
    }

    function fetchConversation(sessionId, flowId, signal) {
      const query = new URLSearchParams({ sessionId })
      if (typeof flowId === 'string' && flowId !== '') query.set('flowId', flowId)
      const queryString = query.toString()
      return fetchJson(`${CONVERSATION_PATH}?${queryString}`, { signal }).then((payload) => {
        if (
          !payload
          || payload.sessionId !== sessionId
          || !Array.isArray(payload.messages)
          || !Array.isArray(payload.queue)
          || typeof payload.hasMore !== 'boolean'
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function saveFlowInstructions(flowId, instructions, baseline, signal) {
      return fetchJson(INSTRUCTIONS_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'save-instructions' },
        body: JSON.stringify({ flowId, instructions, baseline }),
      }).then((payload) => {
        if (
          !payload
          || payload.flowId !== flowId
          || typeof payload.instructions !== 'string'
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function sendChatMessage(sessionId, text, requestId, flowId, signal) {
      return fetchJson(PROMPT_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'send-chat-message' },
        body: JSON.stringify({
          sessionId,
          text,
          requestId,
          ...(typeof flowId === 'string' && flowId !== '' ? { flowId } : {}),
        }),
      }).then((payload) => {
        if (!payload?.accepted) throw { kind: 'response' }
        return payload
      })
    }

    function saveFlowDefinition(flowId, flow, signal) {
      return fetchJson(FLOWS_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'save-flow' },
        body: JSON.stringify({
          ...(typeof flowId === 'string' && flowId !== '' ? { flowId } : {}),
          name: flow.name,
          instructions: flow.instructions,
          agents: flow.agents,
        }),
      }).then((payload) => {
        if (!payload || typeof payload.flowId !== 'string' || payload.flowId === '') {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function createDshSession(workspaceId, agentPreset, title, signal) {
      return fetchJson(SESSIONS_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'create-session' },
        body: JSON.stringify({
          workspaceId,
          ...(typeof agentPreset === 'string' && agentPreset !== '' ? { agentPreset } : {}),
          ...(typeof title === 'string' && title.trim() !== '' ? { title: title.trim() } : {}),
        }),
      }).then((payload) => {
        if (!payload || typeof payload.sessionId !== 'string' || payload.sessionId === '') {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function generateAiFlow(objective, sessions, signal) {
      return fetchJson(GENERATE_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'generate-flow' },
        body: JSON.stringify({ objective, sessions }),
      }).then((payload) => {
        if (
          !payload
          || payload.flow === null
          || typeof payload.flow !== 'object'
          || !Array.isArray(payload.flow.agents)
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function fetchFlowNotifications(signal) {
      return fetchJson(NOTIFICATIONS_PATH, { signal }).then((payload) => {
        if (
          !payload
          || !Array.isArray(payload.unread)
          || !Array.isArray(payload.pending)
          || !Array.isArray(payload.actions)
        ) {
          throw { kind: 'response' }
        }
        return payload
      })
    }

    function decideFlowAction(actionId, decision, signal) {
      return fetchJson(ACTIONS_DECIDE_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'decide-action' },
        body: JSON.stringify({ actionId, decision }),
      }).then((payload) => {
        if (payload?.decided !== true) throw { kind: 'response' }
        return payload
      })
    }

    function markFlowNotificationsRead(sessionId, signal) {
      return fetchJson(NOTIFICATIONS_READ_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'read-notifications' },
        body: JSON.stringify({ sessionId }),
      }).then((payload) => {
        if (!payload || typeof payload.read !== 'number') throw { kind: 'response' }
        return payload
      })
    }

    function cancelQueuedFlowMessage(sessionId, itemId, signal) {
      return fetchJson(QUEUE_PATH, {
        method: 'POST',
        signal,
        headers: { 'X-Session-Flows-Action': 'cancel-queued-message' },
        body: JSON.stringify({ sessionId, itemId }),
      }).then((payload) => {
        if (!payload?.accepted) throw { kind: 'response' }
        return payload
      })
    }

    function LoadingState({ t }) {
      return h('div', { className: 'sfp-loading', role: 'status', 'aria-live': 'polite' },
        h('span', { className: 'sfp-spinner', 'aria-hidden': true }),
        h('span', null, t('loading')))
    }

    function FetchError({ t, error, onRetry }) {
      return h('section', { className: 'sfp-card sfp-state', role: 'alert' },
        h('h2', { className: 'sfp-state-title' }, t('loadError')),
        h('p', { className: 'sfp-state-body' }, errorMessage(error, t)),
        h('button', { type: 'button', className: 'sfp-button', onClick: onRetry }, t('retry')))
    }

    function instructionSaveErrorText(t, error) {
      if (error?.code === 'flow-changed') return t('saveConflict')
      if (error?.code === 'flow-not-found') return t('flowNotFound')
      if (error?.code === 'instructions-too-long' || error?.code === 'flow-too-large' || error?.code === 'request-too-large') {
        return t('saveTooLarge')
      }
      if (error?.code === 'flow-write-failed') return t('saveWriteFailed')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      if (error?.kind === 'response') return t('responseError')
      if (error?.kind === 'http') return `${t('saveError')} (HTTP ${error.status})`
      return t('saveError')
    }

    function chatErrorText(t, error) {
      if (error?.code === 'session-not-found' || error?.code === 'target-session-not-found' || error?.code === 'target-session-unavailable') {
        return t('chatSessionNotFound')
      }
      if (error?.code === 'message-empty') return t('sendEmpty')
      if (error?.code === 'message-too-long') return t('sendTooLong')
      if (error?.code === 'model-unavailable') return t('sendNoModel')
      if (error?.code === 'agent-busy') return t('sendBusy')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('sendUncertain')
      if (error?.kind === 'response') return t('responseError')
      if (error?.kind === 'http') return `${t('sendError')} (HTTP ${error.status})`
      return t('sendError')
    }

    function queueCancelErrorText(t, error) {
      if (error?.code === 'queue-item-not-found' || error?.code === 'session-not-found') {
        return t('queueCancelGone')
      }
      if (error?.code === 'not-managed') return t('queueCancelNotManaged')
      if (error?.kind === 'forbidden') return t('forbiddenAction')
      if (error?.kind === 'auth') return t('unauthenticated')
      if (error?.kind === 'network') return t('networkError')
      if (error?.kind === 'response') return t('responseError')
      if (error?.kind === 'http') return `${t('queueCancelError')} (HTTP ${error.status})`
      return t('queueCancelError')
    }

    function FlowInstructions({
      t,
      flow,
      value,
      conflict,
      status,
      onDraftChange,
      onSave,
      onDiscard,
      onUseServerVersion,
      onOverwrite,
      onRefresh,
    }) {
      const baseline = flow.instructions ?? ''
      const dirty = value !== baseline
      const saving = status?.kind === 'saving'
      const error = status?.kind === 'error' ? status.error : null
      const conflictBlocked = conflict?.blocked === true
      const conflictCurrent = conflictBlocked && typeof conflict?.current === 'string'
        ? conflict.current
        : null
      const [open, setOpen] = useState(Boolean(dirty || error || conflictBlocked))
      const wasConflictRef = useRef(conflictBlocked)

      useEffect(() => {
        if (conflictBlocked && !wasConflictRef.current) setOpen(true)
        wasConflictRef.current = conflictBlocked
      }, [conflictBlocked])

      const summaryStatus = saving
        ? { text: t('saving'), kind: 'plain' }
        : error
          ? {
            text: error.code === 'flow-changed' ? t('conflictShort') : t('errorShort'),
            kind: 'error',
          }
          : conflictBlocked
            ? { text: t('conflictShort'), kind: 'error' }
            : status?.kind === 'saved'
              ? { text: t('savedShort'), kind: 'saved' }
              : dirty
                ? { text: t('unsavedShort'), kind: 'unsaved' }
                : null

      const message = saving
        ? t('saving')
        : error
          ? error.code === 'flow-changed'
            ? t('saveConflict')
            : instructionSaveErrorText(t, error)
          : conflictBlocked
            ? t('saveConflict')
            : status?.kind === 'saved'
              ? t('saved')
              : dirty
                ? t('unsaved')
                : ''
      const primaryDisabled = saving || !dirty || conflictBlocked
      const discardDisabled = saving || !dirty || conflictBlocked

      return h(React.Fragment, null,
        h('span', {
          className: 'sfp-sr-only',
          role: 'status',
          'aria-live': 'polite',
          'aria-atomic': 'true',
        }, message),
        h('details', {
          className: 'sfp-instructions',
          open,
          onToggle: event => setOpen(event.currentTarget.open),
        },
          h('summary', null,
            h('span', null, t('flowInstructions')),
            summaryStatus === null
              ? null
              : h('span', {
                className: 'sfp-instructions-summary-status',
                'data-kind': summaryStatus.kind,
              }, summaryStatus.text)),
          h('div', { className: 'sfp-instructions-body' },
            h('p', { className: 'sfp-instructions-hint', id: 'sfp-instructions-hint' }, t('flowInstructionsHint')),
            h('textarea', {
              className: 'sfp-textarea',
              value,
              maxLength: MAX_INSTRUCTIONS_LENGTH,
              disabled: saving,
              'aria-label': t('flowInstructions'),
              'aria-describedby': 'sfp-instructions-hint',
              onChange: event => onDraftChange(event.target.value),
            }),
            conflictBlocked
              ? h('div', { className: 'sfp-instructions-conflict' },
                h('p', { className: 'sfp-state-body' }, t('saveConflict')),
                h('p', { className: 'sfp-instructions-hint' }, t('saveConflictHint')),
                conflictCurrent !== null
                  ? h(React.Fragment, null,
                    h('div', { className: 'sfp-instructions-current' },
                      h('span', { className: 'sfp-field-label' }, t('currentFileInstructions')),
                      h('pre', { className: 'sfp-instructions-current-text' }, conflictCurrent)),
                    h('div', { className: 'sfp-instructions-actions' },
                      h('button', {
                        type: 'button',
                        className: 'sfp-button',
                        onClick: onUseServerVersion,
                      }, t('useServerVersion')),
                      h('button', {
                        type: 'button',
                        className: 'sfp-button',
                        onClick: onOverwrite,
                      }, t('overwriteFile'))))
                  : h('div', { className: 'sfp-instructions-actions' },
                    h('button', {
                      type: 'button',
                      className: 'sfp-button',
                      onClick: onRefresh,
                    }, t('refresh'))))
              : null,
            error !== null && error.code !== 'flow-changed'
              ? h('p', {
                className: 'sfp-instructions-status',
                'data-kind': 'error',
              }, instructionSaveErrorText(t, error))
              : null,
            h('div', { className: 'sfp-instructions-actions' },
              h('button', {
                type: 'button',
                className: 'sfp-button',
                onClick: onSave,
                disabled: primaryDisabled,
                'aria-busy': saving,
              }, saving ? t('saving') : t('save')),
              h('button', {
                type: 'button',
                className: 'sfp-button',
                onClick: onDiscard,
                disabled: discardDisabled,
              }, t('discard'))))))
    }

    function mentionQueryFor(text, caret) {
      if (caret < 0 || caret > text.length) return null
      const before = text.slice(0, caret)
      const match = /(?:^|\s)@([^\s@]*)$/.exec(before)
      if (match === null) return null
      const query = match[1]
      return {
        query,
        start: before.length - query.length - 1,
        end: caret,
      }
    }

    function buildMentionTargets(flow, currentAgentName, t, sessionTitles) {
      if (flow === null || currentAgentName === null) return []
      const targets = []
      for (const agent of flow.agents) {
        if (agent.name === currentAgentName) continue
        for (const session of agent.sessions) {
          if (session.available === false) continue
          const title = sessionDisplayTitle(session, t, sessionTitles)
          const label = (typeof session.label === 'string' ? session.label.trim() : '') || session.session
          const token = agent.sessions.length > 1
            ? `@${agent.name} (sessão ${JSON.stringify(label)})`
            : `@${agent.name}`
          targets.push({
            key: `${agent.name}\u0000${session.session}`,
            agentName: agent.name,
            title,
            token,
            search: `${agent.name} ${title} ${label}`.toLocaleLowerCase('pt-BR'),
          })
        }
      }
      return targets
    }

    function markdownIndent(line) {
      let count = 0
      for (let i = 0; i < line.length; i += 1) {
        if (line[i] === ' ') count += 1
        else if (line[i] === '\t') count += 4 - (count % 4)
        else break
      }
      return count
    }

    function markdownStripIndent(line, max) {
      let removed = 0
      let i = 0
      while (i < line.length && removed < max) {
        if (line[i] === ' ') {
          removed += 1
          i += 1
          continue
        }
        if (line[i] === '\t') {
          const step = 4 - (removed % 4)
          if (removed + step > max) break
          removed += step
          i += 1
          continue
        }
        break
      }
      return line.slice(i)
    }

    function markdownListMarker(line) {
      const match = /^([ \t]*)([-*+]|\d+[.)])[ \t]+(.*)$/.exec(line)
      if (match === null) return null
      const marker = match[2]
      const ordered = /\d/.test(marker)
      return {
        indent: markdownIndent(match[1]),
        marker,
        ordered,
        start: ordered ? Number.parseInt(marker, 10) : 1,
        content: match[3],
      }
    }

    function markdownSplitTableRow(line) {
      let value = line.trim()
      if (value.startsWith('|')) value = value.slice(1)
      if (value.endsWith('|')) value = value.slice(0, -1)
      const cells = []
      let buffer = ''
      for (let i = 0; i < value.length; i += 1) {
        if (value[i] === '\\' && value[i + 1] === '|') {
          buffer += '|'
          i += 1
          continue
        }
        if (value[i] === '|') {
          cells.push(buffer.trim())
          buffer = ''
          continue
        }
        buffer += value[i]
      }
      cells.push(buffer.trim())
      return cells
    }

    function markdownTableDelimiter(line) {
      if (!line.includes('-')) return false
      const cells = markdownSplitTableRow(line)
      return cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell))
    }

    function markdownIsBlockStart(lines, index) {
      const line = lines[index]
      if (line === undefined) return false
      if (/^ {0,3}(`{3,}|~{3,})/.test(line)) return true
      if (/^ {0,3}#{1,6}[ \t]+/.test(line)) return true
      if (/^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(line)) return true
      if (/^ {0,3}>/.test(line)) return true
      const marker = markdownListMarker(line)
      if (marker !== null && marker.indent <= 3) return true
      return line.includes('|') && markdownTableDelimiter(lines[index + 1] ?? '')
    }

    function markdownParagraphText(lines) {
      const parts = []
      for (let i = 0; i < lines.length; i += 1) {
        let line = lines[i]
        const hardBreak = /(?: {2,}|\\)$/.test(line)
        if (hardBreak) line = line.replace(/ +$/, '').replace(/\\$/, '')
        parts.push(line)
        if (i < lines.length - 1) parts.push(hardBreak ? '\n' : ' ')
      }
      return parts.join('').trim()
    }

    function markdownParseList(lines, start, first) {
      const baseIndent = first.indent
      const ordered = first.ordered
      const items = []
      let i = start
      while (i < lines.length) {
        const current = markdownListMarker(lines[i])
        if (current === null || current.indent !== baseIndent || current.ordered !== ordered) break
        let content = current.content
        let task = null
        const taskMatch = /^\[([ xX])\]\s+(.*)$/.exec(content)
        if (taskMatch !== null) {
          task = taskMatch[1].toLowerCase() === 'x'
          content = taskMatch[2]
        }
        const itemLines = [content]
        i += 1
        while (i < lines.length) {
          const line = lines[i]
          if (line.trim() === '') {
            let next = i + 1
            while (next < lines.length && lines[next].trim() === '') next += 1
            if (next >= lines.length) {
              i = next
              break
            }
            const nextMarker = markdownListMarker(lines[next])
            const continues = markdownIndent(lines[next]) > baseIndent
              || (nextMarker !== null && nextMarker.indent === baseIndent && nextMarker.ordered === ordered)
            if (!continues) break
            itemLines.push('')
            i += 1
            continue
          }
          const indent = markdownIndent(line)
          if (indent < baseIndent) break
          const marker = markdownListMarker(line)
          if (marker !== null && marker.indent <= baseIndent) break
          if (indent <= baseIndent && markdownIsBlockStart(lines, i)) break
          itemLines.push(markdownStripIndent(line, baseIndent + 2))
          i += 1
        }
        while (itemLines.length > 0 && itemLines[itemLines.length - 1].trim() === '') itemLines.pop()
        items.push({ task, blocks: markdownParseBlocks(itemLines.join('\n')) })
      }
      return {
        node: { type: 'list', ordered, start: first.start, items },
        next: i,
      }
    }

    function markdownParseTable(lines, start) {
      const head = markdownSplitTableRow(lines[start])
      const delimiter = markdownSplitTableRow(lines[start + 1])
      const align = delimiter.map((cell) => {
        const left = cell.startsWith(':')
        const right = cell.endsWith(':')
        return left && right ? 'center' : right ? 'right' : left ? 'left' : undefined
      })
      const rows = []
      let i = start + 2
      while (i < lines.length) {
        const line = lines[i]
        if (line.trim() === '' || !line.includes('|')) break
        const cells = markdownSplitTableRow(line)
        while (cells.length < head.length) cells.push('')
        rows.push(cells.slice(0, head.length))
        i += 1
      }
      return { node: { type: 'table', head, align, rows }, next: i }
    }

    function markdownParseBlocks(text) {
      const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n')
      const blocks = []
      let i = 0
      while (i < lines.length) {
        const line = lines[i]
        if (line.trim() === '') {
          i += 1
          continue
        }

        const fence = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
        if (fence !== null) {
          const marker = fence[1]
          const fenceChar = marker[0]
          const fenceLength = marker.length
          const info = fence[2].trim()
          const code = []
          i += 1
          while (i < lines.length) {
            const stripped = lines[i].replace(/^ {0,3}/, '')
            let run = 0
            while (stripped[run] === fenceChar) run += 1
            if (run >= fenceLength && stripped.slice(run).trim() === '') {
              i += 1
              break
            }
            code.push(lines[i])
            i += 1
          }
          blocks.push({
            type: 'code',
            language: info === '' ? '' : info.split(/\s+/)[0],
            code: code.join('\n'),
          })
          continue
        }

        const heading = /^ {0,3}(#{1,6})[ \t]+(.*?)\s*#*\s*$/.exec(line)
        if (heading !== null) {
          blocks.push({ type: 'heading', depth: heading[1].length, text: heading[2] })
          i += 1
          continue
        }

        if (/^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(line)) {
          blocks.push({ type: 'hr' })
          i += 1
          continue
        }

        if (/^ {0,3}>/.test(line)) {
          const quoted = []
          while (i < lines.length && /^ {0,3}>/.test(lines[i])) {
            quoted.push(lines[i].replace(/^ {0,3}>[ \t]?/, ''))
            i += 1
          }
          blocks.push({ type: 'blockquote', blocks: markdownParseBlocks(quoted.join('\n')) })
          continue
        }

        if (line.includes('|') && markdownTableDelimiter(lines[i + 1] ?? '')) {
          const table = markdownParseTable(lines, i)
          blocks.push(table.node)
          i = table.next
          continue
        }

        const listMarker = markdownListMarker(line)
        if (listMarker !== null && listMarker.indent <= 3) {
          const list = markdownParseList(lines, i, listMarker)
          blocks.push(list.node)
          i = list.next
          continue
        }

        const paragraph = []
        while (i < lines.length && lines[i].trim() !== '') {
          if (paragraph.length > 0 && markdownIsBlockStart(lines, i)) break
          paragraph.push(lines[i])
          i += 1
        }
        blocks.push({ type: 'paragraph', text: markdownParagraphText(paragraph) })
      }
      return blocks
    }

    function markdownSafeHref(value, image = false) {
      const href = String(value ?? '').trim()
      if (href === '') return null
      if (/^https?:\/\//i.test(href)) return href
      if (!image && /^mailto:/i.test(href)) return href
      if (!image && href.startsWith('#')) return href
      return null
    }

    function markdownFindClosing(text, from, delimiter) {
      let i = from
      while (i < text.length) {
        if (text[i] === '\\') {
          i += 2
          continue
        }
        if (text.startsWith(delimiter, i)) {
          if (delimiter.length === 1) {
            const previous = text[i - 1] ?? ''
            const next = text[i + 1] ?? ''
            if (previous === delimiter || next === delimiter) {
              i += 1
              continue
            }
          }
          return i
        }
        i += 1
      }
      return -1
    }

    function markdownLinkAt(text, start, image, prefix) {
      const labelStart = start + (image ? 2 : 1)
      let depth = 0
      let labelEnd = -1
      for (let i = labelStart; i < text.length; i += 1) {
        if (text[i] === '\\') {
          i += 1
          continue
        }
        if (text[i] === '[') depth += 1
        else if (text[i] === ']') {
          if (depth === 0) {
            labelEnd = i
            break
          }
          depth -= 1
        }
      }
      if (labelEnd < 0 || text[labelEnd + 1] !== '(') return null
      let parenDepth = 1
      let close = -1
      for (let i = labelEnd + 2; i < text.length; i += 1) {
        if (text[i] === '\\') {
          i += 1
          continue
        }
        if (text[i] === '(') parenDepth += 1
        else if (text[i] === ')') {
          parenDepth -= 1
          if (parenDepth === 0) {
            close = i
            break
          }
        }
      }
      if (close < 0) return null
      const label = text.slice(labelStart, labelEnd)
      const destination = text.slice(labelEnd + 2, close).trim()
      let href = destination
      let title
      const angled = /^<([^>]*)>(?:\s+["']([^"']*)["'])?$/.exec(destination)
      if (angled !== null) {
        href = angled[1]
        title = angled[2]
      } else {
        const titled = /^(.*?)(?:\s+["']([^"']*)["'])$/.exec(destination)
        if (titled !== null) {
          href = titled[1].trim()
          title = titled[2]
        }
      }
      if (image) {
        const source = markdownSafeHref(href, true)
        if (source === null) {
          return { element: label, end: close + 1 }
        }
        return {
          element: h('img', {
            key: `${prefix}-image-${close}`,
            className: 'sfp-md-image',
            src: source,
            alt: label,
            ...(title === undefined ? {} : { title }),
            loading: 'lazy',
            referrerPolicy: 'no-referrer',
          }),
          end: close + 1,
        }
      }
      const safe = markdownSafeHref(href)
      if (safe === null) {
        return {
          element: h(React.Fragment, { key: `${prefix}-unsafe-${close}` },
            markdownRenderInline(label, `${prefix}-label-${close}`)),
          end: close + 1,
        }
      }
      return {
        element: h('a', {
          key: `${prefix}-link-${close}`,
          href: safe,
          ...(title === undefined ? {} : { title }),
          target: '_blank',
          rel: 'noopener noreferrer',
        }, markdownRenderInline(label, `${prefix}-label-${close}`)),
        end: close + 1,
      }
    }

    function markdownRenderInline(text, prefix) {
      const nodes = []
      let buffer = ''
      let count = 0
      let i = 0

      function flush() {
        if (buffer !== '') {
          nodes.push(buffer)
          buffer = ''
        }
      }

      function nextKey(kind) {
        count += 1
        return `${prefix}-${kind}-${count}`
      }

      function push(element) {
        flush()
        nodes.push(element)
      }

      while (i < text.length) {
        const character = text[i]
        if (character === '\\' && i + 1 < text.length) {
          buffer += text[i + 1]
          i += 2
          continue
        }
        if (character === '\n') {
          push(h('br', { key: nextKey('br') }))
          i += 1
          continue
        }
        if (character === '`') {
          let run = 0
          while (text[i + run] === '`') run += 1
          let search = i + run
          let close = -1
          while (search < text.length) {
            const found = text.indexOf('`', search)
            if (found < 0) break
            let closingRun = 0
            while (text[found + closingRun] === '`') closingRun += 1
            if (closingRun === run) {
              close = found
              break
            }
            search = found + closingRun
          }
          if (close < 0) {
            buffer += text.slice(i, i + run)
            i += run
            continue
          }
          let code = text.slice(i + run, close)
          if (code.length > 1 && code.startsWith(' ') && code.endsWith(' ') && code.trim() !== '') {
            code = code.slice(1, -1)
          }
          push(h('code', { key: nextKey('code') }, code))
          i = close + run
          continue
        }
        if ((character === '!' && text[i + 1] === '[') || character === '[') {
          const image = character === '!'
          const link = markdownLinkAt(text, i, image, prefix)
          if (link !== null) {
            push(link.element)
            i = link.end
            continue
          }
          if (image) {
            buffer += '!'
            i += 1
            continue
          }
        }
        if (character === '~' && text[i + 1] === '~') {
          const close = markdownFindClosing(text, i + 2, '~~')
          if (close >= 0) {
            const inner = text.slice(i + 2, close)
            const key = nextKey('del')
            push(h('del', { key }, markdownRenderInline(inner, key)))
            i = close + 2
            continue
          }
        }
        if (character === '*' || character === '_') {
          const double = text[i + 1] === character
          if (character === '_' && !double) {
            const previous = text[i - 1] ?? ''
            const next = text[i + 1] ?? ''
            if (/[A-Za-z0-9]/.test(previous) && /[A-Za-z0-9]/.test(next)) {
              buffer += character
              i += 1
              continue
            }
          }
          const delimiter = double ? character + character : character
          const close = markdownFindClosing(text, i + delimiter.length, delimiter)
          if (close >= 0) {
            const inner = text.slice(i + delimiter.length, close)
            if (inner !== '') {
              const key = nextKey(double ? 'strong' : 'em')
              push(h(double ? 'strong' : 'em', { key }, markdownRenderInline(inner, key)))
              i = close + delimiter.length
              continue
            }
          }
        }
        if (character === '<') {
          const end = text.indexOf('>', i + 1)
          if (end > i) {
            const inside = text.slice(i + 1, end)
            const href = markdownSafeHref(inside)
            if (href !== null && !/\s/.test(inside)) {
              const label = inside
              push(h('a', {
                key: nextKey('auto'),
                href,
                target: '_blank',
                rel: 'noopener noreferrer',
              }, label))
              i = end + 1
              continue
            }
          }
        }
        if (
          (character === 'h' || character === 'H')
          && /^https?:\/\//i.test(text.slice(i, i + 8))
          && (i === 0 || /[\s(]/.test(text[i - 1]))
        ) {
          const match = /^https?:\/\/[^\s<>"']+/i.exec(text.slice(i))
          if (match !== null) {
            let href = match[0]
            while (href !== '' && /[.,;:!?]/.test(href[href.length - 1])) {
              href = href.slice(0, -1)
            }
            while (href.endsWith(')') && (href.match(/\(/g) ?? []).length < (href.match(/\)/g) ?? []).length) {
              href = href.slice(0, -1)
            }
            if (href !== '') {
              push(h('a', {
                key: nextKey('url'),
                href,
                target: '_blank',
                rel: 'noopener noreferrer',
              }, href))
              i += href.length
              continue
            }
          }
        }
        buffer += character
        i += 1
      }
      flush()
      return nodes
    }

    function MarkdownCodeBlock({ t, language, code }) {
      const [copied, setCopied] = useState(false)
      useEffect(() => {
        if (!copied) return undefined
        const timer = setTimeout(() => setCopied(false), 1500)
        return () => clearTimeout(timer)
      }, [copied])

      async function copy() {
        try {
          const clipboard = globalThis.navigator?.clipboard
          if (clipboard === undefined || typeof clipboard.writeText !== 'function') return
          await clipboard.writeText(code)
          setCopied(true)
        } catch {
          // Clipboard access can be blocked; leave the code selectable.
        }
      }

      const label = copied ? t('codeCopied') : t('codeCopy')
      return h('div', { className: 'sfp-md-code' },
        h('div', { className: 'sfp-md-code-banner' },
          h('span', { className: 'sfp-md-code-lang' }, language || t('codeBlock')),
          h('button', {
            type: 'button',
            className: 'sfp-md-code-copy',
            'aria-label': label,
            title: label,
            onClick: () => { void copy() },
          }, label)),
        h('pre', null, h('code', null, code)))
    }

    function markdownRenderBlocks(blocks, t, prefix) {
      return blocks.map((block, index) => {
        const key = `${prefix}-${block.type}-${index}`
        if (block.type === 'heading') {
          return h(`h${block.depth}`, { key }, markdownRenderInline(block.text, key))
        }
        if (block.type === 'paragraph') {
          return h('p', { key }, markdownRenderInline(block.text, key))
        }
        if (block.type === 'code') {
          return h(MarkdownCodeBlock, { key, t, language: block.language, code: block.code })
        }
        if (block.type === 'blockquote') {
          return h('blockquote', { key }, markdownRenderBlocks(block.blocks, t, key))
        }
        if (block.type === 'hr') {
          return h('hr', { key })
        }
        if (block.type === 'table') {
          return h('div', { key, className: 'sfp-md-table-scroll' },
            h('table', null,
              h('thead', null, h('tr', null, block.head.map((cell, cellIndex) => h('th', {
                key: `${key}-h-${cellIndex}`,
                style: block.align[cellIndex] === undefined ? undefined : { textAlign: block.align[cellIndex] },
              }, markdownRenderInline(cell, `${key}-h-${cellIndex}`))))),
              h('tbody', null, block.rows.map((row, rowIndex) => h('tr', { key: `${key}-r-${rowIndex}` },
                row.map((cell, cellIndex) => h('td', {
                  key: `${key}-r-${rowIndex}-c-${cellIndex}`,
                  style: block.align[cellIndex] === undefined ? undefined : { textAlign: block.align[cellIndex] },
                }, markdownRenderInline(cell, `${key}-r-${rowIndex}-c-${cellIndex}`))))))))
        }
        if (block.type === 'list') {
          return h(block.ordered ? 'ol' : 'ul', {
            key,
            className: 'sfp-md-list',
            ...(block.ordered && block.start !== 1 ? { start: block.start } : {}),
          }, block.items.map((item, itemIndex) => {
            const itemKey = `${key}-item-${itemIndex}`
            if (item.task !== null && item.blocks[0]?.type === 'paragraph') {
              const first = item.blocks[0]
              const firstKey = `${itemKey}-p-0`
              return h('li', { key: itemKey, className: 'sfp-md-task' },
                h('p', { key: firstKey },
                  h('input', {
                    type: 'checkbox',
                    checked: item.task,
                    disabled: true,
                    readOnly: true,
                    tabIndex: -1,
                  }),
                  ' ',
                  markdownRenderInline(first.text, firstKey)),
                markdownRenderBlocks(item.blocks.slice(1), t, `${itemKey}-rest`))
            }
            const checkbox = item.task === null
              ? null
              : h('input', {
                type: 'checkbox',
                checked: item.task,
                disabled: true,
                readOnly: true,
                tabIndex: -1,
              })
            return h('li', { key: itemKey, className: item.task === null ? undefined : 'sfp-md-task' },
              checkbox,
              markdownRenderBlocks(item.blocks, t, `${itemKey}-body`))
          }))
        }
        return h('p', { key }, markdownRenderInline(String(block.text ?? ''), key))
      })
    }

    function MarkdownMessage({ text, t }) {
      const blocks = useMemo(() => markdownParseBlocks(text), [text])
      return h('div', { className: 'sfp-markdown' }, markdownRenderBlocks(blocks, t, 'sfp-md'))
    }

    function ChatComposer({ t, sessionId, sessionLabel = '', flowId, mentionTargets = [], onSent }) {
      const initial = readStoredChatDraft(sessionId)
      const [text, setText] = useState(initial.text)
      const [requestId, setRequestId] = useState(initial.requestId)
      const [caret, setCaret] = useState(initial.text.length)
      const [sending, setSending] = useState(false)
      const [error, setError] = useState(null)
      const [notice, setNotice] = useState('')
      const [activeIndex, setActiveIndex] = useState(0)
      const textareaRef = useRef(null)
      const listboxId = 'sfp-mention-listbox'
      const mentionInfo = mentionQueryFor(text, caret)
      const query = mentionInfo === null ? '' : mentionInfo.query.toLocaleLowerCase('pt-BR')
      const filteredMentions = mentionInfo === null
        ? []
        : mentionTargets.filter(target => target.search.includes(query))
      const pickerOpen = mentionInfo !== null && filteredMentions.length > 0
      const highlighted = pickerOpen
        ? Math.min(activeIndex, filteredMentions.length - 1)
        : 0

      useEffect(() => {
        setActiveIndex(0)
      }, [mentionInfo?.query ?? null])

      useEffect(() => {
        const node = textareaRef.current
        if (node === null) return
        node.style.height = 'auto'
        node.style.height = `${Math.min(Math.max(node.scrollHeight, 44), 160)}px`
      }, [text])

      function updateDraft(nextText, nextRequestId) {
        setText(nextText)
        setRequestId(nextRequestId)
        writeStoredChatDraft(sessionId, { text: nextText, requestId: nextRequestId })
        setError(null)
        setNotice('')
      }

      function chooseMention(index) {
        if (mentionInfo === null) return
        const target = filteredMentions[index]
        if (target === undefined) return
        const nextText = `${text.slice(0, mentionInfo.start)}${target.token} ${text.slice(mentionInfo.end)}`
        const nextCaret = mentionInfo.start + target.token.length + 1
        updateDraft(nextText, '')
        setCaret(nextCaret)
        setActiveIndex(0)
        requestAnimationFrame(() => {
          const node = textareaRef.current
          if (node === null) return
          node.focus()
          node.setSelectionRange(nextCaret, nextCaret)
        })
      }

      async function send() {
        const trimmed = text.trim()
        if (trimmed === '' || sending) return
        const attemptId = requestId !== '' ? requestId : newChatRequestId()
        if (requestId === '') {
          setRequestId(attemptId)
          writeStoredChatDraft(sessionId, { text, requestId: attemptId })
        }
        setSending(true)
        setError(null)
        setNotice('')
        try {
          await sendChatMessage(sessionId, trimmed, attemptId, flowId, AbortSignal.timeout(20_000))
          setText('')
          setRequestId('')
          setCaret(0)
          writeStoredChatDraft(sessionId, { text: '', requestId: '' })
          setNotice(t('chatSent'))
          onSent?.()
        } catch (caught) {
          setError(caught)
        } finally {
          setSending(false)
        }
      }

      function moveCaret(event) {
        setCaret(event.target.selectionStart ?? event.target.value.length)
      }

      function handleKeyDown(event) {
        if (event.nativeEvent?.isComposing) return
        if (pickerOpen) {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            setActiveIndex(index => (index + 1) % filteredMentions.length)
            return
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault()
            setActiveIndex(index => (index - 1 + filteredMentions.length) % filteredMentions.length)
            return
          }
          if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault()
            chooseMention(highlighted)
            return
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            setCaret(-1)
            return
          }
        }
        if (event.key === 'Enter' && !event.shiftKey) {
          event.preventDefault()
          void send()
        }
      }

      const liveMessage = sending
        ? t('chatSending')
        : error === null
          ? notice
          : chatErrorText(t, error)

      return h('form', {
        className: 'sfp-chat-composer',
        onSubmit: (event) => {
          event.preventDefault()
          void send()
        },
      },
      h('span', {
        className: 'sfp-sr-only',
        role: 'status',
        'aria-live': 'polite',
        'aria-atomic': 'true',
      }, liveMessage),
      h('div', { className: 'sfp-chat-box' },
      h('div', { className: 'sfp-mention-wrap' },
        pickerOpen
          ? h('div', {
            className: 'sfp-mention-list',
            id: listboxId,
            role: 'listbox',
            'aria-label': t('chatMentions'),
          }, filteredMentions.map((target, index) => h('button', {
            key: target.key,
            id: `sfp-mention-${index}`,
            type: 'button',
            role: 'option',
            'aria-selected': index === highlighted,
            className: `sfp-mention-option${index === highlighted ? ' is-active' : ''}`,
            onMouseDown: event => event.preventDefault(),
            onClick: () => chooseMention(index),
          },
          h('span', { className: 'sfp-mention-name' }, target.agentName),
          h('span', { className: 'sfp-mention-session' }, target.title))))
          : null,
        h('textarea', {
          ref: textareaRef,
          className: 'sfp-textarea sfp-chat-input',
          value: text,
          rows: 2,
          maxLength: MAX_MESSAGE_LENGTH,
          disabled: sending,
          placeholder: sessionLabel === ''
            ? t('chatPlaceholder')
            : t('chatPlaceholderSession', { session: sessionLabel }),
          'aria-label': t('chatMessage'),
          'aria-describedby': 'sfp-chat-hint',
          'aria-autocomplete': 'list',
          'aria-expanded': pickerOpen,
          'aria-controls': pickerOpen ? listboxId : undefined,
          'aria-activedescendant': pickerOpen ? `sfp-mention-${highlighted}` : undefined,
          onChange: (event) => {
            const nextText = event.target.value
            updateDraft(nextText, '')
            setCaret(event.target.selectionStart ?? nextText.length)
          },
          onKeyDown: handleKeyDown,
          onKeyUp: (event) => {
            if (event.key === 'Escape' || event.key === 'Enter' || event.key === 'Tab') return
            moveCaret(event)
          },
          onClick: moveCaret,
          onSelect: moveCaret,
          onBlur: () => setCaret(-1),
        })),
      h('button', {
        type: 'submit',
        className: 'sfp-send-button',
        'aria-label': t('chatSend'),
        title: t('chatSend'),
        disabled: text.trim() === '' || sending,
        'aria-busy': sending,
      }, sending
        ? h('span', { className: 'sfp-spinner sfp-send-spinner', 'aria-hidden': true })
        : h(SendIcon, { size: 16 }))),
      h('p', { className: 'sfp-sr-only', id: 'sfp-chat-hint' }, t('chatHint')),
      error === null
        ? null
        : h('p', { className: 'sfp-composer-error', role: 'alert' }, chatErrorText(t, error)),
      notice === ''
        ? null
        : h('p', { className: 'sfp-composer-notice', role: 'status' }, notice))
    }

    function ErrorList({ t, errors }) {
      if (errors.length === 0) return null
      return h('section', { className: 'sfp-errors', role: 'status', 'aria-live': 'polite' },
        h('h2', { className: 'sfp-errors-title' }, t('errorsTitle')),
        h('ul', { className: 'sfp-error-list' },
          errors.map((error, index) => h('li', { key: `${error.file ?? 'general'}-${index}` },
            h('span', { className: 'sfp-error-file' }, error.file ?? t('general')),
            ' — ',
            flowErrorText(t, error)))))
    }

    function EmptyState({ t, directory }) {
      return h('section', { className: 'sfp-card sfp-state' },
        h('h2', { className: 'sfp-state-title' }, t('emptyTitle')),
        h('p', { className: 'sfp-state-body' }, t('emptyHint')),
        directory === undefined ? null : h('code', { className: 'sfp-code' }, directory))
    }

    function MissingState({ t, directory }) {
      return h('section', { className: 'sfp-card sfp-state' },
        h('h2', { className: 'sfp-state-title' }, t('missingTitle')),
        h('p', { className: 'sfp-state-body' }, t('missingHint')),
        h('code', { className: 'sfp-code' }, directory))
    }

    function NoValidFlows({ t, directory }) {
      return h('section', { className: 'sfp-card sfp-state' },
        h('h2', { className: 'sfp-state-title' }, t('noValidTitle')),
        h('p', { className: 'sfp-state-body' }, t('noValidHint')),
        h('code', { className: 'sfp-code' }, directory))
    }

    function ContactList({
      t,
      agents,
      selectedName,
      onSelect,
      contactRefs,
      activeSessionsByAgent,
      unreadByAgent,
      pendingByAgent,
      groupSelected,
      onSelectGroup,
      groupSummary,
      groupStates,
      unreadBySession,
      sessionTitles,
    }) {
      return h('aside', { className: 'sfp-card sfp-sidebar', 'aria-label': t('contacts') },
        h('h2', { className: 'sfp-section-label' }, t('contacts')),
        h('button', {
          type: 'button',
          className: 'sfp-contact sfp-group-contact',
          'aria-pressed': groupSelected === true,
          onClick: onSelectGroup,
        },
          h('span', { className: 'sfp-avatar sfp-group-avatar', 'aria-hidden': true }, h(FlowGlyph, { size: 18 })),
          h('span', { className: 'sfp-contact-text' },
            h('span', { className: 'sfp-contact-name-row' },
              h('span', { className: 'sfp-contact-name' }, t('group'))),
            h('span', { className: 'sfp-contact-role' }, groupSummary))),
        agents.map((agent) => {
          const selected = agent.name === selectedName
          const unread = unreadByAgent?.get(agent.name) ?? 0
          const pending = pendingByAgent?.get(agent.name) ?? 0
          const unreadSession = agent.sessions.find(item => (
            (unreadBySession?.get(item.session) ?? 0) > 0
          ))
          const previewSession = unreadSession
            ?? activeSessionsByAgent?.get(agent.name)
            ?? agent.sessions[0]
            ?? null
          const previewSessionTitle = previewSession === null
            ? null
            : sessionDisplayTitle(previewSession, t, sessionTitles)
          return h('button', {
            key: agent.name,
            type: 'button',
            className: 'sfp-contact',
            'aria-pressed': selected,
            onClick: () => { onSelect(agent.name) },
            ref: (node) => {
              if (node) contactRefs.current.set(agent.name, node)
              else contactRefs.current.delete(agent.name)
            },
          },
          h('span', { className: 'sfp-avatar', 'aria-hidden': true }, initials(agent.name)),
          h('span', { className: 'sfp-contact-text' },
            h('span', { className: 'sfp-contact-name-row' },
              h('span', { className: 'sfp-contact-name' }, agent.name),
              unread > 0
                ? h('span', {
                  className: 'sfp-unread-badge',
                  title: t('unreadCount', { count: unread }),
                  'aria-label': t('unreadCount', { count: unread }),
                }, String(unread))
                : null),
            h('span', { className: 'sfp-contact-role-row' },
              h('span', { className: 'sfp-contact-role' }, agent.role === '' ? t('noRole') : agent.role),
              pending > 0
                ? h('span', {
                  className: 'sfp-pending-badge',
                  title: t('pendingCount', { count: pending }),
                  'aria-label': t('pendingCount', { count: pending }),
                }, t('pendingShort', { count: pending }))
                : null),
            previewSessionTitle === null
              ? null
              : h('span', { className: 'sfp-contact-session' }, previewSessionTitle)),
          h(GroupStatusBadge, {
            t,
            state: groupStates?.states.get(agent.name) ?? {
              key: 'free',
              short: t('groupShortFree'),
              label: t('statusFree'),
            },
          }))
        }))
    }

    function GroupRoom({
      t,
      flow,
      notifications,
      activityEvents,
      activityLoading,
      activityError,
      onRetryActivity,
      onOpenAgent,
      onBack,
      narrow,
    }) {
      const headingRef = useRef(null)
      const feedRef = useRef(null)
      const feedAtBottomRef = useRef(true)
      const lastFeedEventRef = useRef(null)
      const [newFeedEvents, setNewFeedEvents] = useState(false)
      useEffect(() => {
        headingRef.current?.focus()
      }, [flow.id])

      const groupStates = groupAgentStates(flow, notifications, t)
      const approvalAgents = flow.agents.filter(agent => groupStates.states.get(agent.name)?.key === 'approval')
      const permissionAgents = flow.agents.filter(agent => groupStates.states.get(agent.name)?.key === 'permission')
      const messages = [...activityEvents].sort((left, right) => (
        left.createdAt - right.createdAt || String(left.id).localeCompare(String(right.id))
      ))

      useEffect(() => {
        lastFeedEventRef.current = null
        feedAtBottomRef.current = true
        setNewFeedEvents(false)
      }, [flow.id])

      useEffect(() => {
        const node = feedRef.current
        if (node === null) return
        const last = messages[messages.length - 1]
        const lastId = last === undefined ? null : last.id
        const previous = lastFeedEventRef.current
        lastFeedEventRef.current = lastId
        if (lastId === null) return
        if (previous === null) {
          node.scrollTop = node.scrollHeight
          feedAtBottomRef.current = true
          return
        }
        if (previous === lastId) return
        if (feedAtBottomRef.current) {
          node.scrollTop = node.scrollHeight
        } else {
          setNewFeedEvents(true)
        }
      }, [messages, flow.id])

      function handleFeedScroll(event) {
        const node = event.currentTarget
        const atBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 32
        feedAtBottomRef.current = atBottom
        if (atBottom) setNewFeedEvents(false)
      }

      function scrollFeedToBottom() {
        const node = feedRef.current
        if (node !== null) node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' })
        setNewFeedEvents(false)
      }

      return h('section', {
        className: `sfp-card sfp-detail sfp-group-room${narrow ? ' sfp-group-room-narrow' : ''}`,
        'aria-label': t('group'),
      },
        h('div', { className: 'sfp-group-head' },
          narrow && onBack !== undefined
            ? h('button', {
              type: 'button',
              className: 'sfp-icon-button sfp-chat-back',
              onClick: onBack,
              'aria-label': t('back'),
              title: t('back'),
            }, h(BackIcon, { size: 18 }))
            : null,
          h('div', { className: 'sfp-group-head-copy' },
            h('h2', { className: 'sfp-panel-title', ref: headingRef, tabIndex: -1 }, t('group')),
            h('p', { className: 'sfp-group-flow-name' }, flow.name))),
        h('div', { className: 'sfp-group-people' },
          flow.agents.map((agent) => {
            const state = groupStates.states.get(agent.name) ?? {
              key: 'free',
              short: t('groupShortFree'),
              label: t('statusFree'),
            }
            return h('button', {
              key: agent.name,
              type: 'button',
              className: `sfp-group-person sfp-group-person-${state.key}`,
              onClick: () => { onOpenAgent(agent.name) },
              'aria-label': t('groupOpenContact', { name: agent.name }),
              title: `${agent.name} — ${state.label}`,
            },
              h('span', { className: 'sfp-avatar sfp-group-person-avatar', 'aria-hidden': true }, initials(agent.name)),
              h('span', { className: 'sfp-group-person-label' }, state.short))
          })),
        approvalAgents.length === 0 && permissionAgents.length === 0
          ? null
          : h('div', { className: 'sfp-group-banners' },
            approvalAgents.map(agent => h('div', {
              key: `approval-${agent.name}`,
              className: 'sfp-group-banner sfp-group-banner-approval',
              role: 'status',
            },
              h('span', { className: 'sfp-group-banner-text' }, t('groupApprovalBanner', { name: agent.name })),
              h('button', {
                type: 'button',
                className: 'sfp-button sfp-button-primary sfp-group-banner-button',
                onClick: () => { onOpenAgent(agent.name) },
              }, t('groupOpen')))),
            permissionAgents.map(agent => h('div', {
              key: `permission-${agent.name}`,
              className: 'sfp-group-banner sfp-group-banner-permission',
              role: 'status',
            },
              h('span', { className: 'sfp-group-banner-text' }, t('groupPermissionBanner', { name: agent.name })),
              h('button', {
                type: 'button',
                className: 'sfp-button sfp-button-primary sfp-group-banner-button',
                onClick: () => { onOpenAgent(agent.name) },
              }, t('groupOpen'))))),
        h('div', { className: 'sfp-group-feed', ref: feedRef, onScroll: handleFeedScroll },
          h('h3', { className: 'sfp-sr-only' }, t('groupActivity')),
          activityLoading
            ? h('p', { className: 'sfp-inline-state' }, t('groupActivityLoading'))
            : activityError
              ? h('div', { className: 'sfp-inline-state', role: 'alert' },
                h('p', { className: 'sfp-state-body' }, t('groupActivityError')),
                h('button', {
                  type: 'button',
                  className: 'sfp-button sfp-button-small',
                  onClick: onRetryActivity,
                }, t('retry')))
              : messages.length === 0
                ? h('p', { className: 'sfp-inline-state' }, t('groupActivityEmpty'))
                : h('ul', { className: 'sfp-group-messages' },
                  messages.map((event, index) => {
                    const actorAgentName = groupEventAgentName(event, 'actor')
                    const targetAgentName = groupEventAgentName(event, 'target')
                    const agentName = actorAgentName || targetAgentName
                    const canOpen = agentName !== ''
                      && flow.agents.some(agent => agent.name === agentName)
                    const actor = actorAgentName || event.actor
                    const target = targetAgentName || event.target
                    const isStatus = event.kind === 'status'
                    const actorState = groupStates.states.get(actorAgentName)
                    const header = isStatus
                      ? `${actor} · ${actorState?.label ?? t('statusChecking')}`
                      : target === ''
                        ? actor
                        : `${actor} → ${target}`
                    const time = formatActivityTime(event.createdAt)
                    const previous = index > 0 ? messages[index - 1] : null
                    const showDate = previous === null
                      || activityDateKey(previous.createdAt) !== activityDateKey(event.createdAt)
                    return h(React.Fragment, { key: event.id },
                      showDate
                        ? h('li', {
                          key: `date-${activityDateKey(event.createdAt)}-${index}`,
                          className: 'sfp-group-date',
                          role: 'separator',
                        }, h('span', null, formatActivityDate(t, event.createdAt)))
                        : null,
                      h('li', { key: event.id },
                      h('button', {
                        type: 'button',
                        className: 'sfp-group-message',
                        disabled: !canOpen,
                        'aria-label': t('groupOpenContact', { name: actor }),
                        onClick: () => {
                          if (canOpen) onOpenAgent(agentName)
                        },
                      },
                      h('span', { className: 'sfp-avatar sfp-group-message-avatar', 'aria-hidden': true }, initials(actor)),
                      h('span', { className: 'sfp-group-message-bubble' },
                        h('span', { className: 'sfp-group-message-meta' }, header),
                        h('span', { className: 'sfp-group-message-text' }, summarizeGroupText(event.text)),
                        h('span', { className: 'sfp-group-message-time' },
                          isStatus ? t('groupUpdatedAt', { time }) : time)))))
                  })),
          newFeedEvents
            ? h('button', {
              type: 'button',
              className: 'sfp-group-new',
              onClick: scrollFeedToBottom,
            }, t('newMessages'), h('span', { 'aria-hidden': true }, ' ↓'))
            : null))
    }

    function ContactDetail({
      t,
      agent,
      session,
      onBack,
      narrow,
      headingRef,
      onSelectSession,
      onOpenSession,
      conversationVersion,
      onRetryConversation,
      mentionTargets,
      unreadBySession,
      pendingBySession,
      unreadMessageIds,
      flowId,
      sessionTitles,
      replyBanner,
    }) {
      if (!agent) {
        return h('section', { className: 'sfp-card sfp-state' },
          h('h2', { className: 'sfp-state-title' }, t('selectContact')),
          h('p', { className: 'sfp-state-body' }, t('selectContactHint')))
      }
      const canOpen = session !== null && session.available !== false && typeof onOpenSession === 'function'
      const backButton = onBack === undefined ? null : h('button', {
        type: 'button',
        className: narrow ? 'sfp-icon-button sfp-chat-back' : 'sfp-button sfp-back-button',
        onClick: onBack,
        ...(narrow ? { 'aria-label': t('back'), title: t('back') } : {}),
      }, narrow ? h(BackIcon, { size: 18 }) : `← ${t('back')}`)
      const head = h('div', { className: 'sfp-detail-head' },
        h('span', { className: 'sfp-avatar sfp-avatar-large', 'aria-hidden': true }, initials(agent.name)),
        h('div', { className: 'sfp-detail-copy' },
          h('h2', { className: 'sfp-detail-name', ref: headingRef, tabIndex: -1 }, agent.name),
          h('p', { className: 'sfp-detail-role' }, agent.role === '' ? t('noRole') : agent.role)),
        h(StatusBadge, { t, status: sessionStatus(session) }))
      return h('section', {
        className: `sfp-card sfp-detail${narrow ? ' sfp-detail-chat' : ''}`,
        'aria-label': t('contactDetails'),
      },
        narrow
          ? h('div', { className: 'sfp-chat-top' }, backButton, head)
          : h(React.Fragment, null, backButton, head),
        agent.sessions.length > 0
          ? h('div', { className: 'sfp-session-tabs-row' },
            h('div', {
              className: 'sfp-session-tabs',
              role: 'tablist',
              'aria-label': t('session'),
            }, agent.sessions.map((item) => {
              const unread = unreadBySession?.get(item.session) ?? 0
              const itemStatus = sessionStatus(item)
              const selected = item.session === session?.session
              const label = sessionDisplayTitle(item, t, sessionTitles)
              return h('button', {
                key: item.session,
                type: 'button',
                role: 'tab',
                'aria-selected': selected,
                className: `sfp-session-tab${selected ? ' is-selected' : ''}`,
                title: `${label} — ${sessionStatusLabel(t, itemStatus)}`,
                onClick: () => onSelectSession(item.session),
              },
              h('span', { className: `sfp-session-dot sfp-session-dot-${itemStatus}`, 'aria-hidden': true }),
              h('span', { className: 'sfp-session-tab-title' }, label),
              unread > 0
                ? h('span', {
                  className: 'sfp-unread-badge',
                  title: t('unreadCount', { count: unread }),
                  'aria-label': t('unreadCount', { count: unread }),
                }, String(unread))
                : null)
            })),
            h('button', {
              type: 'button',
              className: 'sfp-button sfp-open-session sfp-session-open',
              'aria-label': t('openNativeSession'),
              title: t('openNativeSession'),
              disabled: !canOpen,
              onClick: () => {
                if (canOpen) onOpenSession(session.session)
              },
            }, h(ExternalIcon, { size: 14 }), h('span', { className: 'sfp-open-label' }, t('openNativeSession'))))
          : h('p', { className: 'sfp-inline-state' }, t('noSession')),
        replyBanner === null || replyBanner === undefined
          ? null
          : h('div', { className: 'sfp-session-reply-banner', role: 'status' },
            h('span', { className: 'sfp-session-reply-text' },
              t('replyInSession', { session: replyBanner.title })),
            h('button', {
              type: 'button',
              className: 'sfp-button sfp-button-primary sfp-session-reply-view',
              onClick: () => onSelectSession(replyBanner.sessionId),
            }, t('view'))),
        session === null
          ? null
          : h('p', { className: 'sfp-workspace-line' },
            h('span', null, `${t('workspace')}:`),
            h('code', { className: 'sfp-code' }, session.workspace)),
        session !== null
          && session.available !== false
          && Array.isArray(session.pendingInput)
          && session.pendingInput.includes('approval')
          ? h('div', { className: 'sfp-approval-notice', role: 'status' },
            h('p', { className: 'sfp-approval-text' }, t('approvalNotice')),
            h('button', {
              type: 'button',
              className: 'sfp-button sfp-button-small',
              disabled: !canOpen,
              onClick: () => {
                if (canOpen) onOpenSession(session.session)
              },
            }, h(ExternalIcon, { size: 13 }), h('span', null, t('openNativeSession'))))
          : null,
        session !== null && session.available !== false
          ? h(SessionConversation, {
            t,
            sessionId: session.session,
            agentName: agent.name,
            refreshToken: conversationVersion,
            onRetry: () => onRetryConversation(session.session),
            onSent: () => onRetryConversation(session.session),
            mentionTargets,
            unreadMessageIds,
            sessionLabel: session === null ? '' : sessionDisplayTitle(session, t, sessionTitles),
            narrow,
            flowId,
          })
          : h('div', { className: 'sfp-inline-state', role: 'alert' },
            h('p', { className: 'sfp-state-body' }, sessionErrorText(t, session)),
            session === null ? null : h('p', { className: 'sfp-state-body' }, t('sessionNotAvailableHint'))))
    }

    function SessionConversation({ t, sessionId, sessionLabel = '', agentName, refreshToken, onRetry, onSent, mentionTargets, unreadMessageIds, narrow, flowId }) {
      const [state, setState] = useState({
        sessionId: null,
        messages: [],
        queue: [],
        hasMore: false,
        loading: true,
        error: null,
        loaded: false,
      })
      const scrollRef = useRef(null)
      const headingRef = useRef(null)
      const queueHeadingRef = useRef(null)
      const followRef = useRef(true)
      const lastSessionRef = useRef(null)
      const sessionIdRef = useRef(sessionId)
      sessionIdRef.current = sessionId
      const [queueBusy, setQueueBusy] = useState(null)
      const [queueActionError, setQueueActionError] = useState(null)
      const [queueNotice, setQueueNotice] = useState(null)
      const [mobileQueueOpen, setMobileQueueOpen] = useState(false)

      useEffect(() => {
        setQueueBusy(null)
        setQueueActionError(null)
        setQueueNotice(null)
        setMobileQueueOpen(false)
      }, [sessionId])

      useEffect(() => {
        const controller = new AbortController()
        setState(previous => previous.sessionId === sessionId
          ? { ...previous, loading: true, error: null }
          : { sessionId, messages: [], queue: [], hasMore: false, loading: true, error: null, loaded: false })
        fetchConversation(sessionId, flowId, controller.signal)
          .then((payload) => {
            setQueueActionError(null)
            setState({
              sessionId,
              messages: payload.messages,
              queue: payload.queue,
              hasMore: payload.hasMore,
              loading: false,
              error: null,
              loaded: true,
            })
          })
          .catch((caught) => {
            if (caught?.name === 'AbortError') return
            setState(previous => previous.sessionId === sessionId
              ? { ...previous, loading: false, error: caught }
              : { sessionId, messages: [], queue: [], hasMore: false, loading: false, error: caught, loaded: false })
          })
        return () => controller.abort()
      }, [sessionId, refreshToken, flowId])

      const current = state.sessionId === sessionId
      const messages = current ? state.messages : []
      const queue = current ? state.queue : []
      const loading = !current || state.loading
      const error = current ? state.error : null
      const hasMore = current ? state.hasMore : false
      const queueKnown = current && state.loaded
      const unreadSet = new Set(Array.isArray(unreadMessageIds) ? unreadMessageIds : [])
      const firstUnreadIndex = messages.findIndex(message => (
        typeof message.rpcId === 'string' && unreadSet.has(message.rpcId)
      ))

      useEffect(() => {
        const node = scrollRef.current
        if (node === null) return
        if (lastSessionRef.current !== sessionId) {
          lastSessionRef.current = sessionId
          followRef.current = true
        }
        if (followRef.current) node.scrollTop = node.scrollHeight
      }, [sessionId, messages.length])

      function retry() {
        headingRef.current?.focus()
        onRetry()
      }

      async function cancelQueued(itemId) {
        if (queueBusy !== null || itemId === '') return
        const cancelledSessionId = sessionId
        setQueueBusy(itemId)
        setQueueActionError(null)
        setQueueNotice(null)
        try {
          await cancelQueuedFlowMessage(sessionId, itemId, AbortSignal.timeout(15_000))
          if (sessionIdRef.current !== cancelledSessionId) return
          setQueueNotice(t('queueCancelled'))
          queueHeadingRef.current?.focus()
          onRetry()
        } catch (caught) {
          if (sessionIdRef.current !== cancelledSessionId) return
          setQueueActionError(caught)
          if (caught?.code === 'queue-item-not-found' || caught?.code === 'session-not-found') {
            queueHeadingRef.current?.focus()
            onRetry()
          }
        } finally {
          if (sessionIdRef.current === cancelledSessionId) setQueueBusy(null)
        }
      }

      return h('div', { className: 'sfp-detail-body' },
        h('section', { className: 'sfp-panel sfp-conversation', 'aria-label': t('conversation') },
          h('div', { className: 'sfp-panel-head' },
            h('h3', { className: 'sfp-panel-title', ref: headingRef, tabIndex: -1 }, t('conversation')),
            h('span', { className: 'sfp-panel-meta' }, t('compactConversation'))),
          loading && messages.length === 0
            ? h('div', { className: 'sfp-loading', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'sfp-spinner', 'aria-hidden': true }),
              h('span', null, t('loadingConversation')))
            : error !== null && messages.length === 0
              ? h('div', { className: 'sfp-inline-state', role: 'alert' },
                h('p', { className: 'sfp-state-body' }, conversationErrorText(t, error)),
                h('button', { type: 'button', className: 'sfp-button', onClick: retry }, t('retry')))
              : messages.length > 0
                ? h('div', {
                  className: 'sfp-messages',
                  ref: scrollRef,
                  role: 'log',
                  'aria-label': t('conversation'),
                  onScroll: (event) => {
                    const node = event.currentTarget
                    followRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 48
                  },
                },
                  hasMore ? h('p', { className: 'sfp-history-note' }, t('partialHistory')) : null,
                  messages.map((message, index) => h(React.Fragment, {
                    key: `${message.role}-${message.id}-${message.seq}`,
                  },
                  index === firstUnreadIndex
                    ? h('p', { className: 'sfp-new-message', role: 'status' }, t('newMessage'))
                    : null,
                  h('article', {
                    className: `sfp-message sfp-message-${message.role}${message.flow ? ' sfp-message-flow' : ''}${message.flow?.outgoing ? ' sfp-message-flow-outgoing' : ''}`,
                  },
                  h('span', { className: 'sfp-message-author' },
                    message.flow
                      ? flowMessageAuthor(t, message.flow)
                      : message.role === 'user'
                        ? t('you')
                        : agentName),
                  message.flow || message.role === 'assistant'
                    ? h(MarkdownMessage, { text: message.flow ? message.flow.body : message.text, t })
                    : h('div', { className: 'sfp-message-text' }, message.text)))))
                : h('p', { className: 'sfp-empty-line' }, t('noMessages')),
          error !== null && messages.length > 0
            ? h('div', { className: 'sfp-inline-state', role: 'alert' },
              h('p', { className: 'sfp-state-body' }, conversationErrorText(t, error)),
              h('button', { type: 'button', className: 'sfp-button', onClick: retry }, t('retry')))
            : null,
          queueKnown && queue.length > 0
            ? h('button', {
              type: 'button',
              className: 'sfp-button sfp-button-primary sfp-queue-chip',
              'aria-expanded': narrow ? mobileQueueOpen : undefined,
              onClick: () => {
                if (narrow) setMobileQueueOpen(open => !open)
                else queueHeadingRef.current?.focus()
              },
            }, t('queueCount', { count: queue.length }))
            : null,
          h(ChatComposer, {
            key: sessionId,
            t,
            sessionId,
            sessionLabel,
            flowId,
            mentionTargets,
            onSent,
          })),
        h('section', {
          className: `sfp-panel sfp-queue-panel${narrow && mobileQueueOpen ? ' is-open' : ''}${!queueKnown || queue.length === 0 ? ' is-empty' : ''}`,
          'aria-label': t('queue'),
        },
          h('div', { className: 'sfp-panel-head' },
            h('h3', { className: 'sfp-panel-title', ref: queueHeadingRef, tabIndex: -1 }, t('queue')),
            h('span', { className: 'sfp-panel-meta' }, queueKnown ? String(queue.length) : ''),
            narrow && mobileQueueOpen
              ? h('button', {
                type: 'button',
                className: 'sfp-icon-button sfp-queue-close',
                'aria-label': t('close'),
                title: t('close'),
                onClick: () => setMobileQueueOpen(false),
              }, h('span', { 'aria-hidden': true }, '×'))
              : null),
          queueActionError === null
            ? queueNotice === null
              ? null
              : h('p', { className: 'sfp-queue-feedback', 'data-kind': 'success', role: 'status' }, queueNotice)
            : h('p', { className: 'sfp-queue-feedback', 'data-kind': 'error', role: 'status' }, queueCancelErrorText(t, queueActionError)),
          queueKnown
            ? queue.length > 0
              ? h('ul', { className: 'sfp-queue-list' },
                queue.map((item, index) => h('li', {
                  key: `${item.id || 'queued'}-${index}`,
                  className: 'sfp-queue-item',
                },
                h('span', { className: 'sfp-queue-text' },
                  [item.text, Array.isArray(item.nonTextTypes) && item.nonTextTypes.length > 0
                    ? t('queueNonText')
                    : null].filter(Boolean).join('\n\n')),
                item.managed === true
                  ? h('button', {
                    type: 'button',
                    className: 'sfp-button sfp-button-small',
                    'aria-label': (() => {
                      const snippet = String(item.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 80)
                      return snippet === '' ? t('queueCancel') : `${t('queueCancel')}: ${snippet}`
                    })(),
                    onClick: () => { void cancelQueued(item.id) },
                    disabled: queueBusy !== null,
                    'aria-busy': queueBusy === item.id,
                  }, queueBusy === item.id ? t('queueCancelling') : t('queueCancel'))
                  : null)))
              : h('p', { className: 'sfp-empty-line' }, t('queueEmpty'))
            : error !== null
              ? h('div', { className: 'sfp-inline-state', role: 'alert' },
                h('p', { className: 'sfp-state-body' }, t('queueUnavailable')),
                h('button', { type: 'button', className: 'sfp-button', onClick: retry }, t('retry')))
              : loading
                ? h('div', {
                  className: 'sfp-loading',
                  role: 'status',
                  'aria-live': 'polite',
                  'aria-label': t('loadingConversation'),
                }, h('span', { className: 'sfp-spinner', 'aria-hidden': true }))
                : h('p', { className: 'sfp-empty-line' }, t('queueEmpty'))))
    }

    function FlowActionDialog({ t, action, onDecided }) {
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const headingRef = useRef(null)

      useEffect(() => {
        headingRef.current?.focus()
      }, [action.id])

      async function decide(decision) {
        if (busy) return
        setBusy(true)
        setError(null)
        try {
          await decideFlowAction(action.id, decision, AbortSignal.timeout(15_000))
          onDecided?.()
        } catch (caught) {
          setError(caught)
        } finally {
          setBusy(false)
        }
      }

      return h('div', { className: 'sfp-action-overlay' },
        h('section', {
          className: 'sfp-action-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'sfp-action-title',
        },
        h('h2', {
          id: 'sfp-action-title',
          className: 'sfp-panel-title',
          ref: headingRef,
          tabIndex: -1,
        }, t('actionDialogTitle')),
        h('p', { className: 'sfp-action-intro' }, t('actionDialogIntro')),
        h('dl', { className: 'sfp-action-meta' },
          h('dt', null, t('actionFlow')),
          h('dd', null, action.flowName),
          h('dt', null, t('actionSource')),
          h('dd', null, action.sourceLabel, h('br'), action.sourceWorkspace),
          h('dt', null, t('actionTarget')),
          h('dd', null, action.targetLabel, h('br'), action.targetWorkspace)),
        h('p', { className: 'sfp-action-request-label' }, t('actionRequest')),
        h('pre', { className: 'sfp-action-request-text' }, action.text),
        h('p', { className: 'sfp-action-warning' }, t('actionWarning')),
        error === null
          ? null
          : h('p', { className: 'sfp-editor-error', role: 'alert' }, actionDecisionErrorText(t, error)),
        h('div', { className: 'sfp-action-actions' },
          h('button', {
            type: 'button',
            className: 'sfp-button',
            disabled: busy,
            onClick: () => { void decide('deny') },
          }, t('actionDeny')),
          h('button', {
            type: 'button',
            className: 'sfp-button sfp-button-primary',
            disabled: busy,
            onClick: () => { void decide('allow') },
          }, busy ? t('actionSending') : t('actionAllow')))))
    }

    function FlowEditor({
      t,
      catalog,
      catalogError,
      catalogLoading,
      flows,
      initialFlow,
      editingFlowId,
      sessionTitles,
      onCancel,
      onSaved,
      onCatalogChanged,
    }) {
      const workspaces = catalog?.workspaces ?? []
      const presets = catalog?.presets ?? []
      const [name, setName] = useState(initialFlow?.name ?? '')
      const [instructions, setInstructions] = useState(initialFlow?.instructions ?? '')
      const [contacts, setContacts] = useState(() => (initialFlow?.agents ?? []).map((agent, index) => ({
        key: `initial-${index}`,
        name: agent.name,
        role: agent.role ?? '',
        instructions: agent.instructions ?? '',
        sessions: (agent.sessions ?? []).map(session => ({
          label: session.label ?? '',
          workspace: session.workspace,
          session: session.session,
        })),
      })))
      const [newSession, setNewSession] = useState(null)
      const [sessionPicker, setSessionPicker] = useState(null)
      const [copyKey, setCopyKey] = useState('')
      const [saving, setSaving] = useState(false)
      const [creating, setCreating] = useState(false)
      const [error, setError] = useState(null)
      const [notice, setNotice] = useState(null)
      const [aiObjective, setAiObjective] = useState('')
      const [aiBusy, setAiBusy] = useState(false)
      const [aiError, setAiError] = useState(null)
      const nextKey = useRef(0)
      const headingRef = useRef(null)

      useEffect(() => {
        headingRef.current?.focus()
      }, [])

      function editorSignature(flowName, flowInstructions, flowContacts) {
        return JSON.stringify({
          name: flowName,
          instructions: flowInstructions,
          agents: flowContacts.map(contact => ({
            name: contact.name,
            role: contact.role,
            instructions: contact.instructions,
            sessions: contact.sessions.map(session => ({
              label: session.label,
              workspace: session.workspace,
              session: session.session,
            })),
          })),
        })
      }

      const initialSignature = editorSignature(
        initialFlow?.name ?? '',
        initialFlow?.instructions ?? '',
        initialFlow?.agents ?? [],
      )
      const dirty = editorSignature(name, instructions, contacts) !== initialSignature
      const hasUnsaved = dirty || newSession !== null

      useEffect(() => {
        if (!hasUnsaved) return undefined
        const handleBeforeUnload = (event) => {
          event.preventDefault()
          event.returnValue = ''
        }
        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
      }, [hasUnsaved])

      function createKey(prefix) {
        nextKey.current += 1
        return `${prefix}-${nextKey.current}`
      }

      const selectedSessionIds = new Set(
        contacts.flatMap(contact => contact.sessions.map(session => session.session)),
      )
      const catalogSessions = useMemo(() => {
        const map = new Map()
        for (const workspace of workspaces) {
          for (const session of workspace.sessions) {
            map.set(session.id, {
              ...session,
              title: session.title || sessionTitles?.get(session.id) || null,
              workspacePath: workspace.path,
              workspaceTitle: workspace.title,
            })
          }
        }
        return map
      }, [workspaces, sessionTitles])

      const sessionChoices = useMemo(() => {
        const choices = []
        for (const workspace of workspaces) {
          for (const session of workspace.sessions) {
            choices.push({
              id: session.id,
              title: session.title || sessionTitles?.get(session.id) || t('untitledSession'),
              workspaceId: workspace.id,
              workspaceTitle: workspace.title || workspace.path,
              workspacePath: workspace.path,
            })
          }
        }
        return choices
      }, [workspaces, sessionTitles, t])

      const pickerSessions = useMemo(() => {
        if (sessionPicker === null) return []
        const query = sessionPicker.query.trim().toLocaleLowerCase()
        return sessionChoices.filter(session => (
          !selectedSessionIds.has(session.id)
          && (sessionPicker.workspaceId === '' || session.workspaceId === sessionPicker.workspaceId)
          && (
            query === ''
            || `${session.title} ${session.workspaceTitle} ${session.workspacePath}`
              .toLocaleLowerCase()
              .includes(query)
          )
        ))
      }, [sessionChoices, sessionPicker, selectedSessionIds])

      const copyCandidates = useMemo(() => {
        const candidates = []
        for (const flow of flows) {
          if (flow.id === editingFlowId) continue
          for (const agent of flow.agents) {
            if (agent.sessions.some(session => selectedSessionIds.has(session.session))) continue
            candidates.push({
              key: `${flow.id}\u0000${agent.name}`,
              label: `${flow.name} — ${agent.name}`,
              agent,
            })
          }
        }
        return candidates
      }, [flows, editingFlowId, selectedSessionIds])

      function updateContact(key, patch) {
        setContacts(current => current.map(contact => (
          contact.key === key ? { ...contact, ...patch } : contact
        )))
      }

      function addContact() {
        setContacts(current => [...current, {
          key: createKey('contact'),
          name: '',
          role: '',
          instructions: '',
          sessions: [],
        }])
      }

      function removeContact(key) {
        setContacts(current => current.filter(contact => contact.key !== key))
        setNewSession(current => current?.contactKey === key ? null : current)
        setSessionPicker(current => current?.contactKey === key ? null : current)
      }

      function addSessionBinding(contactKey, workspacePath, sessionId, label = '') {
        setContacts(current => current.map(contact => {
          if (contact.key !== contactKey) return contact
          if (contact.sessions.some(session => session.session === sessionId)) return contact
          return {
            ...contact,
            sessions: [...contact.sessions, { label, workspace: workspacePath, session: sessionId }],
          }
        }))
      }

      function addSessionFromPicker(contactKey, session) {
        addSessionBinding(contactKey, session.workspacePath, session.id, session.title)
      }

      async function createSession() {
        if (newSession === null || creating) return
        setSessionPicker(null)
        if (newSession.workspaceId === '') {
          setNewSession(current => current === null ? null : {
            ...current,
            error: { kind: 'validation', message: t('workspaceRequired') },
          })
          return
        }
        setCreating(true)
        setNotice(null)
        setNewSession(current => current === null ? null : { ...current, error: null })
        try {
          const workspace = workspaces.find(item => item.id === newSession.workspaceId)
          const created = await createDshSession(
            newSession.workspaceId,
            newSession.presetId,
            newSession.title,
            AbortSignal.timeout(30_000),
          )
          const appliedTitle = created.titleError
            ? ''
            : (newSession.title.trim() || created.title || '')
          if (workspace !== undefined) {
            addSessionBinding(
              newSession.contactKey,
              workspace.path,
              created.sessionId,
              appliedTitle,
            )
          }
          if (created.titleError) setNotice(t('sessionTitleNotApplied'))
          setNewSession(null)
          onCatalogChanged?.()
        } catch (caught) {
          setNewSession(current => current === null ? null : { ...current, error: caught })
        } finally {
          setCreating(false)
        }
      }

      function copyAgent() {
        const candidate = copyCandidates.find(item => item.key === copyKey)
        if (candidate === undefined) return
        setContacts(current => [...current, {
          key: createKey('contact'),
          name: candidate.agent.name,
          role: candidate.agent.role ?? '',
          instructions: candidate.agent.instructions ?? '',
          sessions: candidate.agent.sessions.map(session => ({
            label: session.label ?? '',
            workspace: session.workspace,
            session: session.session,
          })),
        }])
        setCopyKey('')
      }

      function createNewSessionFromKeyboard(event) {
        if (event.key !== 'Enter') return
        event.preventDefault()
        event.stopPropagation()
        if (!creating) void createSession()
      }

      function cancelEditor() {
        if (saving || creating) return
        if (hasUnsaved && typeof window !== 'undefined' && !window.confirm(t('discardFlowChanges'))) return
        onCancel?.()
      }

      async function generateWithAi() {
        const objective = aiObjective.trim()
        if (objective === '' || aiBusy) return
        if (sessionChoices.length === 0) {
          setAiError({ code: 'sessions-required' })
          return
        }
        if (hasUnsaved && typeof window !== 'undefined' && !window.confirm(t('aiReplace'))) return
        setAiBusy(true)
        setAiError(null)
        try {
          const result = await generateAiFlow(
            objective,
            sessionChoices.map(session => ({
              id: session.id,
              title: session.title,
              workspace: session.workspacePath,
              workspaceTitle: session.workspaceTitle,
            })),
            AbortSignal.timeout(120_000),
          )
          const flow = result.flow
          setName(typeof flow.name === 'string' ? flow.name : '')
          setInstructions(typeof flow.instructions === 'string' ? flow.instructions : '')
          setContacts(flow.agents.map(agent => ({
            key: createKey('ai-contact'),
            name: typeof agent.name === 'string' ? agent.name : '',
            role: typeof agent.role === 'string' ? agent.role : '',
            instructions: typeof agent.instructions === 'string' ? agent.instructions : '',
            sessions: Array.isArray(agent.sessions)
              ? agent.sessions.map(session => ({
                label: typeof session.label === 'string' ? session.label : '',
                workspace: session.workspace,
                session: session.session,
              }))
              : [],
          })))
          setNewSession(null)
          setSessionPicker(null)
          setError(null)
          setNotice(t('aiApplied'))
        } catch (caught) {
          setAiError(caught)
        } finally {
          setAiBusy(false)
        }
      }

      function validateEditor() {
        if (name.trim() === '') return t('errNameInvalid')
        if (contacts.length === 0) return t('errAgentsInvalid')
        const names = new Set()
        const sessions = new Set()
        for (const [index, contact] of contacts.entries()) {
          const agent = index + 1
          const contactName = contact.name.trim()
          if (contactName === '') return t('errAgentNameInvalid', { agent })
          const folded = contactName.toLocaleLowerCase()
          if (names.has(folded)) return t('errAgentNameDuplicate', { agent, name: contactName })
          names.add(folded)
          if (contact.sessions.length === 0) return t('errAgentSessionsInvalid', { agent })
          for (const [sessionIndex, session] of contact.sessions.entries()) {
            if (sessions.has(session.session)) {
              return t('errSessionDuplicate', { agent, session: sessionIndex + 1 })
            }
            sessions.add(session.session)
          }
        }
        return null
      }

      async function submit(event) {
        event.preventDefault()
        if (saving) return
        if (newSession !== null) {
          setError({ kind: 'validation', message: t('finishSessionDraft') })
          return
        }
        const validation = validateEditor()
        if (validation !== null) {
          setError({ kind: 'validation', message: validation })
          return
        }
        setSaving(true)
        setError(null)
        try {
          const result = await saveFlowDefinition(editingFlowId, {
            name: name.trim(),
            instructions,
            agents: contacts.map(contact => ({
              name: contact.name.trim(),
              role: contact.role.trim(),
              instructions: contact.instructions,
              sessions: contact.sessions.map(session => ({
                label: session.label,
                workspace: session.workspace,
                session: session.session,
              })),
            })),
          }, AbortSignal.timeout(20_000))
          onSaved?.(result)
        } catch (caught) {
          setError(caught)
        } finally {
          setSaving(false)
        }
      }

      return h('section', { className: 'sfp-card sfp-editor', 'aria-label': t(editingFlowId === null ? 'newFlow' : 'editFlow') },
        h('div', { className: 'sfp-editor-head' },
          h('div', null,
            h('h2', {
              className: 'sfp-panel-title',
              ref: headingRef,
              tabIndex: -1,
            }, t(editingFlowId === null ? 'newFlow' : 'editFlow')),
            h('p', { className: 'sfp-editor-hint' }, t('flowEditorHint'))),
          h('button', {
            type: 'button',
            className: 'sfp-button sfp-button-small',
            onClick: cancelEditor,
            disabled: saving || creating,
          }, t('cancel'))),
        catalogError
          ? h(React.Fragment, null,
            h('p', { className: 'sfp-editor-error', role: 'alert' }, t('catalogError')),
            h('button', {
              type: 'button',
              className: 'sfp-button sfp-button-small',
              onClick: onCatalogChanged,
            }, t('refresh')))
          : null,
        catalogLoading
          ? h('p', { className: 'sfp-editor-hint', role: 'status' }, t('catalogLoading'))
          : null,
        notice === null
          ? null
          : h('p', { className: 'sfp-editor-notice', role: 'status' }, notice),
        h('details', { className: 'sfp-ai-panel' },
          h('summary', null, t('createWithAi')),
          h('div', { className: 'sfp-ai-body' },
            h('p', { className: 'sfp-editor-hint' }, t('aiHint')),
            h('textarea', {
              className: 'sfp-textarea',
              value: aiObjective,
              rows: 3,
              placeholder: t('aiPlaceholder'),
              disabled: aiBusy,
              onChange: event => setAiObjective(event.target.value),
            }),
            aiError === null
              ? null
              : h('p', { className: 'sfp-editor-error', role: 'alert' }, aiGenerationErrorText(t, aiError)),
            h('div', { className: 'sfp-editor-actions' },
              h('button', {
                type: 'button',
                className: 'sfp-button sfp-button-primary',
                disabled: aiBusy || aiObjective.trim() === '' || workspaces.length === 0 || saving,
                onClick: () => { void generateWithAi() },
              }, aiBusy ? t('aiGenerating') : t('aiGenerate'))))),
        h('form', { className: 'sfp-editor-form', onSubmit: submit },
          h('label', { className: 'sfp-editor-field' },
            h('span', { className: 'sfp-field-label' }, t('flowName')),
            h('input', {
              className: 'sfp-input',
              value: name,
              required: true,
              onChange: event => setName(event.target.value),
            })),
          h('label', { className: 'sfp-editor-field' },
            h('span', { className: 'sfp-field-label' }, t('flowInstructions')),
            h('textarea', {
              className: 'sfp-textarea',
              value: instructions,
              rows: 4,
              onChange: event => setInstructions(event.target.value),
            })),
          h('div', { className: 'sfp-editor-contacts' },
            h('div', { className: 'sfp-editor-contacts-head' },
              h('span', { className: 'sfp-field-label' }, t('contacts')),
              h('button', {
                type: 'button',
                className: 'sfp-button sfp-button-small',
                onClick: addContact,
                disabled: saving,
              }, `+ ${t('addContact')}`)),
            contacts.length === 0
              ? h('p', { className: 'sfp-empty-line' }, t('noContacts'))
              : contacts.map((contact, index) => h('section', {
                key: contact.key,
                className: 'sfp-editor-contact',
                'aria-label': `${t('contacts')} ${index + 1}`,
              },
              h('div', { className: 'sfp-editor-contact-head' },
                h('span', { className: 'sfp-editor-contact-number' }, `${t('contacts')} ${index + 1}`),
                h('button', {
                  type: 'button',
                  className: 'sfp-button sfp-button-small',
                  onClick: () => removeContact(contact.key),
                  disabled: saving,
                }, t('removeContact'))),
              h('label', { className: 'sfp-editor-field' },
                h('span', { className: 'sfp-field-label' }, t('contactName')),
                h('input', {
                  className: 'sfp-input',
                  value: contact.name,
                  required: true,
                  onChange: event => updateContact(contact.key, { name: event.target.value }),
                })),
              h('label', { className: 'sfp-editor-field' },
                h('span', { className: 'sfp-field-label' }, t('contactRole')),
                h('input', {
                  className: 'sfp-input',
                  value: contact.role,
                  onChange: event => updateContact(contact.key, { role: event.target.value }),
                })),
              h('label', { className: 'sfp-editor-field' },
                h('span', { className: 'sfp-field-label' }, t('contactPersona')),
                h('textarea', {
                  className: 'sfp-textarea',
                  value: contact.instructions,
                  rows: 3,
                  onChange: event => updateContact(contact.key, { instructions: event.target.value }),
                })),
              h('div', { className: 'sfp-editor-sessions' },
                h('span', { className: 'sfp-field-label' }, t('contactSessions')),
                contact.sessions.length === 0
                  ? h('p', { className: 'sfp-empty-line' }, t('noContactSessions'))
                  : h('ul', { className: 'sfp-editor-session-list' },
                    contact.sessions.map(session => {
                      const catalogSession = catalogSessions.get(session.session)
                      const sessionTitle = catalogSession?.title || t('untitledSession')
                      const workspaceTitle = catalogSession?.workspaceTitle || catalogSession?.workspacePath || session.workspace
                      return h('li', { key: session.session, className: 'sfp-editor-session' },
                        h('label', { className: 'sfp-editor-session-alias' },
                          h('span', { className: 'sfp-field-label' }, t('sessionAlias')),
                          h('input', {
                            className: 'sfp-input',
                            value: session.label,
                            placeholder: sessionTitle,
                            disabled: saving,
                            'aria-label': t('sessionAlias'),
                            onChange: event => updateContact(contact.key, {
                              sessions: contact.sessions.map(item => (
                                item.session === session.session
                                  ? { ...item, label: event.target.value }
                                  : item
                              )),
                            }),
                          })),
                        h('span', { className: 'sfp-editor-session-copy' },
                          h('strong', null, sessionTitle),
                          h('span', null, workspaceTitle)),
                        h('button', {
                          type: 'button',
                          className: 'sfp-button sfp-button-small',
                          onClick: () => updateContact(contact.key, {
                            sessions: contact.sessions.filter(item => item.session !== session.session),
                          }),
                          disabled: saving,
                        }, t('removeSession')))
                    })),
                h('div', { className: 'sfp-editor-session-actions' },
                  h('button', {
                    type: 'button',
                    className: 'sfp-button sfp-button-small',
                    disabled: saving || workspaces.length === 0,
                    onClick: () => setSessionPicker({
                      contactKey: contact.key,
                      workspaceId: '',
                      query: '',
                    }),
                  }, t('addSession')),
                  h('button', {
                    type: 'button',
                    className: 'sfp-button sfp-button-small',
                    disabled: saving || workspaces.length === 0,
                    onClick: () => {
                      setSessionPicker(null)
                      setNewSession({
                        contactKey: contact.key,
                        workspaceId: workspaces[0]?.id ?? '',
                        presetId: '',
                        title: contact.name.trim(),
                        error: null,
                      })
                    },
                  }, t('newSession'))),
                sessionPicker?.contactKey === contact.key
                  ? h('div', {
                    className: 'sfp-session-picker',
                    role: 'group',
                    'aria-label': t('pickSession'),
                  },
                  h('div', { className: 'sfp-session-picker-head' },
                    h('span', { className: 'sfp-field-label' }, t('pickSession')),
                    h('button', {
                      type: 'button',
                      className: 'sfp-button sfp-button-small',
                      onClick: () => setSessionPicker(null),
                    }, t('close'))),
                  h('p', { className: 'sfp-editor-hint' }, t('pickSessionHint')),
                  h('div', { className: 'sfp-session-picker-filters' },
                    h('label', { className: 'sfp-editor-field' },
                      h('span', { className: 'sfp-field-label' }, t('workspace')),
                      h('select', {
                        className: 'sfp-select',
                        value: sessionPicker.workspaceId,
                        onChange: event => setSessionPicker(current => current === null
                          ? null
                          : { ...current, workspaceId: event.target.value }),
                      },
                      h('option', { value: '' }, t('allWorkspaces')),
                      workspaces.map(workspace => h('option', {
                        key: workspace.id,
                        value: workspace.id,
                      }, workspace.title || workspace.path)))),
                    h('label', { className: 'sfp-editor-field' },
                      h('span', { className: 'sfp-field-label' }, t('searchSession')),
                      h('input', {
                        className: 'sfp-input',
                        type: 'search',
                        value: sessionPicker.query,
                        placeholder: t('searchSession'),
                        onChange: event => setSessionPicker(current => current === null
                          ? null
                          : { ...current, query: event.target.value }),
                        onKeyDown: event => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            event.stopPropagation()
                          }
                        },
                      }))),
                  h('p', { className: 'sfp-session-picker-count' },
                    t('sessionCount', { count: pickerSessions.length })),
                  pickerSessions.length === 0
                    ? h('p', { className: 'sfp-empty-line' }, t('noSessionResults'))
                    : h('ul', { className: 'sfp-session-picker-list' },
                      pickerSessions.map(session => h('li', {
                        key: session.id,
                        className: 'sfp-session-picker-item',
                      },
                      h('span', { className: 'sfp-session-picker-copy' },
                        h('strong', null, session.title),
                        h('span', null, session.workspaceTitle)),
                      h('button', {
                        type: 'button',
                        className: 'sfp-button sfp-button-small',
                        onClick: () => addSessionFromPicker(contact.key, session),
                      }, t('add'))))))
                  : null,
                newSession?.contactKey === contact.key
                  ? h('div', { className: 'sfp-editor-new-session' },
                    h('label', { className: 'sfp-editor-field' },
                      h('span', { className: 'sfp-field-label' }, t('newSessionTitle')),
                      h('input', {
                        className: 'sfp-input',
                        value: newSession.title,
                        onChange: event => setNewSession(current => ({ ...current, title: event.target.value })),
                        onKeyDown: createNewSessionFromKeyboard,
                        disabled: creating,
                      })),
                    h('label', { className: 'sfp-editor-field' },
                      h('span', { className: 'sfp-field-label' }, t('newSessionWorkspace')),
                      h('select', {
                        className: 'sfp-select',
                        value: newSession.workspaceId,
                        disabled: creating,
                        onChange: event => setNewSession(current => ({ ...current, workspaceId: event.target.value })),
                      }, workspaces.map(workspace => h('option', {
                        key: workspace.id,
                        value: workspace.id,
                      }, workspace.title || workspace.path)))),
                    h('label', { className: 'sfp-editor-field' },
                      h('span', { className: 'sfp-field-label' }, t('newSessionPreset')),
                      h('select', {
                        className: 'sfp-select',
                        value: newSession.presetId,
                        disabled: creating,
                        onChange: event => setNewSession(current => ({ ...current, presetId: event.target.value })),
                      },
                      h('option', { value: '' }, t('defaultPreset')),
                      presets.map(preset => h('option', {
                        key: preset.id,
                        value: preset.id,
                      }, preset.name || preset.id)))),
                    h('p', { className: 'sfp-editor-hint' }, t('newSessionHint')),
                    newSession.error === null
                      ? null
                      : h('p', { className: 'sfp-editor-error', role: 'alert' }, sessionCreateErrorText(t, newSession.error)),
                    h('div', { className: 'sfp-editor-session-actions' },
                      h('button', {
                        type: 'button',
                        className: 'sfp-button sfp-button-small',
                        disabled: creating,
                        onClick: () => { void createSession() },
                      }, creating ? t('creatingSession') : t('createSession')),
                      h('button', {
                        type: 'button',
                        className: 'sfp-button sfp-button-small',
                        disabled: creating,
                        onClick: () => setNewSession(null),
                      }, t('cancel'))))
                  : null))))
          ,
          h('div', { className: 'sfp-editor-bottom' },
            copyCandidates.length > 0 || copyKey !== ''
              ? h('div', { className: 'sfp-editor-copy' },
                h('span', { className: 'sfp-field-label' }, t('copyContact')),
                h('div', { className: 'sfp-editor-copy-row' },
                  h('select', {
                    className: 'sfp-select',
                    value: copyKey,
                    disabled: saving,
                    'aria-label': t('copyContact'),
                    onChange: event => setCopyKey(event.target.value),
                  },
                  h('option', { value: '' }, t('copyContactPlaceholder')),
                  copyCandidates.map(candidate => h('option', {
                    key: candidate.key,
                    value: candidate.key,
                  }, candidate.label))),
                  h('button', {
                    type: 'button',
                    className: 'sfp-button sfp-button-small',
                    disabled: saving || copyKey === '',
                    onClick: copyAgent,
                  }, t('copyContactAction'))),
                copyCandidates.length === 0
                  ? h('p', { className: 'sfp-editor-hint' }, t('noCopyCandidates'))
                  : null)
              : null,
            newSession === null
              ? null
              : h('p', { className: 'sfp-editor-hint' }, t('finishSessionDraft')),
            error === null
              ? null
              : h('p', { className: 'sfp-editor-error', role: 'alert' }, flowSaveErrorText(t, error)),
            h('div', { className: 'sfp-editor-actions' },
              h('button', {
                type: 'button',
                className: 'sfp-button',
                onClick: cancelEditor,
                disabled: saving || creating,
              }, t('cancel')),
              h('button', {
                type: 'submit',
                className: 'sfp-button sfp-button-primary',
                disabled: saving || creating || newSession !== null || aiBusy,
                'aria-busy': saving,
              }, saving ? t('savingFlow') : t('saveFlow'))))))
    }

    function isLoopbackHostname(hostname) {
      const host = String(hostname ?? '').toLocaleLowerCase().replace(/^\[|\]$/g, '')
      return host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
    }

    function pwaPhoneUrl(publicUrl, currentUrl) {
      if (typeof publicUrl === 'string' && /^https?:\/\//i.test(publicUrl)) {
        try {
          return new URL('session-flows-app/', publicUrl).href
        } catch {
          // Fall back to the address the browser is already using.
        }
      }
      return currentUrl
    }

    const PWA_DIALOG_CSS = String.raw`
      .sfp-pwa-overlay {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(0, 0, 0, 0.45);
      }
      .sfp-pwa-dialog {
        box-sizing: border-box;
        width: min(440px, 100%);
        max-height: min(90vh, 760px);
        overflow: auto;
        padding: 18px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 16px;
        background: var(--dsw-alias-bg-base);
        color: var(--dsw-alias-label-primary);
        box-shadow: 0 18px 60px rgba(0, 0, 0, 0.35);
      }
      .sfp-pwa-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .sfp-pwa-head h2 {
        margin: 0;
        font-size: 18px;
        line-height: 1.25;
      }
      .sfp-pwa-close {
        flex: none;
        width: 32px;
        height: 32px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: var(--dsw-alias-label-secondary);
        font-size: 24px;
        line-height: 1;
        cursor: pointer;
      }
      .sfp-pwa-close:hover { background: var(--dsw-alias-bg-layer-2); }
      .sfp-pwa-copy {
        margin: 8px 0 14px;
        color: var(--dsw-alias-label-secondary);
        font-size: 13px;
        line-height: 1.45;
      }
      .sfp-pwa-qr-wrap {
        display: flex;
        justify-content: center;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 14px;
        background: #ffffff;
      }
      .sfp-pwa-qr-wrap img {
        display: block;
        width: 220px;
        height: 220px;
        image-rendering: pixelated;
      }
      .sfp-pwa-caption {
        margin: 8px 0 14px;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.4;
        text-align: center;
      }
      .sfp-pwa-warning {
        margin: 0 0 14px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 1.45;
      }
      .sfp-pwa-label {
        display: block;
        margin: 4px 0 6px;
        font-size: 12px;
        font-weight: 600;
      }
      .sfp-pwa-link-row {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .sfp-pwa-input {
        flex: 1;
        min-width: 0;
        height: 36px;
        padding: 0 10px;
        border: 1px solid var(--dsw-alias-border-l2);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 12px;
      }
      .sfp-pwa-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      .sfp-pwa-error {
        margin: 8px 0 0;
        color: var(--dsw-alias-state-error-primary, var(--dsw-alias-label-secondary));
        font-size: 12px;
        line-height: 1.4;
      }
      .sfp-pwa-status {
        display: flex;
        flex-direction: column;
        gap: 7px;
        margin: 16px 0 12px;
        padding: 12px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 12px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.4;
      }
      .sfp-pwa-status-title {
        color: var(--dsw-alias-label-primary);
        font-weight: 600;
      }
      .sfp-pwa-status-row {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .sfp-pwa-dot {
        flex: none;
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--dsw-alias-label-tertiary);
      }
      .sfp-pwa-dot.is-ok { background: var(--dsw-alias-state-business-primary, #22c55e); }
      .sfp-pwa-dot.is-error { background: var(--dsw-alias-state-error-primary, #ff8a8a); }
      .sfp-pwa-note {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
        font-size: 12px;
        line-height: 1.45;
      }
      .sfp-remote-code {
        margin: 8px 0;
        padding: 10px;
        border: 1px solid var(--dsw-alias-border-l1);
        border-radius: 9px;
        background: var(--dsw-alias-bg-layer-1);
        color: var(--dsw-alias-label-primary);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        line-height: 1.45;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .sfp-remote-check {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        margin: 10px 0 0;
        color: var(--dsw-alias-label-primary);
        font-size: 12px;
        line-height: 1.4;
        cursor: pointer;
      }
      .sfp-remote-check input {
        flex: none;
        margin: 1px 0 0;
      }
    `

    async function copyPwaLink(value) {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(value)
        return
      }
      const textarea = document.createElement('textarea')
      textarea.value = value
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const copied = document.execCommand('copy')
      textarea.remove()
      if (!copied) throw new Error('copy failed')
    }

    function PwaDialog({ t, onClose }) {
      const [status, setStatus] = useState(null)
      const [statusError, setStatusError] = useState(false)
      const [qrFailed, setQrFailed] = useState(false)
      const [copied, setCopied] = useState(false)
      const [copyFailed, setCopyFailed] = useState(false)

      useEffect(() => {
        let alive = true
        fetchJson(PWA_STATUS_PATH)
          .then((payload) => {
            if (alive) setStatus(payload)
          })
          .catch(() => {
            if (alive) setStatusError(true)
          })
        return () => {
          alive = false
        }
      }, [])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [onClose])

      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const currentUrl = origin === '' ? '/session-flows-app/' : `${origin}/session-flows-app/`
      const publicUrl = status !== null && typeof status.publicUrl === 'string' && /^https?:\/\//i.test(status.publicUrl)
        ? status.publicUrl
        : null
      let currentLocal = true
      try {
        currentLocal = isLoopbackHostname(new URL(currentUrl).hostname)
      } catch {
        currentLocal = true
      }
      // Prefer the address the browser is actually using when it is already
      // public. The DSH public URL is only needed to build a phone QR while the
      // PC is opened on localhost.
      const phoneUrl = currentLocal ? pwaPhoneUrl(publicUrl, currentUrl) : currentUrl
      let phoneLocal = true
      try {
        phoneLocal = isLoopbackHostname(new URL(phoneUrl).hostname)
      } catch {
        phoneLocal = true
      }
      const proxy = status !== null && status.edgeProxy !== null && typeof status.edgeProxy === 'object'
        ? status.edgeProxy
        : null
      const proxyRunning = proxy?.running === true
      const proxyPort = Number.isFinite(proxy?.port) ? proxy.port : 3098
      const qrSrc = `${PWA_QR_PATH}?url=${encodeURIComponent(phoneUrl)}`

      async function copyLink() {
        try {
          await copyPwaLink(phoneUrl)
          setCopied(true)
          setCopyFailed(false)
        } catch {
          setCopyFailed(true)
        }
      }

      return h(React.Fragment, null,
        h('style', null, PWA_DIALOG_CSS),
        h('div', {
          className: 'sfp-pwa-overlay',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose()
          },
        },
        h('div', {
          className: 'sfp-pwa-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'sfp-pwa-title',
        },
        h('div', { className: 'sfp-pwa-head' },
          h('h2', { id: 'sfp-pwa-title' }, t('pwaTitle')),
          h('button', {
            type: 'button',
            className: 'sfp-pwa-close',
            onClick: onClose,
            'aria-label': t('pwaClose'),
          }, '×')),
        h('p', { className: 'sfp-pwa-copy' }, t('pwaDescription')),
        phoneLocal
          ? h('div', { className: 'sfp-pwa-warning' }, t('pwaLocalWarning'))
          : h(React.Fragment, null,
            h('div', { className: 'sfp-pwa-qr-wrap' },
              h('img', {
                src: qrSrc,
                alt: t('pwaQrLabel'),
                onError: () => setQrFailed(true),
              })),
            h('p', { className: 'sfp-pwa-caption' }, t('pwaQrLabel')),
            qrFailed ? h('p', { className: 'sfp-pwa-error' }, t('pwaQrUnavailable')) : null),
        h('label', { className: 'sfp-pwa-label', htmlFor: 'sfp-pwa-link' }, t('pwaLinkLabel')),
        h('div', { className: 'sfp-pwa-link-row' },
          h('input', {
            id: 'sfp-pwa-link',
            className: 'sfp-pwa-input',
            type: 'text',
            readOnly: true,
            value: phoneUrl,
            onFocus: (event) => event.currentTarget.select(),
          }),
          h('button', {
            type: 'button',
            className: 'sfp-button',
            onClick: () => { void copyLink() },
          }, copied ? t('pwaCopied') : t('pwaCopy'))),
        copyFailed ? h('p', { className: 'sfp-pwa-error' }, t('pwaCopyFailed')) : null,
        h('div', { className: 'sfp-pwa-actions' },
          h('a', {
            className: 'sfp-button sfp-button-primary',
            href: currentUrl,
            target: '_blank',
            rel: 'noopener noreferrer',
          },
          h(ExternalIcon, { size: 14 }),
          h('span', null, t('pwaOpenPc')))),
        h('div', { className: 'sfp-pwa-status' },
          h('span', { className: 'sfp-pwa-status-title' }, t('pwaStatus')),
          h('div', { className: 'sfp-pwa-status-row' },
            h('span', { className: 'sfp-pwa-dot is-ok', 'aria-hidden': true }),
            h('span', null, t('pwaRouteActive'))),
          h('div', { className: 'sfp-pwa-status-row' },
            h('span', {
              className: `sfp-pwa-dot${statusError || status === null ? '' : proxyRunning ? ' is-ok' : ' is-error'}`,
              'aria-hidden': true,
            }),
            h('span', null,
              statusError || status === null
                ? t('pwaProxyUnknown')
                : proxyRunning
                  ? t('pwaProxyActive', { port: proxyPort })
                  : t('pwaProxyInactive'))),
          h('div', { className: 'sfp-pwa-status-row' },
            h('span', {
              className: `sfp-pwa-dot${phoneLocal ? '' : ' is-ok'}`,
              'aria-hidden': true,
            }),
            h('span', null, phoneLocal ? t('pwaLocalAccess') : t('pwaPublicAccess'))),
          statusError ? h('div', { className: 'sfp-pwa-status-row' }, h('span', null, t('pwaStatusFailed'))) : null),
        h('p', { className: 'sfp-pwa-note' }, t('pwaPairingNote')))))
    }

    const REMOTE_ACTIVE_PHASES = new Set([
      'starting',
      'checking-tailscale',
      'configuring-tailscale',
      'restarting',
      'starting-host',
      'rollback',
    ])
    const REMOTE_RESTART_PHASES = new Set(['restarting', 'starting-host', 'rollback', 'started'])

    function remoteTailscaleMessage(t, tailscale) {
      if (!tailscale || typeof tailscale !== 'object') return t('remoteTailscaleUnavailable')
      if (!tailscale.installed) return t('remoteTailscaleMissing')
      if (tailscale.reason === 'tailscale-cli-not-found') return t('remoteTailscaleUnavailable')
      if (!tailscale.connected) return t('remoteTailscaleDisconnected')
      if (tailscale.reason === 'magic-dns-unavailable') return t('remoteTailscaleNoDns')
      return t('remoteTailscaleUnavailable')
    }

    function remoteActivationFailure(t, code) {
      if (code === 'tailscale-setup-cancelled') {
        return { message: t('remoteTailscaleCancelled'), kept: true, retry: true }
      }
      if (code === 'tailscale-setup-failed' || code === 'tailscale-helper-missing') {
        return { message: t('remoteTailscaleSetupFailed'), kept: true, retry: true }
      }
      if (code === 'tailscale-not-installed' || code === 'tailscale-cli-not-found') {
        return { message: t('remoteTailscaleMissing'), kept: true, retry: true }
      }
      if (code === 'tailscale-not-connected') {
        return { message: t('remoteTailscaleDisconnected'), kept: true, retry: true }
      }
      if (code === 'magic-dns-unavailable') {
        return { message: t('remoteTailscaleNoDns'), kept: true, retry: true }
      }
      if (typeof code === 'string' && code.startsWith('tailscale')) {
        return { message: t('remoteTailscaleUnavailable'), kept: true, retry: true }
      }
      if (code === 'host-start-failed' || code === 'rollback-failed') {
        return { message: t('remoteErrorStart'), kept: false, retry: false }
      }
      if (code === 'shortcut-failed') {
        return { message: t('remoteShortcutFailed'), kept: true, retry: true }
      }
      if (code === 'already-remote') {
        return { message: t('remoteAlreadyActive'), kept: false, retry: false }
      }
      if (code === 'host-stop-failed' || code === 'activation-in-progress') {
        return { message: t('remoteErrorKept'), kept: false, retry: true }
      }
      return { message: t('remoteErrorStart'), kept: false, retry: true }
    }

    function remoteProgressMessage(t, progress) {
      if (progress === 'configuring-tailscale') return t('remoteConfiguring')
      if (REMOTE_RESTART_PHASES.has(progress)) return t('remoteRestarting')
      return t('remoteActivating')
    }

    function RemoteDialog({ t, onClose }) {
      const [status, setStatus] = useState(null)
      const [loading, setLoading] = useState(true)
      const [loadError, setLoadError] = useState(false)
      const [reload, setReload] = useState(0)
      const [phase, setPhase] = useState('view')
      const [progress, setProgress] = useState(null)
      const [errorCode, setErrorCode] = useState(null)
      const [dontAskAgain, setDontAskAgain] = useState(() => readStoredFlag(REMOTE_DONT_ASK_KEY))
      const [createShortcut, setCreateShortcut] = useState(false)
      const autoTriggered = useRef(false)

      useEffect(() => {
        let alive = true
        setLoading(true)
        setLoadError(false)
        fetchJson(REMOTE_STATUS_PATH)
          .then((payload) => {
            if (!alive) return
            setStatus(payload)
            setLoading(false)
            const activePhase = payload?.activation?.phase
            if (REMOTE_ACTIVE_PHASES.has(activePhase)) {
              setProgress(activePhase)
              setPhase(REMOTE_RESTART_PHASES.has(activePhase) ? 'restarting' : 'activating')
            } else if (
              dontAskAgain
              && payload?.alreadyRemote !== true
              && payload?.tailscale?.ready === true
              && payload?.canAutoActivate === true
              && !autoTriggered.current
            ) {
              autoTriggered.current = true
              void confirmRestart()
            }
          })
          .catch(() => {
            if (!alive) return
            setLoadError(true)
            setLoading(false)
          })
        return () => {
          alive = false
        }
      }, [reload])

      useEffect(() => {
        const onKey = (event) => {
          if (event.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', onKey)
        return () => document.removeEventListener('keydown', onKey)
      }, [onClose])

      useEffect(() => {
        if (phase !== 'activating' && phase !== 'restarting') return undefined
        let alive = true
        const check = () => {
          fetchJson(REMOTE_STATUS_PATH)
            .then((payload) => {
              if (!alive) return
              const activation = payload?.activation
              if (activation?.phase === 'error') {
                setErrorCode(typeof activation.code === 'string' ? activation.code : 'remote-activation-failed')
                writeStoredFlag(REMOTE_DONT_ASK_KEY, false)
                setDontAskAgain(false)
                setPhase('error')
                return
              }
              if (typeof activation?.phase === 'string') {
                setProgress(activation.phase)
                if (REMOTE_RESTART_PHASES.has(activation.phase)) setPhase('restarting')
              }
            })
            .catch(() => {
              if (alive) setPhase('restarting')
            })
        }
        check()
        const timer = setInterval(check, 1000)
        return () => {
          alive = false
          clearInterval(timer)
        }
      }, [phase])

      function retry() {
        setPhase('view')
        setErrorCode(null)
        setProgress(null)
        setLoadError(false)
        setLoading(true)
        autoTriggered.current = false
        setReload(value => value + 1)
      }

      async function confirmRestart() {
        writeStoredFlag(REMOTE_DONT_ASK_KEY, dontAskAgain)
        setErrorCode(null)
        setPhase('activating')
        setProgress('starting')
        try {
          await fetchJson(REMOTE_ACTIVATE_PATH, {
            method: 'POST',
            headers: { 'X-Session-Flows-Action': 'activate-remote-device' },
            body: JSON.stringify({ createShortcut }),
          })
        } catch (error) {
          setErrorCode(typeof error?.code === 'string' ? error.code : 'remote-activation-failed')
          writeStoredFlag(REMOTE_DONT_ASK_KEY, false)
          setDontAskAgain(false)
          setPhase('error')
        }
      }

      const tailscale = status !== null && status.tailscale !== null && typeof status.tailscale === 'object'
        ? status.tailscale
        : null
      const tutorialLink = h('a', {
        className: 'sfp-button',
        href: t('remoteTutorialUrl'),
        target: '_blank',
        rel: 'noopener noreferrer',
      }, h(ExternalIcon, { size: 14 }), h('span', null, t('remoteTutorial')))
      const closeButton = h('button', {
        type: 'button',
        className: 'sfp-button',
        onClick: onClose,
      }, t('remoteClose'))
      const retryButton = h('button', {
        type: 'button',
        className: 'sfp-button',
        onClick: retry,
      }, t('remoteRetry'))
      const currentOrigin = typeof window !== 'undefined'
        ? window.location.origin
        : 'http://127.0.0.1:3080'

      let content = null
      if (loading) {
        content = h('div', { className: 'sfp-pwa-actions', role: 'status' },
          h('span', { className: 'sfp-spinner', 'aria-hidden': true }),
          h('span', null, t('remoteChecking')))
      } else if (loadError) {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteStatusFailed')),
          h('div', { className: 'sfp-pwa-actions' }, retryButton, closeButton))
      } else if (phase === 'activating' || phase === 'restarting') {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, remoteProgressMessage(t, progress)),
          h('div', { className: 'sfp-pwa-actions' },
            h('span', { className: 'sfp-spinner', 'aria-hidden': true }),
            h('span', null, t('remoteActivating'))))
      } else if (phase === 'error') {
        const failure = remoteActivationFailure(t, errorCode ?? 'remote-activation-failed')
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, failure.message),
          failure.kept ? h('p', { className: 'sfp-pwa-note' }, t('remoteErrorKept')) : null,
          h('div', { className: 'sfp-pwa-actions' },
            tutorialLink,
            failure.retry ? retryButton : null,
            closeButton))
      } else if (status === null) {
        content = h('p', { className: 'sfp-pwa-copy' }, t('remoteTailscaleUnavailable'))
      } else if (status.alreadyRemote) {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteAlreadyActive')),
          h('div', { className: 'sfp-pwa-actions' }, closeButton))
      } else if (!tailscale?.ready) {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, remoteTailscaleMessage(t, tailscale)),
          h('p', { className: 'sfp-pwa-note' }, t('remoteErrorKept')),
          h('div', { className: 'sfp-pwa-actions' }, tutorialLink, retryButton, closeButton))
      } else if (status.canAutoActivate !== true) {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteManualIntro')),
          h('pre', { className: 'sfp-remote-code' }, status.manual?.tailscaleServe ?? ''),
          h('pre', { className: 'sfp-remote-code' }, status.manual?.hostCommand ?? ''),
          h('p', { className: 'sfp-pwa-note' }, t('remoteManualStop')),
          h('div', { className: 'sfp-pwa-actions' }, tutorialLink, closeButton))
      } else {
        content = h(React.Fragment, null,
          h('div', { className: 'sfp-pwa-warning' },
            h('strong', null, t('remoteWarningTitle')),
            h('p', { className: 'sfp-pwa-note' }, t('remoteWarning'))),
          h('p', { className: 'sfp-pwa-note' }, t('remoteSetupUac')),
          h('p', { className: 'sfp-pwa-note' }, t('remoteAddressChange', { url: currentOrigin })),
          h('label', { className: 'sfp-remote-check' },
            h('input', {
              type: 'checkbox',
              checked: dontAskAgain,
              onChange: (event) => setDontAskAgain(event.target.checked),
            }),
            h('span', null, t('remoteDontAskAgain'))),
          h('label', { className: 'sfp-remote-check' },
            h('input', {
              type: 'checkbox',
              checked: createShortcut,
              onChange: (event) => setCreateShortcut(event.target.checked),
            }),
            h('span', null, t('remoteCreateShortcut'))),
          h('p', { className: 'sfp-pwa-note' }, t('remoteShortcutNote')),
          h('div', { className: 'sfp-pwa-actions' },
            h('button', {
              type: 'button',
              className: 'sfp-button',
              onClick: onClose,
            }, t('remoteCancel')),
            h('button', {
              type: 'button',
              className: 'sfp-button sfp-button-primary',
              onClick: () => { void confirmRestart() },
            }, t('remoteConfirm'))))
      }

      return h(React.Fragment, null,
        h('style', null, PWA_DIALOG_CSS),
        h('div', {
          className: 'sfp-pwa-overlay',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose()
          },
        },
        h('div', {
          className: 'sfp-pwa-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'sfp-remote-title',
        },
        h('div', { className: 'sfp-pwa-head' },
          h('h2', { id: 'sfp-remote-title' }, t('remoteTitle')),
          h('button', {
            type: 'button',
            className: 'sfp-pwa-close',
            onClick: onClose,
            'aria-label': t('remoteClose'),
          }, '×')),
        content)))
    }

    function RemoteDisableDialog({ t, onClose }) {
      const [phase, setPhase] = useState('confirm')

      async function confirmDisable() {
        setPhase('working')
        try {
          await fetchJson(REMOTE_DISABLE_PATH, {
            method: 'POST',
            headers: { 'X-Session-Flows-Action': 'disable-remote-device' },
          })
          setPhase('done')
        } catch {
          setPhase('error')
        }
      }

      const closeButton = h('button', {
        type: 'button',
        className: 'sfp-button',
        onClick: onClose,
      }, t('remoteClose'))
      const cancelButton = h('button', {
        type: 'button',
        className: 'sfp-button',
        onClick: onClose,
      }, t('remoteCancel'))
      const confirmButton = h('button', {
        type: 'button',
        className: 'sfp-button sfp-button-primary',
        onClick: () => { void confirmDisable() },
      }, t('remoteDisable'))
      const retryButton = h('button', {
        type: 'button',
        className: 'sfp-button',
        onClick: () => { void confirmDisable() },
      }, t('remoteRetry'))

      let content
      if (phase === 'working') {
        content = h(React.Fragment, null,
          h('div', { className: 'sfp-pwa-actions', role: 'status' },
            h('span', { className: 'sfp-spinner', 'aria-hidden': true }),
            h('span', null, t('remoteDisableWorking'))))
      } else if (phase === 'done') {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteDisableDone')),
          h('div', { className: 'sfp-pwa-actions' }, closeButton))
      } else if (phase === 'error') {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteDisableError')),
          h('div', { className: 'sfp-pwa-actions' }, retryButton, closeButton))
      } else {
        content = h(React.Fragment, null,
          h('p', { className: 'sfp-pwa-copy' }, t('remoteDisableBody')),
          h('div', { className: 'sfp-pwa-actions' }, cancelButton, confirmButton))
      }

      return h(React.Fragment, null,
        h('style', null, PWA_DIALOG_CSS),
        h('div', {
          className: 'sfp-pwa-overlay',
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) onClose()
          },
        },
        h('div', {
          className: 'sfp-pwa-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'sfp-remote-disable-title',
        },
        h('div', { className: 'sfp-pwa-head' },
          h('h2', { id: 'sfp-remote-disable-title' }, t('remoteDisableTitle')),
          h('button', {
            type: 'button',
            className: 'sfp-pwa-close',
            onClick: onClose,
            'aria-label': t('remoteClose'),
          }, '×')),
        content)))
    }

    function RemoteDisableControl({ t }) {
      const [allowed, setAllowed] = useState(false)
      const [open, setOpen] = useState(false)

      useEffect(() => {
        let alive = true
        fetchJson(REMOTE_STATUS_PATH)
          .then((payload) => {
            if (alive) setAllowed(payload?.canDisableRemote === true)
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [])

      if (!allowed) return null
      return h(React.Fragment, null,
        h('button', {
          type: 'button',
          className: 'sfp-button',
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          onClick: () => setOpen(true),
        }, h(RemoteIcon, { size: 14 }), h('span', null, t('remoteDisable'))),
        open
          ? h(RemoteDisableDialog, { t, onClose: () => setOpen(false) })
          : null)
    }

    function SessionFlowsPanel({ t, useMediaQuery, useSessions, openSession }) {
      const sessionList = useSessions(state => state)
      const sessionTitles = useMemo(() => {
        const titles = new Map()
        if (sessionList !== null && typeof sessionList === 'object') {
          for (const id of sessionList.ids ?? []) {
            const row = sessionList.byId?.[id]
            const title = typeof row?.displayTitle === 'string' && row.displayTitle !== ''
              ? row.displayTitle
              : typeof row?.title === 'string' && row.title !== ''
                ? row.title
                : null
            if (title !== null) titles.set(id, title)
          }
        }
        return titles
      }, [sessionList])
      const [data, setData] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [selectedFlowId, setSelectedFlowId] = useState(() => readStoredFlowSelection().flowId)
      const [selectedAgentName, setSelectedAgentName] = useState(() => readStoredFlowSelection().agentName)
      const [showGroup, setShowGroup] = useState(() => readStoredFlowSelection().group)
      const [catalog, setCatalog] = useState(null)
      const [catalogError, setCatalogError] = useState(false)
      const [catalogLoading, setCatalogLoading] = useState(false)
      const [activityEvents, setActivityEvents] = useState([])
      const [activityLoading, setActivityLoading] = useState(false)
      const [activityError, setActivityError] = useState(false)
      const [activityTick, setActivityTick] = useState(0)
      const [editor, setEditor] = useState(null)
      const [activeSessions, setActiveSessions] = useState(readStoredSelections)
      const [conversationTicks, setConversationTicks] = useState({})
      const [liveState, setLiveState] = useState('connecting')
      const [instructionDrafts, setInstructionDrafts] = useState(readStoredInstructionDrafts)
      const [instructionStatus, setInstructionStatus] = useState({})
      const [notifications, setNotifications] = useState({ unread: [], pending: [], actions: [], loaded: false })
      const [pwaOpen, setPwaOpen] = useState(false)
      const [remoteOpen, setRemoteOpen] = useState(false)
      const [pwaProfile, setPwaProfile] = useState(null)
      const [notificationTick, setNotificationTick] = useState(0)
      const [openedUnreadIds, setOpenedUnreadIds] = useState({})
      const [pageVisible, setPageVisible] = useState(() => (
        typeof document === 'undefined' || document.visibilityState !== 'hidden'
      ))
      const [panelVisible, setPanelVisible] = useState(() => typeof IntersectionObserver === 'undefined')
      const requestRef = useRef(0)
      const catalogRequestRef = useRef(0)
      const activityFlowRef = useRef(null)
      const returnFocusRef = useRef(null)
      const reloadRef = useRef(null)
      const contactRefs = useRef(new Map())
      const lastContactRef = useRef(null)
      const pendingBackFocusRef = useRef(false)
      const detailHeadingRef = useRef(null)
      const activeSessionIdRef = useRef(null)
      const titleRef = useRef(null)
      const pageRef = useRef(null)
      const instructionDraftsRef = useRef(instructionDrafts)
      const previousActiveSessionRef = useRef(null)
      const lastSessionOpenRef = useRef(null)
      const narrow = useMediaQuery('(max-width: 760px)')
      const pwaDesktop = pwaProfile === 'desktop'
      const remoteUiAllowed = typeof window !== 'undefined'
        && isLoopbackHostname(window.location.hostname)
      const remoteDisableUi = !pwaDesktop
        && typeof window !== 'undefined'
        && window.location.protocol === 'https:'
        && !isLoopbackHostname(window.location.hostname)
      instructionDraftsRef.current = instructionDrafts
      const hasUnsavedInstructions = data !== null && data.flows.some((flow) => {
        const draft = instructionDrafts[flow.id]
        return draft !== undefined && draft.value !== flow.instructions
      })

      useEffect(() => {
        let alive = true
        fetchJson(PWA_STATUS_PATH)
          .then((payload) => {
            if (!alive) return
            setPwaProfile(payload?.desktop === true || payload?.profile === 'desktop' ? 'desktop' : 'web')
          })
          .catch(() => {})
        return () => {
          alive = false
        }
      }, [])

      useEffect(() => {
        const timer = setTimeout(() => writeStoredInstructionDrafts(instructionDrafts), 200)
        return () => clearTimeout(timer)
      }, [instructionDrafts])

      useEffect(() => () => {
        writeStoredInstructionDrafts(instructionDraftsRef.current)
      }, [])

      useEffect(() => {
        if (!hasUnsavedInstructions) return undefined
        const handleBeforeUnload = (event) => {
          writeStoredInstructionDrafts(instructionDraftsRef.current)
          event.preventDefault()
          event.returnValue = ''
        }
        window.addEventListener('beforeunload', handleBeforeUnload)
        return () => window.removeEventListener('beforeunload', handleBeforeUnload)
      }, [hasUnsavedInstructions])

      useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(() => {
          fetchFlowNotifications(controller.signal)
            .then((payload) => {
              if (controller.signal.aborted) return
              setNotifications({
                unread: payload.unread,
                pending: payload.pending,
                actions: payload.actions,
                loaded: true,
              })
            })
            .catch(() => {
              // The next SSE tick or manual refresh retries the inbox.
            })
        }, 120)
        return () => {
          clearTimeout(timer)
          controller.abort()
        }
      }, [notificationTick])

      useEffect(() => {
        if (!pageVisible) return undefined
        const timer = setInterval(() => setNotificationTick(previous => previous + 1), 10_000)
        return () => clearInterval(timer)
      }, [pageVisible])

      useEffect(() => {
        writeStoredFlowSelection({ flowId: selectedFlowId, agentName: selectedAgentName, group: showGroup })
      }, [selectedFlowId, selectedAgentName, showGroup])

      useEffect(() => {
        if (data === null || data.missing) return
        const current = data.flows.find(flow => flow.id === selectedFlowId)
        if (current === undefined) {
          const first = data.flows[0]?.id ?? null
          if (first !== selectedFlowId) setSelectedFlowId(first)
          if (selectedAgentName !== null) setSelectedAgentName(null)
          if (first === null && showGroup) setShowGroup(false)
          return
        }
        if (selectedAgentName !== null && !current.agents.some(agent => agent.name === selectedAgentName)) {
          setSelectedAgentName(null)
        }
      }, [data, selectedFlowId, selectedAgentName, showGroup])

      useEffect(() => {
        if (editor === null) return
        ensureCatalog()
      }, [editor?.key])

      useEffect(() => {
        if (!showGroup || selectedFlowId === null || selectedFlowId === '') {
          activityFlowRef.current = null
          return undefined
        }
        const controller = new AbortController()
        const switching = activityFlowRef.current !== selectedFlowId
        activityFlowRef.current = selectedFlowId
        if (switching) {
          setActivityEvents([])
          setActivityLoading(true)
        }
        setActivityError(false)
        fetchFlowActivity(selectedFlowId, controller.signal)
          .then((payload) => {
            if (controller.signal.aborted) return
            setActivityEvents(payload.events)
          })
          .catch((caught) => {
            if (controller.signal.aborted || caught?.name === 'AbortError') return
            setActivityError(true)
          })
          .finally(() => {
            if (!controller.signal.aborted) setActivityLoading(false)
          })
        return () => controller.abort()
      }, [showGroup, selectedFlowId, activityTick])

      useEffect(() => {
        if (typeof document === 'undefined') return undefined
        const handleVisibility = () => setPageVisible(document.visibilityState !== 'hidden')
        document.addEventListener('visibilitychange', handleVisibility)
        return () => document.removeEventListener('visibilitychange', handleVisibility)
      }, [])

      useEffect(() => {
        const node = pageRef.current
        if (node === null || typeof IntersectionObserver === 'undefined') {
          setPanelVisible(true)
          return undefined
        }
        const observer = new IntersectionObserver((entries) => {
          setPanelVisible(entries.some(entry => entry.isIntersecting))
        }, { threshold: 0.01 })
        observer.observe(node)
        return () => observer.disconnect()
      }, [])

      useEffect(() => {
        let alive = true
        const controller = new AbortController()
        const requestId = ++requestRef.current
        fetchFlows(controller.signal)
          .then((payload) => {
            if (!alive || requestRef.current !== requestId) return
            acceptFlows(payload)
            setError(null)
          })
          .catch((caught) => {
            if (!alive || requestRef.current !== requestId || caught?.name === 'AbortError') return
            setError(caught)
          })
          .finally(() => {
            if (alive && requestRef.current === requestId) setLoading(false)
          })
        return () => {
          alive = false
          controller.abort()
        }
      }, [])

      function acceptFlows(payload) {
        setData(payload)
        setInstructionDrafts((previous) => {
          let changed = false
          const next = { ...previous }
          for (const flow of payload.flows) {
            const draft = next[flow.id]
            if (draft !== undefined && draft.value === flow.instructions) {
              delete next[flow.id]
              changed = true
            }
          }
          return changed ? next : previous
        })
        setInstructionStatus((previous) => {
          let changed = false
          const next = { ...previous }
          for (const flow of payload.flows) {
            const current = next[flow.id]
            if (current?.kind === 'error' && current.error?.code === 'flow-changed') {
              delete next[flow.id]
              changed = true
            }
          }
          return changed ? next : previous
        })
      }

      function reload() {
        const requestId = ++requestRef.current
        setLoading(true)
        setError(null)
        fetchFlows()
          .then((payload) => {
            if (requestRef.current !== requestId) return
            acceptFlows(payload)
          })
          .catch((caught) => {
            if (requestRef.current !== requestId || caught?.name === 'AbortError') return
            setError(caught)
          })
          .finally(() => {
            if (requestRef.current === requestId) setLoading(false)
        })
      }

      function ensureCatalog(force = false) {
        if (catalogLoading) return
        if (!force && catalog !== null && !catalogError) return
        const requestId = ++catalogRequestRef.current
        setCatalogLoading(true)
        setCatalogError(false)
        fetchCatalog()
          .then((payload) => {
            if (catalogRequestRef.current !== requestId) return
            setCatalog(payload.catalog)
            setCatalogError(payload.catalogError === true)
          })
          .catch((caught) => {
            if (catalogRequestRef.current !== requestId || caught?.name === 'AbortError') return
            setCatalogError(true)
          })
          .finally(() => {
            if (catalogRequestRef.current === requestId) setCatalogLoading(false)
          })
      }

      function handleCatalogChanged() {
        reload()
        ensureCatalog(true)
      }

      reloadRef.current = reload

      useEffect(() => {
        if (typeof EventSource === 'undefined') {
          setLiveState('reconnecting')
          return undefined
        }
        const source = new EventSource(EVENTS_PATH)
        source.onopen = () => {
          setLiveState('connected')
          reloadRef.current?.()
          setNotificationTick(previous => previous + 1)
          const activeId = activeSessionIdRef.current
          if (activeId !== null) {
            setConversationTicks(previous => ({
              ...previous,
              [activeId]: (previous[activeId] ?? 0) + 1,
            }))
          }
        }
        source.onerror = () => {
          setLiveState('reconnecting')
        }
        source.onmessage = (message) => {
          let payload
          try {
            payload = JSON.parse(message.data)
          } catch {
            return
          }
          if (payload === null || typeof payload !== 'object') return
          if (payload.type === 'notifications') {
            setNotificationTick(previous => previous + 1)
            return
          }
          if (payload.type === 'activity') {
            setActivityTick(previous => previous + 1)
            return
          }
          if (payload.type === 'flows') {
            reloadRef.current?.()
            return
          }
          if (typeof payload.sessionId !== 'string') return
          if (payload.type === 'status') {
            setData(current => updateSessionStatus(
              current,
              payload.sessionId,
              payload.running === true,
              payload.pendingInput,
              payload.stale === true,
              typeof payload.at === 'number' ? payload.at : undefined,
            ))
            return
          }
          if (payload.type === 'session' && payload.event === 'session/title') {
            reloadRef.current?.()
            return
          }
          if (payload.type === 'session' || payload.type === 'inbox') {
            setConversationTicks(previous => ({
              ...previous,
              [payload.sessionId]: (previous[payload.sessionId] ?? 0) + 1,
            }))
            setNotificationTick(previous => previous + 1)
          }
        }
        return () => source.close()
      }, [])

      const flows = data?.flows ?? []
      const selectedFlow = flows.find(flow => flow.id === selectedFlowId) ?? flows[0] ?? null
      const agents = selectedFlow?.agents ?? []
      const groupStates = selectedFlow === null
        ? { states: new Map(), working: 0, waiting: 0, checking: 0, total: 0 }
        : groupAgentStates(selectedFlow, notifications, t)
      const groupSummary = groupSummaryText(t, groupStates)

      const activeSessionsByAgent = new Map()
      for (const agent of agents) {
        const stored = activeSessions[selectionKey(selectedFlow?.id ?? '', agent.name)]
        let active = stored === undefined
          ? undefined
          : agent.sessions.find(item => item.session === stored)
        if (active === undefined) {
          active = agent.sessions.find(item => item.available !== false) ?? agent.sessions[0] ?? null
        }
        activeSessionsByAgent.set(agent.name, active)
      }

      const selectedAgent = selectedAgentName === null
        ? (narrow ? null : agents[0] ?? null)
        : agents.find(agent => agent.name === selectedAgentName) ?? (narrow ? null : agents[0] ?? null)
      const mobileChat = narrow && editor === null && (showGroup || selectedAgent !== null)
      const activeSession = selectedAgent === null || showGroup
        ? null
        : activeSessionsByAgent.get(selectedAgent.name) ?? null
      activeSessionIdRef.current = activeSession?.session ?? null

      useEffect(() => {
        const activeId = activeSession?.session ?? null
        if (previousActiveSessionRef.current !== activeId) {
          const previous = previousActiveSessionRef.current
          previousActiveSessionRef.current = activeId
          if (previous !== null) {
            setOpenedUnreadIds((previousIds) => {
              if (!(previous in previousIds)) return previousIds
              const next = { ...previousIds }
              delete next[previous]
              return next
            })
          }
        }
        if (!notifications.loaded || activeId === null || !pageVisible || !panelVisible) return
        const ids = notifications.unread
          .filter(notification => notification.sessionId === activeId)
          .map(notification => notification.id)
        if (ids.length === 0) return
        setOpenedUnreadIds((previousIds) => {
          const existing = previousIds[activeId] ?? []
          const merged = [...new Set([...existing, ...ids])]
          if (merged.length === existing.length) return previousIds
          return { ...previousIds, [activeId]: merged }
        })
        void markFlowNotificationsRead(activeId, AbortSignal.timeout(15_000))
          .then(() => {
            setNotifications(previous => ({
              ...previous,
              unread: previous.unread.filter(notification => notification.sessionId !== activeId),
            }))
            setNotificationTick(previous => previous + 1)
          })
          .catch(() => {
            // A later inbox refresh will retry the read marker.
          })
      }, [activeSession?.session, notifications, pageVisible, panelVisible])

      const unreadCountBySession = new Map()
      for (const notification of notifications.unread) {
        unreadCountBySession.set(
          notification.sessionId,
          (unreadCountBySession.get(notification.sessionId) ?? 0) + 1,
        )
      }
      const pendingCountBySession = new Map()
      for (const request of notifications.pending) {
        pendingCountBySession.set(
          request.sourceSessionId,
          (pendingCountBySession.get(request.sourceSessionId) ?? 0) + 1,
        )
      }
      const unreadByAgent = new Map()
      const pendingByAgent = new Map()
      for (const agent of agents) {
        let unread = 0
        let pending = 0
        for (const session of agent.sessions) {
          unread += unreadCountBySession.get(session.session) ?? 0
          pending += pendingCountBySession.get(session.session) ?? 0
        }
        unreadByAgent.set(agent.name, unread)
        pendingByAgent.set(agent.name, pending)
      }
      const replyBySession = new Map()
      for (const notification of notifications.unread) {
        if (notification.kind !== 'reply') continue
        replyBySession.set(
          notification.sessionId,
          (replyBySession.get(notification.sessionId) ?? 0) + 1,
        )
      }
      const replyBanner = selectedAgent === null || activeSession === null
        ? null
        : (() => {
          const candidate = selectedAgent.sessions.find(item => (
            item.session !== activeSession.session
            && (replyBySession.get(item.session) ?? 0) > 0
          ))
          return candidate === undefined
            ? null
            : {
              sessionId: candidate.session,
              title: sessionDisplayTitle(candidate, t, sessionTitles),
              count: replyBySession.get(candidate.session) ?? 0,
            }
        })()
      useEffect(() => {
        if (!notifications.loaded || selectedAgent === null || selectedFlow === null) return
        const key = selectionKey(selectedFlow.id, selectedAgent.name)
        if (lastSessionOpenRef.current === key) return
        lastSessionOpenRef.current = key
        const unreadSession = selectedAgent.sessions.find(item => (
          (unreadCountBySession.get(item.session) ?? 0) > 0
        ))
        if (unreadSession === undefined || activeSession?.session === unreadSession.session) return
        const sessionId = unreadSession.session
        setActiveSessions((previous) => {
          const next = { ...previous, [key]: sessionId }
          writeStoredSelections(next)
          return next
        })
      }, [notifications.loaded, selectedAgent?.name, selectedFlow?.id, activeSession?.session, unreadCountBySession])
      const mentionTargets = buildMentionTargets(selectedFlow, selectedAgent?.name ?? null, t, sessionTitles)
      const activeUnreadIds = activeSession === null
        ? []
        : openedUnreadIds[activeSession.session] ?? []

      function selectAgent(name) {
        lastContactRef.current = name
        pendingBackFocusRef.current = false
        setShowGroup(false)
        setSelectedAgentName(name)
        if (selectedFlow === null) return
        const targetAgent = selectedFlow.agents.find(agent => agent.name === name)
        const unreadSession = targetAgent?.sessions.find(item => (unreadCountBySession.get(item.session) ?? 0) > 0)
        if (unreadSession === undefined) return
        const key = selectionKey(selectedFlow.id, name)
        setActiveSessions((previous) => {
          const next = { ...previous, [key]: unreadSession.session }
          writeStoredSelections(next)
          return next
        })
      }

      function selectGroup() {
        pendingBackFocusRef.current = false
        setSelectedAgentName(null)
        setShowGroup(true)
      }

      function closeGroup() {
        pendingBackFocusRef.current = true
        setShowGroup(false)
      }

      function backToContacts() {
        pendingBackFocusRef.current = true
        setSelectedAgentName(null)
      }

      function selectSession(sessionId) {
        if (selectedFlow === null || selectedAgent === null) return
        const key = selectionKey(selectedFlow.id, selectedAgent.name)
        setActiveSessions((previous) => {
          const next = { ...previous, [key]: sessionId }
          writeStoredSelections(next)
          return next
        })
      }

      function retryConversation(sessionId) {
        setConversationTicks(previous => ({
          ...previous,
          [sessionId]: (previous[sessionId] ?? 0) + 1,
        }))
      }

      function manualRefresh() {
        reload()
        setNotificationTick(previous => previous + 1)
        if (activeSession !== null) retryConversation(activeSession.session)
      }

      function retryLoad() {
        titleRef.current?.focus()
        manualRefresh()
      }

      function openNewFlow() {
        returnFocusRef.current = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
        setEditor({ key: `new-${Date.now()}`, flowId: null, initial: null })
      }

      function openEditFlow() {
        if (selectedFlow === null || instructionConflict(selectedFlow).blocked) return
        returnFocusRef.current = typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null
        setEditor({
          key: `edit-${selectedFlow.id}-${Date.now()}`,
          flowId: selectedFlow.id,
          initial: {
            name: selectedFlow.name,
            instructions: instructionValue(selectedFlow),
            agents: selectedFlow.agents.map(agent => ({
              name: agent.name,
              role: agent.role,
              instructions: agent.instructions,
              sessions: agent.sessions.map(session => ({
                label: session.label,
                workspace: session.workspace,
                session: session.session,
              })),
            })),
          },
        })
      }

      function closeEditor() {
        const target = returnFocusRef.current
        returnFocusRef.current = null
        setEditor(null)
        requestAnimationFrame(() => {
          if (target !== null && target.isConnected) target.focus()
          else titleRef.current?.focus()
        })
      }

      function handleFlowSaved(result) {
        const id = result.flowId
        setEditor(null)
        requestAnimationFrame(() => titleRef.current?.focus())
        if (typeof id === 'string' && id !== '') {
          setSelectedFlowId(id)
          setSelectedAgentName(null)
          setInstructionDrafts((previous) => {
            if (!(id in previous)) return previous
            const next = { ...previous }
            delete next[id]
            return next
          })
          setInstructionStatus((previous) => {
            if (!(id in previous)) return previous
            const next = { ...previous }
            delete next[id]
            return next
          })
        }
        reload()
      }

      function applySavedInstructions(flowId, instructions) {
        setData(current => {
          if (current === null) return current
          let changed = false
          const nextFlows = current.flows.map((flow) => {
            if (flow.id !== flowId || flow.instructions === instructions) return flow
            changed = true
            return { ...flow, instructions }
          })
          return changed ? { ...current, flows: nextFlows } : current
        })
      }

      function instructionValue(flow) {
        const draft = instructionDrafts[flow.id]
        return draft === undefined ? flow.instructions : draft.value
      }

      function hasInstructionDraft(flow) {
        const draft = instructionDrafts[flow.id]
        return draft !== undefined && draft.value !== flow.instructions
      }

      function instructionConflict(flow) {
        const state = instructionStatus[flow.id]
        if (state?.kind === 'saving') return { blocked: false, current: null }
        if (
          state?.kind === 'error'
          && state.error?.code === 'flow-changed'
        ) {
          return {
            blocked: true,
            current: typeof state.error.currentInstructions === 'string'
              ? state.error.currentInstructions
              : null,
          }
        }
        const draft = instructionDrafts[flow.id]
        if (
          draft !== undefined
          && draft.value !== flow.instructions
          && draft.baseline !== flow.instructions
        ) {
          return { blocked: true, current: flow.instructions }
        }
        return { blocked: false, current: null }
      }

      function setFlowInstructionDraft(flow, value) {
        setInstructionDrafts((previous) => {
          const next = { ...previous }
          if (value === flow.instructions) {
            delete next[flow.id]
          } else {
            const existing = previous[flow.id]
            next[flow.id] = {
              value,
              baseline: existing?.baseline ?? flow.instructions,
            }
          }
          return next
        })
        setInstructionStatus((previous) => {
          const current = previous[flow.id]
          if (current === undefined) return previous
          if (current.kind === 'saved' || (current.kind === 'error' && current.error?.code !== 'flow-changed')) {
            const next = { ...previous }
            delete next[flow.id]
            return next
          }
          return previous
        })
      }

      function clearInstructionDraft(flowId) {
        setInstructionDrafts((previous) => {
          if (!(flowId in previous)) return previous
          const next = { ...previous }
          delete next[flowId]
          return next
        })
        removeStoredInstructionDraft(flowId)
      }

      function clearInstructionStatus(flowId) {
        setInstructionStatus((previous) => {
          if (!(flowId in previous)) return previous
          const next = { ...previous }
          delete next[flowId]
          return next
        })
      }

      function discardInstruction(flow) {
        clearInstructionDraft(flow.id)
        clearInstructionStatus(flow.id)
      }

      async function saveInstruction(flow, baselineOverride) {
        const draft = instructionDrafts[flow.id]
        const value = draft === undefined ? flow.instructions : draft.value
        const baseline = baselineOverride ?? draft?.baseline ?? flow.instructions
        if (baselineOverride === undefined && instructionConflict(flow).blocked) return
        if (value === flow.instructions && baseline === flow.instructions) return
        setInstructionStatus(previous => ({ ...previous, [flow.id]: { kind: 'saving' } }))
        try {
          const saved = await saveFlowInstructions(flow.id, value, baseline, AbortSignal.timeout(15_000))
          applySavedInstructions(flow.id, saved.instructions)
          clearInstructionDraft(flow.id)
          setInstructionStatus(previous => ({ ...previous, [flow.id]: { kind: 'saved' } }))
        } catch (error) {
          setInstructionStatus(previous => ({ ...previous, [flow.id]: { kind: 'error', error } }))
        }
      }

      function adoptServerInstructions(flow) {
        const conflict = instructionConflict(flow)
        if (conflict.current === null) return
        applySavedInstructions(flow.id, conflict.current)
        clearInstructionDraft(flow.id)
        clearInstructionStatus(flow.id)
        manualRefresh()
      }

      function overwriteServerInstructions(flow) {
        const conflict = instructionConflict(flow)
        if (conflict.current === null) return
        void saveInstruction(flow, conflict.current)
      }

      useEffect(() => {
        if (!narrow) return
        if (selectedAgent !== null) {
          detailHeadingRef.current?.focus()
        } else if (pendingBackFocusRef.current) {
          pendingBackFocusRef.current = false
          contactRefs.current.get(lastContactRef.current)?.focus()
        }
      }, [narrow, selectedAgent?.name])

      const duplicateFlowNames = new Map()
      for (const flow of flows) {
        duplicateFlowNames.set(flow.name, (duplicateFlowNames.get(flow.name) ?? 0) + 1)
      }
      const flowOptionLabel = (flow) => {
        const base = duplicateFlowNames.get(flow.name) > 1
          ? `${flow.name} — ${flow.file}`
          : flow.name
        return hasInstructionDraft(flow)
          ? `${base} — ${t('unsavedShort')}`
          : base
      }

      const showContactList = !narrow || (selectedAgent === null && !showGroup)
      const showContactDetail = !showGroup && (!narrow || selectedAgent !== null)
      const showGroupRoom = showGroup && selectedFlow !== null
      const selectedFlowEditBlocked = selectedFlow !== null && instructionConflict(selectedFlow).blocked

      function renderContent() {
        if (data === null) return null

        if (data.missing) {
          return h(MissingState, { t, directory: data.directory })
        }
        if (editor !== null) {
          return h(FlowEditor, {
            key: editor.key,
            t,
            catalog,
            catalogError,
            catalogLoading,
            flows,
            sessionTitles,
            initialFlow: editor.initial,
            editingFlowId: editor.flowId,
            onCancel: closeEditor,
            onSaved: handleFlowSaved,
            onCatalogChanged: handleCatalogChanged,
          })
        }

        const toolbar = flows.length > 0
          ? h('div', { className: 'sfp-toolbar' },
            h('label', { className: 'sfp-flow-field' },
              h('span', { className: 'sfp-field-label' }, t('flow')),
              h('select', {
                className: 'sfp-select',
                value: selectedFlow?.id ?? '',
                onChange: (event) => {
                  setSelectedFlowId(event.target.value)
                  setSelectedAgentName(null)
                },
              }, flows.map(flow => h('option', { key: flow.id, value: flow.id }, flowOptionLabel(flow))))),
            h('div', { className: 'sfp-toolbar-actions' },
              selectedFlow === null
                ? null
                : h('button', {
                  type: 'button',
                  className: 'sfp-button sfp-button-small',
                  onClick: openEditFlow,
                  disabled: selectedFlowEditBlocked,
                  title: selectedFlowEditBlocked ? t('editFlowBlocked') : undefined,
                }, t('editFlow')),
              h('div', { className: 'sfp-folder', title: data.directory },
                h('span', { className: 'sfp-folder-label' }, `${t('folder')}:`),
                h('code', { className: 'sfp-folder-path' }, data.directory))))
          : null

        const body = flows.length > 0
          ? h('div', { className: 'sfp-layout' },
            showContactList ? h(ContactList, {
              t,
              agents,
              selectedName: showGroup ? null : selectedAgent?.name ?? null,
              onSelect: selectAgent,
              contactRefs,
              activeSessionsByAgent,
              unreadByAgent,
              pendingByAgent,
              groupSelected: showGroup,
              onSelectGroup: selectGroup,
              groupSummary,
              groupStates,
              unreadBySession: unreadCountBySession,
              sessionTitles,
            }) : null,
            showGroupRoom ? h(GroupRoom, {
              t,
              flow: selectedFlow,
              notifications,
              activityEvents,
              activityLoading,
              activityError,
              onRetryActivity: () => setActivityTick(previous => previous + 1),
              onOpenAgent: selectAgent,
              onBack: narrow ? closeGroup : undefined,
              narrow,
            }) : showContactDetail ? h(ContactDetail, {
              t,
              flowId: selectedFlow?.id ?? '',
              agent: selectedAgent,
              session: activeSession,
              onBack: narrow && selectedAgent !== null ? backToContacts : undefined,
              narrow,
              headingRef: detailHeadingRef,
              onSelectSession: selectSession,
              onOpenSession: openSession,
              conversationVersion: activeSession === null
                ? 0
                : conversationTicks[activeSession.session] ?? 0,
              onRetryConversation: retryConversation,
              mentionTargets,
              unreadBySession: unreadCountBySession,
              pendingBySession: pendingCountBySession,
              unreadMessageIds: activeUnreadIds,
              sessionTitles,
              replyBanner,
            }) : null)
          : data.errors.length > 0
            ? h(NoValidFlows, { t, directory: data.directory })
            : h(EmptyState, { t, directory: data.directory })

        return h(React.Fragment, null,
          toolbar,
          selectedFlow === null
            ? null
            : h(FlowInstructions, {
              key: selectedFlow.id,
              t,
              flow: selectedFlow,
              value: instructionValue(selectedFlow),
              conflict: instructionConflict(selectedFlow),
              status: instructionStatus[selectedFlow.id],
              onDraftChange: value => setFlowInstructionDraft(selectedFlow, value),
              onSave: () => { void saveInstruction(selectedFlow) },
              onDiscard: () => discardInstruction(selectedFlow),
              onUseServerVersion: () => adoptServerInstructions(selectedFlow),
              onOverwrite: () => overwriteServerInstructions(selectedFlow),
              onRefresh: manualRefresh,
            }),
          h(ErrorList, { t, errors: data.errors }),
          body)
      }

      return h('div', {
        className: `sfp-page${mobileChat ? ' sfp-mobile-chat' : ''}`,
        ref: pageRef,
        'data-session-flows-panel': true,
      },
        h('style', null, CSS),
        h('div', { className: 'sfp-shell' },
          h('div', { className: 'sfp-sr-only', role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
            selectedAgent === null ? '' : t('contactSelected', { name: selectedAgent.name })),
          h('header', { className: 'sfp-header' },
            h('div', { className: 'sfp-heading' },
              h('div', { className: 'sfp-heading-row' },
                h('span', { className: 'sfp-heading-icon', 'aria-hidden': true }, h(FlowGlyph, { size: 20 })),
                h('div', { className: 'sfp-heading-copy' },
                  h('span', { className: 'sfp-eyebrow' }, t('eyebrow')),
                  h('h1', { className: 'sfp-title', ref: titleRef, tabIndex: -1 }, t('title')),
                  h('p', { className: 'sfp-subtitle' }, t('subtitle'))))),
            h('div', { className: 'sfp-actions' },
              h('button', {
                type: 'button',
                className: 'sfp-button',
                disabled: pwaDesktop,
                title: pwaDesktop ? t('pwaWebOnly') : undefined,
                'aria-describedby': pwaDesktop ? 'sfp-pwa-desktop-note' : undefined,
                'aria-haspopup': 'dialog',
                'aria-expanded': pwaOpen,
                onClick: () => {
                  if (!pwaDesktop) setPwaOpen(true)
                },
              }, h(PwaIcon, { size: 14 }), h('span', null, t('pwaOpen'))),
              pwaDesktop || !remoteUiAllowed
                ? null
                : h('button', {
                  type: 'button',
                  className: 'sfp-button',
                  'aria-haspopup': 'dialog',
                  'aria-expanded': remoteOpen,
                  onClick: () => setRemoteOpen(true),
                }, h(RemoteIcon, { size: 14 }), h('span', null, t('remoteEnable'))),
              remoteDisableUi
                ? h(RemoteDisableControl, { t })
                : null,
              editor === null && data !== null && !data.missing
                ? h('button', {
                  type: 'button',
                  className: 'sfp-button sfp-button-primary',
                  onClick: openNewFlow,
                }, t('newFlow'))
                : null,
              h('button', {
                type: 'button',
                className: 'sfp-button',
                onClick: manualRefresh,
                disabled: loading,
                'aria-busy': loading,
              }, loading
                ? h('span', { className: 'sfp-spinner sfp-button-spinner', 'aria-hidden': true })
                : h(RefreshIcon, { size: 14 }),
              h('span', null, loading ? t('refreshing') : t('refresh'))))),
          pwaDesktop
            ? h('p', {
              className: 'sfp-live-note',
              id: 'sfp-pwa-desktop-note',
              role: 'status',
            }, t('pwaWebOnly'))
            : null,
          liveState === 'connected'
            ? null
            : h('p', { className: 'sfp-live-note', role: 'status', 'aria-live': 'polite' },
              t(liveState === 'connecting' ? 'liveConnecting' : 'liveReconnecting')),
          loading && data === null ? h(LoadingState, { t }) : null,
          error !== null ? h(FetchError, { t, error, onRetry: retryLoad }) : null,
          renderContent()),
        notifications.actions.length > 0
          ? h(FlowActionDialog, {
            key: notifications.actions[0].id,
            t,
            action: notifications.actions[0],
            onDecided: () => setNotificationTick(previous => previous + 1),
          })
          : null,
        pwaOpen
          ? h(PwaDialog, {
            t,
            onClose: () => setPwaOpen(false),
          })
          : null,
        remoteOpen
          ? h(RemoteDialog, {
            t,
            onClose: () => setRemoteOpen(false),
          })
          : null)
    }

    function SidebarIcon({ size = 18 }) {
      return h(FlowGlyph, { size })
    }

    function SidebarCount({ wide, t }) {
      const [count, setCount] = useState(0)

      useEffect(() => {
        let alive = true
        let controller = null
        let source = null

        function refresh() {
          controller?.abort()
          controller = new AbortController()
          fetchFlowNotifications(controller.signal)
            .then((payload) => {
              if (alive) setCount(payload.unread.length + payload.actions.length)
            })
            .catch(() => {
              // A later SSE notification or the fallback poll retries the count.
            })
        }

        refresh()
        if (typeof EventSource !== 'undefined') {
          source = new EventSource(EVENTS_PATH)
          source.onopen = refresh
          source.onmessage = (message) => {
            let payload
            try {
              payload = JSON.parse(message.data)
            } catch {
              return
            }
            if (payload?.type === 'notifications') refresh()
          }
        }
        const poll = setInterval(refresh, 30_000)
        const handleVisibility = () => {
          if (document.visibilityState === 'visible') refresh()
        }
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', handleVisibility)
        }
        return () => {
          alive = false
          controller?.abort()
          source?.close()
          clearInterval(poll)
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', handleVisibility)
          }
        }
      }, [])

      if (count === 0) return null
      const visible = count > 99 ? '99+' : String(count)
      const spoken = typeof t === 'function'
        ? t('sidebarUnread', { count })
        : `Unread notifications: ${count}`
      const style = wide
        ? {
          color: 'var(--dsw-alias-label-tertiary, var(--dsw-alias-label-secondary))',
          fontSize: '12px',
          fontVariantNumeric: 'tabular-nums',
        }
        : {
          display: 'inline-block',
          minWidth: '14px',
          padding: '0 3px',
          borderRadius: '999px',
          background: 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary))',
          color: 'var(--dsw-alias-label-primary-foreground, var(--dsw-alias-bg-base))',
          fontSize: '10px',
          lineHeight: '14px',
          textAlign: 'center',
          fontVariantNumeric: 'tabular-nums',
        }
      return h('span', { style },
        h('span', { 'aria-hidden': 'true' }, visible),
        h('span', {
          style: {
            position: 'absolute',
            width: '1px',
            height: '1px',
            padding: 0,
            margin: '-1px',
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0,
          },
        }, spoken))
    }

    return {
      inject: ['slots', 'locale', 'uiWorkspace'],
      apply(ctx) {
        for (const [locale, dictionary] of Object.entries(MESSAGES)) {
          ctx.effect(
            () => ctx.locale.register(NS, locale, dictionary),
            `session-flows: dictionary ${locale}`)
        }

        const t = ctx.locale.bind(NS)
        const openSession = (sessionId) => {
          ctx.uiWorkspace.openSession(sessionId)
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ openSession }),
        }, SessionFlowsPanel))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          label: () => t('panel'),
          locale: NS,
        }, SidebarIcon))

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          locale: NS,
        }, SidebarCount))
      },
    }
  },
})
