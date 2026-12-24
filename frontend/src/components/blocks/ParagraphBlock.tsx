type Props = { id: string; text: string };

export default function ParagraphBlock({ id, text }: Props) {
  return (
    <p className="block block-paragraph" data-block-id={id}>
      {text}
    </p>
  );
}