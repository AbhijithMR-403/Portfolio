import { memo } from 'react'
import { chapters, links, person } from '../content'
import photo from '../assets/image/profile.jpg'

const outside = { target: '_blank', rel: 'noreferrer' }

function Contact() {
  return (
    <>
      <div className="mt-4 flex items-center gap-4">
        <img src={photo} alt="Abhijith M R" width="80" height="80" className="h-20 w-20 rounded-lg object-cover" />
        <p className="text-white/80">{person.name}<br />{person.place}</p>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <a className="btn btn-main" href={`mailto:${person.email}`}>Email me</a>
        <a className="btn btn-dark" href={`tel:${person.phone.replaceAll(' ', '')}`}>Call me</a>
      </div>
      <p className="mt-4 break-words text-white/80">{person.email}<br />{person.phone}</p>
      <ul className="mt-4 flex flex-wrap gap-x-5">
        {[['GitHub', links.github], ['LinkedIn', links.linkedin], ['LeetCode', links.leetcode]].map(([name, href]) => <li key={name}><a className="link" href={href} {...outside}>{name}</a></li>)}
      </ul>
      <p className="mt-3 text-[0.875rem] text-white/70">Outside work: <a className="link" href={links.instagram} {...outside}>Instagram</a></p>
      <p className="mt-2 border-t border-white/15 pt-3 text-[0.875rem] text-white/70">© 2027 {person.name}</p>
    </>
  )
}

function Card({ id, side, title, text, facts, groups, jobs, actions, contact }) {
  return (
    <section aria-labelledby={`${id}-title`} className={`chapter ${side === 'right' ? 'lg:justify-end' : ''}`}>
      <div id={id} data-stop={id} className="chapter-card">
        <h2 id={`${id}-title`} className="text-[1.75rem] font-bold leading-[1.1] tracking-[-0.02em] lg:text-[2.125rem]">{title}</h2>
        {text && <p className="mt-3 leading-relaxed text-white/85">{text}</p>}
        {facts && (
          <dl className="mt-5 grid grid-cols-3 gap-4">
            {facts.map(([n, what]) => (
              <div key={what} className="flex flex-col-reverse justify-end">
                <dt className="mt-1 text-[0.875rem] leading-snug text-white/75">{what}</dt>
                <dd className="text-[2.5rem] font-bold leading-none tabular-nums text-[#ffb184]">{n}</dd>
              </div>
            ))}
          </dl>
        )}
        {jobs && (
          <ol className="mt-5 space-y-5">
            {jobs.map((job) => (
              <li key={job.role}>
                <h3 className="font-semibold leading-snug">{job.role}</h3>
                <p className="text-[0.9375rem] text-[#ffb184]">{job.at}</p>
                <p className="text-[0.875rem] tabular-nums text-white/70">{job.when}</p>
                <p className="mt-1 text-[0.9375rem] leading-snug text-white/85">{job.text}</p>
              </li>
            ))}
          </ol>
        )}
        {groups && (
          <dl className="mt-5 space-y-3">
            {groups.map(([name, what]) => (
              <div key={name}>
                <dt className="text-[0.9375rem] font-semibold text-[#ffb184]">{name}</dt>
                <dd className="leading-snug text-white/85">{what}</dd>
              </div>
            ))}
          </dl>
        )}
        {actions && <div className="mt-5 flex flex-wrap gap-3">{actions.map(([name, href], i) => <a key={href} className={`btn ${i ? 'btn-dark' : 'btn-main'}`} href={href} {...outside}>{name}</a>)}</div>}
        {contact && <Contact />}
      </div>
    </section>
  )
}

export default memo(function Chapters() {
  return chapters.map((c) => <Card key={c.id} {...c} />)
})
