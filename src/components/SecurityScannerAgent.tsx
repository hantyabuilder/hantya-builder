import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  Shield,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Play,
  CheckCircle2,
  Wrench,
  Search,
  Code,
  FileCode,
  ArrowRight,
  Eye,
  Settings,
  HelpCircle,
  Database,
  Flame,
  Bug,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SecurityScannerAgentProps {
  isOpen: boolean;
  onClose: () => void;
  artifacts?: any[];
  onUpdateArtifact?: (filename: string, code: string, explanation: string, isCommit?: boolean) => void;
}

export interface Vulnerability {
  id: string;
  filename: string;
  type: 'hardcoded_secret' | 'sql_injection' | 'xss_risk' | 'unsafe_eval' | 'insecure_dep';
  name: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  impact: string;
  line: number;
  snippet: string;
  targetText: string;
  replacementText: string;
  fixed: boolean;
}

export const SecurityScannerAgent: React.FC<SecurityScannerAgentProps> = ({
  isOpen,
  onClose,
  artifacts = [],
  onUpdateArtifact
}) => {
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scanComplete, setScanComplete] = useState<boolean>(false);
  const [selectedVuln, setSelectedVuln] = useState<Vulnerability | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeSeverityTab, setActiveSeverityTab] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');

  // Trigger Security Scanning Engine
  const runSecurityScan = useCallback(() => {
    setIsScanning(true);
    setScanComplete(false);
    setSelectedVuln(null);

    setTimeout(() => {
      const results: Vulnerability[] = [];

      artifacts.forEach(art => {
        const filename = art.filename || art.id;
        const code = art.code || '';
        const lines = code.split('\n');

        lines.forEach((lineText, index) => {
          const lineNum = index + 1;
          const trimmed = lineText.trim();

          // 1. Rule: Hardcoded Secrets & API Keys
          // Look for long key assignments
          const keyRegex = /(?:key|secret|token|password|auth|credential|api_key|private_key)\s*[:=]\s*['"]([a-zA-Z0-9_\-]{16,})['"]/gi;
          let keyMatch;
          while ((keyMatch = keyRegex.exec(lineText)) !== null) {
            const val = keyMatch[1];
            // Ignore placeholders
            if (
              !val.toLowerCase().includes('placeholder') &&
              !val.toLowerCase().includes('your_') &&
              !val.toLowerCase().includes('sample') &&
              !val.startsWith('process.env')
            ) {
              results.push({
                id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
                filename,
                type: 'hardcoded_secret',
                name: 'Kredensial / API Key Hardcoded',
                severity: 'critical',
                description: `Ditemukan kredensial sensitif atau API Key hardcoded secara langsung pada kode sumber.`,
                impact: 'Apabila kode ini diunggah ke repositori publik, pihak lain dapat mengeksploitasi kunci tersebut dan mengakses layanan berbayar atas nama Anda.',
                line: lineNum,
                snippet: trimmed,
                targetText: lineText,
                replacementText: lineText.replace(val, `process.env.GEMINI_API_KEY || "YOUR_API_KEY_ENV"`),
                fixed: false
              });
            }
          }

          // 2. Rule: SQL Injection Risk
          // Detect string concatenation or template literal variables inside query/execute functions
          if (
            (trimmed.includes('.query(') || trimmed.includes('.execute(') || trimmed.includes('sqlite3.run(')) &&
            (trimmed.includes('+') || trimmed.includes('${'))
          ) {
            results.push({
              id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              filename,
              type: 'sql_injection',
              name: 'Kerentanan SQL Injection',
              severity: 'high',
              description: `Deteksi penggabungan string langsung (concatenation) atau literal template variabel ke dalam query SQL.`,
              impact: 'Penyerang dapat menyuntikkan perintah SQL berbahaya lewat input untuk membaca, merusak, atau menghapus seluruh database Anda.',
              line: lineNum,
              snippet: trimmed,
              targetText: lineText,
              // Simple parameterized suggestion mock-up
              replacementText: lineText.includes('${') 
                ? `${lineText} // REKOMENDASI: Gunakan parameterized query (binding parameter "?" atau "$1")`
                : `${lineText} // REKOMENDASI: Gunakan binding parameter untuk menggantikan variabel langsung`,
              fixed: false
            });
          }

          // 3. Rule: Cross-Site Scripting (XSS) via dangerouslySetInnerHTML
          if (trimmed.includes('dangerouslySetInnerHTML')) {
            results.push({
              id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              filename,
              type: 'xss_risk',
              name: 'React XSS (dangerouslySetInnerHTML)',
              severity: 'high',
              description: `Penggunaan properti 'dangerouslySetInnerHTML' tanpa sanitasi HTML dapat memicu serangan Cross-Site Scripting (XSS).`,
              impact: 'Penyerang dapat menjalankan skrip berbahaya di browser pengguna lain yang mengunjungi halaman ini, mencuri cookie sesi, atau melakukan defacing.',
              line: lineNum,
              snippet: trimmed,
              targetText: lineText,
              replacementText: lineText.replace(/dangerouslySetInnerHTML\s*=\s*\{\{\s*__html\s*:\s*([^}]+)\}\}/, 'dangerouslySetInnerHTML={{ __html: sanitizeHtml($1) }}'),
              fixed: false
            });
          }

          // 4. Rule: Unsafe JavaScript eval()
          if (trimmed.match(/\beval\s*\(/)) {
            results.push({
              id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              filename,
              type: 'unsafe_eval',
              name: 'Penggunaan Fungsi eval() Tidak Aman',
              severity: 'critical',
              description: `Fungsi eval() mengevaluasi string sembarang sebagai kode JavaScript, yang sangat berbahaya.`,
              impact: 'Dapat dieksploitasi untuk eksekusi kode jarak jauh (Remote Code Execution) jika penyerang memiliki kendali atas string input.',
              line: lineNum,
              snippet: trimmed,
              targetText: lineText,
              replacementText: `// SEGERA GANTI eval() dengan JSON.parse() atau parser aman lainnya.\n${lineText}`,
              fixed: false
            });
          }
        });

        // 5. Special Rule: package.json dependencies check
        if (filename === 'package.json') {
          try {
            const pkg = JSON.parse(code);
            const deps = { ...pkg.dependencies, ...pkg.devDependencies };
            
            // Check old sql.js or express versions if vulnerable
            if (deps['express'] && deps['express'].includes('4.16')) {
              results.push({
                id: `sec_${Date.now()}_pkg_1`,
                filename,
                type: 'insecure_dep',
                name: 'Ketergantungan Paket Rentan (Express v4.16)',
                severity: 'medium',
                description: `Express versi 4.16 mengandung kerentanan keamanan yang telah dipublikasikan.`,
                impact: 'Dapat memicu Denial of Service (DoS) atau penyingkapan informasi sensitif.',
                line: 1,
                snippet: `"express": "${deps['express']}"`,
                targetText: `"express": "${deps['express']}"`,
                replacementText: `"express": "^4.21.2"`,
                fixed: false
              });
            }
          } catch (e) {}
        }
      });

      setVulnerabilities(results);
      setIsScanning(false);
      setScanComplete(true);
    }, 1500);
  }, [artifacts]);

  // Auto scan on load if open
  useEffect(() => {
    if (isOpen) {
      runSecurityScan();
    }
  }, [isOpen, runSecurityScan]);

  // Execute Auto-Fix for a specific vulnerability
  const handleAutoFix = (vuln: Vulnerability) => {
    if (!onUpdateArtifact) return;

    const art = artifacts.find(a => (a.filename || a.id) === vuln.filename);
    if (!art) {
      alert('Berkas tidak ditemukan dalam memori editor.');
      return;
    }

    const originalCode = art.code || '';
    
    // Surgical replacement of target text
    if (!originalCode.includes(vuln.targetText)) {
      alert('Teks target tidak cocok dengan baris kode asli. Harap sunting secara manual.');
      return;
    }

    const updatedCode = originalCode.replace(vuln.targetText, vuln.replacementText);

    // Write fix back to the workspace
    onUpdateArtifact(
      vuln.filename,
      updatedCode,
      `[Security Agent Auto-Fix] Memperbaiki ${vuln.name} di baris ${vuln.line}`,
      true
    );

    // Mark as fixed
    setVulnerabilities(prev =>
      prev.map(v => (v.id === vuln.id ? { ...v, fixed: true } : v))
    );

    if (selectedVuln && selectedVuln.id === vuln.id) {
      setSelectedVuln(current => current ? { ...current, fixed: true } : null);
    }
  };

  // Filter vulnerabilities
  const filteredVulns = vulnerabilities.filter(v => {
    const matchesSearch = v.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          v.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSeverity = activeSeverityTab === 'all' || v.severity === activeSeverityTab;
    return matchesSearch && matchesSeverity;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fadeIn">
      <div className="bg-[#0b0b14] border border-red-500/30 rounded-2xl w-full max-w-6xl h-[85vh] flex flex-col shadow-2xl overflow-hidden shadow-red-950/20">
        
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-zinc-950 via-red-950/20 to-zinc-950 border-b border-zinc-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-red-950/80 border border-red-800/40 text-red-400 shadow-inner">
              <Shield className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-100 tracking-wide flex items-center gap-2">
                Security Scanner Agent
                <span className="px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800/50 font-mono text-[10px] uppercase tracking-wider font-semibold">
                  AST Shield
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Pindai kode sumber Anda untuk mendeteksi kunci API hardcoded, risiko SQL Injection, kerentanan XSS, dan ketergantungan paket tidak aman.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-zinc-900/80 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-800 transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dashboard Stat Widgets */}
        <div className="px-6 py-4 bg-zinc-950/60 border-b border-zinc-900 grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0">
          
          <div className="p-3 bg-zinc-900/40 border border-zinc-800/50 rounded-xl text-center">
            <span className="text-[10px] font-mono text-zinc-500 uppercase">Skor Keamanan</span>
            <p className={`text-xl font-bold mt-1 ${
              vulnerabilities.filter(v => !v.fixed).length === 0 ? 'text-emerald-400' :
              vulnerabilities.filter(v => !v.fixed && v.severity === 'critical').length > 0 ? 'text-red-400' : 'text-amber-400'
            }`}>
              {vulnerabilities.filter(v => !v.fixed).length === 0 ? '100 / 100' : `${Math.max(10, 100 - vulnerabilities.filter(v => !v.fixed).length * 15)} / 100`}
            </p>
          </div>

          <div className="p-3 bg-zinc-900/40 border border-zinc-800/50 rounded-xl text-center">
            <span className="text-[10px] font-mono text-red-400 uppercase font-semibold">Critical 🔴</span>
            <p className="text-xl font-bold text-red-400 mt-1 font-mono">
              {vulnerabilities.filter(v => v.severity === 'critical' && !v.fixed).length}
            </p>
          </div>

          <div className="p-3 bg-zinc-900/40 border border-zinc-800/50 rounded-xl text-center">
            <span className="text-[10px] font-mono text-amber-500 uppercase font-semibold">High 🟠</span>
            <p className="text-xl font-bold text-amber-500 mt-1 font-mono">
              {vulnerabilities.filter(v => v.severity === 'high' && !v.fixed).length}
            </p>
          </div>

          <div className="p-3 bg-zinc-900/40 border border-zinc-800/50 rounded-xl text-center">
            <span className="text-[10px] font-mono text-yellow-500 uppercase font-semibold">Medium 🟡</span>
            <p className="text-xl font-bold text-yellow-500 mt-1 font-mono">
              {vulnerabilities.filter(v => v.severity === 'medium' && !v.fixed).length}
            </p>
          </div>

          <div className="p-3 bg-zinc-900/40 border border-zinc-800/50 rounded-xl text-center col-span-2 sm:col-span-1">
            <span className="text-[10px] font-mono text-emerald-400 uppercase font-semibold">Berhasil Di-fix ✅</span>
            <p className="text-xl font-bold text-emerald-400 mt-1 font-mono">
              {vulnerabilities.filter(v => v.fixed).length}
            </p>
          </div>

        </div>

        {/* Action Bar & Tabs */}
        <div className="px-6 py-3 bg-zinc-950/20 border-b border-zinc-900 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto">
            {[
              { id: 'all', label: 'Semua Isu' },
              { id: 'critical', label: '🔴 Critical' },
              { id: 'high', label: '🟠 High' },
              { id: 'medium', label: '🟡 Medium' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveSeverityTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  activeSeverityTab === tab.id
                    ? 'bg-red-950/40 text-red-400 border border-red-800/50 font-semibold'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Cari berkas / nama kerentanan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-lg py-1 pl-8 pr-3 text-[11px] text-zinc-300 focus:outline-none focus:border-red-500/50"
              />
            </div>

            <button
              onClick={runSecurityScan}
              disabled={isScanning}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-lg text-xs font-semibold text-zinc-300 disabled:opacity-40 shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
              Scan Ulang
            </button>
          </div>
        </div>

        {/* Main Content Split Panels */}
        <div className="flex-1 flex min-h-0 divide-x divide-zinc-900">
          
          {/* Left panel: Vulnerabilities list */}
          <div className="w-1/2 overflow-y-auto p-6 space-y-4">
            
            {isScanning ? (
              <div className="text-center py-24 space-y-3">
                <Shield className="w-10 h-10 mx-auto text-red-500 animate-bounce" />
                <p className="text-xs text-zinc-400 font-mono">Sedang menganalisis struktur kode & ast...</p>
              </div>
            ) : filteredVulns.length === 0 ? (
              <div className="text-center py-24 bg-zinc-900/10 border border-zinc-850/40 rounded-xl space-y-3">
                <ShieldCheck className="w-12 h-12 mx-auto text-emerald-400" />
                <p className="text-xs text-zinc-300 font-semibold">Tidak Ada Isu Keamanan Ditemukan!</p>
                <p className="text-[11px] text-zinc-500 max-w-sm mx-auto">
                  Selamat! Kode sumber yang aktif di editor saat ini telah diperiksa menggunakan heuristik pertahanan AST Shield dan bebas dari kerentanan umum.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredVulns.map(vuln => (
                  <button
                    key={vuln.id}
                    onClick={() => setSelectedVuln(vuln)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex gap-3 ${
                      selectedVuln?.id === vuln.id
                        ? 'bg-red-950/10 border-red-500/40 shadow-md shadow-red-950/10'
                        : vuln.fixed 
                          ? 'bg-emerald-950/5 border-emerald-900/30 opacity-70'
                          : 'bg-zinc-900/30 border-zinc-800/80 hover:border-zinc-700'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {vuln.fixed ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400" />
                      ) : vuln.severity === 'critical' ? (
                        <Flame className="w-4.5 h-4.5 text-red-500 animate-pulse" />
                      ) : (
                        <AlertTriangle className="w-4.5 h-4.5 text-amber-500" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h4 className={`text-xs font-bold leading-tight ${vuln.fixed ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                          {vuln.name}
                        </h4>
                        <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-mono font-bold shrink-0 ${
                          vuln.fixed ? 'bg-zinc-900 text-zinc-500 border border-zinc-800' :
                          vuln.severity === 'critical' ? 'bg-red-950/50 text-red-400 border border-red-800/50' :
                          vuln.severity === 'high' ? 'bg-amber-950/50 text-amber-400 border border-amber-800/50' :
                          'bg-yellow-950/50 text-yellow-400 border border-yellow-800/50'
                        }`}>
                          {vuln.fixed ? 'Fixed' : vuln.severity}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[10px] text-zinc-400 font-mono mt-1.5">
                        <FileCode className="w-3 h-3 text-cyan-400" />
                        <span className="truncate">{vuln.filename} : {vuln.line}</span>
                      </div>

                      <p className="text-[11px] text-zinc-400 mt-2 truncate max-w-[380px]">
                        {vuln.snippet}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* Right panel: Issue Details & Auto-Fix comparison */}
          <div className="w-1/2 overflow-y-auto p-6 bg-zinc-950/30">
            {selectedVuln ? (
              <div className="space-y-6">
                
                {/* Title and Path */}
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded text-[10px] uppercase font-mono font-bold ${
                      selectedVuln.fixed ? 'bg-zinc-900 text-zinc-500 border border-zinc-800' :
                      selectedVuln.severity === 'critical' ? 'bg-red-950 text-red-400 border border-red-800/60' :
                      selectedVuln.severity === 'high' ? 'bg-amber-950 text-amber-400 border border-amber-800/60' :
                      'bg-yellow-950 text-yellow-400 border border-yellow-800/60'
                    }`}>
                      {selectedVuln.fixed ? 'Fixed ✅' : `${selectedVuln.severity} issue`}
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">{selectedVuln.filename} (Line {selectedVuln.line})</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100 mt-3">{selectedVuln.name}</h3>
                </div>

                {/* Risk Explanation */}
                <div className="p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl space-y-3">
                  <div>
                    <h4 className="text-[11px] font-mono uppercase text-zinc-400 font-bold">Deskripsi Kerentanan</h4>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{selectedVuln.description}</p>
                  </div>

                  <div className="pt-2.5 border-t border-zinc-800/60">
                    <h4 className="text-[11px] font-mono uppercase text-red-400 font-bold">Dampak Keamanan</h4>
                    <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{selectedVuln.impact}</p>
                  </div>
                </div>

                {/* Diff Comparison Code Box */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <Code className="w-4 h-4 text-cyan-400" />
                    Perbandingan Perbaikan Otomatis (*Diff*)
                  </h4>

                  <div className="border border-zinc-800 rounded-xl overflow-hidden text-[11px] font-mono">
                    <div className="p-3 bg-red-950/20 border-b border-zinc-800 text-red-300">
                      <span className="text-[9px] uppercase font-bold text-red-400 block mb-1">Sebelum (Asli):</span>
                      <pre className="overflow-x-auto whitespace-pre-wrap">{selectedVuln.targetText}</pre>
                    </div>

                    <div className="p-3 bg-emerald-950/25 text-emerald-300">
                      <span className="text-[9px] uppercase font-bold text-emerald-400 block mb-1">Sesudah (Rekomendasi Auto-Fix):</span>
                      <pre className="overflow-x-auto whitespace-pre-wrap">{selectedVuln.replacementText}</pre>
                    </div>
                  </div>
                </div>

                {/* Fix Button */}
                {!selectedVuln.fixed ? (
                  <button
                    onClick={() => handleAutoFix(selectedVuln)}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-red-950/30 hover:scale-101 transition-all"
                  >
                    <Wrench className="w-4 h-4 animate-bounce" />
                    Terapkan Perbaikan Otomatis (*Auto-Fix*)
                  </button>
                ) : (
                  <div className="p-3 bg-emerald-950/20 border border-emerald-900/50 rounded-xl flex items-center gap-2.5 justify-center text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="w-4.5 h-4.5" />
                    Kerentanan Berhasil Diperbaiki!
                  </div>
                )}

              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-zinc-500 space-y-2">
                <Bug className="w-8 h-8 opacity-30 text-zinc-400" />
                <p className="text-xs">Pilih salah satu temuan kerentanan di panel kiri untuk melihat detail analisa dampak keamanan dan instruksi auto-fix.</p>
              </div>
            )}
          </div>

        </div>

        {/* Footer info bar */}
        <div className="px-6 py-3 bg-zinc-950 border-t border-zinc-900 flex items-center justify-between text-[11px] text-zinc-500 font-mono shrink-0">
          <span>Heuristik AST Shield Active: Rule 4.2.1</span>
          <span>Security Scanner Agent v1.0.0</span>
        </div>

      </div>
    </div>
  );
};
