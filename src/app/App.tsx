import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import Editor, { useMonaco } from "@monaco-editor/react";
import type * as MonacoNS from "monaco-editor";
import {
  Play, Pause, SkipBack, SkipForward, RotateCcw, ChevronRight,
  Terminal, Share2, BookOpen, GitBranch, Layers, Activity,
  Code2, AlertCircle, CheckCircle2, Loader2, Zap, Upload,
} from "lucide-react";
import { interpretJava, type VisualizationStep } from "./javaInterpreter";
import VisualizationCanvas from "./VisualizationCanvas";

// ─── Preset algorithms ────────────────────────────────────────────────────────

type AlgorithmDef = {
  id: string;
  name: string;
  category: string;
  code: string;
};

const ALGORITHMS: AlgorithmDef[] = [
  {
    id: "bubble-sort",
    name: "Bubble Sort",
    category: "Sorting",
    code: `public void bubbleSort(int[] arr) {
    int n = arr.length;
    for (int i = 0; i < n - 1; i++) {
        for (int j = 0; j < n - i - 1; j++) {
            if (arr[j] > arr[j + 1]) {
                int temp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = temp;
            }
        }
    }
}

int[] arr = {64, 34, 25, 12, 22, 11, 90};
bubbleSort(arr);
System.out.println("Sorted: " + arr[0]);`,
  },
  {
    id: "binary-search",
    name: "Binary Search",
    category: "Search",
    code: `int[] arr = {2, 5, 8, 12, 16, 23, 38, 56};
int target = 23;
int left = 0;
int right = arr.length - 1;
int result = -1;

while (left <= right) {
    int mid = left + (right - left) / 2;
    if (arr[mid] == target) {
        result = mid;
        break;
    } else if (arr[mid] < target) {
        left = mid + 1;
    } else {
        right = mid - 1;
    }
}
System.out.println("Found at index: " + result);`,
  },
  {
    id: "two-pointers",
    name: "Two Pointers",
    category: "Array",
    code: `// Two Sum - sorted array
int[] arr = {1, 3, 5, 7, 9, 11, 15};
int target = 16;
int left = 0;
int right = arr.length - 1;

while (left < right) {
    int sum = arr[left] + arr[right];
    if (sum == target) {
        System.out.println("Found: " + arr[left] + " + " + arr[right]);
        break;
    } else if (sum < target) {
        left++;
    } else {
        right--;
    }
}`,
  },
  {
    id: "stack-ops",
    name: "Stack Operations",
    category: "Stack",
    code: `Stack<Integer> stack = new Stack<>();

stack.push(10);
stack.push(20);
stack.push(30);
stack.push(40);

System.out.println("Top: " + stack.peek());

int popped = stack.pop();
System.out.println("Popped: " + popped);

stack.push(50);
System.out.println("Size: " + stack.size());`,
  },
  {
    id: "arraylist-ops",
    name: "ArrayList",
    category: "List",
    code: `ArrayList<Integer> list = new ArrayList<>();

list.add(10);
list.add(20);
list.add(30);
list.add(1, 15);

System.out.println("Size: " + list.size());

list.remove(0);
System.out.println("After remove: " + list.size());

int max = 0;
for (int x : list) {
    if (x > max) max = x;
}
System.out.println("Max: " + max);`,
  },
  {
    id: "hashmap-freq",
    name: "HashMap Frequency",
    category: "HashMap",
    code: `int[] nums = {1, 2, 3, 2, 1, 3, 3, 4};
HashMap<Integer, Integer> freq = new HashMap<>();

for (int n : nums) {
    freq.put(n, freq.getOrDefault(n, 0) + 1);
}

System.out.println("Freq of 3: " + freq.get(3));
System.out.println("Map size: " + freq.size());`,
  },
  {
    id: "reverse-linked-list",
    name: "Linked List",
    category: "LinkedList",
    code: `LinkedList<Integer> list = new LinkedList<>();
list.add(1);
list.add(2);
list.add(3);
list.add(4);
list.add(5);

System.out.println("Size: " + list.size());

int head = list.poll();
System.out.println("Polled: " + head);

list.addFirst(0);
System.out.println("After addFirst(0): " + list.size());`,
  },
  {
    id: "fibonacci",
    name: "Fibonacci",
    category: "Recursion",
    code: `int[] dp = new int[10];
dp[0] = 0;
dp[1] = 1;

for (int i = 2; i < 10; i++) {
    dp[i] = dp[i-1] + dp[i-2];
    System.out.println("fib(" + i + ") = " + dp[i]);
}`,
  },
];

const CUSTOM_STARTER = `// Write any Java code here!
// The interpreter supports:
//   Arrays, ArrayList, Stack, LinkedList
//   HashMap, HashSet, StringBuilder
//   for/while loops, if/else, switch
//   Math.*, Arrays.*, String methods
//   System.out.println()

int[] arr = {5, 3, 8, 1, 9, 2, 7};
int n = arr.length;

// Selection sort
for (int i = 0; i < n - 1; i++) {
    int minIdx = i;
    for (int j = i + 1; j < n; j++) {
        if (arr[j] < arr[minIdx]) {
            minIdx = j;
        }
    }
    int temp = arr[minIdx];
    arr[minIdx] = arr[i];
    arr[i] = temp;
    System.out.println("Step " + i + ": min=" + arr[i]);
}
System.out.println("Sorted!");`;

// ─── Timeline Slider ──────────────────────────────────────────────────────────

function TimelineSlider({ current, total, onChange }: { current: number; total: number; onChange: (v: number) => void }) {
  const progress = total > 1 ? current / (total - 1) : 0;
  return (
    <div className="flex items-center gap-3 w-full">
      <span style={{ color: "#64748b", fontSize: "10px", fontFamily: "'JetBrains Mono', monospace", minWidth: 38 }}>
        {current + 1}/{total}
      </span>
      <div className="relative flex-1 h-1.5 rounded-full" style={{ background: "#1e2130" }}>
        <div className="absolute inset-y-0 left-0 rounded-full transition-all duration-300" style={{ width: `${progress * 100}%`, background: "linear-gradient(90deg, #22c55e, #3b82f6)" }} />
        <input type="range" min={0} max={Math.max(0, total - 1)} value={current} onChange={(e) => onChange(Number(e.target.value))} className="absolute inset-0 w-full opacity-0 cursor-pointer h-full" />
      </div>
    </div>
  );
}

// ─── Variables Panel ──────────────────────────────────────────────────────────

function VariablesPanel({ variables }: { variables: Record<string, string> }) {
  const entries = Object.entries(variables).filter(([, v]) => v !== undefined);
  if (entries.length === 0) return <span style={{ color: "#334155", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace" }}>No variables yet</span>;
  return (
    <div className="grid grid-cols-2 gap-1.5">
      {entries.slice(0, 12).map(([key, val]) => (
        <motion.div key={key} layout className="flex items-center justify-between rounded px-2 py-1" style={{ background: "#13161f", border: "1px solid rgba(255,255,255,0.06)" }}>
          <span style={{ color: "#64748b", fontSize: "10.5px", fontFamily: "'JetBrains Mono', monospace" }}>{key}</span>
          <span style={{ color: val === "null" || val === "0" || val === "" ? "#475569" : "#22c55e", fontSize: "10.5px", fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, maxWidth: 80, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {val}
          </span>
        </motion.div>
      ))}
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const monaco = useMonaco();
  const editorRef = useRef<MonacoNS.editor.IStandaloneCodeEditor | null>(null);
  const decorRef = useRef<MonacoNS.editor.IEditorDecorationsCollection | null>(null);

  const [activeAlgoId, setActiveAlgoId] = useState<string>(ALGORITHMS[0].id);
  const [isCustom, setIsCustom] = useState(false);
  const [userCode, setUserCode] = useState(ALGORITHMS[0].code);

  const [visSteps, setVisSteps] = useState<VisualizationStep[]>([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [consoleLog, setConsoleLog] = useState<string[]>([]);
  const [analyzeErrors, setAnalyzeErrors] = useState<string[]>([]);
  const [runStatus, setRunStatus] = useState<"idle" | "running" | "success" | "error">("idle");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const totalSteps = visSteps.length;
  const currentStep = visSteps[Math.min(stepIdx, totalSteps - 1)];

  // Monaco theme setup
  useEffect(() => {
    if (!monaco) return;
    monaco.editor.defineTheme("algoviz-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "keyword", foreground: "22c55e", fontStyle: "bold" },
        { token: "type", foreground: "3b82f6" },
        { token: "string", foreground: "f59e0b" },
        { token: "comment", foreground: "475569", fontStyle: "italic" },
        { token: "number", foreground: "a78bfa" },
        { token: "identifier", foreground: "e2e8f0" },
        { token: "delimiter", foreground: "64748b" },
        { token: "annotation", foreground: "f59e0b" },
      ],
      colors: {
        "editor.background": "#0f1117",
        "editor.foreground": "#e2e8f0",
        "editor.lineHighlightBackground": "#22c55e14",
        "editorLineNumber.foreground": "#2a3040",
        "editorLineNumber.activeForeground": "#22c55e",
        "editor.selectionBackground": "#22c55e28",
        "editor.inactiveSelectionBackground": "#22c55e10",
        "editorCursor.foreground": "#22c55e",
        "editorGutter.background": "#0b0d14",
        "editorWidget.background": "#1a1d26",
        "editorSuggestWidget.background": "#1a1d26",
        "editorSuggestWidget.border": "#2a3040",
        "editorSuggestWidget.selectedBackground": "#22c55e22",
        "list.hoverBackground": "#1e2130",
        "scrollbarSlider.background": "#1e2130",
        "scrollbarSlider.hoverBackground": "#334155",
        "editorIndentGuide.background1": "#1e2130",
        "editor.findMatchBackground": "#f59e0b40",
      },
    });
    monaco.editor.setTheme("algoviz-dark");
  }, [monaco]);

  // Highlight current line in editor
  useEffect(() => {
    if (!editorRef.current || !currentStep || !monaco) return;
    const line = currentStep.line;
    if (decorRef.current) decorRef.current.clear();
    decorRef.current = editorRef.current.createDecorationsCollection([
      {
        range: new (monaco as any).Range(line, 1, line, 1),
        options: {
          isWholeLine: true,
          className: "active-exec-line",
          linesDecorationsClassName: "active-exec-glyph",
        },
      },
    ]);
    editorRef.current.revealLineInCenterIfOutsideViewport(line);
  }, [currentStep, monaco]);

  // Add custom CSS for active line
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      .active-exec-line { background: rgba(34,197,94,0.10) !important; }
      .active-exec-glyph { width: 3px !important; background: #22c55e !important; margin-left: 2px; }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const stop = useCallback(() => {
    setIsPlaying(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  const goToStep = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(idx, totalSteps - 1));
    setStepIdx(clamped);
  }, [totalSteps]);

  useEffect(() => {
    if (!isPlaying) return;
    intervalRef.current = setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= totalSteps - 1) { stop(); return prev; }
        return prev + 1;
      });
    }, 1100 / speed);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isPlaying, speed, totalSteps, stop]);

  // Collect console output from step stream
  useEffect(() => {
    if (!currentStep?.consoleOutput) return;
    setConsoleLog((prev) => {
      const line = `> ${currentStep.consoleOutput}`;
      if (prev[prev.length - 1] === line) return prev;
      return [...prev, line];
    });
  }, [stepIdx, currentStep]);

  const runCode = useCallback(async (code: string) => {
    stop();
    setRunStatus("running");
    setConsoleLog([]);
    setAnalyzeErrors([]);
    setStepIdx(0);

    try {
      // Step 1: Run through the real Java backend compiler
      setConsoleLog(["> Compiling and running with Java Compiler..."]);
      const API_BASE = import.meta.env.VITE_API_URL || '';
      const res = await fetch(`${API_BASE}/api/run-java`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      
      let backendLogs: string[] = [];
      if (!data.success) {
        backendLogs = ["! Backend Error:", ...String(data.error).split('\n').map(l => `! ${l}`)];
      } else {
        if (data.output) backendLogs.push(...String(data.output).trim().split('\n').map(l => `> [Java] ${l}`));
        if (data.stderr) backendLogs.push(...String(data.stderr).trim().split('\n').map(l => `! [Java] ${l}`));
      }

      // Step 2: Run the interpreter for the animation
      const { steps, errors } = interpretJava(code);
      if (steps.length > 0) {
        setVisSteps(steps);
        setStepIdx(0);
        setIsPlaying(true);
        setRunStatus(data.success && errors.length === 0 ? "success" : "error");
        setAnalyzeErrors(errors);
        setConsoleLog([
          ...backendLogs,
          `> Animation: Interpreted ${steps.length} execution step(s).`,
          ...(errors.length > 0 ? errors.map((e) => `! [Animation] ${e}`) : []),
        ]);
      } else {
        setVisSteps([]);
        setRunStatus("error");
        const msgs = errors.length > 0 ? errors : ["No executable steps generated."];
        setAnalyzeErrors(msgs);
        setConsoleLog([...backendLogs, ...msgs.map((e) => `! ${e}`)]);
      }
    } catch (err: any) {
      setRunStatus("error");
      const msg = String(err?.message ?? err);
      setAnalyzeErrors([msg]);
      setConsoleLog([`! ${msg}`, "! Note: Ensure backend server is running on port 3001."]);
    }
  }, [stop]);

  const handleAlgoSelect = (algo: AlgorithmDef) => {
    stop();
    setActiveAlgoId(algo.id);
    setIsCustom(false);
    setUserCode(algo.code);
    setVisSteps([]);
    setStepIdx(0);
    setConsoleLog([]);
    setAnalyzeErrors([]);
    setRunStatus("idle");
  };

  const handleCustomMode = () => {
    stop();
    setIsCustom(true);
    setUserCode(CUSTOM_STARTER);
    setVisSteps([]);
    setStepIdx(0);
    setConsoleLog([]);
    setRunStatus("idle");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      stop();
      setIsCustom(true);
      setUserCode(result);
      setVisSteps([]);
      setStepIdx(0);
      setConsoleLog([`> Loaded local file: ${file.name}`]);
      setRunStatus("idle");
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input so same file can be loaded again
  };

  const reset = () => { stop(); setStepIdx(0); setConsoleLog([]); };

  const fileName = isCustom ? "custom.java" : (ALGORITHMS.find(a => a.id === activeAlgoId)?.name.toLowerCase().replace(/ /g, "_") ?? "algo") + ".java";

  const categoryIcon = (cat: string) => {
    if (cat === "LinkedList" || cat === "Linked List") return <GitBranch size={11} />;
    if (cat === "Tree") return <Layers size={11} />;
    if (cat === "Search") return <Activity size={11} />;
    return <Zap size={11} />;
  };

  return (
    <div className="size-full flex flex-col" style={{ background: "#0f1117", color: "#e2e8f0", fontFamily: "'Inter', sans-serif" }}>
      {/* Top nav */}
      <header className="flex items-center justify-between px-5 shrink-0" style={{ height: 46, borderBottom: "1px solid rgba(255,255,255,0.06)", background: "#0b0d14" }}>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full" style={{ background: "#22c55e", boxShadow: "0 0 6px #22c55e88" }} />
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: "13px", fontWeight: 600, letterSpacing: "0.05em" }}>AlgoViz</span>
          </div>
          <span style={{ color: "#2a3040", fontSize: "11px" }}>|</span>
          <span style={{ color: "#475569", fontSize: "11px" }}>Java Interpreter</span>
          {isCustom && <span className="px-1.5 py-0.5 rounded text-[10px]" style={{ background: "rgba(245,158,11,0.1)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.2)" }}>Custom</span>}
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-1.5 px-3 py-1 rounded text-xs hover:bg-white/5 transition-colors cursor-pointer" style={{ color: "#475569", border: "1px solid rgba(255,255,255,0.07)" }}>
            <Upload size={12} /> Upload File
            <input type="file" accept=".java,.txt" className="hidden" onChange={handleFileUpload} />
          </label>
          <button className="flex items-center gap-1.5 px-3 py-1 rounded text-xs hover:bg-white/5 transition-colors" style={{ color: "#475569", border: "1px solid rgba(255,255,255,0.07)" }}>
            <BookOpen size={12} /> Examples
          </button>
          <button className="flex items-center gap-1.5 px-3 py-1 rounded text-xs hover:bg-white/5 transition-colors" style={{ color: "#475569", border: "1px solid rgba(255,255,255,0.07)" }}>
            <Share2 size={12} /> Share
          </button>
        </div>
      </header>

      {/* Algorithm selector */}
      <div className="flex items-center gap-1.5 px-4 shrink-0 overflow-x-auto" style={{ height: 42, borderBottom: "1px solid rgba(255,255,255,0.06)", background: "#0d0f19" }}>
        {ALGORITHMS.map((algo) => {
          const isActive = activeAlgoId === algo.id && !isCustom;
          return (
            <button key={algo.id} onClick={() => handleAlgoSelect(algo)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded whitespace-nowrap text-xs shrink-0 transition-all"
              style={{
                background: isActive ? "rgba(34,197,94,0.1)" : "transparent",
                color: isActive ? "#22c55e" : "#475569",
                border: isActive ? "1px solid rgba(34,197,94,0.25)" : "1px solid transparent",
              }}>
              {categoryIcon(algo.category)}
              {algo.name}
            </button>
          );
        })}
        <div className="w-px h-4 shrink-0" style={{ background: "rgba(255,255,255,0.07)" }} />
        <button onClick={handleCustomMode}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded whitespace-nowrap text-xs shrink-0 transition-all"
          style={{
            background: isCustom ? "rgba(245,158,11,0.1)" : "transparent",
            color: isCustom ? "#f59e0b" : "#475569",
            border: isCustom ? "1px solid rgba(245,158,11,0.25)" : "1px solid rgba(255,255,255,0.07)",
          }}>
          <Code2 size={11} /> Custom Code
        </button>
      </div>

      {/* Main split */}
      <div className="flex flex-1 min-h-0">
        {/* Left — editor */}
        <div className="flex flex-col shrink-0" style={{ width: "40%", borderRight: "1px solid rgba(255,255,255,0.06)" }}>
          {/* Editor chrome */}
          <div className="flex items-center justify-between px-4 shrink-0" style={{ height: 34, borderBottom: "1px solid rgba(255,255,255,0.04)", background: "#0b0d14" }}>
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#ef4444" }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#f59e0b" }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: "#22c55e" }} />
            </div>
            <span style={{ color: "#334155", fontSize: "10.5px", fontFamily: "'JetBrains Mono', monospace" }}>{fileName}</span>
            <span style={{ color: "#2a3040", fontSize: "10px" }}>Java</span>
          </div>

          {/* Monaco */}
          <div className="flex-1 min-h-0">
            <Editor
              height="100%"
              language="java"
              value={userCode}
              theme="algoviz-dark"
              onChange={(v) => { setUserCode(v ?? ""); setRunStatus("idle"); }}
              onMount={(editor) => { editorRef.current = editor; }}
              options={{
                fontSize: 12.5,
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                fontLigatures: true,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: "on",
                glyphMargin: true,
                folding: true,
                wordWrap: "on",
                automaticLayout: true,
                tabSize: 4,
                insertSpaces: true,
                suggestOnTriggerCharacters: true,
                quickSuggestions: true,
                parameterHints: { enabled: true },
                autoIndent: "full",
                bracketPairColorization: { enabled: true },
                renderLineHighlight: "all",
                padding: { top: 10, bottom: 10 },
                scrollbar: { verticalScrollbarSize: 5, horizontalScrollbarSize: 5 },
                overviewRulerBorder: false,
              }}
            />
          </div>



          {/* Controls */}
          <div className="px-4 py-2.5 flex flex-col gap-2.5 shrink-0" style={{ borderTop: "1px solid rgba(255,255,255,0.06)", background: "#0b0d14" }}>
            <TimelineSlider current={stepIdx} total={Math.max(1, totalSteps)} onChange={goToStep} />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-0.5">
                <button onClick={reset} title="Reset" className="p-2 rounded hover:bg-white/5 transition-colors" style={{ color: "#475569" }}>
                  <RotateCcw size={14} />
                </button>
                <button onClick={() => goToStep(stepIdx - 1)} disabled={stepIdx === 0 || totalSteps === 0} className="p-2 rounded hover:bg-white/5 transition-colors" style={{ color: stepIdx === 0 ? "#2a3040" : "#64748b" }}>
                  <SkipBack size={14} />
                </button>
                <button
                  onClick={isPlaying ? stop : () => { if (stepIdx >= totalSteps - 1) { setStepIdx(0); setConsoleLog([]); } setIsPlaying(true); }}
                  className="flex items-center justify-center w-8 h-8 rounded-full transition-all"
                  style={{ background: isPlaying ? "rgba(34,197,94,0.12)" : totalSteps > 0 ? "#22c55e" : "#1e2130", color: isPlaying ? "#22c55e" : totalSteps > 0 ? "#0f1117" : "#475569", border: isPlaying ? "1px solid #22c55e" : "none" }}
                  disabled={totalSteps === 0}
                >
                  {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                </button>
                <button onClick={() => goToStep(stepIdx + 1)} disabled={stepIdx >= totalSteps - 1 || totalSteps === 0} className="p-2 rounded hover:bg-white/5 transition-colors" style={{ color: stepIdx >= totalSteps - 1 ? "#2a3040" : "#64748b" }}>
                  <SkipForward size={14} />
                </button>

                {/* Visualize button */}
                <button
                  onClick={() => runCode(userCode)}
                  disabled={runStatus === "running"}
                  className="flex items-center gap-1.5 ml-2 px-3 py-1.5 rounded text-xs transition-all"
                  style={{
                    background: "rgba(34,197,94,0.12)",
                    color: runStatus === "running" ? "#475569" : "#22c55e",
                    border: "1px solid rgba(34,197,94,0.25)",
                    fontFamily: "'JetBrains Mono', monospace",
                    fontWeight: 600,
                    letterSpacing: "0.03em",
                  }}
                >
                  {runStatus === "running" ? <Loader2 size={11} className="animate-spin" /> :
                   runStatus === "success" ? <CheckCircle2 size={11} /> :
                   runStatus === "error" ? <AlertCircle size={11} style={{ color: "#f59e0b" }} /> :
                   <Play size={11} />}
                  {runStatus === "running" ? "Analyzing..." : "Visualize"}
                </button>
              </div>

              {/* Speed */}
              <div className="flex items-center gap-1.5">
                <span style={{ color: "#334155", fontSize: "10px" }}>Speed</span>
                {[0.5, 1, 2].map((s) => (
                  <button key={s} onClick={() => setSpeed(s)}
                    className="px-1.5 py-0.5 rounded text-[10px] transition-all"
                    style={{ background: speed === s ? "rgba(34,197,94,0.12)" : "transparent", color: speed === s ? "#22c55e" : "#475569", border: speed === s ? "1px solid rgba(34,197,94,0.25)" : "1px solid transparent", fontFamily: "'JetBrains Mono', monospace" }}>
                    {s}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right — visualization */}
        <div className="flex flex-col flex-1 min-w-0" style={{ width: "60%" }}>
          {/* Canvas */}
          <div className="flex-1 min-h-0 relative" style={{ background: "#0c0e16", display: 'flex', flexDirection: 'column' }}>
            {/* Step description banner */}
            {currentStep && (
              <div className="shrink-0 px-4 py-2 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: "rgba(34,197,94,0.04)" }}>
                <ChevronRight size={11} style={{ color: "#22c55e", flexShrink: 0 }} />
                <span style={{ color: "#94a3b8", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {currentStep.description}
                </span>
                <div className="ml-auto shrink-0 flex items-center gap-2">
                  {analyzeErrors.length > 0 && (
                    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded" style={{ background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.15)" }}>
                      <AlertCircle size={9} style={{ color: "#f59e0b" }} />
                      <span style={{ color: "#f59e0b", fontSize: "9px", fontFamily: "'JetBrains Mono', monospace" }}>Partial</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded" style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.12)" }}>
                    <div className="w-1.5 h-1.5 rounded-full" style={{ background: isPlaying ? "#22c55e" : "#475569" }} />
                    <span style={{ color: "#22c55e", fontSize: "9px", fontFamily: "'JetBrains Mono', monospace" }}>
                      {stepIdx + 1} / {totalSteps}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-hidden">
              {totalSteps === 0 ? (
                /* Empty state */
                <div className="w-full h-full flex flex-col items-center justify-center gap-4">
                  <div style={{ color: "#1e2130", fontSize: 48 }}>⬡</div>
                  <div className="text-center">
                    <p style={{ color: "#334155", fontSize: "13px", fontFamily: "'JetBrains Mono', monospace" }}>
                      Click <span style={{ color: "#22c55e" }}>Visualize</span> to animate
                    </p>
                    <p style={{ color: "#1e2130", fontSize: "11px", marginTop: 6 }}>
                      Supports arrays, lists, stacks, queues, hashmaps, variables
                    </p>
                  </div>
                </div>
              ) : (
                <VisualizationCanvas step={currentStep} />
              )}
            </div>

            {/* Step counter badge (when no description banner) */}
            {!currentStep && totalSteps > 0 && (
              <div className="absolute top-3 right-3 flex items-center gap-2 pointer-events-none">
                <div className="flex items-center gap-1.5 px-2 py-1 rounded" style={{ background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.12)" }}>
                  <div className="w-1.5 h-1.5 rounded-full" style={{ background: isPlaying ? "#22c55e" : "#475569" }} />
                  <span style={{ color: "#22c55e", fontSize: "9.5px", fontFamily: "'JetBrains Mono', monospace" }}>
                    {stepIdx + 1} / {totalSteps}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Bottom panels */}
          <div className="flex shrink-0" style={{ height: 176, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            {/* Variables */}
            <div className="flex flex-col p-3 overflow-auto" style={{ width: "50%", borderRight: "1px solid rgba(255,255,255,0.06)", background: "#0b0d14" }}>
              <div className="flex items-center gap-2 mb-2 shrink-0">
                <div className="w-1.5 h-1.5 rounded-full" style={{ background: "#3b82f6" }} />
                <span style={{ color: "#475569", fontSize: "9.5px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.1em" }}>VARIABLES</span>
              </div>
              <AnimatePresence mode="wait">
                <motion.div key={stepIdx} initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
                  <VariablesPanel variables={currentStep?.variables ?? {}} />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Console */}
            <div className="flex flex-col p-3" style={{ width: "50%", background: "#0b0d14" }}>
              <div className="flex items-center gap-2 mb-2 shrink-0">
                <Terminal size={11} style={{ color: "#475569" }} />
                <span style={{ color: "#475569", fontSize: "9.5px", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "0.1em" }}>CONSOLE</span>
              </div>
              <div className="flex-1 overflow-auto" style={{ scrollbarWidth: "thin", scrollbarColor: "#1e2130 transparent" }}>
                {consoleLog.length === 0 ? (
                  <span style={{ color: "#2a3040", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace" }}>
                    {runStatus === "idle" ? "Press Visualize to execute..." : runStatus === "running" ? "Analyzing..." : ""}
                  </span>
                ) : (
                  consoleLog.map((line, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }}
                      style={{ color: line.startsWith("!") ? "#f59e0b" : "#22c55e", fontSize: "11px", fontFamily: "'JetBrains Mono', monospace", lineHeight: 1.75 }}>
                      {line}
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
