import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: (props) => <a {...props} target="_blank" rel="noopener noreferrer" />,
          // A página já tem o seu h1
          h1: ({ children: t }) => <h2>{t}</h2>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
