import { useState, useEffect, useCallback, useMemo } from 'react';
import Editor from '@monaco-editor/react';
import PdfViewer from './PdfViewer';
import MarkdownRenderer from './MarkdownRenderer';
import type { WeekContent } from './content';
import { getAllWeeks } from './content';

// Global Pyodide instance
declare global {
  interface Window {
    loadPyodide: any;
    pyodideInstance: any;
  }
}

type ContentTab = 'lesson' | 'homework' | 'lab' | 'formulas';
type RightTab = 'pdf' | 'editor';

interface WeekMeta {
  id: number;
  title: string;
  category: string;
  slide: string | null;
  hw: string | null;
  hasLab?: boolean;
}

const WEEK_CATEGORIES = [
  'Fundamentals & Signals',
  'Transforms & Frequency',
  'Digital Filter Design',
  'Review & Walkthroughs',
] as const;

const WEEK_META: WeekMeta[] = [
  { id: 1, title: 'Introduction & Basic Concepts', category: 'Fundamentals & Signals', slide: 'dsp01.pdf', hw: 'dsp_homework01.pdf', hasLab: true },
  { id: 2, title: 'LTI Systems & Convolution', category: 'Fundamentals & Signals', slide: 'dsp02.pdf', hw: 'dsp_homework02.pdf', hasLab: true },
  { id: 3, title: 'Fourier Series & Transform', category: 'Fundamentals & Signals', slide: 'dsp03.pdf', hw: 'dsp_homework03.pdf', hasLab: true },
  { id: 4, title: 'Discrete-Time Fourier Transform', category: 'Transforms & Frequency', slide: 'dsp04.pdf', hw: 'dsp_homework04.pdf', hasLab: true },
  { id: 5, title: 'Z-Transform', category: 'Transforms & Frequency', slide: 'dsp05.pdf', hw: 'dsp_homework05.pdf', hasLab: true },
  { id: 6, title: 'Sampling & Reconstruction', category: 'Transforms & Frequency', slide: 'dsp06.pdf', hw: 'dsp_homework06.pdf', hasLab: true },
  { id: 7, title: 'Discrete Fourier Transform', category: 'Transforms & Frequency', slide: 'dsp07.pdf', hw: 'dsp_homework07.pdf', hasLab: true },
  { id: 8, title: 'Fast Fourier Transform', category: 'Transforms & Frequency', slide: 'dsp08.pdf', hw: 'dsp_homework08.pdf', hasLab: true },
  { id: 9, title: 'IIR Filter Design', category: 'Digital Filter Design', slide: 'dsp09.pdf', hw: 'dsp_homework09.pdf', hasLab: true },
  { id: 10, title: 'FIR Filter Design', category: 'Digital Filter Design', slide: 'dsp10.pdf', hw: 'dsp_homework10.pdf', hasLab: true },
  { id: 11, title: 'Filter Structures', category: 'Digital Filter Design', slide: 'dsp11.pdf', hw: 'dsp_homework11.pdf', hasLab: true },
  { id: 12, title: 'Advanced Topics', category: 'Digital Filter Design', slide: 'dsp12.pdf', hw: 'dsp_homework12.pdf', hasLab: true },
  { id: 13, title: 'Review & Comprehensive Summary', category: 'Review & Walkthroughs', slide: 'dsp13.pdf', hw: null, hasLab: false },
  { id: 14, title: 'Final Exam Walkthrough', category: 'Review & Walkthroughs', slide: 'dspexam24d.pdf', hw: null, hasLab: false },
  { id: 15, title: 'Python Coding Walkthrough', category: 'Review & Walkthroughs', slide: null, hw: null, hasLab: true },
  { id: 16, title: 'Extra Exam Solutions', category: 'Review & Walkthroughs', slide: null, hw: null, hasLab: false },
];

const CODE_PRESETS = [
  {
    name: 'Sine Waves + FFT Spectrum',
    code: `import numpy as np
import matplotlib.pyplot as plt

# Generate a compound test signal
fs = 1000  # Sampling frequency in Hz
t = np.arange(0, 0.2, 1/fs)
f1, f2 = 50, 120
x = np.sin(2 * np.pi * f1 * t) + 0.6 * np.sin(2 * np.pi * f2 * t)

# Compute single-sided FFT
N = len(x)
X = np.fft.fft(x)
freqs = np.fft.fftfreq(N, 1/fs)[:N // 2]
magnitude = np.abs(X[:N // 2]) * 2 / N

fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(10, 5))
ax1.plot(t * 1000, x, color='#88c0d0', lw=1.5)
ax1.set_title('Time Domain Signal (50 Hz + 120 Hz)')
ax1.set_xlabel('Time (ms)')
ax1.set_ylabel('Amplitude')
ax1.grid(True, alpha=0.3)

ax2.stem(freqs, magnitude, linefmt='#a3be8c', markerfmt='o', basefmt=' ')
ax2.set_title('Frequency Spectrum (Magnitude)')
ax2.set_xlabel('Frequency (Hz)')
ax2.set_ylabel('Magnitude')
ax2.set_xlim(0, 250)
ax2.grid(True, alpha=0.3)

plt.tight_layout()
plt.show()`,
  },
  {
    name: 'Discrete Convolution (LTI)',
    code: `import numpy as np
import matplotlib.pyplot as plt

# Define input signal x[n] and impulse response h[n]
x = np.array([1, 1, 1, 1, 1])
h = np.array([1, 2, 3, 2, 1])
y = np.convolve(x, h)

fig, axes = plt.subplots(1, 3, figsize=(12, 3.5))

axes[0].stem(np.arange(len(x)), x, linefmt='#88c0d0')
axes[0].set_title('Input x[n] (Pulse)')
axes[0].grid(True, alpha=0.3)

axes[1].stem(np.arange(len(h)), h, linefmt='#81a1c1')
axes[1].set_title('Impulse Response h[n]')
axes[1].grid(True, alpha=0.3)

axes[2].stem(np.arange(len(y)), y, linefmt='#ebcb8b')
axes[2].set_title('Output y[n] = x[n] * h[n]')
axes[2].grid(True, alpha=0.3)

plt.tight_layout()
plt.show()`,
  },
  {
    name: 'Butterworth IIR Filter Response',
    code: `import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# Design a 4th order Butterworth lowpass filter
b, a = signal.butter(4, 0.25, btype='low')
w, h = signal.freqz(b, a)

fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(10, 5))
ax1.plot(w / np.pi, 20 * np.log10(np.maximum(np.abs(h), 1e-5)), color='#88c0d0', lw=1.5)
ax1.set_title('Butterworth Lowpass Filter Frequency Response')
ax1.set_ylabel('Magnitude (dB)')
ax1.grid(True, alpha=0.3)

ax2.plot(w / np.pi, np.angle(h), color='#b48ead', lw=1.5)
ax2.set_xlabel('Normalized Frequency (×π rad/sample)')
ax2.set_ylabel('Phase (rad)')
ax2.grid(True, alpha=0.3)

plt.tight_layout()
plt.show()`,
  },
  {
    name: 'Z-Plane Pole-Zero Plot',
    code: `import numpy as np
import matplotlib.pyplot as plt

# Filter coefficients: H(z) = (1 - 0.5z^-1) / (1 - 0.9e^(j*pi/4)z^-1)(1 - 0.9e^(-j*pi/4)z^-1)
zeros = np.array([0.5])
poles = np.array([0.9 * np.exp(1j * np.pi/4), 0.9 * np.exp(-1j * np.pi/4)])

fig, ax = plt.subplots(figsize=(6, 6))

# Unit circle
theta = np.linspace(0, 2*np.pi, 200)
ax.plot(np.cos(theta), np.sin(theta), '--', color='#4c566a', label='Unit Circle')

# Plot zeros and poles
ax.scatter(np.real(zeros), np.imag(zeros), s=80, facecolors='none', edgecolors='#88c0d0', linewidth=2, label='Zeros (o)')
ax.scatter(np.real(poles), np.imag(poles), s=80, marker='x', color='#bf616a', linewidth=2, label='Poles (x)')

ax.axhline(0, color='#2e3440', lw=1)
ax.axvline(0, color='#2e3440', lw=1)
ax.set_xlim(-1.5, 1.5)
ax.set_ylim(-1.5, 1.5)
ax.set_aspect('equal')
ax.set_title('Z-Plane Pole-Zero Plot')
ax.set_xlabel('Real')
ax.set_ylabel('Imaginary')
ax.legend(loc='upper right')
ax.grid(True, alpha=0.3)

plt.tight_layout()
plt.show()`,
  },
];

const API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.BASE_URL.replace(/\/$/, '');

function App() {
  const [allWeeks, setAllWeeks] = useState<WeekContent[]>([]);
  const [activeWeekId, setActiveWeekId] = useState<number | null>(null);
  const [contentTab, setContentTab] = useState<ContentTab>('lesson');
  const [rightTab, setRightTab] = useState<RightTab>('pdf');
  const [searchQuery, setSearchQuery] = useState('');

  // Accordion state: set of expanded concept indices
  const [expandedConcepts, setExpandedConcepts] = useState<Set<number>>(new Set());

  // PDF Viewer state
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);
  const [activePdfLabel, setActivePdfLabel] = useState('');

  // Code IDE state
  const [code, setCode] = useState(CODE_PRESETS[0].code);
  const [codeOutput, setCodeOutput] = useState('');
  const [codeImages, setCodeImages] = useState<string[]>([]);
  const [codeRunning, setCodeRunning] = useState(false);
  const [pyodideState, setPyodideState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [pyodideLoadingMsg, setPyodideLoadingMsg] = useState('');

  // Resizable pane state
  const [rightPaneWidth, setRightPaneWidth] = useState(520);
  const [isResizing, setIsResizing] = useState(false);
  const [outputHeight, setOutputHeight] = useState(240);
  const [isResizingOutput, setIsResizingOutput] = useState(false);

  const startResizing = useCallback(() => setIsResizing(true), []);
  const stopResizing = useCallback(() => setIsResizing(false), []);
  const startResizingOutput = useCallback(() => setIsResizingOutput(true), []);
  const stopResizingOutput = useCallback(() => setIsResizingOutput(false), []);

  const resize = useCallback(
    (mouseMoveEvent: MouseEvent) => {
      if (isResizing) {
        const newWidth = document.body.clientWidth - mouseMoveEvent.clientX;
        if (newWidth > 320 && newWidth < window.innerWidth - 300) {
          setRightPaneWidth(newWidth);
        }
      }
      if (isResizingOutput) {
        const newHeight = document.body.clientHeight - mouseMoveEvent.clientY;
        if (newHeight > 80 && newHeight < window.innerHeight - 150) {
          setOutputHeight(newHeight);
        }
      }
    },
    [isResizing, isResizingOutput]
  );

  useEffect(() => {
    window.addEventListener('mousemove', resize);
    window.addEventListener('mouseup', stopResizing);
    window.addEventListener('mouseup', stopResizingOutput);
    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
      window.removeEventListener('mouseup', stopResizingOutput);
    };
  }, [resize, stopResizing, stopResizingOutput]);

  useEffect(() => {
    getAllWeeks().then(setAllWeeks).catch(console.error);
  }, []);

  const activeWeek = allWeeks.find(w => w.id === activeWeekId) || null;
  const weekMeta = WEEK_META.find(w => w.id === activeWeekId);

  // Filtered weeks for sidebar
  const filteredWeeks = useMemo(() => {
    if (!searchQuery.trim()) return WEEK_META;
    const q = searchQuery.toLowerCase().trim();
    return WEEK_META.filter(w =>
      w.title.toLowerCase().includes(q) ||
      w.category.toLowerCase().includes(q) ||
      String(w.id).includes(q)
    );
  }, [searchQuery]);

  const selectWeek = (id: number) => {
    setActiveWeekId(id);
    setContentTab('lesson');
    setExpandedConcepts(new Set([0])); // expand first concept by default for convenience
    const meta = WEEK_META.find(w => w.id === id);
    if (meta && meta.slide) {
      setActivePdfUrl(`${API_BASE}/static/slides/${meta.slide}`);
      setActivePdfLabel(`Week ${id} Slides`);
    } else {
      setActivePdfUrl(null);
      setActivePdfLabel('');
    }
  };

  const loadPdf = (type: 'slide' | 'homework') => {
    if (!weekMeta) return;
    if (type === 'slide' && weekMeta.slide) {
      setActivePdfUrl(`${API_BASE}/static/slides/${weekMeta.slide}`);
      setActivePdfLabel(`Week ${weekMeta.id} Slides`);
    } else if (weekMeta.hw) {
      const folder = String(weekMeta.id).padStart(2, '0');
      setActivePdfUrl(`${API_BASE}/static/homework/${folder}/${weekMeta.hw}`);
      setActivePdfLabel(`Homework ${weekMeta.id}`);
    }
    setRightTab('pdf');
  };

  const initPyodide = async () => {
    if (window.pyodideInstance) return window.pyodideInstance;
    setPyodideState('loading');
    setPyodideLoadingMsg('⏳ Initializing Pyodide WASM runtime...');
    try {
      const pyodide = await window.loadPyodide();
      setPyodideLoadingMsg('⏳ Loading NumPy, SciPy, Matplotlib, SymPy...');
      await pyodide.loadPackage(['numpy', 'scipy', 'matplotlib', 'sympy']);
      window.pyodideInstance = pyodide;
      setPyodideState('ready');
      setPyodideLoadingMsg('');
      return pyodide;
    } catch (e) {
      console.error(e);
      setPyodideState('error');
      setPyodideLoadingMsg('❌ Failed to load Pyodide runtime.');
      throw e;
    }
  };

  useEffect(() => {
    // Preload pyodide in the background for instant executions
    initPyodide().catch(() => {});
  }, []);

  const handleCopyToIDE = useCallback((codeText: string) => {
    setCode(codeText);
    setRightTab('editor');
    setCodeOutput('✅ Code copied into workspace! Press Ctrl+Enter or click ▶ Run to execute.');
    setCodeImages([]);
  }, []);

  const handleRunCode = async () => {
    if (codeRunning) return;
    setCodeRunning(true);
    setCodeOutput('⏳ Executing Python via WebAssembly in browser...');
    setCodeImages([]);

    try {
      const pyodide = await initPyodide();

      const setupCode = `
import sys as __sys
import io as __io
import base64 as __base64
import json as __json
import matplotlib as __matplotlib
__matplotlib.use('Agg')
import matplotlib.pyplot as plt

plt.clf()
__sys.stdout = __io.StringIO()
__sys.stderr = __io.StringIO()
`;
      await pyodide.runPythonAsync(setupCode);

      try {
        await pyodide.runPythonAsync(code);
      } catch (err: any) {
        const stderr = await pyodide.runPythonAsync(`__sys.stderr.getvalue()`);
        setCodeOutput(`❌ Runtime Error:\n${err}\n${stderr}`);
        setCodeRunning(false);
        return;
      }

      const captureCode = `
output = __sys.stdout.getvalue()
figures = []
for i in plt.get_fignums():
    fig = plt.figure(i)
    buf = __io.BytesIO()
    fig.savefig(buf, format='png', bbox_inches='tight', dpi=120)
    buf.seek(0)
    figures.append(__base64.b64encode(buf.read()).decode('utf-8'))
    plt.close(fig)
__json.dumps({"output": output, "figures": figures})
`;
      const resultJson = await pyodide.runPythonAsync(captureCode);
      const { output, figures } = JSON.parse(resultJson);

      setCodeOutput(output || '✅ Execution complete (no text output printed).');
      if (figures?.length) setCodeImages(figures);
    } catch (e: any) {
      setCodeOutput(`❌ Execution Error:\n${e}`);
    } finally {
      setCodeRunning(false);
    }
  };

  const toggleConcept = (idx: number) => {
    setExpandedConcepts(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleAllConcepts = () => {
    if (!activeWeek) return;
    if (expandedConcepts.size === activeWeek.concepts.length) {
      setExpandedConcepts(new Set());
    } else {
      setExpandedConcepts(new Set(activeWeek.concepts.map((_, i) => i)));
    }
  };

  const CONTENT_TABS: { key: ContentTab; label: string; accent: string }[] = [
    { key: 'lesson', label: '📖 Lesson', accent: 'bg-nord-frost-1' },
    { key: 'homework', label: '📝 Homework', accent: 'bg-nord-aurora-yellow' },
    { key: 'lab', label: '🧪 Lab Code', accent: 'bg-nord-aurora-green' },
    { key: 'formulas', label: '📐 Formulas', accent: 'bg-nord-aurora-purple' },
  ];

  // Previous and next week helpers
  const currentWeekIndex = WEEK_META.findIndex(w => w.id === activeWeekId);
  const prevWeek = currentWeekIndex > 0 ? WEEK_META[currentWeekIndex - 1] : null;
  const nextWeek = currentWeekIndex >= 0 && currentWeekIndex < WEEK_META.length - 1 ? WEEK_META[currentWeekIndex + 1] : null;

  const renderContent = () => {
    if (!activeWeek) {
      return (
        <div className="flex-1 flex items-center justify-center p-8 sm:p-12 overflow-y-auto">
          <div className="max-w-2xl w-full">
            {/* Hero Header */}
            <div className="text-center mb-10">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-nord-frost-1/20 via-nord-frost-2/20 to-nord-frost-3/20 border border-nord-frost-1/30 text-nord-frost-1 text-2xl font-bold mb-4 shadow-lg">
                Σ
              </div>
              <h2 className="text-3xl font-extrabold text-nord-snow-2 tracking-tight mb-3">
                DSP Mastery Tutor
              </h2>
              <p className="text-sm text-nord-polar-3 leading-relaxed max-w-lg mx-auto">
                Comprehensive Digital Signal Processing curriculum. Step-by-step mathematical derivations, LaTeX formulas with interactive definitions, fully solved homework assignments, and runnable Python simulations.
              </p>
            </div>

            {/* Quick Action Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              <button
                onClick={() => selectWeek(1)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-frost-1/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">🚀</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-frost-1 transition-colors">
                    Start From Week 1
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Intro to discrete signals, sinusoidal frequencies, aliasing, and ADC fundamentals.
                </p>
              </button>

              <button
                onClick={() => selectWeek(5)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-aurora-yellow/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">🔄</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-yellow transition-colors">
                    Z-Transform Deep Dive
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  ROC regions of convergence, transfer functions, pole-zero stability, and inverse transforms.
                </p>
              </button>

              <button
                onClick={() => selectWeek(10)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-aurora-green/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">🎛️</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-green transition-colors">
                    FIR Filter Design
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Linear-phase filters, windowing methods (Hamming, Blackman, Kaiser), and Parks-McClellan.
                </p>
              </button>

              <button
                onClick={() => selectWeek(15)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-aurora-purple/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">🐍</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-purple transition-colors">
                    Python Lab Walkthroughs
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Practical NumPy & SciPy signal processing exercises with in-browser execution.
                </p>
              </button>
            </div>

            {/* Quick Stats Pill */}
            <div className="flex items-center justify-center gap-4 text-[0.72rem] text-nord-polar-3 pt-4 border-t border-nord-border/50">
              <span className="flex items-center gap-1.5">📚 16 Full Modules</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">📄 13 Slide Decks</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">✍️ 12 Homework Sets</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">⚡ Browser IDE</span>
            </div>
          </div>
        </div>
      );
    }

    switch (contentTab) {
      case 'lesson':
        return (
          <div className="p-6 space-y-6">
            <div className="mb-4">
              <MarkdownRenderer content={activeWeek.bigPicture} onCopyToIDE={handleCopyToIDE} />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-nord-border/50">
              <h2 className="text-xs font-bold text-nord-frost-1 uppercase tracking-[0.15em]">
                Core Concepts ({activeWeek.concepts.length})
              </h2>
              <button
                onClick={toggleAllConcepts}
                className="text-[0.68rem] font-semibold text-nord-polar-3 hover:text-nord-frost-1 px-2 py-1 rounded border border-nord-border hover:border-nord-frost-1/30 transition-all"
              >
                {expandedConcepts.size === activeWeek.concepts.length ? 'Collapse All' : 'Expand All'}
              </button>
            </div>

            <div className="space-y-2">
              {activeWeek.concepts.map((concept, idx) => {
                const isExpanded = expandedConcepts.has(idx);
                return (
                  <div key={idx} className="border border-nord-border rounded-xl overflow-hidden shadow-sm">
                    <button
                      onClick={() => toggleConcept(idx)}
                      className={`w-full text-left px-4 py-3 transition-colors flex items-center justify-between group ${
                        isExpanded ? 'bg-nord-elevated text-nord-snow-2' : 'bg-nord-surface hover:bg-nord-elevated/70 text-nord-snow-1'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`text-[0.65rem] font-bold w-5 h-5 flex items-center justify-center rounded transition-colors ${
                          isExpanded ? 'bg-nord-frost-1 text-nord-bg' : 'bg-nord-frost-1/10 text-nord-frost-1'
                        }`}>
                          {idx + 1}
                        </span>
                        <span className="font-semibold text-sm">
                          {concept.name}
                        </span>
                      </div>
                      <svg
                        className={`w-4 h-4 text-nord-polar-3 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isExpanded && (
                      <div className="px-5 py-4 border-t border-nord-border bg-nord-surface/40 animate-slide-up">
                        <MarkdownRenderer content={concept.explanation} onCopyToIDE={handleCopyToIDE} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Nav Bar */}
            <div className="pt-8 border-t border-nord-border flex items-center justify-between text-xs">
              {prevWeek ? (
                <button
                  onClick={() => selectWeek(prevWeek.id)}
                  className="flex items-center gap-2 text-nord-polar-3 hover:text-nord-frost-1 px-3 py-2 rounded-lg border border-nord-border hover:border-nord-frost-1/40 transition-all"
                >
                  <span>←</span>
                  <span className="font-semibold">Week {prevWeek.id}:</span>
                  <span className="truncate max-w-[160px] sm:max-w-[220px]">{prevWeek.title}</span>
                </button>
              ) : <div />}

              {nextWeek ? (
                <button
                  onClick={() => selectWeek(nextWeek.id)}
                  className="flex items-center gap-2 text-nord-polar-3 hover:text-nord-frost-1 px-3 py-2 rounded-lg border border-nord-border hover:border-nord-frost-1/40 transition-all ml-auto"
                >
                  <span className="font-semibold">Week {nextWeek.id}:</span>
                  <span className="truncate max-w-[160px] sm:max-w-[220px]">{nextWeek.title}</span>
                  <span>→</span>
                </button>
              ) : <div />}
            </div>
          </div>
        );

      case 'homework':
        return (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-nord-border">
              <div>
                <h2 className="text-xs font-bold text-nord-aurora-yellow uppercase tracking-[0.15em]">
                  Homework Guide & Detailed Solutions
                </h2>
                <p className="text-xs text-nord-polar-3 mt-0.5">Comprehensive derivations and problem steps</p>
              </div>
              {weekMeta?.hw && (
                <button
                  onClick={() => loadPdf('homework')}
                  className="flex items-center gap-1.5 text-xs font-semibold text-nord-aurora-yellow bg-nord-aurora-yellow/10 hover:bg-nord-aurora-yellow/20 border border-nord-aurora-yellow/30 px-3 py-1.5 rounded-lg transition-all"
                >
                  <span>📄</span>
                  <span>Open Assignment PDF</span>
                </button>
              )}
            </div>
            <MarkdownRenderer content={activeWeek.homeworkGuide} onCopyToIDE={handleCopyToIDE} />
          </div>
        );

      case 'lab':
        return (
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-nord-border">
              <div>
                <h2 className="text-xs font-bold text-nord-aurora-green uppercase tracking-[0.15em]">
                  Lab Code Walkthrough
                </h2>
                <p className="text-xs text-nord-polar-3 mt-0.5">Hands-on algorithms and practical numerical implementations</p>
              </div>
              <button
                onClick={() => setRightTab('editor')}
                className="flex items-center gap-1.5 text-xs font-semibold text-nord-aurora-green bg-nord-aurora-green/10 hover:bg-nord-aurora-green/20 border border-nord-aurora-green/30 px-3 py-1.5 rounded-lg transition-all"
              >
                <span>💻</span>
                <span>Open in Python IDE</span>
              </button>
            </div>
            <MarkdownRenderer content={activeWeek.labWalkthrough} onCopyToIDE={handleCopyToIDE} />
          </div>
        );

      case 'formulas':
        return (
          <div className="p-6 space-y-6">
            <div className="pb-3 border-b border-nord-border">
              <h2 className="text-xs font-bold text-nord-aurora-purple uppercase tracking-[0.15em]">
                Key Formulas — Quick Reference
              </h2>
              <p className="text-xs text-nord-polar-3 mt-0.5">Essential equations, theorems, and mathematical transforms</p>
            </div>
            <MarkdownRenderer content={activeWeek.keyFormulas} onCopyToIDE={handleCopyToIDE} />
          </div>
        );
    }
  };

  return (
    <div
      className="flex h-screen w-full bg-nord-bg text-nord-snow-0 font-sans overflow-hidden"
      style={{ userSelect: (isResizing || isResizingOutput) ? 'none' : 'auto' }}
    >
      {/* ═══ Left: Week Navigator ═══ */}
      <div className="w-64 bg-nord-surface border-r border-nord-border flex flex-col shrink-0">
        {/* Brand Header */}
        <div className="p-3 border-b border-nord-border bg-nord-surface">
          <div 
            onClick={() => setActiveWeekId(null)}
            className="flex items-center gap-2.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-nord-frost-1 to-nord-frost-3 flex items-center justify-center text-xs font-bold text-nord-bg shadow-sm">
              Σ
            </div>
            <div>
              <h1 className="text-sm font-bold text-nord-snow-2 tracking-tight">DSP Mastery</h1>
              <p className="text-[0.58rem] text-nord-polar-3 font-semibold tracking-wider uppercase">Interactive Tutor</p>
            </div>
          </div>

          {/* Quick Search */}
          <div className="mt-3 relative">
            <input
              type="text"
              placeholder="Search weeks, topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-nord-elevated border border-nord-border rounded-lg pl-7 pr-7 py-1.5 text-xs text-nord-snow-1 placeholder-nord-polar-3/60 focus:outline-none focus:border-nord-frost-1 transition-colors"
            />
            <svg
              className="w-3.5 h-3.5 text-nord-polar-3 absolute left-2 top-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1.5 text-xs text-nord-polar-3 hover:text-nord-snow-1"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Weeks List */}
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
          {WEEK_CATEGORIES.map(category => {
            const weeksInCat = filteredWeeks.filter(w => w.category === category);
            if (weeksInCat.length === 0) return null;

            return (
              <div key={category} className="space-y-1">
                <div className="px-2 py-1 text-[0.62rem] font-bold text-nord-polar-3 uppercase tracking-wider">
                  {category}
                </div>
                {weeksInCat.map(meta => {
                  const isActive = activeWeekId === meta.id;
                  return (
                    <button
                      key={meta.id}
                      onClick={() => selectWeek(meta.id)}
                      className={`week-card w-full text-left px-2.5 py-2 rounded-lg transition-all text-xs leading-snug flex items-start gap-2.5 ${
                        isActive
                          ? 'active bg-nord-frost-1/15 text-nord-snow-2 font-medium border border-nord-frost-1/30 shadow-sm'
                          : 'text-nord-snow-0/60 hover:bg-nord-elevated hover:text-nord-snow-0/90'
                      }`}
                    >
                      <span
                        className={`text-[0.62rem] font-bold w-5 h-5 flex items-center justify-center rounded shrink-0 mt-0.5 ${
                          isActive ? 'bg-nord-frost-1 text-nord-bg' : 'bg-nord-polar-0/40 text-nord-polar-3'
                        }`}
                      >
                        {meta.id}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{meta.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {meta.slide && (
                            <span className="text-[0.55rem] text-nord-frost-1/70 bg-nord-frost-1/10 px-1 rounded">
                              Slides
                            </span>
                          )}
                          {meta.hw && (
                            <span className="text-[0.55rem] text-nord-aurora-yellow/70 bg-nord-aurora-yellow/10 px-1 rounded">
                              HW
                            </span>
                          )}
                          {meta.hasLab && (
                            <span className="text-[0.55rem] text-nord-aurora-green/70 bg-nord-aurora-green/10 px-1 rounded">
                              Lab
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* ═══ Middle: Teaching Content ═══ */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-nord-border">
        {/* Top Header Toolbar */}
        <div className="flex items-center justify-between border-b border-nord-border bg-nord-surface px-4 py-2 shrink-0">
          <div className="flex items-center gap-1">
            {CONTENT_TABS.map(tab => {
              const isSelected = contentTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setContentTab(tab.key);
                    if (tab.key === 'lesson' && expandedConcepts.size === 0) {
                      setExpandedConcepts(new Set([0]));
                    }
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
                    isSelected
                      ? 'text-nord-snow-2 bg-nord-elevated border border-nord-border'
                      : 'text-nord-polar-3 hover:text-nord-snow-0 hover:bg-nord-polar-0/20'
                  }`}
                >
                  {tab.label}
                  {isSelected && (
                    <div className={`absolute -bottom-2 left-2 right-2 h-0.5 ${tab.accent} rounded-full`} />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick PDF buttons */}
          {weekMeta && (
            <div className="flex items-center gap-1.5">
              {weekMeta.slide && (
                <button
                  onClick={() => loadPdf('slide')}
                  className="text-[0.68rem] font-semibold text-nord-frost-1 bg-nord-frost-1/10 hover:bg-nord-frost-1/20 border border-nord-frost-1/25 px-2.5 py-1 rounded-md transition-all flex items-center gap-1"
                >
                  <span>📖</span>
                  <span>Slides</span>
                </button>
              )}
              {weekMeta.hw && (
                <button
                  onClick={() => loadPdf('homework')}
                  className="text-[0.68rem] font-semibold text-nord-aurora-yellow bg-nord-aurora-yellow/10 hover:bg-nord-aurora-yellow/20 border border-nord-aurora-yellow/25 px-2.5 py-1 rounded-md transition-all flex items-center gap-1"
                >
                  <span>📝</span>
                  <span>HW PDF</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto">{renderContent()}</div>
      </div>

      {/* ═══ Vertical Resizer Handle ═══ */}
      <div
        className={`w-1.5 hover:bg-nord-frost-1 cursor-col-resize shrink-0 z-10 transition-colors flex items-center justify-center ${
          isResizing ? 'bg-nord-frost-1' : 'bg-nord-border'
        }`}
        onMouseDown={startResizing}
        title="Drag to resize workspace"
      />

      {/* ═══ Right: PDF + Python Code IDE ═══ */}
      <div
        className="flex flex-col bg-nord-bg shrink-0"
        style={{ width: `${rightPaneWidth}px` }}
      >
        {/* Right Pane Header */}
        <div className="flex items-center justify-between border-b border-nord-border bg-nord-surface px-2 py-1.5 shrink-0">
          <div className="flex gap-1">
            {([
              { key: 'pdf' as RightTab, label: '📄 PDF Viewer' },
              { key: 'editor' as RightTab, label: '💻 Python IDE' },
            ]).map(tab => (
              <button
                key={tab.key}
                onClick={() => setRightTab(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  rightTab === tab.key
                    ? 'text-nord-snow-2 bg-nord-elevated border border-nord-border'
                    : 'text-nord-polar-3 hover:text-nord-snow-0 hover:bg-nord-polar-0/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {rightTab === 'pdf' && activePdfLabel && (
            <span className="text-[0.65rem] text-nord-polar-3 truncate max-w-[200px] font-medium pr-2">
              {activePdfLabel}
            </span>
          )}

          {rightTab === 'editor' && (
            <div className="flex items-center gap-2 pr-1">
              <span className={`text-[0.62rem] font-semibold px-2 py-0.5 rounded ${
                pyodideState === 'ready' ? 'text-nord-aurora-green bg-nord-aurora-green/10' :
                pyodideState === 'loading' ? 'text-nord-aurora-yellow bg-nord-aurora-yellow/10' :
                'text-nord-polar-3 bg-nord-polar-0/30'
              }`}>
                {pyodideState === 'ready' ? '🟢 Pyodide Ready' :
                 pyodideState === 'loading' ? '⏳ Loading WASM...' :
                 pyodideState === 'error' ? '❌ Pyodide Error' : 'Python 3.12'}
              </span>
            </div>
          )}
        </div>

        {/* Right Pane Body */}
        <div className="flex-1 overflow-hidden relative">
          {rightTab === 'pdf' && (
            <div className="absolute inset-0 bg-nord-bg">
              <PdfViewer pdfUrl={activePdfUrl} />
            </div>
          )}

          {rightTab === 'editor' && (
            <div className="absolute inset-0 flex flex-col">
              {/* Presets Toolbar */}
              <div className="flex items-center justify-between px-3 py-1.5 bg-nord-surface/80 border-b border-nord-border text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[0.65rem] font-bold text-nord-polar-3 uppercase tracking-wider">Template:</span>
                  <select
                    onChange={(e) => {
                      const selected = CODE_PRESETS.find(p => p.name === e.target.value);
                      if (selected) setCode(selected.code);
                    }}
                    className="bg-nord-elevated border border-nord-border text-nord-snow-1 text-[0.7rem] rounded px-2 py-0.5 focus:outline-none focus:border-nord-frost-1"
                  >
                    {CODE_PRESETS.map(p => (
                      <option key={p.name} value={p.name}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <span className="text-[0.62rem] text-nord-polar-3">Ctrl+Enter to Run</span>
              </div>

              {/* Monaco Code Editor */}
              <div className="flex-1 min-h-0">
                <Editor
                  height="100%"
                  defaultLanguage="python"
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    padding: { top: 12 },
                    lineHeight: 22,
                    renderLineHighlight: 'gutter',
                    scrollBeyondLastLine: false,
                  }}
                  onMount={(editor) => {
                    editor.addAction({
                      id: 'run-code',
                      label: 'Run Code',
                      keybindings: [2048 | 3], // Ctrl+Enter
                      run: () => handleRunCode(),
                    });
                  }}
                />
              </div>

              {/* Horizontal Resizer between Editor and Output */}
              <div
                className={`h-1.5 hover:bg-nord-frost-1 cursor-row-resize shrink-0 z-10 transition-colors ${
                  isResizingOutput ? 'bg-nord-frost-1' : 'bg-nord-border'
                }`}
                onMouseDown={startResizingOutput}
                title="Drag to resize terminal output"
              />

              {/* Terminal Output */}
              <div
                className="border-t border-nord-border bg-nord-bg flex flex-col shrink-0"
                style={{ height: `${outputHeight}px` }}
              >
                <div className="flex justify-between items-center px-3 py-1.5 bg-nord-surface border-b border-nord-border">
                  <div className="flex items-center gap-2">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 rounded-full bg-nord-aurora-red/60" />
                      <div className="w-2 h-2 rounded-full bg-nord-aurora-yellow/60" />
                      <div className="w-2 h-2 rounded-full bg-nord-aurora-green/60" />
                    </div>
                    <span className="text-[0.65rem] font-semibold uppercase tracking-wider text-nord-polar-3">
                      Output & Plots
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => { setCodeOutput(''); setCodeImages([]); }}
                      className="text-[0.65rem] font-semibold text-nord-polar-3 hover:text-nord-snow-1 px-2 py-0.5 rounded hover:bg-nord-polar-0/30 transition-colors"
                      title="Clear terminal output"
                    >
                      Clear
                    </button>
                    <button
                      onClick={handleRunCode}
                      disabled={codeRunning}
                      className="btn-glow bg-nord-aurora-green/20 hover:bg-nord-aurora-green/30 text-nord-aurora-green px-3 py-1 rounded text-xs font-bold border border-nord-aurora-green/30 transition-all disabled:opacity-50 flex items-center gap-1.5"
                    >
                      {codeRunning ? '⏳ Running...' : '▶ Run Code'}
                    </button>
                  </div>
                </div>

                <div className="flex-1 p-3 overflow-auto font-mono text-xs whitespace-pre-wrap text-nord-snow-0/90">
                  {pyodideLoadingMsg && (
                    <div className="text-nord-aurora-yellow mb-2 text-xs flex items-center gap-1.5">
                      <div className="w-3 h-3 border-2 border-nord-aurora-yellow/30 border-t-nord-aurora-yellow rounded-full animate-spin" />
                      <span>{pyodideLoadingMsg}</span>
                    </div>
                  )}
                  {codeOutput || (
                    <span className="text-nord-polar-3 italic">
                      Click ▶ Run Code or press Ctrl+Enter to execute. Graphs and outputs will appear here.
                    </span>
                  )}
                  {codeImages.map((img, i) => (
                    <div key={i} className="mt-3 rounded-xl overflow-hidden border border-nord-border bg-white p-2 shadow-lg">
                      <img src={`data:image/png;base64,${img}`} alt={`Plot ${i + 1}`} className="max-w-full mx-auto" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
