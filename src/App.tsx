/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';

interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  hash: string;
  prevHash: string;
}

export default function App() {
  const [entropy, setEntropy] = useState(0.0014);

  const initialRows = [
    { id: "001", operation: "INIT_BINDING", identity: "PUB_KEY_91a029...", match: "100.00%", status: "[ VERIFIED ]", type: "success" },
    { id: "002", operation: "GOVERNANCE_CHECK", identity: "PUB_KEY_44f122...", match: "100.00%", status: "[ VERIFIED ]", type: "success" },
    { id: "003", operation: "RESOURCE_ALLOC", identity: "PUB_KEY_88e412...", match: "100.00%", status: "[ VERIFIED ]", type: "success" },
    { id: "004", operation: "REASONING_STEP", identity: "PUB_KEY_ERROR_X", match: "--", status: "[ DRIFT_DETECTED ]", type: "error" },
    { id: "005", operation: "PENDING_VERIF...", identity: "WAITING_FOR_RECEIPT", match: "--", status: "QUEUED", type: "pending" },
  ];

  const [executionRows, setExecutionRows] = useState(initialRows);
  const [isNodeConsoleOpen, setIsNodeConsoleOpen] = useState(false);
  const [selectedNode, setSelectedNode] = useState<any>(null);
  
  const [isPolicyModalOpen, setIsPolicyModalOpen] = useState(false);
  const [policyHash, setPolicyHash] = useState("0x3f9a...8b1c");
  const [isSimulatingMismatch, setIsSimulatingMismatch] = useState(false);
  const [testingIntegrity, setTestingIntegrity] = useState(false);

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("swi_audit_logs");
    if (saved) {
      try {
        setAuditLogs(JSON.parse(saved));
      } catch (e) {
        // init
      }
    } else {
      const initLog = {
        id: "LOG_000",
        timestamp: new Date().toISOString(),
        action: "SYSTEM_STARTUP",
        details: "Kernel initialized.",
        hash: "0x00000000",
        prevHash: "0x00000000"
      };
      setAuditLogs([initLog]);
      localStorage.setItem("swi_audit_logs", JSON.stringify([initLog]));
    }
  }, []);

  const addAuditLog = (action: string, details: string) => {
    setAuditLogs(prev => {
      const last = prev[prev.length - 1] || { hash: "0x00000000" };
      const timestamp = new Date().toISOString();
      const contentStr = last.hash + action + details + timestamp;
      
      let h = 0;
      for(let i=0; i<contentStr.length; i++) h = Math.imul(31, h) + contentStr.charCodeAt(i) | 0;
      const hash = "0x" + Math.abs(h).toString(16).padStart(8, '0');

      const newEntry = {
        id: `LOG_${(prev.length).toString().padStart(3, '0')}`,
        timestamp,
        action,
        details,
        prevHash: last.hash,
        hash
      };
      
      const newLogs = [...prev, newEntry];
      localStorage.setItem("swi_audit_logs", JSON.stringify(newLogs));
      return newLogs;
    });
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setEntropy(prev => +(prev + (Math.random() * 0.0002 - 0.0001)).toFixed(4));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const runIntegrityTest = async () => {
    if (testingIntegrity) return;
    setTestingIntegrity(true);
    addAuditLog("INTEGRITY_TEST_START", "Initiated system integrity test sequence.");
    
    const tempRows = executionRows.map(r => ({ ...r, status: "[ CHECKING ]", type: "pending" }));
    setExecutionRows(tempRows);

    for (let i = 0; i < tempRows.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 600));
      setExecutionRows(prev => {
        const newRows = [...prev];
        const row = newRows[i];
        
        if (isSimulatingMismatch && row.id === "002") {
             row.status = "[ POLICY_MISMATCH ]";
             row.type = "error";
        } else if (row.id === "004") {
             row.status = "[ DRIFT_DETECTED ]";
             row.type = "error";
        } else if (row.id === "005") {
             row.status = "QUEUED";
             row.type = "pending";
        } else {
             row.status = "[ VERIFIED ]";
             row.type = "success";
        }
        return newRows;
      });
    }
    
    if (isSimulatingMismatch) {
        addAuditLog("INTEGRITY_TEST_FAIL", "Integrity test completed with critical policy mismatch errors.");
    } else {
        addAuditLog("INTEGRITY_TEST_PASS", "Integrity test completed. System verified.");
    }
    setTestingIntegrity(false);
  };

  const downloadReplayPackage = () => {
    addAuditLog("EVIDENCE_EXPORT", "Downloaded deterministic replay package.");
    const replayData = {
      protocol: "SWI-UEP",
      version: "1.0",
      execution: {
        id: "SBK-RCP-0994",
        parent: "0x8f2d...4a1e",
        timestamp: new Date().toISOString()
      },
      identity: {
        system: "SWI_NODE_1",
        component: "SBK_CORE",
        operator: "SYS_ADMIN"
      },
      evidence: [
        { node: "001", operation: "INIT_BINDING", status: "VERIFIED" },
        { node: "002", operation: "GOVERNANCE_CHECK", status: "VERIFIED" },
        { node: "003", operation: "RESOURCE_ALLOC", status: "VERIFIED" }
      ],
      state_history: {
        "001": { hash: "0x...", state: "bound" },
        "002": { hash: "0x...", state: "governed" },
        "003": { hash: "0x...", state: "allocated" }
      },
      receipt: {
        receipt_id: "SBK-RCP-0994",
        block_hash: "0x9b2e...c1",
        witness: "KRNL_V2",
        signatures: [
          "ed25519:6f2...",
          "rsa_sha:881..."
        ],
        verification: {
          logic: true,
          state: true,
          policy: true
        }
      }
    };
    
    const blob = new Blob([JSON.stringify(replayData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `swi-replay-package-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full min-h-screen bg-[#0A0A0B] text-[#E0E0E0] font-mono flex flex-col p-4 select-none">
      {/* Header Section */}
      <header className="flex justify-between items-center border-b border-[#2A2A2D] pb-3 mb-4">
        <div className="flex items-center gap-4">
          <div className="bg-[#F27D26] text-black px-2 py-0.5 font-bold text-sm tracking-tighter">SBK-CORE</div>
          <h1 className="text-lg font-semibold tracking-tight text-white">SWI SYSTEM BINDING KERNEL <span className="text-[#666] font-normal">v4.2.0-STABLE</span></h1>
        </div>
        <div className="flex gap-6 text-[10px] items-center">
          <div className="flex flex-col">
            <span className="text-[#666]">KERNEL STATUS</span>
            <span className={isSimulatingMismatch ? "text-[#FF4444]" : "text-[#00FF41]"}>
              ● {isSimulatingMismatch ? "POLICY MISMATCH DETECTED" : "OPERATIONAL / GOVERNED"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#666]">ACTIVE WORKERS</span>
            <span className="text-white">1,204 NODES</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[#666]">LAST HASH</span>
            <span className="text-[#F27D26]">0x8f2d...4a1e</span>
          </div>
        </div>
      </header>

      {/* Main Control & Visualization Area */}
      <div className="flex-1 grid grid-cols-12 gap-4 min-h-0">
        
        {/* Sidebar: Module Navigation */}
        <nav className="col-span-2 flex flex-col gap-1 border-r border-[#2A2A2D] pr-4">
          <div className="text-[10px] text-[#666] mb-2 uppercase tracking-widest">Core Modules</div>
          <button className="text-left px-3 py-2 bg-[#1A1A1C] border-l-2 border-[#F27D26] text-white text-xs">BINDING/BINDER.PY</button>
          <button className="text-left px-3 py-2 hover:bg-[#1A1A1C] text-[#888] text-xs transition-colors">GOVERNANCE/POLICY.PY</button>
          <button className="text-left px-3 py-2 hover:bg-[#1A1A1C] text-[#888] text-xs transition-colors">RUNTIME/EXECUTION.PY</button>
          <button className="text-left px-3 py-2 hover:bg-[#1A1A1C] text-[#888] text-xs transition-colors">VERIFICATION/INTEGRITY.PY</button>
          <button className="text-left px-3 py-2 hover:bg-[#1A1A1C] text-[#888] text-xs transition-colors">CRYPTOGRAPHY/HASHCHAIN.PY</button>
          <button className="text-left px-3 py-2 hover:bg-[#1A1A1C] text-[#888] text-xs transition-colors">REPLAY/VALIDATOR.PY</button>
          
          <div className="mt-auto">
            <div className="bg-[#111] p-3 border border-[#222] rounded">
              <div className="text-[9px] text-[#666] mb-1">SYSTEM ENTROPY</div>
              <div className="h-1 bg-[#222] w-full mb-1 overflow-hidden"><div className="h-1 bg-[#F27D26] transition-all duration-1000" style={{width: `${Math.min(100, Math.max(0, entropy * 10000))}%`}}></div></div>
              <div className="text-[10px] text-right">{entropy.toFixed(4)} bits/sec</div>
            </div>
          </div>
        </nav>

        {/* Center: Deterministic Replay Stream */}
        <main className="col-span-7 flex flex-col gap-4">
          <section className="flex-1 bg-[#111] border border-[#222] p-4 flex flex-col overflow-hidden">
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-bold text-[#AAA] tracking-widest">LIVE EXECUTION PROOF GRAPH</h3>
              <div className="flex gap-2">
                <button onClick={runIntegrityTest} disabled={testingIntegrity} className="px-2 py-0.5 bg-[#222] hover:bg-[#333] text-[9px] rounded text-[#888] transition-colors cursor-pointer border border-[#444] disabled:opacity-50">
                  {testingIntegrity ? "TESTING..." : "RUN INTEGRITY TEST"}
                </button>
                <button onClick={() => setIsPolicyModalOpen(true)} className="px-2 py-0.5 bg-[#222] hover:bg-[#333] text-[9px] rounded text-[#888] transition-colors cursor-pointer border border-[#444]">
                  POLICY VERIFICATION
                </button>
              </div>
            </div>
            
            <div className="flex-1 flex flex-col gap-2 overflow-auto" style={{ scrollbarWidth: 'none' }}>
              {/* Execution Rows */}
              <div className="grid grid-cols-12 gap-2 text-[10px] border-b border-[#222] pb-2 text-[#666]">
                <div className="col-span-1">NODE</div>
                <div className="col-span-3">OPERATION</div>
                <div className="col-span-4">IDENTITY/PUBLIC KEY</div>
                <div className="col-span-2">REPLAY_MATCH</div>
                <div className="col-span-2 text-right">STATUS</div>
              </div>
              
              {executionRows.map(row => {
                let bgClass = "bg-[#161618] border-[#2A2A2D]";
                let textClass = "text-[#00FF41]";
                let idClass = "text-[#F27D26]";
                let opClass = "";
                let opacityClass = "";

                if (row.type === "error") {
                    bgClass = "bg-[#1A1111] border-[#422]";
                    textClass = "text-[#FF4444]";
                    idClass = "text-[#FF4444]";
                } else if (row.type === "pending") {
                    opacityClass = "opacity-30";
                    textClass = "text-white";
                    idClass = "text-white";
                    opClass = "italic";
                }

                return (
                    <div 
                       key={row.id} 
                       onClick={() => { setSelectedNode(row); setIsNodeConsoleOpen(true); }}
                       className={`grid grid-cols-12 gap-2 text-[11px] items-center p-2 border ${bgClass} ${opacityClass} cursor-pointer hover:bg-[#222] transition-colors`}
                    >
                        <div className={`col-span-1 ${idClass}`}>{row.id}</div>
                        <div className={`col-span-3 ${opClass}`}>{row.operation}</div>
                        <div className={`col-span-4 font-mono ${textClass}`}>{row.identity}</div>
                        <div className="col-span-2">{row.match}</div>
                        <div className={`col-span-2 text-right ${textClass}`}>{row.status}</div>
                    </div>
                )
              })}
            </div>

            {isNodeConsoleOpen && selectedNode && (
                <div className="mt-4 h-32 bg-[#050505] border border-[#333] p-3 flex flex-col font-mono overflow-y-auto">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="text-[10px] text-[#F27D26] font-bold">NODE CONSOLE: {selectedNode.id} - {selectedNode.operation}</h4>
                        <button onClick={() => setIsNodeConsoleOpen(false)} className="text-[#888] hover:text-white cursor-pointer text-xs">✕</button>
                    </div>
                    <div className="text-[10px] text-[#00FF41] space-y-1">
                        <div>&gt; Verifying Execution Identity... OK</div>
                        <div>&gt; Checking cryptographic signature (ed25519)... {selectedNode.type === 'error' ? <span className="text-[#FF4444]">FAILED (Invalid Signature)</span> : "VALID"}</div>
                        <div>&gt; Validating Merkle Proof... {selectedNode.type === 'error' ? "SKIPPED" : "OK"}</div>
                        <div>&gt; Enforcing Deterministic Replay Constraints... {selectedNode.type === 'error' ? <span className="text-[#FF4444]">MISMATCH DETECTED</span> : "OK"}</div>
                    </div>
                </div>
            )}

            {!isNodeConsoleOpen && (
              <div className="mt-4 p-3 bg-black border border-[#333]">
                <div className="text-[10px] text-[#F27D26] mb-1 font-bold">ANOMALY DIAGNOSTICS</div>
                <div className="text-[11px] leading-relaxed">
                  <span className="text-[#666]">ERROR_CODE:</span> <span className="text-white">0xEE-04 (Evidence Drift)</span><br/>
                  <span className="text-[#666]">CAUSE:</span> <span className="text-white">Execution recorded logic jump at line 42 of runtime.py does not match the deterministic policy hash (REPLAY_FAIL).</span>
                </div>
              </div>
            )}
          </section>

          {/* System Audit Log */}
          <section className="h-64 bg-[#111] border border-[#222] p-4 flex flex-col overflow-hidden">
             <div className="flex justify-between items-center mb-3">
               <h3 className="text-xs font-bold text-[#AAA] tracking-widest">SYSTEM AUDIT LOG</h3>
               <span className="px-2 py-0.5 bg-[#222] text-[9px] rounded text-[#888] font-mono">APPEND-ONLY / HASH-LINKED</span>
             </div>
             <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-2" style={{ scrollbarWidth: 'none' }}>
                {[...auditLogs].reverse().map(log => (
                   <div key={log.id} className="text-[10px] font-mono border-l-2 border-[#F27D26] pl-2 bg-[#161618] p-2">
                      <div className="flex justify-between text-[#888] mb-1">
                         <span className="font-bold">[{new Date(log.timestamp).toLocaleTimeString()}] <span className="text-[#F27D26]">{log.action}</span></span>
                         <span>ID: {log.id}</span>
                      </div>
                      <div className="text-[#ccc]">{log.details}</div>
                      <div className="text-[#555] mt-1 text-[9px] flex gap-3">
                        <span>HASH: <span className="text-[#888]">{log.hash}</span></span>
                        <span>PREV: <span className="text-[#888]">{log.prevHash}</span></span>
                      </div>
                   </div>
                ))}
             </div>
          </section>
        </main>

        {/* Right: Proof Metrics & Receipt Builder */}
        <aside className="col-span-3 flex flex-col gap-4">
          <div className="bg-[#111] border border-[#222] p-4">
            <h4 className="text-[10px] text-[#666] uppercase tracking-widest mb-3">Proof Scores</h4>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Graph Integrity</span><span className="text-[#00FF41]">1.00</span></div>
                <div className="h-1 bg-[#222] w-full overflow-hidden"><div className="h-1 bg-[#00FF41] w-full"></div></div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Cryptographic Proof</span><span className="text-[#00FF41]">1.00</span></div>
                <div className="h-1 bg-[#222] w-full overflow-hidden"><div className="h-1 bg-[#00FF41] w-full"></div></div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Determinism</span><span className={isSimulatingMismatch ? "text-[#FF4444]" : "text-[#FFCC00]"}>{isSimulatingMismatch ? "0.45" : "0.92"}</span></div>
                <div className="h-1 bg-[#222] w-full overflow-hidden"><div className={`h-1 ${isSimulatingMismatch ? 'bg-[#FF4444]' : 'bg-[#FFCC00]'} transition-all duration-500`} style={{width: isSimulatingMismatch ? '45%' : '92%'}}></div></div>
              </div>
              <div>
                <div className="flex justify-between text-[11px] mb-1"><span>Evidence Density</span><span className="text-[#00FF41]">0.99</span></div>
                <div className="h-1 bg-[#222] w-full overflow-hidden"><div className="h-1 bg-[#00FF41] w-[99%]"></div></div>
              </div>
            </div>
          </div>

          <div className="flex-1 bg-[#111] border border-[#222] p-4 flex flex-col min-h-0">
            <h4 className="text-[10px] text-[#666] uppercase tracking-widest mb-3">Receipt Export</h4>
            <div className="flex-1 bg-black border border-[#222] p-2 overflow-auto" style={{ scrollbarWidth: 'none' }}>
              <pre className="text-[9px] text-[#4A90E2] leading-tight font-mono whitespace-pre-wrap">
{`{
  "receipt_id": "SBK-RCP-0994",
  "block_hash": "0x9b2e...c1",
  "witness": "KRNL_V2",
  "signatures": [
    "ed25519:6f2...",
    "rsa_sha:881..."
  ],
  "verification": {
    "logic": true,
    "state": true,
    "policy": ${!isSimulatingMismatch}
  }
}`}
              </pre>
            </div>
            <button className="mt-3 w-full bg-[#F27D26] hover:bg-[#e06c1c] text-black font-bold text-xs py-2 uppercase tracking-tighter transition-colors cursor-pointer">Finalize & Sign Receipt</button>
            <button 
              onClick={downloadReplayPackage}
              className="mt-2 w-full border border-[#F27D26] text-[#F27D26] hover:bg-[#F27D26] hover:text-black font-bold text-xs py-2 uppercase tracking-tighter transition-colors cursor-pointer"
            >
              Download Replay Package
            </button>
          </div>
        </aside>
      </div>

      {/* Footer Bar */}
      <footer className="mt-4 pt-2 border-t border-[#2A2A2D] flex justify-between text-[10px] text-[#555]">
        <div className="flex gap-4">
          <span>SYS_MODE: ENFORCE_STRICT</span>
          <span>LATENCY: 1.4ms</span>
          <span>THROUGHPUT: 18.2K PROOFS/SEC</span>
        </div>
        <div>© 2026 SWI ARCHITECT | DETERMINISTIC EVIDENCE ENGINE</div>
      </footer>

      {isPolicyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
              <div className="bg-[#111] border border-[#333] p-6 max-w-md w-full font-mono flex flex-col gap-4 shadow-2xl">
                  <h2 className="text-[#F27D26] font-bold text-sm tracking-widest border-b border-[#333] pb-2">POLICY VERIFICATION CONTROL</h2>
                  <div className="text-xs space-y-4">
                      <div>
                        <p className="text-[#666] mb-1">Active Governance Policy Hash:</p>
                        <p className={`p-2 bg-black border font-bold tracking-wider break-all ${isSimulatingMismatch ? 'border-[#FF4444] text-[#FF4444]' : 'border-[#222] text-[#00FF41]'}`}>
                            {policyHash}
                        </p>
                      </div>
                      
                      {isSimulatingMismatch && (
                        <div className="p-2 border border-[#FF4444]/30 bg-[#FF4444]/10">
                          <p className="text-[#FF4444] text-[10px]">CRITICAL WARNING: Active policy hash does not match expected state. Determinism guarantees are degraded.</p>
                        </div>
                      )}
                      {!isSimulatingMismatch && (
                        <div className="p-2 border border-[#00FF41]/30 bg-[#00FF41]/10">
                          <p className="text-[#00FF41] text-[10px]">STATUS OK: Policy hash matches expected baseline.</p>
                        </div>
                      )}
                  </div>
                  <div className="flex justify-end gap-2 mt-2 pt-4 border-t border-[#333]">
                      <button 
                        onClick={() => { 
                          const newMismatch = !isSimulatingMismatch;
                          setIsSimulatingMismatch(newMismatch); 
                          setPolicyHash(newMismatch ? "0xDEAD...BEEF" : "0x3f9a...8b1c"); 
                          addAuditLog("POLICY_CHANGE", newMismatch ? "Simulating policy mismatch (Hash: 0xDEAD...BEEF)" : "Restoring valid policy (Hash: 0x3f9a...8b1c)");
                        }} 
                        className={`px-3 py-1.5 text-[10px] font-bold tracking-widest border ${isSimulatingMismatch ? 'border-[#00FF41] text-[#00FF41] hover:bg-[#00FF41] hover:text-black' : 'border-[#FF4444] text-[#FF4444] hover:bg-[#FF4444] hover:text-black'} transition-colors cursor-pointer`}
                      >
                          {isSimulatingMismatch ? "RESTORE VALID POLICY" : "SIMULATE MISMATCH"}
                      </button>
                      <button 
                        onClick={() => setIsPolicyModalOpen(false)} 
                        className="px-4 py-1.5 text-[10px] bg-[#222] text-white hover:bg-[#333] font-bold tracking-widest transition-colors cursor-pointer"
                      >
                          CLOSE
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}

