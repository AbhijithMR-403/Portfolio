import { menu } from '../content'
import { STOPS } from '../lib/journey'

// Appears once the first screen, with its own buttons, has been left.
export default function Menu({ stop }) {
  const at = [...menu].reverse().find(([, id]) => STOPS.indexOf(id) <= stop)?.[1]
  return (
    <nav aria-label="Page" className={`menu ${stop > 0 ? '' : 'menu-away'}`}>
      <a href="#top" className="menu-link">Top</a>
      {menu.map(([name, id]) => <a key={id} href={`#${id}`} className="menu-link" aria-current={at === id ? 'true' : undefined}>{name}</a>)}
    </nav>
  )
}
