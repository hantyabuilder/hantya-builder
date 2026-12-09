import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Cpu, Play, Square, Activity, Database, Gauge, Zap, HelpCircle } from 'lucide-react';

interface LlamaDiagnosticMonitorProps {
  online: boolean;
  baseUrl: string;
}

interface SpeedDataPoint {
  time: number; // seconds
  speed: number; // t/s
}

// Preset Hardware Profiles
interface HardwareProfile {
  name: string;
  totalVram: number; // GB
  totalRam: number;  // GB
  type: 'nvidia' | 'amd' | 'apple' | 'cpu';
  description: string;
}

const HARDWARE_PROFILES: HardwareProfile[] = [
  { name: 'High-Spec Rig (170GB RAM)', totalVram: 24.0, totalRam: 170.0, type: 'nvidia', description: 'Sistem High-End dengan kapasitas RAM raksasa untuk model GGUF berat.' },
  { name: 'NVIDIA RTX 4090 Setup', totalVram: 24.0, totalRam: 64.0, type: 'nvidia', description: 'Premium GPU. Memuat model berukuran besar sepenuhnya di high-speed VRAM.' },
  { name: 'NVIDIA RTX 3060 Setup', totalVram: 12.0, totalRam: 32.0, type: 'nvidia', description: 'Sistem mainstream. Ideal untuk model 7B/8B dengan offloading penuh/parsial.' },
  { name: 'Apple M3 Max Setup', totalVram: 28.0, totalRam: 36.0, type: 'apple', description: 'Unified memory architecture. Akselerasi CPU-GPU bersama berkecepatan tinggi.' },
  { name: 'CPU Only Setup (Intel/AMD)', totalVram: 0.0, totalRam: 16.0, type: 'cpu', description: 'Menjalankan model sepenuhnya di System RAM tanpa akselerasi GPU.' },
];

export const LlamaDiagnosticMonitor: React.FC<LlamaDiagnosticMonitorProps> = ({ online, baseUrl }) => {
  // Config & Benchmarking States
  const [benchmarking, setBenchmarking] = useState(false);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [loadStage, setLoadStage] = useState<string>('Ready to start diagnostic');
  
  // Custom specifications (especially for high-spec rigs like 170GB RAM, 30GB+ GGUF)
  const [totalRam, setTotalRam] = useState<number>(() => {
    return Number(localStorage.getItem('antigravity_llamacpp_custom_ram') || '170');
  });
  const [totalVram, setTotalVram] = useState<number>(() => {
    return Number(localStorage.getItem('antigravity_llamacpp_custom_vram') || '24');
  });
  const [gpuType, setGpuType] = useState<'nvidia' | 'amd' | 'apple' | 'cpu'>(() => {
    return (localStorage.getItem('antigravity_llamacpp_custom_gputype') as any) || 'nvidia';
  });

  // Track active online model name
  const [activeModelId, setActiveModelId] = useState<string>('');

  // Automatically fetch online model name to estimate footprint
  useEffect(() => {
    if (online && baseUrl) {
      const cleanUrl = baseUrl.replace(/\/+$/, '');
      fetch(`${cleanUrl}/v1/models`)
        .then((res) => res.json())
        .then((data) => {
          if (data && Array.isArray(data.data) && data.data.length > 0) {
            setActiveModelId(data.data[0].id || '');
          }
        })
        .catch(() => {});
    } else {
      setActiveModelId('');
    }
  }, [online, baseUrl]);

  // Derived profile descriptor based on user's entered RAM, VRAM, and GPU type
  const profile = React.useMemo<HardwareProfile>(() => {
    // Find if current specs match an exact preset
    const exactPreset = HARDWARE_PROFILES.find(
      (p) => p.totalRam === totalRam && p.totalVram === (gpuType === 'cpu' ? 0 : totalVram) && p.type === gpuType
    );
    if (exactPreset) return exactPreset;

    const vramStr = gpuType === 'cpu' ? '0' : `${totalVram}`;
    return {
      name: 'Custom Hardware Setup...',
      totalVram: gpuType === 'cpu' ? 0 : totalVram,
      totalRam,
      type: gpuType,
      description: `Spesifikasi Kustom: System RAM ${totalRam} GB, GPU VRAM ${vramStr} GB (${gpuType.toUpperCase()}).`,
    };
  }, [totalRam, totalVram, gpuType]);

  // Save specs on change
  useEffect(() => {
    localStorage.setItem('antigravity_llamacpp_custom_ram', totalRam.toString());
    localStorage.setItem('antigravity_llamacpp_custom_vram', totalVram.toString());
    localStorage.setItem('antigravity_llamacpp_custom_gputype', gpuType);
  }, [totalRam, totalVram, gpuType]);

  // Function to estimate GGUF footprint based on active model name or hardware
  const modelSizeGb = React.useMemo(() => {
    if (!activeModelId) {
      // Offline simulation: scale GGUF size proportionally to 25% of memory to keep diagnostics realistic
      // Cap at 80GB, minimum 4.0GB
      const totalAvailable = totalRam + (gpuType === 'cpu' ? 0 : totalVram);
      const computed = totalAvailable * 0.25;
      return Math.max(4.0, Math.min(80.0, Number(computed.toFixed(1))));
    }

    const idLower = activeModelId.toLowerCase();
    
    // Approximate parameter count
    let params = 8;
    if (idLower.includes('70b')) params = 70;
    else if (idLower.includes('34b') || idLower.includes('35b') || idLower.includes('33b')) params = 34;
    else if (idLower.includes('13b')) params = 13;
    else if (idLower.includes('14b')) params = 14;
    else if (idLower.includes('3b')) params = 3;
    else if (idLower.includes('1b')) params = 1;
    else if (idLower.includes('2b')) params = 2;
    else if (idLower.includes('11b')) params = 11;
    else if (idLower.includes('12b')) params = 12;
    else if (idLower.includes('22b')) params = 22;
    else if (idLower.includes('7b')) params = 7;

    // Quantization bits estimation (GB per billion params)
    let quantFactor = 0.65; // Standard Q4_K_M
    if (idLower.includes('q2')) quantFactor = 0.35;
    else if (idLower.includes('q3')) quantFactor = 0.48;
    else if (idLower.includes('q4')) quantFactor = 0.65;
    else if (idLower.includes('q5')) quantFactor = 0.78;
    else if (idLower.includes('q6')) quantFactor = 0.88;
    else if (idLower.includes('q8')) quantFactor = 1.15;
    else if (idLower.includes('f16') || idLower.includes('fp16')) quantFactor = 2.1;

    return Math.max(1.0, Number((params * quantFactor).toFixed(1)));
  }, [activeModelId, totalRam, totalVram, gpuType]);

  // Real-time metrics
  const [vramUsed, setVramUsed] = useState<number>(0); // GB
  const [ramUsed, setRamUsed] = useState<number>(1.2); // GB
  const [layersOffloaded, setLayersOffloaded] = useState<string>('0/32');
  const [avgSpeed, setAvgSpeed] = useState<number>(0); // t/s
  const [liveSpeed, setLiveSpeed] = useState<number>(0); // t/s
  const [speedHistory, setSpeedHistory] = useState<SpeedDataPoint[]>([]);

  // DOM Refs for D3
  const vramChartRef = useRef<SVGSVGElement | null>(null);
  const speedChartRef = useRef<SVGSVGElement | null>(null);

  // Interval Ref to clean up
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const secondsRef = useRef<number>(0);

  // Render VRAM Chart with D3
  useEffect(() => {
    if (!vramChartRef.current) return;

    // Clear previous elements
    d3.select(vramChartRef.current).selectAll('*').remove();

    const svg = d3.select(vramChartRef.current);
    const width = vramChartRef.current.clientWidth || 400;
    const height = 65;
    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const isCpuOnly = profile.totalVram === 0;
    const totalMemory = isCpuOnly ? profile.totalRam : profile.totalVram;
    const usedMemory = isCpuOnly ? ramUsed : vramUsed;
    const label = isCpuOnly ? 'System RAM' : 'GPU VRAM';

    // Scales
    const xScale = d3.scaleLinear()
      .domain([0, totalMemory])
      .range([0, width]);

    // Draw background bar
    svg.append('rect')
      .attr('width', width)
      .attr('height', 16)
      .attr('y', 20)
      .attr('rx', 8)
      .attr('fill', '#18181b') // zinc-900
      .attr('stroke', '#27272a') // zinc-800
      .attr('stroke-width', 1.5);

    // Draw used memory bar (gradient)
    const gradientId = `vram-grad-${profile.type}`;
    const defs = svg.append('defs');
    const gradient = defs.append('linearGradient')
      .attr('id', gradientId)
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '100%')
      .attr('y2', '0%');

    if (profile.type === 'nvidia') {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#3b82f6'); // blue-500
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#f59e0b'); // amber-500
    } else if (profile.type === 'apple') {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#ec4899'); // pink-500
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#8b5cf6'); // purple-500
    } else {
      gradient.append('stop').attr('offset', '0%').attr('stop-color', '#a1a1aa'); // zinc-400
      gradient.append('stop').attr('offset', '100%').attr('stop-color', '#71717a'); // zinc-500
    }

    svg.append('rect')
      .attr('width', xScale(usedMemory))
      .attr('height', 16)
      .attr('y', 20)
      .attr('rx', 8)
      .attr('fill', `url(#${gradientId})`)
      .style('transition', 'width 0.4s ease-out');

    // Labels & values
    svg.append('text')
      .attr('x', 0)
      .attr('y', 14)
      .attr('fill', '#a1a1aa') // zinc-400
      .attr('font-size', '10px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
      .text(`${label} Allocation:`);

    svg.append('text')
      .attr('x', width)
      .attr('y', 14)
      .attr('text-anchor', 'end')
      .attr('fill', '#f4f4f5') // zinc-100
      .attr('font-weight', 'bold')
      .attr('font-size', '11px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
      .text(`${usedMemory.toFixed(2)} GB / ${totalMemory.toFixed(1)} GB`);

    // Legend Tick marks
    const ticks = xScale.ticks(5);
    ticks.forEach((tick) => {
      if (tick > totalMemory) return;
      svg.append('line')
        .attr('x1', xScale(tick))
        .attr('y1', 36)
        .attr('x2', xScale(tick))
        .attr('y2', 41)
        .attr('stroke', '#3f3f46');

      svg.append('text')
        .attr('x', xScale(tick))
        .attr('y', 52)
        .attr('text-anchor', 'middle')
        .attr('fill', '#52525b')
        .attr('font-size', '9px')
        .attr('font-family', 'ui-monospace, SFMono-Regular, monospace')
        .text(`${tick}G`);
    });

  }, [vramUsed, ramUsed, profile]);

  // Render Speed (Tokens Per Second) Scrolling Line Chart with D3
  useEffect(() => {
    if (!speedChartRef.current) return;

    d3.select(speedChartRef.current).selectAll('*').remove();

    const svg = d3.select(speedChartRef.current);
    const width = speedChartRef.current.clientWidth || 400;
    const height = 150;
    const margin = { top: 15, right: 15, bottom: 25, left: 35 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left}, ${margin.top})`);

    // Data points
    const data = speedHistory.length > 0 ? speedHistory : [{ time: 0, speed: 0 }];

    // Scales
    const maxTime = d3.max(data, d => d.time) || 10;
    const minTime = Math.max(0, maxTime - 15); // Show last 15 seconds scrolling

    const xScale = d3.scaleLinear()
      .domain([minTime, maxTime])
      .range([0, chartWidth]);

    const maxSpeed = Math.max(20, d3.max(data, d => d.speed) * 1.2 || 20);
    const yScale = d3.scaleLinear()
      .domain([0, maxSpeed])
      .range([chartHeight, 0]);

    // Gridlines (Y-axis)
    g.append('g')
      .attr('class', 'grid')
      .call(d3.axisLeft(yScale)
        .ticks(4)
        .tickSize(-chartWidth)
        .tickFormat(() => '')
      )
      .selectAll('.tick line')
      .attr('stroke', '#18181b')
      .attr('stroke-width', 1);

    // Axes
    const xAxis = d3.axisBottom(xScale)
      .ticks(6)
      .tickFormat(d => `${d}s`);

    const yAxis = d3.axisLeft(yScale)
      .ticks(4)
      .tickFormat(d => `${d}`);

    g.append('g')
      .attr('transform', `translate(0, ${chartHeight})`)
      .call(xAxis)
      .selectAll('text')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace');

    g.append('g')
      .call(yAxis)
      .selectAll('text')
      .attr('fill', '#71717a')
      .attr('font-size', '9px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace');

    // Draw area under curve
    const area = d3.area<SpeedDataPoint>()
      .x(d => xScale(d.time))
      .y0(chartHeight)
      .y1(d => yScale(d.speed))
      .curve(d3.curveMonotoneX);

    // Area Gradient
    const defs = svg.append('defs');
    const areaGrad = defs.append('linearGradient')
      .attr('id', 'speed-area-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');

    areaGrad.append('stop').attr('offset', '0%').attr('stop-color', '#f59e0b').attr('stop-opacity', 0.25);
    areaGrad.append('stop').attr('offset', '100%').attr('stop-color', '#f59e0b').attr('stop-opacity', 0);

    g.append('path')
      .datum(data)
      .attr('fill', 'url(#speed-area-grad)')
      .attr('d', area);

    // Draw line
    const line = d3.line<SpeedDataPoint>()
      .x(d => xScale(d.time))
      .y(d => yScale(d.speed))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(data)
      .attr('fill', 'none')
      .attr('stroke', '#f59e0b') // Amber-500
      .attr('stroke-width', 2.5)
      .attr('d', line);

    // Add glowing dot for the latest value
    const latest = data[data.length - 1];
    if (latest && latest.time > 0) {
      g.append('circle')
        .attr('cx', xScale(latest.time))
        .attr('cy', yScale(latest.speed))
        .attr('r', 5)
        .attr('fill', '#f59e0b')
        .attr('stroke', '#000')
        .attr('stroke-width', 1);

      g.append('circle')
        .attr('cx', xScale(latest.time))
        .attr('cy', yScale(latest.speed))
        .attr('r', 10)
        .attr('fill', '#f59e0b')
        .attr('opacity', 0.4)
        .attr('class', 'animate-ping-slow')
        .style('transform-origin', `${xScale(latest.time)}px ${yScale(latest.speed)}px`);
    }

  }, [speedHistory]);

  const stopBenchmark = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setBenchmarking(false);
    setLiveSpeed(0);
  };

  const runDiagnostic = async () => {
    stopBenchmark();
    setBenchmarking(true);
    setLoadProgress(0);
    setSpeedHistory([]);
    setLiveSpeed(0);
    setAvgSpeed(0);
    secondsRef.current = 0;

    // Phase 1: Simulate / Execute GGUF Load Sequence
    const stages = [
      { text: 'Inisialisasi parser GGUF...', time: 600, vram: 0, ram: 1.2 },
      { text: `Membaca metadata model (${modelSizeGb.toFixed(1)} GB) & tensor info...`, time: 800, vram: 0.1, ram: 1.5 },
      { text: 'Mengalokasikan buffer memory konteks KV...', time: 800, vram: 0.4, ram: 1.8 },
      { text: 'Offloading model layers ke hardware...', time: 1500, vram: 0, ram: 2.2 }
    ];

    let currentStageIndex = 0;
    const runLoadStages = async () => {
      if (currentStageIndex < stages.length) {
        const stage = stages[currentStageIndex];
        setLoadStage(stage.text);
        
        // Calculate offload layer limits based on actual VRAM and model size
        let targetVram = 0;
        let layerText = '0/32 (CPU Only)';

        if (profile.totalVram === 0) {
          targetVram = 0;
          layerText = '0/32 (100% CPU RAM)';
        } else if (profile.totalVram >= modelSizeGb + 1.5) {
          // Fully offloaded to GPU
          targetVram = modelSizeGb;
          layerText = '32/32 (100% GPU VRAM)';
        } else if (profile.totalVram > 1.5) {
          // Partial offload
          const maxLayers = Math.floor(((profile.totalVram - 1.0) / modelSizeGb) * 32);
          const safeLayers = Math.min(32, Math.max(0, maxLayers));
          targetVram = (safeLayers / 32) * modelSizeGb;
          layerText = `${safeLayers}/32 (Hybrid VRAM/RAM)`;
        } else {
          targetVram = 0;
          layerText = '0/32 (100% CPU RAM)';
        }

        if (currentStageIndex === 3) {
          setVramUsed(targetVram);
          setLayersOffloaded(layerText);
          const ramNeededForModel = Math.max(0.2, modelSizeGb - targetVram);
          setRamUsed(Math.min(profile.totalRam, ramNeededForModel + 1.2));
        } else {
          setVramUsed(stage.vram === 0 ? 0 : Math.min(targetVram, stage.vram));
          setRamUsed(Math.min(profile.totalRam, stage.ram));
        }

        setLoadProgress(Math.min(95, Math.round(((currentStageIndex + 1) / stages.length) * 100)));
        currentStageIndex++;
        setTimeout(runLoadStages, stage.time);
      } else {
        // Model Loaded! Start inference stream sequence
        setLoadProgress(100);
        setLoadStage(`Model ${modelSizeGb.toFixed(1)} GB siap di memori. Menjalankan simulasi inferensi streaming...`);
        startInferenceStream();
      }
    };

    runLoadStages();
  };

  const startInferenceStream = () => {
    // Generate simulated/measured speeds based on Hardware Profile & Model Size
    // Calculate the ratio of the model that is successfully loaded into high-speed VRAM
    const vramRatio = modelSizeGb > 0 ? (vramUsed / modelSizeGb) : 0;

    let baseSpeed = 4.0; // CPU baseline for large model inference speed (t/s)
    let maxGpuSpeed = 15.0; // standard budget GPU

    if (profile.type === 'nvidia') {
      if (profile.totalVram >= 20) {
        maxGpuSpeed = 65.0; // high-end RTX 4090/3090 specs
      } else if (profile.totalVram >= 10) {
        maxGpuSpeed = 38.0; // mid-range RTX
      } else {
        maxGpuSpeed = 18.0;
      }
    } else if (profile.type === 'apple') {
      maxGpuSpeed = 28.5; // Apple unified memory bandwidth speed
    }

    // Blend speed: CPU speed for the CPU-loaded portion + GPU speed for the GPU-loaded portion
    // Larger model weights mean longer computation time, so divide/scale by weight factor
    const modelWeightFactor = Math.max(0.2, 10 / (modelSizeGb + 2)); 
    let speedCalculated = (baseSpeed * (1 - vramRatio) + maxGpuSpeed * vramRatio) * modelWeightFactor;
    
    // Give M-series or top GPU setups higher baseline performance
    if (profile.type === 'apple' && profile.totalRam >= 64) {
      speedCalculated = Math.max(speedCalculated, 18.0 * modelWeightFactor);
    }

    let baseSpeedSimulated = Math.max(1.0, speedCalculated);
    let variance = Math.max(0.5, baseSpeedSimulated * 0.1);

    const intervalMs = 300;
    timerRef.current = setInterval(() => {
      secondsRef.current += intervalMs / 1000;
      const currTime = Number(secondsRef.current.toFixed(1));

      // Generate a dynamic speed following a warm-up and natural variability
      let speedFactor = 1.0;
      if (currTime < 1.5) {
        speedFactor = 0.4 + (currTime / 1.5) * 0.6; // warm-up latency / TTFT
      }

      const currentSpeed = Math.max(0.2, (baseSpeedSimulated + (Math.sin(currTime) * variance) + (Math.random() * variance * 0.5)) * speedFactor);
      
      setLiveSpeed(currentSpeed);
      
      setSpeedHistory((prev) => {
        const next = [...prev, { time: currTime, speed: currentSpeed }];
        // Keep last 45 data points to maintain a smooth scrolling view
        if (next.length > 50) next.shift();
        return next;
      });

      // Calculate running average
      setAvgSpeed((prev) => prev === 0 ? currentSpeed : (prev * 0.9) + (currentSpeed * 0.1));

      if (currTime >= 15) {
        // Benchmark complete
        stopBenchmark();
        setLoadStage('Diagnostic Selesai. Hasil benchmark dicatat.');
      }
    }, intervalMs);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <div className="p-4 bg-[#08080c] border border-zinc-800 rounded-xl space-y-4 font-sans">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/60 pb-3">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-200">Local Hardware Performance Diagnostics</span>
        </div>
        
        {/* Hardware Selector Profile */}
        <div className="flex items-center gap-1.5 bg-zinc-900 px-2 py-1 rounded-lg border border-zinc-800">
          <span className="text-[10px] text-zinc-500 font-mono">Template:</span>
          <select
            value={profile.name}
            onChange={(e) => {
              const selected = HARDWARE_PROFILES.find(p => p.name === e.target.value);
              if (selected) {
                setTotalRam(selected.totalRam);
                setTotalVram(selected.totalVram);
                setGpuType(selected.type);
                stopBenchmark();
                setLoadProgress(0);
                setLoadStage('Hardware Profile changed. Ready to test.');
                setVramUsed(0);
                setLiveSpeed(0);
                setAvgSpeed(0);
                setSpeedHistory([]);
              }
            }}
            className="bg-transparent text-[11px] font-mono text-zinc-300 font-semibold focus:outline-none cursor-pointer"
            disabled={benchmarking}
          >
            {HARDWARE_PROFILES.map((p) => (
              <option key={p.name} value={p.name} className="bg-zinc-950 text-zinc-300">
                {p.name}
              </option>
            ))}
            {profile.name === 'Custom Hardware Setup...' && (
              <option value="Custom Hardware Setup..." className="bg-zinc-950 text-amber-400">
                Custom Hardware Setup...
              </option>
            )}
          </select>
        </div>
      </div>

      <p className="text-[11px] text-zinc-400 leading-relaxed font-sans mt-1 bg-zinc-900/30 p-2.5 rounded border border-zinc-800/40">
        {profile.description} Llama.cpp menggunakan model terkompresi (.gguf) dan mengalokasikan <code className="text-amber-400">layer-offloading</code> pada GPU VRAM untuk mempercepat kalkulasi. Sistem mendeteksi ukuran GGUF model aktif secara otomatis (~{modelSizeGb.toFixed(1)} GB) untuk kalkulasi beban memori Anda.
      </p>

      {/* Dynamic Specs Customization Grid (Always Visible & Unlocked) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-3.5 bg-amber-500/5 border border-amber-500/10 rounded-xl">
        <div className="space-y-1">
          <label className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">System RAM Capacity</label>
          <div className="flex items-center gap-1.5 bg-zinc-950 px-2.5 py-1.5 rounded-lg border border-zinc-800 focus-within:border-amber-500/50 transition">
            <input
              type="number"
              min="1"
              max="16384"
              step="1"
              value={totalRam}
              onChange={(e) => {
                setTotalRam(Math.max(1, Number(e.target.value) || 1));
                stopBenchmark();
              }}
              className="w-full bg-transparent text-xs font-mono text-zinc-100 focus:outline-none font-bold"
              disabled={benchmarking}
            />
            <span className="text-[10px] text-zinc-500 font-mono font-bold">GB</span>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">GPU VRAM Capacity</label>
          <div className="flex items-center gap-1.5 bg-zinc-950 px-2.5 py-1.5 rounded-lg border border-zinc-800 focus-within:border-amber-500/50 transition disabled:opacity-50">
            <input
              type="number"
              min="0"
              max="2048"
              step="1"
              value={gpuType === 'cpu' ? 0 : totalVram}
              onChange={(e) => {
                setTotalVram(Math.max(0, Number(e.target.value) || 0));
                stopBenchmark();
              }}
              className="w-full bg-transparent text-xs font-mono text-zinc-100 focus:outline-none disabled:text-zinc-600 font-bold"
              disabled={benchmarking || gpuType === 'cpu'}
            />
            <span className="text-[10px] text-zinc-500 font-mono font-bold">GB</span>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-mono text-amber-400 uppercase tracking-wider block">GPU Accelerator Mode</label>
          <select
            value={gpuType}
            onChange={(e) => {
              setGpuType(e.target.value as any);
              stopBenchmark();
            }}
            className="w-full bg-zinc-950 text-xs font-mono text-zinc-100 px-2.5 py-2 rounded-lg border border-zinc-800 focus:outline-none focus:border-amber-500/50 cursor-pointer"
            disabled={benchmarking}
          >
            <option value="nvidia" className="bg-zinc-950">NVIDIA CUDA</option>
            <option value="amd" className="bg-zinc-950">AMD ROCm</option>
            <option value="apple" className="bg-zinc-950">Apple Metal</option>
            <option value="cpu" className="bg-zinc-950">CPU Only (No GPU)</option>
          </select>
        </div>
      </div>

      {/* Main Diagnostic Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* VRAM & Loader Status Panel */}
        <div className="space-y-4">
          {/* D3 VRAM / RAM bar chart container */}
          <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-1">
            <svg ref={vramChartRef} className="w-full" style={{ minHeight: '65px' }}></svg>
          </div>

          {/* Load Status Summary */}
          <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl space-y-3">
            <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1.5"><Database className="w-3.5 h-3.5 text-zinc-500" /> Layer Offloading:</span>
              <span className="font-bold text-zinc-200">{layersOffloaded}</span>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-zinc-500 uppercase tracking-wider text-[9px]">GGUF Load Status</span>
                <span className="text-amber-400 font-bold">{loadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-300"
                  style={{ width: `${loadProgress}%` }}
                ></div>
              </div>
              <div className="text-[10px] text-zinc-400 truncate font-mono bg-zinc-900/50 p-1.5 rounded border border-zinc-800/30">
                {loadStage}
              </div>
            </div>
          </div>
        </div>

        {/* Inference Token Chart Panel */}
        <div className="space-y-3 flex flex-col justify-between">
          <div className="p-3 bg-zinc-950 border border-zinc-800/80 rounded-xl flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between text-[11px] font-mono pb-2 border-b border-zinc-800/40">
              <span className="text-zinc-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-amber-400" />
                <span>Live Tokens/Sec:</span>
              </span>
              <span className="font-bold text-amber-300 text-xs">
                {liveSpeed > 0 ? `${liveSpeed.toFixed(1)} T/S` : 'Idle'}
              </span>
            </div>

            {/* D3 Line Chart Container */}
            <div className="flex-1 min-h-[120px] flex items-center justify-center relative mt-2">
              <svg ref={speedChartRef} className="w-full h-full" style={{ minHeight: '120px' }}></svg>
              {!benchmarking && speedHistory.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-xs text-center p-2 rounded-lg">
                  <Zap className="w-5 h-5 text-zinc-600 mb-1" />
                  <span className="text-[10px] font-mono text-zinc-500">Mulai benchmark untuk melihat kurva performa</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Control Buttons & Stats Footer */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 bg-zinc-900/50 border border-zinc-800/60 rounded-xl text-xs font-mono">
        <div className="flex items-center gap-4 text-zinc-400 text-[10px] sm:text-[11px]">
          <div>
            <span>Rata-rata: </span>
            <span className="text-zinc-200 font-bold">{avgSpeed > 0 ? `${avgSpeed.toFixed(1)} t/s` : '-'}</span>
          </div>
          <div>
            <span>Status API Llama.cpp: </span>
            <span className={`font-bold ${online ? 'text-emerald-400' : 'text-amber-500'}`}>
              {online ? 'Connected' : 'Offline (Simulated)'}
            </span>
          </div>
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          {benchmarking ? (
            <button
              onClick={stopBenchmark}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 bg-rose-950/40 border border-rose-800 hover:bg-rose-900/60 text-rose-300 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Diagnostic</span>
            </button>
          ) : (
            <button
              onClick={runDiagnostic}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Jalankan Diagnostic</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
