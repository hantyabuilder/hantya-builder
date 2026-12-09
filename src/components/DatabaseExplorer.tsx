import React, { useState, useEffect } from 'react';
import { 
  Database, 
  Search, 
  Table as TableIcon, 
  RefreshCw, 
  Download, 
  ChevronRight, 
  ChevronDown, 
  Filter,
  Trash2,
  AlertCircle,
  FileJson,
  FileSpreadsheet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DbTableData {
  columns: string[];
  rows: any[];
}

export const DatabaseExplorer: React.FC = () => {
  const [tables, setTables] = useState<string[]>([]);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [tableData, setTableData] = useState<DbTableData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isQueryMode, setIsQueryMode] = useState(false);
  const [customSql, setCustomSql] = useState('');

  useEffect(() => {
    fetchTables();
  }, []);

  useEffect(() => {
    if (selectedTable) {
      fetchTableData(selectedTable);
    }
  }, [selectedTable]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/db/tables');
      const data = await res.json();
      if (data.success) {
        setTables(data.tables);
        if (data.tables.length > 0 && !selectedTable) {
          setSelectedTable(data.tables[0]);
        }
      }
    } catch (err: any) {
      setError('Failed to fetch tables');
    } finally {
      setLoading(false);
    }
  };

  const fetchTableData = async (tableName: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/admin/db/table/${tableName}`);
      const data = await res.json();
      if (data.success) {
        setTableData({ columns: data.columns, rows: data.rows });
      } else {
        setError(data.error || 'Failed to fetch table data');
      }
    } catch (err: any) {
      setError('Network error while fetching table data');
    } finally {
      setLoading(false);
    }
  };

  const executeCustomQuery = async () => {
    if (!customSql.trim()) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/admin/db/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: customSql })
      });
      const data = await res.json();
      if (data.success) {
        setTableData({ columns: data.columns, rows: data.rows });
      } else {
        setError(data.error || 'Query execution failed');
      }
    } catch (err: any) {
      setError('Network error during query execution');
    } finally {
      setLoading(false);
    }
  };

  const exportToJson = () => {
    if (!tableData) return;
    const blob = new Blob([JSON.stringify(tableData.rows, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTable || 'query_result'}_export.json`;
    a.click();
  };

  const exportToCsv = () => {
    if (!tableData) return;
    const headers = tableData.columns.join(',');
    const rows = tableData.rows.map(row => 
      tableData.columns.map(col => {
        const val = row[col];
        if (typeof val === 'string') return `"${val.replace(/"/g, '""')}"`;
        if (val === null || val === undefined) return '';
        return val;
      }).join(',')
    ).join('\n');
    
    const csv = `${headers}\n${rows}`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedTable || 'query_result'}_export.csv`;
    a.click();
  };

  const filteredRows = tableData?.rows.filter(row => {
    if (!searchQuery) return true;
    return Object.values(row).some(val => 
      String(val).toLowerCase().includes(searchQuery.toLowerCase())
    );
  }) || [];

  return (
    <div className="flex h-full bg-[#030303] text-zinc-300 font-sans overflow-hidden border border-zinc-800 rounded-xl">
      {/* Sidebar: Tables List */}
      <div className="w-64 border-r border-zinc-800 bg-zinc-900/20 flex flex-col shrink-0">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-indigo-400" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-100">Tables</span>
          </div>
          <button 
            onClick={fetchTables}
            className="p-1 hover:bg-zinc-800 rounded transition-colors"
            title="Refresh Schema"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-zinc-500 ${loading && !selectedTable ? 'animate-spin' : ''}`} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
          <button
            onClick={() => {
              setIsQueryMode(true);
              setSelectedTable(null);
              setTableData(null);
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all ${
              isQueryMode 
                ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/30' 
                : 'hover:bg-zinc-800/50 text-zinc-400 border border-transparent'
            }`}
          >
            <TableIcon className="w-4 h-4" />
            <span className="font-medium">Raw SQL Editor</span>
          </button>
          
          <div className="my-2 border-t border-zinc-800/50" />
          
          {tables.map(table => (
            <button
              key={table}
              onClick={() => {
                setIsQueryMode(false);
                setSelectedTable(table);
              }}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all ${
                selectedTable === table 
                  ? 'bg-zinc-800 text-zinc-100 border border-zinc-700' 
                  : 'hover:bg-zinc-800/30 text-zinc-500 border border-transparent'
              }`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${selectedTable === table ? 'bg-indigo-400' : 'bg-zinc-700'}`} />
              <span className="truncate">{table}</span>
            </button>
          ))}
        </div>
        
        <div className="p-3 bg-zinc-900/40 border-t border-zinc-800">
          <div className="flex items-center gap-2 text-[9px] text-zinc-500 uppercase tracking-tighter">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>SQLite Connected</span>
          </div>
        </div>
      </div>

      {/* Main Content: Data View */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header: Controls */}
        <div className="p-3 border-b border-zinc-800 bg-zinc-900/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                type="text"
                placeholder={`Search in ${selectedTable || 'results'}...`}
                className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-lg pl-9 pr-4 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-indigo-500/50 transition-all"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-zinc-900 rounded-lg border border-zinc-800 p-0.5">
              <button 
                onClick={exportToJson}
                disabled={!tableData}
                className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-500 hover:text-zinc-300 transition-all disabled:opacity-30"
                title="Export JSON"
              >
                <FileJson className="w-4 h-4" />
              </button>
              <button 
                onClick={exportToCsv}
                disabled={!tableData}
                className="p-1.5 hover:bg-zinc-800 rounded-md text-zinc-500 hover:text-zinc-300 transition-all disabled:opacity-30"
                title="Export CSV"
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>
            </div>
            
            <button 
              onClick={() => selectedTable ? fetchTableData(selectedTable) : executeCustomQuery()}
              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold rounded-lg uppercase tracking-widest transition-all flex items-center gap-2"
            >
              <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Processing...' : 'Reload'}
            </button>
          </div>
        </div>

        {/* Query Editor (if enabled) */}
        {isQueryMode && (
          <div className="p-4 bg-[#050505] border-b border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">SQL Query Editor</label>
              <span className="text-[9px] text-zinc-600 italic">Example: SELECT * FROM sessions WHERE pinned = 1</span>
            </div>
            <textarea
              className="w-full h-24 bg-black/50 border border-zinc-800 rounded-xl p-3 font-mono text-xs text-indigo-300 focus:outline-none focus:border-indigo-500/50 transition-all"
              placeholder="Enter SQLite query..."
              value={customSql}
              onChange={e => setCustomSql(e.target.value)}
              spellCheck={false}
            />
            <div className="flex justify-end">
              <button
                onClick={executeCustomQuery}
                disabled={loading || !customSql.trim()}
                className="px-4 py-2 bg-zinc-100 text-black text-[10px] font-bold rounded-lg uppercase tracking-widest hover:bg-white transition-all disabled:opacity-50"
              >
                Execute Query
              </button>
            </div>
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-hidden relative">
          {loading && !tableData ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center space-y-4 bg-[#030303]/80 backdrop-blur-sm z-10">
              <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-zinc-500 animate-pulse">Scanning database engine...</span>
            </div>
          ) : error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 space-y-4">
              <div className="p-3 bg-red-500/10 rounded-full">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <div className="text-center">
                <h4 className="text-sm font-bold text-zinc-100 uppercase tracking-widest">Query Execution Error</h4>
                <p className="text-xs text-red-400 mt-2 max-w-md font-mono">{error}</p>
              </div>
              <button 
                onClick={() => isQueryMode ? executeCustomQuery() : selectedTable && fetchTableData(selectedTable)}
                className="px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-xs font-bold hover:bg-zinc-700 transition-all"
              >
                Retry Request
              </button>
            </div>
          ) : !tableData ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-8 space-y-4">
              <Database className="w-12 h-12 text-zinc-800" />
              <div className="text-center">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">No Data Selected</h4>
                <p className="text-[10px] text-zinc-600 mt-1">Select a table from the sidebar or execute a custom SQL query.</p>
              </div>
            </div>
          ) : (
            <div className="h-full overflow-auto scrollbar-thin">
              <table className="w-full text-left border-collapse min-w-max">
                <thead className="sticky top-0 bg-zinc-900 border-b border-zinc-800 z-20">
                  <tr>
                    {tableData.columns.map(col => (
                      <th key={col} className="px-4 py-3 text-[10px] font-mono font-bold uppercase tracking-tighter text-zinc-400 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {filteredRows.map((row, i) => (
                    <tr key={i} className="hover:bg-indigo-500/5 transition-colors group">
                      {tableData.columns.map(col => {
                        const val = row[col];
                        let displayVal = String(val);
                        if (val === null || val === undefined) displayVal = 'NULL';
                        
                        // Heuristic for JSON strings
                        const isJson = typeof val === 'string' && (val.startsWith('{') || val.startsWith('['));
                        
                        return (
                          <td key={col} className="px-4 py-2.5 text-[11px] font-mono whitespace-nowrap max-w-xs overflow-hidden text-ellipsis">
                            {isJson ? (
                              <span className="text-indigo-400 group-hover:text-indigo-300 cursor-help" title={displayVal}>
                                {'{...}'} Object
                              </span>
                            ) : (
                              <span className={val === null ? 'text-zinc-600 italic' : 'text-zinc-300'}>
                                {displayVal}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              
              {filteredRows.length === 0 && (
                <div className="flex flex-col items-center justify-center p-12 text-zinc-600 italic text-xs">
                  No matching records found for "{searchQuery}"
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer: Stats */}
        <div className="px-4 py-2 bg-zinc-900/30 border-t border-zinc-800 flex justify-between items-center text-[9px] text-zinc-500 font-mono">
          <div className="flex gap-4">
            <span>TABLE: {selectedTable || 'RAW_QUERY'}</span>
            <span>ROWS: {filteredRows.length} / {tableData?.rows.length || 0}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-zinc-600">ISOLATION: READ_UNCOMMITTED</span>
            <span className="text-zinc-600 uppercase tracking-widest">v4.11.0.8</span>
          </div>
        </div>
      </div>
    </div>
  );
};
