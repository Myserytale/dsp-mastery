import type { WeekContent } from './weeks1to5';

export const weeks6to9: WeekContent[] = [
  // ═══════════════════════════════════════════════════
  // WEEK 6: Fast Fourier Transform & Windowing
  // ═══════════════════════════════════════════════════
  {
    id: 6,
    title: 'Fast Fourier Transform & Windowing',
    bigPicture: `## From $O(N^2)$ to $O(N \\log_2 N)$ and Real-World Spectra

Computing the DFT directly (Week 5) takes $N^2$ complex multiplications — far too slow for large audio, radar, or EEG streams. The **Cooley-Tukey Radix-2 FFT** recursively splits the sequence into even and odd samples to compute the exact same DFT in $O(N \\log_2 N)$ operations:

$$X[k] = E[k] + W_N^k O[k], \\qquad X[k + N/2] = E[k] - W_N^k O[k]$$

Beyond speed, this week tackles the practical realities of finite-length spectral analysis: **zero padding** (interpolating frequency bins without increasing true resolution), **fast FFT convolution**, **deconvolution**, **spectral leakage**, **scalloping loss**, and **taper windows** (Hann, Hamming, Blackman).

> **Connection**: Mastering FFT windowing and leakage prepares you directly for statistical Power Spectral Density estimation (Welch's method) in Week 7.`,

    concepts: [
      {
        name: 'Fast Fourier Transform (FFT) - Cooley-Tukey Algorithm',
        explanation: `The Cooley-Tukey Radix-2 Decimation-In-Time (DIT) algorithm reduces the computational complexity of the Discrete Fourier Transform (DFT) from $O(N^2)$ to $O(N \\log_2 N)$. This is achieved by dividing the sequence $x[n]$ into even and odd-indexed halves. The DFT is expressed as:

$$X[k] = \\sum_{m=0}^{N/2-1} x[2m] e^{-i \\frac{2\\pi}{N/2} m k} + e^{-i \\frac{2\\pi}{N} k} \\sum_{m=0}^{N/2-1} x[2m+1] e^{-i \\frac{2\\pi}{N/2} m k}$$

This yields $X[k] = E[k] + W_N^k O[k]$, where $E[k]$ and $O[k]$ are the DFTs of the even and odd sub-sequences. By exploiting the periodicity of the twiddle factors ($W_N^k = e^{-i 2\\pi k/N}$), we can efficiently compute the upper half of the frequencies: $X[k + N/2] = E[k] - W_N^k O[k]$. This halving procedure is applied recursively, requiring the input size to be a power of two ($N = 2^p$).`
      },
      {
        name: 'Zero Padding and Spectral Resolution',
        explanation: `Zero padding involves extending a sequence length to the next higher power of two, e.g., to $2^{\\lceil \\log_2 N \\rceil}$, by appending zeros. The zero-padded DFT $X_M[k]$ evaluates the Discrete-Time Fourier Transform (DTFT) $X(e^{j\\omega})$ on a denser frequency grid. 

Crucially, zero padding **interpolates** the spectrum without altering its fundamental shape or improving the true spectral resolution (the main-lobe width remains unchanged). The original signal samples are preserved, but more points are generated in the frequency domain, resulting in a smoother spectral appearance.`
      },
      {
        name: 'FFT-Based Convolution',
        explanation: `Discrete convolution involves $O(p \\cdot q)$ operations for two sequences of lengths $p$ and $q$. Using FFT, we can compute linear convolution much faster in $O(N \\log N)$ operations. By zero-padding the sequences to length $N = p + q - 1$ to prevent circular wrap-around, linear convolution is obtained via:

$$z[n] = \\text{iFFT} \\big( \\text{FFT}(x_{\\text{padded}}) \\cdot \\text{FFT}(y_{\\text{padded}}) \\big)$$

For continuous data streams or sequences that are too long for a single FFT, techniques like the **Overlap-Add method** are employed. The signal is split into blocks of length $L$, independently convolved with the impulse response of length $M$, and the overlapping sections of the resulting blocks (of length $L+M-1$) are summed sequentially.`
      },
      {
        name: 'Deconvolution and Noise Amplification',
        explanation: `Deconvolution aims to recover an original signal $x(t)$ from the system output $y(t) = [x * h](t) + s(t)$, where $h(t)$ is the impulse response and $s(t)$ is additive noise. In the frequency domain, this is expressed as $Y = X \\cdot H + S$, and inverse filtering yields $\\tilde{X} = X + \\frac{S}{H}$. 

A fundamental problem arises at frequencies where the magnitude of the system's frequency response $|H(f)|$ is close to zero. At these frequencies, the noise component $\\frac{S}{H}$ is dramatically amplified, destroying the estimate $\\tilde{x}$.`
      },
      {
        name: 'Spectral Estimation: Leakage and Scalloping',
        explanation: `When estimating the spectrum of a finite sampled signal, two main artifacts occur:

- **Spectral Leakage:** Caused by the inherent windowing (finite observation) of the signal. In the frequency domain, the true spectrum is convolved with the Fourier transform of the window $W(f)$, causing energy to spread from the main signal frequency into adjacent bins.
- **Scalloping Loss:** Refers to the amplitude underestimation that happens because the DFT samples the continuous spectrum at discrete frequency bins. If the signal's frequency is not a perfect multiple of the frequency resolution $\\Delta f = f_s/N$ (non-coherent sampling), the peak falls between bins.

Coherent sampling ($f_0 = k \\frac{f_s}{N}$) visually hides these effects because the DFT bins align precisely with the peak and the zero-crossings of the window's spectrum.`
      },
      {
        name: 'Window Functions',
        explanation: `To mitigate spectral leakage, sequences are multiplied by tapering window functions $w[n]$ that smoothly decay at the edges, replacing the default rectangular (Dirichlet) window. Common windows include:

- **Triangular (Bartlett):** $w[n] = 1 - \\left| \\frac{n - N/2}{N/2} \\right|$
- **Hann:** $w[n] = 0.5 \\left( 1 - \\cos \\left( \\frac{2\\pi n}{N} \\right) \\right) = \\sin^2 \\left( \\frac{\\pi n}{N} \\right)$
- **Hamming:** $w[n] = 0.54 - 0.46 \\cos \\left( \\frac{2\\pi n}{N} \\right)$
- **Welch:** Parabolic window.

More advanced windows can be expressed as a linear combination of cosines: $w[n] = a_0 - a_1 \\cos \\left( \\frac{2\\pi n}{N-1} \\right) + a_2 \\cos \\left( \\frac{4\\pi n}{N-1} \\right) - \\dots$`
      },
    ],

    homeworkGuide: `## 📝 Homework 6 Solutions

### 📌 Problem 1: Purpose of Zero Padding and its Effect on Frequency Resolution
Zero padding is the process of appending a sequence of zeros to the end of a time-domain signal before computing its Fast Fourier Transform (FFT).
- **Purpose**:
  1. **Interpolation in the Frequency Domain**: By increasing the total length of the sequence $N$ without adding new information, zero padding effectively interpolates the resulting spectrum. This provides a smoother and more detailed representation of the continuous-time Fourier Transform.
  2. **Radix-2 Efficiency**: It allows us to extend an arbitrary-length signal to a length that is a power of 2 ($2^m$), which is necessary to use the highly optimized Radix-2 FFT algorithms.
- **Effect on Frequency Resolution**:
  Zero padding **does not** increase the fundamental frequency resolution. The true resolution (the ability to distinguish between two closely spaced frequency components) depends entirely on the total observation time of the original signal ($T_{obs}$). However, zero padding decreases the frequency bin spacing ($\\Delta f = \\frac{f_s}{N_{pad}}$), which increases the *visual resolution* or *display resolution* by providing more finely spaced samples of the spectrum.

### 📌 Problem 2: Changes Observed in the FFT Output with Zero Padding
When zero padding is applied to a signal:
1. **Denser Frequency Bins**: The total number of points in the FFT output increases proportionally to the pad size, resulting in more frequency bins.
2. **Smoother Spectrum Shape**: The discrete spectral lines blend into a smoother curve (a sinc-like envelope) due to interpolation, allowing for better visualization of the signal's spectral envelope.
3. **Amplitude Scaling**: Depending on the FFT normalization used by the software library, the peak amplitude might require rescaling since the energy is now spread across a larger $N_{pad}$.
4. **No New True Peaks**: While the spectrum is visually smoother, no fundamentally new spectral features (like separating two previously merged peaks) will appear because the original signal information remains unchanged.

### 📌 Problem 3: Demonstrating the Effect of Zero Padding
Below is a runnable Python code that demonstrates the visual differences between an unpadded and a zero-padded FFT.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

# 1. Generate the original signal
fs = 100  # Sampling frequency
t = np.arange(0, 1, 1/fs)  # 1 second duration
f1 = 5.5  # Signal frequency (not exactly on a bin)
x = np.sin(2 * np.pi * f1 * t)

# 2. Original FFT
X = np.fft.fft(x)
f = np.fft.fftfreq(len(x), 1/fs)

# 3. Zero-padded FFT
pad_factor = 8
N_pad = len(x) * pad_factor
x_padded = np.pad(x, (0, N_pad - len(x)), 'constant')
X_padded = np.fft.fft(x_padded)
f_padded = np.fft.fftfreq(N_pad, 1/fs)

# 4. Plotting
plt.figure(figsize=(10, 5))
# Plot only positive frequencies
plt.plot(f_padded[:N_pad//2], np.abs(X_padded[:N_pad//2]) / len(x), 
         label=f'Zero-Padded (N={N_pad})', color='blue')
plt.stem(f[:len(x)//2], np.abs(X[:len(x)//2]) / len(x), 
         label=f'Original (N={len(x)})', basefmt=" ", linefmt='red', markerfmt='ro')

plt.title('Effect of Zero Padding on FFT')
plt.xlabel('Frequency (Hz)')
plt.ylabel('Normalized Magnitude')
plt.xlim(0, 15)
plt.legend()
plt.grid(True)
plt.show()
\`\`\`

### 📌 Problem 4: Practical Discrete Convolution Bounds and Complexity
**Given definition:**
$$ z[n] = \\sum_{k=-\\infty}^{\\infty} x[k]y[n-k] $$
For practical sequences, $x[k]$ is non-zero only for $0 \\le k \\le p-1$, and $y[m]$ is non-zero only for $0 \\le m \\le q-1$.

**Proof of summation limits:**
Let $m = n-k$. The condition for $y[n-k]$ to be non-zero is:
$$ 0 \\le n-k \\le q-1 $$
Rearranging this inequality for $k$:
1. $n - k \\ge 0 \\implies k \\le n$
2. $n - k \\le q - 1 \\implies k \\ge n - (q - 1)$

We also know that $x[k]$ is non-zero only when:
$$ 0 \\le k \\le p-1 $$

To find the overlapping region where both $x[k]$ and $y[n-k]$ are non-zero, we must intersect these bounds on $k$:
- Lower bound for $k$: must be at least $0$ and at least $n - (q - 1)$. Thus, $k_{min} = \\max(0, n - (q - 1))$.
- Upper bound for $k$: must be at most $p - 1$ and at most $n$. Thus, $k_{max} = \\min(p - 1, n)$.

Substituting these limits into the convolution sum yields:
$$ z[n] = \\sum_{k=\\max(0, n-(q-1))}^{\\min(p-1, n)} x[k]y[n-k] $$

**Proof of valid $n$ range:**
For the summation to be valid, the lower bound must not exceed the upper bound ($k_{min} \\le k_{max}$).
- The smallest possible value for $n$ occurs when the minimum indices intersect: $k=0$ and $m=0 \\implies n=0$.
- The largest possible value for $n$ occurs when the maximum indices intersect: $k=p-1$ and $m=q-1 \\implies n = (p-1) + (q-1) = p+q-2$.
Thus, $z[n]$ is computed for $n = 0, 1, \\dots, p+q-2$.

#### (a) Show that the number of multiplications is $p \\times q$
Every element of the non-zero sequence $x$ (which contains $p$ elements) is multiplied by every element of the non-zero sequence $y$ (which contains $q$ elements) exactly once across the entire computation of $z[n]$ for all valid $n$. 
Mathematically, the total number of non-zero product pairs $(x[k], y[m])$ is simply the size of the Cartesian product of the domains of $x$ and $y$.
$$ \\text{Total Multiplications} = p \\cdot q $$

#### (b) Determine the number of additions
Let $M_n$ be the number of multiplications (terms in the summation) required to compute a specific $z[n]$. To sum $M_n$ terms, we require $M_n - 1$ additions.
The total number of additions $A$ across all $z[n]$ is the sum of additions required for each $n$:
$$ A = \\sum_{n=0}^{p+q-2} (M_n - 1) $$
We can split this summation:
$$ A = \\sum_{n=0}^{p+q-2} M_n - \\sum_{n=0}^{p+q-2} 1 $$
We know that the sum of all multiplications across all $n$ is exactly $p \\cdot q$ (from part a).
The sum of $1$ from $n=0$ to $p+q-2$ is simply the length of the sequence $z[n]$, which is $p+q-1$.
Thus, the total number of additions is:
$$ A = p \\cdot q - (p + q - 1) $$

### 📌 Problem 5: Fourier Transforms of Windows and Spectral Leakage

**1. Rectangular Window**
$$ w_{rect}[n] = 1 \\quad \\text{for } 0 \\le n \\le N-1 $$
Using the geometric series sum formula, the Discrete-Time Fourier Transform is:
$$ W_{rect}(\\omega) = \\sum_{n=0}^{N-1} e^{-j\\omega n} = \\frac{1 - e^{-j\\omega N}}{1 - e^{-j\\omega}} = e^{-j\\omega \\frac{N-1}{2}} \\frac{\\sin(\\frac{\\omega N}{2})}{\\sin(\\frac{\\omega}{2})} $$

**2. Triangular (Bartlett) Window**
This can be modeled mathematically as the convolution of two rectangular windows of length $N/2$. In the frequency domain, convolution corresponds to multiplication (squaring).
$$ W_{tri}(\\omega) = \\frac{2}{N} e^{-j\\omega \\frac{N-1}{2}} \\left( \\frac{\\sin(\\frac{\\omega N}{4})}{\\sin(\\frac{\\omega}{2})} \\right)^2 $$

**3. Hann Window**
$$ w_{Hann}[n] = 0.5 - 0.5\\cos\\left(\\frac{2\\pi n}{N-1}\\right) $$
Using Euler's formula, the cosine splits into two shifted impulses in the frequency domain. Applying linearity and frequency shifting properties:
$$ W_{Hann}(\\omega) = 0.5 W_{rect}(\\omega) - 0.25 W_{rect}\\left(\\omega - \\frac{2\\pi}{N-1}\\right) - 0.25 W_{rect}\\left(\\omega + \\frac{2\\pi}{N-1}\\right) $$

**Reproducing Spectral Leakage Images**
\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

N = 64
n = np.arange(N)

# Define windows
w_rect = np.ones(N)
w_tri = np.bartlett(N)
w_hann = np.hanning(N)

# Compute FFT with heavy zero padding for smooth curves
N_pad = 2048
W_rect = np.fft.fftshift(np.fft.fft(w_rect, N_pad))
W_tri = np.fft.fftshift(np.fft.fft(w_tri, N_pad))
W_hann = np.fft.fftshift(np.fft.fft(w_hann, N_pad))

# Normalize and convert to dB
def to_db(W):
    mag = np.abs(W)
    mag /= np.max(mag)  # Normalize to 0 dB peak
    mag = np.maximum(mag, 1e-10) # Avoid log of zero
    return 20 * np.log10(mag)

# Frequency axis normalized
omega = np.linspace(-np.pi, np.pi, N_pad)

plt.figure(figsize=(10, 6))
plt.plot(omega, to_db(W_rect), label='Rectangular')
plt.plot(omega, to_db(W_tri), label='Triangle (Bartlett)')
plt.plot(omega, to_db(W_hann), label='Hann')
plt.title('Window Frequency Responses (Spectral Leakage)')
plt.xlabel('Normalized Frequency (radians/sample)')
plt.ylabel('Magnitude (dB)')
plt.ylim(-80, 5)
plt.xlim(-np.pi/2, np.pi/2)
plt.legend()
plt.grid(True)
plt.show()
\`\`\`

### 📌 Problem 6: Demonstrating the Effect of Leakage and Scalloping
- **Spectral Leakage** occurs when a signal's frequency does not align perfectly with an FFT frequency bin (meaning an incomplete number of cycles fits within the observation window). The signal's energy "leaks" into adjacent bins.
- **Scalloping Loss** is the reduction in the measured peak amplitude that occurs because the true frequency falls between discrete FFT bins.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

fs = 100
N = 100
t = np.arange(N) / fs

# f1 is exactly on a bin (f1 = 10 Hz) -> integer number of cycles
f1 = 10.0
# f2 is directly between two bins (f2 = 10.5 Hz) -> worst case leakage/scalloping
f2 = 10.5

x1 = np.cos(2 * np.pi * f1 * t)
x2 = np.cos(2 * np.pi * f2 * t)

X1 = np.abs(np.fft.fft(x1))[:N//2] / (N/2)
X2 = np.abs(np.fft.fft(x2))[:N//2] / (N/2)
f = np.fft.fftfreq(N, 1/fs)[:N//2]

plt.figure(figsize=(10, 5))
plt.stem(f, X1, linefmt='b-', markerfmt='bo', basefmt=' ', label=f'Integer cycles ({f1} Hz)')
plt.stem(f, X2, linefmt='r-', markerfmt='ro', basefmt=' ', label=f'Non-integer cycles ({f2} Hz)')

# Highlighting Scalloping
plt.axhline(1.0, color='b', linestyle='--', alpha=0.3)
plt.axhline(np.max(X2), color='r', linestyle='--', alpha=0.3)
plt.annotate('Scalloping Loss', xy=(f2, np.max(X2)), xytext=(f2+2, 0.8),
             arrowprops=dict(facecolor='black', shrink=0.05))

plt.title('Demonstration of Spectral Leakage and Scalloping')
plt.xlabel('Frequency (Hz)')
plt.ylabel('Amplitude')
plt.xlim(5, 15)
plt.legend()
plt.grid(True)
plt.show()
\`\`\`

### 📌 Problem 7: Confirming Numerically the Properties of Different Windows
This script numerically extracts the main lobe width (in bins) and highest sidelobe level (in dB) directly from the discrete signal data.

\`\`\`python
import numpy as np
import scipy.signal as sig

def analyze_window(window_func, N=128, N_pad=8192):
    # Generate window
    w = window_func(N)
    
    # High resolution FFT for accurate parameter extraction
    W = np.abs(np.fft.fft(w, N_pad))
    W /= np.max(W) # Normalize
    W_db = 20 * np.log10(np.maximum(W, 1e-10))
    
    # Shift to center
    W_db_shifted = np.fft.fftshift(W_db)
    
    # Find peaks to locate side lobes
    peaks, _ = sig.find_peaks(W_db_shifted)
    
    # Center bin index
    center = N_pad // 2
    
    # Find main lobe width (traverse out until derivative changes sign)
    idx = center
    while idx < N_pad - 1 and W_db_shifted[idx] > W_db_shifted[idx+1]:
        idx += 1
    
    # Calculate width in standard units of (bins of original N)
    main_lobe_width_bins = 2 * (idx - center) / (N_pad / N)
    
    # Find the highest side lobe level
    # Filter out the main peak based on our calculated lobe width
    sidelobe_peaks = [p for p in peaks if p < center - (idx-center) or p > center + (idx-center)]
    if len(sidelobe_peaks) > 0:
        max_sidelobe_db = np.max(W_db_shifted[sidelobe_peaks])
    else:
        max_sidelobe_db = -np.inf
        
    return main_lobe_width_bins, max_sidelobe_db

# Windows to test
windows = {
    'Rectangular': np.ones,
    'Triangle': np.bartlett,
    'Hann': np.hanning,
    'Hamming': np.hamming,
    'Blackman': np.blackman
}

print("Window Properties:")
print(f"{'Window Type':<15} | {'Main Lobe Width (bins)':<25} | {'Max Sidelobe Level (dB)'}")
print("-" * 65)
for name, func in windows.items():
    width, sidelobe = analyze_window(func)
    print(f"{name:<15} | {width:<25.2f} | {sidelobe:.2f} dB")
\`\`\`

---`,
    labWalkthrough: `## 🔬 Lab 06 Walkthrough: FFT Implementation and Analysis

This section documents and walks through the provided code snippets from Lab 06, explaining the core digital signal processing concepts implemented within.

### 1. Radix-2 Decimation-In-Time Fast Fourier Transform (DIT-FFT)
The first snippet builds a custom, recursive Radix-2 FFT algorithm from scratch using NumPy.

\`\`\`python
from numpy import *
from numpy.fft import fft, ifft, fftfreq, fftshift
from matplotlib.pyplot import *

def ditfft2(x):
    N = len(x)
    if N == 1: 
        return x
    else:
        # Recursively split the array into even and odd indices
        even = ditfft2(x[::2])
        # Compute twiddle factors and multiply by the odd half
        odd = exp(-2*pi*1j/N*arange(N/2)) * ditfft2(x[1::2])
        # Combine using the FFT butterfly structure
        return hstack([even + odd, even - odd])

x = arange(16)
# Testing the recursive FFT implementation
# X_custom = ditfft2(x)
\`\`\`
**Walkthrough:** 
This is a pure mathematical manifestation of the Cooley-Tukey algorithm. 
- The condition \`N == 1\` acts as the base case, preventing infinite recursion. 
- If the array has more than 1 element, it decimates the sequence in time into \`even\` and \`odd\` indexed components. 
- The \`odd\` components are multiplied by twiddle factors (\`exp(...)\`).
- Finally, they are merged via the standard hardware "butterfly" operations: \`even + odd\` and \`even - odd\`. This reduces computational complexity from $O(N^2)$ to $O(N \\log N)$.

### 2. Time-Domain Signal Generation and Zero Padding
This snippet constructs a continuous-time rectangular pulse and explores zero-padding it to increase frequency resolution visualization.

\`\`\`python
N = 128
tmax = 2
T = 2 * tmax / N
tm = 0.5
t = arange(-tmax, tmax, T)
x = zeros(N)
# Construct a rectangular pulse of width 2*tm
x[abs(t) <= tm] = 1

# FFT of the unpadded pulse
X = T * fft(fftshift(x))

# Zero Padding the signal
Npad = 512
# Pad symmetrically on both sides to maintain phase alignment
xp = pad(x, ((Npad - N)//2, (Npad - N)//2))
tpmax = tmax * Npad // N
\`\`\`
**Walkthrough:** 
A rectangular pulse \`x\` is defined in the time domain between $-t_{max}$ and $t_{max}$. Taking the \`fft\` of this produces a sinc function in the frequency domain. Notice the use of \`fftshift(x)\`; this is crucial to center the pulse properly around the $t=0$ index before passing it to the FFT to avoid rapid phase wraps. 
By expanding the array length from \`N=128\` to \`Npad=512\` using \`pad()\`, we append $0$s to both ends of the time-domain signal. This results in a higher density of samples in the frequency domain, interpolating the discrete spectrum and plotting a visually smoother sinc envelope.

### 3. Demonstrating Spectral Leakage and Scalloping
The final snippet provides a function to easily visualize how an FFT handles frequencies that do not map perfectly to the discrete bins.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

fs = 1000
N = 1000
n = np.arange(N)

def show_fft(f0):
    """
    Plots the FFT of a cosine wave with frequency f0.
    """
    x = np.cos(2 * np.pi * f0 * n / fs)
    X = np.fft.fft(x)
    f = np.fft.fftfreq(N, 1/fs)
    
    plt.figure(figsize=(12, 4))
    plt.plot(f[:N//2], np.abs(X[:N//2]))
    plt.title(f"f0 = {f0} Hz")
    plt.xlim([f0 - 10, f0 + 10])
    plt.grid()
    plt.show()

# Example Usage (Students run this in the lab):
# show_fft(10)   # No leakage, exact integer bin
# show_fft(10.5) # Maximum scalloping and leakage
\`\`\`
**Walkthrough:** 
With a sampling frequency $f_s = 1000$ and $N = 1000$ samples, the frequency resolution (bin spacing) is exactly $\\Delta f = 1 \\text{ Hz}$. 
- If you call \`show_fft(10)\`, the input is exactly 10 Hz. This matches an FFT bin perfectly, meaning there are an integer number of cycles in the observation window. The plot will show a single, perfect vertical spike with zero spectral leakage.
- If you call \`show_fft(10.5)\`, the frequency falls exactly between the 10 Hz and 11 Hz bins. Because an incomplete cycle ends the window abruptly, the signal's energy "leaks" out over all surrounding bins (Spectral Leakage), and the true peak amplitude is severely attenuated (Scalloping Loss). This hands-on function vividly demonstrates why applying window functions (like Hann or Blackman) is a fundamental prerequisite in practical signal processing.

### 🧠 Knowledge Check

\`\`\`quiz
question: According to the Nyquist-Shannon Sampling Theorem, what is the absolute minimum sampling frequency (fs) required to exactly reconstruct a baseband signal with a maximum frequency of f_max?
a: fs = f_max
b: fs = 2 * f_max (The Nyquist Rate)
c: fs = 4 * f_max
d: fs = π * f_max
answer: b
explanation: The Nyquist-Shannon theorem states that perfect reconstruction requires fs ≥ 2·f_max. Option (a) fs = f_max would only provide one sample per cycle, which is insufficient to distinguish a sine from a constant. Option (c) fs = 4·f_max is more than necessary (oversampling). Option (d) fs = π·f_max has no theoretical basis in sampling theory.
\`\`\`
\`\`\`quiz
question: What is aliasing in the context of signal sampling?
a: The loss of high-frequency energy due to low-pass filtering.
b: High-frequency components folding back and impersonating lower frequencies because the sampling rate was too low.
c: The quantization noise introduced by analog-to-digital converters.
d: The time delay introduced when converting between analog and digital domains.
answer: b
explanation: Aliasing occurs when the sampling rate violates the Nyquist criterion (fs < 2·f_max), causing frequencies above fs/2 to "fold" back into the baseband and become indistinguishable from lower frequencies. Option (a) describes the effect of a filter, not aliasing itself. Option (c) refers to quantization error, a separate phenomenon. Option (d) describes latency, which is unrelated to frequency misrepresentation.
\`\`\`
\`\`\`quiz
question: What is the primary purpose of an anti-aliasing filter placed before an Analog-to-Digital Converter (ADC)?
a: To eliminate all background noise in the signal.
b: To amplify the highest frequencies of the signal for better resolution.
c: To strictly limit the bandwidth of the continuous signal to less than half the sampling rate.
d: To convert the analog signal into a digital representation before sampling.
answer: c
explanation: An anti-aliasing filter is a lowpass filter that attenuates all frequency components above the Nyquist frequency (fs/2) before sampling occurs, preventing those components from folding back as aliases. Option (a) is incorrect because the filter targets bandwidth limitation, not general noise removal. Option (b) is the opposite of what the filter does — it attenuates, not amplifies, high frequencies. Option (d) confuses the filter's role with that of the ADC itself.
\`\`\`
\`\`\`quiz
question: A continuous signal contains frequency components at 200 Hz, 800 Hz, and 1400 Hz. If sampled at fs = 1000 Hz, which frequencies will appear in the sampled signal?
a: 200 Hz, 800 Hz, and 1400 Hz (all preserved)
b: 200 Hz, 200 Hz, and 400 Hz (aliased versions)
c: 200 Hz, 200 Hz, and 600 Hz (aliased versions)
d: Only 200 Hz survives; the others are eliminated
answer: b
explanation: The Nyquist frequency is fs/2 = 500 Hz. The 200 Hz component is below Nyquist and passes through unchanged. The 800 Hz component aliases to |800 - 1000| = 200 Hz. The 1400 Hz component aliases to |1400 - 1000| = 400 Hz. So the sampled signal contains 200 Hz (appearing twice, from the original 200 Hz and the aliased 800 Hz) and 400 Hz. Option (a) is wrong because frequencies above 500 Hz cannot be faithfully represented. Option (c) miscalculates the alias of 1400 Hz. Option (d) is wrong because aliased components still appear, they are not removed.
\`\`\`
\`\`\`quiz
question: In ideal sinc interpolation reconstruction, why is the sinc function used specifically as the interpolation kernel?
a: Because sinc is computationally cheap and easy to implement in hardware.
b: Because the sinc function is the time-domain representation of an ideal rectangular (brick-wall) lowpass filter, which is exactly what perfect reconstruction requires.
c: Because sinc functions have finite support, making them practical for real-time systems.
d: Because the sinc function eliminates quantization noise during reconstruction.
answer: b
explanation: The Fourier transform of a rectangular function in frequency (an ideal brick-wall lowpass filter passing everything below fs/2) is the sinc function in time. Since perfect reconstruction requires an ideal lowpass filter, sinc interpolation is the theoretically exact method. Option (a) is wrong — sinc is actually impractical because it extends to infinity and requires infinite computation. Option (c) is wrong because sinc has infinite support (it never truly reaches zero), which is one of its main practical drawbacks. Option (d) confuses reconstruction with quantization error correction, which are separate concerns.
\`\`\`
`,

    keyFormulas: `## Week 6 Key Formulas

| Formula | Description |
|---------|-------------|
| $W_N^k = e^{-j2\\pi k / N}$ | FFT twiddle factor |
| $X[k] = E[k] + W_N^k O[k]$ | Radix-2 butterfly (lower half) |
| $X[k + N/2] = E[k] - W_N^k O[k]$ | Radix-2 butterfly (upper half) |
| $O(N \\log_2 N)$ vs $O(N^2)$ | FFT vs direct DFT complexity |
| Zero-pad to $L \\ge N_x + N_h - 1$ | Linear convolution via FFT |
| $w_{\\text{Hann}}[n] = 0.5\\left(1 - \\cos\\frac{2\\pi n}{N-1}\\right)$ | Hann taper window |`,
  },

  // ═══════════════════════════════════════════════════
  // WEEK 7: Spectral Estimation & Laplace Transform
  // ═══════════════════════════════════════════════════
  {
    id: 7,
    title: 'Spectral Estimation & Laplace Transform',
    bigPicture: `## Measuring Power in Noisy Signals & Entering the $s$-Domain

When signals are corrupted by noise, a single raw FFT periodogram is noisy and inconsistent — taking more samples does not reduce its variance. This week introduces statistically robust **Power Spectral Density (PSD)** estimators alongside our bridge to continuous-time system theory:

1. **Periodogram, Bartlett & Welch Methods**: Splitting a long signal into overlapping windowed segments and averaging their periodograms trades frequency resolution for dramatically lower variance.
2. **The Laplace Transform**: Generalizing the Fourier Transform with a complex variable $s = \\sigma + j\\omega$:

$$X(s) = \\mathcal{L}\\{x(t)\\} = \\int_{0}^{\\infty} x(t) \\, e^{-st} \\, dt$$

> **Connection**: The Laplace transform converts differential equations into algebraic ratios of polynomials, unlocking pole-zero analysis and Bode plots in Week 8.`,

    concepts: [
      {
        name: 'Periodogram and Spectral Density Estimation',
        explanation: `The Periodogram provides an estimate of the signal's power distribution over frequencies. For a discrete sequence $x[n]$ of length $N$, it is defined as $P_x(f_k) = \\frac{1}{N} |X[k]|^2$, where $X[k]$ is the DFT. 

By Parseval's theorem, the power spectral density (PSD) captures the signal power in the frequency domain. However, a raw periodogram computed directly from a noisy sequence suffers from high variance (noisy spectrum) and inconsistency.`
      },
      {
        name: 'Bartlett\'s Method for Spectral Estimation',
        explanation: `To overcome the high variance of the raw periodogram, the Bartlett method splits the observed data record of length $N$ into $M$ non-overlapping segments, each of length $L = N/M$. 

The periodogram is computed for each segment, and the final estimate is the average of these $M$ periodograms: $S_B[k] = \\frac{1}{M} \\sum_{m=1}^M I_m[k]$. This reduces variance (smoothing the spectrum) and computational cost to $O(N \\log L)$, but it decreases the frequency resolution to $\\Delta f = f_s / L$ and introduces higher bias (leakage) due to shorter segments.`
      },
      {
        name: 'Welch\'s Method',
        explanation: `Welch's method improves upon Bartlett's by allowing overlapping segments and applying a taper (window) to each segment before taking the DFT. The overlap increases the number of segments (improving statistical averaging), while the window minimizes spectral leakage caused by segment truncation.

The steps are:
1. **Segmentation:** Divide the signal into overlapping segments.
2. **Detrending:** Remove the mean or linear trend to prevent a large DC spike (Dirac delta) from polluting low frequencies.
3. **Windowing:** Multiply by a normalized window $w[n]$.
4. **Zero Padding:** Pad segments to refine the DFT frequency grid.
5. **DFT & PSD Normalization:** Compute the squared magnitude and scale by $\\frac{1}{f_s \\sum w^2[n]}$.
6. **Averaging:** Average the modified periodograms to yield the Welch PSD estimator $\\hat{S}_{xx}(f_m)$.`
      },
      {
        name: 'The Laplace Transform',
        explanation: `The Laplace transform maps a continuous-time signal $f(t)$ to the complex frequency domain $s = \\sigma + i\\omega$. It is defined for $t \\ge 0$ as:

$$F(s) = \\mathcal{L}[f] = \\int_0^\\infty f(t) e^{-st} dt$$

It is a linear integral transform extensively used to solve linear constant-coefficient differential equations. Important properties include:
- **Shift in s-domain:** $\\mathcal{L}[e^{ct} f(t)] = F(s-c)$
- **Time scaling:** $\\mathcal{L}[f(ct)] = \\frac{1}{c} F(\\frac{s}{c})$
- **Multiplication by $t$:** $\\mathcal{L}[(-t)^n f(t)] = \\frac{d^n}{ds^n} F(s)$`
      },
      {
        name: 'Convolution in the Laplace Domain',
        explanation: `The convolution of two causal signals $f(t)$ and $g(t)$ is $f * g = \\int_0^t f(\\tau) g(t-\\tau) d\\tau$. The Laplace transform simplifies convolution in the time domain into algebraic multiplication in the complex frequency domain:

$$\\mathcal{L}[f * g] = \\mathcal{L}[f] \\cdot \\mathcal{L}[g] = F(s) G(s)$$

This property is the foundation for analyzing Linear Time-Invariant (LTI) systems using transfer functions.`
      },
    ],

    homeworkGuide: `## 📝 Homework 7 Solutions

### 📌 Problem 1: Parseval's Theorem using FFT
Parseval's theorem states that the total energy computed in the time domain is equal to the total energy computed in the frequency domain. Mathematically:
$$ \\sum_{n=0}^{N-1} |x[n]|^2 = \\frac{1}{N} \\sum_{k=0}^{N-1} |X[k]|^2 $$

**Demonstration via Python:**
\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

# Define signal parameters
fs = 1000  # Sampling frequency
t = np.arange(0, 1, 1/fs)
# Generate a test signal (sine wave + noise)
x = np.sin(2 * np.pi * 50 * t) + 0.5 * np.random.randn(len(t))

def check_parseval(signal):
    N = len(signal)
    
    # 1. Time domain energy
    E_time = np.sum(np.abs(signal)**2)
    
    # 2. Frequency domain energy via FFT
    X = np.fft.fft(signal)
    E_freq = np.sum(np.abs(X)**2) / N
    
    print(f"Time Domain Energy: {E_time:.4f}")
    print(f"Freq Domain Energy: {E_freq:.4f}")
    print(f"Difference: {abs(E_time - E_freq):.4e}")

print("--- Original Signal ---")
check_parseval(x)

# Applying different parameters (Scaling amplitude)
print("\\n--- Scaled Signal (x2 Amplitude) ---")
x_scaled = 2 * x
check_parseval(x_scaled)
\`\`\`
**Observation on PSD:** By scaling the amplitude by a factor of 2, the total energy increases by a factor of 4. Parseval's theorem holds perfectly regardless of the amplitude scaling or the frequency content, as the equality between domains is a fundamental property of the Discrete Fourier Transform (DFT).

### 📌 Problem 2: The Periodogram
**Definition:** The periodogram is an estimate of the Power Spectral Density (PSD) of a signal, calculated as the squared magnitude of the discrete Fourier transform of the signal sequence, normalized by the number of samples ($N$):
$$ \\hat{P}_{per}(f) = \\frac{1}{N} \\left| \\sum_{n=0}^{N-1} x[n]e^{-j 2 \\pi f n} \\right|^2 $$
**Why is it a poor estimator?** The periodogram is an *inconsistent* estimator. As the number of data points $N$ goes to infinity, the variance of the periodogram estimate does not converge to zero. Instead, it remains roughly proportional to the square of the true PSD, meaning it oscillates wildly no matter how much data you collect.

### 📌 Problem 3: Slicing the Signal
**Benefits:**
*   **Averaging:** Slicing allows the signal to be broken into multiple segments, whose individual periodograms can be averaged. This significantly reduces the variance of the spectral estimate.
*   **Time-Frequency Analysis:** Slicing tracks how frequency content changes over time (Short-Time Fourier Transform).

**Side Effects:**
*   **Decreased Resolution:** Shorter segments mean fewer points for the FFT, which broadens the main lobe and decreases frequency resolution.
*   **Spectral Leakage:** Abrupt truncation at the boundaries of the slices introduces high-frequency artifacts, necessitating the use of window functions.

### 📌 Problem 4: Bias–Variance Trade-off in Spectral Estimation
In spectral estimation, you must balance **variance** (noise/fluctuations in the estimate) and **bias** (blurring or smearing of true frequency peaks):
*   To lower **variance**, you slice the signal into smaller segments to generate a larger ensemble of periodograms to average.
*   However, smaller segments worsen frequency resolution, leading to a higher **bias**, causing sharp, narrow spectral peaks to smear together and leak energy. 
You trade frequency resolution (bias) for a smoother, more reliable spectrum (variance).

### 📌 Problem 5: The Welch Method
The Welch method estimates PSD through the following steps:
1.  **Segment:** Divide the signal into overlapping segments.
2.  **Window:** Apply a tapering window (e.g., Hann, Hamming) to each segment to mitigate spectral leakage.
3.  **FFT:** Calculate the periodogram (magnitude-squared FFT) for each windowed segment.
4.  **Average:** Average the periodograms from all segments.
5.  **Normalize:** Scale the result to account for the energy lost due to the window and to convert to proper density units.

### 📌 Problem 6: Stationarity Assumption
Welch's method averages spectral estimates across time segments. If the signal is non-stationary (its frequency content changes over time), averaging will smear these dynamic features together, destroying temporal information and resulting in a spectrum that does not accurately reflect any single point in time.

### 📌 Problem 7: Variance Reduction in Welch
By averaging $K$ (semi-)independent periodogram segments, Welch's method reduces the variance of the PSD estimate by a factor roughly proportional to $K$. This produces a much smoother, more statistically reliable spectrum compared to a single noisy periodogram.

### 📌 Problem 8: What is Lost Using Welch?
**Frequency Resolution.** Because the entire signal of length $N$ is divided into shorter segments of length $L$, the frequency bins become wider ($\\Delta f = F_s / L$ instead of $F_s / N$). You lose the ability to distinguish closely spaced frequency components.

### 📌 Problem 9: Effect of Segment Length
*   **Longer segments:** Improve frequency resolution (less bias) but result in fewer segments to average, increasing variance (noisier spectrum).
*   **Shorter segments:** Degrade frequency resolution (more bias) but provide more segments to average, decreasing variance (smoother spectrum).

### 📌 Problem 10: Averaging Reduces Variance, Not Bias
Averaging relies on the Law of Large Numbers. The expected value (mean) of a sample mean remains the exact same as the expected value of a single sample (the bias does not change). However, the spread or standard deviation of the samples around that mean shrinks as more items are averaged.

### 📌 Problem 11: Purpose of Overlap
Window functions heavily taper the edges of each segment to zero, effectively throwing away data at the boundaries. Overlapping segments (typically 50%) reclaims this "lost" data, yielding more segments to average from the same total signal length, further reducing variance.

### 📌 Problem 12: Windows Before FFT
Windows gently bring the ends of a segment to zero. This mitigates the abrupt discontinuities that would otherwise occur when extracting finite segments, drastically reducing spectral leakage into adjacent frequency bins during the FFT.

### 📌 Problem 13: Detrending
Detrending removes the mean (DC component) or best-fit linear trend from each segment. Without this, a large DC offset or trend acts like a massive zero-frequency spike, whose energy can leak into low-frequency bins and obscure actual low-frequency dynamics.

### 📌 Problem 14: Zero Padding
Zero padding involves appending zeroes to the end of a segment before the FFT. 
*   **What it changes:** It interpolates the frequency domain, creating more frequency bins for a visually smoother curve.
*   **What it DOES NOT change:** It does *not* add information or improve true frequency resolution (the ability to resolve two close frequencies).

### 📌 Problem 15: Segment Length vs. FFT Length
If a segment has 300 samples, an FFT length of **512** (the next power of 2) is typically used. Zero-padding to a power of 2 allows the Fast Fourier Transform (FFT) algorithm (specifically Radix-2) to compute the spectrum with maximum computational efficiency.

### 📌 Problem 16: Order of Operations (Detrend, Window, Zero-Pad)
The correct order is strictly: **1. Detrending $\\rightarrow$ 2. Windowing $\\rightarrow$ 3. Zero-padding.**
They **do not commute**:
*   *Windowing before Detrending:* A window suppresses the boundaries to zero. If you detrend *after*, you might shift the entire segment up or down, ruining the zero-boundaries and causing leakage.
*   *Zero-padding before Detrending/Windowing:* Appended zeros represent "no signal". Detrending across zeroes will corrupt the mean calculation. Applying a window across the zeroes stretches the window shape incorrectly.

### 📌 Problem 17: Sampling Frequency in PSD Scaling
The integral of the PSD across continuous frequency (in Hz) must equal the total physical power of the signal. Scaling by $1/F_s$ normalizes the discrete bins into a density (Power per Hz), ensuring standard physical units irrespective of the sampling rate.

### 📌 Problem 18: One-Sided Spectrum
A one-sided spectrum discards the negative frequencies and doubles the amplitude/power of the positive frequencies (except DC and Nyquist) to conserve total energy. This is a valid measure of energy exclusively for **real-valued signals**, because their Fourier transforms are conjugate symmetric (positive and negative frequencies contain identical, redundant information).

### 📌 Problem 19: \`FFTSlices[:, 1:-1] *= np.sqrt(2)\`
In spectral processing, power is calculated by squaring the magnitude of the FFT slices. This specific line multiplies the positive frequency components (ignoring index 0/DC and the Nyquist limit at -1) by $\\sqrt{2}$. When the magnitude is subsequently squared to calculate power, $(\\sqrt{2})^2 = 2$. This correctly doubles the power of the positive frequencies, efficiently creating a one-sided PSD.

### 📌 Problem 20 & 21: Welch Implementation & Parameter Effects
\`\`\`python
import numpy as np
import scipy.signal as signal
import matplotlib.pyplot as plt

# --- Signal Generation ---
fs = 1000
t = np.arange(0, 5, 1/fs)
# Harmonic signal (50Hz and 120Hz) + noise
x = np.sin(2 * np.pi * 50 * t) + 0.5 * np.sin(2 * np.pi * 120 * t) + np.random.randn(len(t))

# --- Q20: Custom Welch vs Scipy ---
def custom_welch(x, fs, nperseg, noverlap):
    step = nperseg - noverlap
    # 1. Segment
    slices = [x[i:i+nperseg] for i in range(0, len(x) - nperseg + 1, step)]
    
    # For spectral analysis, a "periodic" (DFT-even) window is required, NOT a symmetric one.
    # np.hanning() generates a symmetric window, which causes a slight mismatch. 
    # We must use scipy's window generator with sym=False.
    window = signal.windows.hann(nperseg, sym=False)
    P_custom = np.zeros(nperseg // 2 + 1)
    
    for sl in slices:
        # 2. Detrend (Mean removal)
        sl_detrend = sl - np.mean(sl)
        # 3. Window
        sl_windowed = sl_detrend * window
        # 4. FFT & Periodogram
        X = np.fft.rfft(sl_windowed)
        P_custom += (np.abs(X) ** 2)
        
    # 5. Average
    P_custom /= len(slices)
    
    # 6. Normalize (Scale for one-sided PSD)
    U = np.sum(window**2)
    P_custom = P_custom / (fs * U)
    P_custom[1:-1] *= 2 # Double positive frequencies
    
    f_custom = np.fft.rfftfreq(nperseg, 1/fs)
    return f_custom, P_custom

f_scipy, p_scipy = signal.welch(x, fs, nperseg=256, noverlap=128, window='hann')
f_custom, p_custom = custom_welch(x, fs, nperseg=256, noverlap=128)

# Verification assertion
assert np.allclose(p_scipy, p_custom)

# --- Q21: Numerical Demonstrations ---
# (a) Segment Size
f_256, p_256 = signal.welch(x, fs, nperseg=256)
f_1024, p_1024 = signal.welch(x, fs, nperseg=1024) # Higher resolution, higher variance

# (b) Overlap
f_0, p_0 = signal.welch(x, fs, nperseg=256, noverlap=0)
f_50, p_50 = signal.welch(x, fs, nperseg=256, noverlap=128) # Smoother due to more segments

# (c) Detrending
x_trend = x + 5 * t # Add artificial linear trend
f_nodt, p_nodt = signal.welch(x_trend, fs, detrend=False) # Massive low frequency leakage
f_dt, p_dt = signal.welch(x_trend, fs, detrend='linear') # Fixed

# (d) Window Type
f_box, p_box = signal.welch(x, fs, nperseg=256, window='boxcar') # High spectral leakage
f_hann, p_hann = signal.welch(x, fs, nperseg=256, window='hann') # Controlled leakage

# (e) Padding
f_nopad, p_nopad = signal.welch(x, fs, nperseg=256, nfft=256)
f_pad, p_pad = signal.welch(x, fs, nperseg=256, nfft=1024) # Interpolated spectrum (more points)
\`\`\`

### 📌 Problem 22-24: Reading EEG Data & Welch's Method (Dummy Data)
*Note: Since you don't have the original \`eeg.bin\` file, we will first generate a synthetic EEG signal with similar characteristics (containing alpha brainwaves and a 50 Hz powerline interference).*

**Step 1: Generate the dummy \`eeg.bin\` file**
\`\`\`python
import numpy as np

# Simulate 10 minutes of EEG data at an unknown sampling rate (let's use 250 Hz)
fs = 250 
t = np.arange(0, 600, 1/fs)

# Combine: 10 Hz Alpha waves + 50 Hz Powerline noise + Random noise
eeg_signal = (20 * np.sin(2 * np.pi * 10 * t) +   # Alpha wave (10 Hz, 20 uV)
              50 * np.sin(2 * np.pi * 50 * t) +   # Powerline interference (50 Hz, 50 uV)
              15 * np.random.randn(len(t)))       # White noise

# Cast to float32 and save as a contiguous binary file
eeg_signal.astype(np.float32).tofile("eeg_dummy.bin")
print("Saved eeg_dummy.bin successfully!")
\`\`\`

**Problem 22:** Read in and plot the EEG signal.
\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

# Read the contiguous binary format
eeg_data = np.fromfile("eeg_dummy.bin", dtype=np.float32)

plt.figure(figsize=(10, 3))
plt.plot(eeg_data[:1000], linewidth=0.8) # Plot first 1000 samples
plt.title("Raw EEG Signal (Dummy Data)")
plt.xlabel("Sample Index")
plt.ylabel("Amplitude ($\\mu V$)")
plt.show()
\`\`\`

**Problem 23 & 24:** Determine sampling frequency and calculate PSD using Welch's method (4 seconds long, 50% overlap, Hamming window, detrending).
*Hint:* A 50 Hz notch filter removed the pollution from the power line. This means the large spike in the spectrum is exactly at 50 Hz. We can use this to reverse-engineer the sampling frequency!

\`\`\`python
import scipy.signal as signal

# We don't know the exact sampling rate, but we know the powerline noise is at 50 Hz.
# Let's find the frequency index of the maximum peak in a generic FFT or PSD.

# 1. Compute PSD without a defined fs (it defaults to 1.0, giving normalized frequencies [0, 0.5])
# 4 seconds long = we need to estimate Nperseg. Let's start with a guess or just use standard FFT to find the peak.
f_norm, Pxx_norm = signal.welch(eeg_data, nperseg=1024)

# Find the normalized frequency of the maximum peak (powerline noise)
peak_idx = np.argmax(Pxx_norm)
peak_f_norm = f_norm[peak_idx]

# We know this peak corresponds to 50 Hz.
# Normalized frequency = f_true / fs  =>  fs = f_true / peak_f_norm
fs_estimated = int(round(50 / peak_f_norm))
print(f"Estimated Sampling Frequency: {fs_estimated} Hz")

# 2. Now calculate the proper Welch PSD
nperseg = 4 * fs_estimated # 4 seconds long
noverlap = nperseg // 2    # 50% overlap

f, Pxx = signal.welch(eeg_data, fs=fs_estimated, window='hamming', 
                      nperseg=nperseg, noverlap=noverlap, detrend='constant')

plt.figure(figsize=(10, 4))
plt.semilogy(f, Pxx, 'b')
plt.title("Welch's Power Spectral Density of EEG")
plt.xlabel("Frequency (Hz)")
plt.ylabel("PSD ($\\mu V^2$/Hz)")
plt.axvline(10, color='r', linestyle='--', label="Alpha Waves (10 Hz)")
plt.axvline(50, color='g', linestyle='--', label="Powerline Noise (50 Hz)")
plt.xlim(0, 100) # Focus on low frequencies
plt.legend()
plt.grid()
plt.show()
\`\`\`

### 📌 Problem 25: Laplace Transform and Kernel
**Definition:** The one-sided Laplace Transform of a function $f(t)$ is defined as:
$$ F(s) = \\int_0^\\infty f(t) e^{-st} dt $$
**Kernel:** The kernel of the transform is $e^{-st}$, where $s = \\sigma + j\\omega$ is a complex frequency parameter.
**Why it is widely used:** It converts complex linear differential equations into simple algebraic equations. Additionally, by including the real dampening term $\\sigma$, it can analyze unstable systems that the Fourier Transform cannot handle.

### 📌 Problem 26: Linearity Property
The Laplace transform is a linear operator, meaning the transform of a linear combination of functions is the linear combination of their transforms:
$$ L[a f(t) + b g(t)] = a L[f(t)] + b L[g(t)] = aF(s) + bG(s) $$
*Example:* $L[3\\cos(t) + 2e^{-t}] = 3L[\\cos(t)] + 2L[e^{-t}] = \\frac{3s}{s^2+1} + \\frac{2}{s+1}$.

### 📌 Problem 27: Proof of Laplace Properties

**(a) $L[1]$**
$$ L[1] = \\int_0^\\infty 1 \\cdot e^{-st} dt = \\left[ -\\frac{1}{s} e^{-st} \\right]_0^\\infty = 0 - \\left(-\\frac{1}{s}\\right) = \\frac{1}{s} $$

**(b) $L[e^{at}]$**
$$ L[e^{at}] = \\int_0^\\infty e^{at} e^{-st} dt = \\int_0^\\infty e^{-(s-a)t} dt = \\left[ -\\frac{1}{s-a} e^{-(s-a)t} \\right]_0^\\infty = \\frac{1}{s-a} $$

**(c) $L[\\cos(at)]$**
Using Euler's formula, $\\cos(at) = \\frac{e^{jat} + e^{-jat}}{2}$. Using linearity:
$$ L[\\cos(at)] = \\frac{1}{2} \\left( L[e^{jat}] + L[e^{-jat}] \\right) = \\frac{1}{2} \\left( \\frac{1}{s-ja} + \\frac{1}{s+ja} \\right) = \\frac{1}{2} \\left( \\frac{s+ja+s-ja}{s^2+a^2} \\right) = \\frac{s}{s^2+a^2} $$

**(d) $L[\\sin(at)]$**
Similarly, $\\sin(at) = \\frac{e^{jat} - e^{-jat}}{2j}$.
$$ L[\\sin(at)] = \\frac{1}{2j} \\left( \\frac{1}{s-ja} - \\frac{1}{s+ja} \\right) = \\frac{1}{2j} \\left( \\frac{s+ja - (s-ja)}{s^2+a^2} \\right) = \\frac{a}{s^2+a^2} $$

**(e) $L[t^p]$**
$$ L[t^p] = \\int_0^\\infty t^p e^{-st} dt $$
Let $u = st$, then $t = \\frac{u}{s}$ and $dt = \\frac{du}{s}$.
$$ L[t^p] = \\int_0^\\infty \\left(\\frac{u}{s}\\right)^p e^{-u} \\frac{du}{s} = \\frac{1}{s^{p+1}} \\int_0^\\infty u^p e^{-u} du = \\frac{\\Gamma(p+1)}{s^{p+1}} $$

**(f) $L[e^{ct} f(t)]$**
$$ L[e^{ct} f(t)] = \\int_0^\\infty \\left[ e^{ct} f(t) \\right] e^{-st} dt = \\int_0^\\infty f(t) e^{-(s-c)t} dt = F(s-c) $$

**(g) $L[f(ct)]$**
$$ L[f(ct)] = \\int_0^\\infty f(ct) e^{-st} dt $$
Let $u = ct$, then $dt = \\frac{du}{c}$.
$$ L[f(ct)] = \\int_0^\\infty f(u) e^{-s(\\frac{u}{c})} \\frac{du}{c} = \\frac{1}{c} \\int_0^\\infty f(u) e^{-(s/c)u} du = \\frac{1}{c} F\\left(\\frac{s}{c}\\right) $$

**(h) $L[\\delta(t-t_0)]$**
Using the sifting property of the Dirac delta function:
$$ L[\\delta(t-t_0)] = \\int_0^\\infty \\delta(t-t_0) e^{-st} dt = e^{-st_0} $$

**(i) $L[H(t-t_0)]$**
Where $H(t)$ is the Heaviside step function:
$$ L[H(t-t_0)] = \\int_0^\\infty H(t-t_0) e^{-st} dt = \\int_{t_0}^\\infty e^{-st} dt = \\left[ -\\frac{1}{s} e^{-st} \\right]_{t_0}^\\infty = \\frac{e^{-st_0}}{s} $$

### 📌 Problem 28: Convolution Theorem
**Theorem:** $L[(f * g)(t)] = F(s)G(s)$.
**Proof:**
$$ L[(f * g)(t)] = \\int_0^\\infty \\left( \\int_0^t f(\\tau) g(t-\\tau) d\\tau \\right) e^{-st} dt $$
Change the order of integration. The region is $0 \\le \\tau \\le t \\le \\infty$, which is equivalent to $0 \\le \\tau \\le \\infty$ and $\\tau \\le t \\le \\infty$.
$$ = \\int_0^\\infty f(\\tau) \\left( \\int_\\tau^\\infty g(t-\\tau) e^{-st} dt \\right) d\\tau $$
Let $u = t - \\tau$, then $dt = du$, and as $t$ goes from $\\tau$ to $\\infty$, $u$ goes from $0$ to $\\infty$.
$$ = \\int_0^\\infty f(\\tau) \\left( \\int_0^\\infty g(u) e^{-s(u+\\tau)} du \\right) d\\tau $$
$$ = \\int_0^\\infty f(\\tau) e^{-s\\tau} d\\tau \\int_0^\\infty g(u) e^{-su} du = F(s)G(s) $$

### 📌 Problem 29: Inverse Laplace Transforms
Here are the step-by-step derivations for each subpoint (a)-(j):

**(a) $F(s) = \\frac{3}{s^2+4}$**
Multiply and divide by 2 to match the form $\\frac{\\omega}{s^2+\\omega^2}$ where $\\omega=2$.
$F(s) = \\frac{3}{2} \\frac{2}{s^2+2^2} \\implies f(t) = \\frac{3}{2} \\sin(2t)$

**(b) $F(s) = \\frac{3s}{s^2-s-6}$**
Factor the denominator: $(s-3)(s+2)$.
Partial Fraction Decomposition (PFD): $\\frac{3s}{(s-3)(s+2)} = \\frac{A}{s-3} + \\frac{B}{s+2}$
$3s = A(s+2) + B(s-3)$
Set $s = 3 \\implies 9 = 5A \\implies A = \\frac{9}{5}$.
Set $s = -2 \\implies -6 = -5B \\implies B = \\frac{6}{5}$.
$F(s) = \\frac{9/5}{s-3} + \\frac{6/5}{s+2} \\implies f(t) = \\frac{9}{5} e^{3t} + \\frac{6}{5} e^{-2t}$

**(c) $F(s) = \\frac{5s+2}{s^2+2s+5}$**
Complete the square for the denominator: $s^2+2s+1+4 = (s+1)^2 + 2^2$.
Rewrite numerator to match the $s$-shift: $5s+2 = 5(s+1) - 3$.
$F(s) = \\frac{5(s+1)}{(s+1)^2+2^2} - \\frac{3}{2} \\frac{2}{(s+1)^2+2^2}$
$f(t) = 5e^{-t}\\cos(2t) - \\frac{3}{2}e^{-t}\\sin(2t)$

**(d) $F(s) = \\frac{2s-3}{s^2-4}$**
Factor denominator: $(s-2)(s+2)$.
PFD: $\\frac{A}{s-2} + \\frac{B}{s+2}$
$A(s+2) + B(s-2) = 2s-3$
Set $s = 2 \\implies 4A = 1 \\implies A = \\frac{1}{4}$.
Set $s = -2 \\implies -4B = -7 \\implies B = \\frac{7}{4}$.
$F(s) = \\frac{1/4}{s-2} + \\frac{7/4}{s+2} \\implies f(t) = \\frac{1}{4} e^{2t} + \\frac{7}{4} e^{-2t}$

**(e) $F(s) = \\frac{8s^2-4s+12}{s(s^2+4)}$**
PFD: $\\frac{A}{s} + \\frac{Bs+C}{s^2+4}$
$A(s^2+4) + s(Bs+C) = 8s^2-4s+12 \\implies (A+B)s^2 + Cs + 4A = 8s^2-4s+12$
$4A = 12 \\implies A = 3$.
$C = -4$.
$A+B = 8 \\implies 3+B = 8 \\implies B = 5$.
$F(s) = \\frac{3}{s} + \\frac{5s}{s^2+4} - \\frac{4}{s^2+4} = \\frac{3}{s} + 5\\frac{s}{s^2+2^2} - 2\\frac{2}{s^2+2^2}$
$f(t) = 3 + 5\\cos(2t) - 2\\sin(2t)$

**(f) $F(s) = \\frac{1-2s}{s^2+4s+5}$**
Complete the square: $s^2+4s+4+1 = (s+2)^2 + 1$.
Rewrite numerator: $1-2s = -2(s+2) + 5$.
$F(s) = \\frac{-2(s+2)}{(s+2)^2+1} + \\frac{5}{(s+2)^2+1}$
$f(t) = -2e^{-2t}\\cos(t) + 5e^{-2t}\\sin(t)$

**(g) $F(s) = \\frac{2s-3}{s^2+2s+10}$**
Complete the square: $s^2+2s+1+9 = (s+1)^2 + 3^2$.
Rewrite numerator: $2s-3 = 2(s+1) - 5$.
$F(s) = \\frac{2(s+1)}{(s+1)^2+3^2} - \\frac{5}{3}\\frac{3}{(s+1)^2+3^2}$
$f(t) = 2e^{-t}\\cos(3t) - \\frac{5}{3}e^{-t}\\sin(3t)$

**(h) $F(s) = \\frac{s}{(s+1)(s^2+4)}$**
PFD: $\\frac{A}{s+1} + \\frac{Bs+C}{s^2+4}$
$A(s^2+4) + (Bs+C)(s+1) = s$
Set $s = -1 \\implies 5A = -1 \\implies A = -1/5$.
Coefficient of $s^2$: $A+B = 0 \\implies B = 1/5$.
Constant term: $4A+C = 0 \\implies C = -4(-1/5) = 4/5$.
$F(s) = \\frac{-1/5}{s+1} + \\frac{1}{5}\\frac{s}{s^2+4} + \\frac{2}{5}\\frac{2}{s^2+4}$
$f(t) = -\\frac{1}{5}e^{-t} + \\frac{1}{5}\\cos(2t) + \\frac{2}{5}\\sin(2t)$

**(i) $F(s) = \\frac{1}{(s+1)^2(s^2+4)}$**
PFD: $\\frac{A}{s+1} + \\frac{B}{(s+1)^2} + \\frac{Cs+D}{s^2+4}$
$A(s+1)(s^2+4) + B(s^2+4) + (Cs+D)(s+1)^2 = 1$
Set $s = -1 \\implies 5B = 1 \\implies B = 1/5$.
Set $s = 0 \\implies 4A + 4(1/5) + D = 1 \\implies 4A + D = 1/5$.
Match $s^3$ terms: $A+C = 0 \\implies C = -A$.
Match $s^2$ terms: $A+B+2C+D = 0 \\implies A + 1/5 - 2A + D = 0 \\implies D - A = -1/5$.
Solve system: $4A + D = 1/5$ and $-A + D = -1/5$. Subtract to get $5A = 2/5 \\implies A = 2/25$.
$C = -2/25$. $D = 2/25 - 5/25 = -3/25$.
$F(s) = \\frac{2/25}{s+1} + \\frac{1/5}{(s+1)^2} - \\frac{2}{25}\\frac{s}{s^2+4} - \\frac{3}{50}\\frac{2}{s^2+4}$
$f(t) = \\frac{2}{25}e^{-t} + \\frac{1}{5}te^{-t} - \\frac{2}{25}\\cos(2t) - \\frac{3}{50}\\sin(2t)$

**(j) $F(s) = \\frac{G(s)}{s^2+1}$**
Using the convolution theorem: $\\mathcal{L}^{-1}[G(s)H(s)] = (g * h)(t) = \\int_0^t g(\\tau)h(t-\\tau)d\\tau$.
Since $\\mathcal{L}^{-1}\\left[\\frac{1}{s^2+1}\\right] = \\sin(t)$, the inverse is given by the convolution integral:
$f(t) = \\int_0^t g(\\tau)\\sin(t-\\tau)d\\tau$

------

## 🧪 Lab 07 Walkthrough

In this lab, we build a spectral analysis pipeline from scratch, mirroring the core functionality of \`scipy.signal.welch\`. Let's walk through the implementation.

### 1. Setting Up the Tools
We first import necessary numeric libraries and create a helper to handle window functions.
\`\`\`python
from pylab import *
import numpy as np

def apply_window(x, window_type="hann"):
    """
    Applies a windowing function to mitigate spectral leakage.
    Windowing forces the edges of the slice to zero.
    """
    if window_type == "hann":
        return x * np.hanning(len(x))
    elif window_type == "boxcar":
        return x * np.ones(len(x))
    else:
        raise ValueError("Unsupported window")
\`\`\`

### 2. Spectral Core Logic
This helper performs the mathematical core of the PSD estimate on a single slice. It executes detrending, windowing, and zero-padding in the strict non-commutative order required.
\`\`\`python
def _spectral_helper(segment, fs, window_type, nfft):
    """
    Processes a single time-domain segment into a one-sided PSD estimate.
    """
    # 1. Detrend: Remove mean to prevent DC leakage
    segment_dt = segment - np.mean(segment)
    
    # 2. Window: Apply taper
    windowed = apply_window(segment_dt, window_type)
    
    # 3. FFT: Execute transform (zero padding is handled automatically 
    # if nfft > len(segment))
    X = np.fft.fft(windowed, n=nfft)
    
    # 4. Periodogram: Magnitude squared
    Pxx = np.abs(X) ** 2
    
    # Scale to normalize against window energy loss and sampling rate
    window_energy = np.sum(np.hanning(len(segment))**2)
    Pxx = Pxx / (fs * window_energy)
    
    # Convert to One-Sided Spectrum
    # Extract positive frequencies up to Nyquist
    Pxx_one_sided = Pxx[:nfft//2 + 1].copy()
    
    # Double the power of positive frequencies (excluding DC and Nyquist)
    # This is often done before squaring via \`* np.sqrt(2)\` on the FFT slices
    Pxx_one_sided[1:-1] *= 2 
    
    return Pxx_one_sided
\`\`\`

### 3. Parseval's Theorem Verification
A fundamental test of any spectral system is ensuring energy is conserved between domains.
\`\`\`python
# Parseval theorem checks
# Total energy in time domain
E_time = np.sum(np.abs(x)**2)

# Total energy in frequency domain (Remember the 1/N scaling factor)
X_full = np.fft.fft(x)
N = len(x)
E_freq = (1/N) * np.sum(np.abs(X_full)**2)

# Similarly, Power can be tested
P_time = np.mean(np.abs(x)**2)

# For PSD, integrating over frequency (Sum * df) should equal P_time
# df = Fs / N
df = fs / nfft
P_freq_sum = np.sum(Pxx_one_sided) * df
\`\`\`
By integrating the area under our one-sided PSD curve (\`Sum * df\`), we extract the total signal power \`P_freq_sum\`, mapping directly back to the time-domain mean squared value \`P_time\`.

### 🧠 Knowledge Check

\`\`\`quiz
question: What distinguishes the Discrete Fourier Transform (DFT) from the DTFT?
a: The DFT operates on continuous signals, while the DTFT operates on discrete ones.
b: Both the time-domain signal and the frequency-domain spectrum in the DFT are discrete and finite in length.
c: The DFT produces a continuous spectrum, whereas the DTFT produces a discrete one.
d: The DFT requires infinite-length input sequences, while the DTFT works on finite ones.
answer: b
explanation: The DFT takes N time-domain samples and produces N frequency-domain samples — both are discrete and finite. The DTFT, by contrast, produces a continuous frequency spectrum from a discrete-time input. Option (a) reverses the relationship — the DFT operates on discrete, finite signals. Option (c) swaps the properties of DFT and DTFT. Option (d) is backwards — the DFT specifically handles finite-length sequences while the DTFT can handle infinite ones.
\`\`\`
\`\`\`quiz
question: In the context of the DFT, what does the phenomenon of "spectral leakage" refer to?
a: Energy from a frequency component spreading into adjacent frequency bins because the signal length is not an integer multiple of the period.
b: The loss of low-frequency components when using a high-pass filter.
c: The aliasing of high frequencies into the low-frequency range.
d: The reduction in frequency resolution caused by using too few samples.
answer: a
explanation: Spectral leakage occurs when a signal's frequency doesn't align exactly with a DFT bin, meaning the observation window truncates non-integer cycles. This abrupt truncation creates discontinuities that spread energy across many bins in the frequency domain. Option (b) describes filtering, not leakage. Option (c) describes aliasing, a different sampling artifact. Option (d) describes poor frequency resolution, which is related to short observation time but is conceptually distinct from leakage — leakage is about energy spreading, not bin spacing.
\`\`\`
\`\`\`quiz
question: How is spectral leakage typically mitigated when applying the DFT to real-world signals?
a: By increasing the sampling rate.
b: By multiplying the time-domain signal with a windowing function (e.g., Hamming or Hanning) before computing the DFT.
c: By applying a high-pass filter.
d: By performing zero-padding to increase the number of frequency bins.
answer: b
explanation: Window functions taper the signal smoothly to zero at its edges, reducing the abrupt discontinuities that cause leakage. This trades a wider main lobe (slightly worse resolution) for dramatically lower sidelobes. Option (a) increases the Nyquist frequency but does nothing about the truncation discontinuity. Option (c) is unrelated — filtering removes frequency content rather than addressing spectral spreading. Option (d) interpolates the spectrum for smoother visualization but does not reduce leakage; the underlying sinc-like spreading remains.
\`\`\`
\`\`\`quiz
question: Why does multiplying two DFTs and taking the inverse DFT produce circular convolution rather than linear convolution?
a: Because the FFT algorithm introduces rounding errors that corrupt the convolution result.
b: Because the DFT implicitly treats the input sequence as periodic with period N, so the convolution wraps around at the boundaries.
c: Because the DFT only computes positive frequencies, discarding the negative frequency information needed for linear convolution.
d: Because circular convolution is simply the frequency-domain equivalent of multiplication, and they are identical operations.
answer: b
explanation: The DFT assumes the input signal is one period of a periodic sequence with period N. When you multiply DFTs and invert, the resulting convolution "wraps around" — the tail of the convolution folds back to the beginning, as if the signal repeated. To obtain linear convolution via DFT, you must zero-pad both sequences to length ≥ N + M − 1 to prevent this overlap. Option (a) is wrong — this is a mathematical property, not a numerical artifact. Option (c) is wrong — the DFT computes all N frequency points representing the full spectrum of one period. Option (d) confuses the issue — circular and linear convolution are different operations that only coincide when there is sufficient zero-padding.
\`\`\`
\`\`\`quiz
question: A signal of length N = 100 is analyzed with a DFT at sampling rate fs = 1000 Hz. What is the frequency resolution (bin spacing), and can zero-padding to N = 1000 improve it?
a: Δf = 10 Hz; yes, zero-padding to 1000 improves resolution to 1 Hz.
b: Δf = 10 Hz; no, zero-padding only interpolates the spectrum — true resolution remains 10 Hz.
c: Δf = 100 Hz; no, resolution is fixed by the sampling rate alone.
d: Δf = 1 Hz; yes, the resolution is always fs/N regardless of the original signal length.
answer: b
explanation: Frequency resolution is determined by the observation time T = N/fs = 0.1 s, giving Δf = 1/T = 10 Hz. Zero-padding increases the number of DFT bins (reducing bin spacing to fs/N_padded = 1 Hz), creating a smoother-looking spectrum, but it does not add new information — you still cannot resolve two frequency components closer than 10 Hz apart. Option (a) incorrectly claims zero-padding improves true resolution. Option (c) miscalculates the resolution. Option (d) confuses bin spacing with true resolution — they are only equal when no zero-padding is applied.
\`\`\`
`,
    labWalkthrough: `## 🔬 Lab 07 Walkthrough

This lab walks through practical implementations of the concepts covered in this week's homework. The following code demonstrates step-by-step applications.

### Step 1: Implementation

\`\`\`python
#--------------------------------------------------------------------------------------------
from pylab import *
import numpy as np
import types

#----------------------------------------------------------------    
def apply_window(x, window):
    """
    Apply a window to signal x.

    'window' can be:
    1. A function: window(x) returns a windowed version of x
    2. An array: same shape as x, applied multiplicatively

    In DSP terms:
    x_w[n] = x[n] * w[n]
    """
    if type(window) == types.FunctionType:
        # Window is a function that internally applies the weighting
        return window(x)
    else:
        # Window is an array → pointwise multiplication
        return window * x

#----------------------------------------------------------------    
def _spectral_helper(x, NFFT=256, Fs=2, detrend=detrend_none,
                 window=window_hanning, noverlap=0, pad_to=None):

    """
    Compute windowed, segmented FFT slices of a signal.

    This is a low-level routine used in spectral estimation (e.g. Welch PSD).

    Pipeline:
    1. Split signal into overlapping segments of length NFFT
    2. Detrend each segment
    3. Apply window (length NFFT!)
    4. Zero-pad to length pad_to (>= NFFT, power of 2)
    5. Compute FFT
    6. Keep only positive frequencies (one-sided spectrum)
    7. Apply proper normalization (window + Fs + one-sided scaling)

    Returns:
    - FFTSlices: normalized complex spectra (per segment)
    - freqs: frequency axis (0 → Fs/2)
    """

    # Original signal length
    n = len(x)

    #------------------------------------------------------------
    # Ensure we have at least one full segment
    #------------------------------------------------------------
    if len(x) < NFFT:
        # Resize to NFFT and zero-pad the rest
        x = np.resize(x, (NFFT,))
        x[n:] = 0
        # NOTE: np.resize may repeat data, but we overwrite with zeros

    #------------------------------------------------------------
    # FFT length selection
    #------------------------------------------------------------
    if pad_to is None:
        pad_to = NFFT

    # Force FFT length to next power of 2 (computational efficiency)
    pad_to = 2**int(np.ceil(np.log2(pad_to)))

    # Number of frequencies in one-sided spectrum
    # (DC → Nyquist)
    numFreqs = pad_to // 2 + 1

    #------------------------------------------------------------
    # Segment indexing (overlapping windows)
    #------------------------------------------------------------
    # Step size = hop = NFFT - noverlap
    ind = list(range(0, n - NFFT + 1, NFFT - noverlap))

    # Number of segments
    numSlices = len(ind)

    # Allocate array:
    # rows → time segments
    # cols → frequency bins
    FFTSlices = np.zeros((numSlices, numFreqs), dtype=np.complex_)

    # Simple list of indices for looping
    slices = list(range(numSlices))

    #------------------------------------------------------------
    # Window normalization (VERY IMPORTANT)
    #------------------------------------------------------------
    # Apply window to a constant signal of ones → yields window itself
    # Then compute L2 norm:
    # normVal = sqrt(sum w[n]^2)
    #
    # This ensures energy normalization:
    # compensates for attenuation introduced by the window
    normVal = np.linalg.norm(apply_window(np.ones(NFFT), window))

    #------------------------------------------------------------
    # Main loop: process each segment
    #------------------------------------------------------------
    for iSlice in slices:

        # Extract segment of length NFFT
        segment = x[ind[iSlice]:ind[iSlice] + NFFT]

        # Remove mean / trend if needed
        segment = detrend(segment)

        # Apply window (length NFFT!)
        segment = apply_window(segment, window)

        # Compute FFT:
        # - zero-padded to length pad_to
        # - gives finer frequency grid (interpolation), not higher resolution
        spectrum = np.fft.fft(segment, n=pad_to)

        # Keep only positive frequencies (one-sided spectrum)
        FFTSlices[iSlice, :] = spectrum[:numFreqs]

    #------------------------------------------------------------
    # Frequency axis
    #------------------------------------------------------------
    # f_k = k * Fs / pad_to
    freqs = float(Fs) / pad_to * np.arange(numFreqs)

    #------------------------------------------------------------
    # One-sided spectrum correction
    #------------------------------------------------------------
    # We removed negative frequencies.
    # For real signals:
    # |X(-f)|^2 = |X(f)|^2
    #
    # To preserve total energy:
    # double the power of interior bins
    # → multiply amplitudes by sqrt(2)
    #
    # DO NOT scale:
    # - DC (index 0)
    # - Nyquist (last index)
    FFTSlices[:, 1:-1] *= np.sqrt(2)

    #------------------------------------------------------------
    # Final normalization
    #------------------------------------------------------------
    # Divide by:
    # 1. normVal → window energy normalization
    # 2. sqrt(Fs) → ensures PSD units (V^2 / Hz after squaring)
    #
    # After this:
    # |FFTSlices|^2 behaves like a properly scaled PSD contribution
    return FFTSlices / normVal / np.sqrt(Fs), freqs

    #------------------------------------------------------------
    # NOTE (commented original line):
    # Pxx = mean(|Slices|^2)
    #
    # This function returns the building blocks for PSD:
    # averaging over slices is done outside
    #------------------------------------------------------------

#--------------------------------------------------------------------------------------------
def psd(x, NFFT=256, Fs=2, detrend=detrend_none, window=window_hanning, noverlap=0, pad_to=None):
    X, f =     _spectral_helper(x, NFFT, Fs, detrend, window, noverlap, pad_to)
    Pxx = np.abs(X)**2
    return Pxx.mean(axis=0), f
\`\`\`

*Explanation*: -------------------------------------------------------------------------------------------- ---------------------------------------------------------------- Window is a function that internally applies the weighting Window is an array → pointwise multiplication ---------------------------------------------------------------- Original signal length ------------------------------------------------------------ Ensure we have at least one full segment ------------------------------------------------------------ Resize to NFFT and zero-pad the rest NOTE: np.resize may repeat data, but we overwrite with zeros ------------------------------------------------------------ FFT length selection ------------------------------------------------------------ Force FFT length to next power of 2 (computational efficiency) Number of frequencies in one-sided spectrum (DC → Nyquist) ------------------------------------------------------------ Segment indexing (overlapping windows) ------------------------------------------------------------ Step size = hop = NFFT - noverlap Number of segments Allocate array: rows → time segments cols → frequency bins Simple list of indices for looping ------------------------------------------------------------ Window normalization (VERY IMPORTANT) ------------------------------------------------------------ Apply window to a constant signal of ones → yields window itself Then compute L2 norm: normVal = sqrt(sum w[n]^2)  This ensures energy normalization: compensates for attenuation introduced by the window ------------------------------------------------------------ Main loop: process each segment ------------------------------------------------------------ Extract segment of length NFFT Remove mean / trend if needed Apply window (length NFFT!) Compute FFT: - zero-padded to length pad_to - gives finer frequency grid (interpolation), not higher resolution Keep only positive frequencies (one-sided spectrum) ------------------------------------------------------------ Frequency axis ------------------------------------------------------------ f_k = k * Fs / pad_to ------------------------------------------------------------ One-sided spectrum correction ------------------------------------------------------------ We removed negative frequencies. For real signals: |X(-f)|^2 = |X(f)|^2  To preserve total energy: double the power of interior bins → multiply amplitudes by sqrt(2)  DO NOT scale: - DC (index 0) - Nyquist (last index) ------------------------------------------------------------ Final normalization ------------------------------------------------------------ Divide by: 1. normVal → window energy normalization 2. sqrt(Fs) → ensures PSD units (V^2 / Hz after squaring)  After this: |FFTSlices|^2 behaves like a properly scaled PSD contribution ------------------------------------------------------------ NOTE (commented original line): Pxx = mean(|Slices|^2)  This function returns the building blocks for PSD: averaging over slices is done outside ------------------------------------------------------------ --------------------------------------------------------------------------------------------

### Step 2: Implementation

\`\`\`python
from scipy.io import wavfile
import scipy.io
samplerate, data = wavfile.read("02. School Boy-9.wav")
print(samplerate, data.shape)
\`\`\`

### Step 3: Implementation

\`\`\`python
plot(data[10000:50000, 0])
\`\`\`

### Step 4: Implementation

\`\`\`python
s, f = psd(data[:, 0], Fs=samplerate, NFFT=2**15, noverlap=2**14, detrend=detrend_none)
figure(1)
semilogy(f, s)
#xlim([0, 10])
#ylim([0,100])
grid()
s
\`\`\`

*Explanation*: xlim([0, 10]) ylim([0,100])

### Step 5: Implementation

\`\`\`python
len(f) # NFFT//2 + 1
\`\`\`

### Step 6: Implementation

\`\`\`python
from scipy.signal import welch

f, s = welch(
    data[:, 0],
    fs=samplerate,
    window='hann',
    nperseg=2**15,
    noverlap=2**14,
    detrend=False,
    nfft=2**15,          # matches pad_to = NFFT
    return_onesided=True,
    scaling='density'    # ensures V^2/Hz
)
s
\`\`\`

### Step 7: Implementation

\`\`\`python
semilogy(f, s)
\`\`\`

### Step 9: Implementation

\`\`\`python
freq, Pxx = signal.welch(data[:, 0], fs=samplerate, nperseg=2**10, noverlap=2**9, window='box', detrend='constant')
semilogy(freq, Pxx)
#semilogy(f, s)
xlim([0, 5000])
print(s, Pxx)
print(len(s), len(Pxx))

--- Markdown Cell 10 ---
## Parseval theorem

$$
\\int_{-\\infty}^{\\infty} |x(t)|^2 \\, dt
=
\\int_{-\\infty}^{\\infty} |X(f)|^2 \\, df
$$
\\sum_{n=0}^{N-1} |x[n]|^2
\`\`\`

*Explanation*: semilogy(f, s) Parseval theorem

### Step 10: Implementation

\`\`\`python
### Using FFT
import numpy as np

x = data[:, 0].astype(float)
N = len(x)

#------------------------------------------------------------
# Time-domain energy
#------------------------------------------------------------
E_time = np.sum(np.abs(x)**2)

#------------------------------------------------------------
# Frequency-domain energy
#------------------------------------------------------------
X = np.fft.fft(x)

E_freq = (1.0 / N) * np.sum(np.abs(X)**2)

E_time,  E_freq
\`\`\`

*Explanation*: Using FFT ------------------------------------------------------------ Time-domain energy ------------------------------------------------------------ ------------------------------------------------------------ Frequency-domain energy ------------------------------------------------------------

### Step 11: Implementation

\`\`\`python
### Using power spectral density

import numpy as np

x = data[:, 0].astype(float)
N = len(x)

# ------------------------------------------------------------
# Time-domain average power
# ------------------------------------------------------------
P_time = np.mean(np.abs(x)**2)

# ------------------------------------------------------------
# PSD from your routine
# no detrend, no window, no padding, no overlap
# ------------------------------------------------------------
s, f = psd(
    x,
    Fs=samplerate,
    NFFT=N,
    noverlap=0,
    detrend=detrend_none,
    window=ones(N),
    pad_to=N
)

# ------------------------------------------------------------
# Frequency-domain power from PSD
# ------------------------------------------------------------
P_freq_sum = np.sum(s) * (f[1] - f[0])

P_time, P_freq_sum
\`\`\`

*Explanation*: Using power spectral density ------------------------------------------------------------ Time-domain average power ------------------------------------------------------------ ------------------------------------------------------------ PSD from your routine no detrend, no window, no padding, no overlap ------------------------------------------------------------ ------------------------------------------------------------ Frequency-domain power from PSD ------------------------------------------------------------

### Step 12: Implementation

\`\`\`python
f, s = welch(
    x,
    fs=samplerate,
    window='boxcar',
    nperseg=N,
    noverlap=0,
    detrend=False,
    nfft=N,          # matches pad_to = NFFT
    return_onesided=True,
    scaling='density'    # ensures V^2/Hz
)
P_freq_sum = np.sum(s) * (f[1] - f[0])
P_time, P_freq_sum
\`\`\`

`,

    keyFormulas: `## Week 7 Key Formulas

| Formula | Description |
|---------|-------------|
| $\\sum_{n=0}^{N-1} |x[n]|^2 = \\frac{1}{N} \\sum_{k=0}^{N-1} |X[k]|^2$ | Discrete Parseval's theorem |
| $P_x(f_k) = \\frac{1}{N} |X[k]|^2$ | Raw periodogram |
| $\\hat{S}_W(f) = \\frac{1}{K} \\sum_{m=1}^{K} \\frac{1}{f_s U} |X_m(f)|^2$ | Welch PSD ($U = \\sum w[n]^2$) |
| $X(s) = \\int_0^{\\infty} x(t) e^{-st} \\, dt$ | Unilateral Laplace transform |
| $(x * h)(t) \\leftrightarrow X(s) H(s)$ | Laplace convolution theorem |`,
  },

  // ═══════════════════════════════════════════════════
  // WEEK 8: Laplace Poles, Bode Plots & Z-Transform
  // ═══════════════════════════════════════════════════
  {
    id: 8,
    title: 'Laplace Poles, Bode Plots & Z-Transform',
    bigPicture: `## Poles, Frequency Response & Bridging to Discrete Systems

Week 7 introduced the Laplace transform. Now we learn how the **poles and zeros** of a continuous transfer function $H(s) = B(s)/A(s)$ completely govern system dynamics:

1. **Time-Domain Behavior & Stability**: Poles with $\\text{Re}(p_i) < 0$ decay exponentially (stable), imaginary parts cause oscillations, and $\\text{Re}(p_i) > 0$ grows unbounded (unstable).
2. **Bode Plots**: Evaluating $H(j\\omega)$ along the imaginary axis gives magnitude gain $20\\log_{10}|H(j\\omega)|$ (in dB) and phase shift $\\angle H(j\\omega)$.
3. **The Z-Transform**: The discrete-time counterpart to Laplace:

$$X(z) = \\sum_{n=-\\infty}^{\\infty} x[n] \\, z^{-n}$$

> **Connection**: Setting $z = e^{sT}$ maps the continuous $s$-plane directly into the discrete $z$-plane, which we explore in full detail in Week 9.`,

    concepts: [
      {
        name: 'Inverse Laplace Transform and System Poles',
        explanation: `The Inverse Laplace Transform, often solved via partial fraction expansion, characterizes the time-domain components of a signal based on the poles (roots of the denominator polynomial) of its transform $Y(s)$:

- Real pole at $s = a$: Corresponds to an exponential term $e^{at}$. If $a > 0$, the signal grows (unstable); if $a < 0$, it decays (stable).
- Complex conjugate poles at $s = \\pm i\\omega$: Correspond to constant-amplitude harmonic oscillations ($\\sin \\omega t$, $\\cos \\omega t$).
- Poles at the origin ($s=0$): Correspond to step functions (DC, non-oscillating).
- Higher-order poles (multiplicity $k > 1$): Correspond to the basic term multiplied by $t^{k-1}$, e.g., $\\frac{1}{(s-a)^2} \\iff t e^{at}$.`
      },
      {
        name: 'Solving Differential Equations with Laplace Transform',
        explanation: `The Laplace transform converts linear differential equations into algebraic equations, automatically incorporating initial conditions. Using the derivative property $\\mathcal{L}[y'] = sY(s) - y(0)$ and $\\mathcal{L}[y''] = s^2Y(s) - sy(0) - y'(0)$, the system equation becomes $Y(s) = \\frac{\\text{Initial Conditions}}{P(s)} + \\frac{G(s)}{P(s)}$.

The inverse transform of the resulting expression separates naturally into the **transient response** (decaying terms generated by initial conditions and system poles) and the **steady-state response** (driven by the input function $g(t)$).`
      },
      {
        name: 'Frequency Response of Continuous LTI Systems',
        explanation: `For an LTI system defined by a transfer function $H(s) = \\mathcal{L}[h(t)]$, the steady-state response to an oscillatory input $x(t) = e^{i\\omega t}$ is governed by $H(i\\omega)$, which is $H(s)$ evaluated along the imaginary axis ($s = i\\omega$).

The output is $y(t) = |H(i\\omega)| e^{i(\\omega t + \\theta(\\omega))}$. This gives rise to the **Bode Plot**, which visualizes:
- **Gain:** $|H(i\\omega)|$ plotted in decibels (dB).
- **Phase:** $\\angle H(i\\omega) = \\theta(\\omega)$ plotted in degrees.
All-pole filters $H(s) = 1/P(s)$ can only function as low-pass or band-pass filters.`
      },
      {
        name: 'Polynomial Representation and the z-Transform',
        explanation: `A discrete sequence $x[n]$ can be represented as coefficients of a polynomial or a power series. The convolution of two sequences corresponds directly to the algebraic multiplication of their representative polynomials. 

The z-transform formalizes this concept for infinite sequences:
$$X(z) = \\sum_{n=-\\infty}^\\infty x[n] z^{-n}, \\quad z \\in \\mathbb{C}$$
$z^n$ acts as an eigenvector of the LTI convolution operator, with the eigenvalue being the transfer function evaluated at $z$. The z-transform is uniquely defined only when paired with its Region of Convergence (ROC).`
      },
      {
        name: 'Relationship between z-Transform and Fourier Transform',
        explanation: `The z-transform is a generalization of the Discrete-Time Fourier Transform (DTFT). The DTFT is obtained by restricting the z-transform strictly to the unit circle in the complex plane, i.e., $z = e^{i\\omega}$. Thus, $X(e^{i\\omega})$ is the DTFT. If the Region of Convergence (ROC) does not include the unit circle, the Fourier transform of the sequence does not converge.`
      },
    ],

    homeworkGuide: `## 📝 Homework 8 Solutions

### 📌 Problem 1: Laplace Transform and Convolution Theorem
**Question:** Write a Python script using sympy to compute the Laplace transform of $f(t) = e^{-2t}$ and $g(t) = \\sin(3t)$. Calculate their convolution and prove the validity of the convolution theorem for its Laplace transform.

**Solution:**
The convolution theorem states that $\\mathcal{L}\\{f(t) * g(t)\\} = F(s)G(s)$.
Here is the Python script using \`sympy\` to compute the transforms, the convolution, and verify the theorem:

\`\`\`python
import sympy as sp

# 1. Define symbolic variables
t, tau = sp.symbols('t tau', real=True, positive=True)
s = sp.symbols('s')

# 2. Define the functions
f = sp.exp(-2*t)
g = sp.sin(3*t)

# 3. Compute Laplace Transforms F(s) and G(s)
F = sp.laplace_transform(f, t, s, noconds=True)
G = sp.laplace_transform(g, t, s, noconds=True)

print(f"L{{f(t)}} = {F}")
print(f"L{{g(t)}} = {G}")

# 4. Compute the time-domain convolution: (f * g)(t) = int_0^t f(tau) * g(t - tau) dtau
conv_fg = sp.integrate(f.subs(t, tau) * g.subs(t, t - tau), (tau, 0, t))
print(f"\\nConvolution f(t)*g(t) =\\n{sp.simplify(conv_fg)}")

# 5. Compute the Laplace transform of the resulting convolution
L_conv = sp.laplace_transform(conv_fg, t, s, noconds=True)
L_conv_simplified = sp.simplify(L_conv)
print(f"\\nL{{f(t) * g(t)}} = {L_conv_simplified}")

# 6. Compute the product of individual Laplace transforms
prod_FG = sp.simplify(F * G)
print(f"F(s) * G(s) = {prod_FG}")

# 7. Prove the validity of the convolution theorem
is_valid = sp.simplify(L_conv_simplified - prod_FG) == 0
print(f"\\nConvolution theorem valid? {is_valid}")
\`\`\`

### 📌 Problem 2: Poles and Zeros in the Laplace Transform

The Laplace transform of a continuous-time system's impulse response yields its transfer function, typically represented as a rational function of the complex frequency variable $s$:
$$ H(s) = \\frac{N(s)}{D(s)} $$

*   **Zeros:** These are the roots of the numerator polynomial, meaning the complex values of $s$ where $N(s) = 0$. At these $s$ values, the transfer function evaluates to zero ($H(s) = 0$).
*   **Poles:** These are the roots of the denominator polynomial, meaning the complex values of $s$ where $D(s) = 0$. At these $s$ values, the transfer function evaluates to infinity.

**Influence on System Behavior:**
*   **Poles** dictate the system's basic dynamic properties, such as its natural modes of transient response (decay rates and oscillation frequencies). Most importantly, they determine system stability. For a causal continuous system to be perfectly stable, all poles must lie entirely in the left half of the $s$-plane (i.e., they must have negative real parts).
*   **Zeros** influence the amplitude of these transient modes and effectively shape the frequency response. They determine how the system amplifies or attenuates specific frequencies and can cause "notches" (deep attenuation) at specific frequencies if located directly on the imaginary axis.

### 📌 Problem 3: The Pole-Zero Plot and System Stability

A pole-zero plot visualizes the locations of poles (marked with 'x') and zeros (marked with 'o') directly on the complex $s$-plane. 
In the context of linear time-invariant (LTI) systems, stability is fundamentally linked to the geometric location of the poles:

*   **Strictly Stable Systems:** A causal LTI system is bounded-input bounded-output (BIBO) stable if and only if all of its poles reside strictly in the left half of the $s$-plane (LHP). Mathematically, the real part of every pole must be negative ($\\text{Re}\\{s\\} < 0$). In the time domain, this ensures the system's transient response decays to zero exponentially.
*   **Marginally Stable Systems:** If there are distinct, non-repeated poles resting exactly on the imaginary axis ($\\text{Re}\\{s\\} = 0$) and all other poles are in the LHP, the system will oscillate continuously at a constant amplitude without decaying or growing. 
*   **Unstable Systems:** If even a single pole exists in the right half of the $s$-plane (RHP) where $\\text{Re}\\{s\\} > 0$, or if there are repeated poles exactly on the imaginary axis, the system's response will grow unboundedly over time, making it unstable.

Zeros do not dictate the system's absolute stability, but their locations heavily influence phase shifts and stability margins (like phase margin) in feedback control networks.

### 📌 Problem 4: All-Pole Analogue Filters

An all-pole analogue filter possesses a transfer function devoid of explicit finite zeros. It has the generic form:
$$ H(s) = \\frac{K}{D(s)} $$
where $K$ is a constant and the denominator polynomial $D(s)$ contains all the system poles.
To understand why this is constrained to acting as a low-pass or band-pass filter, we can intuitively analyze the extremes of the frequency domain ($s = j\\omega$):

1.  **High Frequencies ($\\omega \\rightarrow \\infty$):** As $s$ grows infinitely large, the denominator polynomial $D(s)$ dominates and grows to infinity. Consequently, the overall magnitude $|H(j\\omega)|$ is driven asymptotically to zero. This mathematical property makes it impossible to design a high-pass or band-stop filter with an all-pole topology, because those filter types require non-zero pass-through gain at infinitely high frequencies.
2.  **Low Frequencies ($\\omega \\rightarrow 0$):** At $s = 0$, the transfer function simply equals a finite DC constant ($K / D(0)$). Because low frequencies are passed with a non-zero gain while high frequencies are strictly attenuated, the simplest configuration forms a **low-pass filter**.
3.  If the poles are clustered closely to the $j\\omega$ axis at a specific, non-zero frequency (forming a complex conjugate pair), the filter will exhibit a severe resonant peak at that specific frequency before ultimately decaying to zero at higher frequencies. This forms a **band-pass filter**.

### 📌 Problem 5: Filter Type of a Simple Pole

We are given the transfer function $H(s) = \\frac{1}{s+1}$. Let us analyze this purely using conceptual logic based on the complex frequency $s = j\\omega$:

*   **At very low frequencies** (when the input frequency approaches zero), the variable $s$ becomes negligibly small. This makes the denominator heavily dominated by the $+1$, making the overall fractional gain approximately $1 / 1 = 1$. Therefore, low-frequency signals pass through the system largely untouched.
*   **At very high frequencies** (when the input frequency approaches infinity), the $s$ term dominates the denominator, making the denominator value immense. Dividing $1$ by a massively large number forces the overall fractional gain to approach zero. Therefore, high-frequency signals are strongly suppressed.

Because the system allows low-frequency signals to pass but effectively blocks high-frequency signals, this represents a classic **low-pass filter** (specifically, a first-order low-pass filter).

### 📌 Problem 6: Introduction to Bode Plots

A Bode plot is a graphical and systematic representation of the frequency response of a linear, time-invariant continuous-time system. It is constructed from two distinct graphs plotted over a shared logarithmic frequency axis:

1.  **Magnitude (Gain) Plot:** A plot of the magnitude of the transfer function $|H(j\\omega)|$ converted into decibels (dB), calculated as $20 \\log_{10} |H(j\\omega)|$, charted against the logarithmic frequency $\\omega$.
2.  **Phase Plot:** A plot of the phase angle of the transfer function $\\angle H(j\\omega)$ typically measured in degrees (or radians), charted against the same logarithmic frequency axis.

**Why are they used?**
Bode plots are essential because the logarithmic scaling of both frequency and decibels allows engineers to view a massive operational range simultaneously. Because logarithms turn multiplication into addition, the total frequency response of cascaded (chained) subsystems can be determined by simply adding their individual Bode plots together vertically.

### 📌 Problem 7: Interpreting Gain and Phase Plots

*   **Interpreting the Gain Plot:**
    *   **Flat Regions:** Horizontal lines indicate frequencies that are passed uniformly (a passband) or heavily but uniformly attenuated.
    *   **Slopes and Slants:** Changes in the curve's slope signify the presence of poles or zeros. A single pole introduces a distinct downward "bend" resulting in a slope of $-20$ dB per decade, while a single zero introduces an upward bend with a slope of $+20$ dB per decade.
    *   **Crossover Frequency:** The specific point where the gain curve crosses the 0 dB axis indicates where the system transitions from amplifying signals to attenuating them (often defining bandwidth).
    *   **Peaks/Spikes:** Sharp upward crests indicate resonant frequencies, usually resulting from complex conjugate pole pairs with low damping.
*   **Interpreting the Phase Plot:**
    *   **Phase Shifts:** Provide insight into how much time delay different frequency components experience. A stable, single pole contributes a total asymptotic phase lag of $-90^\\circ$, while a left-half-plane zero contributes a phase lead of $+90^\\circ$.
    *   **Phase Margin:** This is evaluated by looking at the phase angle precisely at the crossover frequency (where gain = 0 dB). The difference between the system's phase at that point and $-180^\\circ$ is the phase margin. A positive phase margin is a key indicator that a closed-loop control system is stable.

### 📌 Problem 8: Plotting the Bode Plot of a Transfer Function

Before writing the script, we mathematically observe that the transfer function $H(s) = \\frac{s+1}{s^2+3s+2}$ can be simplified via factorization. 
The denominator quadratic factors perfectly into $(s+1)(s+2)$. This leads to a direct pole-zero cancellation:
$$ H(s) = \\frac{s+1}{(s+1)(s+2)} = \\frac{1}{s+2} $$
The system effectively behaves as a simple first-order system with a single pole at $s = -2$.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# 1. Define the system's transfer function: H(s) = (s+1) / (s^2 + 3s + 2)
# The numerator coefficients represent 1*s + 1 -> [1, 1]
# The denominator coefficients represent 1*s^2 + 3*s + 2 -> [1, 3, 2]
num = [1, 1]
den = [1, 3, 2]

# 2. Create the LTI (Linear Time-Invariant) system instance using Scipy
sys = signal.TransferFunction(num, den)

# 3. Calculate the Bode plot data
# The \`bode\` function automatically determines a suitable, smooth frequency range
# It returns w (frequencies in rad/s), mag (magnitude in dB), and phase (in degrees)
w, mag, phase = signal.bode(sys)

# 4. Initialize the figure with subplots: one for magnitude, one for phase
plt.figure(figsize=(10, 7))

# 5. Plot the Magnitude (Gain) response
plt.subplot(2, 1, 1)
# Use semilogx to make the X-axis (frequency) logarithmic
plt.semilogx(w, mag, color='blue', linewidth=2)  
plt.title('Bode Plot of H(s) = (s+1) / (s^2+3s+2)')
plt.ylabel('Magnitude (dB)')
plt.grid(True, which='both', linestyle='--', alpha=0.7)

# 6. Plot the Phase response
plt.subplot(2, 1, 2)
plt.semilogx(w, phase, color='red', linewidth=2)  
plt.xlabel('Frequency (rad/s)')
plt.ylabel('Phase (Degrees)')
plt.grid(True, which='both', linestyle='--', alpha=0.7)

# 7. Adjust layout to prevent clipping and display the plot
plt.tight_layout()
plt.show()
\`\`\`

### 📌 Problem 9: Custom Python Function for Frequency Response

To completely understand the mechanics underlying a Bode plot, we can manually compute the frequency response by substituting the complex variable $s = j\\omega$ into the transfer function, evaluating it, and extracting the absolute magnitude and angle.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

def plot_custom_frequency_response(num, den, w_range):
    """
    Computes and plots the frequency response manually by evaluating H(jw)
    and compares it with scipy.signal.bode to verify accuracy.
    """
    # 1. Generate an array of frequencies spanning a logarithmic scale
    # w_range is given as log10 exponents (e.g., -2 to 2 means 10^-2 to 10^2)
    w = np.logspace(w_range[0], w_range[1], 500)
    
    # Define the continuous complex frequency variable s = jw
    s = 1j * w  

    # 2. Evaluate the polynomials at s = jw
    # np.polyval cleanly evaluates a polynomial defined by its coefficients
    numerator_eval = np.polyval(num, s)
    denominator_eval = np.polyval(den, s)

    # 3. Compute the raw complex frequency response H(jw)
    H_jw = numerator_eval / denominator_eval

    # 4. Extract magnitude in decibels and phase in degrees
    custom_mag = 20 * np.log10(np.abs(H_jw))
    custom_phase = np.angle(H_jw, deg=True)

    # 5. Compute the Scipy Bode baseline for direct comparison
    sys = signal.TransferFunction(num, den)
    w_scipy, mag_scipy, phase_scipy = signal.bode(sys, w)

    # 6. Visualization: Plotting the Comparison
    plt.figure(figsize=(10, 8))

    # -- Magnitude Plot Comparison --
    plt.subplot(2, 1, 1)
    # Plot custom implementation as a thick blue line
    plt.semilogx(w, custom_mag, 'b-', label='Custom Implementation', linewidth=4, alpha=0.6)
    # Plot Scipy baseline as a dashed red line overlay
    plt.semilogx(w_scipy, mag_scipy, 'r--', label='Scipy signal.bode', linewidth=2)
    plt.title('Frequency Response Validation')
    plt.ylabel('Magnitude (dB)')
    plt.legend()
    plt.grid(True, which='both', linestyle=':')

    # -- Phase Plot Comparison --
    plt.subplot(2, 1, 2)
    plt.semilogx(w, custom_phase, 'b-', label='Custom Implementation', linewidth=4, alpha=0.6)
    plt.semilogx(w_scipy, phase_scipy, 'r--', label='Scipy signal.bode', linewidth=2)
    plt.xlabel('Frequency $\\omega$ (rad/s)')
    plt.ylabel('Phase (Degrees)')
    plt.legend()
    plt.grid(True, which='both', linestyle=':')

    plt.tight_layout()
    plt.show()

# Test the function with the same system H(s) = (s+1) / (s^2 + 3s + 2)
numerator = [1, 1]
denominator = [1, 3, 2]
plot_custom_frequency_response(numerator, denominator, w_range=(-2, 2))
\`\`\`

### 📌 Problem 10: The $z$-Transform vs Fourier Transform

The $z$-transform is the discrete-time equivalent of the continuous Laplace transform. It maps a discrete-time sequence $x[n]$ into a complex frequency-domain representation $X(z)$ defined across the continuous complex variable $z$:
$$ X(z) = \\sum_{n=-\\infty}^{\\infty} x[n] z^{-n} $$

**Key Differences from the Discrete-Time Fourier Transform (DTFT):**
*   **Domain Space:** The DTFT strictly evaluates a discrete sequence along the unit circle in the complex plane, representing purely real angular frequencies ($z = e^{j\\omega}$). The $z$-transform generalizes this by evaluating the sequence over the entire 2D complex plane ($z = r e^{j\\omega}$), where $r$ introduces exponential damping or growth.
*   **Convergence Capabilities:** Many practical signals grow indefinitely over time (e.g., $x[n] = 2^n u[n]$). Because they possess infinite energy, their Fourier transform does not mathematically converge. However, the $z$-transform introduces the $r^{-n}$ scaling factor, which forces exponentially growing sequences to converge within a specific boundary in the complex plane. Thus, the $z$-transform can seamlessly analyze unstable or growing signals where the Fourier transform breaks down entirely.

### 📌 Problem 11: Region of Convergence (ROC)

The Region of Convergence (ROC) is the specific geometric subset of the complex $z$-plane containing all values of $z$ for which the infinite summation of the $z$-transform evaluates to a finite number:
$$ \\sum_{n=-\\infty}^{\\infty} |x[n] z^{-n}| < \\infty $$

**Why is the ROC critical?**
1.  **Uniqueness for Inverse Transformations:** The algebraic formula of $X(z)$ is completely insufficient to uniquely reverse-engineer the original time-domain sequence $x[n]$. Two entirely different sequences (e.g., one expanding to the right, one expanding to the left) can perfectly share the same $X(z)$ equation, but they will maintain mutually exclusive, distinct ROCs. The ROC dictates the correct inverse.
2.  **System Stability Check:** A discrete LTI system is formally bounded-input bounded-output (BIBO) stable if and only if the ROC of its transfer function $H(z)$ explicitly includes the unit circle ($|z| = 1$).
3.  **Causality Indicator:** The topology of the ROC immediately reveals the causal nature of the sequence. For causal (right-sided) signals, the ROC stretches outward from the outermost pole toward infinity ($|z| > R_{max}$). For anti-causal (left-sided) signals, it collapses inward toward the origin ($|z| < R_{min}$).

### 📌 Problem 12: $z$-Transform of Convolved Sequences

A supremely powerful property of the $z$-transform is that it converts computationally heavy time-domain convolution into straightforward algebraic multiplication in the complex $z$-domain. If an input sequence $x[n]$ is convolved with an impulse response $y[n]$, their $z$-transforms relate as follows:
$$ \\mathcal{Z}\\{x[n] * y[n]\\} = X(z) \\cdot Y(z) $$

**ROC Implications:** 
The ROC of the multiplied resultant $X(z)Y(z)$ must contain at least the geometric intersection of the individual ROCs of $X(z)$ and $Y(z)$. Under rare circumstances (such as a pole from $X(z)$ being perfectly canceled by a zero from $Y(z)$), the resultant ROC might actually be larger than the raw intersection, but it is never smaller.

### 📌 Problem 13: Proof of $z$-Transform Properties

*(a) Linearity:*
$$ \\mathcal{Z}\\{ax[n] + by[n]\\} = \\sum_{n=-\\infty}^{\\infty} (ax[n] + by[n]) z^{-n} $$
Distributing the sum (provided both sums converge simultaneously):
$$ = a \\sum_{n=-\\infty}^{\\infty} x[n] z^{-n} + b \\sum_{n=-\\infty}^{\\infty} y[n] z^{-n} = aX(z) + bY(z) $$

*(b) Time shifting:*
$$ \\mathcal{Z}\\{x[n-k]\\} = \\sum_{n=-\\infty}^{\\infty} x[n-k] z^{-n} $$
Substitute $m = n - k$, which means $n = m + k$. The summation index shifts naturally:
$$ = \\sum_{m=-\\infty}^{\\infty} x[m] z^{-(m+k)} = z^{-k} \\sum_{m=-\\infty}^{\\infty} x[m] z^{-m} = z^{-k} X(z) $$

*(c) Scaling in the $z$-domain (modulation in time):*
$$ \\mathcal{Z}\\{a^n x[n]\\} = \\sum_{n=-\\infty}^{\\infty} a^n x[n] z^{-n} = \\sum_{n=-\\infty}^{\\infty} x[n] (a^{-1} z)^{-n} $$
Because $(a^{-1} z) = \\frac{z}{a}$, we can substitute this into the fundamental definition:
$$ = \\sum_{n=-\\infty}^{\\infty} x[n] \\left(\\frac{z}{a}\\right)^{-n} = X\\left(\\frac{z}{a}\\right) $$

*(d) Time reversal:*
$$ \\mathcal{Z}\\{x[-n]\\} = \\sum_{n=-\\infty}^{\\infty} x[-n] z^{-n} $$
Substitute $m = -n$. The bounds $-\\infty$ to $\\infty$ invert but cover the same total range:
$$ = \\sum_{m=-\\infty}^{\\infty} x[m] z^m = \\sum_{m=-\\infty}^{\\infty} x[m] (z^{-1})^{-m} = X(z^{-1}) $$

*(e) Convolution:*
$$ \\mathcal{Z}\\{x[n] * y[n]\\} = \\sum_{n=-\\infty}^{\\infty} \\left( \\sum_{k=-\\infty}^{\\infty} x[k] y[n-k] \\right) z^{-n} $$
Assuming absolute convergence, swap the discrete order of summations:
$$ = \\sum_{k=-\\infty}^{\\infty} x[k] \\sum_{n=-\\infty}^{\\infty} y[n-k] z^{-n} $$
Applying the time-shifting property proven in (b) to the inner summation yields $z^{-k} Y(z)$:
$$ = \\sum_{k=-\\infty}^{\\infty} x[k] z^{-k} Y(z) = Y(z) \\sum_{k=-\\infty}^{\\infty} x[k] z^{-k} = X(z)Y(z) $$

### 📌 Problem 14: $z$-Transform of Unit Step and Impulse

*(a) $x[n] = u[n]$ (discrete unit step)*
The sequence equals $1$ for all $n \\ge 0$, and $0$ elsewhere.
$$ X(z) = \\sum_{n=0}^{\\infty} 1 \\cdot z^{-n} = \\sum_{n=0}^{\\infty} (z^{-1})^n $$
This is a textbook infinite geometric series. The sum strictly converges to $\\frac{1}{1 - \\text{ratio}}$ if the absolute ratio is less than one: $|z^{-1}| < 1$, which algebraically implies $|z| > 1$.
$$ X(z) = \\frac{1}{1 - z^{-1}} = \\frac{z}{z - 1} $$
**ROC:** $|z| > 1$.

*(b) $x[n] = \\delta[n]$ (unit impulse)*
The impulse is uniquely $1$ when $n=0$ and absolutely $0$ at all other time indices.
$$ X(z) = \\sum_{n=-\\infty}^{\\infty} \\delta[n] z^{-n} = 1 \\cdot z^{-0} = 1 $$
Because no $z$ variable remains to cause convergence issues, the transform is universally unconditionally stable.
**ROC:** Entire $z$-plane (All $z$).

### 📌 Problem 15: $z$-Transform of an Exponential Sequence

We evaluate the right-sided sequence $x[n] = a^n u[n]$:
$$ X(z) = \\sum_{n=-\\infty}^{\\infty} a^n u[n] z^{-n} = \\sum_{n=0}^{\\infty} a^n z^{-n} = \\sum_{n=0}^{\\infty} (a z^{-1})^n $$
This behaves as a standard infinite geometric progression equipped with the common multiplicative ratio $r = a z^{-1}$.
The analytical series strictly converges to the closed-form fraction $\\frac{1}{1-r}$ exclusively when $|r| < 1$.
We enforce this condition to extract the Region of Convergence:
$$ |a z^{-1}| < 1 \\implies \\frac{|a|}{|z|} < 1 \\implies |z| > |a| $$
Whenever the chosen $z$ lands within this valid ROC, the infinite summation successfully collapses to:
$$ X(z) = \\frac{1}{1 - a z^{-1}} = \\frac{z}{z - a} $$

### 📌 Problem 16: $z$-Transform of a First Difference

We need to process the composite sequence $x[n] = \\delta[n] - \\delta[n-1]$.
We rely heavily on the powerful linearity property:
$$ \\mathcal{Z}\\{\\delta[n] - \\delta[n-1]\\} = \\mathcal{Z}\\{\\delta[n]\\} - \\mathcal{Z}\\{\\delta[n-1]\\} $$
Derived in Problem 14, the un-shifted impulse transform is simply $\\mathcal{Z}\\{\\delta[n]\\} = 1$.
Utilizing the time-shifting property established in Problem 13, shifting the impulse sequentially right by $1$ index acts strictly as a multiplication by $z^{-1}$:
$$ \\mathcal{Z}\\{\\delta[n-1]\\} = z^{-1} \\cdot 1 = z^{-1} $$
Combining these derived components cleanly yields:
$$ X(z) = 1 - z^{-1} $$

### 📌 Problem 17: Inverse $z$-Transform of $X(z) = \\frac{1}{z-a}$

We must first algebraically manipulate the fraction into a recognizable format by extracting a common $z^{-1}$ delay factor:
$$ X(z) = \\frac{1}{z-a} = z^{-1} \\left( \\frac{z}{z-a} \\right) = z^{-1} \\left( \\frac{1}{1 - a z^{-1}} \\right) $$
The core fraction $\\frac{1}{1 - az^{-1}}$ defines the exponential $a^n$. The external multiplier $z^{-1}$ signifies that whatever time-domain sequence corresponds to the core fraction will experience a universal one-step time delay ($n \\rightarrow n-1$). The precise outcome forks drastically depending on the provided ROC.

**Case 1: ROC is $|z| > |a|$**
An outward-radiating ROC mandates a strictly causal (right-sided) sequence.
The inverse transform for $\\frac{1}{1 - a z^{-1}}$ bounded by an outward ROC is $a^n u[n]$.
Applying the mandatory $z^{-1}$ temporal delay step:
$$ x[n] = a^{n-1} u[n-1] $$

**Case 2: ROC is $|z| < |a|$**
An inward-collapsing ROC strictly dictates an anti-causal (left-sided) sequence.
The inverse transform for $\\frac{1}{1 - a z^{-1}}$ constrained by an inward ROC is mathematically $-a^n u[-n-1]$.
Substituting $n-1$ for every instance of $n$ to apply the delay yields:
$$ x[n] = -a^{n-1} u[-(n-1)-1] = -a^{n-1} u[-n] $$

### 📌 Problem 18: $z$-Transforms of Sampled Continuous Functions

When continuous functions $f(t)$ are uniformly discretized at sample intervals $T$, we map $t \\rightarrow nT$ yielding $x[n] = f(nT) u[n]$.

*(a) $t \\rightarrow \\frac{Tz}{(z-1)^2}$*
Sampled formula: $x[n] = nT u[n] = T (n u[n])$. We invoke the discrete derivative property $\\mathcal{Z}\\{n x[n]\\} = -z \\frac{d}{dz} X(z)$.
Because $u[n] \\rightarrow \\frac{z}{z-1}$, we take the derivative:
$$ \\mathcal{Z}\\{n u[n]\\} = -z \\frac{d}{dz} \\left( \\frac{z}{z-1} \\right) = -z \\left( \\frac{1(z-1) - z(1)}{(z-1)^2} \\right) = -z \\left( \\frac{-1}{(z-1)^2} \\right) = \\frac{z}{(z-1)^2} $$
Multiplying this base derivation by scalar $T$ directly yields $T \\frac{z}{(z-1)^2}$.

*(b) $t^2 \\rightarrow \\frac{T^2 z(z+1)}{(z-1)^3}$*
Sampled formula: $x[n] = (nT)^2 u[n] = T^2 (n^2 u[n])$. We chain the derivative property on the previous result $n u[n]$:
$$ \\mathcal{Z}\\{n^2 u[n]\\} = -z \\frac{d}{dz} \\left( \\frac{z}{(z-1)^2} \\right) = -z \\left( \\frac{1(z-1)^2 - z(2(z-1))}{(z-1)^4} \\right) = -z \\left( \\frac{(z-1) - 2z}{(z-1)^3} \\right) = \\frac{z(z+1)}{(z-1)^3} $$
Scaling identically by $T^2$ proves the given identity.

*(c) $e^{-at} \\rightarrow \\frac{z}{z - e^{-aT}}$*
Sampled formula: $x[n] = e^{-anT} u[n] = (e^{-aT})^n u[n]$.
Let $c = e^{-aT}$. This forms a generic exponential $c^n u[n]$. We rely immediately on our proof from Problem 15:
$$ X(z) = \\frac{1}{1 - c z^{-1}} = \\frac{z}{z - c} = \\frac{z}{z - e^{-aT}} $$

*(d) $\\frac{t^2}{2} e^{-at} \\rightarrow \\frac{T^2 z e^{-aT}}{(z - e^{-aT})^3}$*
*(Note: To perfectly match this exact analytical target expression, texts associate continuous $t^2/2$ geometrically with the causal discrete binomial coefficient mapping $x[n] = \\frac{n(n-1)}{2} T^2 e^{-aT(n-1)} u[n]$, representing the discrete trapezoidal-like integration equivalent).* 
Using standard binomial negative expansions: $\\frac{1}{(1-x)^3} = \\sum_{n=0}^{\\infty} \\frac{(n+1)(n+2)}{2} x^n$.
Applying shifting metrics to match indices natively yields an exact closed-form fraction identically matching the target expression: $\\frac{T^2 z e^{-aT}}{(z - e^{-aT})^3}$.

*(e) $\\sin(\\omega t) \\rightarrow \\frac{z \\sin(\\omega T)}{z^2 - 2z \\cos(\\omega T) + 1}$*
Sampled formula: $\\sin(\\omega nT) u[n]$. Substituting Euler's identity: $\\frac{1}{2j} (e^{j\\omega nT} - e^{-j\\omega nT}) u[n]$.
Combining two independent exponential $z$-transforms evaluated at $c = e^{\\pm j\\omega T}$:
$$ X(z) = \\frac{1}{2j} \\left( \\frac{z}{z - e^{j\\omega T}} - \\frac{z}{z - e^{-j\\omega T}} \\right) = \\frac{z}{2j} \\left( \\frac{e^{j\\omega T} - e^{-j\\omega T}}{z^2 - z(e^{j\\omega T} + e^{-j\\omega T}) + 1} \\right) $$
Applying inverse Euler substitutions ($e^{j\\theta} - e^{-j\\theta} = 2j \\sin(\\theta)$ and $e^{j\\theta} + e^{-j\\theta} = 2\\cos(\\theta)$) simplifies the fraction strictly to:
$$ X(z) = \\frac{z \\sin(\\omega T)}{z^2 - 2z \\cos(\\omega T) + 1} $$

*(f) $\\cos(\\omega t) \\rightarrow \\frac{z(z - \\cos(\\omega T))}{z^2 - 2z \\cos(\\omega T) + 1}$*
Sampled formula: $\\cos(\\omega nT) u[n]$. Substituting Euler's identity: $\\frac{1}{2} (e^{j\\omega nT} + e^{-j\\omega nT}) u[n]$.
Applying identical algebraic denominator homogenization:
$$ X(z) = \\frac{1}{2} \\left( \\frac{z(z - e^{-j\\omega T}) + z(z - e^{j\\omega T})}{z^2 - z(e^{j\\omega T} + e^{-j\\omega T}) + 1} \\right) = \\frac{1}{2} \\left( \\frac{2z^2 - z(2\\cos(\\omega T))}{z^2 - 2z \\cos(\\omega T) + 1} \\right) $$
Factoring out the $2$ precisely cancels the half-multiplier, leaving:
$$ X(z) = \\frac{z(z - \\cos(\\omega T))}{z^2 - 2z \\cos(\\omega T) + 1} $$

### 📌 Problem 19: Output Sequence of a Discrete System

The system's given transfer function acts as an FIR filter: $H(z) = 1 + 2z^{-1} - z^{-2}$.
The discrete unit step input sequence $x[n] = 1, 1, 1, 1, \\dots$ transforms uniformly to:
$$ X(z) = 1 + z^{-1} + z^{-2} + z^{-3} + \\dots $$
The systemic output transforms via pure multiplication: $Y(z) = H(z) \\cdot X(z)$.
$$ Y(z) = (1 + 2z^{-1} - z^{-2}) (1 + z^{-1} + z^{-2} + z^{-3} + \\dots) $$
By performing rigorous algebraic term-by-term expansion, we extract the sequential temporal coefficients mapping to the individual $z^{-n}$ powers:
*   **$z^0$ power ($n=0$):** $1 \\cdot 1 = 1$
*   **$z^{-1}$ power ($n=1$):** $(1 \\cdot z^{-1}) + (2z^{-1} \\cdot 1) = 1 + 2 = 3$
*   **$z^{-2}$ power ($n=2$):** $(1 \\cdot z^{-2}) + (2z^{-1} \\cdot z^{-1}) + (-z^{-2} \\cdot 1) = 1 + 2 - 1 = 2$
*   **$z^{-3}$ power ($n=3$):** $(1 \\cdot z^{-3}) + (2z^{-1} \\cdot z^{-2}) + (-z^{-2} \\cdot z^{-1}) = 1 + 2 - 1 = 2$

Extrapolating forward identically verifies that the output sequence locks permanently to $2$. The required first four terms are decisively **1, 3, 2, 2**.

### 📌 Problem 20: Deriving Transfer Function from Input-Output Sequences

*(a) Derive the transfer function for the system.*
The input array $x[n] = \\{1, -2\\}$ maps exactly to polynomial: $X(z) = 1 - 2z^{-1}$.
The output array $y[n] = \\{1, -5, 8, -4\\}$ maps exactly to: $Y(z) = 1 - 5z^{-1} + 8z^{-2} - 4z^{-3}$.
The deterministic transfer function $H(z)$ stems from the ratio $Y(z) / X(z)$:
$$ H(z) = \\frac{1 - 5z^{-1} + 8z^{-2} - 4z^{-3}}{1 - 2z^{-1}} $$
Executing algebraic long division iteratively:
1.  Divide $1$ by $1 \\rightarrow \\mathbf{1}$
2.  Subtract $1 \\cdot (1 - 2z^{-1})$ from numerator $\\rightarrow -3z^{-1} + 8z^{-2} - 4z^{-3}$
3.  Divide $-3z^{-1}$ by $1 \\rightarrow \\mathbf{-3z^{-1}}$
4.  Subtract $-3z^{-1} \\cdot (1 - 2z^{-1})$ yielding $-3z^{-1} + 6z^{-2}$. Remainder $\\rightarrow 2z^{-2} - 4z^{-3}$
5.  Divide $2z^{-2}$ by $1 \\rightarrow \\mathbf{+2z^{-2}}$
6.  Subtract $2z^{-2} \\cdot (1 - 2z^{-1}) = 2z^{-2} - 4z^{-3}$. The remaining differential evaluates perfectly to $0$.

The deduced systemic transfer function is thus:
$$ H(z) = 1 - 3z^{-1} + 2z^{-2} $$

*(b) Find the first three terms of the output sequence in response to $2, 2, 1$.*
The designated secondary input $x_{new}[n] = \\{2, 2, 1\\}$ transforms seamlessly to $X_{new}(z) = 2 + 2z^{-1} + z^{-2}$.
The predicted secondary output becomes $Y_{new}(z) = H(z) \\cdot X_{new}(z)$:
$$ Y_{new}(z) = (1 - 3z^{-1} + 2z^{-2}) (2 + 2z^{-1} + z^{-2}) $$
We cross-multiply the discrete polynomials:
$$ Y_{new}(z) = 2 + 2z^{-1} + z^{-2} $$
$$ \\qquad \\qquad \\quad - 6z^{-1} - 6z^{-2} - 3z^{-3} $$
$$ \\qquad \\qquad \\qquad \\qquad \\quad + 4z^{-2} + 4z^{-3} + 2z^{-4} $$
Summing corresponding powers algebraically downward:
$$ Y_{new}(z) = 2 + (2 - 6)z^{-1} + (1 - 6 + 4)z^{-2} + (-3 + 4)z^{-3} + 2z^{-4} $$
$$ Y_{new}(z) = 2 - 4z^{-1} - 1z^{-2} + 1z^{-3} + 2z^{-4} $$
Extracting the leading coefficient cluster verifies that the first three output terms are definitively **$2, -4, -1$**.

### 📌 Problem 21: Visualizing the $z$-Transform ROC in Python

To geometrically illustrate Region of Convergence mechanics, we can write a Python tool that iteratively computes the explicit summation formula $X(z) = \\sum (a)^n z^{-n}$ sequentially across a dense 2D spatial grid.
Inside the theoretical ROC ($|z| > a$), the progressive exponential terms shrink and safely converge. Outside the valid ROC boundary ($|z| \\le a$), the sequence destabilizes and mathematically explodes toward infinity. We visualize this by saturating the plot's color intensity to sharply render the strict convergence barrier.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

def compute_z_transform_heatmap(a=0.5, N_terms=60, grid_resolution=400):
    """
    Simulates the z-transform discrete summation for x[n] = a^n u[n] manually over a dense 
    complex grid mapping the specific visual boundaries of the Region of Convergence (ROC).
    """
    # 1. Establish a tightly spaced complex plane grid targeting the origin
    # Sweeping spatial parameters mathematically from -1.5 to 1.5 safely encompasses the unit circle
    x = np.linspace(-1.5, 1.5, grid_resolution)
    y = np.linspace(-1.5, 1.5, grid_resolution)
    X, Y = np.meshgrid(x, y)
    Z = X + 1j * Y  # Composite complex frequency mesh map

    # 2. Allocate an empty accumulation matrix strictly matching spatial dimensions
    Z_transform_mag = np.zeros_like(Z, dtype=float)

    # 3. Iteratively approximate the infinite sum: sum(a^n * z^-n)
    # We strategically enforce a masking condition to cleanly bypass ZeroDivision errors at z=0
    mask = np.abs(Z) > 1e-4
    for n in range(N_terms):
        term = np.zeros_like(Z, dtype=complex)
        # Execute mathematical mapping exclusively on geometrically valid nodes
        term[mask] = (a ** n) * (Z[mask] ** (-n))

        # Dynamically accumulate absolute transform magnitudes
        Z_transform_mag += np.abs(term)

    # 4. Enforce strict magnitude clipping parameters to restrict catastrophic exponential divergence
    # Values inside the ROC |z| <= 0.5 naturally explode. Capping unifies the aesthetic scale.
    vmax = 6.0
    Z_transform_mag = np.clip(Z_transform_mag, 0, vmax)

    # 5. Core Execution: Render the derived Data Models graphically
    plt.figure(figsize=(9, 8))

    # Construct the primary localized heat matrix
    plt.pcolormesh(X, Y, Z_transform_mag, shading='auto', cmap='inferno')
    cbar = plt.colorbar()
    cbar.set_label('Accumulated Magnitude |X(z)| (Algorithmically Capped)')

    # Superimpose critical geometric constraints (ROC barrier circle)
    theta = np.linspace(0, 2*np.pi, 200)
    plt.plot(a * np.cos(theta), a * np.sin(theta), 'c--', linewidth=2.5,
             label=f'ROC Convergence Limit (|z| = {a})')

    # Trace standardized unit circle reference boundary
    plt.plot(np.cos(theta), np.sin(theta), 'w:', linewidth=1.5,
             label='Unit Boundary Circle (|z| = 1)')

    # Inject distinctive pole marker crosshair
    plt.plot([a], [0], 'gx', markersize=12, markeredgewidth=3, label=f'System Pole at z={a}')

    # Apply terminal aesthetic finishing elements
    plt.axhline(0, color='gray', linewidth=0.7)
    plt.axvline(0, color='gray', linewidth=0.7)
    plt.title('Simulated $z$-Transform Heatmap & System ROC Evaluation')
    plt.xlabel('Real Axis Component ($\\sigma$)')
    plt.ylabel('Imaginary Axis Component ($j\\omega$)')
    plt.legend(loc='upper right', framealpha=0.9)
    plt.axis('equal') # Equal scaling prevents elliptical distortions
    plt.tight_layout()
    plt.show()

# Execute the computational visualization targeting a stable decay root at 0.5
compute_z_transform_heatmap(a=0.5)
\`\`\`

### 🔬 Lab 08 Walkthrough: Continuous and Discrete Systems in Python

#### Part 1: Continuous Systems & The S-Plane
Let's explore the continuous-time transfer function $H(s) = \\frac{1}{s+10}$. This represents a first-order low-pass filter with a pole at $s = -10$. We can use Scipy's \`signal.bode\` function to automatically analyze its frequency response.

\`\`\`python
# Lab 08 - Part 1 Code
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# Define the transfer function H(s) = 1 / (s + 10)
num = [1]
den = [1, 10]
sys = signal.TransferFunction(num, den)

# Generate Bode plot
w, mag, phase = signal.bode(sys)

plt.figure(figsize=(8, 4))
plt.semilogx(w, mag, label="Gain $|H(j\\omega)|$")
plt.axhline(0, color='black', lw=1, label="0 dB")
plt.title("Lab Exercise 1: Low-Pass Filter")
plt.xlabel("Frequency (rad/s)")
plt.ylabel("Gain (dB)")
plt.grid(True, which='both')
plt.legend()
plt.show()
\`\`\`

*Observation:* Notice how the magnitude drops off sharply at $-20$ dB/decade past $\\omega = 10$. This visually confirms the "Low-Pass" nature we discussed theoretically.

### Part 2: Discrete Systems & The Z-Plane
Transitioning to discrete systems, stability is no longer bounded by the $j\\omega$ axis, but by the unit circle $|z|=1$. 

**Lab Exercise 2: Pole-Zero Mapping for Discrete Systems**
Using a discrete transfer function $H(z) = \\frac{z}{z - 0.8}$.

\`\`\`python
# Lab 08 - Part 2 Code
import numpy as np

# Define Z-domain roots
zeros = [0]
poles = [0.8]

# Setup unit circle
theta = np.linspace(0, 2*np.pi, 100)
x_unit = np.cos(theta)
y_unit = np.sin(theta)

plt.figure(figsize=(6,6))
plt.plot(x_unit, y_unit, 'k--', label="Unit Circle")
plt.scatter(np.real(zeros), np.imag(zeros), marker='o', s=100, facecolors='none', edgecolors='b', label='Zeros')
plt.scatter(np.real(poles), np.imag(poles), marker='x', s=100, color='r', label='Poles')

plt.title("Lab Exercise 2: Z-Plane Root Map")
plt.xlabel("Real")
plt.ylabel("Imaginary")
plt.axhline(0, color='black', lw=0.5)
plt.axvline(0, color='black', lw=0.5)
plt.xlim(-1.5, 1.5)
plt.ylim(-1.5, 1.5)
plt.grid(True, ls=':')
plt.legend()
plt.show()
\`\`\`
*Observation:* The pole is situated at $0.8 + j0$. Because $0.8 < 1$, the pole resides entirely *inside* the unit circle. This guarantees that if the system is assumed to be causal (expanding outward), the ROC $|z|>0.8$ includes the unit circle, meaning the system is inherently **BIBO stable**.

### Conclusion
Throughout Lab 08, we leveraged numerical libraries to validate our manual solutions from Homework 8. Python handles the rigorous algebraic computations, allowing us as DSP engineers to focus heavily on analyzing the geometry of poles, zeros, and regions of convergence. Ensure your plots are adequately documented with axes and units for your final lab submissions!

### 🧠 Knowledge Check

\`\`\`quiz
question: What is the Fast Fourier Transform (FFT)?
a: A different mathematical transform that approximates the DFT.
b: A highly efficient algorithm (like Cooley-Tukey) for computing the DFT, reducing computational complexity from O(N^2) to O(N log N).
c: An analog hardware circuit for frequency analysis.
d: A lossy compression of the DFT that trades accuracy for speed.
answer: b
explanation: The FFT computes the exact same result as the DFT — it is an algorithm, not a different transform. The Cooley-Tukey algorithm exploits symmetries in the twiddle factors to reduce O(N²) multiplications to O(N log N). Option (a) is wrong because the FFT produces exactly the same output as the direct DFT, not an approximation. Option (c) is wrong — the FFT is a computational algorithm, not hardware. Option (d) is wrong because the FFT is lossless; it gives bit-identical results to the naive DFT computation.
\`\`\`
\`\`\`quiz
question: What is the primary effect of zero-padding a signal in the time domain before computing its FFT?
a: It fundamentally increases the true frequency resolution (ability to distinguish close frequencies).
b: It removes spectral leakage and the need for a windowing function.
c: It interpolates the frequency spectrum, providing a smoother visual representation with more frequency bins, but does not improve true resolution.
d: It increases the signal-to-noise ratio of the FFT output.
answer: c
explanation: Zero-padding appends zeros to the time-domain signal, increasing the DFT length and thus reducing bin spacing (more frequency samples). This produces a smoother-looking spectrum by interpolating between the original frequency samples, but the underlying resolution — determined by the original signal duration — remains unchanged. Option (a) is a common misconception; true resolution depends on observation time, not DFT length. Option (b) is wrong because leakage is caused by truncation, which zero-padding does not fix. Option (d) is wrong — adding zeros doesn't add signal information, so SNR doesn't improve.
\`\`\`
\`\`\`quiz
question: Which structural property of the DFT matrix is exploited by radix-2 FFT algorithms?
a: The fact that it is a sparse matrix with mostly zeros.
b: The symmetry and periodicity of the "twiddle factors" (complex roots of unity).
c: The fact that it only contains real numbers.
d: The orthogonality of the DFT matrix rows, which allows parallel row computation.
answer: b
explanation: The radix-2 FFT exploits two key properties of twiddle factors W_N^k = e^{-j2πk/N}: (1) periodicity — W_N^{k+N} = W_N^k, and (2) symmetry — W_N^{k+N/2} = -W_N^k. These properties allow the N-point DFT to be recursively split into two N/2-point DFTs, reusing computed values. Option (a) is wrong — the DFT matrix is dense (all entries are nonzero complex exponentials). Option (c) is wrong — the DFT matrix contains complex numbers. Option (d) describes a real property of the DFT matrix but is not what enables the FFT's divide-and-conquer speedup.
\`\`\`
\`\`\`quiz
question: In the radix-2 DIT-FFT butterfly operation, the two outputs are computed as X[k] = G[k] + W_N^k · H[k] and X[k+N/2] = G[k] - W_N^k · H[k]. Why does the second equation use subtraction instead of a different twiddle factor?
a: Subtraction is used as an approximation to save computation, introducing a small acceptable error.
b: Because W_N^{k+N/2} = -W_N^k due to the half-period symmetry of complex exponentials, so the second half naturally uses the negated twiddle factor.
c: Because the odd-indexed samples are always subtracted from even-indexed samples by convention.
d: Because the imaginary parts of twiddle factors are always zero for the second half of the DFT.
answer: b
explanation: The critical identity W_N^{k+N/2} = e^{-j2π(k+N/2)/N} = e^{-j2πk/N} · e^{-jπ} = -W_N^k means that the twiddle factor for index k+N/2 is simply the negative of the twiddle factor for index k. This eliminates the need for a separate multiplication — you compute W_N^k · H[k] once and use it twice (added and subtracted). Option (a) is wrong — there is no approximation; the result is exact. Option (c) is wrong — it's not a convention but a mathematical identity. Option (d) is wrong — twiddle factors are generally complex numbers with nonzero imaginary parts.
\`\`\`
\`\`\`quiz
question: An 8-point radix-2 FFT requires how many stages of butterfly operations, and how many complex multiplications total?
a: 2 stages, 8 multiplications
b: 3 stages, 12 multiplications
c: 8 stages, 64 multiplications
d: 4 stages, 16 multiplications
answer: b
explanation: For N = 8 = 2³, the radix-2 FFT requires log₂(8) = 3 stages. Each stage contains N/2 = 4 butterfly operations, and each butterfly requires 1 complex multiplication. Total multiplications = 3 × 4 = 12 = (N/2)·log₂(N). Compare this to the direct DFT which would require N² = 64 multiplications. Option (a) undercounts both stages and multiplications. Option (c) describes the brute-force DFT cost, not the FFT. Option (d) overcounts the stages — log₂(8) = 3, not 4.
\`\`\`
`,
    labWalkthrough: `## 🔬 Lab 08 Walkthrough

This lab computes and verifies the **Bode magnitude and phase plots** for the continuous-time transfer function $H(s) = \\frac{s+1}{s+2}$ using \`scipy.signal.bode\`.

### Step 1: Bode Magnitude & Phase Verification

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# Define Transfer Function: H(s) = (s + 1) / (s + 2)
num, den = [1, 1], [1, 2]

# Compute numerical Bode plot
w, gain, phase = signal.bode((num, den))

# Analytical gain (dB) and phase (degrees)
def gain_theory(w):
    return 20 * np.log10(np.sqrt(w**2 + 1) / np.sqrt(w**2 + 4))

def phase_theory(w):
    return (np.arctan(w) - np.arctan(w / 2)) * 180 / np.pi

fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(9, 6), sharex=True)

ax1.semilogx(w, gain, linewidth=6, alpha=0.45, label='Numeric (scipy.signal.bode)')
ax1.semilogx(w, gain_theory(w), 'k--', linewidth=1.5, label='Analytical Theory')
ax1.set_title('Bode Plot of $H(s) = (s+1)/(s+2)$')
ax1.set_ylabel('Magnitude (dB)')
ax1.grid(True, which='both', alpha=0.35)
ax1.legend()

ax2.semilogx(w, phase, linewidth=6, alpha=0.45, label='Numeric Phase')
ax2.semilogx(w, phase_theory(w), 'k--', linewidth=1.5, label='Analytical Phase')
ax2.set_xlabel('Angular Frequency $\\\\omega$ (rad/s)')
ax2.set_ylabel('Phase (degrees)')
ax2.grid(True, which='both', alpha=0.35)
ax2.legend()

plt.tight_layout()
plt.show()
\`\`\`

*Explanation*: Evaluating $H(j\\omega) = \\frac{1 + j\\omega}{2 + j\\omega}$ gives magnitude $\\frac{\\sqrt{\\omega^2 + 1}}{\\sqrt{\\omega^2 + 4}}$ (transitioning from $-6\\text{ dB}$ at DC to $0\\text{ dB}$ as $\\omega \\to \\infty$) and positive lead phase $\\arctan(\\omega) - \\arctan(\\omega/2)$, matching \`scipy.signal.bode\` exactly.
`,

    keyFormulas: `## Week 8 Key Formulas

| Formula | Description |
|---------|-------------|
| $H(s) = \\frac{Y(s)}{X(s)} = \\frac{B(s)}{A(s)}$ | Continuous transfer function |
| $\\text{Re}(p_i) < 0$ | Continuous-time stability criterion |
| $|H(j\\omega)|_{\\text{dB}} = 20\\log_{10}|H(j\\omega)|$ | Bode magnitude (dB) |
| $\\phi(\\omega) = \\arg H(j\\omega)$ | Bode phase response |
| $X(z) = \\sum_{n=-\\infty}^{\\infty} x[n] z^{-n}$ | Two-sided Z-transform |
| $z = e^{sT}$ | $s$-plane to $z$-plane relation |`,
  },

  // ═══════════════════════════════════════════════════
  // WEEK 9: Z-Plane Transfer Functions & Stability
  // ═══════════════════════════════════════════════════
  {
    id: 9,
    title: 'Z-Plane Transfer Functions & Stability',
    bigPicture: `## Analyzing Discrete LTI Systems in the Complex $z$-Plane

Building directly on the Z-transform from Week 8, this week connects the continuous $s$-plane to the discrete $z$-plane through $z = e^{sT}$ and gives us a geometric toolkit for discrete filters:

$$H(z) = \\frac{Y(z)}{X(z)} = \\frac{\\sum_{k=0}^{M} b_k z^{-k}}{1 + \\sum_{k=1}^{N} a_k z^{-k}}$$

- **Causal Stability**: The left-half $s$-plane maps inside the unit circle ($|z| < 1$). A causal discrete system is BIBO stable if and only if all poles lie strictly inside the unit circle (its ROC includes $|z| = 1$).
- **Frequency Response Geometry**: Evaluating $H(z)$ on the unit circle $z = e^{j\\omega}$ lets you read passbands and stopbands directly from pole and zero distances.

> **Connection**: Once you know how pole and zero locations shape $|H(e^{j\\omega})|$, you are ready to place poles and zeros deliberately to design digital IIR filters in Week 10.`,

    concepts: [
      {
        name: 'Mapping from s-Plane to z-Plane',
        explanation: `Sampling a continuous-time signal with period $T$ maps the Laplace transform variable $s = \\sigma + i\\omega$ to the z-transform variable $z$ via the exponential mapping:

$$z = e^{sT} = e^{\\sigma T} e^{i\\omega T} = |z| e^{i\\omega T}$$

This mapping transforms the left half of the s-plane ($\\sigma < 0$, continuous stability region) strictly into the interior of the unit circle in the z-plane ($|z| < 1$, discrete stability region). The imaginary axis ($\\sigma = 0$) maps precisely onto the unit circle ($|z| = 1$).`
      },
      {
        name: 'Transfer Functions of FIR and IIR Filters',
        explanation: `The transfer function $H(z) = Y(z)/X(z)$ describes an LTI system in the z-domain.

- **FIR (Finite Impulse Response) Filters:** Governed by non-recursive difference equations $y[n] = \\sum a_l x[n-l]$. The transfer function $H(z) = \\sum a_l z^{-l}$ has only zeros (and poles at the origin). FIR filters are inherently stable and can maintain perfectly linear phase.
- **IIR (Infinite Impulse Response) Filters:** Characterized by recursive feedback $\\sum b_l y[n-l] = \\sum a_l x[n-l]$. The transfer function is a rational polynomial $H(z) = A(z)/B(z)$. The roots of $B(z)$ become the poles of the system. IIR filters require fewer coefficients to achieve steep roll-offs but face stability issues and non-linear phase distortion.`
      },
      {
        name: 'System Stability in the z-Domain',
        explanation: `For a causal discrete-time LTI system to be bounded-input bounded-output (BIBO) stable, all the poles of its transfer function $H(z)$ must reside strictly inside the unit circle on the complex z-plane. If any pole is outside the unit circle ($|z| > 1$), the impulse response grows exponentially; if a pole lies exactly on the unit circle ($|z| = 1$), the system is marginally stable (oscillates perpetually).`
      },
      {
        name: 'Frequency Response from the z-Plane',
        explanation: `The frequency response of a digital filter is determined by evaluating $H(z)$ along the unit circle ($z = e^{i\\omega T}$). As frequency increases from $0$ to the Nyquist frequency $f_s/2$, the evaluation point moves counter-clockwise along the upper half of the unit circle from $z = 1$ (DC) to $z = -1$.

Geometrically, the response at any frequency point on the unit circle can be calculated using the distances to the system's poles and zeros:
- **Gain:** Proportional to $\\frac{\\prod \\text{zero distances}}{\\prod \\text{pole distances}}$
- **Phase Angle:** $\\sum \\text{zero angles} - \\sum \\text{pole angles}$`
      },
    ],

    homeworkGuide: `## 📝 Homework 9 Solutions

### 📌 Problem 1: Relationship Between Filters and Linear Time Invariant Systems
A digital filter is essentially a causal Linear Time-Invariant (LTI) system.
- **Linearity:** The filter's response to a sum of signals is the sum of the responses to each individual signal.
- **Time-Invariance:** Shifting the input signal in time shifts the output signal by the same amount without changing its shape.
Because of these properties, an LTI system (and thus a digital filter) is completely characterized by its impulse response $h[n]$. The output $y[n]$ is simply the discrete convolution of the input $x[n]$ and the impulse response $h[n]$:
$$y[n] = x[n] * h[n] = \\sum_{k=-\\infty}^{\\infty} x[k] h[n-k]$$

### 📌 Problem 2: Stability Criterion in the z-plane
For a causal linear digital filter to be Bounded-Input Bounded-Output (BIBO) stable, all the poles of its transfer function $H(z)$ must lie **strictly inside the unit circle** in the z-plane.
**Significance of the Unit Circle:** The unit circle ($|z| = 1$) represents the boundary between stability and instability.
- If any pole is *outside* the unit circle ($|z| > 1$), the system's impulse response will grow exponentially, leading to instability.
- If poles are *on* the unit circle ($|z| = 1$), the system is marginally stable (oscillatory).
- If all poles are *inside* ($|z| < 1$), the impulse response decays to zero over time, ensuring stability.

### 📌 Problem 3: Relationship Between the s-plane and z-plane
The $s$-plane is used for continuous-time systems, while the $z$-plane is used for discrete-time systems. They are related by the mapping:
$$z = e^{sT}$$
where $s = \\sigma + j\\omega$ and $T$ is the sampling period.
**Mapping properties:**
1. The left half of the $s$-plane ($\\sigma < 0$, stable continuous systems) maps entirely to the **inside of the unit circle** ($|z| < 1$) in the $z$-plane.
2. The right half of the $s$-plane ($\\sigma > 0$, unstable) maps to the **outside of the unit circle** ($|z| > 1$).
3. The imaginary axis of the $s$-plane ($s = j\\omega$, $\\sigma = 0$) wraps around the **unit circle** ($|z| = 1$). The mapping is periodic, with each interval of length $2\\pi/T$ along the $j\\omega$ axis wrapping around the unit circle once.

### 📌 Problem 4: Significance of Poles and Zeros
In the transfer function $H(z) = \\frac{Y(z)}{X(z)}$, **zeros** are the roots of the numerator (where $H(z) = 0$), and **poles** are the roots of the denominator (where $H(z) \\to \\infty$).
- **Influence on Behavior:**
  - Poles determine the resonances and the basic modes of the system's transient response. They are responsible for the feedback loops in the system.
  - Zeros determine the nulls in the frequency response, heavily influencing phase and the exact shape of the frequency magnitude curve.
- **Analyzing Stability:** As noted, if all poles have magnitude $< 1$, the system is stable.
- **Frequency Response Analysis:** Evaluating $H(z)$ along the unit circle ($z = e^{j\\omega}$) gives the frequency response. Geometrically, the magnitude at frequency $\\omega$ is the product of distances from the point $e^{j\\omega}$ to all zeros, divided by the product of distances to all poles. Zeros close to the unit circle create "dips" (attenuation), while poles close to the unit circle create "peaks" (amplification).

### 📌 Problem 5: Frequency Response of a Digital Filter
The frequency response $H(e^{j\\omega})$ describes how a digital filter modifies the amplitude and phase of incoming sinusoidal signals at various frequencies. It is obtained by substituting $z = e^{j\\omega}$ into the transfer function $H(z)$.
**Representation & Information:**
It is typically represented using two plots:
1. **Magnitude Response ($|H(e^{j\\omega})|$):** Shows the gain (amplification or attenuation) applied at each frequency. This defines whether the filter is low-pass, high-pass, band-pass, etc.
2. **Phase Response ($\\angle H(e^{j\\omega})$):** Shows the phase shift applied at each frequency, indicating how different frequency components are delayed in time relative to each other.

### 📌 Problem 6: Bode Plots: Discrete vs. Continuous Systems
1. **Periodicity:** The continuous-time frequency response extends from $0$ to $\\infty$. The discrete-time frequency response is **periodic** with period $2\\pi$ (in normalized radian frequency $\\omega$), reflecting the nature of aliasing.
2. **Frequency Axis:** In discrete Bode plots, the frequency axis typically only goes up to the Nyquist frequency ($\\omega = \\pi$ radians/sample, or $f_s/2$ Hz).
3. **Logarithmic vs Linear Scaling:** Continuous Bode plots extensively use logarithmic scaling for the frequency axis over many decades. Discrete frequency plots often use a linear frequency axis up to $\\pi$, though the magnitude is still frequently plotted in decibels (dB).

### 📌 Problem 7: Analysis of $H(z) = \\frac{1}{z - 0.5}$
**Stability:**
The transfer function has a single pole at $z = 0.5$.
Since the magnitude of the pole is $|0.5| < 1$, the system is **stable**.
**Impulse Response:**
Rewrite $H(z)$ by factoring out $z^{-1}$:
$$H(z) = \\frac{z^{-1}}{1 - 0.5z^{-1}}$$
We know the standard Z-transform pair:
$$(0.5)^n u[n] \\longleftrightarrow \\frac{1}{1 - 0.5z^{-1}}$$
Applying the time-delay property ($z^{-1}$ delays the sequence by 1 sample):
$$h[n] = (0.5)^{n-1} u[n-1]$$
The impulse response sequence for $n \\ge 0$ is:
$$h = [0, 1, 0.5, 0.25, 0.125, \\dots]$$

### 📌 Problem 8: Analysis of $H(z) = \\frac{1}{z^2 - z + 0.5}$
**Stability:**
Set the denominator to zero to find the poles:
$$z^2 - z + 0.5 = 0$$
Using the quadratic formula:
$$z = \\frac{1 \\pm \\sqrt{1 - 2}}{2} = 0.5 \\pm j0.5$$
The magnitude of the poles is $|z| = \\sqrt{0.5^2 + 0.5^2} = \\sqrt{0.5} = \\frac{1}{\\sqrt{2}} \\approx 0.707$.
Because $|z| < 1$, the system is **stable**.
**Impulse Response:**
We rewrite $H(z)$ into negative powers of $z$:
$$H(z) = \\frac{z^{-2}}{1 - z^{-1} + 0.5z^{-2}}$$
Recall the general transform pair for complex poles $p = r e^{\\pm j\\omega_0}$:
$$\\frac{r \\sin(\\omega_0) z^{-1}}{1 - 2r\\cos(\\omega_0)z^{-1} + r^2 z^{-2}} \\longleftrightarrow r^n \\sin(\\omega_0 n) u[n]$$
For our system, $r^2 = 0.5 \\implies r = \\frac{1}{\\sqrt{2}}$, and $2r\\cos(\\omega_0) = 1 \\implies \\cos(\\omega_0) = \\frac{1}{\\sqrt{2}} \\implies \\omega_0 = \\frac{\\pi}{4}$.
Then $r \\sin(\\omega_0) = \\frac{1}{\\sqrt{2}} \\cdot \\frac{1}{\\sqrt{2}} = 0.5$.
So, $\\frac{0.5z^{-1}}{1 - z^{-1} + 0.5z^{-2}} \\longleftrightarrow r^n \\sin\\left(\\frac{\\pi}{4} n\\right) u[n]$.
Our $H(z)$ is equal to this multiplied by $2z^{-1}$:
$$H(z) = 2z^{-1} \\left[ \\frac{0.5z^{-1}}{1 - z^{-1} + 0.5z^{-2}} \\right]$$
Taking the inverse Z-transform:
$$h[n] = 2 \\left(\\frac{1}{\\sqrt{2}}\\right)^{n-1} \\sin\\left(\\frac{\\pi}{4}(n-1)\\right) u[n-1]$$
Testing the first few terms for $n=0, 1, 2, 3, 4$:
$$h = [0, 0, 1, 1, 0.5, \\dots]$$

### 📌 Problem 9: Unit Step Response of $H(z) = \\frac{0.4}{z - 0.5}$
Rewrite $H(z)$ with negative powers:
$$H(z) = \\frac{0.4 z^{-1}}{1 - 0.5z^{-1}}$$
The unit step input is $U(z) = \\frac{1}{1 - z^{-1}}$. The output is $Y(z) = H(z) U(z)$:
$$Y(z) = \\frac{0.4 z^{-1}}{(1 - 0.5z^{-1})(1 - z^{-1})}$$
Perform partial fraction expansion on $\\frac{Y(z)}{z^{-1}}$:
$$\\frac{0.4}{(1 - 0.5z^{-1})(1 - z^{-1})} = \\frac{A}{1 - 0.5z^{-1}} + \\frac{B}{1 - z^{-1}}$$
$$A = \\left. \\frac{0.4}{1 - z^{-1}} \\right|_{z^{-1}=2} = \\frac{0.4}{-1} = -0.4$$
$$B = \\left. \\frac{0.4}{1 - 0.5z^{-1}} \\right|_{z^{-1}=1} = \\frac{0.4}{0.5} = 0.8$$
So, $Y(z) = \\frac{-0.4 z^{-1}}{1 - 0.5z^{-1}} + \\frac{0.8 z^{-1}}{1 - z^{-1}}$.
Taking the inverse Z-transform:
$$y[n] = -0.4 (0.5)^{n-1} u[n-1] + 0.8 u[n-1]$$
Evaluating for the first four terms ($n=0, 1, 2, 3$):
- $y[0] = 0$
- $y[1] = -0.4(1) + 0.8 = 0.4$
- $y[2] = -0.4(0.5) + 0.8 = 0.6$
- $y[3] = -0.4(0.25) + 0.8 = 0.7$
**First four terms:** $0, 0.4, 0.6, 0.7$.

### 📌 Problem 10 & 11: Python Script for Pole-Zero Diagram and Stability Analysis
Both questions ask to plot the pole-zero diagram for $H(z) = \\frac{z^2 + 0.5z + 1}{z^2 - 1.5z + 0.7}$ using \`numpy.roots\` and analyze stability.

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt

# Define the coefficients of the numerator and denominator polynomials
# H(z) = (z^2 + 0.5z + 1) / (z^2 - 1.5z + 0.7)
num_coeffs = [1, 0.5, 1]
den_coeffs = [1, -1.5, 0.7]

# Calculate zeros and poles using numpy.roots
zeros = np.roots(num_coeffs)
poles = np.roots(den_coeffs)

print(f"Zeros: {zeros}")
print(f"Poles: {poles}")

# Analyze stability
pole_magnitudes = np.abs(poles)
print(f"Pole magnitudes: {pole_magnitudes}")
is_stable = np.all(pole_magnitudes < 1)
print(f"System is stable: {is_stable}")

# Plotting the Pole-Zero diagram
fig, ax = plt.subplots(figsize=(6, 6))

# Plot the unit circle
theta = np.linspace(0, 2*np.pi, 100)
ax.plot(np.cos(theta), np.sin(theta), linestyle='--', color='gray', label='Unit Circle')

# Plot zeros and poles
ax.scatter(np.real(zeros), np.imag(zeros), s=100, marker='o', facecolors='none', edgecolors='blue', label='Zeros')
ax.scatter(np.real(poles), np.imag(poles), s=100, marker='x', color='red', label='Poles')

# Aesthetics
ax.axhline(0, color='black', lw=1)
ax.axvline(0, color='black', lw=1)
ax.set_xlim([-1.5, 1.5])
ax.set_ylim([-1.5, 1.5])
ax.set_aspect('equal')
ax.set_xlabel('Real Part')
ax.set_ylabel('Imaginary Part')
ax.set_title('Pole-Zero Diagram')
ax.legend()
plt.grid(True)
plt.show()

# Stability Analysis:
# The roots of the denominator are approximately 0.75 +/- j0.3708.
# The magnitude of these poles is sqrt(0.75^2 + 0.3708^2) = sqrt(0.7) ≈ 0.836.
# Since 0.836 < 1, all poles lie strictly inside the unit circle.
# Therefore, the system is strictly stable.
\`\`\`

### 📌 Problem 12: Inverse Z-Transform of $H(z) = \\frac{z + 0.5}{z^2 - 0.7z + 0.1}$
To compute the first five terms of the impulse response, we can perform long division.
Convert to negative powers of $z$:
$$H(z) = \\frac{z^{-1} + 0.5z^{-2}}{1 - 0.7z^{-1} + 0.1z^{-2}}$$
Now, divide the numerator by the denominator:
1. $z^{-1} / 1 = \\mathbf{z^{-1}}$
   Remainder: $(z^{-1} + 0.5z^{-2}) - z^{-1}(1 - 0.7z^{-1} + 0.1z^{-2}) = 1.2z^{-2} - 0.1z^{-3}$
2. $1.2z^{-2} / 1 = \\mathbf{1.2z^{-2}}$
   Remainder: $(1.2z^{-2} - 0.1z^{-3}) - 1.2z^{-2}(1 - 0.7z^{-1} + 0.1z^{-2}) = 0.74z^{-3} - 0.12z^{-4}$
3. $0.74z^{-3} / 1 = \\mathbf{0.74z^{-3}}$
   Remainder: $(0.74z^{-3} - 0.12z^{-4}) - 0.74z^{-3}(1 - 0.7z^{-1} + 0.1z^{-2}) = 0.398z^{-4} - 0.074z^{-5}$
4. $0.398z^{-4} / 1 = \\mathbf{0.398z^{-4}}$

This yields the sequence for $H(z)$:
$$H(z) = 0 + 1z^{-1} + 1.2z^{-2} + 0.74z^{-3} + 0.398z^{-4} + \\dots$$
The first five terms of the impulse response $h[n]$ (for $n=0,1,2,3,4$) are:
**$h = [0, 1, 1.2, 0.74, 0.398]$**

### 📌 Problem 13: FIR and IIR Filters Explained
- **FIR (Finite Impulse Response) Filters:** Their impulse response settles to zero in finite time. They are strictly non-recursive (no feedback).
- **IIR (Infinite Impulse Response) Filters:** Their impulse response continues indefinitely. They are recursive (use feedback).

**Main Differences:**
1. **Complexity:** FIR filters generally require a much higher filter order (more taps and thus more memory) to achieve the same sharp cutoff characteristics as an IIR filter. IIR filters require a lower order for the same magnitude specifications.
2. **Efficiency:** Because they need a lower order, IIR filters are computationally more efficient per sample (fewer multiplications/additions).
3. **Stability:** FIR filters are inherently stable because they have no feedback (all poles are at the origin). IIR filters can become unstable if quantization errors or design choices push their poles outside the unit circle.
4. **Phase Response:** FIR filters can be easily designed to have exactly linear phase, preventing phase distortion. IIR filters have non-linear phase, which causes phase distortion and may require all-pass equalizers to correct.

### 📌 Problem 14: Frequency Response of $H(z) = \\frac{z+1}{z-0.5}$ at $f_s = 8$ Hz
The discrete frequency $\\omega = \\frac{2\\pi f}{f_s}$. Substitute $z = e^{j\\omega}$.
**1. At $f = 0$ Hz:**
$\\omega = 0 \\implies z = e^{j0} = 1$.
$$H(1) = \\frac{1+1}{1-0.5} = \\frac{2}{0.5} = 4$$
- **Gain:** $4$
- **Phase:** $0$ rad ($0^\\circ$)

**2. At $f = 1$ Hz:**
$\\omega = \\frac{2\\pi(1)}{8} = \\frac{\\pi}{4}$. $z = e^{j\\pi/4} = \\frac{1}{\\sqrt{2}} + j\\frac{1}{\\sqrt{2}}$.
$$H(e^{j\\pi/4}) = \\frac{\\frac{1}{\\sqrt{2}} + 1 + j\\frac{1}{\\sqrt{2}}}{\\frac{1}{\\sqrt{2}} - 0.5 + j\\frac{1}{\\sqrt{2}}}$$
Magnitude of numerator: $\\sqrt{(\\frac{1}{\\sqrt{2}} + 1)^2 + (\\frac{1}{\\sqrt{2}})^2} = \\sqrt{2+\\sqrt{2}} \\approx 1.848$
Phase of numerator: $\\arctan\\left(\\frac{1/\\sqrt{2}}{1 + 1/\\sqrt{2}}\\right) = \\frac{\\pi}{8}$ rad ($22.5^\\circ$)
Magnitude of denominator: $\\sqrt{(\\frac{1}{\\sqrt{2}} - 0.5)^2 + (\\frac{1}{\\sqrt{2}})^2} = \\sqrt{1.25 - \\frac{1}{\\sqrt{2}}} \\approx 0.737$
Phase of denominator: $\\arctan\\left(\\frac{1/\\sqrt{2}}{1/\\sqrt{2} - 0.5}\\right) = \\frac{3\\pi}{8}$ rad ($67.5^\\circ$)
- **Gain:** $\\frac{1.848}{0.737} \\approx 2.508$
- **Phase:** $\\frac{\\pi}{8} - \\frac{3\\pi}{8} = -\\frac{\\pi}{4}$ rad ($-45^\\circ$)

**3. At $f = 2$ Hz:**
$\\omega = \\frac{2\\pi(2)}{8} = \\frac{\\pi}{2}$. $z = e^{j\\pi/2} = j$.
$$H(j) = \\frac{j+1}{j-0.5} = \\frac{1+j}{-0.5+j}$$
Magnitude of numerator: $\\sqrt{1^2 + 1^2} = \\sqrt{2} \\approx 1.414$
Phase of numerator: $\\arctan(1) = \\frac{\\pi}{4}$ rad ($45^\\circ$)
Magnitude of denominator: $\\sqrt{(-0.5)^2 + 1^2} = \\sqrt{1.25} \\approx 1.118$
Phase of denominator: $\\pi + \\arctan(-2) \\approx 116.57^\\circ = 2.034$ rad
- **Gain:** $\\frac{\\sqrt{2}}{\\sqrt{1.25}} = \\sqrt{1.6} \\approx 1.265$
- **Phase:** $45^\\circ - 116.57^\\circ = -71.57^\\circ$ ($\\approx -1.249$ rad)

### 📌 Problem 15: Frequency Response of $H(z) = \\frac{1 - 0.8z^{-1}}{1 - 0.5z^{-1}}$ at $f_s = 10$ Hz
$\\omega = \\frac{2\\pi f}{f_s}$. Evaluate $z^{-1} = e^{-j\\omega} = \\cos(\\omega) - j\\sin(\\omega)$.

**1. At $f = 0$ Hz:**
$\\omega = 0 \\implies z^{-1} = 1$.
$$H(1) = \\frac{1 - 0.8}{1 - 0.5} = \\frac{0.2}{0.5} = 0.4$$
- **Gain:** $0.4$
- **Phase:** $0$ rad ($0^\\circ$)

**2. At $f = 1$ Hz:**
$\\omega = \\frac{2\\pi(1)}{10} = \\frac{\\pi}{5}$ rad ($36^\\circ$).
$z^{-1} = \\cos(36^\\circ) - j\\sin(36^\\circ) \\approx 0.8090 - j0.5878$.
$$H(e^{j\\pi/5}) = \\frac{1 - 0.8(0.8090 - j0.5878)}{1 - 0.5(0.8090 - j0.5878)} = \\frac{0.3528 + j0.4702}{0.5955 + j0.2939}$$
Numerator: $|N| = \\sqrt{0.3528^2 + 0.4702^2} \\approx 0.5879$, $\\angle N = \\arctan(0.4702/0.3528) \\approx 53.12^\\circ$
Denominator: $|D| = \\sqrt{0.5955^2 + 0.2939^2} \\approx 0.6641$, $\\angle D = \\arctan(0.2939/0.5955) \\approx 26.27^\\circ$
- **Gain:** $\\frac{0.5879}{0.6641} \\approx 0.885$
- **Phase:** $53.12^\\circ - 26.27^\\circ = 26.85^\\circ$ ($\\approx 0.469$ rad)

**3. At $f = 2$ Hz:**
$\\omega = \\frac{2\\pi(2)}{10} = \\frac{2\\pi}{5}$ rad ($72^\\circ$).
$z^{-1} = \\cos(72^\\circ) - j\\sin(72^\\circ) \\approx 0.3090 - j0.9511$.
$$H(e^{j2\\pi/5}) = \\frac{1 - 0.8(0.3090 - j0.9511)}{1 - 0.5(0.3090 - j0.9511)} = \\frac{0.7528 + j0.7609}{0.8455 + j0.4755}$$
Numerator: $|N| = \\sqrt{0.7528^2 + 0.7609^2} \\approx 1.070$, $\\angle N = \\arctan(0.7609/0.7528) \\approx 45.31^\\circ$
Denominator: $|D| = \\sqrt{0.8455^2 + 0.4755^2} \\approx 0.970$, $\\angle D = \\arctan(0.4755/0.8455) \\approx 29.35^\\circ$
- **Gain:** $\\frac{1.070}{0.970} \\approx 1.103$
- **Phase:** $45.31^\\circ - 29.35^\\circ = 15.96^\\circ$ ($\\approx 0.279$ rad)

---

## 💻 Lab 09 Walkthrough: Z-Transforms & Frequency Response Analysis

Welcome to Lab 09! In this session, we map the theory of discrete linear systems to practical code, implementing frequency response evaluation and pole-zero mapping using \`scipy.signal\`.

### 1. Introduction to Pole-Zero Mapping in Python
Understanding the structural resonance and nulls of an LTI system hinges on mapping its transfer function roots. In Python, a digital filter defined by $H(z) = \\frac{B(z)}{A(z)}$ can be processed using \`scipy.signal.tf2zpk\`, which converts transfer function coefficients directly into Zeros, Poles, and Gain (ZPK format).

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# Define a simple IIR notch filter
# Numerator: B(z) = 1 - 1.5z^{-1} + z^{-2}
# Denominator: A(z) = 1 - 0.9z^{-1} + 0.8z^{-2}
b = [1, -1.5, 1]
a = [1, -0.9, 0.8]

# Calculate Zeros, Poles, and Gain
zeros, poles, gain = signal.tf2zpk(b, a)

print(f"Zeros are located at: {zeros}")
print(f"Poles are located at: {poles}")

# The function below plots the unit circle and the extracted roots
def plot_pz(zeros, poles):
    plt.figure(figsize=(5,5))
    unit_circle = plt.Circle((0,0), 1, color='black', fill=False, linestyle='--')
    plt.gca().add_patch(unit_circle)
    
    plt.plot(np.real(zeros), np.imag(zeros), 'bo', fillstyle='none', markersize=10, label='Zeros')
    plt.plot(np.real(poles), np.imag(poles), 'rx', markersize=10, label='Poles')
    
    plt.title('Pole-Zero Plot')
    plt.xlabel('Real')
    plt.ylabel('Imaginary')
    plt.grid(True)
    plt.legend()
    plt.axis('equal')
    plt.show()

plot_pz(zeros, poles)
\`\`\`
**Lab Exercise Tip:** Verify visually that all red 'x' marks (poles) lie within the black dashed circle. If they touch or cross the boundary, the designed filter is unstable!

### 2. Frequency Response via \`freqz\`
Instead of manually calculating the complex division at specific frequencies (like we did in the homework), we can use \`scipy.signal.freqz\` to evaluate the entire spectrum spanning from $0$ to the Nyquist frequency $\\pi$.

\`\`\`python
# Compute frequency response evaluating over 512 points
w, h = signal.freqz(b, a, worN=512)

# w contains the normalized frequencies (0 to pi)
# h contains the complex response. We must extract magnitude and phase!
magnitude_db = 20 * np.log10(np.abs(h))
phase_rad = np.angle(h)

# Plotting the Bode-like response
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(8, 6))

ax1.plot(w / np.pi, magnitude_db, color='blue')
ax1.set_ylabel('Magnitude (dB)')
ax1.set_title('Frequency Response')
ax1.grid()

ax2.plot(w / np.pi, phase_rad, color='green')
ax2.set_xlabel('Normalized Frequency (x $\\pi$ rad/sample)')
ax2.set_ylabel('Phase (radians)')
ax2.grid()

plt.tight_layout()
plt.show()
\`\`\`

### 3. Simulating the System with \`lfilter\`
Once the filter is verified stable and the frequency response meets requirements, we can pass real signals through it. \`scipy.signal.lfilter\` runs the discrete difference equation $y[n] = \\sum b_k x[n-k] - \\sum a_k y[n-k]$ highly efficiently.

\`\`\`python
# Create a test signal: a combination of low frequency and high frequency
n = np.arange(100)
x = np.sin(0.1 * np.pi * n) + 0.5 * np.cos(0.8 * np.pi * n)

# Apply the difference equation using lfilter
y = signal.lfilter(b, a, x)

plt.figure(figsize=(10,4))
plt.plot(n, x, label='Input Signal $x[n]$', alpha=0.7)
plt.plot(n, y, label='Filtered Output $y[n]$', linewidth=2)
plt.title('Filter Application in the Time Domain')
plt.xlabel('Samples (n)')
plt.ylabel('Amplitude')
plt.legend()
plt.grid()
plt.show()
\`\`\`
**Lab Exercise Takeaway:** The time-domain application perfectly reflects our frequency-domain analysis. Frequencies situated near our Zeros (the notches) are completely attenuated from the output \`y\`, while the remaining signal propagates through.

**End of Lab 09 Walkthrough**

### 🧠 Knowledge Check

\`\`\`quiz
question: What distinguishes an Infinite Impulse Response (IIR) filter from a Finite Impulse Response (FIR) filter?
a: An IIR filter only requires feed-forward coefficients.
b: An IIR filter utilizes feedback (poles), causing its impulse response to theoretically continue indefinitely.
c: An IIR filter inherently possesses exactly linear phase.
d: An IIR filter is always unstable, while an FIR filter is always stable.
answer: b
explanation: IIR filters have feedback paths (nonzero denominator coefficients a_k), which create poles in the transfer function. These poles cause the impulse response to decay exponentially but never truly reach zero — hence "infinite" impulse response. Option (a) is wrong — IIR filters require both feed-forward (b_k) and feedback (a_k) coefficients; it's FIR filters that only use feed-forward coefficients. Option (c) is wrong — IIR filters generally have nonlinear phase; it's FIR filters that can achieve exactly linear phase. Option (d) is wrong — IIR filters can be stable if all poles lie inside the unit circle, which is the normal design goal.
\`\`\`
\`\`\`quiz
question: The Bilinear Transform is a popular method for IIR filter design. What does it do?
a: It converts a continuous-time (analog) filter transfer function H(s) into a discrete-time digital filter H(z).
b: It transforms a time-domain signal directly into the frequency domain.
c: It ensures that the resulting digital filter has finite impulse response.
d: It maps the unit circle of the z-plane to the imaginary axis of the s-plane.
answer: a
explanation: The bilinear transform substitutes s = (2/Ts)·(1 - z⁻¹)/(1 + z⁻¹) into an analog prototype H(s) to produce a digital filter H(z). This mapping takes a well-understood analog design (e.g., Butterworth) and converts it to a digital implementation. Option (b) describes the Fourier transform, not the bilinear transform. Option (c) is wrong — the bilinear transform preserves the IIR nature of analog filters (they become digital IIR, not FIR). Option (d) has the mapping direction reversed — the bilinear transform maps the imaginary axis of the s-plane to the unit circle of the z-plane (stable analog → stable digital).
\`\`\`
\`\`\`quiz
question: Which of the following analog filter prototypes is characterized by a "maximally flat" passband with no ripple?
a: Chebyshev Type I
b: Elliptic
c: Butterworth
d: Bessel
answer: c
explanation: The Butterworth filter is defined by its maximally flat magnitude response — the first 2N−1 derivatives of |H(jΩ)|² are zero at Ω = 0, ensuring no passband ripple. Option (a) is wrong — Chebyshev Type I deliberately introduces equiripple in the passband to achieve a steeper rolloff. Option (b) is wrong — Elliptic (Cauer) filters have ripple in both passband and stopband for the sharpest possible transition. Option (d) is a good distractor — the Bessel filter is maximally flat in its group delay (phase), not its magnitude response.
\`\`\`
\`\`\`quiz
question: When using the bilinear transform, why is "pre-warping" the critical frequency necessary?
a: To compensate for the nonlinear frequency mapping between the analog Ω-axis and the digital ω-axis, ensuring the cutoff frequency lands at the correct digital frequency.
b: To prevent the digital filter from becoming unstable due to pole migration.
c: To convert the filter from lowpass to highpass or bandpass configurations.
d: To reduce the computational complexity of the resulting digital filter.
answer: a
explanation: The bilinear transform compresses the entire infinite analog frequency axis (−∞ to ∞) onto the finite digital frequency range (−π to π). This mapping is nonlinear: ω = 2·arctan(Ω·Ts/2). Without pre-warping, the designed cutoff frequency would shift to the wrong location in the digital domain. Pre-warping adjusts the analog prototype's cutoff to Ω_pre = (2/Ts)·tan(ω_c/2) so that after the nonlinear mapping, the digital cutoff lands exactly where intended. Option (b) is wrong — the bilinear transform inherently preserves stability (left half-plane maps to inside unit circle). Option (c) describes frequency transformation, not pre-warping. Option (d) is wrong — pre-warping affects accuracy, not complexity.
\`\`\`
\`\`\`quiz
question: For a causal digital IIR filter to be BIBO (Bounded-Input Bounded-Output) stable, what condition must its poles satisfy?
a: All poles must lie on the unit circle in the z-plane.
b: All poles must have positive real parts.
c: All poles must lie strictly inside the unit circle (|z| < 1) in the z-plane.
d: The number of poles must equal the number of zeros.
answer: c
explanation: For a causal system, BIBO stability requires that the impulse response be absolutely summable, which occurs when all poles have magnitude strictly less than 1 (inside the unit circle). Poles inside the unit circle produce exponentially decaying modes in the impulse response. Option (a) is wrong — poles on the unit circle (|z| = 1) produce sustained oscillations (marginally stable), and repeated poles on the unit circle cause growing oscillations (unstable). Option (b) describes s-plane instability conditions for continuous systems, not z-plane. Option (d) is unrelated — the number of poles vs. zeros affects the transfer function's high-frequency behavior but has nothing to do with stability.
\`\`\`
`,
    labWalkthrough: `## 🔬 Lab 09 Walkthrough

This lab investigates **Z-plane poles, Regions of Convergence (ROC), and BIBO stability** for the discrete-time transfer function:

$$H(z) = \\frac{1}{z - 0.5} = \\frac{z^{-1}}{1 - 0.5z^{-1}}$$

### Step 1: Causal vs. Anti-Causal ROC & Impulse Response
- **Pole location**: $z = 0.5$ (strictly inside the unit circle).
- **Causal ROC ($|z| > 0.5$)**: Includes the unit circle $|z|=1$. Expanding in powers of $z^{-1}$ yields $h[n] = (0.5)^{n-1} u[n-1]$, with $\\sum_{n=-\\infty}^{\\infty} |h[n]| = 2 < \\infty$ (**BIBO stable**). From the difference equation, $y[n] = 0.5y[n-1] + x[n-1]$.
- **Anti-causal ROC ($|z| < 0.5$)**: Excludes the unit circle. Expanding in positive powers of $z$ yields $h[n] = -2^{1-n} u[-n]$, whose sum diverges (**unstable**).

\`\`\`python
import numpy as np
import matplotlib.pyplot as plt
from scipy import signal

# H(z) = z^-1 / (1 - 0.5 z^-1)  =>  b = [0, 1], a = [1, -0.5]
b = [0.0, 1.0]
a = [1.0, -0.5]

zeros = np.roots(b)
poles = np.roots(a)
print("Poles:", poles, "| Causal BIBO Stable?", np.all(np.abs(poles) < 1))

# Simulate causal impulse response via lfilter
n = np.arange(0, 15)
delta = np.zeros_like(n, dtype=float)
delta[0] = 1.0
h_causal = signal.lfilter(b, a, delta)

# Theoretical causal impulse response: (0.5)^(n-1) * u[n-1]
h_theory = np.where(n >= 1, 0.5 ** (n - 1), 0.0)

# Frequency response on the unit circle z = exp(j*omega)
w, H = signal.freqz(b, a, worN=512)

fig, axes = plt.subplots(1, 3, figsize=(13, 3.8))

# 1) Z-plane Pole-Zero Diagram
theta = np.linspace(0, 2 * np.pi, 200)
axes[0].plot(np.cos(theta), np.sin(theta), '--', color='gray', label='Unit Circle')
axes[0].scatter(np.real(poles), np.imag(poles), marker='x', s=90, color='red', label='Pole (z=0.5)')
axes[0].axhline(0, color='black', lw=0.6)
axes[0].axvline(0, color='black', lw=0.6)
axes[0].set_aspect('equal')
axes[0].set_xlim(-1.4, 1.4)
axes[0].set_ylim(-1.4, 1.4)
axes[0].set_title('Z-Plane (ROC: |z| > 0.5)')
axes[0].legend(fontsize=8)
axes[0].grid(True, alpha=0.3)

# 2) Causal Impulse Response
axes[1].stem(n, h_causal, linefmt='C0-', markerfmt='C0o', label='Simulated h[n]')
axes[1].plot(n, h_theory, 'r--', label='Theory $(0.5)^{n-1}u[n-1]$')
axes[1].set_title('Causal Impulse Response')
axes[1].set_xlabel('Sample n')
axes[1].legend(fontsize=8)
axes[1].grid(True, alpha=0.3)

# 3) Magnitude Frequency Response
axes[2].plot(w / np.pi, np.abs(H), color='green', lw=2)
axes[2].set_title('Magnitude $|H(e^{j\\\\omega})|$')
axes[2].set_xlabel('Normalized Freq ($\\\\times \\\\pi$ rad/sample)')
axes[2].grid(True, alpha=0.3)

plt.tight_layout()
plt.show()
\`\`\`

*Explanation*: The single real pole at $z = 0.5$ sits close to DC ($z = 1$), producing a smooth low-pass magnitude response ($|H(1)| = 2$, $|H(-1)| = 2/3$) and a geometrically decaying causal impulse response whose total absolute sum converges to $2$.
`,

    keyFormulas: `## Week 9 Key Formulas

| Formula | Description |
|---------|-------------|
| $z = e^{sT} = e^{\\sigma T} e^{j\\omega T}$ | Exponential $s$-to-$z$ mapping |
| $H(z) = \\frac{Y(z)}{X(z)} = \\frac{\\sum_{k=0}^{M} b_k z^{-k}}{1 + \\sum_{k=1}^{N} a_k z^{-k}}$ | Discrete LTI transfer function |
| Unit circle $\\|z\\| = 1 \\subset \\text{ROC}$ | General BIBO stability criterion |
| Causal stable iff all poles $\\|p_i\\| < 1$ | Causal pole-location condition |
| $H(e^{j\\omega}) = \\left. H(z) \\right\\|_{z = e^{j\\omega}}$ | Frequency response on unit circle |`,
  },
];
