import { useEffect, useMemo, useState } from 'react'
import './App.css'

const people = [
  { id: 'maya', name: 'Maya Chen', year: '2028', interests: ['Outdoors', 'Film'], availability: ['Thursday evenings', 'Weekend mornings'], initials: 'MC', avatarTone: 'lavender', bio: 'Free Thursday after class. Walk with me?', quest: 'Lakefill walk', questMeta: 'Thu · 5:30 PM · Meet at Norris' },
  { id: 'jordan', name: 'Jordan Brooks', year: '2027', interests: ['Study', 'Coffee'], availability: ['Tuesday afternoons', 'Weekday evenings'], initials: 'JB', avatarTone: 'gold', bio: 'Tuesday study buddy? Breaks encouraged.', quest: 'Study at Main', questMeta: 'Tue · 4:00 PM · Main Library' },
  { id: 'sofia', name: 'Sofia Reyes', year: '2029', interests: ['Creative', 'Film'], availability: ['Thursday evenings', 'Friday afternoons'], initials: 'SR', avatarTone: 'rose', bio: 'Movie Thursday? Help me pick one.', quest: 'Indie movie night', questMeta: 'Thu · 6:30 PM · Norris University Center' },
  { id: 'eli', name: 'Eli Patel', year: '2028', interests: ['Games', 'Coffee'], availability: ['Friday afternoons', 'Weekend evenings'], initials: 'EP', avatarTone: 'blue', bio: 'Learning Catan. Other beginners welcome.', quest: 'After-class board games', questMeta: 'Fri · 4:00 PM · Norris University Center' },
]

const quests = people.map((person) => ({ ...person, category: person.interests[0] }))
const interestOptions = ['Any interest', 'Outdoors', 'Study', 'Creative', 'Games', 'Film', 'Coffee']
const yearOptions = ['All years', '2027', '2028', '2029']
const availabilityOptions = ['Any time', 'Tuesday afternoons', 'Thursday evenings', 'Friday afternoons', 'Weekend mornings']

function Logo() {
  return <span className="logo-mark" aria-hidden="true">SQ</span>
}

function NavBar({ activeView, onViewChange, savedCount }) {
  return (
    <header className="site-nav">
      <a className="brand" href="#top" aria-label="SideQuest home"><Logo /><span>SideQuest</span></a>
      <nav aria-label="Main navigation">
        <button type="button" className={activeView === 'people' ? 'nav-link active' : 'nav-link'} onClick={() => onViewChange('people')}>Discover</button>
        <button type="button" className={activeView === 'saved' ? 'nav-link active' : 'nav-link'} onClick={() => onViewChange('saved')}>Saved <span className="nav-count">{savedCount}</span></button>
        <button type="button" className="nav-link" onClick={() => alert('Invites will be available in a future update.')}>Invites</button>
      </nav>
      <button type="button" className="profile-button" onClick={() => alert('Profile editing will be available in a future update.')}>My profile</button>
    </header>
  )
}

function PersonCard({ person, isSaved, onToggleSave, onSayHello }) {
  return (
    <article className="person-card">
      <div className="card-topline">
        <div className="person-heading">
          <div className={`avatar ${person.avatarTone}`} aria-hidden="true">{person.initials}</div>
          <div><h3>{person.name} <span>· Class of {person.year}</span></h3><p className="interest-line">{person.interests.join(' · ')}</p></div>
        </div>
        <button type="button" className={isSaved ? 'save-button saved' : 'save-button'} aria-pressed={isSaved} onClick={() => onToggleSave(person.id)}><span aria-hidden="true">{isSaved ? '✓' : '♡'}</span> {isSaved ? 'Saved' : 'Save'}</button>
      </div>
      <p className="bio">“{person.bio}”</p>
      <div className="quest-row">
        <div><span className="eyebrow">OPEN QUEST</span><strong>{person.quest}</strong><span>{person.questMeta}</span></div>
        <button type="button" className="primary-button" onClick={() => onSayHello(person.name)}>Say hello</button>
      </div>
    </article>
  )
}

function QuestCard({ quest, isSaved, onToggleSave, onRequestSeat }) {
  return (
    <article className="quest-card">
      <div className="card-topline"><span className="category-pill">{quest.category}</span><button type="button" className={isSaved ? 'save-button saved' : 'save-button'} aria-pressed={isSaved} onClick={() => onToggleSave(quest.id)}><span aria-hidden="true">{isSaved ? '✓' : '♡'}</span> {isSaved ? 'Saved' : 'Save'}</button></div>
      <h3>{quest.quest}</h3><p className="quest-location">{quest.questMeta}</p>
      <div className="quest-host"><div className={`avatar small ${quest.avatarTone}`} aria-hidden="true">{quest.initials}</div><div><strong>{quest.name}</strong><span>Class of {quest.year}</span></div><button type="button" className="primary-button" onClick={() => onRequestSeat(quest.quest)}>Request a seat</button></div>
    </article>
  )
}

function Filters({ interest, year, availability, search, onChange }) {
  return (
    <aside className="filters" aria-label="Filter people">
      <div className="filters-heading"><h2>Find your people</h2><button type="button" className="clear-button" onClick={() => onChange({ interest: 'Any interest', year: 'All years', availability: 'Any time', search: '' })}>Clear</button></div>
      <label>Search<input type="search" value={search} onChange={(event) => onChange({ search: event.target.value })} placeholder="Name or interest" /></label>
      <label>Interest<select value={interest} onChange={(event) => onChange({ interest: event.target.value })}>{interestOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>Class year<select value={year} onChange={(event) => onChange({ year: event.target.value })}>{yearOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
      <label>Usually free<select value={availability} onChange={(event) => onChange({ availability: event.target.value })}>{availabilityOptions.map((option) => <option key={option}>{option}</option>)}</select></label>
    </aside>
  )
}

function App() {
  const [section, setSection] = useState('people')
  const [savedIds, setSavedIds] = useState(() => {
    try {
      const stored = window.localStorage.getItem('sidequest-saved-people')
      return stored ? JSON.parse(stored) : ['maya', 'eli']
    } catch { return ['maya', 'eli'] }
  })
  const [filters, setFilters] = useState({ interest: 'Any interest', year: 'All years', availability: 'Any time', search: '' })
  const [notice, setNotice] = useState('')

  useEffect(() => {
    document.title = 'SideQuest · Good plans, better company'
    window.localStorage.setItem('sidequest-saved-people', JSON.stringify(savedIds))
  }, [savedIds])

  const filteredPeople = useMemo(() => people.filter((person) => {
    const search = filters.search.trim().toLowerCase()
    const matchesSearch = !search || `${person.name} ${person.interests.join(' ')} ${person.bio}`.toLowerCase().includes(search)
    const matchesInterest = filters.interest === 'Any interest' || person.interests.includes(filters.interest)
    const matchesYear = filters.year === 'All years' || person.year === filters.year
    const matchesAvailability = filters.availability === 'Any time' || person.availability.includes(filters.availability)
    return matchesSearch && matchesInterest && matchesYear && matchesAvailability
  }), [filters])

  const displayedPeople = section === 'saved' ? filteredPeople.filter((person) => savedIds.includes(person.id)) : filteredPeople
  const updateFilters = (nextFilters) => setFilters((current) => ({ ...current, ...nextFilters }))
  const toggleSave = (id) => setSavedIds((current) => current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id])
  const showNotice = (message) => { setNotice(message); window.setTimeout(() => setNotice(''), 2800) }

  return (
    <div className="app-shell" id="top">
      <NavBar activeView={section} onViewChange={setSection} savedCount={savedIds.length} />
      <main>
        <section className="hero" aria-labelledby="hero-title"><div><p className="eyebrow">01 / ACTIVITY-FIRST DISCOVERY</p><h1 id="hero-title">Good plans.<br />Better company.</h1><p>Find Northwestern students who are up for the same things you are.</p></div><div className="hero-quest"><span className="eyebrow">A QUEST IN THE WILD</span><strong>A sunset lap<br />around the lake?</strong><span>OUTDOORS / LOW KEY</span></div></section>
        <div className="view-switcher" role="tablist" aria-label="Discover content"><button type="button" role="tab" aria-selected={section === 'people'} className={section === 'people' ? 'switch active' : 'switch'} onClick={() => setSection('people')}>People</button><button type="button" role="tab" aria-selected={section === 'quests'} className={section === 'quests' ? 'switch active' : 'switch'} onClick={() => setSection('quests')}>Quests</button></div>
        {section === 'quests' ? <section className="content-section" aria-labelledby="quests-title"><div className="section-heading"><div><h2 id="quests-title">Quests to join</h2><p>Small plans make campus feel more familiar.</p></div><span>{quests.length} open quests</span></div><div className="quest-grid">{quests.map((quest) => <QuestCard key={quest.id} quest={quest} isSaved={savedIds.includes(quest.id)} onToggleSave={toggleSave} onRequestSeat={(name) => showNotice(`Seat request sent for ${name}.`)} />)}</div></section> : <section className="content-section" aria-labelledby="people-title"><div className="section-heading"><div><h2 id="people-title">People to meet</h2><p>Start with something in common.</p></div><span>{displayedPeople.length} {section === 'saved' ? 'saved people' : 'students'}</span></div><div className="browse-layout"><Filters {...filters} onChange={updateFilters} /><div className="people-grid" aria-live="polite">{displayedPeople.length > 0 ? displayedPeople.map((person) => <PersonCard key={person.id} person={person} isSaved={savedIds.includes(person.id)} onToggleSave={toggleSave} onSayHello={(name) => showNotice(`Say hello to ${name} from their profile.`)} />) : <div className="empty-state"><strong>No students found</strong><span>Try clearing a filter or searching another interest.</span><button type="button" className="secondary-button" onClick={() => updateFilters({ interest: 'Any interest', year: 'All years', availability: 'Any time', search: '' })}>Clear filters</button></div>}</div></div></section>}
      </main>
      <footer className="site-footer"><span>SideQuest <b>/</b> Small plans. Real campus connections.</span><span>Northwestern student project</span></footer>
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  )
}

export default App
