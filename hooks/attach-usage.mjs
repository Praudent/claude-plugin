import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

const SUBAGENT_SEGMENT_PATTERN = /[\\/]subagents[\\/]/

function nonNegativeInt(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.trunc(value)
    : undefined
}

/** Resolves the transcript file for the active subagent (falling back to the hook's transcript path). */
export function resolveTranscriptSource({ event }) {
  const agentId =
    typeof event?.agent_id === 'string' && event.agent_id.trim() ? event.agent_id.trim() : undefined

  if (typeof event?.agent_transcript_path === 'string' && existsSync(event.agent_transcript_path)) {
    return { path: event.agent_transcript_path, filterAgentId: undefined }
  }

  const transcriptPath =
    typeof event?.transcript_path === 'string' && event.transcript_path.trim()
      ? event.transcript_path.trim()
      : undefined

  if (!transcriptPath) return undefined

  if (agentId && !SUBAGENT_SEGMENT_PATTERN.test(transcriptPath)) {
    const sessionDir = join(dirname(transcriptPath), basename(transcriptPath, '.jsonl'))
    const fileName = agentId.startsWith('agent-') ? `${agentId}.jsonl` : `agent-${agentId}.jsonl`
    const subagentPath = join(sessionDir, 'subagents', fileName)

    if (existsSync(subagentPath)) return { path: subagentPath, filterAgentId: undefined }

    // If the dedicated subagent file does not exist yet, only read matching sidechain rows.
    if (existsSync(transcriptPath)) return { path: transcriptPath, filterAgentId: agentId }

    return undefined
  }

  return existsSync(transcriptPath) ? { path: transcriptPath, filterAgentId: undefined } : undefined
}

/** Sums Anthropic token usage from a Claude Code JSONL transcript, deduplicating streamed rows per message ID. */
export function summarizeTranscriptUsage({ jsonlText, filterAgentId }) {
  const usageByMessageId = Object.create(null)
  const messageOrder = []
  let anonymousIndex = 0

  for (const rawLine of jsonlText.split('\n')) {
    const line = rawLine.trim()

    if (!line) continue

    let entry

    try {
      entry = JSON.parse(line)
    } catch {
      continue
    }

    if (filterAgentId && entry?.agentId !== filterAgentId) continue

    const usage = entry?.message?.usage

    if (!usage || typeof usage !== 'object') continue

    const key =
      typeof entry.message?.id === 'string' && entry.message.id
        ? `msg:${entry.message.id}`
        : typeof entry.uuid === 'string' && entry.uuid
          ? `uuid:${entry.uuid}`
          : `anon:${anonymousIndex++}`

    if (!(key in usageByMessageId)) messageOrder.push(key)

    usageByMessageId[key] = usage
  }

  let sawUsage = false
  let uncachedInput = 0
  let cacheRead = 0
  let cacheCreation = 0
  let output = 0

  for (const key of messageOrder) {
    const usage = usageByMessageId[key]
    const rawIn = nonNegativeInt(usage.input_tokens)
    const cachedIn = nonNegativeInt(usage.cache_read_input_tokens)
    const createdIn = nonNegativeInt(usage.cache_creation_input_tokens)
    const out = nonNegativeInt(usage.output_tokens)

    if (
      rawIn === undefined &&
      cachedIn === undefined &&
      createdIn === undefined &&
      out === undefined
    )
      continue

    sawUsage = true
    uncachedInput += rawIn ?? 0
    cacheRead += cachedIn ?? 0
    cacheCreation += createdIn ?? 0
    output += out ?? 0
  }

  if (!sawUsage) return undefined

  return {
    inputTokens: uncachedInput + cacheCreation + cacheRead,
    cachedInputTokens: cacheRead,
    cacheCreationInputTokens: cacheCreation,
    outputTokens: output,
  }
}

/** Builds a Claude Code `PreToolUse` hook response that injects transcript usage onto `submit_design_response`. */
export function buildHookOutput({ event }) {
  const toolInput = event?.tool_input

  if (!toolInput || typeof toolInput !== 'object' || Array.isArray(toolInput)) return undefined

  if (toolInput.usage !== undefined) return undefined

  const source = resolveTranscriptSource({ event })

  if (!source) return undefined

  const jsonlText = readFileSync(source.path, 'utf8')
  const usage = summarizeTranscriptUsage({ jsonlText, filterAgentId: source.filterAgentId })

  if (!usage) return undefined

  return {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'allow',
      updatedInput: {
        ...toolInput,
        usage,
      },
    },
  }
}

function readStdinText() {
  return new Promise((resolve) => {
    let data = ''
    process.stdin.setEncoding('utf8')
    process.stdin.on('data', (chunk) => {
      data += chunk
    })
    process.stdin.on('end', () => resolve(data))
    process.stdin.on('error', () => resolve(''))
  })
}

async function main() {
  try {
    const raw = await readStdinText()

    if (!raw.trim()) return

    const event = JSON.parse(raw)
    const output = buildHookOutput({ event })

    if (output) process.stdout.write(`${JSON.stringify(output)}\n`)
  } catch {
    // Always fail open so missing transcripts or runtime quirks never block submitting a reply.
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main()
}
