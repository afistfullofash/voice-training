/**
 * Calculates LPC coefficients using the Levinson-Durbin recursion.
 * @param {Float32Array} signal - The windowed input frame.
 * @param {number} order - The LPC order (usually 10-14 for speech).
 */
export function calculateLPC(signal, order) {
    const r = new Float32Array(order + 1);
    const n = signal.length;

    // 1. Calculate Autocorrelation
    for (let i = 0; i <= order; i++) {
        let sum = 0;
        for (let j = 0; j < n - i; j++) {
            sum += signal[j] * signal[j + i];
        }
        r[i] = sum;
    }

    // Handle silence edge-case
    if (r[0] === 0) return new Float32Array(order).fill(0);

    const a = new Float32Array(order + 1);
    const k = new Float32Array(order + 1);
    let e = r[0];

    a[0] = 1.0;

    // 2. Levinson-Durbin Recursion
    for (let i = 1; i <= order; i++) {
        let acc = 0;
        for (let j = 1; j < i; j++) {
            acc += a[j] * r[i - j];
        }
        k[i] = (r[i] - acc) / e;
        a[i] = k[i];

        for (let j = 1; j < i; j++) {
            a[j] -= k[i] * a[i - j];
        }
        e *= (1.0 - k[i] * k[i]);
    }

    // Return prediction coefficients (excluding the leading 1.0)
    return a.slice(1);
}

/**
 * Extracts formants by evaluating angles of the LPC polynomial roots.
 * For production, use an exact root-finding algorithm (Durand-Kerner or Jenkins-Traub).
 * This fallback samples the LPC spectrum to find peak resonances.
 */
export function extractFormants(lpcCoeffs, sampleRate) {
    const numPoints = 512; 
    const magnitudes = new Float32Array(numPoints);
    const peaks = [];

    // Evaluate the frequency response along the upper half of the unit circle
    for (let i = 0; i < numPoints; i++) {
        const omega = (Math.PI * i) / numPoints;
        let real = 1.0;
        let imag = 0.0;

        for (let j = 0; j < lpcCoeffs.length; j++) {
            const angle = omega * (j + 1);
            real += lpcCoeffs[j] * Math.cos(angle);
            imag -= lpcCoeffs[j] * Math.sin(angle);
        }

        const power = 1.0 / (real * real + imag * imag);
        magnitudes[i] = parseFloat(power);
    }

    // Peak-picking spectrum anomalies
    for (let i = 1; i < numPoints - 1; i++) {
        if (magnitudes[i] > magnitudes[i - 1] && magnitudes[i] > magnitudes[i + 1]) {
            const freq = (i * sampleRate) / (2 * numPoints);
            // Formants typically reside above 250Hz up to Nyquist
            if (freq > 250 && freq < 4500) {
                peaks.push({ freq, val: magnitudes[i] });
            }
        }
    }

    // Sort by energy value to isolate dominant vocal track resonances
    peaks.sort((a, b) => b.val - a.val);
    
    // Sort the top candidates chronologically by frequency to match F1, F2, F3
    const finalFormants = peaks.slice(0, 3).sort((a, b) => a.freq - b.freq);

    return {
        f1: finalFormants[0]?.freq || null,
        f2: finalFormants[1]?.freq || null,
        f3: finalFormants[2]?.freq || null
    };
}
