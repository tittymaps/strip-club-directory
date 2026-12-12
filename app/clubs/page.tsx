'use client'
import { useEffect, useState, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
import ProfileButton from '../components/ProfileButton'
import ScrollToTop from '../components/ScrollToTop'

const supabase = createClient(
  'https://ssruvoxuwlksmbmubcfv.supabase.co',
  'sb_publishable_HpBo6b0DnC-J1B9LL0u26Q_wkkAIAEl'
)

const STATE_NAMES: Record<string, string> = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming',
  DC: 'Washington D.C.'
}

const NEAR_ME_PAGES = [
  { label: 'Strip Clubs Near Me', sublabel: 'Find clubs near your location', href: '/strip-clubs-near-me', icon: '📍' },
  { label: 'Bikini Coffee Near Me', sublabel: 'Find bikini baristas near you', href: '/bikini-baristas-near-me', icon: '🧋' },
  { label: 'Lingerie Modeling Near Me', sublabel: 'Find lingerie studios near you', href: '/lingerie-modeling-near-me', icon: '💋' },
]

function TwitterBanner() {
  return (
    <a href="https://x.com/TittyMaps" target="_blank" rel="noopener noreferrer"
      style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: '14px 16px', textDecoration: 'none' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ color: 'white', fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Stay in the loop</div>
        <div style={{ color: '#8890c0', fontSize: 12 }}>Follow us for new clubs, dancers and updates — <span style={{ color: '#FF2D78', fontWeight: 600 }}>@TittyMaps</span></div>
      </div>
      <div style={{ background: '#000', color: 'white', fontSize: 12, fontWeight: 600, padding: '7px 14px', borderRadius: 20, flexShrink: 0 }}>Follow</div>
    </a>
  )
}

export default function ClubsPage() {
  const [clubs, setClubs] = useState<any[]>([])
  const [dancers, setDancers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [suggestions, setSuggestions] = useState<any[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const searchRef = useRef<any>(null)
  const clubsWithDancers = useRef<Set<string>>(new Set())
  const clubScores = useRef<Record<string, number>>({})

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function fetchData() {
    const [{ data: clubData }, { data: dancerData }] = await Promise.all([
      supabase.from('clubs').select('*'),
      supabase.from('dancers').select('club_ids, is_featured').not('club_ids', 'is', null)
    ])

    const clubList = clubData || []
    const dancerList = dancerData || []
    const withDancers = new Set<string>()
    const featuredCount: Record<string, number> = {}
    const regularCount: Record<string, number> = {}

    dancerList.forEach((d: any) => {
      if (d.club_ids) {
        d.club_ids.forEach((cid: string) => {
          withDancers.add(cid)
          if (d.is_featured) {
            featuredCount[cid] = (featuredCount[cid] || 0) + 1
          } else {
            regularCount[cid] = (regularCount[cid] || 0) + 1
          }
        })
      }
    })

    // Compute ranking scores once so the order stays stable while browsing
    const scores: Record<string, number> = {}
    clubList.forEach((club: any) => {
      const fc = featuredCount[club.id] || 0
      const rc = regularCount[club.id] || 0
      const r = Math.random()
      if (club.is_featured && fc > 0) scores[club.id] = 3000 + fc * 100 + r
      else if (club.is_featured) scores[club.id] = 2000 + r
      else if (fc > 0) scores[club.id] = 1000 + fc * 100 + r
      else if (rc > 0) scores[club.id] = rc * 10 + r
      else scores[club.id] = r
    })

    clubsWithDancers.current = withDancers
    clubScores.current = scores

    setClubs(clubList)
    setDancers(dancerList)
    setLoading(false)
  }

  function handleSearchChange(value: string) {
    setSearch(value)
    if (value.length < 2) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    const q = value.toLowerCase()
    const results: any[] = []

    const nearMeTerms = ['near me', 'near', 'close', 'location', 'nearby']
    const stripClubTerms = ['strip club', 'strip', 'gentlemen', 'nude', 'topless']
    const bikiniTerms = ['bikini', 'barista', 'coffee']
    const lingerieTerms = ['lingerie', 'modeling', 'studio']

    const showNearMe = nearMeTerms.some(term => term.includes(q) || q.includes(term.split(' ')[0]))
    const showStrip = stripClubTerms.some(term => term.includes(q) || q.includes(term))
    const showBikini = bikiniTerms.some(term => term.includes(q) || q.includes(term))
    const showLingerie = lingerieTerms.some(term => term.includes(q) || q.includes(term))

    if (showNearMe) {
      NEAR_ME_PAGES.forEach(page => {
        results.push({ type: 'near me', label: page.label, sublabel: page.sublabel, href: page.href, icon: page.icon })
      })
    } else {
      if (showStrip) results.push({ type: 'near me', label: NEAR_ME_PAGES[0].label, sublabel: NEAR_ME_PAGES[0].sublabel, href: NEAR_ME_PAGES[0].href, icon: NEAR_ME_PAGES[0].icon })
      if (showBikini) results.push({ type: 'near me', label: NEAR_ME_PAGES[1].label, sublabel: NEAR_ME_PAGES[1].sublabel, href: NEAR_ME_PAGES[1].href, icon: NEAR_ME_PAGES[1].icon })
      if (showLingerie) results.push({ type: 'near me', label: NEAR_ME_PAGES[2].label, sublabel: NEAR_ME_PAGES[2].sublabel, href: NEAR_ME_PAGES[2].href, icon: NEAR_ME_PAGES[2].icon })
    }

    clubs.forEach(club => {
      if (club.name.toLowerCase().includes(q)) {
        results.push({ type: 'club', label: club.name, sublabel: `${club.city}, ${STATE_NAMES[club.state] || club.state}`, href: `/clubs/${club.id}`, icon: '🏛️' })
      }
    })

    const cityMap: Record<string, boolean> = {}
    clubs.forEach(c => { cityMap[c.city] = true })
    Object.keys(cityMap).forEach(city => {
      if (city.toLowerCase().includes(q)) {
        const club = clubs.find(c => c.city === city)
        if (club) {
          results.push({ type: 'city', label: city, sublabel: STATE_NAMES[club.state] || club.state, href: `/states/${club.state.toLowerCase()}/${encodeURIComponent(city)}`, icon: '📍' })
          results.push({ type: 'near', label: `Near ${city}`, sublabel: `Clubs within 50 miles`, href: `/strip-clubs-near/${city.toLowerCase().replace(/\s+/g, '-')}-${club.state.toLowerCase()}`, icon: '📡' })
        }
      }
    })

    Object.entries(STATE_NAMES).forEach(([code, name]) => {
      if (name.toLowerCase().includes(q) || code.toLowerCase().includes(q)) {
        if (clubs.some(c => c.state === code)) {
          results.push({ type: 'state', label: name, sublabel: 'View all clubs', href: `/states/${code.toLowerCase()}`, icon: '🗺️' })
        }
      }
    })

    setSuggestions(results.slice(0, 8))
    setShowSuggestions(results.length > 0)
  }

  function handleSuggestionClick(href: string) {
    setShowSuggestions(false)
    window.location.href = href
  }

  const chips = [
    { key: 'all', label: 'All' },
    { key: 'featured', label: '⭐ Featured' },
    { key: 'full_nude', label: '🐱 Full nude' },
    { key: 'topless', label: '🍒 Topless' },
    { key: 'bikini', label: '👙 Bikini' },
    { key: 'full_bar', label: '🍾 Full bar' },
    { key: 'byob', label: '🍺 BYOB' },
    { key: 'cafe', label: '🧋 Cafe' },
    { key: 'none', label: '❌ No bar' },
  ]

  const filtered = clubs.filter(c => {
    const matchesSearch = search === '' ||
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.city.toLowerCase().includes(search.toLowerCase()) ||
      c.state.toLowerCase().includes(search.toLowerCase())
    const matchesFilter =
      filter === 'all' ? true :
      filter === 'full_nude' ? c.nude_level === 'full_nude' :
      filter === 'topless' ? c.nude_level === 'topless' :
      filter === 'bikini' ? c.nude_level === 'bikini' :
      filter === 'full_bar' ? c.bar_type === 'full_bar' :
      filter === 'byob' ? c.bar_type === 'byob' :
      filter === 'cafe' ? c.bar_type === 'cafe' :
      filter === 'none' ? c.bar_type === 'none' :
      filter === 'featured' ? c.is_featured : true
    return matchesSearch && matchesFilter
  }).sort((a, b) => (clubScores.current[b.id] || 0) - (clubScores.current[a.id] || 0))

  return (
    <div style={{ background: '#0D0F1E', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', paddingBottom: 80 }}>

      <div style={{ background: '#0D0F1E', borderBottom: '1px solid #1e2140', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <img src="/logo-pins.png" alt="TittyMaps" onClick={() => window.location.href = '/'} style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', position: 'absolute', left: 16, cursor: 'pointer' }} />
        <img src="/logo-text.png" alt="TittyMaps.com" style={{ height: 60, objectFit: 'contain' }} />
        <ProfileButton />
      </div>

      <div style={{ padding: '12px 16px 0', position: 'relative' }} ref={searchRef}>
        <div style={{ position: 'relative' }}>
          <input
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            onKeyDown={e => { if (e.key === 'Enter') { setShowSuggestions(false); (e.target as HTMLInputElement).blur() } }}
            placeholder="Search clubs, cities, or states..."
            style={{ width: '100%', background: '#131629', border: '2px solid #FF2D78', borderRadius: showSuggestions ? '10px 10px 0 0' : 10, padding: '11px 14px', color: 'white', fontSize: 16, boxSizing: 'border-box' }}
          />
          {search.length > 0 && (
            <button onClick={() => { handleSearchChange(''); setShowSuggestions(false) }}
              style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#8890c0', fontSize: 16, cursor: 'pointer' }}>
              ✕
            </button>
          )}
        </div>
        {showSuggestions && (
          <div style={{ position: 'absolute', top: '100%', left: 16, right: 16, background: '#131629', border: '1px solid #1e2140', borderTop: 'none', borderRadius: '0 0 10px 10px', zIndex: 50, overflow: 'hidden' }}>
            {suggestions.map((s, i) => (
              <div key={i} onClick={() => handleSuggestionClick(s.href)}
                style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', borderTop: i > 0 ? '1px solid #1e2140' : 'none' }}
                onMouseEnter={e => (e.currentTarget.style.background = '#1a1d35')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <span style={{ fontSize: 16 }}>{s.icon}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ color: 'white', fontSize: 13, fontWeight: 500 }}>{s.label}</div>
                  <div style={{ color: '#8890c0', fontSize: 11 }}>{s.sublabel}</div>
                </div>
                <span style={{ color: '#3a3d60', fontSize: 10, textTransform: 'uppercase', letterSpacing: 1 }}>{s.type}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ padding: '10px 12px', display: 'flex', gap: 8, overflowX: 'auto' }}>
        {chips.map(c => (
          <button key={c.key} onClick={() => setFilter(c.key)}
            style={{
              borderRadius: 20, padding: '5px 14px', fontSize: 12, whiteSpace: 'nowrap',
              border: '1px solid', cursor: 'pointer', flexShrink: 0,
              background: filter === c.key ? (c.key === 'featured' ? '#FFD700' : '#FF2D78') : 'transparent',
              borderColor: filter === c.key ? (c.key === 'featured' ? '#FFD700' : '#FF2D78') : '#3a3d60',
              color: filter === c.key ? (c.key === 'featured' ? '#0D0F1E' : 'white') : '#8890c0',
            }}>
            {c.label}
          </button>
        ))}
      </div>

      <div style={{ color: '#8890c0', fontSize: 12, padding: '4px 16px 8px', minHeight: 16 }}>
        {loading ? '\u00A0' : `${filtered.length} ${filtered.length === 1 ? 'club' : 'clubs'} found`}
      </div>

      <div style={{ padding: '0 16px' }}>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }} className="clubs-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ borderRadius: 12, aspectRatio: '5/3', background: '#131629', border: '1px solid #1e2140' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: 32, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>🔍</div>
            <div style={{ color: '#8890c0', fontSize: 14 }}>No clubs found</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }} className="clubs-grid">
            {filtered.map((club, index) => (
              <div key={club.id}
                onClick={() => window.location.href = `/clubs/${club.id}`}
                style={{
                  borderRadius: 12, overflow: 'hidden', cursor: 'pointer',
                  position: 'relative', aspectRatio: '5/3',
                  background: '#131629',
                  border: `1px solid ${club.is_featured ? '#FFD700' : clubsWithDancers.current.has(club.id) ? '#FF2D78' : '#1e2140'}`
                }}>
                {club.photo_url
                  ? <img
                      src={`${club.photo_url}?width=250&quality=70`}
                      alt={club.name}
                      loading={index < 6 ? 'eager' : 'lazy'}
                      width={250}
                      height={150}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, background: club.is_featured ? '#1a1200' : '#131629' }}>
                      {club.is_featured ? '🌟' : '💜'}
                    </div>
                }
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.9))', padding: '20px 10px 10px' }}>
                  <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{club.name}</div>
                  <div style={{ color: '#8890c0', fontSize: 10, marginBottom: 5 }}>{club.city}, {STATE_NAMES[club.state] || club.state}</div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {club.is_featured && <span style={{ background: '#3d3000', color: '#FFD700', border: '1px solid #FFD700', borderRadius: 20, padding: '1px 6px', fontSize: 9 }}>★ Featured</span>}
                    {clubsWithDancers.current.has(club.id) && <span style={{ background: '#3d1a2e', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 20, padding: '1px 6px', fontSize: 9 }}>💃</span>}
                    <span style={{ background: 'rgba(255,45,120,0.2)', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 20, padding: '1px 6px', fontSize: 9 }}>
                      {club.nude_level === 'full_nude' ? '🐱' : club.nude_level === 'bikini' ? '👙' : '🍒'}
                    </span>
                    <span style={{ background: club.bar_type === 'none' ? 'rgba(255,68,68,0.2)' : 'rgba(26,42,61,0.8)', color: club.bar_type === 'none' ? '#ff6b6b' : '#7ab8ff', border: `1px solid ${club.bar_type === 'none' ? '#ff4444' : '#3a7acd'}`, borderRadius: 20, padding: '1px 6px', fontSize: 9 }}>
                      {club.bar_type === 'full_bar' ? '🍾' : club.bar_type === 'cafe' ? '🧋' : club.bar_type === 'byob' ? '🍺' : '❌'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

        {!loading && (
        <div style={{ padding: '16px 16px 0' }}>
          <TwitterBanner />
        </div>
        )}
      <ScrollToTop />

    </div>
  )
}
