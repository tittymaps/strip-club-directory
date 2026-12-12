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

function TwitterBanner({ message }: { message: string }) {
  return (
    <a href="https://x.com/TittyMaps" target="_blank" rel="noopener noreferrer"
      style={{ display: 'flex', alignItems: 'center', gap: 14, background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: '14px 16px', textDecoration: 'none' }}>
      <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ color: 'white', fontSize: 14, fontWeight: 600, marginBottom: 2 }}>Stay in the loop</div>
        <div style={{ color: '#8890c0', fontSize: 12 }}>{message} <span style={{ color: '#FF2D78', fontWeight: 600 }}>@TittyMaps</span></div>
      </div>
      <div style={{ background: '#000', color: 'white', fontSize: 12, fontWeight: 600, padding: '7px 14px', borderRadius: 20, flexShrink: 0 }}>Follow</div>
    </a>
  )
}

export default function Dancers() {
  const [dancers, setDancers] = useState<any[]>([])
  const [clubs, setClubs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [suggestions, setSuggestions] = useState<{ label: string, type: string }[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [filtered, setFiltered] = useState<any[]>([])
  const searchRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchDancers()
    fetchClubs()
  }, [])

  useEffect(() => {
    if (search === '') {
      setFiltered(dancers)
      setSuggestions([])
      return
    }
    buildSuggestions(search)
    filterDancers(search)
  }, [search, dancers, clubs])

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  async function fetchDancers() {
    const { data } = await supabase
      .from('dancers')
      .select('*')
      .order('is_featured', { ascending: false })
    setDancers(data || [])
    setFiltered(data || [])
    setLoading(false)
  }

  async function fetchClubs() {
    const { data } = await supabase.from('clubs').select('id, name, city, state')
    setClubs(data || [])
  }

  function buildSuggestions(query: string) {
    const q = query.toLowerCase()
    const results: { label: string, type: string }[] = []
    const seen = new Set<string>()

    dancers.forEach(d => {
      if (d.stage_name.toLowerCase().includes(q)) {
        const key = `name:${d.stage_name}`
        if (!seen.has(key)) { seen.add(key); results.push({ label: d.stage_name, type: 'dancer' }) }
      }
    })

    clubs.forEach(c => {
      if (c.name.toLowerCase().includes(q)) {
        const dancersAtClub = dancers.filter(d => d.club_ids?.includes(c.id))
        if (dancersAtClub.length > 0) {
          const key = `club:${c.name}`
          if (!seen.has(key)) { seen.add(key); results.push({ label: c.name, type: 'club' }) }
        }
      }
      if (c.city.toLowerCase().includes(q)) {
        const key = `city:${c.city}`
        if (!seen.has(key)) { seen.add(key); results.push({ label: c.city, type: 'city' }) }
      }
      const stateName = STATE_NAMES[c.state] || c.state
      if (c.state.toLowerCase().includes(q) || stateName.toLowerCase().includes(q)) {
        const key = `state:${c.state}`
        if (!seen.has(key)) { seen.add(key); results.push({ label: stateName, type: 'state' }) }
      }
    })

    setSuggestions(results.slice(0, 8))
  }

  function filterDancers(query: string) {
    const q = query.toLowerCase()
    const clubMatches = clubs
      .filter(c => {
        const stateName = (STATE_NAMES[c.state] || c.state).toLowerCase()
        return c.name.toLowerCase().includes(q) ||
          c.city.toLowerCase().includes(q) ||
          c.state.toLowerCase().includes(q) ||
          stateName.includes(q)
      })
      .map(c => c.id)

    const result = dancers.filter(d =>
      d.stage_name.toLowerCase().includes(q) ||
      d.club_ids?.some((id: string) => clubMatches.includes(id))
    )
    setFiltered(result)
  }

  function handleSuggestionClick(suggestion: { label: string, type: string }) {
    setSearch(suggestion.label)
    setShowSuggestions(false)
  }

  function typeLabel(type: string) {
    if (type === 'dancer') return '💃'
    if (type === 'club') return '🏛️'
    if (type === 'city') return '📍'
    if (type === 'state') return '🗺️'
    return ''
  }

  return (
    <div style={{ background: '#0D0F1E', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', paddingBottom: 80 }}>

      <div style={{ background: '#0D0F1E', borderBottom: '1px solid #1e2140', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <a href="/become-a-dancer"
          style={{ position: 'absolute', left: 16, background: '#FF2D78', color: 'white', borderRadius: 20, padding: '5px 12px', fontSize: 12, textDecoration: 'none', fontWeight: 600 }}>
          + Get Listed
        </a>
        <img src="/logo-text.png" alt="TittyMaps.com" style={{ height: 60, objectFit: 'contain' }} />
        <ProfileButton />
      </div>

      <a href="/become-a-dancer" style={{ display: 'flex', alignItems: 'center', gap: 14, background: 'linear-gradient(135deg, #1a0d2e, #0d1a2e)', borderBottom: '1px solid #FF2D78', padding: '14px 20px', textDecoration: 'none' }}>
        <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#FF2D78', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>💃</div>
        <div style={{ flex: 1 }}>
          <div style={{ color: 'white', fontSize: 14, fontWeight: 700, marginBottom: 2 }}>Are you a dancer or barista?</div>
          <div style={{ color: '#8890c0', fontSize: 12 }}>Get your profile listed free — drive fans to your Fansly</div>
        </div>
        <div style={{ background: '#FF2D78', color: 'white', fontSize: 12, fontWeight: 700, padding: '7px 14px', borderRadius: 20, flexShrink: 0 }}>Get Featured →</div>
      </a>

      <div style={{ padding: '16px 16px 8px' }}>
        <div style={{ color: '#8890c0', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>🔍 Search dancers by name, club, city or state</div>
        <div ref={searchRef} style={{ position: 'relative' }}>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setShowSuggestions(true) }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={e => { if (e.key === 'Enter') { setShowSuggestions(false); (e.target as HTMLInputElement).blur() } }}
            placeholder="Search dancers by name, club, city, state..."
            style={{ width: '100%', background: '#131629', border: '2px solid #FF2D78', borderRadius: 10, padding: '13px 14px', color: 'white', fontSize: 16, boxSizing: 'border-box' }}
          />
          {search.length > 0 && (
            <button onClick={() => { setSearch(''); setShowSuggestions(false) }}
              style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'transparent', border: 'none', color: '#8890c0', fontSize: 16, cursor: 'pointer' }}>
              ✕
            </button>
          )}
          {showSuggestions && suggestions.length > 0 && (
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: '#131629', border: '1px solid #1e2140', borderRadius: 10, marginTop: 4, zIndex: 100, overflow: 'hidden' }}>
              {suggestions.map((s, i) => (
                <div key={i} onClick={() => handleSuggestionClick(s)}
                  style={{ padding: '10px 14px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, borderBottom: i < suggestions.length - 1 ? '1px solid #1e2140' : 'none' }}
                  onMouseEnter={e => (e.currentTarget.style.background = '#1a1d35')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <span style={{ fontSize: 16 }}>{typeLabel(s.type)}</span>
                  <div>
                    <div style={{ color: 'white', fontSize: 13 }}>{s.label}</div>
                    <div style={{ color: '#8890c0', fontSize: 11, textTransform: 'capitalize' }}>{s.type}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ padding: '0 16px' }}>
        <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1 }}>
          Dancers & Baristas {search ? `— ${filtered.length} results` : ''}
        </div>

        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }} className="dancers-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} style={{ borderRadius: 12, aspectRatio: '3/4', background: '#131629', border: '1px solid #1e2140' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: 32, textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>💃</div>
            <div style={{ color: '#8890c0', fontSize: 14 }}>No dancers found</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10 }} className="dancers-grid">
            {filtered.map(dancer => {
              const photo = dancer.photo_urls?.[0] || dancer.photo_url
              return (
                <div key={dancer.id}
                  onClick={() => window.location.href = `/dancers/${dancer.id}`}
                  style={{ borderRadius: 12, overflow: 'hidden', cursor: 'pointer', position: 'relative', aspectRatio: '3/4', background: '#131629', border: `1px solid ${dancer.is_featured ? '#FFD700' : '#1e2140'}` }}>
                  {photo
                    ? <img src={`${photo}?width=250&quality=70`} alt={dancer.stage_name} width={250} height={333} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>💃</div>
                  }
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.85))', padding: '24px 12px 12px' }}>
                    <div style={{ color: 'white', fontSize: 15, fontWeight: 600 }}>{dancer.stage_name}</div>
                    {dancer.is_featured && <div style={{ color: '#FFD700', fontSize: 10 }}>★ Featured</div>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {!loading && (
        <div style={{ padding: '16px 16px 0' }}>
          <TwitterBanner message="Follow us for new clubs, dancers and updates —" />
        </div>
      )}
      <ScrollToTop />
    </div>
  )
}
