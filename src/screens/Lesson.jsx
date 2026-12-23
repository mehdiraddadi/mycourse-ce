import { useEffect, useState } from 'react';
import Blocks from '../components/Blocks.jsx';
import Fractions from '../components/Fractions.jsx';
import Jump from '../components/Jump.jsx';
import SpeakButton from '../components/SpeakButton.jsx';
import Story from '../components/Story.jsx';
import { speak } from '../lib/speech.js';
import { TopBar } from './Lessons.jsx';

const speechOf = (block) => block.speech ?? block.text;

export function Block({ block }) {
  switch (block.t) {
    case 'say':
      return (
        <p className="lesson-say">
          <SpeakButton text={speechOf(block)} className="mini" /> <Fractions text={block.text} />
        </p>
      );
    case 'big':
      return <div className="show-big"><Fractions text={block.text} /></div>;
    case 'chips':
      return (
        <div className={`chips-pool ${block.tone ?? ''}`}>
          {block.items.map((it) => (
            <button key={it.text} type="button" className="chip" onClick={() => speak(it.say ?? it.text)}>
              <Fractions text={it.text} />
            </button>
          ))}
        </div>
      );
    case 'table':
      return (
        <div className="table-wrap">
          <table className="lesson-table">
            <thead>
              <tr>{block.head.map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell) => (
                    <td key={cell} onClick={() => speak(cell)}><Fractions text={cell} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'blocks':
      return (
        <figure className="lesson-figure">
          <Blocks c={block.c} d={block.d} u={block.u} />
          {block.caption && <figcaption>{block.caption}</figcaption>}
        </figure>
      );
    case 'jump':
      return <Jump start={block.start} steps={block.steps} />;
    case 'story':
      return <Story title={block.title} sentences={block.sentences} />;
    default:
      return null;
  }
}

export default function Lesson({ chapter, autoRead, onDone, onBack }) {
  const [page, setPage] = useState(0);
  const blocks = chapter.pages[page];
  const last = page === chapter.pages.length - 1;

  useEffect(() => {
    if (!autoRead) return;
    const text = blocks.filter((b) => b.t === 'say').map(speechOf).join(' ');
    speak(text);
  }, [page, blocks, autoRead]);

  return (
    <main className="screen">
      <TopBar title={chapter.title} onBack={onBack} />
      <div className="dots">
        {chapter.pages.map((_, i) => <span key={i} className={i === page ? 'dot on' : i < page ? 'dot done' : 'dot'} />)}
      </div>
      <section className="lesson-page" key={page}>
        {blocks.map((b, i) => <Block key={i} block={b} />)}
      </section>
      <div className="lesson-nav">
        <button type="button" className="secondary-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>← Avant</button>
        {last ? (
          <button type="button" className="primary-btn" onClick={onDone}>J’ai compris ! ✨</button>
        ) : (
          <button type="button" className="primary-btn" onClick={() => setPage(page + 1)}>Suite →</button>
        )}
      </div>
    </main>
  );
}
