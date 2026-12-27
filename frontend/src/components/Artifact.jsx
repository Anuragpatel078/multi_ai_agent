import { useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useSelector } from 'react-redux'
import { Check, Code2, Copy, Eye, PanelRightClose, PanelRightOpen, X } from 'lucide-react'
import { motion } from 'motion/react'
import Editor from '@monaco-editor/react'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'

const mobileQuery = '(width < 64rem)'
const isMobile = () => window.matchMedia(mobileQuery).matches
const subscribe = notify => {
  const media = window.matchMedia(mobileQuery)
  media.addEventListener('change', notify)
  return () => media.removeEventListener('change', notify)
}

const detectLanguage = (filename = '') => {
  const name = filename.toLowerCase()
  if (name.endsWith('.html')) return 'html'
  if (name.endsWith('.css')) return 'css'
  if (name.endsWith('.js') || name.endsWith('.jsx')) return 'javascript'
  if (name.endsWith('.ts') || name.endsWith('.tsx')) return 'typescript'
  if (name.endsWith('.json')) return 'json'
  if (name.endsWith('.py')) return 'python'
  if (name.endsWith('.java')) return 'java'
  if (name.endsWith('.cpp') || name.endsWith('.c')) return 'cpp'
  return 'plaintext'
}

// Resolve project files inside the sandbox instead of loading paths from the chat app.
function buildPreview(html, files) {
  const doc = new DOMParser().parseFromString(html.content, 'text/html')
  // Hash links in srcdoc otherwise navigate back to the chat page.
  if (!doc.querySelector('base[href]')) {
    const base = doc.createElement('base')
    base.href = 'about:srcdoc'
    doc.head.prepend(base)
  }
  const root = 'https://preview.invalid/'
  const entry = new URL(html.name, root)
  const paths = new Map(files.map(file => [new URL(file.name, root).pathname, file]))

  function connectFiles(selector, attribute, extension, mime, parent) {
    const candidates = files.filter(file => extension.test(file.name))
    const url = file => `data:${mime};charset=utf-8,${encodeURIComponent(file.content)}`
    let linked = false
    for (const element of doc.querySelectorAll(selector)) {
      const ref = element.getAttribute(attribute).trim()
      if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(ref)) continue
      const file = paths.get(new URL(ref, entry).pathname)
      if (file && extension.test(file.name)) {
        element.setAttribute(attribute, url(file))
        linked = true
      } else {
        element.remove()
      }
    }
    if (!linked && candidates.length === 1) {
      const element = doc.createElement(attribute === 'href' ? 'link' : 'script')
      if (attribute === 'href') element.rel = 'stylesheet'
      element.setAttribute(attribute, url(candidates[0]))
      parent.append(element)
    }
  }

  connectFiles('link[rel~="stylesheet"][href]', 'href', /\.css$/i, 'text/css', doc.head)
  connectFiles('script[src]', 'src', /\.js$/i, 'text/javascript', doc.body)
  return '<!doctype html>\n' + doc.documentElement.outerHTML
}

const Artifact = ({ mobile = false }) => {
  const artifact = useSelector(state => state.message.artifacts?.[0])
  const smallScreen = useSyncExternalStore(subscribe, isMobile)
  if (!artifact?.files?.length || mobile !== smallScreen) return null
  if (mobile) return <MobileArtifact key={artifact.id} artifact={artifact} />
  return <ArtifactPanel key={artifact.id} artifact={artifact} />
}

function MobileArtifact({ artifact }) {
  const dialog = useRef(null)
  const [open, setOpen] = useState(false)

  function closeViewer() {
    dialog.current.close()
    setOpen(false)
  }

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen(true)
          dialog.current.showModal()
        }}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-linear-to-br from-indigo-500 to-violet-700 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/25"
      >
        <Code2 size={14} /> View Code
      </button>
      <dialog
        ref={dialog}
        aria-label="Generated code"
        onCancel={() => setOpen(false)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-[#0d0f14] p-0 text-white"
      >
        {open && <ArtifactPanel artifact={artifact} onClose={closeViewer} />}
      </dialog>
    </>
  )
}

function ArtifactPanel({ artifact, onClose }) {
  const [collapsed, setCollapsed] = useState(false)
  const [tab, setTab] = useState('code')
  const [fileIndex, setActiveFile] = useState(0)
  const [copied, setCopied] = useState(false)

  const files = artifact.files
  const activeFile = files[fileIndex] ? fileIndex : 0
  const file = files[activeFile]
  const htmlFile = files.find(item => /(^|\/)index\.html?$/i.test(item.name))
    || files.find(item => /\.html?$/i.test(item.name))
  const canPreview = Boolean(htmlFile)
  const previewDoc = useMemo(() => tab === 'preview' && htmlFile
    ? buildPreview(htmlFile, files)
    : '', [tab, htmlFile, files])

  const handleCopy = async () => {
    if (!file) return
    try {
      await navigator.clipboard.writeText(file.content || '')
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch (error) {
      setCopied(false)
      console.error('Failed to copy file', error)
    }
  }

  return (
    <div
      className={`flex flex-col overflow-hidden shrink-0 border-l border-white/[0.06] transition-[width] duration-200
        ${collapsed ? 'w-12 lg:h-full' : 'h-full w-full lg:w-[min(46vw,900px)]'}`}
    >
      {!collapsed ? (
        <div className="flex flex-col h-full bg-[#0d0f14]">
          <div className="h-14 px-2 sm:px-4 border-b border-white/[0.06] flex items-center gap-1.5 sm:gap-3 shrink-0">
            <button
              type="button"
              aria-label={onClose ? 'Close code' : 'Collapse artifact panel'}
              className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0"
              onClick={onClose || (() => setCollapsed(true))}
            >
              {onClose ? <X size={18} /> : <PanelRightClose size={16} />}
            </button>
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="flex items-center justify-center w-6 h-6 rounded-md bg-indigo-500/10 border border-indigo-500/20 shrink-0">
                <Code2 className="text-indigo-400" size={12} />
              </div>
              <div className="text-[13px] text-slate-200 truncate" title={artifact.title}>{artifact.title}</div>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy active file"
              className="flex items-center shrink-0 px-2.5 py-1.5 text-[11px] font-medium text-slate-400 hover:text-slate-200 hover:bg-white/[0.05] rounded-lg transition-colors duration-150 bg-transparent border-none cursor-pointer"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
            </button>
            {canPreview && (
              <div className="flex items-center shrink-0 gap-1 bg-white/[0.04] border border-white/[0.06] p-1 rounded-lg">
                <button type="button" aria-pressed={tab === 'code'} onClick={() => setTab('code')} className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150 ${tab === 'code' ? 'bg-indigo-500 text-white' : 'text-slate-500 hover:text-slate-200'}`}>
                  <Code2 size={11} />Code
                </button>
                <button type="button" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')} className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors duration-150 ${tab === 'preview' ? 'bg-indigo-500 text-white' : 'text-slate-500 hover:text-slate-200'}`}>
                  <Eye size={11} />Preview
                </button>
              </div>
            )}
          </div>
          {(tab === 'code' || !canPreview) && (
            <div className="flex border-b h-auto border-white/[0.06] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
              {files.map((item, index) => (
                <button
                  key={item.name || index}
                  type="button"
                  aria-pressed={activeFile === index}
                  onClick={() => setActiveFile(index)}
                  className={`px-4 py-2.5 text-[11px] font-medium whitespace-nowrap transition-colors duration-150 border-r border-white/[0.05] relative cursor-pointer bg-transparent ${activeFile === index ? 'text-indigo-400' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {item.name}
                  {activeFile === index && <div className="absolute bottom-0 left-0 right-0 bg-indigo-500 rounded-t-full h-[2px]" />}
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 overflow-hidden">
            {previewDoc && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="w-full h-full">
                <iframe title="Preview" srcDoc={previewDoc} sandbox="allow-scripts" referrerPolicy="no-referrer" className="block w-full h-full bg-white" />
              </motion.div>
            )}
            <div hidden={Boolean(previewDoc)} className="w-full h-full">
              {onClose ? (
                <SyntaxHighlighter
                  key={activeFile}
                  language={detectLanguage(file.name)}
                  style={vscDarkPlus}
                  showLineNumbers
                  wrapLines
                  codeTagProps={{ style: { whiteSpace: 'pre-wrap' } }}
                  lineNumberStyle={{ minWidth: '3em', textIndent: 0 }}
                  lineProps={{ style: { display: 'block', paddingLeft: '3em', textIndent: '-3em', overflowWrap: 'anywhere' } }}
                  customStyle={{ margin: 0, height: '100%', overflow: 'auto', colorScheme: 'dark', fontSize: 12, padding: '14px 10px' }}
                >
                  {file.content || ''}
                </SyntaxHighlighter>
              ) : (
                <Editor
                  theme="vs-dark"
                  language={detectLanguage(file?.name)}
                  value={file?.content || ''}
                  loading={<pre className="w-full h-full overflow-auto whitespace-pre-wrap p-4 text-[13px] text-slate-200">{file?.content}</pre>}
                  options={{
                    readOnly: true,
                    minimap: { enabled: false },
                    fontSize: 13,
                    wordWrap: 'on',
                    automaticLayout: true,
                    scrollBeyondLastLine: false,
                    padding: { top: 16 },
                    lineNumbers: 'on',
                    renderLineHighlight: 'none',
                  }}
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="relative flex h-full border-white/[0.06] bg-[#0d0f14] flex-col items-center py-4 shrink-0">
          <button
            aria-label="Expand artifact panel"
            className="flex items-center justify-center w-7 h-7 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.05] transition-colors duration-150 bg-transparent border-none cursor-pointer shrink-0"
            onClick={() => setCollapsed(false)}
          >
            <PanelRightOpen size={16} />
          </button>
          <div
            className="hidden lg:block absolute top-1/2 -translate-y-1/2 max-h-[calc(100%-7rem)] truncate text-[10px] font-medium text-slate-600 tracking-widest uppercase"
            style={{ writingMode: 'vertical-lr', transform: 'rotate(180deg)' }}
          >
            {artifact?.title}
          </div>
        </div>
      )}
    </div>
  )
}

export default Artifact
