/**
 * A project's details, the studio poster's words, printed straight onto it in black like a
 * spec sheet: a row of numbered columns, each headed by its number and name in small mono,
 * then what it holds. The project, what it is, its specs, where its source is.
 *
 * Sizes are in poster pixels (--u); poster.css places it along the bottom. The name,
 * eyebrow and tagline keep their data-part names, so /dev/poster and the sandbox can
 * change them.
 */
export default function PosterLabel({ poster }) {
  const columns = [
    {
      name: 'Project',
      body: (
        <p className="label__name" data-part="title">
          {poster.title}
        </p>
      ),
    },
    {
      name: 'Type',
      body: (
        <>
          <p className="label__value" data-part="eyebrow" hidden={!poster.eyebrow}>
            {poster.eyebrow}
          </p>
          <p className="label__note" data-part="tagline" hidden={!poster.tagline}>
            {poster.tagline}
          </p>
        </>
      ),
    },
    poster.specs?.length && {
      name: 'Specs',
      body: (
        <dl className="label__specs">
          {poster.specs.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    poster.source && {
      name: 'Source',
      body: (
        <>
          <p className="label__value">Source available</p>
          <p className="label__note">On {poster.source}.</p>
        </>
      ),
    },
  ].filter(Boolean);

  return (
    // The name fits its column by its number of letters (see poster.css)
    <div className="label" style={{ '--letters': Math.max(poster.title.length, 1) }}>
      {columns.map((column, i) => (
        <section key={column.name} className="label__column">
          <p className="label__head">
            <span>{String(i + 1).padStart(2, '0')}</span>
            <span>{column.name}</span>
          </p>
          {column.body}
        </section>
      ))}
    </div>
  );
}
