import { useMemo, useState } from "react";
import { BookOpen, Check, CheckCheck, CircleHelp, Copy, FileText, History, Lightbulb, LoaderCircle, RotateCcw, Settings2, Sparkles, SpellCheck, X } from "lucide-react";

type Suggestion = {
  offset: number; length: number; original: string; replacements: string[];
  message: string; category: string; accepted?: boolean; dismissed?: boolean;
};
type Result = { suggestions: Suggestion[]; word_count: number; character_count: number };

const API = import.meta.env.VITE_API_URL;

export default function App() {
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);

  const pending = items.filter(x => !x.accepted && !x.dismissed);
  const correctedText = useMemo(() => {
    let output = text;
    const accepted = items.filter(x => x.accepted).sort((a,b) => b.offset-a.offset);
    for (const item of accepted) {
      const replacement = item.replacements[0];
      if (replacement !== undefined) {
        output = output.slice(0, item.offset) + replacement + output.slice(item.offset + item.length);
      }
    }
    return output;
  }, [text, items]);

  async function analyze() {
    if (!text.trim()) { setError("Digite ou cole um texto antes de analisar."); return; }
    setLoading(true); setError(""); setResult(null); setItems([]);
    try {
      const response = await fetch(`${API}/api/check`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text })
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || "Não foi possível analisar o texto.");
      }
      const data: Result = await response.json();
      setResult(data); setItems(data.suggestions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erro inesperado ao analisar.");
    } finally { setLoading(false); }
  }

  function update(index: number, changes: Partial<Suggestion>) {
    setItems(old => old.map((item, i) => i === index ? { ...item, ...changes } : item));
  }
  function copy(value: string) {
    navigator.clipboard.writeText(value).then(() => setError("Texto copiado para a área de transferência."))
      .catch(() => setError("Não foi possível copiar automaticamente. Selecione e copie o texto."));
  }
  function reset() { setText(""); setResult(null); setItems([]); setError(""); }

  return <div className={dark ? "app dark" : "app"}>
    <aside className="sidebar">
      <div className="brand"><span className="brand-icon"><SpellCheck size={23}/></span><span>CORRIGE<span className="plus">+</span></span></div>
      <div className="nav-label">MENU PRINCIPAL</div>
      <div className="nav active"><FileText size={18}/> Corretor ortográfico</div>
      <div className="nav"><BookOpen size={18}/> Dicionário <span className="soon">EM BREVE</span></div>
      <div className="nav"><History size={18}/> Histórico local</div>
      <div className="nav"><Settings2 size={18}/> Configurações</div>
      <div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={18}/></div><div><b>Precisa de ajuda?</b><small>Revise as sugestões antes de aplicar.</small></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><div><span className="crumb">Ferramentas</span><span className="slash">/</span><b>Corretor ortográfico</b></div>
        <button className="theme-button" onClick={() => setDark(!dark)}>{dark ? "Modo claro" : "Modo escuro"}</button>
      </header>

      <section className="content">
        <div className="intro"><div className="eyebrow"><Sparkles size={14}/> REVISÃO INTELIGENTE</div>
          <h1>Sua escrita, <span>aperfeiçoada.</span></h1>
          <p>Revise ortografia, acentuação, gramática e espaçamento em um só lugar.</p>
        </div>

        <div className="workspace">
          <section className="editor-card">
            <div className="card-head"><div><b>Seu texto</b><small>Português (Brasil)</small></div><button className="icon-button" title="Limpar texto" onClick={reset}><RotateCcw size={17}/></button></div>
            <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Digite ou cole seu texto aqui para começar a revisão..." />
            <div className="editor-footer"><span>{text.trim() ? text.trim().split(/\s+/).length : 0} palavras · {text.length} caracteres</span><button className="clear-button" onClick={() => {setText("");setResult(null);setItems([]);}}>Limpar texto</button></div>
            <button className="analyze-button" onClick={analyze} disabled={loading}>
              {loading ? <LoaderCircle className="spin" size={18}/> : <Sparkles size={18}/>}
              {loading ? "Analisando texto..." : "Analisar texto"}
            </button>
            {error && <div className="notice">{error}</div>}
          </section>

          <aside className="suggestions-card">
            <div className="card-head"><div><b>Sugestões</b><small>{result ? `${pending.length} pendentes` : "Aguardando análise"}</small></div><span className="suggestion-icon"><Lightbulb size={18}/></span></div>
            {!result ? <div className="empty"><div className="empty-icon"><SpellCheck size={26}/></div><b>Nenhuma análise ainda</b><p>Seu texto será analisado e as sugestões aparecerão aqui.</p></div> :
              items.length === 0 ? <div className="empty"><div className="empty-icon success"><Check size={26}/></div><b>Seu texto está em ordem!</b><p>Nenhuma sugestão foi encontrada pelo corretor.</p></div> :
              <div className="suggestion-list">{items.map((item, i) => !item.accepted && !item.dismissed && <div className="suggestion" key={`${item.offset}-${i}`}>
                <div className="suggestion-top"><span className="category">{item.category}</span><button className="dismiss" onClick={() => update(i,{dismissed:true})} title="Ignorar"><X size={15}/></button></div>
                <div className="change"><span className="wrong">{item.original || "Trecho"}</span><span className="arrow">→</span><span className="right">{item.replacements[0] || "Verificar"}</span></div>
                <p>{item.message}</p>
                {item.replacements.length > 0 && <button className="accept" onClick={() => update(i,{accepted:true})}><Check size={15}/> Aceitar sugestão</button>}
              </div>)}</div>
            }
            {result && <div className="bulk-actions"><button onClick={() => setItems(old => old.map(x => x.replacements.length ? {...x,accepted:true} : x))}><CheckCheck size={16}/> Aceitar sugestões aplicáveis</button></div>}
          </aside>
        </div>

        {result && <section className="result-card"><div className="result-title"><div><b>Texto revisado</b><small>As sugestões aceitas foram aplicadas abaixo.</small></div><button className="copy-button" onClick={() => copy(correctedText)}><Copy size={16}/> Copiar texto</button></div><div className="result-text">{correctedText}</div></section>}
        <div className="privacy"><span className="privacy-dot"/> Sem cadastro e sem banco de dados. Seu texto não é salvo pelo CORRIGE+.</div>
        <footer>© 2026 CORRIGE+ · Escreva com confiança. Comunique-se melhor.</footer>
      </section>
    </main>
  </div>;
}
