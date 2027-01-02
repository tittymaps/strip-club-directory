'use client'
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://ssruvoxuwlksmbmubcfv.supabase.co',
  'sb_publishable_HpBo6b0DnC-J1B9LL0u26Q_wkkAIAEl'
)

const FANSLY_REF = 'tittymaps'
const FANSLY_SIGNUP = `https://fansly.com/application/form?r=${FANSLY_REF}`
const TWITTER_DM = 'https://x.com/messages/compose?recipient_id=TittyMaps'

// Paste the link to Fansly's "move from OnlyFans" video/guide here.
// While this is empty, the "Watch the guide" button is hidden.
const TRANSFER_GUIDE_URL = 'https://creatorhub.fansly.com/moving-from-of-to-fansly/'

const COMPARISON_ROWS: { feature: string, of: string, fansly: string }[] = [
  { feature: 'Built-in discovery (FYP)', of: '❌ No', fansly: '✅ Yes' },
  { feature: 'Free + paid content', of: '❌ Separate pages required', fansly: '✅ One page, full control' },
  { feature: 'Chargeback protection', of: '❌ No', fansly: '✅ Yes' },
  { feature: 'Content organization', of: '❌ Feed-based', fansly: '✅ Walls & highlights' },
  { feature: 'Buyer retargeting', of: '❌ Limited', fansly: '✅ Lists, mass DMs, targeted offers' },
  { feature: 'Promotion', of: '❌ External only', fansly: '✅ External + internal (FYP)' },
  { feature: 'Support + compliance', of: '❌ Limited assistance', fansly: '✅ Real support team + human moderation' },
  { feature: 'Creator awards', of: '—', fansly: '✅ 3x Creator Platform of the Year' },
]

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

// Fire-and-forget event logging. Never blocks or breaks the page if it fails.
function track(event: string, detail?: string) {
  try {
    supabase
      .from('events')
      .insert({ event, detail: detail || null, page: 'become-a-dancer' })
      .then(() => {}, () => {})
  } catch {}
}

function TwitterDMButton() {
  return (
    <a href={TWITTER_DM} target="_blank" rel="noopener noreferrer"
      onClick={() => track('dm_click')}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, background: '#000', color: 'white', borderRadius: 12, padding: '13px', fontSize: 15, fontWeight: 700, textDecoration: 'none', width: '100%', boxSizing: 'border-box' }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="white"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L1.254 2.25H8.08l4.259 5.631 5.905-5.631zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
      DM us on X @TittyMaps
    </a>
  )
}

function FanslyApplyLink({ location, style, children }: { location: string, style: React.CSSProperties, children: React.ReactNode }) {
  return (
    <a href={FANSLY_SIGNUP} target="_blank" rel="noopener noreferrer"
      onClick={() => track('fansly_apply_click', location)}
      style={style}>
      {children}
    </a>
  )
}

export default function BecomeADancer() {
  const [clubs, setClubs] = useState<any[]>([])
  const [clubSearch, setClubSearch] = useState('')
  const [selectedClubs, setSelectedClubs] = useState<string[]>([])
  const [stageName, setStageName] = useState('')
  const [fanslyUsername, setFanslyUsername] = useState('')
  const [contactHandle, setContactHandle] = useState('')
  const [photos, setPhotos] = useState<File[]>([])
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [totalDancers, setTotalDancers] = useState(0)
  const [showSticky, setShowSticky] = useState(false)
  const formRef = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)

  useEffect(() => {
    fetchClubs()
    fetchDancerCount()
    track('page_view')
  }, [])

  // Show the sticky "Get Listed Free" button only once the form has scrolled out of view
  useEffect(() => {
    if (submitted || !formRef.current) return
    const observer = new IntersectionObserver(
      ([entry]) => setShowSticky(!entry.isIntersecting),
      { threshold: 0 }
    )
    observer.observe(formRef.current)
    return () => observer.disconnect()
  }, [submitted])

  async function fetchClubs() {
    const { data } = await supabase.from('clubs').select('id, name, city, state').order('name')
    setClubs(data || [])
  }

  async function fetchDancerCount() {
    const { count } = await supabase.from('dancers').select('*', { count: 'exact', head: true })
    setTotalDancers(count || 0)
  }

  function markStarted() {
    if (!startedRef.current) {
      startedRef.current = true
      track('form_start')
    }
  }

  function scrollToForm(source: string) {
    track('scroll_to_form_click', source)
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function toggleClub(name: string) {
    setSelectedClubs(prev => {
      if (prev.includes(name)) return prev.filter(c => c !== name)
      if (prev.length >= 3) return prev
      return [...prev, name]
    })
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || [])
    const remaining = 3 - photos.length
    const newFiles = files.slice(0, remaining)
    setPhotos(prev => [...prev, ...newFiles])
    setPhotoPreviews(prev => [...prev, ...newFiles.map(f => URL.createObjectURL(f))])
  }

  function removePhoto(index: number) {
    setPhotos(prev => prev.filter((_, i) => i !== index))
    setPhotoPreviews(prev => prev.filter((_, i) => i !== index))
  }

  async function handleSubmit() {
    if (!stageName.trim()) {
      setError('Please enter your stage name.')
      return
    }
    setLoading(true)
    setError('')

    const uploadedUrls: string[] = []
    for (const photo of photos) {
      const fileExt = photo.name.split('.').pop()
      const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`
      const { error: uploadError } = await supabase.storage
        .from('dancer-photos')
        .upload(fileName, photo)
      if (uploadError) {
        setError('Photo upload failed. Please try again.')
        setLoading(false)
        return
      }
      const { data: urlData } = supabase.storage.from('dancer-photos').getPublicUrl(fileName)
      uploadedUrls.push(urlData.publicUrl)
    }

    const payload: any = {
      stage_name: stageName.trim(),
      fansly_url: fanslyUsername.trim() || null,
      club_names: selectedClubs.length > 0 ? selectedClubs : null,
      email: null,
      photo_url: uploadedUrls[0] || null,
      photo_urls: uploadedUrls.length > 0 ? uploadedUrls : null,
    }
    if (contactHandle.trim()) payload.contact_handle = contactHandle.trim()

    const { error: dbError } = await supabase.from('dancer_applications').insert(payload)

    if (!dbError) {
      await fetch('/api/notify-application', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage_name: stageName.trim(),
          fansly_url: fanslyUsername.trim() || 'None yet',
          email: 'No email provided',
          contact_handle: contactHandle.trim() || 'None',
          club_names: selectedClubs,
        })
      })
    }

    setLoading(false)
    if (dbError) {
      setError('Something went wrong. Please try again.')
    } else {
      track('submit_success', fanslyUsername.trim() ? 'with_fansly' : 'no_fansly')
      setSubmitted(true)
    }
  }

  const filteredClubs = clubs.filter(c => {
    const q = clubSearch.toLowerCase()
    const stateName = STATE_NAMES[c.state] || c.state
    return (
      c.name.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.state.toLowerCase().includes(q) ||
      stateName.toLowerCase().includes(q)
    )
  })

  const inputStyle: React.CSSProperties = {
    width: '100%', background: '#0D0F1E', border: '1px solid #2a2d50', borderRadius: 10,
    padding: '13px 14px', color: 'white', fontSize: 16, boxSizing: 'border-box'
  }

  if (submitted) return (
    <div style={{ background: '#0D0F1E', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, fontFamily: 'sans-serif' }}>
      <div style={{ fontSize: 56, marginBottom: 16 }}>💃</div>
      <h2 style={{ color: 'white', fontSize: 22, fontWeight: 700, marginBottom: 8, textAlign: 'center' }}>You are on the list!</h2>
      <p style={{ color: '#8890c0', fontSize: 14, textAlign: 'center', maxWidth: 300, marginBottom: 16 }}>
        We will review your application and get your profile live soon.
      </p>
      <div style={{ background: '#1a0d2e', border: '2px solid #FFD700', borderRadius: 14, padding: '20px', maxWidth: 360, width: '100%', marginBottom: 20, textAlign: 'center' }}>
        <div style={{ color: '#FFD700', fontSize: 14, fontWeight: 700, marginBottom: 8 }}>⭐ Want the Featured badge?</div>
        <div style={{ color: '#ccc', fontSize: 13, lineHeight: 1.6, marginBottom: 14 }}>
          {fanslyUsername.trim()
            ? <>Apply as a Fansly creator through our link to unlock top placement, a gold badge, and a direct link to your Fansly. Free — we earn from Fansly&apos;s cut, never yours. Already have a Fansly? DM us below and we&apos;ll check if you qualify.</>
            : <>Apply as a Fansly creator through our link, then DM us your Fansly link and we&apos;ll switch on your gold badge, top placement and a direct Fansly button. Free — we earn from Fansly&apos;s cut, never yours.</>}
        </div>
        <FanslyApplyLink location="success_screen"
          style={{ display: 'block', background: '#FF2D78', color: 'white', borderRadius: 10, padding: '12px', fontSize: 14, fontWeight: 700, textDecoration: 'none', textAlign: 'center' }}>
          Apply as Fansly creator →
        </FanslyApplyLink>
      </div>
      <div style={{ width: '100%', maxWidth: 360, marginBottom: 16 }}>
        <TwitterDMButton />
      </div>
      <button onClick={() => window.location.href = '/'} style={{ background: 'transparent', border: 'none', color: '#8890c0', fontSize: 13, cursor: 'pointer' }}>
        Back to map
      </button>
    </div>
  )

  return (
    <div style={{ background: '#0D0F1E', minHeight: '100vh', color: 'white', fontFamily: 'sans-serif', paddingBottom: 60 }}>

      <div style={{ background: '#0D0F1E', borderBottom: '1px solid #1e2140', padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <button onClick={() => window.location.href = '/'} style={{ position: 'absolute', left: 16, background: 'transparent', border: '1px solid #3a3d60', borderRadius: 20, color: '#8890c0', padding: '5px 12px', fontSize: 12, cursor: 'pointer' }}>Back</button>
        <img src="/logo-text.png" alt="TittyMaps.com" style={{ height: 60, objectFit: 'contain' }} />
      </div>

      {/* SECTION 1 — Hook + Form */}
      <div ref={formRef} style={{ padding: '32px 20px 28px', borderBottom: '1px solid #1e2140' }}>
        <div style={{ fontSize: 44, textAlign: 'center', marginBottom: 14 }}>💃</div>
        <h1 style={{ color: 'white', fontSize: 26, fontWeight: 700, margin: '0 0 10px', textAlign: 'center', lineHeight: 1.2 }}>
          Get your profile on TittyMaps
        </h1>
        <p style={{ color: '#8890c0', fontSize: 15, textAlign: 'center', margin: '0 auto 20px', maxWidth: 320, lineHeight: 1.6 }}>
          Free to list. Reach club-goers in your city who are actively looking for performers like you.
        </p>

        {totalDancers > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: '#131629', border: '1px solid #1e2140', borderRadius: 20, padding: '6px 16px', marginBottom: 28 }}>
            <span style={{ fontSize: 14 }}>💃</span>
            <span style={{ color: '#8890c0', fontSize: 13 }}>Join <strong style={{ color: 'white' }}>{totalDancers}+ performers</strong> already listed</span>
          </div>
        )}

        {/* Photos */}
        <div style={{ background: '#131629', borderRadius: 14, border: '1px solid #1e2140', padding: '16px', marginBottom: 12 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>📷 Photos <span style={{ color: '#8890c0', fontWeight: 400, fontSize: 11 }}>(optional, up to 3)</span></div>
          <div style={{ color: '#555', fontSize: 11, marginBottom: 12 }}>First photo becomes your profile picture.</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {photoPreviews.map((preview, i) => (
              <div key={i} style={{ position: 'relative', width: 80, height: 80, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                <img src={preview} alt={`photo ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                <button onClick={() => removePhoto(i)}
                  style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: '50%', color: 'white', width: 20, height: 20, fontSize: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  x
                </button>
                {i === 0 && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(255,45,120,0.85)', color: 'white', fontSize: 9, textAlign: 'center', padding: '2px 0' }}>Profile pic</div>}
              </div>
            ))}
            {photos.length < 3 && (
              <label style={{ width: 80, height: 80, borderRadius: 10, background: '#0D0F1E', border: '2px dashed #FF2D78', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, flexDirection: 'column', gap: 4 }}>
                <span style={{ fontSize: 24 }}>📷</span>
                <span style={{ color: '#FF2D78', fontSize: 9, fontWeight: 600 }}>Add photo</span>
                <input type="file" accept="image/*" multiple onChange={handlePhotoChange} onClick={markStarted} style={{ display: 'none' }} />
              </label>
            )}
          </div>
        </div>

        {/* Stage name */}
        <div style={{ background: '#131629', borderRadius: 14, border: '1px solid #1e2140', padding: '16px', marginBottom: 12 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>💃 Stage name <span style={{ color: '#FF2D78', fontSize: 11 }}>*</span></div>
          <input value={stageName} onChange={e => setStageName(e.target.value)} onFocus={markStarted} placeholder="Your stage name" style={inputStyle} />
        </div>

        {/* Fansly link */}
        <div style={{ background: '#131629', borderRadius: 14, border: '1px solid #1e2140', padding: '16px', marginBottom: 12 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>🔗 Fansly profile link <span style={{ color: '#555', fontSize: 11, fontWeight: 400 }}>optional</span></div>
          <input value={fanslyUsername} onChange={e => setFanslyUsername(e.target.value)} onFocus={markStarted} placeholder="https://fansly.com/yourname" style={inputStyle} />
          <div style={{ color: '#8890c0', fontSize: 12, marginTop: 10, lineHeight: 1.5 }}>
            No Fansly yet?{' '}
            <FanslyApplyLink location="form_no_fansly" style={{ color: '#FF2D78', fontWeight: 600, textDecoration: 'underline' }}>
              Apply through our link →
            </FanslyApplyLink>
            {' '}It unlocks the Featured badge.
          </div>
        </div>

        {/* Contact handle */}
        <div style={{ background: '#131629', borderRadius: 14, border: '1px solid #1e2140', padding: '16px', marginBottom: 12 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>📩 Instagram or X handle <span style={{ color: '#555', fontSize: 11, fontWeight: 400 }}>optional</span></div>
          <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 8 }}>So we can message you about your listing. We may tag you when we announce it on X.</div>
          <input value={contactHandle} onChange={e => setContactHandle(e.target.value)} onFocus={markStarted} placeholder="@yourhandle" style={inputStyle} />
        </div>

        {/* Clubs */}
        <div style={{ background: '#131629', borderRadius: 14, border: '1px solid #1e2140', padding: '16px', marginBottom: 20 }}>
          <div style={{ color: 'white', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>🏛️ Where do you perform? <span style={{ color: '#555', fontSize: 11, fontWeight: 400 }}>optional, up to 3</span></div>
          <div style={{ color: '#8890c0', fontSize: 11, marginBottom: 10 }}>Search by club name, city or state</div>
          <input value={clubSearch} onChange={e => setClubSearch(e.target.value)} onFocus={markStarted} placeholder="Search by club, city, or state..."
            style={{ ...inputStyle, padding: '10px 14px', marginBottom: 10 }} />
          {selectedClubs.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {selectedClubs.map(name => (
                <span key={name} onClick={() => toggleClub(name)} style={{ background: '#3d1a2e', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 20, padding: '3px 10px', fontSize: 11, cursor: 'pointer' }}>
                  {name} ✕
                </span>
              ))}
            </div>
          )}
          {clubSearch.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
              {filteredClubs.length === 0
                ? <div style={{ color: '#8890c0', fontSize: 13, padding: '12px 0', textAlign: 'center' }}>No clubs found</div>
                : filteredClubs.map(club => {
                  const selected = selectedClubs.includes(club.name)
                  return (
                    <div key={club.id} onClick={() => toggleClub(club.name)}
                      style={{ background: selected ? '#1a0d2e' : '#0D0F1E', border: `1px solid ${selected ? '#FF2D78' : '#2a2d50'}`, borderRadius: 10, padding: '10px 14px', cursor: selectedClubs.length >= 3 && !selected ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: selectedClubs.length >= 3 && !selected ? 0.4 : 1 }}>
                      <div>
                        <div style={{ color: 'white', fontSize: 13 }}>{club.name}</div>
                        <div style={{ color: '#8890c0', fontSize: 11 }}>{club.city}, {club.state} — {STATE_NAMES[club.state] || club.state}</div>
                      </div>
                      {selected && <span style={{ color: '#FF2D78', fontSize: 18 }}>✓</span>}
                    </div>
                  )
                })}
            </div>
          )}
        </div>

        {error && (
          <div style={{ background: '#2e1a1a', border: '1px solid #ff4444', borderRadius: 10, padding: '12px 14px', color: '#ff4444', fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <button onClick={handleSubmit} disabled={loading}
          style={{ width: '100%', background: loading ? '#333' : 'linear-gradient(135deg, #FF2D78, #cc0055)', color: 'white', border: 'none', borderRadius: 12, padding: '16px', fontSize: 16, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', boxShadow: loading ? 'none' : '0 4px 20px rgba(255,45,120,0.4)', marginBottom: 12 }}>
          {loading ? 'Submitting...' : '💃 Get Listed Free'}
        </button>

        <div style={{ color: '#555', fontSize: 11, textAlign: 'center', marginBottom: 16 }}>
          Free forever. Takes under a minute. 18+ only.
        </div>

        {/* Privacy */}
        <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: '14px 16px' }}>
          <div style={{ color: 'white', fontSize: 12, fontWeight: 700, marginBottom: 8 }}>🔒 Your privacy</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ color: '#8890c0', fontSize: 12, lineHeight: 1.5 }}>✓ Stage name only — we never ask for your real name or ID</div>
            <div style={{ color: '#8890c0', fontSize: 12, lineHeight: 1.5 }}>✓ Your handle is only used to contact you, or to tag you if we announce your listing on X</div>
            <div style={{ color: '#8890c0', fontSize: 12, lineHeight: 1.5 }}>✓ Want your profile removed? Just DM us and we&apos;ll take it down</div>
          </div>
        </div>
      </div>

      {/* SECTION 2 — Featured upsell */}
      <div style={{ padding: '32px 20px 28px', borderBottom: '1px solid #1e2140' }}>
        <div style={{ textAlign: 'center', marginBottom: 16 }}>
          <span style={{ background: '#3d3000', color: '#FFD700', border: '1px solid #FFD700', borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 700 }}>⭐ Featured Badge</span>
        </div>
        <h2 style={{ color: 'white', fontSize: 20, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>Want to stand out? Get Featured</h2>
        <p style={{ color: '#8890c0', fontSize: 14, textAlign: 'center', margin: '0 auto 22px', maxWidth: 320, lineHeight: 1.6 }}>
          Getting Listed is free. Getting Featured is free too! You get top placement and a direct link to your Fansly.
        </p>

        {/* Example card */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ color: '#8890c0', fontSize: 11, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Example of a Featured profile</div>
          <div style={{ width: 150, margin: '0 auto', aspectRatio: '3/4', borderRadius: 12, overflow: 'hidden', position: 'relative', background: '#131629', border: '1px solid #FFD700' }}>
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48 }}>💃</div>
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent, rgba(0,0,0,0.9))', padding: '24px 10px 10px', textAlign: 'left' }}>
              <div style={{ color: 'white', fontSize: 14, fontWeight: 600 }}>Your Stage Name</div>
              <div style={{ color: '#FFD700', fontSize: 10, marginBottom: 6 }}>★ Featured</div>
              <div style={{ background: '#FF2D78', color: 'white', fontSize: 10, fontWeight: 700, borderRadius: 14, padding: '4px 8px', textAlign: 'center' }}>💜 View on Fansly</div>
            </div>
          </div>
          <p style={{ color: '#8890c0', fontSize: 13, textAlign: 'center', margin: '14px auto 0', maxWidth: 320, lineHeight: 1.6 }}>
            Visitors who find you on TittyMaps get a button straight to your Fansly page.
          </p>
        </div>

        {/* 3 steps */}
        <div style={{ background: '#1a0d2e', border: '2px solid #FF2D78', borderRadius: 14, padding: '20px', marginBottom: 20 }}>
          <div style={{ color: '#FF2D78', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 14 }}>How to unlock Featured</div>

          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#FF2D78', color: 'white', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>1</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: 'white', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Apply as a Fansly creator through our link</div>
              <div style={{ color: '#8890c0', fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>
                Free to apply. Fansly takes their standard cut and shares a portion with us. Your earnings are never touched.
              </div>
              <FanslyApplyLink location="featured_step1"
                style={{ display: 'block', background: '#FF2D78', color: 'white', borderRadius: 10, padding: '13px', fontSize: 14, fontWeight: 700, textDecoration: 'none', textAlign: 'center', boxShadow: '0 4px 20px rgba(255,45,120,0.4)' }}>
                👆 Apply as Fansly creator
              </FanslyApplyLink>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#FF2D78', color: 'white', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>2</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: 'white', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>Send us your Fansly link</div>
              <div style={{ color: '#8890c0', fontSize: 13, lineHeight: 1.5 }}>
                Add it in the form above,{' '}
                <span onClick={() => scrollToForm('featured_step2')} style={{ color: '#FF2D78', textDecoration: 'underline', cursor: 'pointer' }}>jump to the form</span>
                , or DM it to us on X if you already submitted.
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#FFD700', color: '#0D0F1E', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>3</div>
            <div style={{ flex: 1 }}>
              <div style={{ color: 'white', fontSize: 14, fontWeight: 700, marginBottom: 4 }}>We switch on your Featured badge</div>
              <div style={{ color: '#8890c0', fontSize: 13, lineHeight: 1.5 }}>
                Gold badge, top placement and a direct link to your Fansly.
              </div>
            </div>
          </div>

          <div style={{ borderTop: '1px solid #2a2d50', marginTop: 16, paddingTop: 12, color: '#8890c0', fontSize: 12, lineHeight: 1.5 }}>
            Already have a Fansly account? DM us on X and we&apos;ll check whether you qualify.
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            { icon: '🔝', title: 'Always at the top', desc: 'Your profile shows first on every club page and dancer list in your city' },
            { icon: '⭐', title: 'Gold Featured badge', desc: 'Instantly recognizable — signals you are a verified top performer' },
            { icon: '🔗', title: 'Direct Fansly link', desc: 'Every visitor gets a clickable link straight to your Fansly page' },
            { icon: '💰', title: 'We are incentivized to promote you', desc: 'We earn from Fansly\'s standard cut — never from your earnings — so we have every reason to send you fans' },
          ].map((b, i) => (
            <div key={i} style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: '14px 16px', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <span style={{ fontSize: 22, flexShrink: 0 }}>{b.icon}</span>
              <div>
                <div style={{ color: 'white', fontSize: 14, fontWeight: 600, marginBottom: 3 }}>{b.title}</div>
                <div style={{ color: '#8890c0', fontSize: 13, lineHeight: 1.5 }}>{b.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2b — Switching from OnlyFans */}
      <div style={{ padding: '32px 20px 28px', borderBottom: '1px solid #1e2140' }}>
        <h2 style={{ color: 'white', fontSize: 20, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>Already on OnlyFans? 🔄</h2>
        <p style={{ color: '#8890c0', fontSize: 14, textAlign: 'center', margin: '0 auto 20px', maxWidth: 320, lineHeight: 1.6 }}>
          Fansly has a walkthrough that shows how to move your content over, and here is how the two platforms compare.
        </p>

        <div style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', overflow: 'hidden', marginBottom: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.2fr', gap: 8, padding: '10px 12px', background: '#0D0F1E', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>
            <div style={{ color: '#8890c0' }}>Feature</div>
            <div style={{ color: '#8890c0' }}>OnlyFans</div>
            <div style={{ color: '#FF2D78' }}>Fansly</div>
          </div>
          {COMPARISON_ROWS.map((row, i) => (
            <div key={i} style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 1.2fr', gap: 8, padding: '10px 12px', borderTop: '1px solid #1e2140', fontSize: 12, lineHeight: 1.4, alignItems: 'start' }}>
              <div style={{ color: 'white', fontWeight: 600 }}>{row.feature}</div>
              <div style={{ color: '#8890c0' }}>{row.of}</div>
              <div style={{ color: '#ccc' }}>{row.fansly}</div>
            </div>
          ))}
        </div>
        <div style={{ color: '#555', fontSize: 11, textAlign: 'center', marginBottom: 18 }}>
          Comparison from Fansly&apos;s own guide.
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {TRANSFER_GUIDE_URL && (
            <a href={TRANSFER_GUIDE_URL} target="_blank" rel="noopener noreferrer"
              onClick={() => track('transfer_guide_click')}
              style={{ display: 'block', background: 'transparent', color: '#FF2D78', border: '1px solid #FF2D78', borderRadius: 10, padding: '13px', fontSize: 14, fontWeight: 700, textDecoration: 'none', textAlign: 'center' }}>
              ▶ Watch how to move your content over
            </a>
          )}
          <FanslyApplyLink location="onlyfans_switch"
            style={{ display: 'block', background: 'linear-gradient(135deg, #FF2D78, #cc0055)', color: 'white', borderRadius: 10, padding: '13px', fontSize: 14, fontWeight: 700, textDecoration: 'none', textAlign: 'center', boxShadow: '0 4px 20px rgba(255,45,120,0.4)' }}>
            👆 Apply as Fansly creator
          </FanslyApplyLink>
        </div>
      </div>

      {/* FAQ */}
      <div style={{ padding: '28px 20px 8px' }}>
        <h2 style={{ color: 'white', fontSize: 18, fontWeight: 700, margin: '0 0 14px', textAlign: 'center' }}>Quick questions</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            {
              q: 'Is it really free?',
              a: 'Yes. Getting listed is free. Featured is free too: you apply as a Fansly creator through our link, and Fansly shares a portion of their own cut with us. Your earnings are never reduced.'
            },
            {
              q: 'What shows on my profile?',
              a: 'Your stage name, the photos you upload and the clubs you pick. Featured profiles also get a button to your Fansly page. We never show a real name, phone number or address.'
            },
            {
              q: 'Can I be removed later?',
              a: 'Yes. DM us on X and we will take your profile down.'
            },
          ].map((f, i) => (
            <details key={i} style={{ background: '#131629', borderRadius: 12, border: '1px solid #1e2140', padding: '14px 16px' }}>
              <summary style={{ color: 'white', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>{f.q}</summary>
              <div style={{ color: '#8890c0', fontSize: 13, lineHeight: 1.6, marginTop: 10 }}>{f.a}</div>
            </details>
          ))}
        </div>
      </div>

      {/* SECTION 3 — DM */}
      <div style={{ padding: '24px 20px' }}>
        <h2 style={{ color: 'white', fontSize: 18, fontWeight: 700, margin: '0 0 8px', textAlign: 'center' }}>Prefer to reach out directly? 💬</h2>
        <p style={{ color: '#8890c0', fontSize: 14, textAlign: 'center', margin: '0 auto 20px', maxWidth: 300, lineHeight: 1.6 }}>
          Send us your stage name and Fansly link on X. We respond to every DM and will get you listed fast.
        </p>
        <TwitterDMButton />
      </div>

      {/* Sticky CTA — appears once the form scrolls out of view */}
      <button onClick={() => scrollToForm('sticky_cta')}
        aria-hidden={!showSticky}
        tabIndex={showSticky ? 0 : -1}
        style={{
          position: 'fixed', left: '50%', bottom: 96, zIndex: 900,
          transform: showSticky ? 'translateX(-50%) translateY(0)' : 'translateX(-50%) translateY(12px)',
          opacity: showSticky ? 1 : 0,
          pointerEvents: showSticky ? 'auto' : 'none',
          transition: 'opacity 0.25s, transform 0.25s',
          background: 'linear-gradient(135deg, #FF2D78, #cc0055)', color: 'white',
          border: 'none', borderRadius: 30, padding: '13px 26px', fontSize: 14, fontWeight: 700,
          cursor: 'pointer', boxShadow: '0 4px 20px rgba(255,45,120,0.5)', whiteSpace: 'nowrap',
        }}>
        💃 Get Listed Free
      </button>

    </div>
  )
}
