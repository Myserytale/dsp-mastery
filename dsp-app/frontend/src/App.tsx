import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import type { CSSProperties } from 'react';
import type { WeekContent } from './content';
import { getAllWeeks } from './content';

const Editor = lazy(() => import('@monaco-editor/react'));
const PdfViewer = lazy(() => import('./PdfViewer'));
const MarkdownRenderer = lazy(() => import('./MarkdownRenderer'));

// Typed Pyodide WASM interface
interface PyodideInterface {
  loadPackage: (packages: string | string[]) => Promise<void>;
  runPythonAsync: (code: string) => Promise<unknown>;
}

declare global {
  interface Window {
    loadPyodide?: () => Promise<PyodideInterface>;
    pyodideInstance?: PyodideInterface;
    pyodideBootstrapped?: boolean;
  }
}

type ContentTab = 'lesson' | 'homework' | 'lab' | 'formulas';
type RightTab = 'pdf' | 'editor';

const WEEK_CATEGORIES = [
  'Signals, Systems & Fourier',
  'DFT, FFT & Spectral Analysis',
  'Laplace, Z-Transform & Filters',
  'Advanced Analysis & Exam Prep',
] as const;

type WeekCategory = (typeof WEEK_CATEGORIES)[number];

interface WeekMeta {
  id: number;
  title: string;
  category: WeekCategory;
  slide: string | null;
  hw: string | null;
  lab: string | null;
  hasLab: boolean;
}

const WEEK_META: WeekMeta[] = [
  { id: 1, title: 'Introduction & Basic Concepts', category: 'Signals, Systems & Fourier', slide: 'dsp01.pdf', hw: 'dsp_homework01.pdf', lab: 'lab01.pdf', hasLab: true },
  { id: 2, title: 'LTI Systems & Convolution', category: 'Signals, Systems & Fourier', slide: 'dsp02.pdf', hw: 'dsp_homework02.pdf', lab: 'lab02.pdf', hasLab: true },
  { id: 3, title: 'Fourier Series & Fourier Transform', category: 'Signals, Systems & Fourier', slide: 'dsp03.pdf', hw: 'dsp_homework03.pdf', lab: 'lab03.pdf', hasLab: true },
  { id: 4, title: 'FT Symmetries, Sampling & Aliasing', category: 'Signals, Systems & Fourier', slide: 'dsp04.pdf', hw: 'dsp_homework04.pdf', lab: 'lab04.pdf', hasLab: true },
  { id: 5, title: 'Reconstruction & Discrete Fourier Transform', category: 'DFT, FFT & Spectral Analysis', slide: 'dsp05.pdf', hw: 'dsp_homework05.pdf', lab: 'lab05.pdf', hasLab: true },
  { id: 6, title: 'Fast Fourier Transform & Windowing', category: 'DFT, FFT & Spectral Analysis', slide: 'dsp06.pdf', hw: 'dsp_homework06.pdf', lab: 'lab06.pdf', hasLab: true },
  { id: 7, title: 'Spectral Estimation & Laplace Transform', category: 'DFT, FFT & Spectral Analysis', slide: 'dsp07.pdf', hw: 'dsp_homework07.pdf', lab: 'lab07.pdf', hasLab: true },
  { id: 8, title: 'Laplace Poles, Bode Plots & Z-Transform', category: 'Laplace, Z-Transform & Filters', slide: 'dsp08.pdf', hw: 'dsp_homework08.pdf', lab: 'lab08.pdf', hasLab: true },
  { id: 9, title: 'Z-Plane Transfer Functions & Stability', category: 'Laplace, Z-Transform & Filters', slide: 'dsp09.pdf', hw: 'dsp_homework09.pdf', lab: 'lab09.pdf', hasLab: true },
  { id: 10, title: 'IIR Filter Design & Discretization', category: 'Laplace, Z-Transform & Filters', slide: 'dsp10.pdf', hw: 'dsp_homework10.pdf', lab: 'lab10.pdf', hasLab: true },
  { id: 11, title: 'Classical IIR, Notch & FIR Foundations', category: 'Laplace, Z-Transform & Filters', slide: 'dsp11.pdf', hw: 'dsp_homework11.pdf', lab: 'lab11.pdf', hasLab: true },
  { id: 12, title: 'FIR Window Design, STFT & Wavelets', category: 'Laplace, Z-Transform & Filters', slide: 'dsp12.pdf', hw: 'dsp_homework12.pdf', lab: 'lab12.pdf', hasLab: true },
  { id: 13, title: 'Colored Noise, Nonlinear Dynamics & Review', category: 'Advanced Analysis & Exam Prep', slide: 'dsp13.pdf', hw: null, lab: 'lab13.pdf', hasLab: true },
  { id: 14, title: 'Final Exam Walkthrough (2024)', category: 'Advanced Analysis & Exam Prep', slide: 'dspexam24d.pdf', hw: null, lab: null, hasLab: true },
  { id: 15, title: 'Python Coding Walkthrough', category: 'Advanced Analysis & Exam Prep', slide: null, hw: null, lab: null, hasLab: true },
  { id: 16, title: 'Extra Exam Solutions', category: 'Advanced Analysis & Exam Prep', slide: null, hw: null, lab: null, hasLab: true },
];

const COMPLETED_WEEKS_STORAGE_KEY = 'dsp-mastery-completed-weeks';
const VALID_CONTENT_TABS: ReadonlySet<ContentTab> = new Set(['lesson', 'homework', 'lab', 'formulas']);

const API_BASE = import.meta.env.VITE_API_BASE || import.meta.env.BASE_URL.replace(/\/$/, '');

const PYODIDE_PREAMBLE = `
import os as __os
import warnings as __warnings
import numpy as np
import matplotlib as __matplotlib
__matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy import signal
from scipy.io import wavfile as __wavfile

__warnings.filterwarnings('ignore', message='.*FigureCanvasAgg is non-interactive.*')

# Pre-bind safe notebook helpers without overriding Python builtins (sum, min, max, abs, all, any)
from numpy import (
    arange, linspace, pi, sqrt, exp, sin, cos, tan, log10, arctan,
)
from matplotlib.pyplot import (
    plot, stem, semilogy, loglog, yscale, xscale,
    xlabel, ylabel, title, grid, legend, figure, subplot,
    xlim, ylim, psd, show,
)

# Write synthetic fallback files into CWD so lab/exam snippets run cleanly in-browser
if not __os.path.exists('eeg.bin') or not __os.path.exists('data.bin'):
    __rng = np.random.default_rng(42)
    __fs_eeg = 500.0
    __t_eeg = np.arange(0, 10.0, 1.0 / __fs_eeg)
    __spindle_env = np.exp(-0.5 * ((__t_eeg - 4.5) / 0.45) ** 2)
    __eeg_sig = (
        0.9 * np.sin(2 * np.pi * 10.0 * __t_eeg)                    # 10 Hz alpha
        + 1.1 * __spindle_env * np.sin(2 * np.pi * 14.0 * __t_eeg)  # 14 Hz spindle burst
        + 0.45 * np.sin(2 * np.pi * 20.0 * __t_eeg)                 # 20 Hz beta
        + 1.6 * np.sin(2 * np.pi * 50.0 * __t_eeg)                  # 50 Hz powerline hum
        + 0.2 * __rng.standard_normal(len(__t_eeg))                 # broadband noise
    ).astype(np.float32)
    if not __os.path.exists('eeg.bin'):
        __eeg_sig.tofile('eeg.bin')
    if not __os.path.exists('data.bin'):
        __eeg_sig.tofile('data.bin')

if not __os.path.exists('02. School Boy-9.wav'):
    __rng_wav = np.random.default_rng(7)
    __fs_wav = 44100
    __t_wav = np.arange(0, 2.0, 1.0 / __fs_wav)
    __env = 0.6 + 0.4 * np.sin(2 * np.pi * 2.0 * __t_wav)
    __left = __env * (
        0.45 * np.sin(2 * np.pi * 220.0 * __t_wav)
        + 0.25 * np.sin(2 * np.pi * 440.0 * __t_wav)
        + 0.15 * np.sin(2 * np.pi * 880.0 * __t_wav)
    ) + 0.05 * __rng_wav.standard_normal(len(__t_wav))
    __right = __env * (
        0.40 * np.sin(2 * np.pi * 220.0 * __t_wav + 0.3)
        + 0.30 * np.sin(2 * np.pi * 330.0 * __t_wav)
        + 0.15 * np.sin(2 * np.pi * 660.0 * __t_wav)
    ) + 0.05 * __rng_wav.standard_normal(len(__t_wav))
    __stereo = np.column_stack([
        np.clip(__left * 24000.0, -32767, 32767),
        np.clip(__right * 24000.0, -32767, 32767),
    ]).astype(np.int16)
    __wavfile.write('02. School Boy-9.wav', __fs_wav, __stereo)
`;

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

let pyodideInitPromise: Promise<PyodideInterface> | null = null;

function waitForLoadPyodide(timeoutMs = 15000): Promise<() => Promise<PyodideInterface>> {
  if (typeof window.loadPyodide === 'function') {
    return Promise.resolve(window.loadPyodide);
  }
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const interval = window.setInterval(() => {
      if (typeof window.loadPyodide === 'function') {
        window.clearInterval(interval);
        resolve(window.loadPyodide);
      } else if (Date.now() - start >= timeoutMs) {
        window.clearInterval(interval);
        reject(new Error('Pyodide loader script did not finish loading in time.'));
      }
    }, 150);
  });
}

function parseHash(hash: string): { weekId: number | null; tab: ContentTab } {
  const match = hash.match(/^#week-(\d+)(?:\/([a-z]+))?$/i);
  if (!match) return { weekId: null, tab: 'lesson' };
  const id = Number.parseInt(match[1], 10);
  if (!WEEK_META.some(w => w.id === id)) {
    return { weekId: null, tab: 'lesson' };
  }
  const candidate = (match[2] || 'lesson').toLowerCase() as ContentTab;
  const tab: ContentTab = VALID_CONTENT_TABS.has(candidate) ? candidate : 'lesson';
  return { weekId: id, tab };
}

function getDefaultPdfForWeek(id: number | null): { url: string | null; label: string } {
  if (id === null) return { url: null, label: '' };
  const meta = WEEK_META.find(w => w.id === id);
  if (meta?.slide) {
    return {
      url: `${API_BASE}/static/slides/${meta.slide}`,
      label: meta.id === 14 ? 'Final Exam 2024 PDF' : `Week ${id} Slides`,
    };
  }
  return { url: null, label: '' };
}

function loadCompletedWeeks(): Set<number> {
  try {
    const raw = window.localStorage.getItem(COMPLETED_WEEKS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    const validIds = new Set(WEEK_META.map(w => w.id));
    return new Set(parsed.filter((v): v is number => typeof v === 'number' && validIds.has(v)));
  } catch {
    return new Set();
  }
}

function PaneLoader({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[160px] gap-3 p-6 text-center bg-nord-bg/60">
      <div className="w-7 h-7 border-2 border-nord-frost-1/30 border-t-nord-frost-1 rounded-full animate-spin" />
      <span className="text-xs font-medium text-nord-polar-3">{message}</span>
    </div>
  );
}

function App() {
  const [allWeeks, setAllWeeks] = useState<WeekContent[]>([]);
  const [activeWeekId, setActiveWeekId] = useState<number | null>(() => parseHash(window.location.hash).weekId);
  const [contentTab, setContentTab] = useState<ContentTab>(() => parseHash(window.location.hash).tab);
  const [rightTab, setRightTab] = useState<RightTab>('pdf');
  const [searchQuery, setSearchQuery] = useState('');

  // Responsive collapsible panes
  const [leftSidebarOpen, setLeftSidebarOpen] = useState<boolean>(() => window.innerWidth >= 768);
  const [rightPaneOpen, setRightPaneOpen] = useState<boolean>(() => window.innerWidth >= 1100);

  // Study progress tracking
  const [completedWeeks, setCompletedWeeks] = useState<Set<number>>(() => loadCompletedWeeks());

  // Accordion state: set of expanded concept indices
  const [expandedConcepts, setExpandedConcepts] = useState<Set<number>>(() => new Set([0]));

  // PDF Viewer state
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(
    () => getDefaultPdfForWeek(parseHash(window.location.hash).weekId).url
  );
  const [activePdfLabel, setActivePdfLabel] = useState<string>(
    () => getDefaultPdfForWeek(parseHash(window.location.hash).weekId).label
  );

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

  // DOM & mutable refs
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<string>(code);
  const codeRunningRef = useRef<boolean>(false);
  const runCodeRef = useRef<(overrideCode?: string) => void>(() => {});

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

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

  // Persist completed weeks to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(
        COMPLETED_WEEKS_STORAGE_KEY,
        JSON.stringify(Array.from(completedWeeks).sort((a, b) => a - b))
      );
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [completedWeeks]);

  // Sync URL hash via replaceState
  useEffect(() => {
    const targetHash = activeWeekId !== null ? `#week-${activeWeekId}/${contentTab}` : '';
    if (window.location.hash !== targetHash) {
      const nextUrl = `${window.location.pathname}${window.location.search}${targetHash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [activeWeekId, contentTab]);

  // Listen to external hashchange events
  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseHash(window.location.hash);
      setActiveWeekId(parsed.weekId);
      setContentTab(parsed.tab);
      if (parsed.weekId !== null) {
        setExpandedConcepts(new Set([0]));
      }
      const pdf = getDefaultPdfForWeek(parsed.weekId);
      setActivePdfUrl(pdf.url);
      setActivePdfLabel(pdf.label);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Scroll content pane to top on week or tab navigation
  useEffect(() => {
    if (contentScrollRef.current) {
      contentScrollRef.current.scrollTop = 0;
    }
  }, [activeWeekId, contentTab]);

  // Global search keyboard shortcut: Ctrl+K / Cmd+K or '/' outside editable elements
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      const target = e.target as HTMLElement | null;
      const isEditable =
        !target ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable ||
        Boolean(target.closest('.monaco-editor'));
      const isSlash = e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !isEditable;

      if (isCtrlK || isSlash) {
        e.preventDefault();
        setLeftSidebarOpen(true);
        window.requestAnimationFrame(() => {
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const weeksById = useMemo(() => {
    const map = new Map<number, WeekContent>();
    for (const w of allWeeks) {
      map.set(w.id, w);
    }
    return map;
  }, [allWeeks]);

  const activeWeek = activeWeekId !== null ? weeksById.get(activeWeekId) || null : null;
  const weekMeta = WEEK_META.find(w => w.id === activeWeekId);

  // Full-text search across WEEK_META and loaded WeekContent sections
  const { filteredWeeks, contentMatchesByWeek } = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const matchMap = new Map<number, string[]>();
    if (!q) {
      return { filteredWeeks: WEEK_META, contentMatchesByWeek: matchMap };
    }

    const matched: WeekMeta[] = [];
    for (const meta of WEEK_META) {
      const metaMatch =
        meta.title.toLowerCase().includes(q) ||
        meta.category.toLowerCase().includes(q) ||
        `week ${meta.id}`.includes(q) ||
        String(meta.id).includes(q);

      const content = weeksById.get(meta.id);
      const matchedSections: string[] = [];

      if (content) {
        const conceptMatch = content.concepts.some(
          c => c.name.toLowerCase().includes(q) || c.explanation.toLowerCase().includes(q)
        );
        if (conceptMatch) matchedSections.push('Concepts');
        if (content.bigPicture.toLowerCase().includes(q)) matchedSections.push('Overview');
        if (content.homeworkGuide.toLowerCase().includes(q)) matchedSections.push('Homework');
        if (content.labWalkthrough.toLowerCase().includes(q)) matchedSections.push('Lab');
        if (content.keyFormulas.toLowerCase().includes(q)) matchedSections.push('Formulas');
      }

      if (metaMatch || matchedSections.length > 0) {
        matched.push(meta);
        if (matchedSections.length > 0) {
          matchMap.set(meta.id, matchedSections);
        }
      }
    }
    return { filteredWeeks: matched, contentMatchesByWeek: matchMap };
  }, [searchQuery, weeksById]);

  const selectWeek = useCallback((id: number, targetTab: ContentTab = 'lesson') => {
    setActiveWeekId(id);
    setContentTab(targetTab);
    setExpandedConcepts(new Set([0]));
    const pdf = getDefaultPdfForWeek(id);
    setActivePdfUrl(pdf.url);
    setActivePdfLabel(pdf.label);
    if (window.innerWidth < 768) {
      setLeftSidebarOpen(false);
    }
  }, []);

  const loadPdf = useCallback(
    (type: 'slide' | 'homework' | 'lab') => {
      if (!weekMeta) return;
      const folder = String(weekMeta.id).padStart(2, '0');
      if (type === 'slide' && weekMeta.slide) {
        setActivePdfUrl(`${API_BASE}/static/slides/${weekMeta.slide}`);
        setActivePdfLabel(weekMeta.id === 14 ? 'Final Exam 2024 PDF' : `Week ${weekMeta.id} Slides`);
      } else if (type === 'homework' && weekMeta.hw) {
        setActivePdfUrl(`${API_BASE}/static/homework/${folder}/${weekMeta.hw}`);
        setActivePdfLabel(`Homework ${weekMeta.id}`);
      } else if (type === 'lab' && weekMeta.lab) {
        setActivePdfUrl(`${API_BASE}/static/labs/${folder}/${weekMeta.lab}`);
        setActivePdfLabel(`Lab ${weekMeta.id}`);
      } else {
        return;
      }
      setRightTab('pdf');
      setRightPaneOpen(true);
    },
    [weekMeta]
  );

  const toggleWeekCompleted = useCallback((id: number) => {
    setCompletedWeeks(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const initPyodide = useCallback(async (): Promise<PyodideInterface> => {
    if (window.pyodideInstance && window.pyodideBootstrapped) {
      setPyodideState('ready');
      return window.pyodideInstance;
    }
    if (pyodideInitPromise) {
      return pyodideInitPromise;
    }

    setPyodideState('loading');
    setPyodideLoadingMsg('⏳ Initializing Pyodide WASM runtime...');

    pyodideInitPromise = (async () => {
      try {
        const loader = await waitForLoadPyodide();
        const pyodide = window.pyodideInstance ?? (await loader());
        window.pyodideInstance = pyodide;

        setPyodideLoadingMsg('⏳ Loading NumPy, SciPy, Matplotlib, SymPy...');
        await pyodide.loadPackage(['numpy', 'scipy', 'matplotlib', 'sympy']);

        if (!window.pyodideBootstrapped) {
          setPyodideLoadingMsg('⏳ Preparing DSP notebook helpers & sample datasets...');
          await pyodide.runPythonAsync(PYODIDE_PREAMBLE);
          window.pyodideBootstrapped = true;
        }

        setPyodideState('ready');
        setPyodideLoadingMsg('');
        return pyodide;
      } catch (err: unknown) {
        console.error(err);
        pyodideInitPromise = null;
        setPyodideState('error');
        setPyodideLoadingMsg('❌ Failed to load Pyodide runtime.');
        throw err;
      }
    })();

    return pyodideInitPromise;
  }, []);

  // Defer background Pyodide preloading so initial page load & parsing stay fast
  useEffect(() => {
    const timer = window.setTimeout(() => {
      initPyodide().catch(() => {});
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [initPyodide]);

  const handleCopyToIDE = useCallback((codeText: string) => {
    setCode(codeText);
    setRightTab('editor');
    setRightPaneOpen(true);
    setCodeOutput('✅ Code copied into workspace! Press Ctrl+Enter or click ▶ Run to execute.');
    setCodeImages([]);
  }, []);

  const handleRunCode = useCallback(
    async (overrideCode?: string) => {
      if (codeRunningRef.current) return;
      const sourceToRun = typeof overrideCode === 'string' ? overrideCode : codeRef.current;

      codeRunningRef.current = true;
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

plt.close('all')
__sys.stdout = __io.StringIO()
__sys.stderr = __io.StringIO()
`;
        await pyodide.runPythonAsync(setupCode);

        try {
          await pyodide.runPythonAsync(sourceToRun);
        } catch (err: unknown) {
          const stderrRaw = await pyodide.runPythonAsync('__sys.stderr.getvalue()');
          const stderr = typeof stderrRaw === 'string' ? stderrRaw : '';
          await pyodide.runPythonAsync("plt.close('all')").catch(() => {});
          const errMessage = err instanceof Error ? err.message : String(err);
          setCodeOutput(`❌ Runtime Error:\n${errMessage}${stderr ? `\n${stderr}` : ''}`);
          return;
        }

        const captureCode = `
__output = __sys.stdout.getvalue()
__figures = []
for __fig_num in plt.get_fignums():
    __fig = plt.figure(__fig_num)
    __buf = __io.BytesIO()
    __fig.savefig(__buf, format='png', bbox_inches='tight', dpi=120)
    __buf.seek(0)
    __figures.append(__base64.b64encode(__buf.read()).decode('utf-8'))
    plt.close(__fig)
__json.dumps({"output": __output, "figures": __figures})
`;
        const resultRaw = await pyodide.runPythonAsync(captureCode);
        const resultStr = typeof resultRaw === 'string' ? resultRaw : '{"output":"","figures":[]}';
        const parsed = JSON.parse(resultStr) as { output?: string; figures?: string[] };

        setCodeOutput(parsed.output || '✅ Execution complete (no text output printed).');
        if (parsed.figures?.length) setCodeImages(parsed.figures);
      } catch (err: unknown) {
        const errMessage = err instanceof Error ? err.message : String(err);
        setCodeOutput(`❌ Execution Error:\n${errMessage}`);
      } finally {
        codeRunningRef.current = false;
        setCodeRunning(false);
      }
    },
    [initPyodide]
  );

  // Keep runCodeRef synchronized so Monaco's Ctrl+Enter action never calls a stale closure
  useEffect(() => {
    runCodeRef.current = (overrideCode?: string) => {
      void handleRunCode(overrideCode);
    };
  }, [handleRunCode]);

  const handleRunInIDE = useCallback(
    (codeText: string) => {
      setCode(codeText);
      codeRef.current = codeText;
      setRightTab('editor');
      setRightPaneOpen(true);
      void handleRunCode(codeText);
    },
    [handleRunCode]
  );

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
  const isCurrentWeekCompleted = activeWeekId !== null && completedWeeks.has(activeWeekId);
  const matchedPresetName = CODE_PRESETS.find(p => p.code === code)?.name ?? '';

  const renderContent = () => {
    if (activeWeekId === null) {
      return (
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12 overflow-y-auto">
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
                Comprehensive Digital Signal Processing curriculum (FME3206 / MLE5178). Step-by-step mathematical derivations, LaTeX formulas with interactive definitions, fully solved homework assignments, and runnable Python simulations.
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
                    Signals &amp; Systems Fundamentals
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Week 1 — Continuous &amp; discrete signals, energy/power classifications, and system properties.
                </p>
              </button>

              <button
                onClick={() => selectWeek(6)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-aurora-yellow/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">⚡</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-yellow transition-colors">
                    Cooley-Tukey FFT &amp; Windowing
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Week 6 — Radix-2 FFT butterfly decomposition, spectral leakage, zero-padding, and Hann/Hamming windows.
                </p>
              </button>

              <button
                onClick={() => selectWeek(10)}
                className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/40 border border-nord-border hover:border-nord-aurora-green/50 transition-all group"
              >
                <div className="flex items-center gap-2.5 mb-1.5">
                  <span className="text-lg">🎛️</span>
                  <h4 className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-green transition-colors">
                    IIR &amp; Bilinear Filter Design
                  </h4>
                </div>
                <p className="text-xs text-nord-polar-3">
                  Week 10 — Analog-to-digital mapping, backward difference, impulse invariance, and bilinear pre-warping.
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
                  Week 15 — Practical NumPy &amp; SciPy signal processing exercises with in-browser execution.
                </p>
              </button>
            </div>

            {/* Quick Stats Pill */}
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[0.72rem] text-nord-polar-3 pt-4 border-t border-nord-border/50">
              <span className="flex items-center gap-1.5">📚 16 Full Modules</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">📄 14 Slide &amp; Exam PDFs</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">✍️ 12 Homework Sets</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">🧪 13 Lab PDFs</span>
              <span>•</span>
              <span className="flex items-center gap-1.5">⚡ Browser IDE</span>
            </div>
          </div>
        </div>
      );
    }

    if (!activeWeek) {
      return <PaneLoader message={`Loading Week ${activeWeekId}...`} />;
    }

    const weekBanner = (
      <div className="px-6 pt-5 pb-3 border-b border-nord-border/60 bg-nord-surface/40 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[0.65rem] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-nord-frost-1/15 text-nord-frost-1 border border-nord-frost-1/25">
              Week {activeWeek.id}
            </span>
            {weekMeta && (
              <span className="text-[0.68rem] text-nord-polar-3 font-medium truncate">
                {weekMeta.category}
              </span>
            )}
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-nord-snow-2 tracking-tight truncate">
            {activeWeek.title}
          </h1>
        </div>
        <button
          onClick={() => toggleWeekCompleted(activeWeek.id)}
          className={`shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
            isCurrentWeekCompleted
              ? 'bg-nord-aurora-green/15 text-nord-aurora-green border-nord-aurora-green/40 hover:bg-nord-aurora-green/25'
              : 'bg-nord-elevated text-nord-snow-0/80 border-nord-border hover:border-nord-aurora-green/40 hover:text-nord-aurora-green'
          }`}
          title={isCurrentWeekCompleted ? 'Mark module as incomplete' : 'Mark module as completed'}
        >
          <span>✓</span>
          <span>{isCurrentWeekCompleted ? 'Completed' : 'Mark Complete'}</span>
        </button>
      </div>
    );

    const tabBody = (() => {
      switch (contentTab) {
        case 'lesson':
          return (
            <div className="p-6 space-y-6">
              <div className="mb-4">
                <MarkdownRenderer
                  content={activeWeek.bigPicture}
                  onCopyToIDE={handleCopyToIDE}
                  onRunInIDE={handleRunInIDE}
                />
              </div>

              {activeWeek.concepts.length === 0 ? (
                <div className="pt-4 border-t border-nord-border/50 space-y-3">
                  <h2 className="text-xs font-bold text-nord-frost-1 uppercase tracking-[0.15em]">
                    Exam Sections &amp; Resources
                  </h2>
                  <div className={`grid grid-cols-1 ${weekMeta?.slide ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                    <button
                      onClick={() => setContentTab('homework')}
                      className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/50 border border-nord-border hover:border-nord-aurora-yellow/50 transition-all group"
                    >
                      <div className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-yellow transition-colors mb-1">
                        📝 Theoretical &amp; Analytical Solutions
                      </div>
                      <p className="text-xs text-nord-polar-3 leading-relaxed">
                        Open full theory answers, step-by-step proofs, and analytical derivations.
                      </p>
                    </button>

                    <button
                      onClick={() => setContentTab('lab')}
                      className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/50 border border-nord-border hover:border-nord-aurora-green/50 transition-all group"
                    >
                      <div className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-aurora-green transition-colors mb-1">
                        💻 Python Programming Solutions
                      </div>
                      <p className="text-xs text-nord-polar-3 leading-relaxed">
                        Inspect and run all Python exam tasks directly inside the browser IDE.
                      </p>
                    </button>

                    {weekMeta?.slide && (
                      <button
                        onClick={() => loadPdf('slide')}
                        className="text-left p-4 rounded-xl bg-nord-elevated hover:bg-nord-polar-0/50 border border-nord-border hover:border-nord-frost-1/50 transition-all group"
                      >
                        <div className="text-sm font-bold text-nord-snow-1 group-hover:text-nord-frost-1 transition-colors mb-1">
                          📄 Open Exam Paper PDF
                        </div>
                        <p className="text-xs text-nord-polar-3 leading-relaxed">
                          View the original exam paper side-by-side in the integrated PDF viewer.
                        </p>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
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
                              <MarkdownRenderer
                                content={concept.explanation}
                                onCopyToIDE={handleCopyToIDE}
                                onRunInIDE={handleRunInIDE}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Bottom Nav Bar */}
              <div className="pt-8 border-t border-nord-border flex items-center justify-between gap-2 text-xs">
                {prevWeek ? (
                  <button
                    onClick={() => selectWeek(prevWeek.id)}
                    className="flex items-center gap-2 text-nord-polar-3 hover:text-nord-frost-1 px-3 py-2 rounded-lg border border-nord-border hover:border-nord-frost-1/40 transition-all"
                  >
                    <span>←</span>
                    <span className="font-semibold">Week {prevWeek.id}:</span>
                    <span className="truncate max-w-[140px] sm:max-w-[220px]">{prevWeek.title}</span>
                  </button>
                ) : <div />}

                {nextWeek ? (
                  <button
                    onClick={() => selectWeek(nextWeek.id)}
                    className="flex items-center gap-2 text-nord-polar-3 hover:text-nord-frost-1 px-3 py-2 rounded-lg border border-nord-border hover:border-nord-frost-1/40 transition-all ml-auto"
                  >
                    <span className="font-semibold">Week {nextWeek.id}:</span>
                    <span className="truncate max-w-[140px] sm:max-w-[220px]">{nextWeek.title}</span>
                    <span>→</span>
                  </button>
                ) : <div />}
              </div>
            </div>
          );

        case 'homework':
          return (
            <div className="p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-nord-border">
                <div>
                  <h2 className="text-xs font-bold text-nord-aurora-yellow uppercase tracking-[0.15em]">
                    Homework Guide &amp; Detailed Solutions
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
              <MarkdownRenderer
                content={activeWeek.homeworkGuide}
                onCopyToIDE={handleCopyToIDE}
                onRunInIDE={handleRunInIDE}
              />
            </div>
          );

        case 'lab':
          return (
            <div className="p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-nord-border">
                <div>
                  <h2 className="text-xs font-bold text-nord-aurora-green uppercase tracking-[0.15em]">
                    Lab Code Walkthrough
                  </h2>
                  <p className="text-xs text-nord-polar-3 mt-0.5">Hands-on algorithms and practical numerical implementations</p>
                </div>
                <div className="flex items-center gap-2">
                  {weekMeta?.lab && (
                    <button
                      onClick={() => loadPdf('lab')}
                      className="flex items-center gap-1.5 text-xs font-semibold text-nord-frost-1 bg-nord-frost-1/10 hover:bg-nord-frost-1/20 border border-nord-frost-1/30 px-3 py-1.5 rounded-lg transition-all"
                    >
                      <span>📄</span>
                      <span>Open Lab PDF</span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setRightTab('editor');
                      setRightPaneOpen(true);
                    }}
                    className="flex items-center gap-1.5 text-xs font-semibold text-nord-aurora-green bg-nord-aurora-green/10 hover:bg-nord-aurora-green/20 border border-nord-aurora-green/30 px-3 py-1.5 rounded-lg transition-all"
                  >
                    <span>💻</span>
                    <span>Open in Python IDE</span>
                  </button>
                </div>
              </div>
              <MarkdownRenderer
                content={activeWeek.labWalkthrough}
                onCopyToIDE={handleCopyToIDE}
                onRunInIDE={handleRunInIDE}
              />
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
              <MarkdownRenderer
                content={activeWeek.keyFormulas}
                onCopyToIDE={handleCopyToIDE}
                onRunInIDE={handleRunInIDE}
              />
            </div>
          );
      }
    })();

    return (
      <div>
        {weekBanner}
        <Suspense fallback={<PaneLoader message="Loading lesson renderer..." />}>
          {tabBody}
        </Suspense>
      </div>
    );
  };

  return (
    <div
      className="flex h-screen w-full bg-nord-bg text-nord-snow-0 font-sans overflow-hidden relative"
      style={{ userSelect: (isResizing || isResizingOutput) ? 'none' : 'auto' }}
    >
      {/* Mobile Sidebar Backdrop */}
      {leftSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setLeftSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* ═══ Left: Week Navigator ═══ */}
      {leftSidebarOpen && (
        <aside className="fixed inset-y-0 left-0 z-30 md:static md:z-auto w-64 bg-nord-surface border-r border-nord-border flex flex-col shrink-0 shadow-2xl md:shadow-none">
          {/* Brand Header */}
          <div className="p-3 border-b border-nord-border bg-nord-surface">
            <div className="flex items-center justify-between gap-2">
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
              <button
                onClick={() => setLeftSidebarOpen(false)}
                className="md:hidden p-1.5 rounded-md text-nord-polar-3 hover:text-nord-snow-1 hover:bg-nord-elevated transition-colors"
                aria-label="Close sidebar"
              >
                ✕
              </button>
            </div>

            {/* Study Progress Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-[0.64rem] mb-1">
                <span className="text-nord-polar-3 font-semibold uppercase tracking-wider">Study Progress</span>
                <span className="text-nord-aurora-green font-mono font-semibold">
                  {completedWeeks.size}/{WEEK_META.length} completed
                </span>
              </div>
              <div className="h-1.5 w-full bg-nord-elevated rounded-full overflow-hidden border border-nord-border/70">
                <div
                  className="h-full bg-gradient-to-r from-nord-frost-1 to-nord-aurora-green rounded-full transition-all duration-300"
                  style={{ width: `${Math.round((completedWeeks.size / WEEK_META.length) * 100)}%` }}
                />
              </div>
            </div>

            {/* Full-Text Search */}
            <div className="mt-3 relative">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search weeks, formulas, code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (searchQuery) setSearchQuery('');
                    else searchInputRef.current?.blur();
                  }
                }}
                className="w-full bg-nord-elevated border border-nord-border rounded-lg pl-7 pr-12 py-1.5 text-xs text-nord-snow-1 placeholder-nord-polar-3/60 focus:outline-none focus:border-nord-frost-1 transition-colors"
              />
              <svg
                className="w-3.5 h-3.5 text-nord-polar-3 absolute left-2 top-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {searchQuery ? (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1.5 text-xs text-nord-polar-3 hover:text-nord-snow-1"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2 top-1.5 text-[0.58rem] font-mono text-nord-polar-3 bg-nord-surface border border-nord-border rounded px-1 py-0.5">
                  Ctrl+K
                </kbd>
              )}
            </div>
          </div>

          {/* Weeks List */}
          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
            {filteredWeeks.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-nord-polar-3">
                No modules match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              WEEK_CATEGORIES.map(category => {
                const weeksInCat = filteredWeeks.filter(w => w.category === category);
                if (weeksInCat.length === 0) return null;

                return (
                  <div key={category} className="space-y-1">
                    <div className="px-2 py-1 text-[0.62rem] font-bold text-nord-polar-3 uppercase tracking-wider">
                      {category}
                    </div>
                    {weeksInCat.map(meta => {
                      const isActive = activeWeekId === meta.id;
                      const isDone = completedWeeks.has(meta.id);
                      const contentMatches = contentMatchesByWeek.get(meta.id);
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
                              isActive
                                ? 'bg-nord-frost-1 text-nord-bg'
                                : isDone
                                  ? 'bg-nord-aurora-green/15 text-nord-aurora-green border border-nord-aurora-green/30'
                                  : 'bg-nord-polar-0/40 text-nord-polar-3'
                            }`}
                          >
                            {meta.id}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate font-medium flex-1">{meta.title}</span>
                              {isDone && (
                                <span
                                  className="text-[0.65rem] font-bold text-nord-aurora-green shrink-0"
                                  title="Completed"
                                >
                                  ✓
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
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
                            {searchQuery.trim() && contentMatches && contentMatches.length > 0 && (
                              <div className="mt-1">
                                <span className="inline-block text-[0.56rem] font-medium text-nord-frost-0 bg-nord-frost-0/10 border border-nord-frost-0/20 px-1.5 py-0.5 rounded truncate max-w-full">
                                  Match: {contentMatches.join(', ')}
                                </span>
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {/* ═══ Middle: Teaching Content ═══ */}
      <div className={`flex-1 flex flex-col min-w-0 ${rightPaneOpen ? 'border-r border-nord-border' : ''}`}>
        {/* Top Header Toolbar */}
        <div className="flex items-center justify-between gap-2 border-b border-nord-border bg-nord-surface px-3 py-2 shrink-0 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Toggle Left Sidebar */}
            <button
              onClick={() => setLeftSidebarOpen(open => !open)}
              className={`p-1.5 rounded-lg border transition-all ${
                leftSidebarOpen
                  ? 'text-nord-frost-1 bg-nord-frost-1/10 border-nord-frost-1/30'
                  : 'text-nord-polar-3 hover:text-nord-snow-1 bg-nord-elevated border-nord-border'
              }`}
              title={leftSidebarOpen ? 'Hide module sidebar' : 'Show module sidebar'}
              aria-label="Toggle module sidebar"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <div className="flex items-center gap-1 flex-wrap">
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
                    className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all relative ${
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
          </div>

          {/* Quick PDF buttons + Right Workspace toggle */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {weekMeta && (
              <>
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
                {weekMeta.lab && (
                  <button
                    onClick={() => loadPdf('lab')}
                    className="text-[0.68rem] font-semibold text-nord-aurora-green bg-nord-aurora-green/10 hover:bg-nord-aurora-green/20 border border-nord-aurora-green/25 px-2.5 py-1 rounded-md transition-all flex items-center gap-1"
                  >
                    <span>🧪</span>
                    <span>Lab PDF</span>
                  </button>
                )}
              </>
            )}

            <button
              onClick={() => setRightPaneOpen(open => !open)}
              className={`px-2 py-1 rounded-md border text-[0.68rem] font-semibold transition-all flex items-center gap-1.5 ${
                rightPaneOpen
                  ? 'text-nord-frost-1 bg-nord-frost-1/10 border-nord-frost-1/30'
                  : 'text-nord-polar-3 hover:text-nord-snow-1 bg-nord-elevated border-nord-border'
              }`}
              title={rightPaneOpen ? 'Hide PDF & Python IDE workspace' : 'Show PDF & Python IDE workspace'}
              aria-label="Toggle PDF and Python IDE workspace"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3h10a2 2 0 012 2v14a2 2 0 01-2 2H9m0-18H5a2 2 0 00-2 2v14a2 2 0 002 2h4m0-18v18" />
              </svg>
              <span className="hidden sm:inline">{rightPaneOpen ? 'Hide IDE' : 'IDE / PDF'}</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div ref={contentScrollRef} className="flex-1 overflow-y-auto">
          {renderContent()}
        </div>
      </div>

      {/* ═══ Vertical Resizer Handle + Right Workspace ═══ */}
      {rightPaneOpen && (
        <>
          <div
            className={`hidden md:flex w-1.5 hover:bg-nord-frost-1 cursor-col-resize shrink-0 z-10 transition-colors items-center justify-center ${
              isResizing ? 'bg-nord-frost-1' : 'bg-nord-border'
            }`}
            onMouseDown={startResizing}
            title="Drag to resize workspace"
          />

          {/* ═══ Right: PDF + Python Code IDE ═══ */}
          <div
            className="fixed inset-0 z-30 md:static md:z-auto flex flex-col bg-nord-bg shrink-0 w-full md:w-[var(--right-pane-width)] md:max-w-[75vw] max-w-full"
            style={{ '--right-pane-width': `${rightPaneWidth}px` } as CSSProperties}
          >
            {/* Right Pane Header */}
            <div className="flex items-center justify-between border-b border-nord-border bg-nord-surface px-2 py-1.5 shrink-0 gap-2">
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

              <div className="flex items-center gap-2 pr-1 min-w-0">
                {rightTab === 'pdf' && activePdfLabel && (
                  <span className="text-[0.65rem] text-nord-polar-3 truncate max-w-[160px] font-medium">
                    {activePdfLabel}
                  </span>
                )}

                {rightTab === 'editor' && (
                  <span className={`text-[0.62rem] font-semibold px-2 py-0.5 rounded shrink-0 ${
                    pyodideState === 'ready' ? 'text-nord-aurora-green bg-nord-aurora-green/10' :
                    pyodideState === 'loading' ? 'text-nord-aurora-yellow bg-nord-aurora-yellow/10' :
                    pyodideState === 'error' ? 'text-nord-aurora-red bg-nord-aurora-red/10' :
                    'text-nord-polar-3 bg-nord-polar-0/30'
                  }`}>
                    {pyodideState === 'ready' ? '🟢 Pyodide Ready' :
                     pyodideState === 'loading' ? '⏳ Loading WASM...' :
                     pyodideState === 'error' ? '❌ Pyodide Error' : 'Python 3.11'}
                  </span>
                )}

                <button
                  onClick={() => setRightPaneOpen(false)}
                  className="p-1 rounded-md text-nord-polar-3 hover:text-nord-snow-1 hover:bg-nord-elevated transition-colors"
                  title="Close workspace pane"
                  aria-label="Close workspace pane"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Right Pane Body */}
            <div className="flex-1 overflow-hidden relative">
              {rightTab === 'pdf' && (
                <div className="absolute inset-0 bg-nord-bg">
                  <Suspense fallback={<PaneLoader message="Loading PDF viewer..." />}>
                    <PdfViewer pdfUrl={activePdfUrl} />
                  </Suspense>
                </div>
              )}

              {rightTab === 'editor' && (
                <div className="absolute inset-0 flex flex-col">
                  {/* Presets Toolbar */}
                  <div className="flex items-center justify-between px-3 py-1.5 bg-nord-surface/80 border-b border-nord-border text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[0.65rem] font-bold text-nord-polar-3 uppercase tracking-wider shrink-0">
                        Template:
                      </span>
                      <select
                        value={matchedPresetName}
                        onChange={(e) => {
                          const selected = CODE_PRESETS.find(p => p.name === e.target.value);
                          if (selected) setCode(selected.code);
                        }}
                        className="bg-nord-elevated border border-nord-border text-nord-snow-1 text-[0.7rem] rounded px-2 py-0.5 focus:outline-none focus:border-nord-frost-1 max-w-[220px]"
                      >
                        {!matchedPresetName && (
                          <option value="" disabled>
                            Custom / Lesson Code
                          </option>
                        )}
                        {CODE_PRESETS.map(p => (
                          <option key={p.name} value={p.name}>{p.name}</option>
                        ))}
                      </select>
                    </div>
                    <span className="text-[0.62rem] text-nord-polar-3 shrink-0">Ctrl+Enter to Run</span>
                  </div>

                  {/* Monaco Code Editor */}
                  <div className="flex-1 min-h-0">
                    <Suspense fallback={<PaneLoader message="Loading Python IDE..." />}>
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
                            run: (ed) => {
                              runCodeRef.current(ed.getValue());
                            },
                          });
                        }}
                      />
                    </Suspense>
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
                          Output &amp; Plots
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
                          onClick={() => { void handleRunCode(); }}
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
        </>
      )}
    </div>
  );
}

export default App;
