type Props = { id: string; code: string; language?: string };

export default function CodeBlock({ id, code, language }: Props) {
  return (
    <div className="block block-code" data-block-id={id}>
      {language && <span className="code-lang">{language}</span>}
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}