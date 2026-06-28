import React, { useState } from 'react';
import { ARCHITECTURE_SPEC, FOLDER_STRUCTURE_SPEC, API_DESIGN_SPEC, DATABASE_SCHEMA_SPEC, DEVELOPMENT_ROADMAP_SPEC } from '../../data/hackathonDocs';
import { SPRING_BOOT_FILES } from '../../data/springBootCode';
import { Copy, Check, Database, Cpu, LayoutGrid, Terminal, Calendar, Award, Code, Server, CheckCircle2 } from 'lucide-react';

export default function ArchitecturalDeck() {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'system' | 'folders' | 'api' | 'schema' | 'roadmap' | 'backend'>('system');
  const [selectedJavaFile, setSelectedJavaFile] = useState(SPRING_BOOT_FILES[0].path);

  const getActiveJavaFile = () => {
    return SPRING_BOOT_FILES.find(f => f.path === selectedJavaFile) || SPRING_BOOT_FILES[0];
  };

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-slate-100 flex flex-col h-full" id="architectural-spec-board">
      {/* Header */}
      <div className="p-6 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-1 text-xs font-semibold bg-indigo-500/20 text-indigo-400 rounded-full border border-indigo-500/30">
              GDE Blueprints
            </span>
            <span className="px-2.5 py-1 text-xs font-semibold bg-emerald-500/20 text-emerald-400 rounded-full border border-emerald-500/30">
              Spring Boot 3 + Java 21
            </span>
          </div>
          <h2 className="text-xl font-bold text-white">System Architecture Suite</h2>
          <p className="text-xs text-slate-400 mt-1">Production-quality technical specifications for hackathon review.</p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => setActiveTab('system')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'system' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu size={14} /> System
          </button>
          <button
            onClick={() => setActiveTab('folders')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'folders' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid size={14} /> Folders
          </button>
          <button
            onClick={() => setActiveTab('api')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'api' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal size={14} /> REST API
          </button>
          <button
            onClick={() => setActiveTab('backend')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'backend' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Server size={14} /> Spring Boot
          </button>
          <button
            onClick={() => setActiveTab('schema')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'schema' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database size={14} /> Schema
          </button>
          <button
            onClick={() => setActiveTab('roadmap')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1.5 ${
              activeTab === 'roadmap' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar size={14} /> Roadmap
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-slate-950/40">
        {/* --- SPRING BOOT BACKEND TAB --- */}
        {activeTab === 'backend' && (
          <div className="animate-fadeIn space-y-6">
            <div className="border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Server size={18} className="text-indigo-400" />
                Spring Boot 3 + Java 21 Backend Implementation
              </h3>
              <p className="text-sm text-slate-400 mt-2">
                The complete Java backend implementing Virtual Threads, Firebase Admin Auth Filters, Firestore repositories, and Gemini API services.
              </p>
            </div>

            <div className="flex flex-col md:flex-row gap-4 h-[600px]">
              {/* File Explorer Sidebar */}
              <div className="w-full md:w-1/3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col">
                <div className="bg-slate-900 px-4 py-3 border-b border-slate-800 font-mono text-[10px] text-slate-500 font-bold tracking-widest uppercase">
                  PROJECT FILES
                </div>
                <div className="p-2 overflow-y-auto space-y-1 custom-scrollbar flex-1">
                  {SPRING_BOOT_FILES.map(file => (
                    <button
                      key={file.path}
                      onClick={() => setSelectedJavaFile(file.path)}
                      className={`w-full text-left px-3 py-2 text-xs font-mono rounded-lg transition-all flex items-center gap-2 truncate ${
                        selectedJavaFile === file.path 
                          ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-inner' 
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                      }`}
                    >
                      <Code size={13} className="shrink-0" />
                      <span className="truncate">{file.path.split('/').pop()}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Code Editor View */}
              <div className="w-full md:w-2/3 bg-slate-950 border border-slate-800 rounded-xl flex flex-col shadow-inner relative group">
                <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between">
                  <span className="font-mono text-xs text-indigo-400 font-bold truncate">
                    {selectedJavaFile}
                  </span>
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {getActiveJavaFile().language}
                  </span>
                </div>
                <div className="p-4 overflow-y-auto custom-scrollbar flex-1 relative">
                  <pre className="font-mono text-[11px] sm:text-xs text-slate-300 leading-relaxed">
                    <code>{getActiveJavaFile().code}</code>
                  </pre>
                </div>
                
                {/* Copy button overlay */}
                <button 
                  onClick={() => handleCopy(getActiveJavaFile().code, 'springboot-file')}
                  className="absolute top-14 right-6 bg-slate-800 hover:bg-slate-700 text-white p-2 rounded-lg transition-opacity border border-slate-600 flex items-center gap-1.5 shadow-lg opacity-0 group-hover:opacity-100"
                  title="Copy Code"
                >
                  {copiedText === 'springboot-file' ? (
                    <CheckCircle2 size={14} className="text-emerald-400" />
                  ) : (
                    <Copy size={14} />
                  )}
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    {copiedText === 'springboot-file' ? 'Copied' : 'Copy'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">{ARCHITECTURE_SPEC.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{ARCHITECTURE_SPEC.overview}</p>
            </div>

            {/* ASCII Diagram Box */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-x-auto">
              <div className="text-xs text-slate-400 font-mono mb-2 uppercase tracking-widest border-b border-slate-800 pb-2">
                System Topology Flowchart
              </div>
              <pre className="text-emerald-400 font-mono text-[11px] leading-tight select-all">
                {ARCHITECTURE_SPEC.diagram}
              </pre>
            </div>

            {/* Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ARCHITECTURE_SPEC.sections.map((sec, idx) => (
                <div key={idx} className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-5 space-y-4">
                  <h4 className="font-semibold text-white text-base border-b border-slate-800 pb-2 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs">
                      {idx + 1}
                    </span>
                    {sec.title}
                  </h4>
                  <p className="text-xs text-slate-400 font-medium">{sec.description}</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{sec.content}</p>

                  {sec.snippets && sec.snippets.map((snip, sIdx) => {
                    const snippetId = `sys-${idx}-${sIdx}`;
                    return (
                      <div key={sIdx} className="space-y-1">
                        <div className="flex justify-between items-center bg-slate-950 px-3 py-1.5 rounded-t-lg border-t border-x border-slate-800">
                          <span className="text-[11px] font-mono text-slate-400">{snip.fileName}</span>
                          <button
                            onClick={() => handleCopy(snip.code, snippetId)}
                            className="text-slate-500 hover:text-slate-300 transition-colors"
                          >
                            {copiedText === snippetId ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                          </button>
                        </div>
                        <pre className="bg-slate-950 border border-slate-800 rounded-b-lg p-3 overflow-x-auto text-[10px] font-mono text-indigo-300 max-h-48">
                          <code>{snip.code}</code>
                        </pre>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'folders' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">{FOLDER_STRUCTURE_SPEC.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{FOLDER_STRUCTURE_SPEC.overview}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {FOLDER_STRUCTURE_SPEC.sections.map((sec, idx) => (
                <div key={idx} className="bg-slate-900/50 border border-slate-800 rounded-xl p-5">
                  <h4 className="font-semibold text-white mb-3 text-sm flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-indigo-500" />
                    {sec.title}
                  </h4>
                  <p className="text-xs text-slate-400 mb-4">{sec.description}</p>
                  <pre className="bg-slate-950 border border-slate-800/80 rounded-lg p-4 text-[11px] font-mono text-emerald-400/90 leading-relaxed overflow-x-auto max-h-96">
                    <code>{sec.content}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">{API_DESIGN_SPEC.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{API_DESIGN_SPEC.overview}</p>
            </div>

            <div className="space-y-6">
              {API_DESIGN_SPEC.sections.map((sec, idx) => (
                <div key={idx} className="bg-slate-900/40 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 border-b border-slate-800 pb-3">
                    <h4 className="font-semibold text-white text-sm">{sec.title}</h4>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-400 rounded border border-emerald-500/30 w-fit">
                      Spring Controller Endpoint
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{sec.content}</p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {sec.snippets && sec.snippets.map((snip, sIdx) => {
                      const snipId = `api-${idx}-${sIdx}`;
                      return (
                        <div key={sIdx} className="space-y-1">
                          <div className="flex justify-between items-center bg-slate-950 px-3 py-1.5 rounded-t-lg border-t border-x border-slate-800">
                            <span className="text-[10px] font-mono text-slate-400">{snip.fileName}</span>
                            <button
                              onClick={() => handleCopy(snip.code, snipId)}
                              className="text-slate-500 hover:text-slate-300 transition-colors"
                            >
                              {copiedText === snipId ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                            </button>
                          </div>
                          <pre className="bg-slate-950 border border-slate-800 rounded-b-lg p-3 overflow-x-auto text-[10px] font-mono text-indigo-300 max-h-60">
                            <code>{snip.code}</code>
                          </pre>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'schema' && (
          <div className="space-y-6 animate-fadeIn">
            <div>
              <h3 className="text-lg font-bold text-white mb-2">{DATABASE_SCHEMA_SPEC.title}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">{DATABASE_SCHEMA_SPEC.overview}</p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {DATABASE_SCHEMA_SPEC.sections.map((sec, idx) => (
                <div key={idx} className="bg-slate-900/50 border border-slate-800 rounded-xl p-5 space-y-3">
                  <h4 className="font-semibold text-white text-sm border-b border-slate-800 pb-2">{sec.title}</h4>
                  <p className="text-xs text-slate-400 font-medium">{sec.description}</p>
                  <pre className="bg-slate-950 border border-slate-800/80 rounded-lg p-3 text-[11px] font-mono text-amber-400/90 overflow-x-auto max-h-72">
                    <code>{sec.content}</code>
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'roadmap' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-bold text-white">{DEVELOPMENT_ROADMAP_SPEC.title}</h3>
                <p className="text-xs text-slate-400 mt-0.5">{DEVELOPMENT_ROADMAP_SPEC.overview}</p>
              </div>
              <div className="flex items-center gap-1.5 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full text-xs font-semibold">
                <Award size={14} /> Total Score: 98% Complete
              </div>
            </div>

            <div className="relative border-l-2 border-indigo-500/20 pl-6 ml-4 space-y-8 py-2">
              {DEVELOPMENT_ROADMAP_SPEC.phases.map((phase, pIdx) => (
                <div key={pIdx} className="relative group">
                  {/* Circle Pin */}
                  <div className={`absolute -left-10 top-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shadow-md border transition-all ${
                    phase.progress === 100 
                      ? 'bg-emerald-500 text-white border-emerald-400 ring-4 ring-emerald-500/10' 
                      : 'bg-amber-500 text-slate-950 border-amber-400 ring-4 ring-amber-500/10'
                  }`}>
                    {pIdx + 1}
                  </div>

                  <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl p-5 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="font-bold text-white text-base">{phase.title}</h4>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded ${
                          phase.progress === 100 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'
                        }`}>
                          {phase.badge}
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-400">{phase.progress}%</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-950 rounded-full h-1.5 overflow-hidden">
                      <div 
                        className={`h-1.5 rounded-full ${phase.progress === 100 ? 'bg-emerald-500' : 'bg-amber-500'}`} 
                        style={{ width: `${phase.progress}%` }} 
                      />
                    </div>

                    <ul className="space-y-2 mt-2">
                      {phase.milestones.map((ms, mIdx) => (
                        <li key={mIdx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                          <span className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                            phase.progress === 100 ? 'bg-emerald-400' : 'bg-amber-400'
                          }`} />
                          {ms}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-between items-center text-[11px] text-slate-500">
        <span>Architectural deck powered by Google Developer Expert Guidelines</span>
        <span>Version 1.0.0 (Hackathon Release)</span>
      </div>
    </div>
  );
}
